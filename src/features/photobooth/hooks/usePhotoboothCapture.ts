"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CapturedSlot } from "../types";

export interface CaptureSequenceProgress {
  active: boolean;
  phase: "idle" | "countdown" | "capturing" | "between-shots";
  countdownSeconds: number;
  currentSlotIndex: number;
  totalSlots: number;
  completedCount: number;
}

const IDLE_PROGRESS: CaptureSequenceProgress = {
  active: false,
  phase: "idle",
  countdownSeconds: 0,
  currentSlotIndex: 0,
  totalSlots: 1,
  completedCount: 0,
};

function waitCancelable(ms: number, isCancelled: () => boolean): Promise<boolean> {
  return new Promise((resolve) => {
    if (ms <= 0) {
      resolve(!isCancelled());
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      if (isCancelled()) {
        window.clearInterval(timer);
        resolve(false);
        return;
      }
      if (Date.now() - start >= ms) {
        window.clearInterval(timer);
        resolve(true);
      }
    }, 60);
  });
}

/**
 * Pure slot merge helper exported for unit testing.
 */
export function upsertCapturedSlot(
  slots: readonly CapturedSlot[],
  nextSlot: CapturedSlot
): CapturedSlot[] {
  const existingIndex = slots.findIndex((s) => s.slotIndex === nextSlot.slotIndex);
  if (existingIndex === -1) {
    return [...slots, nextSlot].sort((a, b) => a.slotIndex - b.slotIndex);
  }
  const copy = [...slots];
  copy[existingIndex] = nextSlot;
  return copy;
}

export function usePhotoboothCapture() {
  const runIdRef = useRef(0);
  const busyRef = useRef(false);
  const [progress, setProgress] = useState<CaptureSequenceProgress>(IDLE_PROGRESS);
  const [flashKey, setFlashKey] = useState(0);

  const cancel = useCallback(() => {
    runIdRef.current += 1;
    busyRef.current = false;
    setProgress(IDLE_PROGRESS);
  }, []);

  useEffect(() => cancel, [cancel]);

  const runSequence = useCallback(
    async (options: {
      slotIndices: readonly number[];
      totalSlots: number;
      countdownSeconds: number;
      interShotDelayMs?: number;
      reducedMotion?: boolean;
      captureSlot: (slotIndex: number) => Promise<CapturedSlot | null>;
      onSlotCaptured: (slot: CapturedSlot) => void;
    }): Promise<{ completed: boolean; cancelled: boolean; failed: boolean }> => {
      if (busyRef.current) {
        return { completed: false, cancelled: true, failed: false };
      }

      const myRunId = ++runIdRef.current;
      const isCancelled = () => myRunId !== runIdRef.current;
      busyRef.current = true;

      const {
        slotIndices,
        totalSlots,
        countdownSeconds,
        interShotDelayMs = 850,
        reducedMotion = false,
        captureSlot,
        onSlotCaptured,
      } = options;

      try {
        for (let step = 0; step < slotIndices.length; step++) {
          const slotIndex = slotIndices[step];

          // Countdown phase before each shot (instant 0 skips countdown).
          if (countdownSeconds > 0) {
            for (let sec = countdownSeconds; sec >= 1; sec--) {
              if (isCancelled()) return { completed: false, cancelled: true, failed: false };
              setProgress({
                active: true,
                phase: "countdown",
                countdownSeconds: sec,
                currentSlotIndex: slotIndex,
                totalSlots,
                completedCount: step,
              });
              const ok = await waitCancelable(reducedMotion ? 650 : 900, isCancelled);
              if (!ok) return { completed: false, cancelled: true, failed: false };
            }
          }

          if (isCancelled()) return { completed: false, cancelled: true, failed: false };

          setProgress({
            active: true,
            phase: "capturing",
            countdownSeconds: 0,
            currentSlotIndex: slotIndex,
            totalSlots,
            completedCount: step,
          });

          const slot = await captureSlot(slotIndex);
          if (isCancelled()) return { completed: false, cancelled: true, failed: false };
          if (!slot) {
            return { completed: false, cancelled: false, failed: true };
          }

          setFlashKey((k) => k + 1);
          onSlotCaptured(slot);

          if (step < slotIndices.length - 1) {
            setProgress({
              active: true,
              phase: "between-shots",
              countdownSeconds: 0,
              currentSlotIndex: slotIndices[step + 1],
              totalSlots,
              completedCount: step + 1,
            });
            const ok = await waitCancelable(interShotDelayMs, isCancelled);
            if (!ok) return { completed: false, cancelled: true, failed: false };
          }
        }

        return { completed: true, cancelled: false, failed: false };
      } catch {
        return { completed: false, cancelled: false, failed: true };
      } finally {
        if (myRunId === runIdRef.current) {
          busyRef.current = false;
          setProgress(IDLE_PROGRESS);
        }
      }
    },
    []
  );

  return {
    progress,
    isBusy: progress.active,
    flashKey,
    runSequence,
    cancel,
  };
}
