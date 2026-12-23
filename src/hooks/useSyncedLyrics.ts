"use client";

import { useEffect, useState, startTransition } from "react";
import { parseLRC, type LyricLine } from "../lib/lrc-parser";
import { useMusic } from "@/src/context/MusicContext";

interface UseSyncedLyricsResult {
  activeLine: LyricLine | null;
  /** True once lyrics (URL or inline text) have been parsed into at least one line */
  isReady: boolean;
  isPlaying: boolean;
}

export interface UseSyncedLyricsOptions {
  lyricsSrc?: string;
  lyricsText?: string;
  offsetSeconds?: number;
}

function adjustParsedLines(rawText: string, offsetSeconds: number): LyricLine[] | null {
  const parsed = parseLRC(rawText);
  const adjusted = parsed
    .map((line) => ({ ...line, time: Math.max(0, line.time + offsetSeconds) }))
    .sort((a, b) => a.time - b.time);
  return adjusted.length > 0 ? adjusted : null;
}

export function useSyncedLyrics(
  sourceOrPath: string | UseSyncedLyricsOptions | undefined,
  offsetSecondsArg: number = 0
): UseSyncedLyricsResult {
  const lyricsSrc =
    typeof sourceOrPath === "string" ? sourceOrPath : sourceOrPath?.lyricsSrc;
  const lyricsText =
    typeof sourceOrPath === "string" ? undefined : sourceOrPath?.lyricsText;
  const offsetSeconds =
    typeof sourceOrPath === "string"
      ? offsetSecondsArg
      : (sourceOrPath?.offsetSeconds ?? offsetSecondsArg);

  const { audioRef, isPlaying } = useMusic();
  const [lines, setLines] = useState<LyricLine[] | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Load & parse inline lyrics first; otherwise fetch the .lrc file once per path.
  useEffect(() => {
    const inline = lyricsText?.trim();
    if (inline) {
      const nextLines = adjustParsedLines(inline, offsetSeconds);
      startTransition(() => {
        setLines(nextLines);
      });
      return;
    }

    if (!lyricsSrc) {
      startTransition(() => {
        setLines(null);
      });
      return;
    }

    let cancelled = false;

    fetch(lyricsSrc)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error("lyrics file not found"))))
      .then((text) => {
        if (cancelled) return;
        const nextLines = adjustParsedLines(text, offsetSeconds);
        startTransition(() => {
          setLines(nextLines);
        });
      })
      .catch(() => {
        if (!cancelled) {
          startTransition(() => {
            setLines(null);
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [lyricsSrc, lyricsText, offsetSeconds]);

  // Track playback position directly on the <audio> element.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !lines || lines.length === 0) {
      startTransition(() => {
        setActiveIndex(-1);
      });
      return;
    }

    const handleTimeUpdate = () => {
      const t = audio.currentTime;
      let idx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i]!.time <= t) idx = i;
        else break;
      }
      setActiveIndex((prev) => (prev === idx ? prev : idx));
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("seeked", handleTimeUpdate);
    handleTimeUpdate();

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("seeked", handleTimeUpdate);
    };
  }, [audioRef, lines]);

  return {
    activeLine: lines && activeIndex >= 0 ? lines[activeIndex]! : null,
    isReady: Boolean(lines),
    isPlaying,
  };
}
