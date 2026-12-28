import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { getRsvpEventIds } from "@/src/server/events";
import { readGuestSlug, resolveVerifiedGuestLink } from "@/src/server/guest-access";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
import { DEFAULT_GUEST_CATEGORY } from "@/src/lib/guest-category";
import { isAttendance, type Attendance } from "@/src/types/rsvp";
import { normalizeRsvpSettings } from "@/src/modules/guests/types";

/**
 * Guest RSVP (multi-invitation isolated).
 * - Resolves invitation scope FIRST so guest token checks & RSVP writes never cross invitations.
 * - Verifies guest identity strictly via `<slug>~<token>` scoped to that invitation.
 * - Links `guest_link_id` (when column exists after migration 032) and updates the
 *   existing RSVP row on repeat submissions from the same verified guest link.
 */
export const dynamic = "force-dynamic";

const RSVP_RATE_RULE = {
  bucket: "public-rsvp",
  limit: 10,
  windowMs: 10 * 60 * 1000,
};

function isMissingColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "42703" || /guest_link_id/i.test(err.message ?? "");
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, RSVP_RATE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("Fitur RSVP belum aktif. Silakan hubungi pengelola undangan.", 500);

  const body = (await req.json().catch(() => ({}))) as {
    name?: unknown;
    attendance?: unknown;
    guestCount?: unknown;
    message?: unknown;
    eventResponses?: unknown;
  };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120) return fail("Nama tidak valid.", 400);
  if (!isAttendance(body.attendance)) return fail("Status kehadiran tidak valid.", 400);

  let guestCount: number | null = null;
  if (body.attendance === "attending") {
    guestCount = Number(body.guestCount);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {
      return fail("Jumlah tamu tidak valid.", 400);
    }
  }

  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 1000) || null : null;

  // 1) Resolve invitation scope strictly before any guest lookup.
  const invSlug = readInvitationSlugParam(req);
  const scope = await resolveInvitationScope(db, {
    slug: invSlug || undefined,
    requirePublished: Boolean(invSlug),
  });
  if (!scope.ok) return fail(scope.error, scope.status);

  // 2) Verify guest identity strictly inside this invitation using secret access_token.
  const verifiedGuest = await resolveVerifiedGuestLink(
    readGuestSlug(req),
    scope.invitationId
  );

  // 2b) Enforce invitation-level RSVP settings & per-guest companion allowance (graceful pre-047 fallback).
  let rsvpSettings = normalizeRsvpSettings(null);
  if (scope.invitationId) {
    const settingsRes = await db
      .from("invitations")
      .select("rsvp_settings")
      .eq("id", scope.invitationId)
      .maybeSingle();
    if (!settingsRes.error && settingsRes.data) {
      rsvpSettings = normalizeRsvpSettings(
        (settingsRes.data as { rsvp_settings?: unknown }).rsvp_settings
      );
    }

    if (!rsvpSettings.isOpen) {
      return fail("Maaf, konfirmasi kehadiran (RSVP) untuk undangan ini sudah ditutup.", 403);
    }
    if (rsvpSettings.deadlineDate) {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (todayIso > rsvpSettings.deadlineDate) {
        return fail("Maaf, batas waktu konfirmasi kehadiran (RSVP) telah berakhir.", 403);
      }
    }
  }

  let effectiveMaxGuests = rsvpSettings.maxGuestsPerResponse;
  if (verifiedGuest && scope.invitationId) {
    const allowanceRes = await db
      .from("guest_links")
      .select("companion_allowance")
      .eq("invitation_id", scope.invitationId)
      .eq("id", verifiedGuest.id)
      .maybeSingle();
    if (!allowanceRes.error && allowanceRes.data) {
      const allowance = Number(
        (allowanceRes.data as { companion_allowance?: number | null }).companion_allowance
      );
      if (Number.isInteger(allowance) && allowance >= 1 && allowance <= 20) {
        effectiveMaxGuests = allowance;
      }
    }
  }

  if (body.attendance === "attending" && guestCount !== null && guestCount > effectiveMaxGuests) {
    return fail(`Jumlah tamu maksimal ${effectiveMaxGuests} orang untuk undangan ini.`, 400);
  }

  // 3) Per-event answers: every key must be an event this guest may see.
  let eventResponses: Record<string, Attendance> | null = null;
  if (body.eventResponses !== undefined && body.eventResponses !== null) {
    if (typeof body.eventResponses !== "object" || Array.isArray(body.eventResponses)) {
      return fail("Permintaan tidak valid.", 400);
    }
    const entries = Object.entries(body.eventResponses as Record<string, unknown>);
    if (entries.length > 0) {
      const category = verifiedGuest?.category ?? DEFAULT_GUEST_CATEGORY;
      const allowed = new Set(getRsvpEventIds(category));
      const clean: Record<string, Attendance> = {};
      for (const [eventId, value] of entries) {
        if (!allowed.has(eventId) || !isAttendance(value)) {
          return fail("Acara tidak tersedia untuk undangan ini.", 403);
        }
        clean[eventId] = value;
      }
      eventResponses = clean;
    }
  }

  const baseRow: Record<string, unknown> = {
    name: verifiedGuest ? verifiedGuest.name : name,
    attendance: body.attendance,
    guest_count: guestCount,
    message,
  };
  if (scope.invitationId) baseRow.invitation_id = scope.invitationId;
  if (eventResponses) baseRow.event_responses = eventResponses;

  // 4) Deduplicate repeated submissions for the same verified guest link in this invitation.
  if (verifiedGuest && scope.invitationId) {
    const existingByLink = await db
      .from("rsvp_guests")
      .select("id")
      .eq("invitation_id", scope.invitationId)
      .eq("guest_link_id", verifiedGuest.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!existingByLink.error && existingByLink.data) {
      if (!rsvpSettings.allowChanges) {
        return fail("Maaf, jawaban RSVP yang sudah dikirim tidak dapat diubah lagi.", 403);
      }
      const existingId = (existingByLink.data as { id: string | number }).id;
      const { data, error } = await db
        .from("rsvp_guests")
        .update(baseRow)
        .eq("invitation_id", scope.invitationId)
        .eq("id", existingId)
        .select();
      if (error) {
        console.error("Error updating RSVP:", error);
        return fail("Gagal memperbarui konfirmasi. Silakan coba lagi.", 500);
      }
      return NextResponse.json({ success: true, updated: true, data });
    }

    // Try inserting with guest_link_id (migration 032).
    const insertWithLink = await db
      .from("rsvp_guests")
      .insert({ ...baseRow, guest_link_id: verifiedGuest.id })
      .select();

    if (!insertWithLink.error) {
      return NextResponse.json({ success: true, updated: false, data: insertWithLink.data });
    }
    if (!isMissingColumnError(insertWithLink.error)) {
      console.error("Error saving RSVP:", insertWithLink.error);
      return fail("Gagal menyimpan konfirmasi. Silakan coba lagi.", 500);
    }

    // Fallback when migration 032 hasn't been applied yet: deduplicate by exact name inside invitation.
    const existingByName = await db
      .from("rsvp_guests")
      .select("id")
      .eq("invitation_id", scope.invitationId)
      .ilike("name", verifiedGuest.name)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!existingByName.error && existingByName.data) {
      const existingId = (existingByName.data as { id: string | number }).id;
      const { data, error } = await db
        .from("rsvp_guests")
        .update(baseRow)
        .eq("invitation_id", scope.invitationId)
        .eq("id", existingId)
        .select();
      if (error) {
        console.error("Error updating RSVP:", error);
        return fail("Gagal memperbarui konfirmasi. Silakan coba lagi.", 500);
      }
      return NextResponse.json({ success: true, updated: true, data });
    }
  }

  // 5) Insert new RSVP row (walk-in or pre-migration 032 fallback).
  const { data, error } = await db.from("rsvp_guests").insert(baseRow).select();
  if (error) {
    console.error("Error saving RSVP:", error);
    return fail("Gagal menyimpan konfirmasi. Silakan coba lagi.", 500);
  }
  return NextResponse.json({ success: true, updated: false, data });
}
