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
}

export function TenantBoothClient({
  slug,
  invitationId,
  guestName,
  coupleNames,
  displayDate,
  metaTitle,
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
    />
  );
}
