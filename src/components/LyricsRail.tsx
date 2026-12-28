"use client";

import { AnimatePresence, motion } from "motion/react";
import { invitation } from "@/src/data/invitation";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
import { useSyncedLyrics } from "../hooks/useSyncedLyrics";

export function LyricsRail({
  lyricsSrc = invitation.audio.lyricsSrc,
  lyricsText,
}: {
  lyricsSrc?: string;
  lyricsText?: string;
} = {}) {
  const runtime = useInvitationRuntime();
  const theme = resolveGuestExperienceTheme({
    templateId: runtime.templateId,
    templateVersion: runtime.templateVersion,
  });
  const { activeLine, isReady, isPlaying } = useSyncedLyrics({
    lyricsSrc: lyricsSrc ?? "",
    lyricsText,
  });

  if (!isReady || !isPlaying || !activeLine) return null;

  const isPoster = theme.lyricsVariant === "poster-sticker";
  const isPostcard = theme.lyricsVariant === "postcard-stamp";
  const isDouble =
    theme.lyricsVariant === "double-rule-band" ||
    theme.lyricsVariant === "velvet-rule" ||
    theme.lyricsVariant === "maritime-band";
  const isUppercase =
    theme.lyricsVariant === "masthead-ticker" ||
    theme.lyricsVariant === "cinema-subtitle" ||
    theme.lyricsVariant === "crop-label" ||
    theme.lyricsVariant === "sharp-caption";
  const isSoft =
    theme.lyricsVariant === "soft-ribbon" ||
    theme.lyricsVariant === "arch-note" ||
    isPoster;

  const mobileBorderRadius = isSoft ? "9999px" : theme.controlRadius;
  const mobileBorderStyle = isPostcard ? "dashed" : isDouble ? "double" : "solid";

  return (
    <>
      {/* Mobile compact template-themed lyric caption above floating controls */}
      <div
        aria-hidden="true"
        data-kn-lyrics="mobile"
        data-kn-lyrics-variant={theme.lyricsVariant}
        className="md:hidden fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 flex justify-center pointer-events-none"
      >
        <AnimatePresence mode="wait">
          <motion.p
            key={`${activeLine.time}-${activeLine.text}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
            style={{
              backgroundColor: theme.surface,
              color: theme.ink,
              borderColor: theme.border,
              borderStyle: mobileBorderStyle,
              borderWidth: isDouble ? "3px" : theme.borderWidth,
              borderRadius: mobileBorderRadius,
              fontFamily: isUppercase ? theme.fontBody : theme.fontDisplay,
              boxShadow: isPoster
                ? `3px 3px 0 ${theme.ink}`
                : theme.polarity === "dark"
                  ? "0 8px 24px rgba(0,0,0,0.45)"
                  : "0 4px 16px rgba(0,0,0,0.08)",
            }}
            className={`max-w-[min(22rem,calc(100vw-1.5rem))] backdrop-blur-md px-3.5 py-1.5 text-center leading-snug line-clamp-2 break-words ${
              isUppercase
                ? "text-[10px] uppercase tracking-[0.14em] font-medium"
                : isPoster
                  ? "text-xs font-semibold"
                  : "italic text-xs"
            }`}
          >
            {theme.lyricsVariant === "cinema-subtitle" ? `“${activeLine.text}”` : activeLine.text}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Desktop vertical template-matched editorial rail */}
      <div
        aria-hidden="true"
        data-kn-lyrics="desktop"
        data-kn-lyrics-variant={theme.lyricsVariant}
        className="hidden md:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 pointer-events-none max-h-[85vh] items-center justify-center"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeLine.time}-${activeLine.text}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
            className="flex flex-col items-center gap-2.5"
          >
            <span
              className="w-px h-6 opacity-60"
              style={{ backgroundColor: theme.accent }}
            />
            <p
              style={{
                writingMode: "vertical-rl",
                color: theme.inkSoft,
                fontFamily: isUppercase ? theme.fontBody : theme.fontDisplay,
              }}
              className={`whitespace-nowrap max-h-[70vh] ${
                isUppercase
                  ? "text-[10px] uppercase tracking-[0.22em] font-medium"
                  : isPoster
                    ? "text-xs font-bold tracking-[0.06em]"
                    : "italic text-[13px] tracking-[0.1em]"
              }`}
            >
              {activeLine.text}
            </p>
            <span
              className="w-1.5 h-1.5 opacity-80"
              style={{
                backgroundColor: theme.accent,
                borderRadius: isSoft ? "9999px" : "0px",
              }}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}
