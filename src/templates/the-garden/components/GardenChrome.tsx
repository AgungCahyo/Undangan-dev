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

export function GardenFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedLabel = coupleLabel.trim() || "Herbarium Edition";

  return (
    <footer
      data-kn-template-component="garden-footer"
      className="gd-paper-alt border-t border-[var(--gd-rule)] pt-7 pb-[calc(6.25rem+env(safe-area-inset-bottom))] md:pb-24"
    >
      <div className="gd-container flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left">
        <p className="gd-mono text-[10px] text-[var(--gd-ink-soft)]">
          &copy; {year} &middot; {resolvedLabel}
        </p>
        {maker && (
          <p className="gd-mono text-[10px] text-[var(--gd-muted)]">
            Dibuat dengan{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--gd-ink)] underline underline-offset-4 hover:text-[var(--gd-accent)]"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[var(--gd-ink)]">{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

export function GardenMusicWidget() {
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
    <div data-kn-template-component="garden-music-widget" className={posClass}>
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
        aria-pressed={isPlaying}
        className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border border-[var(--gd-rule)] bg-[var(--gd-card)]/95 text-[var(--gd-ink)] hover:border-[var(--gd-accent)] transition-colors max-w-[calc(100vw-1.5rem)]"
      >
        {playerStyle === "vinyl" ? (
          <Disc3
            size={15}
            aria-hidden="true"
            className={
              isPlaying
                ? "animate-[spin_6s_linear_infinite] text-[var(--gd-accent)] shrink-0"
                : "text-[var(--gd-accent)] shrink-0"
            }
          />
        ) : isPlaying ? (
          <Pause size={14} aria-hidden="true" className="text-[var(--gd-accent)] shrink-0" />
        ) : (
          <Play size={14} aria-hidden="true" className="text-[var(--gd-accent)] shrink-0" />
        )}
        <span className="gd-mono text-[10px] max-w-[130px] truncate text-[var(--gd-ink)]">
          {trackTitle}
        </span>
      </button>
    </div>
  );
}

export function GardenFloatingBar({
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
      data-kn-template-component="garden-floating-bar"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-6 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        onKeyDown={(e) => {
          if (e.key === "Escape" && themeOpen) setThemeOpen(false);
        }}
        className="relative pointer-events-auto inline-flex items-center max-w-full border border-[var(--gd-rule)] bg-[var(--gd-card)]/95 text-[var(--gd-ink)] backdrop-blur-sm"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          triggerClassName="h-11 w-11 min-w-[44px] border-r border-[var(--gd-rule-soft)] inline-flex items-center justify-center text-[var(--gd-ink)] hover:bg-[var(--gd-paper-alt)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--gd-ink)] cursor-pointer"
          theme={{
            panelBg: "var(--gd-card)",
            panelText: "var(--gd-ink)",
            panelMuted: "var(--gd-muted)",
            borderColor: "var(--gd-rule)",
            accentColor: "var(--gd-accent)",
            onAccentColor: "var(--gd-on-accent)",
            radius: "0px",
          }}
        />
        {themeOpen && showThemeMenu && (
          <div className="absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 w-[min(17.5rem,calc(100vw-2rem))] border border-[var(--gd-rule)] bg-[var(--gd-card)] p-4 z-50">
            <p className="gd-mono text-[10px] mb-3 text-[var(--gd-ink)]">Warna Tinta</p>
            <div className="grid grid-cols-5 gap-1 justify-items-center">
              {themeCtrl.themeNames.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-label={themeCtrl.themes[t].label}
                  onClick={() => themeCtrl.setTheme(t)}
                  className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--gd-ink)] cursor-pointer"
                >
                  <span
                    className={`block h-8 w-8 rounded-full border transition-transform hover:scale-105 ${
                      themeCtrl.currentTheme === t
                        ? "ring-2 ring-[var(--gd-ink)] ring-offset-1 border-transparent"
                        : "border-[var(--gd-rule)]"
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
            className="h-11 min-w-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 text-[var(--gd-ink)] hover:bg-[var(--gd-paper-alt)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--gd-ink)] cursor-pointer"
          >
            {isPlaying ? (
              <Pause size={14} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Play size={14} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="hidden sm:inline gd-mono text-[10px]">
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
            className="h-11 w-11 border-l border-[var(--gd-rule-soft)] inline-flex items-center justify-center text-[var(--gd-ink)] hover:bg-[var(--gd-paper-alt)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--gd-ink)]"
          >
            <Palette size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}

        {showGameButton && (
          <button
            type="button"
            onClick={scrollToGameSection}
            aria-label="Ke permainan"
            className="h-11 w-11 border-l border-[var(--gd-rule-soft)] inline-flex items-center justify-center text-[var(--gd-ink)] hover:bg-[var(--gd-paper-alt)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--gd-ink)]"
          >
            <Gamepad2 size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}

        {showPhotoBooth && (
          <button
            type="button"
            onClick={triggerPhotoBoothModal}
            aria-label="Buka Photo Booth"
            className="h-11 min-w-[44px] px-4 border-l border-[var(--gd-accent)] inline-flex items-center justify-center gap-1.5 bg-[var(--gd-accent)] text-[var(--gd-on-accent)] hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--gd-ink)]"
          >
            <Camera size={14} strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline gd-mono text-[10px] text-[var(--gd-on-accent)]">
              Booth
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
