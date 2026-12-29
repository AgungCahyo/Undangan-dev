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
import { HeritageEngravedRule } from "./HeritageMotifs";

export function HeritageFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedLabel = coupleLabel.trim() || "Undangan Pernikahan";
  return (
    <footer
      data-kn-template-component="heritage-footer"
      className="bg-[var(--bg-secondary)] border-t border-[#C5B293] pt-9 pb-[calc(6.25rem+env(safe-area-inset-bottom))] md:pb-28 text-center"
    >
      <div className="hr-container space-y-3">
        <HeritageEngravedRule className="max-w-[10rem] mx-auto" />
        <p className="hr-eyebrow text-[10px] tracking-[0.26em] text-[#665345]">
          &copy; {year} &middot; {resolvedLabel}
        </p>
        {maker && (
          <p className="hr-italic-serif text-sm text-[var(--text-tertiary)]">
            Dicetak secara digital oleh{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[var(--text-secondary)]">{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

export function HeritageMusicWidget() {
  const { hasAudio, isPlaying, toggleMusic, trackTitle, playerStyle, playerPosition } =
    useMusic();
  if (!hasAudio || playerPosition === "floating-bar" || playerStyle === "hidden") {
    return null;
  }

  const posClass =
    playerPosition === "top-right"
      ? "fixed top-[calc(var(--kn-preview-header-h,0px)+max(1rem,env(safe-area-inset-top)))] right-3 md:right-5 z-40 pointer-events-auto"
      : playerPosition === "bottom-left"
        ? "fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 left-3 md:left-5 z-40 pointer-events-auto"
        : "fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 right-3 md:right-5 z-40 pointer-events-auto";

  return (
    <div data-kn-template-component="heritage-music-widget" className={posClass}>
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
        aria-pressed={isPlaying}
        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 border border-[#B79F7A] bg-[#FAF5EB]/96 text-[#2B1F18] shadow-md backdrop-blur-sm max-w-[calc(100vw-1.5rem)]"
      >
        {playerStyle === "vinyl" ? (
          <Disc3
            size={15}
            className={isPlaying ? "animate-[spin_6s_linear_infinite] text-[#6A2E2B] shrink-0" : "text-[#6A2E2B] shrink-0"}
          />
        ) : isPlaying ? (
          <Pause size={14} className="text-[#6A2E2B] shrink-0" />
        ) : (
          <Play size={14} className="text-[#6A2E2B] shrink-0" />
        )}
        <span className="hr-italic-serif text-sm max-w-[140px] truncate">{trackTitle}</span>
      </button>
    </div>
  );
}

export function HeritageFloatingBar({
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
      data-kn-template-component="heritage-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-7 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        onKeyDown={(e) => {
          if (e.key === "Escape" && themeOpen) setThemeOpen(false);
        }}
        className="relative pointer-events-auto inline-flex items-center max-w-full border border-[#A8916C] bg-[#FAF5EB]/96 text-[#2B1F18] shadow-[0_12px_28px_-12px_rgba(43,31,24,0.35)] backdrop-blur-md"
        style={{ boxShadow: "inset 0 0 0 3px #FAF5EB, inset 0 0 0 4px #D9CAB0, 0 12px 28px -12px rgba(43,31,24,0.32)" }}
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          triggerClassName="h-11 w-11 min-w-[44px] inline-flex items-center justify-center text-[#2B1F18] hover:bg-[#EFE6D5] transition-colors cursor-pointer"
          theme={{
            panelBg: "#FAF5EB",
            panelText: "#2B1F18",
            panelMuted: "#665345",
            borderColor: "#A8916C",
            accentColor: "#6A2E2B",
            onAccentColor: "#FAF5EB",
            radius: "0px",
          }}
        />
        <span aria-hidden="true" className="w-px h-5 bg-[#D4C4A8]" />
        {themeOpen && showThemeMenu && (
          <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-[min(17rem,calc(100vw-2rem))] border border-[#A8916C] bg-[#FAF5EB] p-4 shadow-xl z-50">
            <p className="hr-eyebrow text-[10px] mb-3 text-center">Nuansa Kertas</p>
            <div className="grid grid-cols-5 gap-1 justify-items-center">
              {themeCtrl.themeNames.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-label={themeCtrl.themes[t].label}
                  onClick={() => themeCtrl.setTheme(t)}
                  className="flex h-11 w-11 items-center justify-center cursor-pointer"
                >
                  <span
                    className={`block h-8 w-8 border ${
                      themeCtrl.currentTheme === t
                        ? "ring-2 ring-[#6A2E2B] border-transparent"
                        : "border-[#C5B293]"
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
            className="h-11 min-w-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 text-[#2B1F18] hover:bg-[#EFE6D5] transition-colors"
          >
            {isPlaying ? <Pause size={14} strokeWidth={1.6} /> : <Play size={14} strokeWidth={1.6} />}
            <span className="hidden sm:inline hr-eyebrow text-[10px] tracking-[0.18em] text-[#2B1F18]">
              {isPlaying ? "Jeda" : "Musik"}
            </span>
          </button>
        )}

        {showThemeMenu && (
          <>
            <span aria-hidden="true" className="w-px h-5 bg-[#D4C4A8]" />
            <button
              type="button"
              onClick={() => setThemeOpen((v) => !v)}
              aria-label="Pilih nuansa warna"
              className="h-11 w-11 inline-flex items-center justify-center text-[#2B1F18] hover:bg-[#EFE6D5] transition-colors"
            >
              <Palette size={15} strokeWidth={1.5} />
            </button>
          </>
        )}

        {showGameButton && (
          <>
            <span aria-hidden="true" className="w-px h-5 bg-[#D4C4A8]" />
            <button
              type="button"
              onClick={scrollToGameSection}
              aria-label="Ke permainan"
              className="h-11 w-11 inline-flex items-center justify-center text-[#2B1F18] hover:bg-[#EFE6D5] transition-colors"
            >
              <Gamepad2 size={15} strokeWidth={1.5} />
            </button>
          </>
        )}

        {showPhotoBooth && (
          <>
            <span aria-hidden="true" className="w-px h-5 bg-[#D4C4A8]" />
            <button
              type="button"
              onClick={triggerPhotoBoothModal}
              aria-label="Buka Photo Booth"
              className="h-11 min-w-[44px] px-4 inline-flex items-center justify-center gap-1.5 bg-[#6A2E2B] text-[#FAF5EB] hover:bg-[#54221F] transition-colors"
            >
              <Camera size={14} strokeWidth={1.6} />
              <span className="hidden sm:inline hr-eyebrow text-[10px] tracking-[0.18em] text-[#FAF5EB]">
                Photo
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
