"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { useResolvedOpening } from "@/src/templates/shared/hooks";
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

  const backgroundBackdrop = (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <Image
        src={resolvedCover.image}
        alt=""
        fill
        priority
        style={mediaCss.imgStyle}
        className="object-cover object-center opacity-18"
        sizes="100vw"
        placeholder={getBlurDataURL(resolvedCover.image) ? "blur" : "empty"}
        blurDataURL={getBlurDataURL(resolvedCover.image)}
      />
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
      className={`relative z-10 flex h-full min-h-[inherit] w-full flex-col justify-center px-4 py-8 sm:px-12 max-w-5xl mx-auto ${
        isEditorial
          ? "lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-12"
          : "items-center text-center gap-5"
      }`}
    >
      {/* Double-Matted Royal Portrait Frame */}
      <div
        data-kn-role="luxury-cover-photo"
        className={`w-full flex justify-center ${isEditorial ? "mb-6 lg:mb-0" : ""}`}
      >
        <div
          data-kn-role="luxury-double-frame"
          className={`w-full ${
            isEditorial ? "max-w-[270px] sm:max-w-[320px]" : "max-w-[215px] sm:max-w-[250px]"
          }`}
        >
          <div data-kn-role="luxury-double-inner" className="p-1.5">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--muted)]">
              <Image
                src={resolvedCover.image}
                alt="Wedding cover"
                fill
                priority
                style={mediaCss.imgStyle}
                className="object-cover object-center"
                sizes="(max-width: 768px) 260px, 340px"
                placeholder={getBlurDataURL(resolvedCover.image) ? "blur" : "empty"}
                blurDataURL={getBlurDataURL(resolvedCover.image)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Royal Ceremonial Copy & Wax Seal */}
      <div
        data-kn-role="luxury-cover-copy"
        className={`min-w-0 w-full flex flex-col gap-3.5 ${
          isEditorial
            ? "items-center text-center lg:items-start lg:text-left"
            : "items-center text-center"
        }`}
      >
        <p style={secondaryTextStyle} className="eyebrow">
          {resolvedCover.label}
        </p>

        <h1
          data-kn-role="luxury-cover-title"
          style={headingFontStyle}
          className="font-display text-[clamp(1.7rem,5.5vw,4.15rem)] font-medium leading-[1.1] text-[var(--text-primary)] break-words max-w-full"
        >
          <span className="inline-block max-w-full">{brideHeading}</span>
          <span className="mx-2 text-[var(--accent)] italic font-normal">&amp;</span>
          <span className="inline-block max-w-full">{groomHeading}</span>
        </h1>

        {showFlourish && (
          <div className={isEditorial ? "lg:self-start" : "mx-auto"}>
            <BurgundyRoyalDivider />
          </div>
        )}

        <p
          style={secondaryTextStyle}
          className="font-body text-base sm:text-lg italic text-[var(--text-secondary)]"
        >
          {displayDate}
        </p>

        {showGuestName && (
          <div data-kn-role="luxury-double-frame" className="mt-1 max-w-sm">
            <div data-kn-role="luxury-double-inner" className="px-5 py-2.5 text-center">
              <p className="font-body text-xs uppercase tracking-[0.18em] text-[var(--text-tertiary)]">
                {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
              </p>
              <p className="font-display text-xl text-[var(--text-primary)] mt-0.5 break-words">
                {props.guestName}
              </p>
            </div>
          </div>
        )}

        <div className="mt-2 flex w-full max-w-full flex-col items-center lg:items-start gap-2">
          <button
            type="button"
            onClick={handleEnter}
            aria-label="Buka undangan"
            className="btn-editorial-filled inline-flex max-w-full flex-wrap items-center justify-center gap-2 sm:gap-3 min-h-[46px] px-4 sm:px-7 py-2.5 text-center"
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
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[var(--bg-primary)]"
    >
      {backgroundBackdrop}
      {showCornerFrame && <BurgundyRoyalCornerFrame />}
      {contentInner}
    </motion.div>
  );
}
