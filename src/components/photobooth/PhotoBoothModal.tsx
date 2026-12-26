"use client";

import { PhotoboothStudio } from "@/src/features/photobooth/components/PhotoboothStudio";

/**
 * Legacy modal entry point preserved for PhotoBooth lazy loading (`dynamic(..., { ssr: false })`)
 * and any existing callers. Delegates rendering to the modular KalaNikah Photobooth Studio.
 */
export function PhotoBoothModal({
  onClose,
  guestName,
  coupleNames,
  displayDate,
  metaTitle,
  invitationSlug,
  invitationId,
  templateId,
  templateVersion,
}: {
  onClose: () => void;
  guestName?: string;
  coupleNames?: string;
  displayDate?: string;
  metaTitle?: string;
  invitationSlug?: string;
  invitationId?: string;
  templateId?: string;
  templateVersion?: string;
}) {
  return (
    <PhotoboothStudio
      onClose={onClose}
      guestName={guestName}
      coupleNames={coupleNames}
      displayDate={displayDate}
      metaTitle={metaTitle}
      invitationSlug={invitationSlug}
      invitationId={invitationId}
      templateId={templateId}
      templateVersion={templateVersion}
    />
  );
}