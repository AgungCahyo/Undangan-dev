import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import {
  resolvePublishedInvitationBySlug,
  resolvePublishedSlugRedirect,
} from "@/src/modules/invitations/public-loader";
import { resolveActiveDomainByHostname } from "@/src/modules/whitelabel/supabase-whitelabel";
import { DocumentInvitationView } from "@/src/components/invitation/DocumentInvitationView";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function resolveRequestDomain() {
  const headerList = await headers();
  const rawHost = headerList.get("x-forwarded-host") ?? headerList.get("host");
  return resolveActiveDomainByHostname(rawHost);
}

/**
 * Dynamic published invitation route (`/i/[slug]`).
 * Strictly serves ONLY `publishedDocument` — unpublished drafts return 404.
 * On verified partner domains, enforces workspace isolation so another tenant's invitation
 * is never exposed across custom domains.
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const [resolved, activeDomain] = await Promise.all([
    resolvePublishedInvitationBySlug(slug),
    resolveRequestDomain(),
  ]);

  if (!resolved) {
    return { title: "Undangan Tidak Ditemukan" };
  }

  if (activeDomain?.workspaceId && resolved.workspaceId !== activeDomain.workspaceId) {
    return { title: "Undangan Tidak Ditemukan" };
  }

  const { document: doc } = resolved;
  const partnerBrand = activeDomain?.tenant?.branding.displayName?.trim();
  const title = partnerBrand ? `${doc.meta.title} — ${partnerBrand}` : doc.meta.title;

  return {
    title,
    description: doc.meta.description,
    openGraph: {
      title,
      description: doc.meta.description,
      ...(doc.meta.ogImage ? { images: [doc.meta.ogImage] } : {}),
    },
  };
}

export default async function PublishedInvitationPage({ params }: PageProps) {
  const { slug } = await params;
  const [resolved, activeDomain] = await Promise.all([
    resolvePublishedInvitationBySlug(slug),
    resolveRequestDomain(),
  ]);

  if (!resolved) {
    // Only follow platform-level slug redirects on platform hosts to prevent cross-tenant redirects.
    if (!activeDomain?.workspaceId) {
      const redirectTarget = await resolvePublishedSlugRedirect(slug);
      if (redirectTarget) {
        permanentRedirect(`/i/${encodeURIComponent(redirectTarget)}`);
      }
    }
    notFound();
  }

  if (activeDomain?.workspaceId && resolved.workspaceId !== activeDomain.workspaceId) {
    notFound();
  }

  return (
    <DocumentInvitationView
      document={resolved.document}
      invitationSlug={resolved.slug}
      invitationId={resolved.id ?? undefined}
      entitlements={{
        photoBooth: resolved.photoBoothEntitled,
        photoWall: resolved.photoWallEntitled,
      }}
    />
  );
}
