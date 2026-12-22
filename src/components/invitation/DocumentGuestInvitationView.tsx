"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Flourish } from "@/src/components/ui/Flourish";
import {
  fetchGuestLinkBySlug,
  recordGuestView,
  type PublicGuestProfile,
} from "@/src/lib/guest-link-service";
import { splitGuestSegment } from "@/src/lib/guest-token";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import { DocumentInvitationView } from "./DocumentInvitationView";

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
}: {
  document: InvitationDocumentV1;
  invitationSlug: string;
  invitationId?: string;
  guestSegment: string;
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
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
      className="flex flex-col items-center px-6 pt-20 pb-6 md:pt-28 md:pb-10 text-center max-w-md mx-auto"
    >
      <p className="eyebrow mb-6">{document.cover.guestGreetingLabel}</p>

      <h1 className="font-display capitalize italic text-[clamp(1.75rem,5vw,2.5rem)] leading-tight text-[var(--text-primary)] mb-2">
        {guestTouch?.name || guestName}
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
    <DocumentInvitationView
      document={document}
      invitationSlug={invitationSlug}
      invitationId={invitationId}
      guestName={guestTouch?.name || guestName}
      welcomeSection={welcomeSection}
      photoBoothPlacement="inside"
    />
  );
}
