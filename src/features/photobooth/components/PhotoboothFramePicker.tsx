"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import { PHOTOBOOTH_FRAME_PRESETS } from "../presets/frame-presets";
import { resolvePhotoboothModalChrome } from "../presets/modal-chrome";
import { resolveFramePalette } from "../engine/frames";
import type { PhotoboothFrameId, PhotoboothThemeTokens } from "../types";

export const PhotoboothFramePicker = memo(function PhotoboothFramePicker({
  selectedFrameId,
  theme,
  layoutMode = "scroll",
  onSelect,
}: {
  selectedFrameId: PhotoboothFrameId;
  theme: PhotoboothThemeTokens;
  layoutMode?: "scroll" | "grid";
  onSelect: (id: PhotoboothFrameId) => void;
}) {
  const chrome = resolvePhotoboothModalChrome(theme);

  return (
    <div
      role="radiogroup"
      aria-label="Pilih bingkai foto"
      data-testid="photobooth-frame-picker"
      className={
        layoutMode === "grid"
          ? "grid grid-cols-2 gap-2 p-1"
          : "flex gap-2.5 overflow-x-auto px-3 py-2 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      }
    >
      {PHOTOBOOTH_FRAME_PRESETS.map((frame) => {
        const selected = frame.id === selectedFrameId;
        const isNative = frame.id === theme.defaultFrame;
        const palette = resolveFramePalette(frame, theme);
        const compId = isNative ? theme.compositionId : undefined;

        return (
          <button
            key={frame.id}
            type="button"
            role="radio"
            aria-checked={selected}
            data-testid={`photobooth-frame-${frame.id}`}
            onClick={() => onSelect(frame.id)}
            className={
              layoutMode === "grid"
                ? "flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 border p-2 text-center transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                : "flex min-w-[74px] min-h-[66px] shrink-0 flex-col items-center justify-center gap-1.5 px-1 py-1 text-center transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            }
            style={{
              outlineColor: theme.accentColor,
              borderRadius: chrome.controlBorderRadius,
              borderColor:
                layoutMode === "grid"
                  ? selected
                    ? theme.accentColor
                    : theme.borderColor
                  : "transparent",
              backgroundColor:
                layoutMode === "grid"
                  ? selected
                    ? theme.accentSoftColor
                    : theme.surfaceElevatedColor
                  : "transparent",
            }}
          >
            <span
              className="relative flex h-11 w-12 items-center justify-center border transition-[border-color]"
              style={{
                backgroundColor: palette.background,
                borderColor: selected ? theme.accentColor : theme.borderColor,
                borderWidth: selected ? 2 : 1,
                borderRadius: chrome.controlBorderRadius,
              }}
            >
              <svg viewBox="0 0 40 48" className="h-9 w-8" aria-hidden>
                <rect
                  x="6"
                  y="7"
                  width="28"
                  height="28"
                  fill="rgba(128,128,128,0.22)"
                  stroke={palette.accent}
                  strokeWidth="1"
                />
                {compId === "riviera-postcard" ? (
                  <>
                    <rect x="3" y="3" width="34" height="42" fill="none" stroke={palette.accent} strokeWidth="1" strokeDasharray="3 2" />
                    <rect x="27" y="4.5" width="7" height="5" fill="none" stroke={palette.accent} strokeWidth="0.9" strokeDasharray="1.5 1" />
                  </>
                ) : compId === "atelier-proof-sheet" ? (
                  <path
                    d="M4 9V5h4M36 9V5h-4M4 33v4h4M36 33v4h-4"
                    fill="none"
                    stroke={palette.accent}
                    strokeWidth="1.4"
                  />
                ) : compId === "noir-cinema-frame" ? (
                  <>
                    <rect x="3" y="3" width="34" height="42" fill="none" stroke={palette.accent} strokeWidth="0.9" />
                    <path d="M1.2 10h1.4M1.2 18h1.4M1.2 26h1.4M1.2 34h1.4M37.4 10h1.4M37.4 18h1.4M37.4 26h1.4M37.4 34h1.4" stroke={palette.accent} strokeWidth="1.4" />
                  </>
                ) : compId === "letter-wax-seal" ? (
                  <>
                    <rect x="3" y="3" width="34" height="42" fill="none" stroke={palette.accent} strokeWidth="0.9" />
                    <circle cx="20" cy="39" r="3" fill={palette.accent} />
                  </>
                ) : compId === "sage-herbarium" ? (
                  <path
                    d="M3 45V13a10 10 0 0 1 10-10h14a10 10 0 0 1 10 10v32Z"
                    fill="none"
                    stroke={palette.accent}
                    strokeWidth="1.2"
                  />
                ) : compId === "gold-atelier-frame" ? (
                  <>
                    <rect x="3" y="3" width="34" height="42" fill="none" stroke={palette.accent} strokeWidth="1" />
                    <circle cx="3" cy="3" r="1.4" fill={palette.accent} />
                    <circle cx="37" cy="3" r="1.4" fill={palette.accent} />
                    <circle cx="3" cy="45" r="1.4" fill={palette.accent} />
                    <circle cx="37" cy="45" r="1.4" fill={palette.accent} />
                  </>
                ) : frame.ornamentStyle === "monogram" ? (
                  <rect x="3" y="3" width="34" height="42" fill="none" stroke={palette.accent} strokeWidth="0.9" />
                ) : frame.ornamentStyle === "heritage" ? (
                  <path d="M3 9V3h6M37 9V3h-6M3 39v6h6M37 39v6h-6" fill="none" stroke={palette.accent} strokeWidth="1.6" />
                ) : frame.ornamentStyle === "botanical" ? (
                  <>
                    <path d="M3 10c4-4 7-5 10-6" fill="none" stroke={palette.accent} strokeWidth="1.4" />
                    <path d="M37 38c-4 4-7 5-10 6" fill="none" stroke={palette.accent} strokeWidth="1.4" />
                  </>
                ) : frame.ornamentStyle === "editorial" ? (
                  <>
                    <line x1="6" y1="4" x2="34" y2="4" stroke={palette.accent} strokeWidth="1.4" />
                    <line x1="6" y1="39" x2="34" y2="39" stroke={palette.accent} strokeWidth="1.4" />
                  </>
                ) : frame.ornamentStyle === "terracotta" ? (
                  <rect x="3" y="3" width="34" height="42" rx="6" fill="none" stroke={palette.accent} strokeWidth="1.2" />
                ) : null}
                <line x1="12" y1="41" x2="28" y2="41" stroke={palette.ink} strokeWidth="1.4" />
              </svg>

              {selected && (
                <span
                  className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full shadow-sm"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.isDarkTheme ? "#141210" : "#FFFFFF",
                  }}
                >
                  <Check size={10} strokeWidth={3} />
                </span>
              )}
            </span>

            <span
              className="whitespace-nowrap text-[11px] leading-none"
              style={{
                color: selected ? theme.textColor : theme.mutedTextColor,
                fontWeight: selected ? 600 : 400,
              }}
            >
              {isNative
                ? layoutMode === "grid"
                  ? `${theme.themeName.split(" ").slice(-1)[0]} (Tema)`
                  : "Tema"
                : layoutMode === "grid"
                  ? frame.label
                  : frame.label.split(" ")[0]}
            </span>
          </button>
        );
      })}
    </div>
  );
});
