"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import { PHOTOBOOTH_FILTER_PRESETS } from "../presets/filter-presets";
import { resolvePhotoboothModalChrome } from "../presets/modal-chrome";
import type { PhotoboothFilterId, PhotoboothThemeTokens } from "../types";

export const PhotoboothFilterPicker = memo(function PhotoboothFilterPicker({
  selectedFilterId,
  theme,
  layoutMode = "scroll",
  onSelect,
}: {
  selectedFilterId: PhotoboothFilterId;
  theme: PhotoboothThemeTokens;
  layoutMode?: "scroll" | "grid";
  onSelect: (id: PhotoboothFilterId) => void;
}) {
  const chrome = resolvePhotoboothModalChrome(theme);

  return (
    <div
      role="radiogroup"
      aria-label="Pilih filter warna"
      data-testid="photobooth-filter-picker"
      className={
        layoutMode === "grid"
          ? "grid grid-cols-2 gap-2 p-1"
          : "flex gap-2 overflow-x-auto px-3 py-2 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      }
    >
      {PHOTOBOOTH_FILTER_PRESETS.map((preset) => {
        const selected = preset.id === selectedFilterId;
        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={selected}
            data-testid={`photobooth-filter-${preset.id}`}
            onClick={() => onSelect(preset.id)}
            className={
              layoutMode === "grid"
                ? "flex min-h-[60px] w-full flex-col items-center justify-center gap-1.5 border p-2 text-center transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                : "flex min-w-[66px] min-h-[66px] shrink-0 flex-col items-center justify-center gap-1.5 px-1 py-1 text-center transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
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
              className="relative flex h-11 w-14 items-center justify-center overflow-hidden border transition-[border-color]"
              style={{
                borderRadius: chrome.controlBorderRadius,
                background: preset.swatchGradient,
                filter: preset.previewFilter,
                borderColor: selected ? theme.accentColor : theme.borderColor,
                borderWidth: selected ? 2 : 1,
              }}
            >
              {selected && (
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full shadow-sm"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.isDarkTheme ? "#141210" : "#FFFFFF",
                  }}
                >
                  <Check size={12} strokeWidth={2.6} />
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
              {layoutMode === "grid" ? preset.label : preset.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
});
