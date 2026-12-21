import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  resolvePublishedInvitationBySlug,
  resolvePublishedSlugRedirect,
} from "@/src/modules/invitations/public-loader";
import { DocumentInvitationView } from "@/src/components/invitation/DocumentInvitationView";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Dynamic published invitation route (`/i/[slug]`).
 * Strictly serves ONLY `publishedDocument` — unpublished drafts return 404.
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved) {
    return { title: "Undangan Tidak Ditemukan" };
  }

  const { document: doc } = resolved;
  return {
    title: doc.meta.title,
    description: doc.meta.description,
    openGraph: {
      title: doc.meta.title,
      description: doc.meta.description,
      ...(doc.meta.ogImage ? { images: [doc.meta.ogImage] } : {}),
    },
  };
}

export default async function PublishedInvitationPage({ params }: PageProps) {
  const { slug } = await params;
  const resolved = await resolvePublishedInvitationBySlug(slug);

  if (!resolved) {
    const redirectTarget = await resolvePublishedSlugRedirect(slug);
    if (redirectTarget) {
      permanentRedirect(`/i/${encodeURIComponent(redirectTarget)}`);
    }
    notFound();
  }

  return (
    <DocumentInvitationView
      document={resolved.document}
      invitationSlug={resolved.slug}
      invitationId={resolved.id ?? undefined}
    />
  );
}
