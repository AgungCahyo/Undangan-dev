import { NextResponse } from "next/server";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readGuestSlug } from "@/src/server/guest-access";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
import { buildGuestSlugCandidates, splitGuestSegment } from "@/src/lib/guest-token";

/**
 * Returns only the public display personalization fields for a verified guest
 * link (`<slug>~<token>`) scoped to the requested invitation. Prevents direct
 * anon table access, blocks enumeration by guessable guest name, and strips all
 * sensitive columns (`access_token`, `phone`, `wa_*`, `category`, `side`, `qr_token`).
 */
export const dynamic = "force-dynamic";

const PROFILE_RATE_RULE = {
  bucket: "guest-profile",
  limit: 60,
  windowMs: 60 * 1000,
};

export async function GET(req: Request) {
  const limited = enforceRateLimit(req, PROFILE_RATE_RULE);
  if (limited) return limited;

  const segment = readGuestSlug(req);
  const { slug, token } = splitGuestSegment(segment);
  const slugCandidates = slug ? buildGuestSlugCandidates(slug) : [];
  if (slugCandidates.length === 0 || !token) {
    return NextResponse.json({ guest: null }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const db = serviceClient();
  if (!db) {
    return NextResponse.json({ guest: null }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const invSlug = readInvitationSlugParam(req);
  const scope = await resolveInvitationScope(db, {
    slug: invSlug || undefined,
    requirePublished: Boolean(invSlug),
  });
  if (!scope.ok || !scope.invitationId) {
    return NextResponse.json({ guest: null }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const { data, error } = await db
    .from("guest_links")
    .select("name, relation, personal_note, is_featured")
    .eq("invitation_id", scope.invitationId)
    .in("slug", slugCandidates)
    .eq("access_token", token)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ guest: null }, { headers: { "Cache-Control": "private, no-store" } });
  }

  return NextResponse.json(
    { guest: data },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
