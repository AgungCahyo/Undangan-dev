import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson, requireAffected } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import {
  computeGuestAttendanceSummary,
  fetchAllRowsPaged,
  type GuestSummaryInput,
  type RsvpSummaryInput,
} from "@/src/lib/guest-management";
import {
  guestLinkCreateItemSchema,
  guestLinkPatchSchema,
  UUID_RE,
} from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

const COLUMNS =
  "id, slug, name, views, first_viewed_at, last_viewed_at, created_at, relation, personal_note, is_featured, category, side, access_token, qr_token";

const createBatchSchema = z.object({
  guests: z.array(guestLinkCreateItemSchema).min(1).max(500),
});

type RouteContext = { params: Promise<{ id: string }> };

function isMissingGuestLinkIdColumn(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "42703" || /guest_link_id/i.test(err.message ?? "");
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const supabase = auth.ctx.supabase;

  // Fetch all guests via range pagination (no silent 1,000-row PostgREST cap).
  const guestResult = await fetchAllRowsPaged<GuestSummaryInput & Record<string, unknown>>(
    async (from, to) => {
      const res = await supabase
        .from("guest_links")
        .select(COLUMNS)
        .eq("invitation_id", id)
        .order("created_at", { ascending: false })
        .range(from, to);
      return {
        data: (res.data ?? null) as (GuestSummaryInput & Record<string, unknown>)[] | null,
        error: res.error,
      };
    }
  );

  if (guestResult.error) return fail("Gagal memuat daftar tamu.", 500);

  // Fetch all RSVPs for the same invitation to compute accurate attendance counts.
  let rsvpResult = await fetchAllRowsPaged<RsvpSummaryInput>(async (from, to) => {
    const res = await supabase
      .from("rsvp_guests")
      .select("id, guest_link_id, name, attendance, guest_count, message, created_at")
      .eq("invitation_id", id)
      .order("created_at", { ascending: false })
      .range(from, to);
    return { data: (res.data ?? null) as RsvpSummaryInput[] | null, error: res.error };
  });

  if (rsvpResult.error && isMissingGuestLinkIdColumn(rsvpResult.error)) {
    rsvpResult = await fetchAllRowsPaged<RsvpSummaryInput>(async (from, to) => {
      const res = await supabase
        .from("rsvp_guests")
        .select("id, name, attendance, guest_count, message, created_at")
        .eq("invitation_id", id)
        .order("created_at", { ascending: false })
        .range(from, to);
      return { data: (res.data ?? null) as RsvpSummaryInput[] | null, error: res.error };
    });
  }

  const links = guestResult.data;
  const rsvps = rsvpResult.error ? [] : rsvpResult.data;
  const { rsvpBySlug, summary } = computeGuestAttendanceSummary(links, rsvps);

  return NextResponse.json(
    { links, rsvpBySlug, summary },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = createBatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Daftar tamu tidak valid.", 400);
  }

  // Deduplicate slugs within the submitted batch (last write wins).
  const deduped = new Map<string, string>();
  for (const g of parsed.data.guests) {
    deduped.set(g.slug, g.name);
  }
  const slugs = Array.from(deduped.keys());

  const { data: existingRows, error: existingErr } = await auth.ctx.supabase
    .from("guest_links")
    .select("slug")
    .eq("invitation_id", id)
    .in("slug", slugs);

  if (existingErr) {
    return fail("Gagal memeriksa daftar tamu yang ada.", 500);
  }

  const existingSet = new Set((existingRows ?? []).map((r) => r.slug as string));
  const toInsert: Array<Record<string, unknown>> = [];
  const toUpdate: Array<{ slug: string; name: string }> = [];

  for (const [slug, name] of deduped.entries()) {
    if (existingSet.has(slug)) {
      toUpdate.push({ slug, name });
    } else {
      toInsert.push({
        invitation_id: id,
        slug,
        name,
        access_token: randomBytes(8).toString("hex"),
        qr_token: randomBytes(16).toString("hex"),
      });
    }
  }

  if (toInsert.length > 0) {
    const { error: insertErr } = await auth.ctx.supabase
      .from("guest_links")
      .insert(toInsert);
    if (insertErr) {
      if (insertErr.code === "23505") {
        return fail(
          "Sebagian nama tamu bentrok dengan aturan unik database lama. Hubungi admin platform untuk memperbarui skema database.",
          409
        );
      }
      return fail("Gagal menambahkan tamu baru.", 500);
    }
  }

  for (const upd of toUpdate) {
    const { error: updErr } = await auth.ctx.supabase
      .from("guest_links")
      .update({ name: upd.name })
      .eq("invitation_id", id)
      .eq("slug", upd.slug);
    if (updErr) {
      return fail("Gagal memperbarui nama tamu yang sudah ada.", 500);
    }
  }

  return NextResponse.json({
    ok: true,
    created: toInsert.length,
    updated: toUpdate.length,
  });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = guestLinkPatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data tamu tidak valid.", 400);
  }

  const update: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) update.name = parsed.data.name;
  if (parsed.data.relation !== undefined) update.relation = parsed.data.relation || null;
  if (parsed.data.personal_note !== undefined) update.personal_note = parsed.data.personal_note || null;
  if (parsed.data.is_featured !== undefined) update.is_featured = parsed.data.is_featured;
  if (parsed.data.category !== undefined) update.category = parsed.data.category || null;
  if (parsed.data.side !== undefined) update.side = parsed.data.side || null;
  if (Object.keys(update).length === 0) return fail("Tidak ada perubahan.", 400);

  const { data, error } = await auth.ctx.supabase
    .from("guest_links")
    .update(update)
    .eq("invitation_id", id)
    .eq("slug", parsed.data.slug)
    .select("slug");

  if (error) return fail("Gagal memperbarui data tamu.", 500);
  const notFound = requireAffected(data, "Tamu tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { slug } = await readJson<{ slug?: unknown }>(req);
  if (typeof slug !== "string" || !slug.trim()) {
    return fail("Slug tamu tidak valid.", 400);
  }

  const { data, error } = await auth.ctx.supabase
    .from("guest_links")
    .delete()
    .eq("invitation_id", id)
    .eq("slug", slug.trim())
    .select("slug");

  if (error) return fail("Gagal menghapus tamu.", 500);
  const notFound = requireAffected(data, "Tamu tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}
