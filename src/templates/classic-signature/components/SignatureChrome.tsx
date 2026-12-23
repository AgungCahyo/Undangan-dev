"use client";

import { Camera, Disc3, Gamepad2, Music, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { Ornament } from "@/src/components/ui/Ornament";
import { AutoScroll } from "@/src/components/AutoScroll";
import { MusicPlayer } from "@/src/components/MusicPlayer";
import { ThemeMenuButton } from "@/src/components/ThemeSwitcher";
import { BAR_BUTTON, OPEN_PHOTOBOOTH_EVENT } from "@/src/lib/floating-bar";
import { formatSecondsMmSs } from "@/src/modules/invitations/music-library";
import type {
  TemplateFloatingBarProps,
  TemplateFooterProps,
} from "@/src/templates/shared/contracts";
import {
  scrollToGameSection,
  useMusicWidgetAudioProgress,
} from "@/src/templates/shared/hooks";

export function SignatureFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";

  return (
    <footer
      data-kn-template-component="signature-footer"
      className="bg-[var(--bg-primary)] pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pt-10 md:pb-28"
    >
      <div className="section-inner">
        <div className="flex items-center justify-center gap-4 mb-6 md:mb-8">
          <span className="flex-1 max-w-[120px] md:max-w-[200px] h-px bg-[var(--border)]" />
          <Ornament />
          <span className="flex-1 max-w-[120px] md:max-w-[200px] h-px bg-[var(--border)]" />
        </div>
        <p className="text-center text-[var(--text-tertiary)] text-[11px] md:text-xs font-body tracking-[0.05em] leading-relaxed [overflow-wrap:anywhere]">
          &copy; {year} {resolvedCoupleLabel}. All rights reserved.
        </p>
        {maker && (
          <p className="text-center text-[var(--text-tertiary)] text-[11px] md:text-xs font-body tracking-[0.05em] mt-2 [overflow-wrap:anywhere]">
            Made with <span aria-hidden="true">&#9825;</span> by{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors underline underline-offset-2 decoration-[var(--border)]"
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

const POSITION_CLASSES = {
  "floating-bar": "",
  "bottom-left":
    "fixed left-3 md:left-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "bottom-right":
    "fixed right-3 md:right-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "top-right":
    "fixed right-3 md:right-6 top-[calc(var(--kn-preview-header-h,0px)+max(1rem,env(safe-area-inset-top)))] z-40",
} as const;

export function SignatureMusicWidget() {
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
      <div
        data-kn-template-component="signature-music-widget"
        className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-24 z-40 flex justify-center pointer-events-none px-3"
      >
        <div className="pointer-events-auto inline-flex items-center max-w-[calc(100vw-1.5rem)] gap-1 border border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md px-2.5 py-1 shadow-lg">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 font-body text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] min-h-[44px] px-1 min-w-0"
          >
            <Play size={14} className="text-[var(--accent)] shrink-0" />
            <span className="truncate max-w-[190px] sm:max-w-[260px]">
              Putar Musik · {trackTitle}
            </span>
          </button>
          <button
            type="button"
            onClick={dismissAutoplayPrompt}
            aria-label="Tutup pengingat musik"
            className="min-h-[44px] min-w-[40px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  const posClass = POSITION_CLASSES[playerPosition];

  if (playerStyle === "minimal") {
    return (
      <div
        data-kn-template-component="signature-music-widget"
        className={`${posClass} pointer-events-auto`}
      >
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border border-[var(--border)] bg-[var(--bg-elevated)]/95 text-[var(--text-primary)] backdrop-blur-md shadow-md hover:border-[var(--accent)] transition-colors whitespace-nowrap"
        >
          {isPlaying ? (
            <Pause size={15} className="text-[var(--accent)] shrink-0" />
          ) : (
            <Play size={15} className="text-[var(--accent)] shrink-0" />
          )}
          <span className="font-body text-xs tracking-wide max-w-[140px] truncate">
            {isPlaying ? trackTitle : autoplayBlocked ? `Putar · ${trackTitle}` : "Putar Musik"}
          </span>
        </button>
      </div>
    );
  }

  if (playerStyle === "vinyl") {
    return (
      <div
        data-kn-template-component="signature-music-widget"
        className={`${posClass} pointer-events-auto`}
      >
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2.5 min-h-[44px] pl-2 pr-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/95 text-[var(--text-primary)] backdrop-blur-md shadow-md hover:border-[var(--accent)] transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-[var(--text-primary)] text-[var(--bg-primary)] flex items-center justify-center shrink-0">
            <Disc3
              size={18}
              className={isPlaying ? "animate-[spin_5s_linear_infinite]" : ""}
            />
          </span>
          <span className="text-left min-w-0 max-w-[130px]">
            <span className="block font-body text-[11px] font-medium truncate">
              {trackTitle}
            </span>
            <span className="block font-body text-[10px] text-[var(--text-tertiary)] truncate">
              {isPlaying ? "Sedang diputar · Jeda" : "Ketuk untuk putar"}
            </span>
          </span>
          {isPlaying ? (
            <Pause size={14} className="text-[var(--accent)] shrink-0" />
          ) : (
            <Play size={14} className="text-[var(--accent)] shrink-0" />
          )}
        </button>
      </div>
    );
  }

  const safeMax = duration > 0 ? duration : 100;
  const pct = Math.min(100, Math.max(0, (currentTime / safeMax) * 100));

  return (
    <div
      data-kn-template-component="signature-music-widget"
      className={`${posClass} pointer-events-auto w-[min(17.5rem,calc(100vw-1.5rem))] border border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md shadow-lg p-3 space-y-2`}
      role="region"
      aria-label={`Pemutar musik ${trackTitle}`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="w-10 h-10 shrink-0 flex items-center justify-center bg-[var(--accent)] text-[var(--bg-primary)] hover:brightness-110 transition"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Music size={11} className="text-[var(--accent)] shrink-0" />
            <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
              {trackTitle}
            </p>
          </div>
          <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">{artist}</p>
        </div>

        <button
          type="button"
          onClick={() => setLiveVolume(volume > 0 ? 0 : 0.75)}
          aria-label={volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
          className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
          style={{ backgroundSize: `${pct}% 100%` }}
        />
        <div className="flex items-center justify-between font-body text-[10px] text-[var(--text-tertiary)] tabular-nums">
          <span>{formatSecondsMmSs(currentTime)}</span>
          <span>{duration > 0 ? formatSecondsMmSs(duration) : "--:--"}</span>
        </div>
      </div>
    </div>
  );
}

export function SignatureFloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
}: TemplateFloatingBarProps) {
  return (
    <div
      data-kn-template-component="signature-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-8 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        className="pointer-events-auto flex items-center max-w-full border border-[var(--border)] bg-[var(--bg-primary)]/90 backdrop-blur-md shadow-[0_12px_30px_-14px_rgba(0,0,0,0.35)]"
      >
        <AutoScroll enabled />
        {showMusicButton && (
          <>
            <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
            <MusicPlayer />
          </>
        )}
        {showThemeMenu && (
          <>
            <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
            <ThemeMenuButton />
          </>
        )}
        {showGameButton && (
          <>
            <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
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
            <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))}
              aria-label="Buka Photo Booth"
              className="w-12 h-11 md:w-14 md:h-12 flex items-center justify-center bg-[var(--accent)] text-[var(--bg-primary)] hover:brightness-110 transition duration-300"
            >
              <Camera size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
