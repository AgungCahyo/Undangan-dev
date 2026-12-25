"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { invitation } from "@/src/data/invitation";
import { claimActiveAudio, releaseActiveAudio } from "@/src/lib/audio-coordinator";
import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";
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
  renderMode = "published",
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
  renderMode?: InvitationRenderMode;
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

  const isEditorMode = renderMode === "editor";
  const normalizedSrc = audioSrc?.trim() || null;
  const activeSrc = isEditorMode ? null : normalizedSrc;
  const autoplayBlocked = Boolean(activeSrc && autoplayBlockedSrc === activeSrc);

  useEffect(() => {
    if (!isEditorMode) return;
    resumeOnVisibleRef.current = false;
    releaseActiveAudio(audioRef.current);
  }, [isEditorMode]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || isEditorMode) return;
    audio.volume = volume;
  }, [volume, activeSrc, isEditorMode]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || isEditorMode) return;
    audio.loop = loop;
  }, [loop, activeSrc, isEditorMode]);

  // Apply configured startAtSec offset cleanly whenever a new source loads.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeSrc) return;

    appliedInitialOffsetForSrcRef.current = null;

    const applyStartOffset = () => {
      if (appliedInitialOffsetForSrcRef.current === activeSrc) return;
      appliedInitialOffsetForSrcRef.current = activeSrc;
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
  }, [activeSrc, startAtSec]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || isEditorMode) return;

    const handlePlay = () => {
      claimActiveAudio(audio, () => setIsPlaying(false));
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
      releaseActiveAudio(audio);
    };
  }, [activeSrc, isEditorMode]);

  useEffect(() => {
    if (isEditorMode) return;

    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio || !activeSrc) return;

      if (document.hidden) {
        if (!audio.paused) {
          resumeOnVisibleRef.current = true;
          audio.pause();
        }
      } else if (resumeOnVisibleRef.current) {
        resumeOnVisibleRef.current = false;
        claimActiveAudio(audio, () => setIsPlaying(false));
        audio.play().catch(() => {
          setAutoplayBlockedSrc(activeSrc);
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [activeSrc, isEditorMode]);

  const attemptPlay = useCallback(
    (audio: HTMLAudioElement) => {
      if (isEditorMode) return;
      if (startAtSec > 0 && audio.currentTime < 0.25) {
        try {
          audio.currentTime = startAtSec;
        } catch {
          // Ignore seek error before ready
        }
      }
      audio.volume = volume;
      claimActiveAudio(audio, () => setIsPlaying(false));
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            setAutoplayBlockedSrc(null);
          })
          .catch(() => {
            // Browser autoplay policy blocked playback without direct gesture
            setAutoplayBlockedSrc(activeSrc);
          });
      }
    },
    [activeSrc, isEditorMode, startAtSec, volume]
  );

  const startMusic = useCallback(
    (options?: { fromOpening?: boolean }) => {
      if (isEditorMode) return;
      const audio = audioRef.current;
      if (!audio || !activeSrc) return;
      // Never autoplay on opening in Preview/Editor without explicit user click.
      if (options?.fromOpening && (!autoplayOnOpen || renderMode !== "published")) return;
      attemptPlay(audio);
    },
    [activeSrc, attemptPlay, autoplayOnOpen, isEditorMode, renderMode]
  );

  const toggleMusic = useCallback(() => {
    if (isEditorMode) return;
    const audio = audioRef.current;
    if (!audio || !activeSrc) return;

    if (!audio.paused) {
      audio.pause();
    } else {
      attemptPlay(audio);
    }
  }, [activeSrc, attemptPlay, isEditorMode]);

  const seekTo = useCallback(
    (seconds: number) => {
      if (isEditorMode) return;
      const audio = audioRef.current;
      if (!audio) return;
      const maxDur = Number.isFinite(audio.duration) ? audio.duration : seconds;
      const target = Math.max(0, Math.min(seconds, maxDur));
      try {
        audio.currentTime = target;
      } catch {
        // Ignore invalid seek
      }
    },
    [isEditorMode]
  );

  const setLiveVolume = useCallback(
    (nextVolume: number) => {
      const clamped = clampVolume(nextVolume);
      setVolumeState((prev) => ({ ...prev, value: clamped }));
      if (!isEditorMode && audioRef.current) {
        audioRef.current.volume = clamped;
      }
    },
    [isEditorMode]
  );

  const dismissAutoplayPrompt = useCallback(() => {
    setAutoplayBlockedSrc(null);
  }, []);

  const contextValue = useMemo<MusicContextValue>(
    () => ({
      hasAudio: Boolean(normalizedSrc),
      isPlaying: isEditorMode ? false : isPlaying,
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
    }),
    [
      normalizedSrc,
      isEditorMode,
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
    ]
  );

  return (
    <MusicContext.Provider value={contextValue}>
      {activeSrc ? (
        <audio
          ref={audioRef}
          src={activeSrc}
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
