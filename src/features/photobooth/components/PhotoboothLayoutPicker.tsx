"use client";

import { Check } from "lucide-react";
import { PHOTOBOOTH_LAYOUT_PRESETS } from "../presets/layout-presets";
import type { PhotoboothLayoutId, PhotoboothThemeTokens } from "../types";

export function PhotoboothLayoutPicker({
  selectedLayoutId,
  theme,
  disabled,
  onSelect,
}: {
  selectedLayoutId: PhotoboothLayoutId;
  theme: PhotoboothThemeTokens;
  disabled?: boolean;
  onSelect: (id: PhotoboothLayoutId) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Pilih layout foto"
      data-testid="photobooth-layout-picker"
      className="flex gap-2.5 overflow-x-auto px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
            className="flex min-w-[78px] min-h-[64px] shrink-0 flex-col items-center gap-1.5 px-1 py-1 text-center transition cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ outlineColor: theme.accentColor }}
          >
            <span
              className="relative flex h-12 w-12 items-center justify-center border p-1.5 transition"
              style={{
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
              className="whitespace-nowrap text-[11px] leading-none tabular-nums"
              style={{
                color: selected ? theme.textColor : theme.mutedTextColor,
                fontWeight: selected ? 600 : 400,
              }}
            >
              {layout.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
