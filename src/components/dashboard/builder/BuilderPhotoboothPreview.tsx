"use client";

import { useMemo, useState } from "react";
import { getFramePreset } from "@/src/features/photobooth/presets/frame-presets";
import {
  extractCoupleMonogram,
  resolvePhotoboothTheme,
} from "@/src/features/photobooth/presets/template-presets";
import { resolveFramePalette } from "@/src/features/photobooth/engine/frames";
import type { PhotoboothLayoutId } from "@/src/features/photobooth/types";

interface BuilderPhotoboothPreviewProps {
  templateId?: string;
  templateVersion?: string;
  coupleNames?: string;
  displayDate?: string;
}

const PREVIEW_LAYOUTS: ReadonlyArray<{ id: PhotoboothLayoutId; label: string; slots: number }> = [
  { id: "single", label: "1 Foto", slots: 1 },
  { id: "duo", label: "Duo 2", slots: 2 },
  { id: "collage", label: "Grid 2×2", slots: 4 },
];

/**
 * Pure, zero-camera, zero-upload inline Photobooth specimen preview rendered
 * directly inside the Builder personalization step so couples and resellers
 * experience their invitation's exact Photobooth theme before paying/publishing.
 */
export function BuilderPhotoboothPreview({
  templateId,
  templateVersion,
  coupleNames,
  displayDate,
}: BuilderPhotoboothPreviewProps) {
  const [layoutId, setLayoutId] = useState<PhotoboothLayoutId>("single");

  const theme = useMemo(
    () => resolvePhotoboothTheme({ templateId, templateVersion }),
    [templateId, templateVersion]
  );
  const frame = useMemo(() => getFramePreset(theme.defaultFrame), [theme.defaultFrame]);
  const palette = useMemo(() => resolveFramePalette(frame, theme), [frame, theme]);

  const effectiveNames = coupleNames?.trim() || "Nama Pasangan";
  const monogram = extractCoupleMonogram(effectiveNames);
  const activeLayout = PREVIEW_LAYOUTS.find((l) => l.id === layoutId) ?? PREVIEW_LAYOUTS[0];
  const isLeftAligned =
    theme.compositionId === "ivory-gallery-mat" ||
    theme.compositionId === "magazine-cover-issue";
  const isDashedBorder = theme.compositionId === "riviera-postcard";
  const isRoundedArch =
    theme.compositionId === "sage-herbarium" ||
    theme.compositionId === "terracotta-sun-arch" ||
    theme.compositionId === "celebration-confetti-arch";

  return (
    <div
      data-testid="builder-photobooth-preview"
      className="grid gap-4 sm:grid-cols-[190px_minmax(0,1fr)] items-center rounded-2xl border border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] p-4"
    >
      {/* Pure CSS miniature specimen of the invitation's Photobooth print */}
      <div className="mx-auto w-full max-w-[190px]">
        <div
          className="relative aspect-[3/4] w-full rounded-lg p-2.5 flex flex-col justify-between shadow-sm transition-colors"
          style={{
            backgroundColor: palette.background,
            color: palette.ink,
          }}
        >
          {/* Decorative template-native outer frame border */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-1.5"
            style={{
              borderColor: palette.accent,
              borderWidth: theme.compositionId === "noir-cinema-frame" ? "1px" : "1.5px",
              borderStyle: isDashedBorder ? "dashed" : "solid",
              borderRadius: isRoundedArch ? "16px 16px 4px 4px" : "0px",
              opacity: 0.72,
            }}
          />

          {/* Masthead */}
          <p
            className={`relative z-10 text-[6.5px] font-semibold uppercase tracking-[0.22em] pt-0.5 truncate ${
              isLeftAligned ? "text-left px-1" : "text-center"
            }`}
            style={{ color: palette.accent }}
          >
            {theme.mastheadLabel ?? "THE WEDDING CELEBRATION"}
          </p>

          {/* Slot preview grid */}
          <div
            className={`relative z-10 my-1.5 flex-1 grid gap-1 px-1 ${
              activeLayout.id === "collage"
                ? "grid-cols-2 grid-rows-2"
                : activeLayout.id === "duo"
                  ? "grid-rows-2"
                  : "grid-cols-1"
            }`}
          >
            {Array.from({ length: activeLayout.slots }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-center border text-[10px] font-medium"
                style={{
                  borderColor: palette.hairline,
                  background: `linear-gradient(145deg, ${theme.surfaceElevatedColor} 0%, ${theme.accentColor}44 100%)`,
                  color: "#FAF6EE",
                }}
              >
                {activeLayout.slots === 1 ? (
                  <span style={{ fontFamily: theme.headingFont }} className="text-lg tracking-wide opacity-90">
                    {monogram}
                  </span>
                ) : (
                  <span className="text-[7px] uppercase tracking-[0.14em] opacity-85">
                    Foto {idx + 1}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Footer metadata */}
          <div className={`relative z-10 space-y-0.5 pb-1 px-1 ${isLeftAligned ? "text-left" : "text-center"}`}>
            {frame.showMonogram && (
              <span
                aria-hidden
                className="inline-flex h-4 w-4 items-center justify-center rounded-full border text-[6px] font-semibold mb-0.5"
                style={{
                  borderColor: palette.accent,
                  color: palette.accent,
                  backgroundColor: palette.background,
                }}
              >
                {monogram}
              </span>
            )}
            <p
              className="truncate text-[10px] leading-tight"
              style={{ fontFamily: theme.headingFont, color: palette.ink }}
            >
              {effectiveNames}
            </p>
            {displayDate ? (
              <p className="truncate text-[6px] uppercase tracking-[0.16em]" style={{ color: palette.muted }}>
                {displayDate}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Descriptive theme details + safe layout toggle */}
      <div className="space-y-3 min-w-0">
        <div className="space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
            Pratinjau Bingkai · {theme.themeName}
          </p>
          <p className="font-body text-xs text-[var(--text-primary)] font-medium leading-relaxed">
            {theme.compositionSummary ?? frame.description}
          </p>
          <p className="font-body text-[11px] text-[var(--text-tertiary)] leading-relaxed">
            Menyesuaikan otomatis dengan tema undangan Anda. Tidak mengakses kamera dan tidak
            mengunggah foto selama pratinjau di editor.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih tata letak contoh PhotoBooth">
          {PREVIEW_LAYOUTS.map((opt) => {
            const active = layoutId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setLayoutId(opt.id)}
                className={`min-h-[36px] px-3 rounded-xl border text-[11px] transition-colors ${
                  active
                    ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white font-semibold"
                    : "border-[var(--ws-border)] bg-[var(--ws-canvas)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
