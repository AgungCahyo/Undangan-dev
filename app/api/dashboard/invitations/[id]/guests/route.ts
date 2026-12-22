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
import { isGuestCategory } from "@/src/lib/guest-category";

export const dynamic = "force-dynamic";

const COLUMNS_CANONICAL =
  "id, slug, name, view_count, first_viewed_at, last_viewed_at, created_at, relation, personal_note, is_featured, category, category_key, side, access_token, qr_token";
const COLUMNS_NO_CATEGORY_KEY =
  "id, slug, name, view_count, first_viewed_at, last_viewed_at, created_at, relation, personal_note, is_featured, category, side, access_token, qr_token";
const COLUMNS_LEGACY_VIEWS =
  "id, slug, name, views, first_viewed_at, last_viewed_at, created_at, relation, personal_note, is_featured, category, side, access_token, qr_token";
const COLUMNS_MINIMAL =
  "id, slug, name, view_count, first_viewed_at, last_viewed_at, created_at, relation, personal_note, is_featured, category, side, access_token";

const createBatchSchema = z.object({
  guests: z.array(guestLinkCreateItemSchema).min(1).max(500),
});

type RouteContext = { params: Promise<{ id: string }> };

function isMissingColumnError(
  err: { code?: string; message?: string } | null | undefined,
  columnHint?: string
): boolean {
  if (!err) return false;
  const codeMatch = err.code === "42703" || err.code === "PGRST204";
  if (!columnHint) return codeMatch;
  return codeMatch && new RegExp(columnHint, "i").test(err.message ?? "");
}

function isPermissionDenied(err: { code?: string; message?: string } | null | undefined): boolean {
  return err?.code === "42501";
}

