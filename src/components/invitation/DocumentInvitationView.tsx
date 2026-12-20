"use client";

import { DocumentRenderer } from "./DocumentRenderer";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export function DocumentInvitationView({
  document,
  invitationSlug,
  guestName,
}: {
  document: InvitationDocumentV1;
  invitationSlug?: string;
  guestName?: string;
}) {
  return (
    <DocumentRenderer
      document={document}
      invitationSlug={invitationSlug}
      guestName={guestName}
      photoBoothPlacement="outside"
      applyDocumentTheme
    />
  );
}
