"use client";

import { AnimatePresence, motion } from "motion/react";
import { invitation } from "@/src/data/invitation";
import { useSyncedLyrics } from "../hooks/useSyncedLyrics";

export function LyricsRail({
  lyricsSrc = invitation.audio.lyricsSrc,
  lyricsText,
}: {
  lyricsSrc?: string;
  lyricsText?: string;
} = {}) {
  const { activeLine, isReady, isPlaying } = useSyncedLyrics({
    lyricsSrc: lyricsSrc ?? "",
    lyricsText,
  });

  if (!isReady || !isPlaying || !activeLine) return null;

  return (
    <>
      {/* Mobile compact horizontal ribbon above floating controls */}
      <div
        aria-hidden="true"
        data-kn-lyrics="mobile"
        className="md:hidden fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 flex justify-center pointer-events-none"
      >
        <AnimatePresence mode="wait">
          <motion.p
            key={`${activeLine.time}-${activeLine.text}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
            className="max-w-[min(22rem,calc(100vw-1.5rem))] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/88 backdrop-blur-md px-3.5 py-1.5 text-center font-display italic text-xs leading-snug text-[var(--text-secondary)] shadow-sm line-clamp-2 break-words"
          >
            {activeLine.text}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Desktop vertical editorial rail */}
      <div
        aria-hidden="true"
        data-kn-lyrics="desktop"
        className="hidden md:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 pointer-events-none max-h-[85vh] items-center justify-center"
      >
        <AnimatePresence mode="wait">
          <motion.p
            key={`${activeLine.time}-${activeLine.text}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
            style={{ writingMode: "vertical-rl" }}
            className="font-display italic text-[13px] text-[var(--text-secondary)]/70 tracking-[0.1em] whitespace-nowrap max-h-[80vh]"
          >
            {activeLine.text}
          </motion.p>
        </AnimatePresence>
      </div>
    </>
  );
}
