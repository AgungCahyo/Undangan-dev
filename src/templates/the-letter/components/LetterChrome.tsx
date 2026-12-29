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

export function LetterFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedLabel = coupleLabel.trim() || "The Letter";

  return (
    <footer
      data-kn-template-component="letter-footer"
      className="lt-surface-linen border-t border-[var(--lt-rule)] pt-7 pb-[calc(6.25rem+env(safe-area-inset-bottom))] md:pb-24"
    >
      <div className="lt-container flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left">
        <p className="lt-mono text-[10px] text-[var(--lt-ink-soft)]">
          &copy; {year} &middot; {resolvedLabel}
        </p>
        {maker && (
          <p className="lt-mono text-[10px] text-[var(--lt-muted)]">
            Dibuat dengan{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--lt-ink)] underline underline-offset-4 hover:text-[var(--lt-wax)]"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[var(--lt-ink)]">{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

export function LetterMusicWidget() {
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
    <div data-kn-template-component="letter-music-widget" className={posClass}>
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
        aria-pressed={isPlaying}
        className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border border-[var(--lt-rule)] bg-[var(--lt-card)]/95 text-[var(--lt-ink)] hover:border-[var(--lt-wax)] transition-colors max-w-[calc(100vw-1.5rem)] cursor-pointer"
      >
        {playerStyle === "vinyl" ? (
          <Disc3
            size={15}
            aria-hidden="true"
            className={
              isPlaying
                ? "animate-[spin_6s_linear_infinite] text-[var(--lt-wax)] shrink-0"
                : "text-[var(--lt-wax)] shrink-0"
            }
          />
        ) : isPlaying ? (
          <Pause size={14} aria-hidden="true" className="text-[var(--lt-wax)] shrink-0" />
        ) : (
          <Play size={14} aria-hidden="true" className="text-[var(--lt-wax)] shrink-0" />
        )}
        <span className="lt-mono text-[10px] max-w-[130px] truncate text-[var(--lt-ink)]">
          {trackTitle}
        </span>
      </button>
    </div>
  );
}

export function LetterFloatingBar({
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
      data-kn-template-component="letter-floating-bar"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-6 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        onKeyDown={(e) => {
          if (e.key === "Escape" && themeOpen) setThemeOpen(false);
        }}
        className="relative pointer-events-auto inline-flex items-center max-w-full border border-[var(--lt-rule)] bg-[var(--lt-card)]/95 text-[var(--lt-ink)] backdrop-blur-sm shadow-[0_12px_30px_-14px_rgba(45,31,33,0.3)]"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          triggerClassName="h-11 w-11 min-w-[44px] border-r border-[var(--lt-rule-soft)] inline-flex items-center justify-center text-[var(--lt-ink)] hover:bg-[var(--lt-linen)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--lt-ink)] cursor-pointer"
          theme={{
            panelBg: "var(--lt-card)",
            panelText: "var(--lt-ink)",
            panelMuted: "var(--lt-muted)",
            borderColor: "var(--lt-rule)",
            accentColor: "var(--lt-wax-deep)",
            onAccentColor: "var(--lt-on-wax)",
            radius: "0px",
          }}
        />
        {themeOpen && showThemeMenu && (
          <div className="absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 w-[min(17.5rem,calc(100vw-2rem))] border border-[var(--lt-rule)] bg-[var(--lt-card)] p-4 z-50">
            <p className="lt-mono text-[10px] mb-3 text-[var(--lt-ink)]">Tinta &amp; Kertas</p>
            <div className="grid grid-cols-5 gap-1 justify-items-center">
              {themeCtrl.themeNames.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-label={themeCtrl.themes[t].label}
                  onClick={() => themeCtrl.setTheme(t)}
                  className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--lt-ink)] cursor-pointer"
                >
                  <span
                    className={`block h-8 w-8 rounded-full border transition-transform hover:scale-105 ${
                      themeCtrl.currentTheme === t
                        ? "ring-2 ring-[var(--lt-ink)] ring-offset-1 border-transparent"
                        : "border-[var(--lt-rule)]"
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
            className="h-11 min-w-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 text-[var(--lt-ink)] hover:bg-[var(--lt-linen)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--lt-ink)] cursor-pointer"
          >
            {isPlaying ? (
              <Pause size={14} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Play size={14} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="hidden sm:inline lt-mono text-[10px]">
              {isPlaying ? "Jeda" : "Musik"}
            </span>
          </button>
        )}

        {showThemeMenu && (
          <button
            type="button"
            onClick={() => setThemeOpen((v) => !v)}
            aria-label="Pilih tema warna"
            aria-expanded={themeOpen}
            className="h-11 w-11 border-l border-[var(--lt-rule-soft)] inline-flex items-center justify-center text-[var(--lt-ink)] hover:bg-[var(--lt-linen)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--lt-ink)] cursor-pointer"
          >
            <Palette size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}

        {showGameButton && (
          <button
            type="button"
            onClick={scrollToGameSection}
            aria-label="Ke permainan"
            className="h-11 w-11 border-l border-[var(--lt-rule-soft)] inline-flex items-center justify-center text-[var(--lt-ink)] hover:bg-[var(--lt-linen)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--lt-ink)] cursor-pointer"
          >
            <Gamepad2 size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}

        {showPhotoBooth && (
          <button
            type="button"
            onClick={triggerPhotoBoothModal}
            aria-label="Buka Photo Booth"
            className="h-11 min-w-[44px] px-4 border-l border-[var(--lt-wax-deep)] inline-flex items-center justify-center gap-1.5 bg-[var(--lt-wax-deep)] text-[var(--lt-on-wax)] hover:bg-[var(--lt-ink)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--lt-ink)] cursor-pointer"
          >
            <Camera size={14} strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline lt-mono text-[10px] text-[var(--lt-on-wax)]">
              Booth
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