function normalizeGuestRow(raw: Record<string, unknown>): GuestSummaryInput & Record<string, unknown> {
  const count = Number(raw.view_count ?? raw.views ?? 0);
  const safeCount = Number.isFinite(count) && count >= 0 ? count : 0;
  const categoryKey =
    typeof raw.category_key === "string" && raw.category_key.trim()
      ? raw.category_key.trim()
      : null;
  const legacyCategory =
    typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : null;

  return {
    ...raw,
    slug: String(raw.slug ?? ""),
    name: String(raw.name ?? ""),
    views: safeCount,
    view_count: safeCount,
    category: categoryKey ?? legacyCategory,
    category_key: categoryKey,
  };
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const supabase = auth.ctx.supabase;

  const fetchGuestsWithColumns = (columns: string) =>
    fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
      const res = await supabase
        .from("guest_links")
        .select(columns)
        .eq("invitation_id", id)
        .order("created_at", { ascending: false })
        .range(from, to);
      return {
        data: (res.data ?? null) as Record<string, unknown>[] | null,
        error: res.error,
      };
    });

  // Fetch all guests via range pagination (no silent 1,000-row PostgREST cap),
  // trying canonical `view_count` + `category_key` first and degrading gracefully
  // on older schemas that haven't run migration 034 yet.
  let guestResult = await fetchGuestsWithColumns(COLUMNS_CANONICAL);
  if (guestResult.error && isMissingColumnError(guestResult.error, "category_key")) {
    guestResult = await fetchGuestsWithColumns(COLUMNS_NO_CATEGORY_KEY);
  }
  if (guestResult.error && isMissingColumnError(guestResult.error, "view_count")) {
    guestResult = await fetchGuestsWithColumns(COLUMNS_LEGACY_VIEWS);
  }
  if (guestResult.error && isMissingColumnError(guestResult.error, "qr_token")) {
    guestResult = await fetchGuestsWithColumns(COLUMNS_MINIMAL);
  }

  if (guestResult.error) {
    console.error("[dashboard/guests GET]", {
      invitationId: id,
      code: guestResult.error.code,
      message: guestResult.error.message,
    });
    if (isPermissionDenied(guestResult.error)) {
      return fail(
        "Izin akses tabel daftar tamu belum aktif. Jalankan migrasi 023 & 034 di Supabase SQL Editor.",
        500
      );
    }
    if (isMissingColumnError(guestResult.error)) {
      return fail(
        "Skema tabel daftar tamu belum diperbarui. Jalankan migrasi 034 di Supabase SQL Editor.",
        500
      );
    }
    return fail("Gagal memuat daftar tamu.", 500);
  }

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

  if (rsvpResult.error && isMissingColumnError(rsvpResult.error, "guest_link_id")) {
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

  const links = guestResult.data.map(normalizeGuestRow);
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
    console.error("[dashboard/guests POST existing]", {
      invitationId: id,
      code: existingErr.code,
      message: existingErr.message,
    });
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
    let { error: insertErr } = await auth.ctx.supabase
      .from("guest_links")
      .insert(toInsert);

    if (insertErr && isMissingColumnError(insertErr, "qr_token")) {
      const withoutQr = toInsert.map((row) => {
        const copy = { ...row };
        delete copy.qr_token;
        return copy;
      });
      ({ error: insertErr } = await auth.ctx.supabase
        .from("guest_links")
        .insert(withoutQr));
    }

    if (insertErr) {
      console.error("[dashboard/guests POST insert]", {
        invitationId: id,
        code: insertErr.code,
        message: insertErr.message,
      });
      if (insertErr.code === "23505") {
        return fail(
          "Sebagian nama tamu bentrok dengan aturan unik database lama. Jalankan migrasi 032 & 034 di Supabase SQL Editor.",
          409
        );
      }
      if (isPermissionDenied(insertErr)) {
        return fail(
          "Izin menambahkan tamu belum aktif. Jalankan migrasi 023 & 034 di Supabase SQL Editor.",
          500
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
      console.error("[dashboard/guests POST update]", {
        invitationId: id,
        code: updErr.code,
        message: updErr.message,
      });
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
  if (parsed.data.side !== undefined) update.side = parsed.data.side || null;

  // Multi-tenant dynamic category writes to nullable `category_key` so it never
  // violates legacy `NOT NULL CHECK (category IN ('kudus', 'wonogiri'))`.
  let categoryProvided = false;
  let normalizedCategory: string | null = null;
  if (parsed.data.category !== undefined) {
    categoryProvided = true;
    normalizedCategory = parsed.data.category ? parsed.data.category.trim() || null : null;
    update.category_key = normalizedCategory;
    if (normalizedCategory && isGuestCategory(normalizedCategory)) {
      update.category = normalizedCategory;
    }
  }

  if (Object.keys(update).length === 0) return fail("Tidak ada perubahan.", 400);

  let { data, error } = await auth.ctx.supabase
    .from("guest_links")
    .update(update)
    .eq("invitation_id", id)
    .eq("slug", parsed.data.slug)
    .select("slug");

  // Graceful fallback if `category_key` doesn't exist yet on an older DB.
  if (error && categoryProvided && isMissingColumnError(error, "category_key")) {
    const fallbackUpdate = { ...update };
    delete fallbackUpdate.category_key;
    if (normalizedCategory && !isGuestCategory(normalizedCategory)) {
      return fail(
        "Kategori tamu kustom membutuhkan migrasi 034 di Supabase SQL Editor.",
        409
      );
    }
    if (Object.keys(fallbackUpdate).length === 0) {
      return fail("Tidak ada perubahan yang dapat disimpan sebelum migrasi 034 dijalankan.", 409);
    }
    ({ data, error } = await auth.ctx.supabase
      .from("guest_links")
      .update(fallbackUpdate)
      .eq("invitation_id", id)
      .eq("slug", parsed.data.slug)
      .select("slug"));
  }

  if (error) {
    console.error("[dashboard/guests PATCH]", {
      invitationId: id,
      code: error.code,
      message: error.message,
    });
    return fail("Gagal memperbarui data tamu.", 500);
  }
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

  if (error) {
    console.error("[dashboard/guests DELETE]", {
      invitationId: id,
      code: error.code,
      message: error.message,
    });
    return fail("Gagal menghapus tamu.", 500);
  }
  const notFound = requireAffected(data, "Tamu tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}
