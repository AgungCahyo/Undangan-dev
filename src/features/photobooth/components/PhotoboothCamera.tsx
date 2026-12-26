"use client";

import { motion } from "motion/react";
import { getFilterPreset } from "../presets/filter-presets";
import { getFramePreset } from "../presets/frame-presets";
import { extractCoupleMonogram } from "../presets/template-presets";
import { resolveFramePalette } from "../engine/frames";
import type {
  PhotoboothFilterId,
  PhotoboothFrameId,
  PhotoboothLayoutPreset,
  PhotoboothThemeTokens,
} from "../types";

export function PhotoboothCamera({
  bindVideoRef,
  filterId,
  frameId,
  layout,
  theme,
  coupleNames,
  displayDate,
  mirrored,
  isSimulated,
  isLoading,
  flashKey,
  reducedMotion,
}: {
  bindVideoRef: (node: HTMLVideoElement | null) => void;
  filterId: PhotoboothFilterId;
  frameId: PhotoboothFrameId;
  layout: PhotoboothLayoutPreset;
  theme: PhotoboothThemeTokens;
  coupleNames: string;
  displayDate: string;
  mirrored: boolean;
  isSimulated: boolean;
  isLoading: boolean;
  flashKey: number;
  reducedMotion: boolean;
}) {
  const filter = getFilterPreset(filterId);
  const frame = getFramePreset(frameId);
  const palette = resolveFramePalette(frame, theme);
  const monogram = extractCoupleMonogram(coupleNames);

  return (
    <div
      data-testid="photobooth-stage"
      data-filter={filterId}
      data-frame={frameId}
      data-layout={layout.id}
      data-simulated={isSimulated ? "true" : "false"}
      className="relative flex h-full w-full items-center justify-center overflow-hidden p-3 sm:p-4"
      style={{ backgroundColor: theme.backgroundColor }}
    >
      {/* Framed camera viewport matched to active slot aspect ratio */}
      <div
        className="relative max-h-full w-full max-w-[420px] overflow-hidden border shadow-2xl"
        style={{
          aspectRatio: `${Math.max(0.58, Math.min(1.15, layout.slotAspect))}`,
          borderColor: theme.borderColor,
          backgroundColor: "#0c0b0a",
        }}
      >
        {isSimulated ? (
          <div
            data-testid="photobooth-simulation-feed"
            className="flex h-full w-full flex-col items-center justify-center px-6 text-center transition-[filter] duration-200"
            style={{
              background: `linear-gradient(145deg, ${theme.surfaceElevatedColor} 0%, ${theme.backgroundColor} 52%, ${theme.accentColor} 100%)`,
              filter: filter.previewFilter,
            }}
          >
            <div
              className="mb-4 flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/30"
              aria-hidden
            >
              <span
                className="text-2xl font-medium tracking-wide text-white/90"
                style={{ fontFamily: theme.headingFont }}
              >
                {monogram}
              </span>
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/90">
              Mode Simulasi Editor
            </p>
            <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed text-white/70">
              Kamera tidak diakses di editor. Uji filter, bingkai, dan layout secara aman.
            </p>
          </div>
        ) : (
          <video
            ref={bindVideoRef}
            autoPlay
            playsInline
            muted
            data-testid="photobooth-video"
            className="h-full w-full object-cover transition-[filter] duration-150"
            style={{
              filter: filter.previewFilter,
              transform: mirrored ? "scaleX(-1)" : "none",
            }}
          />
        )}

        {/* Lightweight color wash matching Canvas export post-effects */}
        {filter.parameters.overlayColor && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: filter.parameters.overlayColor }}
          />
        )}

        {/* Lightweight matte fade lift matching export */}
        {filter.parameters.fadeAlpha && filter.parameters.fadeAlpha > 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: `rgba(248, 243, 234, ${Math.min(0.16, filter.parameters.fadeAlpha)})`,
            }}
          />
        )}

        {/* Live procedural vignette matching Canvas export */}
        {filter.parameters.vignette && filter.parameters.vignette > 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle, transparent 42%, rgba(12,10,8,${filter.parameters.vignette}) 100%)`,
            }}
          />
        )}

        {/* Subtle frame guide overlay so guest sees ornament & typography tone live */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
          <div className="flex items-start justify-between">
            {frame.ornamentStyle === "heritage" && (
              <>
                <span
                  className="h-5 w-5 border-l-2 border-t-2"
                  style={{ borderColor: palette.accent }}
                />
                <span
                  className="h-5 w-5 border-r-2 border-t-2"
                  style={{ borderColor: palette.accent }}
                />
              </>
            )}
            {frame.ornamentStyle === "monogram" && (
              <span
                className="absolute inset-2 border"
                style={{ borderColor: palette.accent, opacity: 0.55 }}
              />
            )}
            {frame.ornamentStyle === "terracotta" && (
              <span
                className="absolute inset-2 rounded-2xl border"
                style={{ borderColor: palette.accent, opacity: 0.65 }}
              />
            )}
            {frame.ornamentStyle === "botanical" && (
              <svg viewBox="0 0 80 40" className="h-6 w-12 opacity-80" aria-hidden>
                <path
                  d="M4 34 Q24 14 58 8"
                  fill="none"
                  stroke={palette.accent}
                  strokeWidth="2"
                />
                <ellipse cx="22" cy="18" rx="6" ry="3" transform="rotate(-32 22 18)" fill={palette.accent} opacity="0.5" />
                <ellipse cx="38" cy="13" rx="5.5" ry="2.5" transform="rotate(-18 38 13)" fill={palette.accent} opacity="0.45" />
              </svg>
            )}
            {frame.ornamentStyle === "editorial" && (
              <span
                className="w-full border-t text-center pt-1 text-[9px] font-semibold uppercase tracking-[0.28em]"
                style={{
                  borderColor: "rgba(255,255,255,0.45)",
                  color: "rgba(255,255,255,0.88)",
                  textShadow: "0 1px 4px rgba(0,0,0,0.65)",
                }}
              >
                Special Edition
              </span>
            )}
          </div>

          <div
            className="flex items-end justify-between gap-2 pb-0.5 text-[10px] tracking-[0.14em] text-white/90"
            style={{ textShadow: "0 1px 6px rgba(0,0,0,0.75)" }}
          >
            <span className="truncate uppercase">{coupleNames}</span>
            {displayDate && (
              <span className="shrink-0 uppercase opacity-80">{displayDate}</span>
            )}
          </div>

          {frame.ornamentStyle === "heritage" && (
            <div className="pointer-events-none flex items-end justify-between">
              <span
                className="h-5 w-5 border-b-2 border-l-2"
                style={{ borderColor: palette.accent }}
              />
              <span
                className="h-5 w-5 border-b-2 border-r-2"
                style={{ borderColor: palette.accent }}
              />
            </div>
          )}
        </div>

        {/* Camera loading skeleton */}
        {isLoading && !isSimulated && (
          <div
            data-testid="photobooth-camera-loading"
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/75 text-white"
          >
            <div
              className="h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-t-white"
              aria-hidden
            />
            <p className="text-xs tracking-wide text-white/85">Menyiapkan kamera...</p>
          </div>
        )}

        {/* Shutter flash confirmation */}
        {flashKey > 0 && !reducedMotion && (
          <motion.div
            key={flashKey}
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 z-40 bg-white"
            aria-hidden
          />
        )}
      </div>
    </div>
  );
}
