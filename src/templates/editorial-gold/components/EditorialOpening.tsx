"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import { EditorialMuseumCornerHairlines, EditorialWaxSealBadge } from "./EditorialMotifs";

export function EditorialOpening(props: TemplateOpeningProps) {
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

  const isCentered = layoutVariant === "centered";
  const isEditorialMinimal = layoutVariant === "editorial";
  const hasCoverImage = Boolean(resolvedCover.image?.trim());
  const blurUrl = hasCoverImage ? getBlurDataURL(resolvedCover.image) : undefined;

  const backgroundBackdrop = (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {hasCoverImage ? (
        <Image
          src={resolvedCover.image}
          alt="Wedding cover"
          fill
          priority
          unoptimized={shouldUseUnoptimizedImage(resolvedCover.image)}
          style={mediaCss.imgStyle}
          className="object-cover object-center"
          sizes="100vw"
          placeholder={blurUrl ? "blur" : "empty"}
          blurDataURL={blurUrl}
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--bg-secondary),var(--bg-primary))]" />
      )}
      <div
        className="absolute inset-0"
        style={
          resolvedCover.overlayOpacity !== undefined
            ? {
                backgroundColor: resolvedCover.overlayColor ?? "var(--bg-primary)",
                opacity: resolvedCover.overlayOpacity,
              }
            : undefined
        }
      />
      {resolvedCover.overlayOpacity === undefined && (
        <div className="absolute inset-0 bg-[var(--bg-primary)]/40" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-primary)]/80 via-[var(--bg-primary)]/18 to-[var(--bg-primary)]/96" />
    </div>
  );

  const innerContent = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-role="editorial-cover-stage"
      className={`relative z-10 flex h-full min-h-[inherit] w-full flex-col justify-between px-5 pt-[calc(var(--kn-preview-header-h,0px)+1.25rem)] pb-6 sm:px-10 sm:py-8 md:px-14 max-w-6xl mx-auto ${
        isCentered ? "items-center text-center" : ""
      }`}
    >
      {/* Top Exhibition Broadsheet Header */}
      {(resolvedCover.label || (!isCentered && displayDate)) && (
        <div
          className={`flex flex-wrap items-center gap-2 sm:gap-3 pt-1 sm:pt-2 ${
            isCentered ? "justify-center" : "justify-between w-full border-b border-[var(--border)]/60 pb-3 sm:pb-4"
          }`}
        >
          {resolvedCover.label ? (
            <span style={secondaryTextStyle} className="eyebrow">
              {resolvedCover.label}
            </span>
          ) : (
            <span />
          )}
          {!isCentered && displayDate && (
            <span style={secondaryTextStyle} className="font-mono text-[10px] tracking-[0.2em] sm:tracking-[0.24em] text-[var(--text-tertiary)] uppercase">
              {displayDate}
            </span>
          )}
        </div>
      )}

      {/* Bottom Split Broadsheet Stage */}
      <div
        data-kn-role="editorial-cover-inner"
        className={`mt-auto pt-6 sm:pt-12 flex flex-col gap-5 sm:gap-7 w-full ${
          isCentered
            ? "items-center text-center"
            : isEditorialMinimal
              ? "md:flex-row md:items-end md:justify-between border-t border-[var(--border)]/60 pt-5 sm:pt-8"
              : "md:grid md:grid-cols-[1.2fr_auto] md:items-end md:gap-12"
        }`}
      >
        <div
          data-kn-role="editorial-cover-copy"
          className={`min-w-0 space-y-3 sm:space-y-4 ${isCentered ? "text-center" : "text-left"}`}
        >
          <h1
            data-kn-role="editorial-cover-title"
            style={headingFontStyle}
            className="font-display text-[clamp(2rem,7vw,5rem)] font-medium leading-[1.02] tracking-[-0.025em] text-[var(--text-primary)] break-words max-w-full"
          >
            <span className="block sm:inline">{brideHeading}</span>
            <span
              className="inline-block mx-2 sm:mx-3 font-normal text-[var(--accent)]"
              style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
            >
              &amp;
            </span>
            <span className="block sm:inline">{groomHeading}</span>
          </h1>

          {showFlourish && (
            <div className={`flex items-center gap-3 ${isCentered ? "justify-center" : ""}`} aria-hidden="true">
              <span className="w-10 sm:w-14 h-px bg-[var(--accent)]" />
              <span className="h-1.5 w-1.5 rotate-45 bg-[var(--accent)]" />
              <span className="w-10 sm:w-14 h-px bg-[var(--accent)]" />
            </div>
          )}

          {isCentered && displayDate && (
            <p style={secondaryTextStyle} className="eyebrow">
              {displayDate}
            </p>
          )}

          {showGuestName && (
            <div className="pt-1 sm:pt-2">
              <p style={secondaryTextStyle} className="font-body text-xs text-[var(--text-tertiary)]">
                {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
              </p>
              <p style={secondaryTextStyle} className="font-display text-lg sm:text-xl text-[var(--text-primary)] break-words">
                {props.guestName}
              </p>
            </div>
          )}
        </div>

        <div
          data-kn-role="editorial-cover-cta"
          className="flex flex-col items-center md:items-end gap-2 shrink-0"
        >
          {showMonogram ? (
            <button
              type="button"
              onClick={handleEnter}
              aria-label="Buka undangan"
              className="h-[4.5rem] w-[4.5rem] sm:h-[5.5rem] sm:w-[5.5rem] rounded-full cursor-pointer transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
            >
              <EditorialWaxSealBadge monogram={monogram} split={isEntering && !isEditorMode} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEnter}
              aria-label="Buka undangan"
              className="btn-editorial min-h-[44px] px-4 py-2"
            >
              {resolvedCover.openHint ?? "Buka Undangan"}
            </button>
          )}
          <span
            style={secondaryTextStyle}
            className="font-display text-xs italic text-[var(--text-tertiary)] text-center md:text-right"
            aria-hidden="true"
          >
            {resolvedCover.openHint ?? "Ketuk segel untuk membuka"}
          </span>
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
            Sampul · Editorial Gold
          </span>
        </div>
        {backgroundBackdrop}
        {showCornerFrame && <EditorialMuseumCornerHairlines />}
        {innerContent}
      </div>
    );
  }

  return (
    <motion.div
      data-inv-cover=""
      data-inv-render-mode={resolvedRenderMode}
      initial={reduceMotion ? { opacity: 1 } : { clipPath: "circle(150% at 50% 90%)" }}
      animate={
        reduceMotion
          ? { opacity: isEntering ? 0 : 1 }
          : { clipPath: isEntering ? "circle(0% at 50% 90%)" : "circle(150% at 50% 90%)" }
      }
      transition={{ duration: reduceMotion ? 0.4 : 0.95, ease: [0.76, 0, 0.24, 1] }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[var(--bg-primary)]"
    >
      {backgroundBackdrop}
      {showCornerFrame && <EditorialMuseumCornerHairlines />}
      {innerContent}
    </motion.div>
  );
}
