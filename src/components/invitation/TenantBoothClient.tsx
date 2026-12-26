"use client";

import { useRouter } from "next/navigation";
import { PhotoBoothModal } from "@/src/components/photobooth/PhotoBoothModal";

interface TenantBoothClientProps {
  slug: string;
  invitationId?: string;
  guestName: string;
  coupleNames: string;
  displayDate: string;
  metaTitle: string;
  templateId?: string;
  templateVersion?: string;
}

export function TenantBoothClient({
  slug,
  invitationId,
  guestName,
  coupleNames,
  displayDate,
  metaTitle,
  templateId,
  templateVersion,
}: TenantBoothClientProps) {
  const router = useRouter();

  return (
    <PhotoBoothModal
      onClose={() => router.push(`/i/${encodeURIComponent(slug)}`)}
      guestName={guestName || "-"}
      coupleNames={coupleNames}
      displayDate={displayDate}
      metaTitle={metaTitle}
      invitationSlug={slug}
      invitationId={invitationId}
      templateId={templateId}
      templateVersion={templateVersion}
    />
  );
}
