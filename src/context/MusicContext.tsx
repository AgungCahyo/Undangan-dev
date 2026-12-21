"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { invitation } from "@/src/data/invitation";
import type {
  AudioPlayerPosition,
  AudioPlayerStyle,
} from "@/src/modules/invitations/schema";

interface MusicContextValue {
  hasAudio: boolean;
  isPlaying: boolean;
  autoplayBlocked: boolean;
  dismissAutoplayPrompt: () => void;
  toggleMusic: () => void;
  startMusic: (options?: { fromOpening?: boolean }) => void;
  seekTo: (seconds: number) => void;
  volume: number;
  setLiveVolume: (nextVolume: number) => void;
  trackTitle: string;
  artist: string;
  playerStyle: AudioPlayerStyle;
  playerPosition: AudioPlayerPosition;
  /** Exposed so consumers (lyrics / expanded player) can inspect playback
   * events directly without re-rendering the entire app ~4x/sec. */
  audioRef: React.RefObject<HTMLAudioElement | null>;
}

const MusicContext = createContext<MusicContextValue | null>(null);

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.75;
  return Math.max(0, Math.min(1, value));
}

export function MusicProvider({
  children,
  audioSrc = invitation.audio.src,
  volume: initialVolume = 0.75,
  startAtSec = 0,
  loop = true,
  autoplayOnOpen = true,
  trackTitle = "Musik Latar Undangan",
  artist = "KalaNikah",
  playerStyle = "minimal",
  playerPosition = "floating-bar",
}: {
  children: React.ReactNode;
  audioSrc?: string | null;
  volume?: number;
  startAtSec?: number;
  loop?: boolean;
  autoplayOnOpen?: boolean;
  trackTitle?: string;
  artist?: string;
  playerStyle?: AudioPlayerStyle;
  playerPosition?: AudioPlayerPosition;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlockedSrc, setAutoplayBlockedSrc] = useState<string | null>(null);
  const normalizedInitialVolume = clampVolume(initialVolume);
  const [volumeState, setVolumeState] = useState(() => ({
    base: normalizedInitialVolume,
    value: normalizedInitialVolume,
  }));
  if (volumeState.base !== normalizedInitialVolume) {
    setVolumeState({ base: normalizedInitialVolume, value: normalizedInitialVolume });
  }
  const volume = volumeState.value;

  const resumeOnVisibleRef = useRef(false);
  const appliedInitialOffsetForSrcRef = useRef<string | null>(null);

  const normalizedSrc = audioSrc?.trim() || null;
  const autoplayBlocked = Boolean(normalizedSrc && autoplayBlockedSrc === normalizedSrc);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume, normalizedSrc]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = loop;
  }, [loop, normalizedSrc]);

  // Apply configured startAtSec offset cleanly whenever a new source loads.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !normalizedSrc) return;

    appliedInitialOffsetForSrcRef.current = null;

    const applyStartOffset = () => {
      if (appliedInitialOffsetForSrcRef.current === normalizedSrc) return;
      appliedInitialOffsetForSrcRef.current = normalizedSrc;
      if (startAtSec > 0 && Number.isFinite(startAtSec)) {
        const clamped =
          Number.isFinite(audio.duration) && audio.duration > 1
            ? Math.min(startAtSec, Math.max(0, audio.duration - 1))
            : startAtSec;
        try {
          audio.currentTime = clamped;
        } catch {
          // Ignore seek errors before metadata completes
        }
      }
    };

    if (audio.readyState >= 1) {
      applyStartOffset();
    }
    audio.addEventListener("loadedmetadata", applyStartOffset);
    return () => {
      audio.removeEventListener("loadedmetadata", applyStartOffset);
    };
  }, [normalizedSrc, startAtSec]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = () => {
      setIsPlaying(true);
      setAutoplayBlockedSrc(null);
    };
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [normalizedSrc]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio) return;

      if (document.hidden) {
        if (!audio.paused) {
          resumeOnVisibleRef.current = true;
          audio.pause();
        }
      } else if (resumeOnVisibleRef.current) {
        resumeOnVisibleRef.current = false;
        audio.play().catch(() => {
          setAutoplayBlockedSrc(normalizedSrc);
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [normalizedSrc]);

  const attemptPlay = useCallback(
    (audio: HTMLAudioElement) => {
      if (startAtSec > 0 && audio.currentTime < 0.25) {
        try {
          audio.currentTime = startAtSec;
        } catch {
          // Ignore seek error before ready
        }
      }
      audio.volume = volume;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            setAutoplayBlockedSrc(null);
          })
          .catch(() => {
            // Browser autoplay policy blocked playback without direct gesture
            setAutoplayBlockedSrc(normalizedSrc);
          });
      }
    },
    [normalizedSrc, startAtSec, volume]
  );

  const startMusic = useCallback(
    (options?: { fromOpening?: boolean }) => {
      const audio = audioRef.current;
      if (!audio || !normalizedSrc) return;
      if (options?.fromOpening && !autoplayOnOpen) return;
      attemptPlay(audio);
    },
    [attemptPlay, autoplayOnOpen, normalizedSrc]
  );

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !normalizedSrc) return;

    if (!audio.paused) {
      audio.pause();
    } else {
      attemptPlay(audio);
    }
  }, [attemptPlay, normalizedSrc]);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxDur = Number.isFinite(audio.duration) ? audio.duration : seconds;
    const target = Math.max(0, Math.min(seconds, maxDur));
    try {
      audio.currentTime = target;
    } catch {
      // Ignore invalid seek
    }
  }, []);

  const setLiveVolume = useCallback((nextVolume: number) => {
    const clamped = clampVolume(nextVolume);
    setVolumeState((prev) => ({ ...prev, value: clamped }));
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const dismissAutoplayPrompt = useCallback(() => {
    setAutoplayBlockedSrc(null);
  }, []);

  return (
    <MusicContext.Provider
      value={{
        hasAudio: Boolean(normalizedSrc),
        isPlaying,
        autoplayBlocked,
        dismissAutoplayPrompt,
        toggleMusic,
        startMusic,
        seekTo,
        volume,
        setLiveVolume,
        trackTitle,
        artist,
        playerStyle,
        playerPosition,
        audioRef,
      }}
    >
      {normalizedSrc ? (
        <audio
          ref={audioRef}
          src={normalizedSrc}
          loop={loop}
          preload="metadata"
          playsInline
          onError={() => setIsPlaying(false)}
        />
      ) : null}
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic() {
  const context = useContext(MusicContext);
  if (!context) {
    throw new Error("useMusic must be used within MusicProvider");
  }
  return context;
}