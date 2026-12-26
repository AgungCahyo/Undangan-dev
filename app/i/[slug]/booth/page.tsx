import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolvePublishedInvitationBySlug } from "@/src/modules/invitations/public-loader";
import { TenantBoothClient } from "@/src/components/invitation/TenantBoothClient";

export const dynamic = "force-dynamic";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value).trim();
  } catch {
    return value.trim();
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved || !resolved.photoBoothEntitled) return { title: "PhotoBooth Tidak Ditemukan" };
  return {
    title: `PhotoBooth — ${resolved.document.couple.displayPair}`,
    robots: { index: false, follow: false },
  };
}

export default async function TenantBoothPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ name?: string; guest?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved || !resolved.photoBoothEntitled) {
    notFound();
  }

  const rawGuest = sp.name ?? sp.guest ?? "";
  const guestName = rawGuest ? safeDecode(rawGuest) : "-";

  return (
    <TenantBoothClient
      slug={resolved.slug}
      invitationId={resolved.id ?? undefined}
      guestName={guestName}
      coupleNames={resolved.document.couple.displayPair}
      displayDate={resolved.document.wedding.displayDate}
      metaTitle={resolved.document.meta.title}
      templateId={resolved.document.template?.id}
      templateVersion={resolved.document.template?.version}
    />
  );
}
