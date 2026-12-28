import { NextResponse } from "next/server";
import { serviceClient } from "@/src/server/db";
import { readJson } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { resolveInvitationScope } from "@/src/server/invitation-scope";
import { buildGuestSlugCandidates } from "@/src/lib/guest-token";
import { guestViewSchema } from "@/src/lib/validation/public-inputs";

/**
 * Server-side, invitation-scoped guest view tracking.
 * Prevents cross-invitation view count collisions when multiple invitations
 * invite guests with the same name/slug.
 */
export const dynamic = "force-dynamic";

const VIEW_RATE_RULE = {
  bucket: "guest-view",
  limit: 30,
  windowMs: 60 * 1000,
};

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, VIEW_RATE_RULE);
  if (limited) return limited;

  const parsed = guestViewSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const db = serviceClient();
  if (!db) {
    return NextResponse.json({ ok: false }, { status: 204 });
  }

  const scope = await resolveInvitationScope(db, {
    slug: parsed.data.invitationSlug,
    requirePublished: Boolean(parsed.data.invitationSlug),
  });
  if (!scope.ok || !scope.invitationId) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  const slugCandidates = buildGuestSlugCandidates(parsed.data.slug);
  if (slugCandidates.length === 0) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  // Require verified per-guest accessToken so arbitrary visitors cannot spoof open counts.
  if (!parsed.data.accessToken) {
    return NextResponse.json({ ok: false, unverified: true }, { status: 200 });
  }

  const { data: guestRow } = await db
    .from("guest_links")
    .select("id, slug")
    .eq("invitation_id", scope.invitationId)
    .in("slug", slugCandidates)
    .eq("access_token", parsed.data.accessToken)
    .maybeSingle();
  if (!guestRow) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
  const canonicalGuestSlug =
    typeof guestRow.slug === "string" && guestRow.slug ? guestRow.slug : parsed.data.slug;

  // Prefer atomic invitation-scoped RPC from migration 032.
  const { data: rpcOk, error: rpcError } = await db.rpc("record_guest_view_scoped", {
    p_invitation_id: scope.invitationId,
    p_guest_slug: canonicalGuestSlug,
  });

  if (!rpcError) {
    return NextResponse.json({ ok: Boolean(rpcOk) });
  }

  // Graceful fallback before migration 032/034 is applied (strictly scoped by invitation_id).
  let { data: existing, error: selectErr } = await db
    .from("guest_links")
    .select("id, view_count, first_viewed_at")
    .eq("invitation_id", scope.invitationId)
    .in("slug", slugCandidates)
    .maybeSingle();

  let columnName: "view_count" | "views" = "view_count";
  if (selectErr && (selectErr.code === "42703" || /view_count/i.test(selectErr.message ?? ""))) {
    columnName = "views";
    const legacy = await db
      .from("guest_links")
      .select("id, views, first_viewed_at")
      .eq("invitation_id", scope.invitationId)
      .in("slug", slugCandidates)
      .maybeSingle();
    existing = legacy.data as typeof existing;
    selectErr = legacy.error;
  }

  if (selectErr || !existing) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  const now = new Date().toISOString();
  const row = existing as {
    id: string | number;
    view_count?: number | null;
    views?: number | null;
    first_viewed_at: string | null;
  };
  const currentCount = Number(columnName === "view_count" ? row.view_count : row.views) || 0;
  const { error: updErr } = await db
    .from("guest_links")
    .update({
      [columnName]: currentCount + 1,
      first_viewed_at: row.first_viewed_at ?? now,
      last_viewed_at: now,
    })
    .eq("invitation_id", scope.invitationId)
    .eq("id", row.id);

  return NextResponse.json({ ok: !updErr });
}
