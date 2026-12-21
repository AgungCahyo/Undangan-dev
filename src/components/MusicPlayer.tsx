"use client";

import { Disc3, Music, Pause, Play, VolumeX } from "lucide-react";
import { useMusic } from "@/src/context/MusicContext";
import { BAR_BUTTON } from "@/src/lib/floating-bar";

export function MusicPlayer() {
  const {
    hasAudio,
    isPlaying,
    autoplayBlocked,
    toggleMusic,
    playerStyle,
    trackTitle,
  } = useMusic();

  if (!hasAudio) return null;

  const isVinyl = playerStyle === "vinyl";
  const label = isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`;

  return (
    <button
      type="button"
      onClick={toggleMusic}
      className={`${BAR_BUTTON} relative`}
      aria-label={label}
      title={label}
      aria-pressed={isPlaying}
    >
      {isVinyl ? (
        <Disc3
          size={18}
          strokeWidth={1.6}
          className={isPlaying ? "animate-[spin_5s_linear_infinite]" : ""}
        />
      ) : isPlaying ? (
        <Pause size={16} strokeWidth={1.7} />
      ) : autoplayBlocked ? (
        <Play size={16} strokeWidth={1.7} className="text-[var(--accent)]" />
      ) : playerStyle === "editorial-card" ? (
        <Music size={17} strokeWidth={1.5} />
      ) : (
        <VolumeX size={18} strokeWidth={1.5} />
      )}

      {autoplayBlocked && !isPlaying && (
        <span
          aria-hidden="true"
          className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse"
        />
      )}
    </button>
  );
}
