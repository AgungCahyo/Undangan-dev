import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { invitationRepository } from "@/src/modules/invitations/repository";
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
  const doc = invitationRepository.getPublishedDocument(slug);
  if (!doc) {
    return { title: "Undangan Tidak Ditemukan" };
  }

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
  const doc = invitationRepository.getPublishedDocument(slug);

  if (!doc) {
    notFound();
  }

  return <DocumentInvitationView document={doc} />;
}
