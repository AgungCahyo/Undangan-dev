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

export function NoirFooter({
  coupleLabel,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedLabel =
    coupleLabel !== undefined
      ? coupleLabel.trim() || "The Noir"
      : invitation.closing.couple;

  return (
    <footer
      data-kn-template-component="noir-footer"
      className="bg-[#09070a] border-t border-[var(--nr-rule-soft)] pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-24"
    >
      <div className="nr-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <p className="nr-mono text-[10px] text-[var(--nr-muted)] nr-num">
          &copy; {year} &mdash; {resolvedLabel}
        </p>
        <p className="nr-mono text-[10px] text-[var(--nr-muted)]">
          Fin · {maker ? (
            maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--nr-silver)] underline underline-offset-4 hover:text-[var(--nr-accent-text)] transition-colors"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[var(--nr-silver)]">{maker.name}</span>
            )
          ) : (
            <span className="text-[var(--nr-silver)]">KalaNikah</span>
          )}
        </p>
      </div>
    </footer>
  );
}

export function NoirMusicWidget() {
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
    <div data-kn-template-component="noir-music-widget" className={posClass}>
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
        aria-pressed={isPlaying}
        className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border border-[var(--nr-rule)] bg-[#141016]/90 backdrop-blur-md text-[var(--nr-ivory)] hover:border-[var(--nr-accent-text)] hover:text-[var(--nr-accent-text)] transition-colors max-w-[calc(100vw-1.5rem)] cursor-pointer"
      >
        {playerStyle === "vinyl" ? (
          <Disc3
            size={15}
            aria-hidden="true"
            className={isPlaying ? "nr-disc-spin shrink-0" : "shrink-0"}
          />
        ) : isPlaying ? (
          <Pause size={14} aria-hidden="true" className="shrink-0" />
        ) : (
          <Play size={14} aria-hidden="true" className="shrink-0" />
        )}
        <span className="nr-mono text-[10px] max-w-[130px] truncate">{trackTitle}</span>
      </button>
    </div>
  );
}

export function NoirFloatingBar({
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
      data-kn-template-component="noir-floating-bar"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-6 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        onKeyDown={(e) => {
          if (e.key === "Escape" && themeOpen) setThemeOpen(false);
        }}
        className="relative pointer-events-auto inline-flex items-center max-w-full border border-[var(--nr-rule)] bg-[#141016]/92 backdrop-blur-md text-[var(--nr-ivory)]"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          triggerClassName="h-11 w-11 min-w-[44px] border-r border-[var(--nr-rule-soft)] inline-flex items-center justify-center text-[var(--nr-ivory)] hover:bg-[#241d26] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--nr-accent-text)] cursor-pointer"
          theme={{
            panelBg: "#151217",
            panelText: "var(--nr-ivory)",
            panelMuted: "var(--nr-silver)",
            borderColor: "var(--nr-rule)",
            accentColor: "var(--nr-oxblood)",
            onAccentColor: "var(--nr-on-oxblood)",
            radius: "0px",
          }}
        />
        {themeOpen && showThemeMenu && (
          <div className="absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 w-[min(17.5rem,calc(100vw-2rem))] border border-[var(--nr-rule)] bg-[#151217] text-[var(--nr-ivory)] p-4 z-50">
            <p className="nr-mono text-[10px] mb-3 text-[var(--nr-silver)]">Nuansa Warna</p>
            <div className="grid grid-cols-5 gap-1 justify-items-center">
              {themeCtrl.themeNames.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-label={themeCtrl.themes[t].label}
                  onClick={() => themeCtrl.setTheme(t)}
                  className="flex h-11 w-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--nr-accent-text)] cursor-pointer"
                >
                  <span
                    className={`block h-8 w-8 border transition-transform hover:scale-105 ${
                      themeCtrl.currentTheme === t
                        ? "ring-2 ring-[var(--nr-ivory)] ring-offset-1 ring-offset-[#151217] border-transparent"
                        : "border-[var(--nr-rule)]"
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
            className="h-11 min-w-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 text-[var(--nr-ivory)] hover:bg-[#241d26] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--nr-accent-text)] cursor-pointer"
          >
            {isPlaying ? (
              <Pause size={14} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Play size={14} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="hidden sm:inline nr-mono text-[10px]">
              {isPlaying ? "Jeda" : "Score"}
            </span>
          </button>
        )}

        {showThemeMenu && (
          <button
            type="button"
            onClick={() => setThemeOpen((v) => !v)}
            aria-label="Pilih tema warna"
            aria-expanded={themeOpen}
            className="h-11 w-11 border-l border-[var(--nr-rule-soft)] inline-flex items-center justify-center text-[var(--nr-ivory)] hover:bg-[#241d26] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--nr-accent-text)] cursor-pointer"
          >
            <Palette size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}

        {showGameButton && (
          <button
            type="button"
            onClick={scrollToGameSection}
            aria-label="Ke permainan"
            className="h-11 w-11 border-l border-[var(--nr-rule-soft)] inline-flex items-center justify-center text-[var(--nr-ivory)] hover:bg-[#241d26] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--nr-accent-text)] cursor-pointer"
          >
            <Gamepad2 size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}

        {showPhotoBooth && (
          <button
            type="button"
            onClick={triggerPhotoBoothModal}
            aria-label="Buka Photo Booth"
            className="h-11 min-w-[44px] px-4 border-l border-[var(--nr-oxblood)] inline-flex items-center justify-center gap-1.5 bg-[var(--nr-oxblood)] text-[var(--nr-on-oxblood)] hover:bg-[var(--nr-oxblood-deep)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--nr-ivory)] cursor-pointer"
          >
            <Camera size={14} strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline nr-mono text-[10px]">Booth</span>
          </button>
        )}
      </div>
    </div>
  );
}
