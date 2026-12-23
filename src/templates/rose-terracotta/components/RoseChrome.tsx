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
import { RoseDiamondFlourish } from "./RoseMotifs";

export function RoseFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";
  return (
    <footer
      data-kn-template-component="rose-footer"
      className="bg-[var(--bg-primary)] pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-28 text-center"
    >
      <div className="section-inner space-y-3">
        <div className="flex justify-center">
          <RoseDiamondFlourish />
        </div>
        <p className="font-display italic text-xs text-[var(--text-tertiary)]">
          &copy; {year} {resolvedCoupleLabel}
        </p>
        {maker && (
          <p className="font-body text-[11px] text-[var(--text-tertiary)]">
            Dirangkai oleh{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent)] hover:underline"
              >
                {maker.name}
              </a>
            ) : (
              <span>{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

const POSITIONS = {
  "floating-bar": "",
  "bottom-left": "fixed left-3 md:left-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "bottom-right": "fixed right-3 md:right-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "top-right": "fixed right-3 md:right-6 top-[calc(var(--kn-preview-header-h,0px)+max(0.75rem,env(safe-area-inset-top)))] z-40",
} as const;

export function RoseMusicWidget() {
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
      <div className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-24 z-40 flex justify-center pointer-events-none px-3">
        <div className="pointer-events-auto inline-flex items-center gap-1 max-w-[calc(100vw-1.5rem)] rounded-lg border border-[var(--accent)]/40 bg-[var(--bg-elevated)]/95 pl-3 pr-1 py-1 shadow-md">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 font-display italic text-xs text-[var(--text-primary)] min-h-[40px] min-w-0"
          >
            <Play size={14} className="text-[var(--accent)] shrink-0" />
            <span className="truncate">Putar Lagu · {trackTitle}</span>
          </button>
          <button
            type="button"
            onClick={dismissAutoplayPrompt}
            aria-label="Tutup pengingat musik"
            className="min-h-[40px] min-w-[40px] shrink-0 inline-flex items-center justify-center text-[var(--text-tertiary)]"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  const posClass = POSITIONS[playerPosition];

  if (playerStyle === "minimal") {
    return (
      <div data-kn-template-component="rose-music-widget" className={`${posClass} pointer-events-auto`}>
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[var(--accent)]/40 bg-[var(--bg-elevated)]/95 shadow-sm"
        >
          {isPlaying ? <Pause size={15} className="text-[var(--accent)]" /> : <Play size={15} className="text-[var(--accent)]" />}
          <span className="font-display italic text-xs max-w-[140px] truncate">{trackTitle}</span>
        </button>
      </div>
    );
  }

  if (playerStyle === "vinyl") {
    return (
      <div data-kn-template-component="rose-music-widget" className={`${posClass} pointer-events-auto`}>
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2.5 min-h-[44px] pl-2 pr-4 py-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--bg-elevated)]/95 shadow-md"
        >
          <span className="w-8 h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
            <Disc3 size={17} className={isPlaying ? "animate-[spin_5s_linear_infinite]" : ""} />
          </span>
          <span className="text-left max-w-[130px]">
            <span className="block font-display italic text-xs truncate">{trackTitle}</span>
            <span className="block font-body text-[10px] text-[var(--text-tertiary)] truncate">{artist}</span>
          </span>
          {isPlaying ? <Pause size={14} className="text-[var(--accent)]" /> : <Play size={14} className="text-[var(--accent)]" />}
        </button>
      </div>
    );
  }

  return (
    <div
      data-kn-template-component="rose-music-widget"
      className={`${posClass} pointer-events-auto w-[min(17.5rem,calc(100vw-1.5rem))] rounded-xl border border-[var(--accent)]/35 bg-[var(--bg-elevated)]/95 backdrop-blur-md shadow-md p-3.5 space-y-2`}
      role="region"
      aria-label={`Pemutar musik ${trackTitle}`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center bg-[var(--accent)] text-white"
        >
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <Music size={11} className="text-[var(--accent)] shrink-0" />
            <p className="font-display italic text-xs font-medium truncate">{trackTitle}</p>
          </div>
          <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">{artist}</p>
        </div>
        <button
          type="button"
          onClick={() => setLiveVolume(volume > 0 ? 0 : 0.75)}
          aria-label={volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
          className="min-h-[40px] min-w-[40px] shrink-0 inline-flex items-center justify-center text-[var(--text-secondary)]"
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
          className="w-full accent-[var(--accent)] h-1.5 cursor-pointer"
        />
        <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] tabular-nums">
          <span>{formatSecondsMmSs(currentTime)}</span>
          <span>{duration > 0 ? formatSecondsMmSs(duration) : "--:--"}</span>
        </div>
      </div>
    </div>
  );
}

export function RoseFloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
}: TemplateFloatingBarProps) {
  return (
    <div
      data-kn-template-component="rose-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-8 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        className="pointer-events-auto flex items-center max-w-full rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-elevated)]/92 backdrop-blur-md shadow-lg px-1"
      >
        <AutoScroll enabled />
        {showMusicButton && <MusicPlayer />}
        {showThemeMenu && <ThemeMenuButton />}
        {showGameButton && (
          <button
            type="button"
            onClick={scrollToGameSection}
            aria-label="Ke permainan Catch the Love"
            className={BAR_BUTTON}
          >
            <Gamepad2 size={18} strokeWidth={1.5} />
          </button>
        )}
        {showPhotoBooth && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))}
            aria-label="Buka Photo Booth"
            className="ml-1 my-1 w-11 h-11 rounded-lg flex items-center justify-center bg-[var(--accent)] text-white shrink-0"
          >
            <Camera size={17} strokeWidth={1.5} />
          </button>
        )}
      </div>
    </div>
  );
}
