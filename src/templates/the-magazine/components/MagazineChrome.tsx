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

export function MagazineFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedLabel = coupleLabel.trim() || "Wedding Edition";
  return (
    <footer
      data-kn-template-component="magazine-footer"
      className="bg-[#0B0B0A] text-[#C8C3BA] border-t border-white/15 pt-7 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-24"
    >
      <div className="mg-container flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <p className="mg-meta text-[10px] tracking-[0.22em] text-[#C8C3BA]">
          &copy; {year} &mdash; {resolvedLabel}
        </p>
        {maker && (
          <p className="mg-meta text-[10px] tracking-[0.18em] text-[#9A958C]">
            Published with{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white underline underline-offset-4"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-white">{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

export function MagazineMusicWidget() {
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
    <div data-kn-template-component="magazine-music-widget" className={posClass}>
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
        aria-pressed={isPlaying}
        className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border border-[#111110] bg-[#FCFCFA] text-[#111110] max-w-[calc(100vw-1.5rem)]"
      >
        {playerStyle === "vinyl" ? (
          <Disc3
            size={15}
            className={isPlaying ? "animate-[spin_5s_linear_infinite] text-[#8F241E] shrink-0" : "text-[#8F241E] shrink-0"}
          />
        ) : isPlaying ? (
          <Pause size={13} className="text-[#8F241E] shrink-0" />
        ) : (
          <Play size={13} className="text-[#8F241E] shrink-0" />
        )}
        <span className="mg-meta text-[10px] tracking-[0.14em] max-w-[130px] truncate">
          {trackTitle}
        </span>
      </button>
    </div>
  );
}

export function MagazineFloatingBar({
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
      data-kn-template-component="magazine-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.1rem,env(safe-area-inset-bottom))] md:bottom-6 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        onKeyDown={(e) => {
          if (e.key === "Escape" && themeOpen) setThemeOpen(false);
        }}
        className="relative pointer-events-auto inline-flex items-center max-w-full border border-[#111110] bg-[#FCFCFA] text-[#111110]"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          triggerClassName="h-11 w-11 min-w-[44px] border-r border-[#111110] inline-flex items-center justify-center text-[#111110] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
          theme={{
            panelBg: "#FCFCFA",
            panelText: "#111110",
            panelMuted: "#5E5A53",
            borderColor: "#111110",
            accentColor: "#8F241E",
            onAccentColor: "#FCFCFA",
            radius: "0px",
          }}
        />
        {themeOpen && showThemeMenu && (
          <div className="absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 w-[min(17rem,calc(100vw-2rem))] border border-[#111110] bg-[#FCFCFA] p-4 z-50">
            <p className="mg-meta text-[10px] mb-3 text-[#111110]">Tinta Edisi</p>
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
                        ? "ring-2 ring-[#111110] ring-offset-1 border-transparent"
                        : "border-[#D6D2C9]"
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
            className="h-11 min-w-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 text-[#111110] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause size={14} strokeWidth={1.75} /> : <Play size={14} strokeWidth={1.75} />}
            <span className="hidden sm:inline mg-meta text-[10px]">
              {isPlaying ? "Pause" : "Sound"}
            </span>
          </button>
        )}

        {showThemeMenu && (
          <button
            type="button"
            onClick={() => setThemeOpen((v) => !v)}
            aria-label="Pilih tema warna"
            className="h-11 w-11 border-l border-[#111110] inline-flex items-center justify-center text-[#111110] hover:bg-[#F3F1EC] transition-colors"
          >
            <Palette size={15} strokeWidth={1.6} />
          </button>
        )}

        {showGameButton && (
          <button
            type="button"
            onClick={scrollToGameSection}
            aria-label="Ke permainan"
            className="h-11 w-11 border-l border-[#111110] inline-flex items-center justify-center text-[#111110] hover:bg-[#F3F1EC] transition-colors"
          >
            <Gamepad2 size={15} strokeWidth={1.6} />
          </button>
        )}

        {showPhotoBooth && (
          <button
            type="button"
            onClick={triggerPhotoBoothModal}
            aria-label="Buka Photo Booth"
            className="h-11 min-w-[44px] px-4 border-l border-[#111110] inline-flex items-center justify-center gap-1.5 bg-[#111110] text-[#FCFCFA] hover:bg-[#8F241E] transition-colors"
          >
            <Camera size={14} strokeWidth={1.75} />
            <span className="hidden sm:inline mg-meta text-[10px] text-[#FCFCFA]">
              Booth
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
