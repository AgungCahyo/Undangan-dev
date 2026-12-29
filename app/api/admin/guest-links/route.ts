import { NextResponse } from "next/server";
import { guard } from "@/src/server/admin-guard";
import { fail, readJson, requireAffected } from "@/src/server/http";
import { isGuestCategory } from "@/src/lib/guest-category";
import { isGuestSide } from "@/src/lib/guest-side";
import {
  guestLinkCreateItemSchema,
  guestLinkPatchSchema,
} from "@/src/lib/validation/public-inputs";
import { resolveInvitationScope } from "@/src/server/invitation-scope";

/**
 * Admin guest-link management, PIN-protected on the SERVER (service-role key
 * bypasses RLS). Deleting checks that a row was really removed, so a silent
 * "0 rows" is never reported to the UI as success.
 */
export const dynamic = "force-dynamic";

/** All guest links incl. each guest's secret access_token (admin only). */
export async function GET(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;
  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  let query = g.db
    .from("guest_links")
    .select("*")
    .order("created_at", { ascending: false });
  if (scope.invitationId) query = query.eq("invitation_id", scope.invitationId);

  const { data, error } = await query;
  if (error) return fail(error.message, 500);
  return NextResponse.json({ links: data ?? [] });
}

/**
 * Upsert guest links (bulk create from generator).
 * Uses service-role key to bypass RLS.
 */
export async function POST(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;

  const body = await readJson<{
    guests?: unknown;
  }>(req);
  const { guests } = body;

  if (!Array.isArray(guests) || guests.length === 0 || guests.length > 500) {
    return fail("Permintaan tidak valid.", 400);
  }

  const typedGuests: { slug: string; name: string }[] = [];
  for (const item of guests) {
    const parsed = guestLinkCreateItemSchema.safeParse(item);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Permintaan tidak valid.", 400);
    }
    const rawSlug = parsed.data.slug?.trim() || encodeURIComponent(parsed.data.name);
    const safeSlug =
      rawSlug.length <= 200
        ? rawSlug
        : rawSlug.slice(0, 200).replace(/%[0-9a-fA-F]?$/, "") || "tamu";
    typedGuests.push({
      slug: safeSlug,
      name: parsed.data.name,
    });
  }

  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  const { error } = await g.db
    .from("guest_links")
    .upsert(
      typedGuests.map((guest) =>
        scope.invitationId
          ? { slug: guest.slug, name: guest.name, invitation_id: scope.invitationId }
          : { slug: guest.slug, name: guest.name }
      ),
      { onConflict: scope.invitationId ? "invitation_id,slug" : "slug", ignoreDuplicates: true }
    );

  if (error) return fail(error.message, 500);

  return NextResponse.json({ ok: true, count: typedGuests.length });
}

export async function DELETE(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;

  const { slug } = await readJson<{ slug?: unknown }>(req);
  if (typeof slug !== "string" || slug.trim().length === 0) {
    return fail("Permintaan tidak valid.", 400);
  }

  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  let delQuery = g.db.from("guest_links").delete().eq("slug", slug);
  if (scope.invitationId) delQuery = delQuery.eq("invitation_id", scope.invitationId);

  const { data, error } = await delQuery.select("id");
  if (error) return fail(error.message, 500);
  const notFound = requireAffected(data, "Link tamu tidak ditemukan.");
  if (notFound) return notFound;

  return NextResponse.json({ ok: true });
}

/**
 * Update category (event visibility) and/or side (pria/wanita, null = unset)
 * for one or more guests. Send only the fields to change.
 */
export async function PUT(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;

  const body = await readJson<{
    slugs?: unknown;
    category?: unknown;
    side?: unknown;
  }>(req);
  const { slugs } = body;
  const hasCategory = "category" in body;
  const hasSide = "side" in body;
  if (
    !Array.isArray(slugs) ||
    slugs.length === 0 ||
    slugs.length > 500 ||
    !slugs.every((s) => typeof s === "string" && s.length > 0 && s.length <= 200) ||
    (!hasCategory && !hasSide) ||
    (hasCategory && !isGuestCategory(body.category)) ||
    (hasSide && body.side !== null && !isGuestSide(body.side))
  ) {
    return fail("Permintaan tidak valid.", 400);
  }

  const patch: Record<string, unknown> = {};
  if (hasCategory) patch.category = body.category;
  if (hasSide) patch.side = body.side;

  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  let putQuery = g.db
    .from("guest_links")
    .update(patch)
    .in("slug", slugs as string[]);
  if (scope.invitationId) putQuery = putQuery.eq("invitation_id", scope.invitationId);

  const { data, error } = await putQuery.select("id");
  if (error) {
    return fail(
      `${error.message} — pastikan migration 009 dan 013 sudah dijalankan.`,
      500
    );
  }
  const notFound = requireAffected(data, "Link tamu tidak ditemukan.");
  if (notFound) return notFound;

  return NextResponse.json({ ok: true, updated: data.length });
}

/**
 * Update personalization fields (relation, personal_note, is_featured) for a single guest.
 */
export async function PATCH(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;

  const rawBody = await readJson<unknown>(req);
  const parsed = guestLinkPatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan tidak valid.", 400);
  }

  const { slug, relation, personal_note, is_featured } = parsed.data;
  const rawRecord =
    typeof rawBody === "object" && rawBody !== null ? (rawBody as Record<string, unknown>) : {};

  const patch: Record<string, unknown> = {};
  if ("relation" in rawRecord) patch.relation = relation || null;
  if ("personal_note" in rawRecord) patch.personal_note = personal_note || null;
  if ("is_featured" in rawRecord) patch.is_featured = is_featured;

  if (Object.keys(patch).length === 0) {
    return fail("Tidak ada field yang diubah.", 400);
  }

  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  let patchQuery = g.db
    .from("guest_links")
    .update(patch)
    .eq("slug", slug);
  if (scope.invitationId) patchQuery = patchQuery.eq("invitation_id", scope.invitationId);

  const { data, error } = await patchQuery.select("id");
  if (error) return fail(error.message, 500);
  const notFound = requireAffected(data, "Link tamu tidak ditemukan.");
  if (notFound) return notFound;

  return NextResponse.json({ ok: true });
}