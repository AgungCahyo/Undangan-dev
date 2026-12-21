"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MusicProvider } from "@/src/context/MusicContext";
import {
  useInvitationRuntime,
  type InvitationRenderMode,
} from "@/src/context/InvitationRuntimeContext";
import { Opening } from "@/src/components/Opening";
import { Footer } from "@/src/components/Footer";
import { FloatingBar } from "@/src/components/FloatingBar";
import { FloatingMusicWidget } from "@/src/components/FloatingMusicWidget";
import { LyricsRail } from "@/src/components/LyricsRail";
import { PhotoBooth } from "@/src/components/PhotoBooth";
import { useCameraDeepLink } from "@/src/hooks/useCameraDeepLink";

import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import { findMusicLibraryTrackBySrc } from "@/src/modules/invitations/music-library";
import type { TemplateComponentOverrides } from "@/src/templates/types";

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
  /** Explicit rendering mode across editor, preview simulation, and published invitation. */
  renderMode?: InvitationRenderMode;
  /** When true, bypasses the wax-seal Opening screen immediately (Visual Editor body view). */
  skipOpening?: boolean;
  /** Editor-only cover selection indicator. */
  isCoverSelected?: boolean;
  /** Editor-only cover click callback. */
  onSelectCover?: () => void;
  /** When true, omits viewport-fixed floating chrome (LyricsRail / FloatingBar). */
  disableFloatingChrome?: boolean;
  /** Independent React component collection for the active template design system. */
  templateOverrides?: TemplateComponentOverrides;
}

export function InvitationShell({
  children,
  photoBoothPlacement = "outside",
  autoOpenCamera: autoOpenCameraProp = false,
  guestName,
  document: doc,
  renderMode: renderModeProp,
  skipOpening = false,
  isCoverSelected = false,
  onSelectCover,
  disableFloatingChrome = false,
  templateOverrides,
}: InvitationShellProps) {
  const runtime = useInvitationRuntime();
  const effectiveRenderMode: InvitationRenderMode =
    renderModeProp ?? runtime.renderMode ?? "published";
  const isEditorMode = effectiveRenderMode === "editor";

  const [showOpening, setShowOpening] = useState(!skipOpening);
  const [autoOpenCamera, setAutoOpenCamera] = useState(autoOpenCameraProp);

  const isGuestPage = photoBoothPlacement === "inside";
  const showPhotoBooth =
    !disableFloatingChrome && !isEditorMode && (doc ? doc.features.photoBooth : true);
  const showFloatingBar =
    !disableFloatingChrome && !isEditorMode && (doc ? doc.features.floatingBar : true);

  const musicEnabled = doc
    ? doc.features.backgroundMusic !== false && Boolean(doc.audio?.src?.trim())
    : true;
  const audioSrc = doc ? (musicEnabled ? (doc.audio?.src ?? null) : null) : undefined;
  const matchedPreset = findMusicLibraryTrackBySrc(doc?.audio?.src);
  const trackTitle = doc?.audio?.title?.trim() || matchedPreset?.title || "Musik Latar Undangan";
  const artist = doc?.audio?.artist?.trim() || matchedPreset?.artist || "KalaNikah";
  const rawPlayerPosition = doc?.audio?.playerPosition ?? "floating-bar";
  const playerStyle = doc?.audio?.playerStyle ?? "minimal";
  // Ensure guests always have a clear Play/Pause control even when FloatingBar is turned off.
  const effectivePlayerPosition =
    !showFloatingBar && rawPlayerPosition === "floating-bar" ? "bottom-right" : rawPlayerPosition;
  const showMusicInBar =
    musicEnabled && (effectivePlayerPosition === "floating-bar" || playerStyle === "hidden");

  const showLyricsRail =
    !disableFloatingChrome &&
    !isEditorMode &&
    musicEnabled &&
    (doc
      ? doc.features.lyricsRail &&
        Boolean(doc.audio?.lyricsSrc?.trim() || doc.audio?.lyricsText?.trim())
      : true);
  const hasGameSection = doc
    ? doc.sections.some((section) => section.visible && section.type === "catch_the_love")
    : true;
  const showThemeMenu = doc ? doc.theme.allowGuestThemeSwitch : true;

  // Handle deep-link ?camera=open (published public page only)
  useCameraDeepLink(
    setShowOpening,
    setAutoOpenCamera,
    effectiveRenderMode === "published" && !isGuestPage && showPhotoBooth
  );

  const OpeningComp = templateOverrides?.opening ?? Opening;
  const FooterComp = templateOverrides?.footer ?? Footer;
  const MusicWidgetComp = templateOverrides?.musicWidget ?? FloatingMusicWidget;
  const FloatingBarComp = templateOverrides?.floatingBar ?? FloatingBar;

  const chrome = (
    <>
      <FooterComp
        coupleLabel={doc?.couple.displayPair}
        maker={doc ? (doc.maker ?? null) : undefined}
      />
      {showLyricsRail && (
        <LyricsRail
          lyricsSrc={doc?.audio?.lyricsSrc}
          lyricsText={doc?.audio?.lyricsText}
        />
      )}
      {!disableFloatingChrome && !isEditorMode && musicEnabled && <MusicWidgetComp />}
      {showFloatingBar && (
        <FloatingBarComp
          showThemeMenu={showThemeMenu}
          showGameButton={hasGameSection}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicInBar}
        />
      )}
    </>
  );

  const openingVisible = isEditorMode ? !skipOpening : !skipOpening && showOpening;

  return (
    <MusicProvider
      audioSrc={audioSrc}
      volume={doc?.audio?.volume ?? 0.75}
      startAtSec={doc?.audio?.startAtSec ?? 0}
      loop={doc?.audio?.loop ?? true}
      autoplayOnOpen={doc?.audio?.autoplayOnOpen ?? true}
      trackTitle={trackTitle}
      artist={artist}
      playerStyle={playerStyle}
      playerPosition={effectivePlayerPosition}
      renderMode={effectiveRenderMode}
    >
      {isEditorMode ? (
        openingVisible ? (
          <OpeningComp
            renderMode="editor"
            onEnter={() => {}}
            isSelectedInEditor={isCoverSelected}
            onSelectInEditor={onSelectCover}
            guestName={guestName}
            cover={doc?.cover}
            bride={doc?.couple.bride}
            groom={doc?.couple.groom}
            displayDate={doc?.wedding.displayDate}
          />
        ) : (
          <main>{children}</main>
        )
      ) : (
        <>
          <AnimatePresence mode="wait">
            {openingVisible && (
              <OpeningComp
                key="opening"
                renderMode={effectiveRenderMode}
                onEnter={() => setShowOpening(false)}
                guestName={guestName}
                cover={doc?.cover}
                bride={doc?.couple.bride}
                groom={doc?.couple.groom}
                displayDate={doc?.wedding.displayDate}
              />
            )}
          </AnimatePresence>

          {!openingVisible && (
            <>
              <motion.main
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: skipOpening ? 0.2 : 0.8, ease: [0.25, 0.1, 0.25, 1] }}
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
        </>
      )}
    </MusicProvider>
  );
}
