"use client";

import { DocumentRenderer } from "./DocumentRenderer";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export function DocumentInvitationView({
  document,
  guestName,
}: {
  document: InvitationDocumentV1;
  guestName?: string;
}) {
  return (
    <DocumentRenderer
      document={document}
      guestName={guestName}
      photoBoothPlacement="outside"
      applyDocumentTheme
    />
  );
}
