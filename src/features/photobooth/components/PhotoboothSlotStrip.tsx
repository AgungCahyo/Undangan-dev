"use client";

import { Check, RotateCcw } from "lucide-react";
import { resolvePhotoboothModalChrome } from "../presets/modal-chrome";
import type { CapturedSlot, PhotoboothThemeTokens } from "../types";

export function PhotoboothSlotStrip({
  totalSlots,
  slots,
  activeSlotIndex,
  theme,
  disabled,
  onRetakeSlot,
  onComposeReady,
}: {
  totalSlots: number;
  slots: readonly CapturedSlot[];
  activeSlotIndex: number;
  theme: PhotoboothThemeTokens;
  disabled?: boolean;
  onRetakeSlot: (slotIndex: number) => void;
  onComposeReady: () => void;
}) {
  if (totalSlots <= 1) return null;

  const chrome = resolvePhotoboothModalChrome(theme);
  const slotMap = new Map(slots.map((s) => [s.slotIndex, s]));
  const allFilled = slots.length >= totalSlots;

  return (
    <div
      data-testid="photobooth-slot-strip"
      className="flex items-center justify-between gap-2 border-t px-3 py-2"
      style={{
        borderColor: theme.borderColor,
        backgroundColor: theme.surfaceColor,
      }}
    >
      <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none]">
        {Array.from({ length: totalSlots }).map((_, idx) => {
          const captured = slotMap.get(idx);
          const isTarget = !allFilled && idx === activeSlotIndex;

          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || !captured}
              onClick={() => captured && onRetakeSlot(idx)}
              data-testid={`photobooth-slot-${idx}`}
              aria-label={
                captured
                  ? `Ulangi foto slot ${idx + 1}`
                  : `Slot foto ${idx + 1} belum terisi`
              }
              title={captured ? "Ketuk untuk ulangi foto ini" : `Foto ${idx + 1}`}
              className="group relative flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden border transition cursor-pointer disabled:cursor-default"
              style={{
                borderRadius: chrome.controlBorderRadius,
                borderColor: isTarget || captured ? theme.accentColor : theme.borderColor,
                borderWidth: isTarget ? 2 : 1,
                backgroundColor: theme.surfaceElevatedColor,
                color: theme.mutedTextColor,
              }}
            >
              {captured ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={captured.previewUrl}
                    alt={`Foto ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                    <RotateCcw size={13} className="text-white" />
                  </span>
                </>
              ) : (
                <span className="text-xs font-medium tabular-nums">{idx + 1}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {allFilled ? (
          <button
            type="button"
            disabled={disabled}
            data-testid="photobooth-compose-now"
            onClick={onComposeReady}
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap transition hover:brightness-110 cursor-pointer disabled:opacity-50"
            style={{
              borderRadius: chrome.controlBorderRadius,
              backgroundColor: theme.accentColor,
              color: theme.isDarkTheme ? "#141210" : "#FFFFFF",
            }}
          >
            <Check size={14} />
            Lihat Hasil
          </button>
        ) : (
          <span
            className="text-[11px] font-medium tabular-nums whitespace-nowrap"
            style={{ color: theme.mutedTextColor }}
          >
            {slots.length}/{totalSlots} foto
          </span>
        )}
      </div>
    </div>
  );
}
