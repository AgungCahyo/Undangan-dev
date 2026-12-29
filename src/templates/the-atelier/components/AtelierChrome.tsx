"use client";

import { useState } from "react";
import { Camera, Disc3, Gamepad2, Palette, Pause, Play } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { useMusic } from "@/src/context/MusicContext";
import type {
  TemplateFloatingBarProps,
  TemplateFooterProps,
} from "@/src/templates/shared/contracts";
import {
  scrollToGameSection,
  triggerPhotoBoothModal,
  useTemplateThemeControls,
} from "@/src/templates/shared/hooks";
import { FloatingBarNavButton } from "@/src/templates/shared/FloatingBarNav";

export function AtelierFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedLabel = coupleLabel.trim() || "The Atelier";

  return (
    <footer
      data-kn-template-component="atelier-footer"
      className="at-surface-ink border-t border-[#2a2a28] pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-24"
    >
      <div className="at-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <p className="at-mono text-[10px] text-[var(--at-on-dark-muted)] at-num">
          &copy; {year} &mdash; {resolvedLabel}
        </p>
        {maker && (
          <p className="at-mono text-[10px] text-[var(--at-on-dark-muted)]">
            Karya{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--at-on-dark)] underline underline-offset-4 hover:text-[#9cb3ff]"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[var(--at-on-dark)]">{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

export function AtelierMusicWidget() {
  const { hasAudio, isPlaying, toggleMusic, trackTitle, playerStyle, playerPosition } =
    useMusic();
  if (!hasAudio || playerPosition === "floating-bar" || playerStyle === "hidden") {
    return null;
  }

  const posClass =
    playerPosition === "top-right"
      ? "fixed top-[calc(var(--kn-preview-header-h,0px)+max(0.75rem,env(safe-area-inset-top)))] right-3 md:right-5 z-40 pointer-events-auto"
      : playerPosition === "bottom-left"
        ? "fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 left-3 md:left-5 z-40 pointer-events-auto"
        : "fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 right-3 md:right-5 z-40 pointer-events-auto";

  return (
    <div data-kn-template-component="atelier-music-widget" className={posClass}>
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
        aria-pressed={isPlaying}
        className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border border-[#141413] bg-[var(--at-paper)] text-[#141413] hover:bg-[var(--at-cobalt)] hover:text-[var(--at-on-cobalt)] hover:border-[var(--at-cobalt)] transition-colors max-w-[calc(100vw-1.5rem)] cursor-pointer"
      >
        {playerStyle === "vinyl" ? (
          <Disc3
            size={15}
            aria-hidden="true"
            className={isPlaying ? "at-disc-spin shrink-0" : "shrink-0"}
          />
        ) : isPlaying ? (
          <Pause size={14} aria-hidden="true" className="shrink-0" />
        ) : (
          <Play size={14} aria-hidden="true" className="shrink-0" />
        )}
        <span className="at-mono text-[10px] max-w-[130px] truncate">{trackTitle}</span>
      </button>
    </div>
  );
}

export function AtelierFloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
  sections,
  photoWallHref,
  showPhotoWall,
}: TemplateFloatingBarProps) {
  const { isPlaying, toggleMusic, trackTitle } = useMusic();
  const themeCtrl = useTemplateThemeControls();
  const [themeOpen, setThemeOpen] = useState(false);

  return (
    <div
      data-kn-template-component="atelier-floating-bar"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-6 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        onKeyDown={(e) => {
          if (e.key === "Escape" && themeOpen) setThemeOpen(false);
        }}
        className="relative pointer-events-auto inline-flex items-center max-w-full border border-[#141413] bg-[#141413] text-[#f5f3ee]"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          triggerClassName="h-11 w-11 min-w-[44px] border-r border-[#343430] inline-flex items-center justify-center text-[#f5f3ee] hover:bg-[#2a2a28] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9cb3ff] cursor-pointer"
          theme={{
            panelBg: "#141413",
            panelText: "#f5f3ee",
            panelMuted: "#a6a29a",
            borderColor: "#343430",
            accentColor: "var(--at-cobalt)",
            onAccentColor: "var(--at-on-cobalt)",
            radius: "0px",
          }}
        />
        {themeOpen && showThemeMenu && (
          <div className="absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 w-[min(17.5rem,calc(100vw-2rem))] border border-[#141413] bg-[var(--at-paper)] text-[#141413] p-4 z-50">
            <p className="at-mono text-[10px] mb-3 text-[#141413]">Palet Pameran</p>
            <div className="grid grid-cols-5 gap-1 justify-items-center">
              {themeCtrl.themeNames.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-label={themeCtrl.themes[t].label}
                  onClick={() => themeCtrl.setTheme(t)}
                  className="flex h-11 w-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--at-cobalt)] cursor-pointer"
                >
                  <span
                    className={`block h-8 w-8 border transition-transform hover:scale-105 ${
                      themeCtrl.currentTheme === t
                        ? "ring-2 ring-[#141413] ring-offset-1 border-transparent"
                        : "border-[#c8c4bc]"
                    }`}
                    style={{ backgroundColor: themeCtrl.themes[t].accent }}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {showMusicButton && (
          <button
            type="button"
            onClick={toggleMusic}
            aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
            className="h-11 min-w-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 text-[#f5f3ee] hover:bg-[#2a2a28] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9cb3ff] cursor-pointer"
          >
            {isPlaying ? (
              <Pause size={14} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Play size={14} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="hidden sm:inline at-mono text-[10px]">
              {isPlaying ? "Jeda" : "Suara"}
            </span>
          </button>
        )}

        {showThemeMenu && (
          <button
            type="button"
            onClick={() => setThemeOpen((v) => !v)}
            aria-label="Pilih tema warna"
            aria-expanded={themeOpen}
            className="h-11 w-11 border-l border-[#343430] inline-flex items-center justify-center text-[#f5f3ee] hover:bg-[#2a2a28] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9cb3ff] cursor-pointer"
          >
            <Palette size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}

        {showGameButton && (
          <button
            type="button"
            onClick={scrollToGameSection}
            aria-label="Ke permainan"
            className="h-11 w-11 border-l border-[#343430] inline-flex items-center justify-center text-[#f5f3ee] hover:bg-[#2a2a28] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9cb3ff] cursor-pointer"
          >
            <Gamepad2 size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}

        {showPhotoBooth && (
          <button
            type="button"
            onClick={triggerPhotoBoothModal}
            aria-label="Buka Photo Booth"
            className="h-11 min-w-[44px] px-4 border-l border-[var(--at-cobalt)] inline-flex items-center justify-center gap-1.5 bg-[var(--at-cobalt)] text-[var(--at-on-cobalt)] hover:bg-[var(--at-cobalt-deep)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#f5f3ee] cursor-pointer"
          >
            <Camera size={14} strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline at-mono text-[10px]">Booth</span>
          </button>
        )}
      </div>
    </div>
  );
}
