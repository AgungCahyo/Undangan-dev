/**
 * SERVER-ONLY: resolves a guest's category from their invitation link.
 *
 * The identity is the secret token in the invitation link (/[guest] segment
 * "<name>~<token>", see src/lib/guest-token.ts). The category is ALWAYS read
 * from guest_links on the server — it is never accepted from the client, so a
 * query parameter like ?category=wonogiri has no effect.
 *
 * Fails closed: no slug, unknown slug, DB error, or the category column not
 * migrated yet → DEFAULT_GUEST_CATEGORY (main event only).
 */
import "server-only";

import { serviceClient } from "./db";
import { buildGuestSlugCandidates, splitGuestSegment } from "@/src/lib/guest-token";
import {
  DEFAULT_GUEST_CATEGORY,
  toGuestCategory,
  type GuestCategory,
} from "@/src/lib/guest-category";

const MAX_SLUG_LENGTH = 200;

export function readGuestSlug(req: Request): string {
  const raw = new URL(req.url).searchParams.get("guest") ?? "";
  return raw.length > 0 && raw.length <= MAX_SLUG_LENGTH ? raw : "";
}

export interface VerifiedGuestLink {
  id: string | number;
  slug: string;
  name: string;
  category: GuestCategory;
}

/**
 * Resolves a guest's record strictly from the secret `<slug>~<token>` segment
 * AND optional `invitationId` scope. Never accepts a bare guessable name as
 * verified guest identity.
 */
export async function resolveVerifiedGuestLink(
  segment: string,
  invitationId?: string | null
): Promise<VerifiedGuestLink | null> {
  const { slug, token } = splitGuestSegment(segment);
  if (!token || !slug) return null;
  const slugCandidates = buildGuestSlugCandidates(slug);
  if (slugCandidates.length === 0) return null;
  const db = serviceClient();
  if (!db) return null;

  let query = db
    .from("guest_links")
    .select("id, slug, name, category")
    .eq("access_token", token)
    .in("slug", slugCandidates);

  if (invitationId) {
    query = query.eq("invitation_id", invitationId);
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data) return null;

  const row = data as {
    id?: unknown;
    slug?: unknown;
    name?: unknown;
    category?: unknown;
  };
  const validId =
    (typeof row.id === "number" && Number.isFinite(row.id)) ||
    (typeof row.id === "string" && row.id.trim().length > 0);
  if (!validId || typeof row.slug !== "string" || !slugCandidates.includes(row.slug)) {
    return null;
  }
  return {
    id: row.id as string | number,
    slug: row.slug,
    name: typeof row.name === "string" ? row.name : slug,
    category: toGuestCategory(row.category),
  };
}

export async function resolveGuestCategory(
  segment: string,
  invitationId?: string | null
): Promise<GuestCategory> {
  const verified = await resolveVerifiedGuestLink(segment, invitationId);
  return verified ? verified.category : DEFAULT_GUEST_CATEGORY;
}
