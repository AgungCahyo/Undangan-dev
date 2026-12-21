import "server-only";

import { invitationRepository } from "./repository";
import {
  getPublishedInvitationDocumentFromDb,
  getSlugRedirectTargetFromDb,
} from "./supabase-repository";
import type { InvitationDocumentV1 } from "./schema";

export interface ResolvedPublishedInvitation {
  id: string | null;
  workspaceId: string | null;
  slug: string;
  document: InvitationDocumentV1;
}

/**
 * Resolves a published invitation by slug:
 * 1) Checks Supabase (`status = 'published'` + `published_revision_id`) first.
 * 2) Falls back to verified local demo seeds (`agung-tika`, `nadia-dimas`).
 * Drafts and unknown slugs always resolve to `null`.
 */
export async function resolvePublishedInvitationBySlug(
  slug: string
): Promise<ResolvedPublishedInvitation | null> {
  const fromDb = await getPublishedInvitationDocumentFromDb(slug);
  if (fromDb) return fromDb;

  const seeded = invitationRepository.getPublishedDocument(slug);
  if (!seeded) return null;

  return {
    id: null,
    workspaceId: null,
    slug: slug.trim().toLowerCase(),
    document: seeded,
  };
}

/** Looks up a redirect target for a previously published slug after a slug rename. */
export async function resolvePublishedSlugRedirect(slug: string): Promise<string | null> {
  return getSlugRedirectTargetFromDb(slug);
}
