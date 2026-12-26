"use client";

import { Check } from "lucide-react";
import { PHOTOBOOTH_FRAME_PRESETS } from "../presets/frame-presets";
import { resolveFramePalette } from "../engine/frames";
import type { PhotoboothFrameId, PhotoboothThemeTokens } from "../types";

export function PhotoboothFramePicker({
  selectedFrameId,
  theme,
  onSelect,
}: {
  selectedFrameId: PhotoboothFrameId;
  theme: PhotoboothThemeTokens;
  onSelect: (id: PhotoboothFrameId) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Pilih bingkai foto"
      data-testid="photobooth-frame-picker"
      className="flex gap-2.5 overflow-x-auto px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {PHOTOBOOTH_FRAME_PRESETS.map((frame) => {
        const selected = frame.id === selectedFrameId;
        const palette = resolveFramePalette(frame, theme);

        return (
          <button
            key={frame.id}
            type="button"
            role="radio"
            aria-checked={selected}
            data-testid={`photobooth-frame-${frame.id}`}
            onClick={() => onSelect(frame.id)}
            className="flex min-w-[78px] min-h-[64px] shrink-0 flex-col items-center gap-1.5 px-1 py-1 text-center transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ outlineColor: theme.accentColor }}
          >
            <span
              className="relative flex h-12 w-12 items-center justify-center border transition"
              style={{
                backgroundColor: palette.background,
                borderColor: selected ? theme.accentColor : theme.borderColor,
                borderWidth: selected ? 2 : 1,
              }}
            >
              {/* Miniature SVG preview matching frame ornament style */}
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
                {frame.ornamentStyle === "monogram" && (
                  <rect
                    x="3"
                    y="3"
                    width="34"
                    height="42"
                    fill="none"
                    stroke={palette.accent}
                    strokeWidth="0.9"
                  />
                )}
                {frame.ornamentStyle === "heritage" && (
                  <>
                    <path d="M3 9V3h6M37 9V3h-6M3 39v6h6M37 39v6h-6" fill="none" stroke={palette.accent} strokeWidth="1.6" />
                  </>
                )}
                {frame.ornamentStyle === "botanical" && (
                  <>
                    <path d="M3 10c4-4 7-5 10-6" fill="none" stroke={palette.accent} strokeWidth="1.4" />
                    <path d="M37 38c-4 4-7 5-10 6" fill="none" stroke={palette.accent} strokeWidth="1.4" />
                  </>
                )}
                {frame.ornamentStyle === "editorial" && (
                  <>
                    <line x1="6" y1="4" x2="34" y2="4" stroke={palette.accent} strokeWidth="1.4" />
                    <line x1="6" y1="39" x2="34" y2="39" stroke={palette.accent} strokeWidth="1.4" />
                  </>
                )}
                {frame.ornamentStyle === "terracotta" && (
                  <rect x="3" y="3" width="34" height="42" rx="6" fill="none" stroke={palette.accent} strokeWidth="1.2" />
                )}
                <line x1="12" y1="41" x2="28" y2="41" stroke={palette.ink} strokeWidth="1.4" />
              </svg>

              {selected && (
                <span
                  className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full"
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
              {frame.label.split(" ")[0]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
