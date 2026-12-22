"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Flourish } from "@/src/components/ui/Flourish";
import {
  fetchGuestLinkBySlug,
  recordGuestView,
  type PublicGuestProfile,
} from "@/src/lib/guest-link-service";
import { InvitationShell } from "@/src/components/invitation/InvitationShell";
import { InvitationSections } from "@/src/components/invitation/InvitationSections";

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
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
      className="flex flex-col items-center px-6 pt-20 pb-6 md:pt-28 md:pb-10 text-center max-w-md mx-auto"
    >
      <p className="eyebrow mb-6">Kepada Yth.</p>
      <h1 className="font-display capitalize italic text-[clamp(1.75rem,5vw,2.5rem)] leading-tight text-[var(--text-primary)] mb-2">
        {resolvedName}
      </h1>
      {guestTouch?.relation ? (
        <p className="text-xs text-[var(--text-tertiary)] font-body italic mb-6">
          {guestTouch.relation}
        </p>
      ) : (
        <div className="mb-6" />
      )}
      <Flourish className="mx-auto mb-8 text-[var(--accent-muted)]" />
      {guestTouch?.personal_note ? (
        <p className="font-display italic text-base md:text-lg text-[var(--text-primary)] leading-relaxed border-l-2 border-[var(--accent)] pl-4 text-left max-w-xs mx-auto">
          {guestTouch.personal_note}
        </p>
      ) : (
        <p className="font-body text-sm md:text-[0.95rem] text-[var(--text-secondary)] leading-relaxed">
          Dengan hormat kami mengundang Bapak/Ibu/Saudara/i untuk hadir
          dan memberikan doa restu pada pernikahan kami.
        </p>
      )}
    </motion.section>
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
