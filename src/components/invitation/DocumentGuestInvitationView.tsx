"use client";

import { useEffect, useState } from "react";
import {
  fetchGuestLinkBySlug,
  recordGuestView,
  type PublicGuestProfile,
} from "@/src/lib/guest-link-service";
import { splitGuestSegment } from "@/src/lib/guest-token";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import type { InvitationEntitlementFlags } from "@/src/templates/shared/capabilities";
import { DocumentInvitationView } from "./DocumentInvitationView";
import { GuestExperienceWelcome } from "./GuestExperienceWelcome";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function DocumentGuestInvitationView({
  document,
  invitationSlug,
  invitationId,
  guestSegment,
  entitlements,
}: {
  document: InvitationDocumentV1;
  invitationSlug: string;
  invitationId?: string;
  guestSegment: string;
  entitlements?: InvitationEntitlementFlags | null;
}) {
  const { slug: nameSlug, token: accessToken } = splitGuestSegment(guestSegment);
  const decoded = nameSlug ? safeDecode(nameSlug) : "";
  const guestName = decoded || "Tamu";
  const [guestTouch, setGuestTouch] = useState<PublicGuestProfile | null>(null);

  useEffect(() => {
    if (!nameSlug) return;
    void recordGuestView(nameSlug, invitationSlug, accessToken ?? undefined);
    void fetchGuestLinkBySlug(nameSlug, invitationSlug, accessToken ?? undefined).then((res) => {
      if (res.success && res.data) {
        setGuestTouch(res.data);
      }
    });
  }, [nameSlug, invitationSlug, accessToken]);

  const welcomeSection = (
    <GuestExperienceWelcome
      templateId={document.template?.id}
      templateVersion={document.template?.version}
      greetingLabel={document.cover.guestGreetingLabel}
      guestName={guestTouch?.name || guestName}
      relation={guestTouch?.relation}
      personalNote={guestTouch?.personal_note}
    />
  );

  return (
    <DocumentInvitationView
      document={document}
      invitationSlug={invitationSlug}
      invitationId={invitationId}
      guestName={guestTouch?.name || guestName}
      welcomeSection={welcomeSection}
      photoBoothPlacement="inside"
      entitlements={entitlements}
    />
  );
}
