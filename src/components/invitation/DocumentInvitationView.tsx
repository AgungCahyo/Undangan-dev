"use client";

import type { ReactNode } from "react";
import { DocumentRenderer } from "./DocumentRenderer";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export function DocumentInvitationView({
  document,
  invitationSlug,
  invitationId,
  guestName,
  welcomeSection,
  photoBoothPlacement = "outside",
}: {
  document: InvitationDocumentV1;
  invitationSlug?: string;
  invitationId?: string;
  guestName?: string;
  welcomeSection?: ReactNode;
  photoBoothPlacement?: "outside" | "inside";
}) {
  return (
    <DocumentRenderer
      document={document}
      invitationSlug={invitationSlug}
      invitationId={invitationId}
      guestName={guestName}
      welcomeSection={welcomeSection}
      photoBoothPlacement={photoBoothPlacement}
      renderMode="published"
      applyDocumentTheme
    />
  );
}
