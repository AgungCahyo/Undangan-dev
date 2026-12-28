"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import { PHOTOBOOTH_LAYOUT_PRESETS } from "../presets/layout-presets";
import { resolvePhotoboothModalChrome } from "../presets/modal-chrome";
import type { PhotoboothLayoutId, PhotoboothThemeTokens } from "../types";

export const PhotoboothLayoutPicker = memo(function PhotoboothLayoutPicker({
  selectedLayoutId,
  theme,
  disabled,
  layoutMode = "scroll",
  onSelect,
}: {
  selectedLayoutId: PhotoboothLayoutId;
  theme: PhotoboothThemeTokens;
  disabled?: boolean;
  layoutMode?: "scroll" | "grid";
  onSelect: (id: PhotoboothLayoutId) => void;
}) {
  const chrome = resolvePhotoboothModalChrome(theme);

  return (
    <div
      role="radiogroup"
      aria-label="Pilih layout foto"
      data-testid="photobooth-layout-picker"
      className={
        layoutMode === "grid"
          ? "grid grid-cols-2 gap-2 p-1"
          : "flex gap-2.5 overflow-x-auto px-3 py-2 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      }
    >
      {PHOTOBOOTH_LAYOUT_PRESETS.map((layout) => {
        const selected = layout.id === selectedLayoutId;

        return (
          <button
            key={layout.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            data-testid={`photobooth-layout-${layout.id}`}
            onClick={() => onSelect(layout.id)}
            className={
              layoutMode === "grid"
                ? "flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 border p-2 text-center transition cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
                : "flex min-w-[74px] min-h-[66px] shrink-0 flex-col items-center justify-center gap-1.5 px-1 py-1 text-center transition cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
            }
            style={{
              outlineColor: theme.accentColor,
              borderRadius: layoutMode === "grid" ? chrome.controlBorderRadius : undefined,
              borderColor: layoutMode === "grid" ? (selected ? theme.accentColor : theme.borderColor) : "transparent",
              backgroundColor:
                layoutMode === "grid"
                  ? selected
                    ? theme.accentSoftColor
                    : theme.surfaceElevatedColor
                  : "transparent",
            }}
          >
            <span
              className="relative flex h-11 w-12 items-center justify-center border p-1.5 transition-[border-color]"
              style={{
                borderRadius: chrome.controlBorderRadius,
                borderColor: selected ? theme.accentColor : theme.borderColor,
                borderWidth: selected ? 2 : 1,
                backgroundColor: selected ? theme.accentSoftColor : theme.surfaceElevatedColor,
              }}
            >
              <span
                className="grid h-full w-full gap-0.5"
                style={{
                  gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
                }}
                aria-hidden
              >
                {Array.from({ length: layout.slotCount }).map((_, idx) => (
                  <span
                    key={idx}
                    className="block h-full w-full"
                    style={{
                      backgroundColor: selected ? theme.accentColor : theme.mutedTextColor,
                      opacity: selected ? 0.9 : 0.45,
                    }}
                  />
                ))}
              </span>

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
              className="whitespace-nowrap text-[11px] leading-none tabular-nums"
              style={{
                color: selected ? theme.textColor : theme.mutedTextColor,
                fontWeight: selected ? 600 : 400,
              }}
            >
              {layoutMode === "grid" ? layout.label : layout.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
});
