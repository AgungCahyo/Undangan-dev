"use client";

import { useEffect, useState } from "react";
import {
  fetchGuestLinkBySlug,
  recordGuestView,
  type PublicGuestProfile,
} from "@/src/lib/guest-link-service";
import { InvitationShell } from "@/src/components/invitation/InvitationShell";
import { InvitationSections } from "@/src/components/invitation/InvitationSections";
import { GuestExperienceWelcome } from "./GuestExperienceWelcome";

export function LegacyRootGuestView({
  guestName,
  guestSlug,
  accessToken,
  initialGuestTouch = null,
}: {
  guestName: string;
  guestSlug: string;
  accessToken?: string;
  initialGuestTouch?: PublicGuestProfile | null;
}) {
  const [guestTouch, setGuestTouch] = useState<PublicGuestProfile | null>(
    initialGuestTouch
  );

  useEffect(() => {
    if (!guestSlug) return;
    void recordGuestView(guestSlug, undefined, accessToken);
    if (!initialGuestTouch) {
      void fetchGuestLinkBySlug(guestSlug, undefined, accessToken).then(
        (result) => {
          if (result.success && result.data) {
            setGuestTouch(result.data);
          }
        }
      );
    }
  }, [guestSlug, accessToken, initialGuestTouch]);

  const resolvedName = guestTouch?.name || guestName || "Tamu";

  const welcomeSection = (
    <GuestExperienceWelcome
      templateId="editorial-gold"
      greetingLabel="Kepada Yth."
      guestName={resolvedName}
      relation={guestTouch?.relation}
      personalNote={guestTouch?.personal_note}
    />
  );

  return (
    <InvitationShell photoBoothPlacement="inside" guestName={resolvedName}>
      <InvitationSections
        guestName={resolvedName}
        welcomeSection={welcomeSection}
      />
    </InvitationShell>
  );
}
