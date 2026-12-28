"use client";

import { AnimatePresence, motion } from "motion/react";
import { getSealBorderRadius, type ModalSealShape } from "../presets/modal-chrome";

export function PhotoboothCountdown({
  seconds,
  phase,
  currentSlotIndex,
  totalSlots,
  completedCount,
  reducedMotion,
  accentColor,
  sealShape = "circle",
  controlBorderRadius = "0px",
  headingFont,
}: {
  seconds: number;
  phase: "idle" | "countdown" | "capturing" | "between-shots";
  currentSlotIndex: number;
  totalSlots: number;
  completedCount: number;
  reducedMotion: boolean;
  accentColor: string;
  sealShape?: ModalSealShape;
  controlBorderRadius?: string;
  headingFont?: string;
}) {
  const showNumber = phase === "countdown" && seconds > 0;
  const statusLabel =
    phase === "countdown"
      ? totalSlots > 1
        ? `Foto ${currentSlotIndex + 1} dari ${totalSlots} dalam ${seconds}`
        : `Bersiap dalam ${seconds}`
      : phase === "between-shots"
        ? `Foto ${completedCount} dari ${totalSlots} tersimpan · Siap pose berikutnya`
        : phase === "capturing"
          ? "Mengambil foto..."
          : "";

  return (
    <>
      {/* Screen-reader live region announcing countdown & multi-capture progress */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {statusLabel}
      </div>

      <AnimatePresence>
        {showNumber && (
          <motion.div
            key={`cd-${currentSlotIndex}-${seconds}`}
            data-testid="photobooth-countdown"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.25 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
            transition={{ duration: reducedMotion ? 0.1 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-x-0 top-6 z-30 flex flex-col items-center gap-1"
          >
            <div
              className="flex h-20 w-20 items-center justify-center border-2 bg-black/55 text-4xl font-semibold tabular-nums text-white backdrop-blur-sm"
              style={{
                borderColor: accentColor,
                borderRadius: getSealBorderRadius(sealShape),
                fontFamily: headingFont,
              }}
            >
              {seconds}
            </div>
            {totalSlots > 1 && (
              <span
                className="bg-black/60 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-white backdrop-blur-sm"
                style={{ borderRadius: controlBorderRadius }}
              >
                Foto {currentSlotIndex + 1} dari {totalSlots}
              </span>
            )}
          </motion.div>
        )}

        {phase === "between-shots" && (
          <motion.div
            key="between-shots"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-0 top-6 z-30 flex justify-center px-4"
          >
            <span
              className="bg-black/70 px-4 py-2 text-xs font-medium tracking-wide text-white backdrop-blur-sm"
              style={{ borderRadius: controlBorderRadius }}
            >
              Foto {completedCount} dari {totalSlots} siap · Pose berikutnya!
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
