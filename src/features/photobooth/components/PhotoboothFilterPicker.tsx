"use client";

import { Check } from "lucide-react";
import { PHOTOBOOTH_FILTER_PRESETS } from "../presets/filter-presets";
import type { PhotoboothFilterId, PhotoboothThemeTokens } from "../types";

export function PhotoboothFilterPicker({
  selectedFilterId,
  theme,
  onSelect,
}: {
  selectedFilterId: PhotoboothFilterId;
  theme: PhotoboothThemeTokens;
  onSelect: (id: PhotoboothFilterId) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Pilih filter warna"
      data-testid="photobooth-filter-picker"
      className="flex gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
            className="group flex min-w-[66px] min-h-[64px] shrink-0 flex-col items-center gap-1.5 px-1 py-1 text-center transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              outlineColor: theme.accentColor,
            }}
          >
            <span
              className="relative flex h-11 w-14 items-center justify-center overflow-hidden border transition"
              style={{
                background: preset.swatchGradient,
                filter: preset.previewFilter,
                borderColor: selected ? theme.accentColor : theme.borderColor,
                borderWidth: selected ? 2 : 1,
              }}
            >
              {selected && (
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.isDarkTheme ? "#141210" : "#FFFFFF",
                  }}
                >
                  <Check size={12} strokeWidth={2.5} />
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
              {preset.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
