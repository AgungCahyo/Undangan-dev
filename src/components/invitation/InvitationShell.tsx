"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MusicProvider } from "@/src/context/MusicContext";
import { Opening } from "@/src/components/Opening";
import { Footer } from "@/src/components/Footer";
import { FloatingBar } from "@/src/components/FloatingBar";
import { LyricsRail } from "@/src/components/LyricsRail";
import { PhotoBooth } from "@/src/components/PhotoBooth";
import { useCameraDeepLink } from "@/src/hooks/useCameraDeepLink";

import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

interface InvitationShellProps {
  children: React.ReactNode;
  /** PhotoBooth placement: "outside" = after </main> (public page), "inside" = inside <main> (guest page) */
  photoBoothPlacement?: "outside" | "inside";
  /** Auto-open PhotoBooth from deep-link `?camera=open` (public page only) */
  autoOpenCamera?: boolean;
  /** Guest name for personalized Opening (guest page only) */
  guestName?: string;
  /** Optional canonical invitation document to drive shell chrome and audio. */
  document?: InvitationDocumentV1;
}

export function InvitationShell({
  children,
  photoBoothPlacement = "outside",
  autoOpenCamera: autoOpenCameraProp = false,
  guestName,
  document: doc,
}: InvitationShellProps) {
  const [showOpening, setShowOpening] = useState(true);
  const [autoOpenCamera, setAutoOpenCamera] = useState(autoOpenCameraProp);

  const isGuestPage = photoBoothPlacement === "inside";
  const showPhotoBooth = doc ? doc.features.photoBooth : true;
  const showFloatingBar = doc ? doc.features.floatingBar : true;
  const showLyricsRail = doc ? doc.features.lyricsRail && Boolean(doc.audio?.lyricsSrc) : true;
  const hasGameSection = doc
    ? doc.sections.some((section) => section.visible && section.type === "catch_the_love")
    : true;
  const showThemeMenu = doc ? doc.theme.allowGuestThemeSwitch : true;
  const audioSrc = doc ? (doc.audio?.src ?? null) : undefined;

  // Handle deep-link ?camera=open (public page only)
  useCameraDeepLink(setShowOpening, setAutoOpenCamera, !isGuestPage && showPhotoBooth);

  const chrome = (
    <>
      <Footer
        coupleLabel={doc?.couple.displayPair}
        maker={doc ? (doc.maker ?? null) : undefined}
      />
      {showLyricsRail && <LyricsRail lyricsSrc={doc?.audio?.lyricsSrc} />}
      {showFloatingBar && (
        <FloatingBar
          showThemeMenu={showThemeMenu}
          showGameButton={hasGameSection}
          showPhotoBooth={showPhotoBooth}
        />
      )}
    </>
  );

  return (
    <MusicProvider audioSrc={audioSrc}>
      <AnimatePresence mode="wait">
        {showOpening && (
          <Opening
            key="opening"
            onEnter={() => setShowOpening(false)}
            guestName={guestName}
            cover={doc?.cover}
            bride={doc?.couple.bride}
            groom={doc?.couple.groom}
            displayDate={doc?.wedding.displayDate}
          />
        )}
      </AnimatePresence>

      {!showOpening && (
        <>
          <motion.main
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
          >
            {children}
            {isGuestPage && showPhotoBooth && (
              <PhotoBooth guestName={guestName} autoOpen={autoOpenCamera} />
            )}
            {isGuestPage && chrome}
          </motion.main>
          {!isGuestPage && showPhotoBooth && <PhotoBooth autoOpen={autoOpenCamera} />}
          {!isGuestPage && chrome}
        </>
      )}
    </MusicProvider>
  );
}