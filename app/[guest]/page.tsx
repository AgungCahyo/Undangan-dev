import { notFound, permanentRedirect } from "next/navigation";
import { serviceClient } from "@/src/server/db";
import { resolveInvitationScope } from "@/src/server/invitation-scope";
import {
  resolvePublishedInvitationBySlug,
  resolvePublishedSlugRedirect,
} from "@/src/modules/invitations/public-loader";
import { splitGuestSegment } from "@/src/lib/guest-token";
import { LegacyRootGuestView } from "@/src/components/invitation/LegacyRootGuestView";

export const dynamic = "force-dynamic";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function RootSlugOrVerifiedGuestPage({
  params,
}: {
  params: Promise<{ guest: string }>;
}) {
  const { guest } = await params;
  const decodedRaw = safeDecode(guest).trim();
  const { slug: rawNameSlug, token } = splitGuestSegment(guest);

  // 1) Bare root path (no verified ~token): only redirect if it matches a published invitation slug.
  // Arbitrary segments like /namatamu MUST return HTTP 404 instead of opening the legacy invitation.
  if (!token) {
    const candidateSlug = decodedRaw.toLowerCase();
    if (!candidateSlug) notFound();

    const published = await resolvePublishedInvitationBySlug(candidateSlug);
    if (published) {
      permanentRedirect(`/i/${encodeURIComponent(published.slug)}`);
    }

    const redirectSlug = await resolvePublishedSlugRedirect(candidateSlug);
    if (redirectSlug) {
      permanentRedirect(`/i/${encodeURIComponent(redirectSlug)}`);
    }

    notFound();
  }

  // 2) Legacy root guest link with explicit ~token: render only if verified in Supabase guest_links.
  const db = serviceClient();
  if (!db) notFound();

  const scope = await resolveInvitationScope(db);
  if (!scope.ok || !scope.invitationId) notFound();

  const decodedName = safeDecode(rawNameSlug).trim();
  const slugCandidates = Array.from(
    new Set([rawNameSlug, encodeURIComponent(decodedName)].filter(Boolean))
  );

  const { data } = await db
    .from("guest_links")
    .select("name, slug, relation, personal_note, is_featured")
    .eq("invitation_id", scope.invitationId)
    .in("slug", slugCandidates)
    .eq("access_token", token)
    .maybeSingle();

  if (!data) notFound();

  return (
    <LegacyRootGuestView
      guestName={(data.name as string) || decodedName || "Tamu"}
      guestSlug={(data.slug as string) || encodeURIComponent(decodedName)}
      accessToken={token}
      initialGuestTouch={{
        name: data.name as string,
        relation: (data.relation as string | null) ?? null,
        personal_note: (data.personal_note as string | null) ?? null,
        is_featured: Boolean(data.is_featured),
      }}
    />
  );
}
