import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { buildGuestSegment, splitGuestSegment } from "@/src/lib/guest-token";
import {
  resolvePublishedInvitationBySlug,
  resolvePublishedSlugRedirect,
} from "@/src/modules/invitations/public-loader";
import { resolveActiveDomainByHostname } from "@/src/modules/whitelabel/supabase-whitelabel";
import { DocumentGuestInvitationView } from "@/src/components/invitation/DocumentGuestInvitationView";

export const dynamic = "force-dynamic";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function resolveRequestDomain() {
  const headerList = await headers();
  const rawHost = headerList.get("x-forwarded-host") ?? headerList.get("host");
  return resolveActiveDomainByHostname(rawHost);
}

function encodeGuestSegmentForPath(guest: string): string {
  const { slug: nameSlug, token } = splitGuestSegment(guest);
  const encodedName = encodeURIComponent(safeDecode(nameSlug));
  return buildGuestSegment(encodedName, token);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; guest: string }>;
}): Promise<Metadata> {
  const { slug, guest } = await params;
  const [resolved, activeDomain] = await Promise.all([
    resolvePublishedInvitationBySlug(slug),
    resolveRequestDomain(),
  ]);

  if (!resolved) return { title: "Undangan Tidak Ditemukan" };
  if (activeDomain?.workspaceId && resolved.workspaceId !== activeDomain.workspaceId) {
    return { title: "Undangan Tidak Ditemukan" };
  }

  const { slug: nameSlug } = splitGuestSegment(guest);
  const guestName = safeDecode(nameSlug);
  const title = guestName
    ? `Kepada ${guestName} — ${resolved.document.meta.title}`
    : resolved.document.meta.title;

  return {
    title,
    description: resolved.document.meta.description,
    robots: { index: false, follow: false },
  };
}

export default async function TenantGuestInvitationPage({
  params,
}: {
  params: Promise<{ slug: string; guest: string }>;
}) {
  const { slug, guest } = await params;
  const [resolved, activeDomain] = await Promise.all([
    resolvePublishedInvitationBySlug(slug),
    resolveRequestDomain(),
  ]);

  if (!resolved) {
    if (!activeDomain?.workspaceId) {
      const redirectTarget = await resolvePublishedSlugRedirect(slug);
      if (redirectTarget) {
        permanentRedirect(
          `/i/${encodeURIComponent(redirectTarget)}/${encodeGuestSegmentForPath(guest)}`
        );
      }
    }
    notFound();
  }

  if (activeDomain?.workspaceId && resolved.workspaceId !== activeDomain.workspaceId) {
    notFound();
  }

  return (
    <DocumentGuestInvitationView
      document={resolved.document}
      invitationSlug={resolved.slug}
      invitationId={resolved.id ?? undefined}
      guestSegment={guest}
      entitlements={{
        photoBooth: resolved.photoBoothEntitled,
        photoWall: resolved.photoWallEntitled,
      }}
    />
  );
}
