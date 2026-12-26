"use client";

import { useMemo, useState } from "react";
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
import { OPEN_PHOTOBOOTH_EVENT } from "@/src/lib/floating-bar";
import { findMusicLibraryTrackBySrc } from "@/src/modules/invitations/music-library";
import { resolveTemplateCapabilities } from "@/src/templates/shared/capabilities";
import { buildInvitationNavigationRegistry } from "@/src/templates/shared/navigation";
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
  /** Editor-only callback when user clicks floating chrome (bar / music widget) inside canvas. */
  onSelectFloatingChrome?: (target: "music" | "features") => void;
  /** When true, omits viewport-fixed floating chrome (LyricsRail / FloatingBar). */
  disableFloatingChrome?: boolean;
  /** Independent React component collection for the active template design system. */
  templateOverrides?: TemplateComponentOverrides;
  /** Keep cover/floating chrome bounded to its scrollable preview frame rather than the outer viewport. */
  containedInFrame?: boolean;
}

const CONTAINED_PREVIEW_STYLES = `
  [data-inv-contained="true"] {
    position: relative;
    min-height: 100%;
    --kn-preview-header-h: 0px;
  }
  [data-inv-contained="true"][data-inv-cover-open="true"] {
    height: 100%;
  }
  [data-inv-contained="true"] [data-inv-cover=""] {
    position: relative !important;
    inset: 0 !important;
    top: 0 !important;
    width: 100% !important;
    height: 100% !important;
    min-height: 100% !important;
    max-height: 100% !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    z-index: 25 !important;
  }
  [data-inv-contained="true"] [data-inv-contained-floating-layer="true"] .fixed {
    position: absolute !important;
    z-index: 30 !important;
  }
  [data-inv-viewport="mobile"] [data-kn-lyrics="mobile"] {
    display: flex !important;
    position: absolute !important;
    left: 0.75rem !important;
    right: 0.75rem !important;
    bottom: 5.25rem !important;
  }
  [data-inv-viewport="mobile"] [data-kn-lyrics="desktop"] {
    display: none !important;
  }
  [data-inv-contained="true"] [data-inv-preview-floating-anchor="bottom"] [data-kn-lyrics="desktop"] {
    top: auto !important;
    bottom: 5.5rem !important;
    right: 1rem !important;
    transform: none !important;
    max-height: 45vh !important;
  }
`;

