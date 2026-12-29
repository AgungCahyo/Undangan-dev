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
import { BotanicalSprig } from "./BotanicalMotifs";

export function BotanicalFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";
  return (
    <footer
      data-kn-template-component="botanical-footer"
      className="bg-[var(--bg-secondary)] border-t border-[var(--accent)]/20 pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-28 text-center"
    >
      <div className="section-inner space-y-3">
        <BotanicalSprig className="w-10 h-5 mx-auto text-[var(--accent)]/70" />
        <p className="font-body text-xs text-[var(--text-tertiary)]">
          &copy; {year} {resolvedCoupleLabel}
        </p>
        {maker && (
          <p className="font-body text-[11px] text-[var(--text-tertiary)]">
            {maker.name}
          </p>
        )}
      </div>
    </footer>
  );
}

export function BotanicalMusicWidget() {
  const { hasAudio, isPlaying, toggleMusic, trackTitle, playerStyle, playerPosition } =
    useMusic();
  if (!hasAudio || playerPosition === "floating-bar" || playerStyle === "hidden") {
    return null;
  }

  const posClass =
    playerPosition === "top-right"
      ? "fixed top-[calc(var(--kn-preview-header-h,0px)+max(1rem,env(safe-area-inset-top)))] right-3 md:right-4 z-40 pointer-events-auto"
      : playerPosition === "bottom-left"
        ? "fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 left-3 md:left-4 z-40 pointer-events-auto"
        : "fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 right-3 md:right-4 z-40 pointer-events-auto";

  return (
    <div data-kn-template-component="botanical-music-widget" className={posClass}>
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full border border-[var(--accent)]/40 bg-[var(--bg-elevated)]/95 text-[var(--text-primary)] shadow-md backdrop-blur-sm max-w-[calc(100vw-1.5rem)]"
      >
        {playerStyle === "vinyl" ? (
          <Disc3 size={15} className={isPlaying ? "animate-spin text-[var(--accent)] shrink-0" : "text-[var(--accent)] shrink-0"} />
        ) : isPlaying ? (
          <Pause size={14} className="text-[var(--accent)] shrink-0" />
        ) : (
          <Play size={14} className="text-[var(--accent)] shrink-0" />
        )}
        <span className="font-body text-xs max-w-[140px] truncate">{trackTitle}</span>
      </button>
    </div>
  );
}

export function BotanicalFloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
}: TemplateFloatingBarProps) {
  const { isPlaying, toggleMusic, trackTitle } = useMusic();
  const themeCtrl = useTemplateThemeControls();
  const [themeOpen, setThemeOpen] = useState(false);

  return (
    <div
      data-kn-template-component="botanical-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-6 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        className="relative pointer-events-auto inline-flex items-center max-w-full gap-1 rounded-full border border-[var(--accent)]/35 bg-[var(--bg-elevated)]/95 px-2 py-1.5 shadow-lg backdrop-blur-md"
      >
        {themeOpen && showThemeMenu && (
          <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-[min(17rem,calc(100vw-2rem))] border border-[var(--border)] bg-[var(--bg-elevated)] rounded-2xl p-3.5 shadow-xl z-50">
            <p className="eyebrow mb-2.5">Palet Warna</p>
            <div className="grid grid-cols-5 gap-1 justify-items-center">
              {themeCtrl.themeNames.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-label={themeCtrl.themes[t].label}
                  onClick={() => themeCtrl.setTheme(t)}
                  className="flex h-11 w-11 items-center justify-center rounded-full cursor-pointer"
                >
                  <span
                    className={`block h-8 w-8 rounded-full border ${
                      themeCtrl.currentTheme === t
                        ? "ring-2 ring-[var(--accent)] border-transparent"
                        : "border-[var(--border)]"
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
            className="h-11 min-w-[44px] px-3 rounded-full inline-flex items-center justify-center gap-1.5 font-body text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
            <span className="hidden sm:inline">{isPlaying ? "Jeda" : "Musik"}</span>
          </button>
        )}

        {showThemeMenu && (
          <button
            type="button"
            onClick={() => setThemeOpen((v) => !v)}
            aria-label="Pilih tema warna"
            className="h-11 w-11 rounded-full inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
          >
            <Palette size={16} />
          </button>
        )}

        {showGameButton && (
          <button
            type="button"
            onClick={scrollToGameSection}
            aria-label="Ke permainan"
            className="h-11 w-11 rounded-full inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
          >
            <Gamepad2 size={16} />
          </button>
        )}

        {showPhotoBooth && (
          <button
            type="button"
            onClick={triggerPhotoBoothModal}
            aria-label="Buka Photo Booth"
            className="h-11 min-w-[44px] px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 bg-[var(--accent)] text-white font-body text-xs"
          >
            <Camera size={15} />
            <span className="hidden sm:inline">Photo</span>
          </button>
        )}
      </div>
    </div>
  );
}
