"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import { RoseDiamondFlourish, RoseFiligreeFrame } from "./RoseMotifs";

export function RoseOpening(props: TemplateOpeningProps) {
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
          className="object-cover object-center opacity-20 scale-105"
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
        <div className="absolute inset-0 bg-[var(--bg-primary)]/78" />
      )}
    </div>
  );

  const contentNode = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-role="romantic-cover-stage"
      className={`relative z-10 flex h-full min-h-[inherit] w-full flex-col justify-center px-5 pt-[calc(var(--kn-preview-header-h,0px)+0.75rem)] pb-3 sm:px-10 sm:pt-[calc(var(--kn-preview-header-h,0px)+1.75rem)] sm:pb-8 max-w-5xl mx-auto ${
        isEditorial
          ? "lg:grid lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-12"
          : "items-center text-center gap-2.5 sm:gap-6"
      }`}
    >
      {/* Warm Arch Terracotta Inset */}
      <div className={`w-full flex justify-center ${isEditorial ? "mb-2 lg:mb-0" : ""}`}>
        <div
          data-kn-role="romantic-frame"
          className={`w-full rounded-t-full rounded-b-[14px] ${
            isEditorial
              ? "max-w-[190px] sm:max-w-[270px] lg:max-w-[330px]"
              : "max-w-[190px] sm:max-w-[250px]"
          }`}
        >
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-full rounded-b-[10px] bg-[var(--muted)]">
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
                <span className="font-display text-2xl sm:text-3xl tracking-[0.08em] text-[var(--accent)]/80">
                  {monogram}
                </span>
                <span className="font-body text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                  Foto Sampul
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Romantic Copy & Monogram Seal */}
      <div
        data-kn-role="romantic-cover-copy"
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
          data-kn-role="romantic-cover-title"
          style={headingFontStyle}
          className="font-display text-[clamp(1.95rem,5.6vw,4.25rem)] font-normal leading-[1.14] tracking-[0.015em] text-[var(--text-primary)] break-words max-w-full"
        >
          <span className="inline-block max-w-full">{brideHeading}</span>
          <span
            className="mx-2 sm:mx-3 font-body italic text-[0.95em] text-[var(--accent)] font-normal"
          >
            &amp;
          </span>
          <span className="inline-block max-w-full">{groomHeading}</span>
        </h1>

        {showFlourish && (
          <div className={isEditorial ? "lg:self-start" : "mx-auto"}>
            <RoseDiamondFlourish />
          </div>
        )}

        {displayDate && (
          <p style={secondaryTextStyle} className="font-body text-xs sm:text-sm tracking-[0.14em] tabular-nums text-[var(--text-secondary)]">
            {displayDate}
          </p>
        )}

        {showGuestName && (
          <div className="mt-1 rounded-xl border border-[var(--accent)]/30 bg-[var(--bg-elevated)]/85 px-4 sm:px-5 py-2 sm:py-2.5 max-w-full sm:max-w-sm">
            <p className="font-body text-[11px] italic text-[var(--text-tertiary)]">
              {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
            </p>
            <p className="font-display text-base sm:text-lg text-[var(--text-primary)] break-words">
              {props.guestName}
            </p>
          </div>
        )}

        <div
          data-kn-role="romantic-cover-cta"
          className={`mt-2 flex w-full max-w-full flex-col items-center gap-2 ${
            isEditorial ? "lg:items-start" : ""
          }`}
        >
          <button
            type="button"
            onClick={handleEnter}
            aria-label="Buka undangan"
            className="btn-editorial-filled inline-flex max-w-full flex-wrap items-center justify-center gap-2 sm:gap-3 min-h-[46px] px-4 sm:px-7 py-2.5 shadow-sm text-center"
          >
            {showMonogram && (
              <span className="font-display text-sm italic border-r border-white/30 pr-2 sm:pr-3">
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
            Sampul · Rose Terracotta
          </span>
        </div>
        {backgroundBackdrop}
        {showCornerFrame && <RoseFiligreeFrame />}
        {contentNode}
      </div>
    );
  }

  return (
    <motion.div
      data-inv-cover=""
      data-inv-render-mode={resolvedRenderMode}
      initial={reduceMotion ? { opacity: 1 } : { opacity: 1 }}
      animate={reduceMotion ? { opacity: isEntering ? 0 : 1 } : { opacity: isEntering ? 0 : 1, scale: isEntering ? 1.03 : 1 }}
      transition={{ duration: reduceMotion ? 0.35 : 0.85, ease: [0.24, 0.88, 0.32, 1] }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[var(--bg-primary)]"
    >
      {backgroundBackdrop}
      {showCornerFrame && <RoseFiligreeFrame />}
      {contentNode}
    </motion.div>
  );
}