const EDITOR_FLOATING_STYLES = `
  [data-inv-editor-floating-layer="true"] .fixed,
  [data-inv-contained-floating-layer="true"] .fixed {
    position: absolute !important;
    z-index: 30 !important;
  }
  [data-inv-editor-floating-anchor="bottom"] [data-kn-floating-role="bar"] > *,
  [data-inv-preview-floating-anchor="bottom"] [data-kn-floating-role="bar"] > * {
    left: 0 !important;
    right: 0 !important;
    bottom: 1rem !important;
    padding-inline: 0.75rem !important;
  }
  [data-inv-editor-floating-anchor="bottom"] [data-kn-floating-role="music"] > *,
  [data-inv-preview-floating-anchor="bottom"] [data-kn-floating-role="music"] > * {
    bottom: 4.75rem !important;
    max-width: calc(100% - 1.5rem) !important;
  }
  [data-inv-editor-floating-anchor="bottom"][data-has-floating-bar="false"] [data-kn-floating-role="music"] > *,
  [data-inv-preview-floating-anchor="bottom"][data-has-floating-bar="false"] [data-kn-floating-role="music"] > * {
    bottom: 1rem !important;
  }
  [data-inv-editor-floating-anchor="top"] [data-kn-floating-role="music"] > *,
  [data-inv-preview-floating-anchor="top"] [data-kn-floating-role="music"] > * {
    top: 0.75rem !important;
    right: 0.75rem !important;
    max-width: calc(100% - 1.5rem) !important;
  }
  [data-inv-viewport="mobile"] [data-inv-editor-floating-anchor="bottom"] [data-kn-floating-role="music"][data-kn-floating-pos="bottom-left"] > *,
  [data-inv-viewport="mobile"] [data-inv-preview-floating-anchor="bottom"] [data-kn-floating-role="music"][data-kn-floating-pos="bottom-left"] > * {
    left: 0.75rem !important;
    right: auto !important;
  }
  [data-inv-viewport="mobile"] [data-inv-editor-floating-anchor="bottom"] [data-kn-floating-role="music"][data-kn-floating-pos="bottom-right"] > *,
  [data-inv-viewport="mobile"] [data-inv-preview-floating-anchor="bottom"] [data-kn-floating-role="music"][data-kn-floating-pos="bottom-right"] > * {
    right: 0.75rem !important;
    left: auto !important;
  }
  [data-inv-editor-floating-layer="true"] [data-kn-floating-role="music"] [role="region"],
  [data-inv-contained-floating-layer="true"] [data-kn-floating-role="music"] [role="region"] {
    max-width: calc(100% - 1.5rem) !important;
  }
  [data-inv-editor-floating-layer="true"] [data-kn-floating-role="bar"] [role="toolbar"] {
    cursor: pointer;
    transition: box-shadow 150ms ease;
  }
  [data-inv-editor-floating-layer="true"] [data-kn-floating-role="bar"] [role="toolbar"]:hover,
  [data-inv-editor-floating-layer="true"] [data-kn-floating-role="music"] > *:hover {
    box-shadow: 0 0 0 2px var(--accent), 0 10px 24px -10px rgba(0,0,0,0.3) !important;
  }
`;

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
  onSelectFloatingChrome,
  disableFloatingChrome = false,
  templateOverrides,
  containedInFrame = false,
}: InvitationShellProps) {
  const runtime = useInvitationRuntime();
  const effectiveRenderMode: InvitationRenderMode =
    renderModeProp ?? runtime.renderMode ?? "published";
  const isEditorMode = effectiveRenderMode === "editor";

  const [showOpening, setShowOpening] = useState(!skipOpening);
  const [autoOpenCamera, setAutoOpenCamera] = useState(autoOpenCameraProp);

  const resolvedCapabilities = useMemo(() => {
    if (runtime.capabilities) return runtime.capabilities;
    if (!doc) return undefined;
    return resolveTemplateCapabilities({
      templateId: doc.template?.id ?? runtime.templateId ?? "editorial-gold",
      templateVersion: runtime.templateVersion ?? doc.template?.version,
      document: doc,
      renderMode: effectiveRenderMode,
      entitlements: runtime.entitlements,
    });
  }, [runtime.capabilities, runtime.templateId, runtime.templateVersion, runtime.entitlements, doc, effectiveRenderMode]);

  const isGuestPage = photoBoothPlacement === "inside";
  const showPhotoBooth =
    !disableFloatingChrome &&
    (resolvedCapabilities
      ? resolvedCapabilities.photobooth.visible &&
        resolvedCapabilities.photobooth.runtimeAvailable
      : doc
        ? doc.features.photoBooth
        : true);
  const mountPhotoBoothModal = showPhotoBooth;
  const floatingBarDocEnabled = doc ? doc.features.floatingBar !== false : true;
  // Archived v1 templates retain their frozen legacy *FloatingBar components;
  // ARCHIVED_V1_CAPABILITIES.floatingBar === false only denotes no unified Phase 2F drawer.
  const preserveLegacyArchivedBar =
    Boolean(runtime.isArchivedTemplateVersion) &&
    Boolean(templateOverrides?.floatingBar) &&
    floatingBarDocEnabled;
  const showFloatingBar =
    !disableFloatingChrome &&
    (preserveLegacyArchivedBar ||
      (resolvedCapabilities
        ? resolvedCapabilities.floatingBar.visible
        : floatingBarDocEnabled));

  const musicEnabled = resolvedCapabilities
    ? resolvedCapabilities.music.visible
    : doc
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

  const showStandaloneMusicWidget =
    !disableFloatingChrome &&
    musicEnabled &&
    effectivePlayerPosition !== "floating-bar" &&
    playerStyle !== "hidden";
  const showTopMusicWidget =
    showStandaloneMusicWidget && effectivePlayerPosition === "top-right";
  const showBottomMusicWidget =
    showStandaloneMusicWidget && effectivePlayerPosition !== "top-right";

  const showLyricsRail =
    !disableFloatingChrome &&
    !isEditorMode &&
    musicEnabled &&
    (resolvedCapabilities
      ? resolvedCapabilities.lyrics.visible
      : doc
        ? doc.features.lyricsRail &&
          Boolean(doc.audio?.lyricsSrc?.trim() || doc.audio?.lyricsText?.trim())
        : true);
  const hasGameSection = resolvedCapabilities
    ? resolvedCapabilities.miniGame.visible
    : doc
      ? doc.sections.some((section) => section.visible && section.type === "catch_the_love")
      : true;
  const showThemeMenu = doc ? doc.theme.allowGuestThemeSwitch : false;
  const floatingBarSections = buildInvitationNavigationRegistry(doc, {
    showGameButton: hasGameSection,
    capabilities: resolvedCapabilities,
  });
  const showPhotoWallEntry = resolvedCapabilities
    ? !disableFloatingChrome && resolvedCapabilities.photoWall.visible
    : showPhotoBooth;
  const photoWallHref = runtime.invitationSlug
    ? `/i/${encodeURIComponent(runtime.invitationSlug)}/wall`
    : !doc
      ? "/photowall"
      : null;

  // Handle deep-link ?camera=open (published public page only)
  useCameraDeepLink(
    setShowOpening,
    setAutoOpenCamera,
    effectiveRenderMode === "published" && !isGuestPage && mountPhotoBoothModal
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
      {!disableFloatingChrome && musicEnabled && <MusicWidgetComp />}
      {showFloatingBar && (
        <FloatingBarComp
          showThemeMenu={showThemeMenu}
          showGameButton={hasGameSection}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicInBar}
          sections={floatingBarSections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWallEntry}
          renderMode={effectiveRenderMode}
        />
      )}
    </>
  );

  const handleEditorFloatingBarClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const label = target?.closest("button")?.getAttribute("aria-label") ?? "";
    const isMusicButton =
      (label.includes("Jeda ") || label.includes("Putar ")) &&
      !label.toLowerCase().includes("auto scroll");
    const isPhotoBoothButton = /photo\s*booth|kamera/i.test(label);
    if (isPhotoBoothButton && mountPhotoBoothModal) {
      e.preventDefault();
      e.stopPropagation();
      onSelectFloatingChrome?.("features");
      window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT));
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    onSelectFloatingChrome?.(isMusicButton ? "music" : "features");
  };

  const handleEditorMusicWidgetClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectFloatingChrome?.("music");
  };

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
            maker={doc ? (doc.maker ?? null) : undefined}
          />
        ) : (
          <div className="relative" data-inv-editor-floating-layer="true">
            {!disableFloatingChrome && (
              <style
                data-inv-editor-floating-style=""
                dangerouslySetInnerHTML={{ __html: EDITOR_FLOATING_STYLES }}
              />
            )}

            {showTopMusicWidget && (
              <div
                data-inv-editor-floating-anchor="top"
                className="sticky top-0 inset-x-0 h-0 z-30 pointer-events-none"
              >
                <div className="relative w-full h-0">
                  <div
                    data-kn-floating-role="music"
                    data-kn-floating-pos={effectivePlayerPosition}
                    onClickCapture={handleEditorMusicWidgetClickCapture}
                    title="Klik untuk mengatur pemutar musik"
                  >
                    <MusicWidgetComp />
                  </div>
                </div>
              </div>
            )}

            <main>{children}</main>

            <FooterComp
              coupleLabel={doc?.couple.displayPair}
              maker={doc ? (doc.maker ?? null) : undefined}
            />

            {(showBottomMusicWidget || showFloatingBar) && (
              <div
                data-inv-editor-floating-anchor="bottom"
                data-has-floating-bar={showFloatingBar ? "true" : "false"}
                className="sticky bottom-0 inset-x-0 h-0 z-30 pointer-events-none"
              >
                <div className="relative w-full h-0">
                  {showBottomMusicWidget && (
                    <div
                      data-kn-floating-role="music"
                      data-kn-floating-pos={effectivePlayerPosition}
                      onClickCapture={handleEditorMusicWidgetClickCapture}
                      title="Klik untuk mengatur pemutar musik"
                    >
                      <MusicWidgetComp />
                    </div>
                  )}
                  {showFloatingBar && (
                    <div
                      data-kn-floating-role="bar"
                      onClickCapture={handleEditorFloatingBarClickCapture}
                      title="Klik untuk mengatur menu melayang"
                    >
                      <FloatingBarComp
                        showThemeMenu={showThemeMenu}
                        showGameButton={hasGameSection}
                        showPhotoBooth={showPhotoBooth}
                        showMusicButton={showMusicInBar}
                        sections={floatingBarSections}
                        photoWallHref={photoWallHref}
                        showPhotoWall={showPhotoWallEntry}
                        renderMode={effectiveRenderMode}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
            {mountPhotoBoothModal && <PhotoBooth guestName={guestName} />}
          </div>
        )
      ) : containedInFrame ? (
        <div
          className="relative h-full min-h-full"
          data-inv-contained="true"
          data-inv-cover-open={openingVisible ? "true" : "false"}
        >
          <style
            data-inv-contained-style=""
            dangerouslySetInnerHTML={{
              __html: `${CONTAINED_PREVIEW_STYLES}\n${EDITOR_FLOATING_STYLES}`,
            }}
          />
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
                maker={doc ? (doc.maker ?? null) : undefined}
              />
            )}
          </AnimatePresence>

          {!openingVisible && (
            <div className="relative min-h-full bg-[var(--bg-primary)]" data-inv-contained-floating-layer="true">
              {showTopMusicWidget && (
                <div
                  data-inv-preview-floating-anchor="top"
                  className="sticky top-0 inset-x-0 h-0 z-30 pointer-events-none"
                >
                  <div className="relative w-full h-0">
                    <div
                      data-kn-floating-role="music"
                      data-kn-floating-pos={effectivePlayerPosition}
                    >
                      <MusicWidgetComp />
                    </div>
                  </div>
                </div>
              )}

              <motion.main
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: skipOpening ? 0.2 : 0.8, ease: [0.25, 0.1, 0.25, 1] }}
              >
                {children}
                {isGuestPage && mountPhotoBoothModal && (
                  <PhotoBooth guestName={guestName} autoOpen={autoOpenCamera} />
                )}
                {isGuestPage && (
                  <FooterComp
                    coupleLabel={doc?.couple.displayPair}
                    maker={doc ? (doc.maker ?? null) : undefined}
                  />
                )}
              </motion.main>

              {!isGuestPage && mountPhotoBoothModal && (
                <PhotoBooth autoOpen={autoOpenCamera} />
              )}
              {!isGuestPage && (
                <FooterComp
                  coupleLabel={doc?.couple.displayPair}
                  maker={doc ? (doc.maker ?? null) : undefined}
                />
              )}

              {(showBottomMusicWidget || showFloatingBar || showLyricsRail) && (
                <div
                  data-inv-preview-floating-anchor="bottom"
                  data-has-floating-bar={showFloatingBar ? "true" : "false"}
                  className="sticky bottom-0 inset-x-0 h-0 z-40 pointer-events-none"
                >
                  <div className="relative w-full h-0">
                    {showLyricsRail && (
                      <LyricsRail
                        lyricsSrc={doc?.audio?.lyricsSrc}
                        lyricsText={doc?.audio?.lyricsText}
                      />
                    )}
                    {showBottomMusicWidget && (
                      <div
                        data-kn-floating-role="music"
                        data-kn-floating-pos={effectivePlayerPosition}
                      >
                        <MusicWidgetComp />
                      </div>
                    )}
                    {showFloatingBar && (
                      <div data-kn-floating-role="bar">
                        <FloatingBarComp
                          showThemeMenu={showThemeMenu}
                          showGameButton={hasGameSection}
                          showPhotoBooth={showPhotoBooth}
                          showMusicButton={showMusicInBar}
                          sections={floatingBarSections}
                          photoWallHref={photoWallHref}
                          showPhotoWall={showPhotoWallEntry}
                          renderMode={effectiveRenderMode}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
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
                maker={doc ? (doc.maker ?? null) : undefined}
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
                {isGuestPage && mountPhotoBoothModal && (
                  <PhotoBooth guestName={guestName} autoOpen={autoOpenCamera} />
                )}
                {isGuestPage && chrome}
              </motion.main>
              {!isGuestPage && mountPhotoBoothModal && <PhotoBooth autoOpen={autoOpenCamera} />}
              {!isGuestPage && chrome}
            </>
          )}
        </>
      )}
    </MusicProvider>
  );
}
