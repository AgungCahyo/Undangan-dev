"use client";

import { Camera, Disc3, Gamepad2, Music, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { AutoScroll } from "@/src/components/AutoScroll";
import { MusicPlayer } from "@/src/components/MusicPlayer";
import { ThemeMenuButton } from "@/src/components/ThemeSwitcher";
import { BAR_BUTTON, OPEN_PHOTOBOOTH_EVENT } from "@/src/lib/floating-bar";
import { formatSecondsMmSs } from "@/src/modules/invitations/music-library";
import type {
  TemplateFloatingBarProps,
  TemplateFooterProps,
} from "@/src/templates/shared/contracts";
import { scrollToGameSection, useMusicWidgetAudioProgress } from "@/src/templates/shared/hooks";
import { FloatingBarNavButton } from "@/src/templates/shared/FloatingBarNav";

export function CoastalFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";
  return (
    <footer
      data-kn-template-component="coastal-footer"
      className="bg-[#07111C] pt-8 pb-[calc(6.25rem+env(safe-area-inset-bottom))] md:pb-28 border-t border-[#C5A572]/24 text-center"
    >
      <div className="section-inner space-y-2">
        <p
          style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
          className="text-[11px] uppercase tracking-[0.26em] text-[#92A4B5]"
        >
          &copy; {year} {resolvedCoupleLabel}
        </p>
        {maker && (
          <p className="font-body text-xs text-[#92A4B5]/85">
            Dipersembahkan bersama{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#C5A572] underline underline-offset-4 hover:text-[#F3EDE2] transition-colors"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[#C5A572]">{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

const POSITIONS = {
  "floating-bar": "",
  "bottom-left": "fixed left-3 md:left-6 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "bottom-right": "fixed right-3 md:right-6 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "top-right": "fixed right-3 md:right-6 top-[calc(var(--kn-preview-header-h,0px)+max(0.75rem,env(safe-area-inset-top)))] z-40",
} as const;

export function CoastalMusicWidget() {
  const {
    hasAudio,
    isPlaying,
    autoplayBlocked,
    dismissAutoplayPrompt,
    toggleMusic,
    seekTo,
    volume,
    setLiveVolume,
    trackTitle,
    artist,
    playerStyle,
    playerPosition,
    currentTime,
    duration,
  } = useMusicWidgetAudioProgress();

  if (!hasAudio) return null;

  if (playerPosition === "floating-bar" || playerStyle === "hidden") {
    if (!autoplayBlocked || isPlaying) return null;
    return (
      <div className="fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-24 z-40 flex justify-center pointer-events-none px-3">
        <div className="pointer-events-auto inline-flex items-center gap-1 max-w-[calc(100vw-1.5rem)] rounded-[2px] border border-[#C5A572]/55 bg-[#0D1E30]/95 text-[#F3EDE2] backdrop-blur-md pl-3 pr-1 py-1 shadow-xl">
          <button
            type="button"
            onClick={toggleMusic}
            style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] min-h-[44px] min-w-0 cursor-pointer"
          >
            <Play size={14} className="shrink-0 text-[#C5A572]" />
            <span className="truncate">Putar Musik · {trackTitle}</span>
          </button>
          <button
            type="button"
            onClick={dismissAutoplayPrompt}
            aria-label="Tutup pengingat musik"
            className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center text-[#92A4B5] hover:text-[#F3EDE2] cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  const posClass = POSITIONS[playerPosition];

  if (playerStyle === "minimal" || playerStyle === "vinyl") {
    return (
      <div data-kn-template-component="coastal-music-widget" className={`${posClass} pointer-events-auto`}>
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2.5 min-h-[44px] px-4 py-2 rounded-[2px] border border-[#C5A572]/55 bg-[#0D1E30]/92 text-[#F3EDE2] backdrop-blur-md shadow-xl cursor-pointer"
        >
          {playerStyle === "vinyl" ? (
            <Disc3 size={16} className={`text-[#C5A572] ${isPlaying ? "animate-[spin_6s_linear_infinite]" : ""}`} />
          ) : isPlaying ? (
            <Pause size={14} className="text-[#C5A572]" />
          ) : (
            <Play size={14} className="text-[#C5A572]" />
          )}
          <span
            style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
            className="text-[11px] uppercase tracking-[0.16em] max-w-[140px] truncate"
          >
            {trackTitle}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-kn-template-component="coastal-music-widget"
      className={`${posClass} pointer-events-auto w-[min(17.5rem,calc(100vw-1.5rem))] rounded-[2px] border border-[#C5A572]/42 bg-[#0D1E30]/95 text-[#F3EDE2] backdrop-blur-md p-3 space-y-2 shadow-xl`}
      role="region"
      aria-label={`Pemutar musik ${trackTitle}`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="w-11 h-11 rounded-[2px] shrink-0 flex items-center justify-center bg-[#C5A572] text-[#091522] cursor-pointer"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Music size={11} className="text-[#C5A572] shrink-0" />
            <p className="font-display text-sm tracking-[0.04em] truncate">{trackTitle}</p>
          </div>
          <p className="font-body text-[11px] text-[#92A4B5] truncate">{artist}</p>
        </div>
        <button
          type="button"
          onClick={() => setLiveVolume(volume > 0 ? 0 : 0.75)}
          aria-label={volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
          className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center text-[#C9D2DA] cursor-pointer"
        >
          {volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
      </div>
      <div className="space-y-1">
        <input
          type="range"
          min={0}
          max={duration > 0 ? Math.floor(duration) : 100}
          value={Math.min(Math.floor(currentTime), duration > 0 ? Math.floor(duration) : 100)}
          onChange={(e) => seekTo(Number(e.target.value))}
          aria-label="Posisi pemutaran lagu"
          className="w-full accent-[#C5A572] h-1.5 cursor-pointer"
        />
        <div className="flex justify-between font-body text-[11px] text-[#92A4B5] tabular-nums">
          <span>{formatSecondsMmSs(currentTime)}</span>
          <span>{duration > 0 ? formatSecondsMmSs(duration) : "--:--"}</span>
        </div>
      </div>
    </div>
  );
}

export function CoastalFloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
  sections,
  photoWallHref,
  showPhotoWall,
}: TemplateFloatingBarProps) {
  return (
    <div
      data-kn-template-component="coastal-floating-bar"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-8 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        className="relative pointer-events-auto flex items-center max-w-full rounded-[2px] border border-[#C5A572]/55 bg-[#0C1D2F]/94 text-[#F3EDE2] backdrop-blur-md shadow-[0_14px_38px_-14px_rgba(2,7,14,0.88)]"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          theme={{
            panelBg: "#0D1E30",
            panelText: "#F3EDE2",
            panelMuted: "#92A4B5",
            borderColor: "rgba(197, 165, 114, 0.4)",
            accentColor: "#C5A572",
            onAccentColor: "#091522",
            radius: "2px",
          }}
        />
        <span aria-hidden className="w-px h-5 bg-[#C5A572]/25" />
        <AutoScroll enabled />
        {showMusicButton && (
          <>
            <span aria-hidden className="w-px h-5 bg-[#C5A572]/25" />
            <MusicPlayer />
          </>
        )}
        {showThemeMenu && (
          <>
            <span aria-hidden className="w-px h-5 bg-[#C5A572]/25" />
            <ThemeMenuButton />
          </>
        )}
        {showGameButton && (
          <>
            <span aria-hidden className="w-px h-5 bg-[#C5A572]/25" />
            <button
              type="button"
              onClick={scrollToGameSection}
              aria-label="Ke permainan Catch the Love"
              className={BAR_BUTTON}
            >
              <Gamepad2 size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
        {showPhotoBooth && (
          <>
            <span aria-hidden className="w-px h-5 bg-[#C5A572]/25" />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))}
              aria-label="Buka Photo Booth"
              className="w-11 h-11 md:w-14 md:h-12 min-w-[44px] min-h-[44px] flex items-center justify-center bg-[#C5A572] text-[#091522] hover:bg-[#D4B886] transition-colors cursor-pointer"
            >
              <Camera size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
