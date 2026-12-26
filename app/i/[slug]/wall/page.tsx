import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolvePublishedInvitationBySlug } from "@/src/modules/invitations/public-loader";
import { PhotoWall } from "@/src/components/photobooth/PhotoWall";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved || !resolved.photoWallEntitled) return { title: "Photo Wall Tidak Ditemukan" };
  return {
    title: `Photo Wall — ${resolved.document.couple.displayPair}`,
    robots: { index: false, follow: false },
  };
}

export default async function TenantPhotoWallPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved || !resolved.photoWallEntitled) {
    notFound();
  }

  const { document: doc } = resolved;
  return (
    <PhotoWall
      invitationSlug={resolved.slug}
      invitationId={resolved.id ?? undefined}
      brideShortName={doc.couple.bride.shortName}
      groomShortName={doc.couple.groom.shortName}
      displayDate={doc.wedding.displayDate}
      templateId={doc.template?.id ?? null}
      templateVersion={doc.template?.version ?? null}
      themeName={doc.theme.name}
      customFonts={doc.theme.fonts ?? null}
      photoBoothEnabled={resolved.photoBoothEntitled}
      maker={doc.maker ?? null}
    />
  );
}
