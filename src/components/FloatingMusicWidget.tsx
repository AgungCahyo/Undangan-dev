"use client";

import { useEffect, useState } from "react";
import { Disc3, Music, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { useMusic } from "@/src/context/MusicContext";
import { formatSecondsMmSs } from "@/src/modules/invitations/music-library";

const POSITION_CLASSES = {
  "floating-bar": "",
  "bottom-left":
    "fixed left-3 md:left-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "bottom-right":
    "fixed right-3 md:right-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "top-right": "fixed right-3 md:right-6 top-[calc(var(--kn-preview-header-h,0px)+max(1rem,env(safe-area-inset-top)))] z-40",
} as const;

/**
 * Standalone floating music widget + mobile autoplay cue.
 * Renders cleanly outside the FloatingBar when `playerPosition` is docked to a corner,
 * or renders a non-blocking single-tap prompt if browser autoplay blocked initial playback.
 */
export function FloatingMusicWidget() {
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
    audioRef,
  } = useMusic();

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || playerStyle !== "editorial-card") return;

    const syncTime = () => {
      setCurrentTime(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };

    syncTime();
    audio.addEventListener("timeupdate", syncTime);
    audio.addEventListener("loadedmetadata", syncTime);
    return () => {
      audio.removeEventListener("timeupdate", syncTime);
      audio.removeEventListener("loadedmetadata", syncTime);
    };
  }, [audioRef, playerStyle, hasAudio]);

  if (!hasAudio) return null;

  // When docked inside FloatingBar (or hidden style), only render an unobtrusive
  // one-tap banner if mobile/desktop autoplay was blocked by the browser.
  if (playerPosition === "floating-bar" || playerStyle === "hidden") {
    if (!autoplayBlocked || isPlaying) return null;
    return (
      <div className="fixed inset-x-0 bottom-[calc(8.25rem+env(safe-area-inset-bottom))] md:bottom-24 z-40 flex justify-center pointer-events-none px-3">
        <div className="pointer-events-auto inline-flex items-center max-w-[calc(100vw-1.5rem)] gap-1 border border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md px-2.5 py-1 shadow-lg">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 font-body text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] min-h-[44px] px-1 min-w-0"
          >
            <Play size={14} className="text-[var(--accent)] shrink-0" />
            <span className="truncate max-w-[190px] sm:max-w-[260px]">Putar Musik · {trackTitle}</span>
          </button>
          <button
            type="button"
            onClick={dismissAutoplayPrompt}
            aria-label="Tutup pengingat musik"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] shrink-0"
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
      <div className={`${posClass} pointer-events-auto`}>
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
      <div className={`${posClass} pointer-events-auto`}>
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

  // editorial-card style
  const safeMax = duration > 0 ? duration : 100;
  const pct = Math.min(100, Math.max(0, (currentTime / safeMax) * 100));

  return (
    <div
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
          className="w-11 h-11 shrink-0 flex items-center justify-center bg-[var(--accent)] text-[var(--bg-primary)] hover:brightness-110 transition"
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
          <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">
            {artist}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLiveVolume(volume > 0 ? 0 : 0.75)}
          aria-label={volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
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
          style={{
            backgroundSize: `${pct}% 100%`,
          }}
        />
        <div className="flex items-center justify-between font-body text-[10px] text-[var(--text-tertiary)] tabular-nums">
          <span>{formatSecondsMmSs(currentTime)}</span>
          <span>{duration > 0 ? formatSecondsMmSs(duration) : "--:--"}</span>
        </div>
      </div>
    </div>
  );
}
