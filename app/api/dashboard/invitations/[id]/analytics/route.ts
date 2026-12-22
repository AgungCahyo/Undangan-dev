import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { fetchAllRowsPaged } from "@/src/lib/guest-management";
import { UUID_RE } from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export interface InvitationAnalyticsPayload {
  guests: {
    total: number;
    opened: number;
    totalViews: number;
    openRatePct: number;
    byCategory: Array<{ label: string; count: number }>;
    bySide: { groom: number; bride: number; unspecified: number };
  };
  rsvp: {
    total: number;
    attending: number;
    notAttending: number;
    totalPax: number;
  };
  wishes: {
    total: number;
    approved: number;
    hidden: number;
    pinned: number;
  };
  photos: {
    total: number;
    approved: number;
    hidden: number;
  };
  rundown: {
    total: number;
    available: boolean;
  };
}

function isMissingColumnError(
  err: { code?: string; message?: string } | null | undefined,
  columnHint?: string
): boolean {
  if (!err) return false;
  const codeMatch = err.code === "42703" || err.code === "PGRST204";
  if (!columnHint) return codeMatch;
  return codeMatch && new RegExp(columnHint, "i").test(err.message ?? "");
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const sb = auth.ctx.supabase;

  const fetchGuestAnalytics = (columns: string) =>
    fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
      const res = await sb
        .from("guest_links")
        .select(columns)
        .eq("invitation_id", id)
        .range(from, to);
      return {
        data: (res.data ?? null) as Record<string, unknown>[] | null,
        error: res.error,
      };
    });

  const [guestsInitial, rsvpRes, wishesRes, photosRes, rundownRes] = await Promise.all([
    fetchGuestAnalytics("view_count, category, category_key, side"),
    fetchAllRowsPaged<{ attendance: string; guest_count: number | null }>(async (from, to) => {
      const res = await sb
        .from("rsvp_guests")
        .select("attendance, guest_count")
        .eq("invitation_id", id)
        .range(from, to);
      return {
        data: (res.data ?? null) as { attendance: string; guest_count: number | null }[] | null,
        error: res.error,
      };
    }),
    sb
      .from("wishes")
      .select("status, is_pinned")
      .eq("invitation_id", id),
    sb
      .from("photobooth_photos")
      .select("status")
      .eq("invitation_id", id),
    sb
      .from("rundown_items")
      .select("id", { count: "exact", head: true })
      .eq("invitation_id", id),
  ]);

  let guestsRes = guestsInitial;
  if (guestsRes.error && isMissingColumnError(guestsRes.error, "category_key")) {
    guestsRes = await fetchGuestAnalytics("view_count, category, side");
  }
  if (guestsRes.error && isMissingColumnError(guestsRes.error, "view_count")) {
    guestsRes = await fetchGuestAnalytics("views, category, side");
  }

  if (guestsRes.error) {
    console.error("[dashboard/analytics GET guests]", {
      invitationId: id,
      code: guestsRes.error.code,
      message: guestsRes.error.message,
    });
    if (guestsRes.error.code === "42501") {
      return fail(
        "Izin akses analitik tamu belum aktif. Jalankan migrasi 023 & 034 di Supabase SQL Editor.",
        500
      );
    }
    if (isMissingColumnError(guestsRes.error)) {
      return fail(
        "Skema tabel daftar tamu belum diperbarui. Jalankan migrasi 034 di Supabase SQL Editor.",
        500
      );
    }
    return fail("Gagal memuat analitik tamu.", 500);
  }

  if (rsvpRes.error) {
    console.error("[dashboard/analytics GET rsvp_guests]", {
      invitationId: id,
      code: rsvpRes.error.code,
      message: rsvpRes.error.message,
    });
  }
  if (wishesRes.error) {
    console.error("[dashboard/analytics GET wishes]", {
      invitationId: id,
      code: wishesRes.error.code,
      message: wishesRes.error.message,
    });
  }
  if (photosRes.error) {
    console.error("[dashboard/analytics GET photobooth_photos]", {
      invitationId: id,
      code: photosRes.error.code,
      message: photosRes.error.message,
    });
  }

  const guestsRows = guestsRes.data;
  const categoryMap = new Map<string, number>();
  let opened = 0;
  let totalViews = 0;
  const bySide = { groom: 0, bride: 0, unspecified: 0 };

  for (const row of guestsRows) {
    const v = Number(row.view_count ?? row.views ?? 0);
    const safeViews = Number.isFinite(v) && v >= 0 ? v : 0;
    if (safeViews > 0) opened += 1;
    totalViews += safeViews;

    const rawCat =
      typeof row.category_key === "string" && row.category_key.trim()
        ? row.category_key.trim()
        : typeof row.category === "string" && row.category.trim()
          ? row.category.trim()
          : "Umum";
    categoryMap.set(rawCat, (categoryMap.get(rawCat) ?? 0) + 1);

    if (row.side === "groom") bySide.groom += 1;
    else if (row.side === "bride") bySide.bride += 1;
    else bySide.unspecified += 1;
  }

  const byCategory = Array.from(categoryMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const rsvpRows = rsvpRes.error ? [] : rsvpRes.data;
  let attending = 0;
  let notAttending = 0;
  let totalPax = 0;
  for (const row of rsvpRows) {
    if (row.attendance === "attending") {
      attending += 1;
      totalPax += Math.max(1, Number(row.guest_count ?? 1));
    } else {
      notAttending += 1;
    }
  }

  const wishRows = wishesRes.error ? [] : (wishesRes.data ?? []);
  let approvedWishes = 0;
  let hiddenWishes = 0;
  let pinnedWishes = 0;
  for (const row of wishRows) {
    if (row.status === "hidden") hiddenWishes += 1;
    else approvedWishes += 1;
    if (row.is_pinned) pinnedWishes += 1;
  }

  const photoRows = photosRes.error ? [] : (photosRes.data ?? []);
  let approvedPhotos = 0;
  let hiddenPhotos = 0;
  for (const row of photoRows) {
    if (row.status === "approved") approvedPhotos += 1;
    else hiddenPhotos += 1;
  }

  const payload: InvitationAnalyticsPayload = {
    guests: {
      total: guestsRows.length,
      opened,
      totalViews,
      openRatePct: guestsRows.length > 0 ? Math.round((opened / guestsRows.length) * 100) : 0,
      byCategory,
      bySide,
    },
    rsvp: {
      total: rsvpRows.length,
      attending,
      notAttending,
      totalPax,
    },
    wishes: {
      total: wishRows.length,
      approved: approvedWishes,
      hidden: hiddenWishes,
      pinned: pinnedWishes,
    },
    photos: {
      total: photoRows.length,
      approved: approvedPhotos,
      hidden: hiddenPhotos,
    },
    rundown: {
      total: rundownRes.error ? 0 : (rundownRes.count ?? 0),
      available: !rundownRes.error,
    },
  };

  return NextResponse.json(payload, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
