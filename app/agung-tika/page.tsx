"use client";

import { InvitationShell } from "@/src/components/invitation/InvitationShell";
import { InvitationSections } from "@/src/components/invitation/InvitationSections";

/**
 * Backward-compatible preserved route for the Agung & Ayu wedding invitation
 * formerly mounted at `/`. Keeps all legacy assets and sections intact.
 */
export default function AgungTikaInvitationPage() {
  return (
    <InvitationShell photoBoothPlacement="outside">
      <InvitationSections />
    </InvitationShell>
  );
}
