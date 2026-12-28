"use client";

import { memo, useState } from "react";
import { motion } from "motion/react";
import { Camera } from "lucide-react";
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

export const PhotoboothCamera = memo(function PhotoboothCamera({
  bindVideoRef,
  filterId,
  frameId,
  layout,
  theme,
  coupleNames,
  displayDate,
  mirrored,
  isSimulated,
  isInitializing,
  isComposing,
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
  isInitializing: boolean;
  isComposing: boolean;
  flashKey: number;
  reducedMotion: boolean;
}) {
  const [hasFirstFrame, setHasFirstFrame] = useState(false);

  const filter = getFilterPreset(filterId);
  const frame = getFramePreset(frameId);
  const palette = resolveFramePalette(frame, theme);
  const monogram = extractCoupleMonogram(coupleNames);

  const clampedAspect = Math.max(0.62, Math.min(1.12, layout.slotAspect));
  const showPlaceholder = !isSimulated && (isInitializing || !hasFirstFrame);

  return (
    <div
      data-testid="photobooth-stage"
      data-filter={filterId}
      data-frame={frameId}
      data-layout={layout.id}
      data-simulated={isSimulated ? "true" : "false"}
      className="relative flex h-full w-full items-center justify-center overflow-hidden p-3 sm:p-5 md:p-6"
      style={{
        backgroundColor: theme.backgroundColor,
        contain: "layout style",
      }}
    >
      {/* Aspect-locked viewport so stream startup, filter switches & frame switches never jump or stretch */}
      <div
        className="relative flex h-full max-h-full w-full max-w-[440px] items-center justify-center overflow-hidden md:max-w-[520px]"
        style={{ contain: "layout style" }}
      >
        <div
          className={`relative max-h-full w-auto max-w-full overflow-hidden ${
            theme.compositionId === "celebration-confetti-arch"
              ? "border-2"
              : "border shadow-2xl"
          }`}
          style={{
            aspectRatio: `${clampedAspect}`,
            height: "100%",
            borderColor:
              theme.compositionId === "celebration-confetti-arch"
                ? "#1C1815"
                : theme.borderColor,
            backgroundColor: theme.surfaceColor,
            borderRadius:
              theme.compositionId === "celebration-confetti-arch"
                ? "18px"
                : theme.compositionId === "sage-herbarium" ||
                    theme.compositionId === "garden-conservatory" ||
                    theme.compositionId === "terracotta-sun-arch"
                  ? "14px"
                  : "0px",
            boxShadow:
              theme.compositionId === "celebration-confetti-arch"
                ? "6px 6px 0 #1C1815"
                : undefined,
          }}
        >
          {isSimulated ? (
            <div
              data-testid="photobooth-simulation-feed"
              className="flex h-full w-full flex-col items-center justify-center px-6 text-center transition-[filter] duration-150"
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
              <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed text-white/75">
                Kamera tidak diakses di editor. Uji filter, bingkai, dan layout secara aman.
              </p>
            </div>
          ) : (
            <video
              key="photobooth-live-video"
              ref={bindVideoRef}
              autoPlay
              playsInline
              muted
              onLoadedData={() => setHasFirstFrame(true)}
              onPlaying={() => setHasFirstFrame(true)}
              data-testid="photobooth-video"
              className="h-full w-full object-cover transition-[filter,opacity] duration-150"
              style={{
                filter: filter.previewFilter,
                transform: mirrored ? "scaleX(-1)" : "none",
                opacity: hasFirstFrame ? 1 : 0,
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

          {/* Non-interactive frame ornament overlay */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
            <div className="flex items-start justify-between gap-2">
              {theme.compositionId === "celebration-confetti-arch" && frame.id === theme.defaultFrame ? (
                <>
                  <span
                    className="absolute inset-2 rounded-[12px] border-2 border-dashed"
                    style={{ borderColor: "#FFC928", opacity: 0.92 }}
                  />
                  <span
                    className="relative z-10 inline-flex items-center gap-1 rounded-full border-2 border-[#1C1815] bg-[#E03E1A] px-2.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.16em] text-[#FFFDF7] mx-auto"
                    style={{ boxShadow: "2px 2px 0 #1C1815" }}
                  >
                    <span className="text-[#FFC928]" aria-hidden>✦</span>
                    {theme.mastheadLabel}
                    <span className="text-[#FFC928]" aria-hidden>✦</span>
                  </span>
                </>
              ) : theme.compositionId === "atelier-proof-sheet" && frame.id === theme.defaultFrame ? (
                <>
                  <span className="h-4 w-4 border-l-2 border-t-2" style={{ borderColor: palette.accent }} />
                  <span
                    className="truncate pt-0.5 text-[8px] font-semibold uppercase tracking-[0.22em]"
                    style={{ color: "rgba(255,255,255,0.88)", textShadow: "0 1px 4px rgba(0,0,0,0.7)" }}
                  >
                    {theme.mastheadLabel}
                  </span>
                  <span className="h-4 w-4 border-r-2 border-t-2" style={{ borderColor: palette.accent }} />
                </>
              ) : theme.compositionId === "riviera-postcard" && frame.id === theme.defaultFrame ? (
                <>
                  <span
                    className="absolute inset-2 border border-dashed"
                    style={{ borderColor: palette.accent, opacity: 0.72 }}
                  />
                  <span
                    className="truncate pl-1 text-[8px] font-semibold uppercase tracking-[0.2em]"
                    style={{ color: "rgba(255,255,255,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.7)" }}
                  >
                    {theme.mastheadLabel}
                  </span>
                  <span
                    className="mr-0.5 border border-dashed px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.14em]"
                    style={{
                      borderColor: palette.accent,
                      color: "rgba(255,255,255,0.92)",
                      textShadow: "0 1px 4px rgba(0,0,0,0.7)",
                    }}
                  >
                    {displayDate ? displayDate.slice(-4) : "POST"}
                  </span>
                </>
              ) : frame.ornamentStyle === "heritage" ? (
                <>
                  <span
                    className="h-5 w-5 border-l-2 border-t-2"
                    style={{ borderColor: palette.accent }}
                  />
                  <span
                    className="truncate pt-0.5 text-[8px] font-semibold uppercase tracking-[0.22em]"
                    style={{ color: "rgba(255,255,255,0.9)", textShadow: "0 1px 4px rgba(0,0,0,0.7)" }}
                  >
                    {frame.id === theme.defaultFrame && theme.mastheadLabel
                      ? theme.mastheadLabel
                      : "The Wedding Celebration"}
                  </span>
                  <span
                    className="h-5 w-5 border-r-2 border-t-2"
                    style={{ borderColor: palette.accent }}
                  />
                </>
              ) : frame.ornamentStyle === "monogram" ? (
                <>
                  <span
                    className="absolute inset-2 border"
                    style={{ borderColor: palette.accent, opacity: 0.55 }}
                  />
                  <span
                    className="w-full pt-0.5 text-center text-[8px] font-medium uppercase tracking-[0.24em]"
                    style={{ color: "rgba(255,255,255,0.88)", textShadow: "0 1px 4px rgba(0,0,0,0.68)" }}
                  >
                    {frame.id === theme.defaultFrame && theme.mastheadLabel
                      ? theme.mastheadLabel
                      : "The Wedding Celebration"}
                  </span>
                </>
              ) : frame.ornamentStyle === "terracotta" ? (
                <>
                  <span
                    className="absolute inset-2 rounded-2xl border"
                    style={{ borderColor: palette.accent, opacity: 0.65 }}
                  />
                  <span
                    className="w-full pt-0.5 text-center text-[8px] font-medium uppercase tracking-[0.24em]"
                    style={{ color: "rgba(255,255,255,0.9)", textShadow: "0 1px 4px rgba(0,0,0,0.68)" }}
                  >
                    {frame.id === theme.defaultFrame && theme.mastheadLabel
                      ? theme.mastheadLabel
                      : "Sunlit Celebration"}
                  </span>
                </>
              ) : frame.ornamentStyle === "botanical" ? (
                <>
                  <svg viewBox="0 0 80 40" className="h-6 w-12 opacity-85" aria-hidden>
                    <path
                      d="M4 34 Q24 14 58 8"
                      fill="none"
                      stroke={palette.accent}
                      strokeWidth="2"
                    />
                    <ellipse cx="22" cy="18" rx="6" ry="3" transform="rotate(-32 22 18)" fill={palette.accent} opacity="0.5" />
                    <ellipse cx="38" cy="13" rx="5.5" ry="2.5" transform="rotate(-18 38 13)" fill={palette.accent} opacity="0.45" />
                  </svg>
                  <span
                    className="truncate pr-1 pt-0.5 text-[8px] font-medium uppercase tracking-[0.22em]"
                    style={{ color: "rgba(255,255,255,0.9)", textShadow: "0 1px 4px rgba(0,0,0,0.68)" }}
                  >
                    {frame.id === theme.defaultFrame && theme.mastheadLabel
                      ? theme.mastheadLabel
                      : "Botanical Archive"}
                  </span>
                </>
              ) : frame.ornamentStyle === "editorial" ? (
                <span
                  className="w-full border-t pt-1 text-center text-[9px] font-semibold uppercase tracking-[0.24em]"
                  style={{
                    borderColor: "rgba(255,255,255,0.45)",
                    color: "rgba(255,255,255,0.92)",
                    textShadow: "0 1px 4px rgba(0,0,0,0.65)",
                  }}
                >
                  {frame.id === theme.defaultFrame && theme.mastheadLabel
                    ? theme.mastheadLabel
                    : "Special Edition"}
                </span>
              ) : (
                <span
                  className="w-full pt-0.5 text-center text-[8px] font-medium uppercase tracking-[0.24em]"
                  style={{ color: "rgba(255,255,255,0.88)", textShadow: "0 1px 4px rgba(0,0,0,0.65)" }}
                >
                  {frame.id === theme.defaultFrame && theme.mastheadLabel
                    ? theme.mastheadLabel
                    : "Gallery Print"}
                </span>
              )}
            </div>

            {theme.compositionId === "celebration-confetti-arch" && frame.id === theme.defaultFrame ? (
              <div
                className="relative z-10 flex items-center justify-between gap-2 rounded-full border-2 border-[#1C1815] bg-[#FFFDF7]/95 px-3 py-1 text-[9px] font-bold tracking-[0.1em] text-[#1C1815]"
                style={{ boxShadow: "2px 2px 0 #1C1815" }}
              >
                <span className="truncate uppercase">{coupleNames}</span>
                {displayDate && (
                  <span className="shrink-0 uppercase text-[#E03E1A]">{displayDate}</span>
                )}
              </div>
            ) : (
              <div
                className="flex items-end justify-between gap-2 rounded-sm bg-[#141210]/45 px-2.5 py-1 text-[10px] tracking-[0.14em] text-white backdrop-blur-[2px]"
              >
                <span className="truncate uppercase font-medium">{coupleNames}</span>
                {displayDate && (
                  <span className="shrink-0 uppercase opacity-90">{displayDate}</span>
                )}
              </div>
            )}

            {(frame.ornamentStyle === "heritage" ||
              (theme.compositionId === "atelier-proof-sheet" && frame.id === theme.defaultFrame)) && (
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

          {/* Calm initializing placeholder shown until the video emits its first real frame */}
          {showPlaceholder && (
            <div
              data-testid="photobooth-camera-placeholder"
              className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center"
              style={{
                backgroundColor: theme.surfaceColor,
                color: theme.textColor,
              }}
            >
              <div
                className="flex h-12 w-12 items-center justify-center border"
                style={{
                  borderColor: theme.borderColor,
                  backgroundColor: theme.accentSoftColor,
                  color: theme.accentColor,
                }}
              >
                <Camera size={22} strokeWidth={1.6} />
              </div>
              <p className="text-xs font-medium tracking-wide">
                Menyiapkan kamera...
              </p>
              <p
                className="max-w-[200px] text-[11px] leading-snug"
                style={{ color: theme.mutedTextColor }}
              >
                Pastikan izin kamera aktif untuk menampilkan pratinjau langsung.
              </p>
            </div>
          )}

          {/* Composing overlay while Canvas 2D builds the final frame */}
          {isComposing && (
            <div
              data-testid="photobooth-composing-overlay"
              role="status"
              aria-live="polite"
              className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2.5 bg-black/68 px-6 text-center text-white"
            >
              <p className="text-xs font-medium tracking-[0.14em] uppercase">
                Menyusun hasil foto...
              </p>
            </div>
          )}

          {/* Crisp non-prolonged shutter flash */}
          {flashKey > 0 && !reducedMotion && (
            <motion.div
              key={flashKey}
              initial={{ opacity: 0.78 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="pointer-events-none absolute inset-0 z-40 bg-white"
              aria-hidden
            />
          )}
        </div>
      </div>
    </div>
  );
});
