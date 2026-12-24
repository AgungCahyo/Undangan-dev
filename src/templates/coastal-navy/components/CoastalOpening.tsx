"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import { CoastalGalaCornerBorder, CoastalHorizonRule } from "./CoastalMotifs";

export function CoastalOpening(props: TemplateOpeningProps) {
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

  const isEditorial = layoutVariant === "editorial";
  const hasCoverImage = Boolean(resolvedCover.image?.trim());
  const blurUrl = hasCoverImage ? getBlurDataURL(resolvedCover.image) : undefined;

  const backgroundBackdrop = (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {hasCoverImage && (
        <Image
          src={resolvedCover.image}
          alt=""
          fill
          priority
          unoptimized={shouldUseUnoptimizedImage(resolvedCover.image)}
          style={mediaCss.imgStyle}
          className="object-cover object-center opacity-22"
          sizes="100vw"
          placeholder={blurUrl ? "blur" : "empty"}
          blurDataURL={blurUrl}
        />
      )}
      <div
        className="absolute inset-0"
        style={
          resolvedCover.overlayOpacity !== undefined
            ? {
                backgroundColor: resolvedCover.overlayColor ?? "var(--bg-primary)",
                opacity: Math.max(0.55, resolvedCover.overlayOpacity),
              }
            : undefined
        }
      />
      {resolvedCover.overlayOpacity === undefined && (
        <div className="absolute inset-0 bg-[var(--bg-primary)]/80" />
      )}
    </div>
  );

  const contentStage = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-role="gala-cover-stage"
      className="relative z-10 flex min-h-full w-full flex-col justify-between gap-4 px-5 pt-[calc(var(--kn-preview-header-h,0px)+1.25rem)] pb-7 sm:px-10 sm:pt-[calc(var(--kn-preview-header-h,0px)+2.25rem)] sm:pb-10 md:px-14 max-w-6xl mx-auto"
    >
      {/* Top Gala Navy Header Strip */}
      <div
        data-kn-role="gala-date-band"
        className="w-full shrink-0 px-3 sm:px-4 py-1.5 sm:py-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 text-[10px] font-display uppercase tracking-[0.16em] sm:tracking-[0.26em]"
      >
        <span style={secondaryTextStyle}>{resolvedCover.label || "Undangan Pernikahan"}</span>
        <span style={secondaryTextStyle}>{displayDate || "Tanggal belum diatur"}</span>
      </div>

      {/* Main Split Gala Stage */}
      <div
        data-kn-role="gala-cover-grid"
        className={`my-auto py-2 sm:py-4 w-full ${
          isEditorial
            ? "grid grid-cols-1 md:grid-cols-[1.05fr_0.95fr] gap-2.5 sm:gap-6 md:gap-10 items-center"
            : "flex flex-col items-center text-center gap-2.5 sm:gap-4"
        }`}
      >
        <div
          data-kn-role="gala-cover-photo"
          className={`w-full ${
            isEditorial
              ? "md:order-2 max-w-[180px] sm:max-w-[240px] md:max-w-[300px] mx-auto"
              : "max-w-[175px] sm:max-w-[215px]"
          }`}
        >
          <div data-kn-role="gala-card" className="p-1 sm:p-2">
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--muted)]">
              {hasCoverImage ? (
                <Image
                  src={resolvedCover.image}
                  alt="Wedding cover"
                  fill
                  priority
                  unoptimized={shouldUseUnoptimizedImage(resolvedCover.image)}
                  style={mediaCss.imgStyle}
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 220px, 340px"
                  placeholder={blurUrl ? "blur" : "empty"}
                  blurDataURL={blurUrl}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--bg-secondary)] px-3 text-center">
                  <span className="font-display text-2xl sm:text-3xl tracking-[0.2em] text-[var(--accent)]/80">
                    {monogram}
                  </span>
                  <span className="font-display text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                    Foto Sampul
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          data-kn-role="gala-cover-copy"
          className={`min-w-0 w-full flex flex-col gap-2 sm:gap-4 ${
            isEditorial
              ? "md:order-1 items-center text-center md:items-start md:text-left"
              : "items-center text-center"
          }`}
        >
          {showMonogram && (
            <span className="inline-flex items-center px-3 py-1 sm:px-3.5 sm:py-1.5 border border-[var(--text-primary)] font-display text-[11px] sm:text-xs uppercase tracking-[0.24em] sm:tracking-[0.28em] text-[var(--text-primary)]">
              {monogram}
            </span>
          )}

          <h1
            data-kn-role="gala-cover-title"
            style={headingFontStyle}
            className="font-display text-[clamp(1.65rem,5.2vw,3.9rem)] font-normal leading-[1.18] tracking-[0.015em] text-[var(--text-primary)] break-words max-w-full"
          >
            <span className="inline">{brideHeading}</span>
            <span className="mx-2 sm:mx-3 italic text-[var(--accent)] font-normal">&amp;</span>
            <span className="inline">{groomHeading}</span>
          </h1>

          {showFlourish && (
            <div className={isEditorial ? "md:self-start" : "mx-auto"}>
              <CoastalHorizonRule />
            </div>
          )}

          {showGuestName && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2 sm:px-5 sm:py-3 max-w-full sm:max-w-sm">
              <p className="font-display text-[10px] uppercase tracking-[0.2em] sm:tracking-[0.22em] text-[var(--text-tertiary)]">
                {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
              </p>
              <p className="font-display text-sm sm:text-base uppercase tracking-[0.08em] text-[var(--text-primary)] mt-0.5 sm:mt-1 break-words">
                {props.guestName}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleEnter}
            aria-label="Buka undangan"
            className="btn-editorial-filled max-w-full min-h-[44px] sm:min-h-[46px] px-5 sm:px-8 py-2.5 sm:py-3 mt-0.5 sm:mt-1 text-center break-words"
          >
            {resolvedCover.openHint ?? "Buka Undangan"}
          </button>
        </div>
      </div>

      {/* Bottom Rule */}
      <div className="w-full border-t border-[var(--text-primary)]/20 pt-2 sm:pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] sm:tracking-[0.24em] text-[var(--text-tertiary)] tabular-nums">
        <span>{resolvedCover.label || "Undangan Pernikahan"}</span>
        <span>{displayDate || monogram}</span>
      </div>
    </div>
  );

  if (isEditorMode) {
    return (
      <div
        data-inv-cover=""
        data-inv-cover-editor="true"
        data-inv-render-mode="editor"
        onClick={() => props.onSelectInEditor?.()}
        className={`group relative w-full min-h-[700px] md:min-h-[780px] overflow-hidden bg-[var(--bg-primary)] cursor-pointer transition-shadow ${
          props.isSelectedInEditor
            ? "ring-2 ring-[var(--accent)] ring-inset z-[2]"
            : "hover:ring-1 hover:ring-[var(--accent)]/60 hover:ring-inset"
        }`}
      >
        <div
          data-editor-quickbar=""
          className={`absolute top-2 left-2 right-2 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none transition-opacity ${
            props.isSelectedInEditor ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 font-body text-[10px] uppercase tracking-[0.12em] pointer-events-auto shadow-xs ${
              props.isSelectedInEditor
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border)]"
            }`}
          >
            Sampul · Coastal Navy
          </span>
        </div>
        {backgroundBackdrop}
        {showCornerFrame && <CoastalGalaCornerBorder />}
        {contentStage}
      </div>
    );
  }

  return (
    <motion.div
      data-inv-cover=""
      data-inv-render-mode={resolvedRenderMode}
      initial={reduceMotion ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)" }}
      animate={
        reduceMotion
          ? { opacity: isEntering ? 0 : 1 }
          : { clipPath: isEntering ? "inset(0% 0% 100% 0%)" : "inset(0% 0% 0% 0%)" }
      }
      transition={{ duration: reduceMotion ? 0.35 : 0.85, ease: [0.2, 0.7, 0.2, 1] }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[var(--bg-primary)]"
    >
      {backgroundBackdrop}
      {showCornerFrame && <CoastalGalaCornerBorder />}
      {contentStage}
    </motion.div>
  );
}
