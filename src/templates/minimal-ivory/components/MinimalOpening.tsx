"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import {
  ATELIER_EASE,
  MinimalArchitecturalGridFrame,
  MinimalCosmosStem,
  MinimalEucalyptusBranch,
  MinimalHandDrawnDivider,
  MinimalOrganicArchOutline,
  MinimalWindowLightShadow,
} from "./MinimalMotifs";

export function MinimalOpening(props: TemplateOpeningProps) {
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
  const isEditorial = layoutVariant === "editorial";
  const hasCoverImage = Boolean(resolvedCover.image?.trim());
  const blurUrl = hasCoverImage ? getBlurDataURL(resolvedCover.image) : undefined;
  const staticMode = isEditorMode || Boolean(reduceMotion);

  const backgroundBackdrop = (
    <div className="absolute inset-0 overflow-hidden bg-[#FAF8F2]" aria-hidden="true">
      {/* Layered asymmetric linen paper plane */}
      <div
        className="hidden md:block absolute top-0 right-0 w-[44%] h-full bg-[#EEE8DC]/65"
        style={{ clipPath: "polygon(12% 0, 100% 0, 100% 100%, 0% 100%)" }}
      />
      <div className="absolute inset-0 mi-paper-grain opacity-90" />
      <MinimalWindowLightShadow />

      {resolvedCover.overlayOpacity !== undefined && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: resolvedCover.overlayColor ?? "#FAF8F2",
            opacity: Math.min(0.45, resolvedCover.overlayOpacity),
          }}
        />
      )}

      {/* Watercolor botanical cosmos stems extending gracefully along cover edges */}
      <MinimalCosmosStem
        draw={!staticMode}
        delay={0.1}
        ambient
        priority
        className="hidden sm:block absolute left-1 sm:left-4 bottom-4 w-28 sm:w-36 md:w-40 h-auto opacity-85"
      />
      <MinimalCosmosStem
        flip
        draw={!staticMode}
        delay={0.28}
        ambient
        priority
        className="hidden md:block absolute right-3 lg:right-8 top-12 w-28 lg:w-36 h-auto opacity-80"
      />
      {/* Delicate mobile corner eucalyptus stem peeking softly at lower right */}
      <MinimalEucalyptusBranch
        priority
        className="sm:hidden absolute right-2 bottom-9 w-16 h-auto opacity-38 rotate-6"
      />
    </div>
  );

  const innerGrid = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      className={`relative z-20 flex h-full min-h-[inherit] flex-col justify-between px-7 pt-[calc(var(--kn-preview-header-h,0px)+1.2rem)] pb-[calc(1.75rem+env(safe-area-inset-bottom))] sm:px-11 sm:pt-[calc(var(--kn-preview-header-h,0px)+2.25rem)] sm:pb-11 max-w-6xl mx-auto ${
        isCentered ? "items-center text-center" : ""
      }`}
    >
      {/* Delicate top editorial row */}
      <motion.div
        initial={staticMode ? false : { opacity: 0, y: -6 }}
        animate={staticMode ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.72, delay: 0.05, ease: ATELIER_EASE }}
        className="w-full flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-[#8A806F]/24 pb-2 sm:pb-3.5 text-[10px] sm:text-[11px] font-body uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#8A806F]"
      >
        <span style={secondaryTextStyle}>{resolvedCover.label || "Undangan Pernikahan"}</span>
        <span style={secondaryTextStyle} className="tabular-nums">
          {displayDate || "Atelier"}
        </span>
      </motion.div>

      {/* Main Quiet Bloom Stage */}
      <div
        data-kn-role="minimal-cover-grid"
        className={`my-auto py-1.5 sm:py-8 w-full ${
          isCentered
            ? "flex flex-col items-center gap-3 sm:gap-6 max-w-lg mx-auto"
            : "grid grid-cols-1 md:grid-cols-[0.95fr_1.05fr] gap-3.5 sm:gap-8 md:gap-14 items-center"
        }`}
      >
        <div
          data-kn-role="minimal-cover-photo"
          className={`relative w-full mx-auto ${
            isCentered
              ? "max-w-[152px] min-[360px]:max-w-[190px] sm:max-w-[260px]"
              : isEditorial
                ? "max-w-[152px] min-[360px]:max-w-[190px] sm:max-w-[260px] md:max-w-[340px] md:order-2"
                : "max-w-[152px] min-[360px]:max-w-[190px] sm:max-w-[260px] md:max-w-[340px]"
          }`}
        >
          <div className="relative">
            <MinimalOrganicArchOutline draw={!staticMode} delay={0.18} />
            <motion.div
              initial={
                staticMode
                  ? false
                  : { opacity: 0.25, clipPath: "inset(14% 0% 0% 0% round 9999px 9999px 6px 6px)" }
              }
              animate={
                staticMode
                  ? undefined
                  : { opacity: 1, clipPath: "inset(0% 0% 0% 0% round 9999px 9999px 6px 6px)" }
              }
              transition={{ duration: 1.08, delay: 0.26, ease: ATELIER_EASE }}
              className="relative aspect-[3/4] w-full overflow-hidden mi-arch-mask bg-[#EEE8DC] shadow-[0_24px_48px_-28px_rgba(52,53,46,0.34)]"
            >
              {hasCoverImage ? (
                <Image
                  src={resolvedCover.image}
                  alt={`${brideHeading} & ${groomHeading}`}
                  fill
                  priority
                  unoptimized={shouldUseUnoptimizedImage(resolvedCover.image)}
                  style={mediaCss.imgStyle}
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 60vw, 42vw"
                  placeholder={blurUrl ? "blur" : "empty"}
                  blurDataURL={blurUrl}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#EEE8DC] px-3 text-center">
                  <MinimalEucalyptusBranch className="w-20 h-auto opacity-80" priority />
                  <span className="font-display text-3xl italic tracking-[0.12em] text-[#34352E]/80">
                    {monogram}
                  </span>
                  <span className="font-body text-[10px] uppercase tracking-[0.18em] text-[#8A806F]">
                    Foto Sampul
                  </span>
                </div>
              )}
            </motion.div>
          </div>
        </div>

        <div
          data-kn-role="minimal-cover-copy"
          className={`min-w-0 flex flex-col gap-3 sm:gap-5 ${
            isCentered ? "items-center text-center" : "items-start text-left"
          }`}
        >
          {showMonogram && (
            <motion.span
              initial={staticMode ? false : { opacity: 0 }}
              animate={staticMode ? undefined : { opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.14, ease: ATELIER_EASE }}
              className="inline-flex items-center px-3 py-1 border-y border-[#8A806F]/36 font-display italic text-sm tracking-[0.22em] text-[#8A806F]"
            >
              {monogram}
            </motion.span>
          )}

          <h1
            data-kn-role="minimal-cover-title"
            style={headingFontStyle}
            className="font-display text-[clamp(2.2rem,5.8vw,4.5rem)] font-normal leading-[1.06] tracking-[0.01em] text-[#34352E] break-words max-w-full"
          >
            <motion.span
              initial={staticMode ? false : { opacity: 0, y: 10 }}
              animate={staticMode ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18, ease: ATELIER_EASE }}
              className="inline sm:block"
            >
              {brideHeading}
            </motion.span>
            <motion.span
              initial={staticMode ? false : { opacity: 0, scale: 0.88 }}
              animate={staticMode ? undefined : { opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.24, ease: ATELIER_EASE }}
              className="inline sm:block italic text-[#8A806F] font-light text-[0.76em] mx-2 sm:mx-0 sm:my-0.5"
            >
              &amp;
            </motion.span>
            <motion.span
              initial={staticMode ? false : { opacity: 0, y: 10 }}
              animate={staticMode ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.28, ease: ATELIER_EASE }}
              className="inline sm:block"
            >
              {groomHeading}
            </motion.span>
          </h1>

          {showFlourish && (
            <motion.div
              initial={staticMode ? false : { opacity: 0, scaleX: 0.7 }}
              animate={staticMode ? undefined : { opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.5, delay: 0.32, ease: ATELIER_EASE }}
            >
              <MinimalHandDrawnDivider />
            </motion.div>
          )}

          {showGuestName && (
            <motion.div
              initial={staticMode ? false : { opacity: 0, y: 8 }}
              animate={staticMode ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.36, ease: ATELIER_EASE }}
              className="border-t border-[#8A806F]/28 pt-2.5 sm:pt-3.5 w-full max-w-sm"
            >
              <p
                style={secondaryTextStyle}
                className="font-body text-[11px] uppercase tracking-[0.2em] text-[#8A806F]"
              >
                {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
              </p>
              <p
                style={secondaryTextStyle}
                className="font-display text-xl sm:text-2xl text-[#34352E] mt-0.5 break-words leading-snug"
              >
                {props.guestName}
              </p>
            </motion.div>
          )}

          <motion.button
            type="button"
            onClick={handleEnter}
            aria-label="Buka undangan"
            initial={staticMode ? false : { opacity: 0, y: 8 }}
            animate={staticMode ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.52, delay: 0.42, ease: ATELIER_EASE }}
            className="btn-editorial-filled w-auto max-w-full min-h-[46px] px-8 sm:px-10 py-3 cursor-pointer"
          >
            <span>Buka Undangan</span>
          </motion.button>

          {resolvedCover.openHint?.trim() &&
            resolvedCover.openHint.trim().toLowerCase() !== "buka undangan" && (
              <p
                style={secondaryTextStyle}
                className="font-body text-[11px] italic text-[#8A806F]"
                aria-hidden="true"
              >
                {resolvedCover.openHint}
              </p>
            )}
        </div>
      </div>

      {/* Quiet bottom row */}
      <div className="w-full border-t border-[#8A806F]/22 pt-2.5 sm:pt-3 flex flex-wrap items-center justify-between gap-2 font-body text-[11px] text-[#8A806F] uppercase tracking-[0.18em]">
        <span>
          {(props.maker === undefined ? "KalaNikah" : props.maker?.name?.trim() || null)
            ? (props.maker === undefined ? "KalaNikah" : props.maker!.name!.trim())
            : monogram}
        </span>
        <span className="tabular-nums">{displayDate || "Undangan Pernikahan"}</span>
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
        className={`group relative w-full min-h-[700px] md:min-h-[780px] overflow-hidden bg-[#FAF8F2] cursor-pointer transition-shadow ${
          props.isSelectedInEditor
            ? "ring-2 ring-[#8A806F] ring-inset z-[2]"
            : "hover:ring-1 hover:ring-[#8A806F]/60 hover:ring-inset"
        }`}
      >
        <div
          data-editor-quickbar=""
          className={`absolute top-2 left-2 right-2 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none transition-opacity ${
            props.isSelectedInEditor ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 font-body text-[10px] uppercase tracking-[0.12em] pointer-events-auto shadow-xs ${
              props.isSelectedInEditor
                ? "bg-[#34352E] text-[#FAF8F2]"
                : "bg-[#FCFBF7] text-[#34352E] border border-[#8A806F]/35"
            }`}
          >
            Sampul · Minimal Ivory
          </span>
        </div>
        {backgroundBackdrop}
        {showCornerFrame && <MinimalArchitecturalGridFrame />}
        {innerGrid}
      </div>
    );
  }

  return (
    <motion.div
      data-inv-cover=""
      data-inv-render-mode={resolvedRenderMode}
      initial={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      animate={reduceMotion ? { opacity: isEntering ? 0 : 1 } : { opacity: isEntering ? 0 : 1, y: isEntering ? -24 : 0 }}
      transition={{ duration: reduceMotion ? 0.35 : 0.72, ease: ATELIER_EASE }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#FAF8F2]"
    >
      {backgroundBackdrop}
      {showCornerFrame && <MinimalArchitecturalGridFrame />}
      {innerGrid}
    </motion.div>
  );
}
