"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  AtelierCatalogStamp,
  AtelierCobaltBrushArc,
  AtelierExhibitionArtwork,
  AtelierExhibitionSeal,
  AtelierGridRule,
  AtelierInkBrush,
  AtelierPaperFoldTape,
} from "./AtelierMotifs";

function extractYear(displayDate: string): string {
  const m = displayDate.match(/\b(19|20)\d{2}\b/);
  return m ? m[0] : "2026";
}

function extractDayToken(displayDate: string): string {
  const m = displayDate.match(/\b([0-3]?\d)\b/);
  return m ? m[1].padStart(2, "0") : "EX";
}

export function AtelierOpening(props: TemplateOpeningProps) {
  const {
    resolvedRenderMode,
    isEditorMode,
    isEntering,
    reduceMotion,
    resolvedCover,
    mediaCss,
    monogram,
    brideHeading,
    groomHeading,
    showGuestName,
    layoutVariant,
    showCornerFrame,
    showFlourish,
    showMonogram,
    displayDate,
    headingFontStyle,
    secondaryTextStyle,
    handleEnter,
  } = useResolvedOpening(props);

  const [openingAnim, setOpeningAnim] = useState(false);

  const coverImage = resolvedCover.image?.trim() || "";
  const disableAnim = isEditorMode || Boolean(reduceMotion);
  const yearLabel = extractYear(displayDate || "");
  const dayToken = extractDayToken(displayDate || "");
  const exhibitionLabel = resolvedCover.label?.trim() || "Pameran Pernikahan";
  const isCentered = layoutVariant === "centered";
  const isEditorial = layoutVariant === "editorial";

  const triggerEnter = () => {
    if (isEditorMode) {
      props.onSelectInEditor?.();
      return;
    }
    if (openingAnim || isEntering) return;
    if (disableAnim) {
      handleEnter();
      return;
    }
    setOpeningAnim(true);
    handleEnter();
  };

  const shellClasses = isEditorMode
    ? `group relative w-full min-h-[700px] md:min-h-[780px] overflow-x-clip at-surface-plaster text-[var(--at-ink)] flex flex-col justify-between cursor-pointer transition-shadow ${
        props.isSelectedInEditor
          ? "ring-2 ring-[var(--at-cobalt)] ring-inset z-[2]"
          : "hover:ring-1 hover:ring-[var(--at-cobalt)]/60 hover:ring-inset"
      }`
    : `fixed inset-0 z-50 overflow-y-auto overflow-x-hidden w-full min-h-[100svh] at-surface-plaster text-[var(--at-ink)] flex flex-col justify-between transition-opacity duration-500 ${
        isEntering ? "opacity-0 pointer-events-none" : "opacity-100"
      }`;

  return (
    <div
      data-inv-cover=""
      data-kn-template-component="atelier-opening"
      data-kn-role="atelier-opening-cover"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
      className={shellClasses}
    >
      {/* Top Exhibition Poster Header Bar */}
      <header className="relative z-20 w-full at-container pt-5 sm:pt-7">
        <div className="flex items-center justify-between gap-3 border-b-2 border-[var(--at-rule-strong)] pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-2 w-2 bg-[var(--at-vermilion)] shrink-0" aria-hidden="true" />
            <span className="at-mono text-[10px] sm:text-[10.5px] font-medium text-[var(--at-ink)] truncate">
              {exhibitionLabel}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {showMonogram && (
              <span className="at-mono text-[10px] sm:text-[10.5px] font-medium text-[var(--at-cobalt)]">
                {monogram}
              </span>
            )}
            <span className="at-mono text-[10px] text-[var(--at-muted)] at-num">
              ED. {yearLabel}
            </span>
          </div>
        </div>
      </header>

      <motion.div
        data-inv-cover-layout={layoutVariant}
        data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
        initial={disableAnim ? false : { opacity: 1, y: 14 }}
        animate={
          isEntering && !disableAnim
            ? { opacity: 0, y: -16 }
            : { opacity: 1, y: 0 }
        }
        transition={
          disableAnim
            ? { duration: 0 }
            : { duration: 0.62, ease: [0.18, 0.96, 0.24, 1] }
        }
        className="relative z-10 my-auto w-full at-container py-6 sm:py-10 md:py-12"
      >
        {isCentered ? (
          /* Monolithic Centered Gallery Plakat */
          <div className="relative max-w-3xl mx-auto border border-[var(--at-rule-strong)] bg-[var(--at-paper)] p-6 sm:p-11 md:p-14 text-center space-y-6">
            {showFlourish && (
              <AtelierPaperFoldTape
                priority
                className="at-edge-orn hidden sm:block absolute -top-5 -left-5 w-18 h-18 -rotate-6 z-20"
              />
            )}
            <div className="flex items-center justify-center gap-3">
              {showMonogram && (
                <AtelierCatalogStamp monogram={monogram} index={`EX. ${yearLabel}`} />
              )}
              <AtelierExhibitionSeal priority className="w-11 h-11 opacity-90" />
            </div>

            <div className="space-y-2">
              <p className="at-mono text-[10px] text-[var(--at-cobalt)]">
                {displayDate || `Edisi ${yearLabel}`}
              </p>
              <h1
                data-kn-role="atelier-cover-title"
                className="at-display text-[clamp(2.4rem,6.5vw,4.7rem)] leading-[0.96] font-bold text-[var(--at-ink)] break-words"
                style={headingFontStyle}
              >
                {brideHeading}
                <span className="block text-[0.55em] text-[var(--at-cobalt)] font-extrabold my-1">
                  &amp;
                </span>
                {groomHeading}
              </h1>
            </div>

            {showGuestName && (
              <div className="border-y border-[var(--at-rule)] py-3 max-w-sm mx-auto">
                <span className="at-mono text-[9.5px] text-[var(--at-muted)] block mb-0.5">
                  {resolvedCover.guestGreetingLabel ?? "Undangan Khusus"}
                </span>
                <p className="at-display text-lg font-semibold text-[var(--at-ink)] break-words">
                  {props.guestName}
                </p>
              </div>
            )}

            <div className="pt-1 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerEnter();
                }}
                aria-label="Buka undangan"
                className="at-btn-cobalt w-full sm:w-auto"
              >
                <span>Buka Pameran</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </button>
              <p className="at-body text-xs text-[var(--at-muted)]" style={secondaryTextStyle}>
                {resolvedCover.openHint ?? "Masuk ke ruang undangan digital"}
              </p>
            </div>
          </div>
        ) : isEditorial ? (
          /* Asymmetric Exhibition Catalogue Spread */
          <div className="grid grid-cols-1 md:grid-cols-[1.08fr_0.92fr] gap-8 md:gap-12 items-center border border-[var(--at-rule-strong)] bg-[var(--at-paper)] p-5 sm:p-10 md:p-12">
            <div className="space-y-5 min-w-0">
              <div className="flex items-center gap-3">
                <span className="inline-block bg-[var(--at-cobalt)] text-[var(--at-on-cobalt)] at-mono text-[9.5px] px-2.5 py-1 at-num">
                  NO. {dayToken}
                </span>
                <span className="at-mono text-[10px] text-[var(--at-muted)] at-num">
                  {displayDate}
                </span>
              </div>

              <h1
                data-kn-role="atelier-cover-title"
                className="at-display text-[clamp(2.35rem,5.5vw,4.35rem)] leading-[0.98] font-bold text-[var(--at-ink)] break-words"
                style={headingFontStyle}
              >
                {brideHeading}
                <span className="text-[var(--at-cobalt)] font-extrabold mx-2">&amp;</span>
                {groomHeading}
              </h1>

              {showGuestName && (
                <div className="border-t border-[var(--at-rule)] pt-4 space-y-0.5">
                  <span className="at-mono text-[9.5px] text-[var(--at-muted)] block">
                    {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
                  </span>
                  <p className="at-display text-xl font-semibold text-[var(--at-ink)] break-words">
                    {props.guestName}
                  </p>
                </div>
              )}

              <div className="pt-1 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerEnter();
                  }}
                  aria-label="Buka undangan"
                  className="at-btn-cobalt w-full sm:w-auto"
                >
                  <span>Buka Pameran</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </button>
                <p className="at-body text-xs text-[var(--at-muted)]" style={secondaryTextStyle}>
                  {resolvedCover.openHint ?? "Ketuk untuk memasuki katalog acara"}
                </p>
              </div>
            </div>

            <div className="relative">
              {showFlourish && (
                <AtelierCobaltBrushArc
                  float
                  priority
                  className="at-edge-orn hidden md:block absolute -right-6 -bottom-6 w-28 h-28 opacity-75 z-20"
                />
              )}
              <div className="relative w-full aspect-[4/5] overflow-hidden at-mask-chamfer bg-[var(--at-stone)]">
                {coverImage ? (
                  <Image
                    src={coverImage}
                    alt={`${brideHeading} dan ${groomHeading}`}
                    fill
                    priority
                    unoptimized={shouldUseUnoptimizedImage(coverImage)}
                    style={mediaCss.imgStyle}
                    className="object-cover object-top at-photo-grade"
                    sizes="(max-width: 768px) 90vw, 420px"
                  />
                ) : (
                  <AtelierExhibitionArtwork className="h-full w-full" priority />
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Default Iconic Contemporary Art Exhibition Poster */
          <div className="at-cover-poster border border-[var(--at-rule-strong)] bg-[var(--at-paper)]">
            {/* Left Klein Ultramarine Vertical Exhibition Spine */}
            {showCornerFrame ? (
              <div className="at-cover-poster-spine at-surface-cobalt flex sm:flex-col items-center justify-between px-4 py-3 sm:px-3 sm:py-6 gap-3">
                <span className="at-condensed text-3xl sm:text-5xl font-bold leading-none text-[var(--at-on-cobalt)] at-num">
                  {dayToken}
                </span>
                <span className="at-vertical-tag text-[var(--at-on-cobalt)]/90 hidden sm:block">
                  {displayDate || `PAMERAN ${yearLabel}`}
                </span>
                <span className="at-mono text-[9.5px] sm:hidden text-[var(--at-on-cobalt)]/95 at-num truncate">
                  {displayDate || yearLabel}
                </span>
                <span className="at-mono text-[9.5px] text-[var(--at-on-cobalt)]/90 at-num shrink-0 hidden sm:inline">
                  {yearLabel}
                </span>
                <span className="at-mono text-[9px] text-[var(--at-on-cobalt)]/90 at-num shrink-0 sm:hidden">
                  EX. 01
                </span>
              </div>
            ) : (
              <div className="at-cover-poster-spine hidden sm:block w-2 bg-[var(--at-cobalt)]" aria-hidden="true" />
            )}

            {/* Center Monumental Poster Typography */}
            <div className="flex flex-col justify-between px-5 py-5 sm:px-7 sm:py-8 md:py-11 gap-5 sm:gap-7 min-w-0">
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="at-mono text-[10px] text-[var(--at-vermilion)] font-medium">
                    Karya Utama &middot; 01
                  </p>
                  {showMonogram && (
                    <span className="at-mono text-[10px] text-[var(--at-muted)]">
                      {monogram}
                    </span>
                  )}
                </div>

                <h1
                  data-kn-role="atelier-cover-title"
                  className="at-display text-[clamp(2.25rem,6vw,4.85rem)] leading-[0.95] font-bold text-[var(--at-ink)] break-words"
                  style={headingFontStyle}
                >
                  <span className="block">{brideHeading}</span>
                  <span className="inline-flex items-center gap-3 my-0.5 sm:my-1">
                    <span className="text-[var(--at-cobalt)] font-extrabold text-[0.68em]">
                      &amp;
                    </span>
                    <span className="h-[3px] w-12 sm:w-20 bg-[var(--at-ink)] inline-block" aria-hidden="true" />
                  </span>
                  <span className="block">{groomHeading}</span>
                </h1>

                {displayDate && (
                  <p
                    className="at-condensed text-base sm:text-xl text-[var(--at-ink-soft)] tracking-wide at-num pt-0.5"
                    style={secondaryTextStyle}
                  >
                    {displayDate}
                  </p>
                )}
              </div>

              <div className="space-y-4 sm:space-y-5 border-t border-[var(--at-rule)] pt-4 sm:pt-5">
                {showGuestName && (
                  <div className="space-y-0.5 min-w-0">
                    <span className="at-mono text-[9.5px] text-[var(--at-muted)] block">
                      {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
                    </span>
                    <p className="at-display text-lg sm:text-xl font-semibold text-[var(--at-ink)] break-words">
                      {props.guestName}
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerEnter();
                    }}
                    aria-label="Buka undangan"
                    className="at-btn-cobalt w-full sm:w-auto shrink-0"
                  >
                    <span>Buka Undangan</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </button>
                  <p className="at-body text-xs text-[var(--at-muted)]" style={secondaryTextStyle}>
                    {resolvedCover.openHint ?? "Masuk untuk melihat jadwal & cerita kami"}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Sculptural Arch Portrait + Alpha Ink Brush Gesture */}
            <figure className="at-cover-poster-media relative flex flex-col justify-center p-5 pt-0 sm:p-7 sm:pl-0">
              <div className="relative w-full">
                {showFlourish && (
                  <>
                    <AtelierInkBrush
                      float
                      priority
                      className="at-edge-orn hidden md:block absolute -right-5 -top-7 w-36 h-36 opacity-80 z-0 rotate-12"
                    />
                    <AtelierPaperFoldTape
                      priority
                      className="at-edge-orn hidden sm:block absolute -left-5 top-8 w-14 h-14 opacity-90 z-20 -rotate-12"
                    />
                  </>
                )}
                <div className="relative z-10 w-full aspect-[4/5] max-h-[26rem] overflow-hidden at-mask-arch border border-[var(--at-rule-strong)] bg-[var(--at-stone)]">
                  {coverImage ? (
                    <Image
                      src={coverImage}
                      alt={`${brideHeading} dan ${groomHeading}`}
                      fill
                      priority
                      unoptimized={shouldUseUnoptimizedImage(coverImage)}
                      style={mediaCss.imgStyle}
                      className="object-cover object-top at-photo-grade"
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 48vw, 380px"
                    />
                  ) : (
                    <AtelierExhibitionArtwork className="h-full w-full" priority />
                  )}
                </div>
                <figcaption className="relative z-10 pt-2.5 flex items-center justify-between gap-2">
                  <span className="at-mono text-[9.5px] text-[var(--at-muted)] truncate">
                    FIG. 01 &mdash; {brideHeading} &amp; {groomHeading}
                  </span>
                  <AtelierExhibitionSeal priority className="w-8 h-8 shrink-0 opacity-90" />
                </figcaption>
              </div>
            </figure>
          </div>
        )}
      </motion.div>

      {/* Bottom Exhibition Index Footer Rule */}
      <footer className="relative z-10 w-full at-container pb-5 sm:pb-7">
        <AtelierGridRule label="The Atelier" code={`CAT. ${yearLabel}`} />
      </footer>
    </div>
  );
}
