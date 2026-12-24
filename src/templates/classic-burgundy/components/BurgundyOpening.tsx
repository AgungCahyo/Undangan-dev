"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import { BurgundyRoyalCornerFrame, BurgundyRoyalDivider } from "./BurgundyMotifs";

export function BurgundyOpening(props: TemplateOpeningProps) {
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
          className="object-cover object-center opacity-18"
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
                opacity: Math.max(0.6, resolvedCover.overlayOpacity),
              }
            : undefined
        }
      />
      {resolvedCover.overlayOpacity === undefined && (
        <div className="absolute inset-0 bg-[var(--bg-primary)]/82" />
      )}
    </div>
  );

  const contentInner = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-role="luxury-cover-stage"
      className={`relative z-10 my-auto flex min-h-0 w-full flex-col justify-center px-5 py-3 sm:px-12 sm:py-8 max-w-5xl mx-auto ${
        isEditorial
          ? "lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-12"
          : "items-center text-center gap-2 sm:gap-5"
      }`}
    >
      {/* Double-Matted Royal Portrait Frame */}
      <div
        data-kn-role="luxury-cover-photo"
        className={`w-full flex justify-center ${isEditorial ? "mb-2 sm:mb-6 lg:mb-0" : ""}`}
      >
        <div
          data-kn-role="luxury-double-frame"
          className={`w-full ${
            isEditorial
              ? "max-w-[180px] sm:max-w-[280px] lg:max-w-[330px]"
              : "max-w-[180px] sm:max-w-[250px]"
          }`}
        >
          <div data-kn-role="luxury-double-inner" className="p-1.5">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--muted)]">
              {hasCoverImage ? (
                <Image
                  src={resolvedCover.image}
                  alt="Wedding cover"
                  fill
                  priority
                  unoptimized={shouldUseUnoptimizedImage(resolvedCover.image)}
                  style={mediaCss.imgStyle}
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 260px, 340px"
                  placeholder={blurUrl ? "blur" : "empty"}
                  blurDataURL={blurUrl}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--bg-secondary)] px-3 text-center">
                  <span className="burgundy-script text-4xl sm:text-5xl text-[var(--accent)]/85">
                    {monogram}
                  </span>
                  <span className="font-body text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                    Foto Sampul
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Royal Ceremonial Copy & Wax Seal */}
      <div
        data-kn-role="luxury-cover-copy"
        className={`min-w-0 w-full flex flex-col gap-2.5 sm:gap-3.5 ${
          isEditorial
            ? "items-center text-center lg:items-start lg:text-left"
            : "items-center text-center"
        }`}
      >
        {resolvedCover.label && (
          <p style={secondaryTextStyle} className="eyebrow">
            {resolvedCover.label}
          </p>
        )}

        <h1
          data-kn-role="luxury-cover-title"
          style={headingFontStyle}
          className="font-display text-[clamp(1.85rem,5.8vw,4.35rem)] font-medium leading-[1.12] text-[var(--text-primary)] break-words max-w-full"
        >
          <span className="inline-block max-w-full">{brideHeading}</span>
          <span className="burgundy-script mx-2 sm:mx-3 text-[1.12em] text-[var(--accent)] inline-block align-middle px-0.5">
            &amp;
          </span>
          <span className="inline-block max-w-full">{groomHeading}</span>
        </h1>

        {showFlourish && (
          <div className={isEditorial ? "lg:self-start" : "mx-auto"}>
            <BurgundyRoyalDivider />
          </div>
        )}

        {displayDate && (
          <p
            style={secondaryTextStyle}
            className="font-body text-sm sm:text-lg italic tabular-nums text-[var(--text-secondary)]"
          >
            {displayDate}
          </p>
        )}

        {showGuestName && (
          <div data-kn-role="luxury-double-frame" className="mt-0.5 sm:mt-1 max-w-full sm:max-w-sm">
            <div data-kn-role="luxury-double-inner" className="px-4 py-2 sm:px-5 sm:py-2.5 text-center">
              <p className="font-body text-[11px] sm:text-xs uppercase tracking-[0.18em] text-[var(--text-tertiary)]">
                {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
              </p>
              <p className="font-display text-lg sm:text-xl text-[var(--text-primary)] mt-0.5 break-words">
                {props.guestName}
              </p>
            </div>
          </div>
        )}

        <div data-kn-role="luxury-cover-cta" className={`mt-1.5 sm:mt-2 flex w-full max-w-full flex-col gap-2 ${isEditorial ? "items-center lg:items-start" : "items-center"}`}>
          <button
            type="button"
            onClick={handleEnter}
            aria-label="Buka undangan"
            className="btn-editorial-filled inline-flex max-w-full flex-wrap items-center justify-center gap-2 sm:gap-3 min-h-[44px] sm:min-h-[46px] !w-auto px-4 sm:px-7 py-2 sm:py-2.5 text-center"
          >
            {showMonogram && (
              <span className="font-display text-sm sm:text-base tracking-[0.14em] border-r border-current/30 pr-2 sm:pr-3">
                {monogram}
              </span>
            )}
            <span className="break-words">{resolvedCover.openHint ?? "Buka Undangan"}</span>
          </button>
        </div>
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
            Sampul · Classic Burgundy
          </span>
        </div>
        {backgroundBackdrop}
        {showCornerFrame && <BurgundyRoyalCornerFrame />}
        {contentInner}
      </div>
    );
  }

  return (
    <motion.div
      data-inv-cover=""
      data-inv-render-mode={resolvedRenderMode}
      initial={reduceMotion ? { opacity: 1 } : { opacity: 1 }}
      animate={reduceMotion ? { opacity: isEntering ? 0 : 1 } : { opacity: isEntering ? 0 : 1, scale: isEntering ? 0.98 : 1 }}
      transition={{ duration: reduceMotion ? 0.35 : 0.9, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto overflow-x-hidden bg-[var(--bg-primary)] pt-[calc(var(--kn-preview-header-h,0px)+0.75rem)] sm:pt-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      {backgroundBackdrop}
      {showCornerFrame && <BurgundyRoyalCornerFrame />}
      {contentInner}
    </motion.div>
  );
}
