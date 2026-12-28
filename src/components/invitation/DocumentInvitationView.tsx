"use client";

import type { ReactNode } from "react";
import { DocumentRenderer } from "./DocumentRenderer";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import type { InvitationEntitlementFlags } from "@/src/templates/shared/capabilities";

export function DocumentInvitationView({
  document,
  invitationSlug,
  invitationId,
  guestName,
  welcomeSection,
  photoBoothPlacement = "outside",
  entitlements,
}: {
  document: InvitationDocumentV1;
  invitationSlug?: string;
  invitationId?: string;
  guestName?: string;
  welcomeSection?: ReactNode;
  photoBoothPlacement?: "outside" | "inside";
  entitlements?: InvitationEntitlementFlags | null;
}) {
  return (
    <DocumentRenderer
      document={document}
      invitationSlug={invitationSlug}
      invitationId={invitationId}
      guestName={guestName}
      welcomeSection={welcomeSection}
      photoBoothPlacement={photoBoothPlacement}
      entitlements={entitlements}
      renderMode="published"
      applyDocumentTheme
    />
  );
}
