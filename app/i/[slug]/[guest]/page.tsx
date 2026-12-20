import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { splitGuestSegment } from "@/src/lib/guest-token";
import { resolvePublishedInvitationBySlug } from "@/src/modules/invitations/public-loader";
import { DocumentGuestInvitationView } from "@/src/components/invitation/DocumentGuestInvitationView";

export const dynamic = "force-dynamic";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; guest: string }>;
}): Promise<Metadata> {
  const { slug, guest } = await params;
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved) return { title: "Undangan Tidak Ditemukan" };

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
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved) {
    notFound();
  }

  return (
    <DocumentGuestInvitationView
      document={resolved.document}
      invitationSlug={resolved.slug}
      invitationId={resolved.id ?? undefined}
      guestSegment={guest}
    />
  );
}
