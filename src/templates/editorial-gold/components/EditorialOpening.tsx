"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import {
  EditorialBotanicalDivider,
  EditorialFoilMistLayer,
  EditorialHeroCrest,
  EditorialLaurelRibbon,
  EditorialMuseumCornerHairlines,
  EditorialWaxSealBadge,
} from "./EditorialMotifs";

const EG_COVER_EASE: [number, number, number, number] = [0.19, 1, 0.22, 1];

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
  const staticCover = isEditorMode || reduceMotion;

  const backgroundBackdrop = (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {hasCoverImage ? (
        <motion.div
          initial={staticCover ? false : { scale: 1.05, opacity: 0.86 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.92, ease: EG_COVER_EASE }}
          className="absolute inset-0"
        >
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
        </motion.div>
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
      <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-primary)]/88 via-[var(--bg-primary)]/28 to-[var(--bg-primary)]/97" />
      <EditorialFoilMistLayer className="opacity-35" />
    </div>
  );

  const framingOrnaments = (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]" aria-hidden="true">
      <motion.div
        initial={staticCover ? false : { opacity: 0, x: -24, rotate: -6 }}
        animate={{ opacity: 0.42, x: 0, rotate: 0 }}
        transition={{ duration: 0.85, delay: 0.12, ease: EG_COVER_EASE }}
        className="eg-edge-orn hidden sm:block absolute top-[22%] left-2 md:left-4 opacity-40"
      >
        <EditorialLaurelRibbon className="w-28 md:w-44" />
      </motion.div>
      <motion.div
        initial={staticCover ? false : { opacity: 0, x: 24, rotate: 6 }}
        animate={{ opacity: 0.36, x: 0, rotate: 0 }}
        transition={{ duration: 0.85, delay: 0.18, ease: EG_COVER_EASE }}
        className="eg-edge-orn hidden sm:block absolute top-[18%] right-2 md:right-4"
      >
        <EditorialLaurelRibbon flip className="w-28 md:w-44" />
      </motion.div>
    </div>
  );

  const innerContent = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-role="editorial-cover-stage"
      className={`relative z-10 flex h-full min-h-[inherit] w-full flex-col justify-between px-5 pt-[calc(var(--kn-preview-header-h,0px)+1.5rem)] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:pt-[calc(var(--kn-preview-header-h,0px)+2rem)] sm:pb-10 md:px-14 max-w-6xl mx-auto ${
        isCentered ? "items-center text-center" : ""
      }`}
    >
      {/* Top Exhibition Broadsheet Header */}
      {(resolvedCover.label || (!isCentered && displayDate)) && (
        <motion.div
          initial={staticCover ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: EG_COVER_EASE }}
          className={`flex flex-wrap items-center gap-2 sm:gap-3 pt-4 sm:pt-3 px-6 sm:px-10 ${
            isCentered ? "justify-center" : "justify-between w-full border-b border-[var(--text-primary)]/15 pb-3.5 sm:pb-4"
          }`}
        >
          {resolvedCover.label ? (
            <span style={secondaryTextStyle} className="eyebrow text-[var(--text-secondary)]">
              {resolvedCover.label}
            </span>
          ) : (
            <span />
          )}
          {!isCentered && displayDate && (
            <span style={secondaryTextStyle} className="font-body text-[10px] tracking-[0.24em] sm:tracking-[0.28em] text-[var(--text-secondary)] uppercase tabular-nums">
              {displayDate}
            </span>
          )}
        </motion.div>
      )}

      {/* Signature Crest Centerpiece */}
      <motion.div
        initial={staticCover ? false : { opacity: 0, scale: 0.92, y: 10 }}
        animate={{ opacity: 0.92, scale: 1, y: 0 }}
        transition={{ duration: 0.72, delay: 0.16, ease: EG_COVER_EASE }}
        className="mt-6 sm:mt-8 mx-auto self-center"
      >
        <EditorialHeroCrest priority className="w-28 sm:w-40 md:w-48" />
      </motion.div>

      {/* Bottom Split Broadsheet Stage */}
      <div
        data-kn-role="editorial-cover-inner"
        className={`mt-auto pt-6 sm:pt-12 flex flex-col gap-6 sm:gap-8 w-full ${
          isCentered
            ? "items-center text-center"
            : isEditorialMinimal
              ? "md:flex-row md:items-end md:justify-between border-t border-[var(--text-primary)]/15 pt-6 sm:pt-9"
              : "md:grid md:grid-cols-[1.2fr_auto] md:items-end md:gap-12"
        }`}
      >
        <div
          data-kn-role="editorial-cover-copy"
          className={`min-w-0 space-y-3.5 sm:space-y-5 ${isCentered ? "text-center" : "text-left"}`}
        >
          <motion.h1
            data-kn-role="editorial-cover-title"
            style={headingFontStyle}
            initial={staticCover ? false : { opacity: 0, clipPath: "inset(0 0 100% 0)", y: 18 }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)", y: 0 }}
            transition={{ duration: 0.78, delay: 0.24, ease: EG_COVER_EASE }}
            className="font-display text-[clamp(2.25rem,8.2vw,5.75rem)] font-normal leading-[1.03] tracking-[-0.03em] text-[var(--text-primary)] break-words max-w-full"
          >
            <span className="block sm:inline">{brideHeading}</span>
            <span className="inline-block mx-2 sm:mx-3.5 italic font-normal text-[var(--accent)]">
              &amp;
            </span>
            <span className="block sm:inline">{groomHeading}</span>
          </motion.h1>

          {showFlourish && (
            <motion.div
              initial={staticCover ? false : { opacity: 0, scaleX: 0.7 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.65, delay: 0.36, ease: EG_COVER_EASE }}
              className={`flex ${isCentered ? "justify-center max-w-xs mx-auto" : "max-w-[260px]"}`}
            >
              <EditorialBotanicalDivider variant="botanical" className="w-32 sm:w-44" />
            </motion.div>
          )}

          {isCentered && displayDate && (
            <motion.p
              initial={staticCover ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.42, ease: EG_COVER_EASE }}
              style={secondaryTextStyle}
              className="eyebrow tabular-nums text-[var(--text-secondary)]"
            >
              {displayDate}
            </motion.p>
          )}

          {showGuestName && (
            <motion.div
              initial={staticCover ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.48, ease: EG_COVER_EASE }}
              className="pt-1 sm:pt-2"
            >
              <p style={secondaryTextStyle} className="font-body text-xs text-[var(--text-secondary)]">
                {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
              </p>
              <p style={secondaryTextStyle} className="font-display text-lg sm:text-xl text-[var(--text-primary)] break-words">
                {props.guestName}
              </p>
            </motion.div>
          )}
        </div>

        <motion.div
          data-kn-role="editorial-cover-cta"
          initial={staticCover ? false : { opacity: 0, scale: 0.9, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.68, delay: 0.5, ease: EG_COVER_EASE }}
          className="flex flex-col items-center md:items-end gap-2.5 shrink-0"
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
        </motion.div>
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
        {framingOrnaments}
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
      {framingOrnaments}
      {showCornerFrame && <EditorialMuseumCornerHairlines />}
      {innerContent}
    </motion.div>
  );
}
