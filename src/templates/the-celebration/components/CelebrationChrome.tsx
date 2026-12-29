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
import { CelebrationSparkle } from "./CelebrationMotifs";

export function CelebrationFooter({
  coupleLabel,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedLabel =
    coupleLabel !== undefined
      ? coupleLabel.trim() || "The Celebration"
      : invitation.closing.couple;

  return (
    <footer
      data-kn-template-component="celebration-footer"
      className="bg-[var(--cb-ink)] text-[var(--cb-cream)] border-t-2 border-[var(--cb-ink)] pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-24"
    >
      <div className="cb-container flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="flex items-center gap-2.5">
          <CelebrationSparkle color="#ffc928" className="w-4 h-4 shrink-0" />
          <p className="cb-mono text-[0.72rem] font-bold text-[var(--cb-cream)] cb-num">
            &copy; {year} &mdash; {resolvedLabel}
          </p>
        </div>

        <p className="cb-mono text-[0.68rem] text-[#e6dac9]">
          {maker ? (
            maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[#ffc928] underline-offset-4 hover:text-[#ffc928] transition-colors"
              >
                Made with {maker.name}
              </a>
            ) : (
              <span>Made with {maker.name}</span>
            )
          ) : (
            <span>See you on the dance floor</span>
          )}
        </p>
      </div>
    </footer>
  );
}

export function CelebrationMusicWidget() {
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
    <div data-kn-template-component="celebration-music-widget" className={posClass}>
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
        aria-pressed={isPlaying}
        className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border-2 border-[var(--cb-ink)] rounded-xl bg-[var(--cb-marigold)] text-[var(--cb-ink)] hover:bg-[var(--cb-coral)] hover:text-[var(--cb-paper)] transition-colors max-w-[calc(100vw-1.5rem)] cursor-pointer"
        style={{ boxShadow: "3px 3px 0 var(--cb-ink)" }}
      >
        {playerStyle === "vinyl" ? (
          <Disc3
            size={15}
            aria-hidden="true"
            className={isPlaying ? "cb-spin-slow shrink-0" : "shrink-0"}
          />
        ) : isPlaying ? (
          <Pause size={14} aria-hidden="true" className="shrink-0" />
        ) : (
          <Play size={14} aria-hidden="true" className="shrink-0" />
        )}
        <span className="cb-mono text-[0.68rem] font-bold max-w-[130px] truncate">
          {trackTitle}
        </span>
      </button>
    </div>
  );
}

export function CelebrationFloatingBar({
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
      data-kn-template-component="celebration-floating-bar"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-6 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        onKeyDown={(e) => {
          if (e.key === "Escape" && themeOpen) setThemeOpen(false);
        }}
        className="relative pointer-events-auto inline-flex items-center max-w-full border-2 border-[var(--cb-ink)] rounded-2xl bg-[var(--cb-paper)] text-[var(--cb-ink)] overflow-visible"
        style={{ boxShadow: "4px 4px 0 var(--cb-ink)" }}
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          triggerClassName="h-11 w-11 min-w-[44px] border-r-2 border-[var(--cb-ink)] rounded-l-[14px] inline-flex items-center justify-center text-[var(--cb-ink)] hover:bg-[var(--cb-marigold)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--cb-coral)] cursor-pointer"
          theme={{
            panelBg: "var(--cb-paper)",
            panelText: "var(--cb-ink)",
            panelMuted: "var(--cb-ink-soft)",
            borderColor: "var(--cb-ink)",
            accentColor: "var(--cb-coral)",
            onAccentColor: "var(--cb-paper)",
            radius: "16px",
            shadow: "4px 4px 0 var(--cb-ink)",
          }}
        />
        {themeOpen && showThemeMenu && (
          <div
            className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-[min(17.5rem,calc(100vw-2rem))] border-2 border-[var(--cb-ink)] rounded-2xl bg-[var(--cb-paper)] text-[var(--cb-ink)] p-4 z-50"
            style={{ boxShadow: "4px 4px 0 var(--cb-ink)" }}
          >
            <p className="cb-mono text-[0.68rem] font-bold mb-3 text-[var(--cb-ink-soft)]">
              Suasana Warna
            </p>
            <div className="grid grid-cols-5 gap-1 justify-items-center">
              {themeCtrl.themeNames.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-label={themeCtrl.themes[t].label}
                  onClick={() => themeCtrl.setTheme(t)}
                  className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--cb-coral)] cursor-pointer"
                >
                  <span
                    className={`block h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                      themeCtrl.currentTheme === t
                        ? "ring-2 ring-[var(--cb-ink)] ring-offset-2 border-transparent"
                        : "border-[var(--cb-ink)]"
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
            className="h-11 min-w-[44px] px-3.5 first:rounded-l-[14px] last:rounded-r-[14px] inline-flex items-center justify-center gap-1.5 text-[var(--cb-ink)] hover:bg-[var(--cb-marigold)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--cb-coral)] cursor-pointer"
          >
            {isPlaying ? (
              <Pause size={15} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Play size={15} strokeWidth={2.2} aria-hidden="true" />
            )}
            <span className="hidden sm:inline cb-mono text-[0.68rem] font-bold">
              {isPlaying ? "Pause" : "Music"}
            </span>
          </button>
        )}

        {showThemeMenu && (
          <button
            type="button"
            onClick={() => setThemeOpen((v) => !v)}
            aria-label="Pilih tema warna"
            aria-expanded={themeOpen}
            className="h-11 w-11 border-l-2 border-[var(--cb-ink)] first:border-l-0 first:rounded-l-[14px] last:rounded-r-[14px] inline-flex items-center justify-center text-[var(--cb-ink)] hover:bg-[var(--cb-apricot)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--cb-coral)] cursor-pointer"
          >
            <Palette size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        )}

        {showGameButton && (
          <button
            type="button"
            onClick={scrollToGameSection}
            aria-label="Ke permainan"
            className="h-11 w-11 border-l-2 border-[var(--cb-ink)] first:border-l-0 first:rounded-l-[14px] last:rounded-r-[14px] inline-flex items-center justify-center text-[var(--cb-ink)] hover:bg-[var(--cb-marigold)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--cb-coral)] cursor-pointer"
          >
            <Gamepad2 size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        )}

        {showPhotoBooth && (
          <button
            type="button"
            onClick={triggerPhotoBoothModal}
            aria-label="Buka Photo Booth"
            className="h-11 min-w-[44px] px-4 first:rounded-l-[14px] last:rounded-r-[14px] border-l-2 border-[var(--cb-ink)] first:border-l-0 inline-flex items-center justify-center gap-1.5 bg-[var(--cb-coral)] text-[var(--cb-paper)] hover:bg-[var(--cb-coral-deep)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--cb-marigold)] cursor-pointer"
          >
            <Camera size={15} strokeWidth={2.2} aria-hidden="true" />
            <span className="hidden sm:inline cb-mono text-[0.68rem] font-bold">
              Booth
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
