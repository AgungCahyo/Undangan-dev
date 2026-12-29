"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  MagazineBookmarkRibbon,
  MagazineCompassDivider,
  MagazineLinenLayer,
} from "./MagazineMotifs";

function extractYearLabel(displayDate: string): string {
  const match = displayDate.match(/\b(19|20)\d{2}\b/);
  return match ? match[0] : "EDITION";
}

export function MagazineOpening(props: TemplateOpeningProps) {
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

  const coverImage = resolvedCover.image?.trim() || "";
  const disableAnim = isEditorMode || Boolean(reduceMotion);
  const yearLabel = extractYearLabel(displayDate || "");
  const issueLabel = resolvedCover.label?.trim() || "Wedding Issue";
  const motionTransition = disableAnim
    ? { duration: 0 }
    : { duration: 0.62, ease: [0.16, 1, 0.24, 1] as [number, number, number, number] };

  if (layoutVariant === "centered") {
    return (
      <div
        data-inv-cover=""
        data-inv-cover-layout={layoutVariant}
        data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
        data-kn-template-component="magazine-opening"
        data-kn-role="magazine-opening-cover"
        data-inv-render-mode={resolvedRenderMode}
        data-inv-cover-editor={isEditorMode ? "true" : undefined}
        onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
        className={
          isEditorMode
            ? "relative w-full min-h-[700px] md:min-h-[780px] bg-[#111110] text-[#FCFCFA] flex flex-col justify-between overflow-x-clip cursor-pointer"
            : "fixed inset-0 z-50 overflow-y-auto overflow-x-hidden w-full min-h-[100svh] bg-[#111110] text-[#FCFCFA] flex flex-col justify-between"
        }
      >
        {coverImage && (
          <Image
            src={coverImage}
            alt={`${brideHeading} & ${groomHeading}`}
            fill
            unoptimized={shouldUseUnoptimizedImage(coverImage)}
            className="object-cover object-top mg-photo-editorial opacity-85"
            style={mediaCss.imgStyle}
            sizes="100vw"
            priority
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0E0E0D]/75 via-[#0E0E0D]/25 to-[#0E0E0D]/88"
        />
        <MagazineLinenLayer className="opacity-[0.04] invert" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-4 sm:right-10 z-20"
        >
          <MagazineBookmarkRibbon inverted className="w-8 sm:w-12" />
        </div>

        <motion.div
          initial={disableAnim ? false : { opacity: 0, y: 10 }}
          animate={
            isEntering && !disableAnim
              ? { opacity: 0, y: -18 }
              : { opacity: 1, y: 0 }
          }
          transition={motionTransition}
          className="relative z-10 flex-1 flex flex-col justify-between mg-container py-6 sm:py-8"
        >
          <header className="border-b border-white/35 pb-4 text-center space-y-2">
            <div className="flex items-center justify-between gap-2 mg-meta text-[10px] text-white/85">
              <span>{issueLabel}</span>
              {showMonogram && <span className="text-white">{monogram}</span>}
              <span>{yearLabel}</span>
            </div>
            <p className="mg-display text-[clamp(2.2rem,8vw,5.5rem)] leading-[0.88] uppercase tracking-[-0.02em] text-white">
              The Wedding
            </p>
          </header>

          <div className="py-10 text-center space-y-5 mt-auto">
            <h1
              className="mg-display text-[clamp(2.6rem,7.2vw,5.6rem)] leading-[0.95] text-white text-balance"
              style={headingFontStyle}
            >
              {brideHeading}{" "}
              <span className="mg-italic text-[#E4B8A8] font-normal">&amp;</span>{" "}
              {groomHeading}
            </h1>
            {displayDate?.trim() && (
              <p className="mg-meta text-xs text-white/85">{displayDate}</p>
            )}
            <div className="pt-2 flex flex-col items-center gap-3">
              {showGuestName && (
                <p className="text-xs text-white/85">
                  <span className="mg-meta text-[10px] text-white/65 mr-2">
                    {resolvedCover.guestGreetingLabel || "Untuk"}
                  </span>
                  {props.guestName}
                </p>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEnter();
                }}
                className="mg-btn-ink !bg-[#FCFCFA] !text-[#111110] !border-[#FCFCFA] hover:!bg-[#8F241E] hover:!text-white hover:!border-[#8F241E]"
              >
                <span>Buka Undangan</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      data-inv-cover=""
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-template-component="magazine-opening"
      data-kn-role="magazine-opening-cover"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
      className={
        isEditorMode
          ? "relative w-full min-h-[700px] md:min-h-[780px] bg-[#FCFCFA] text-[#111110] flex flex-col overflow-x-clip cursor-pointer"
          : "fixed inset-0 z-50 overflow-y-auto overflow-x-hidden w-full min-h-[100svh] bg-[#FCFCFA] text-[#111110] flex flex-col"
      }
    >
      <MagazineLinenLayer className="opacity-[0.055]" />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute top-0 right-3 sm:right-8 z-20"
      >
        <MagazineBookmarkRibbon className="w-7 sm:w-11" />
      </div>
      <motion.div
        initial={disableAnim ? false : { opacity: 0, y: 10 }}
        animate={
          isEntering && !disableAnim
            ? { opacity: 0, y: -16 }
            : { opacity: 1, y: 0 }
        }
        transition={motionTransition}
        className="relative z-10 flex-1 flex flex-col mg-container py-5 sm:py-7 justify-between"
      >
        {/* Top Masthead Band */}
        <header
          className={`space-y-3 pb-4 ${
            showCornerFrame ? "border-b-2 border-[#111110]" : "border-b border-[#D6D2C9]"
          }`}
        >
          <div className="flex items-center justify-between gap-3 mg-meta text-[10px] sm:text-[11px] text-[#3E3C37]">
            <span className="truncate">{issueLabel}</span>
            {showMonogram && (
              <span className="text-[#8F241E] font-semibold tracking-[0.26em] shrink-0">
                {monogram}
              </span>
            )}
            <span className="shrink-0">{displayDate || yearLabel}</span>
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-[#D6D2C9] pt-2.5">
            <p className="mg-display text-[clamp(2rem,7.2vw,5.4rem)] leading-[0.86] uppercase tracking-[-0.03em] text-[#111110] truncate">
              The Wedding
            </p>
            {showFlourish && (
              <span className="hidden md:inline-block mg-meta text-[10px] text-[#8F241E] shrink-0">
                No. 01 &mdash; {yearLabel}
              </span>
            )}
          </div>
        </header>

        {/* Main Asymmetric Magazine Cover Spread */}
        {layoutVariant === "editorial" ? (
          <div className="flex-1 py-6 sm:py-8 flex flex-col justify-between gap-6">
            <h1
              className="mg-display text-[clamp(2.8rem,8.5vw,6.8rem)] leading-[0.92] text-[#111110] text-balance"
              style={headingFontStyle}
            >
              {brideHeading}{" "}
              <span className="mg-italic font-normal text-[#8F241E]">&amp;</span>{" "}
              {groomHeading}
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_260px] gap-6 items-end">
              <div className="relative w-full aspect-[16/10] bg-[#EAE7E0] overflow-hidden border border-[#1A1918]">
                {coverImage ? (
                  <Image
                    src={coverImage}
                    alt={`${brideHeading} & ${groomHeading}`}
                    fill
                    unoptimized={shouldUseUnoptimizedImage(coverImage)}
                    className="object-cover object-top mg-photo-editorial"
                    style={mediaCss.imgStyle}
                    sizes="(max-width: 768px) 100vw, 72vw"
                    priority
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center mg-display text-6xl text-[#8F241E]/30">
                    {monogram}
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between gap-5 border-t md:border-t-0 md:border-l border-[#1A1918] pt-4 md:pt-0 md:pl-6">
                <div className="space-y-1.5">
                  <p className="mg-meta text-[10px] text-[#66625B]" style={secondaryTextStyle}>
                    {resolvedCover.guestGreetingLabel || "Kepada Yth."}
                  </p>
                  <p className="mg-display text-xl sm:text-2xl leading-tight text-[#111110] break-words">
                    {showGuestName ? props.guestName : "Tamu Undangan"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEnter();
                  }}
                  className="mg-btn-ink w-full"
                >
                  <span>Buka Edisi</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 py-6 sm:py-9 mg-cover-grid items-center">
            {/* Left Editorial Headline Column */}
            <div className="flex flex-col justify-between gap-7 sm:gap-10 h-full">
              <div className="space-y-3 sm:space-y-4">
                {showFlourish && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="h-[2px] w-8 bg-[#8F241E]" aria-hidden="true" />
                      <span className="mg-meta text-[10px] text-[#8F241E]">
                        Cover Story &mdash; {yearLabel}
                      </span>
                    </div>
                    <div className="max-w-[210px]">
                      <MagazineCompassDivider className="w-44 sm:w-52" />
                    </div>
                  </div>
                )}
                <motion.h1
                  initial={disableAnim ? false : { opacity: 0, clipPath: "inset(0 0 100% 0)", y: 12 }}
                  animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)", y: 0 }}
                  transition={{ ...motionTransition, delay: disableAnim ? 0 : 0.14 }}
                  className="mg-display text-[clamp(3rem,7.8vw,6.4rem)] leading-[0.93] tracking-[-0.035em] text-[#111110] break-words"
                  style={headingFontStyle}
                >
                  <span className="block">{brideHeading}</span>
                  <span className="mg-italic font-normal text-[#8F241E] text-[0.72em] block my-1">
                    &amp;
                  </span>
                  <span className="block">{groomHeading}</span>
                </motion.h1>
              </div>

              <div className="space-y-5 max-w-md border-t border-[#1A1918] pt-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p
                      className="mg-meta text-[10px] text-[#66625B]"
                      style={secondaryTextStyle}
                    >
                      {resolvedCover.guestGreetingLabel || "Prepared For"}
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-[#111110] break-words">
                      {showGuestName ? props.guestName : "Tamu Undangan"}
                    </p>
                  </div>
                  {displayDate?.trim() && (
                    <span className="mg-meta text-[10px] text-[#3E3C37] text-right shrink-0">
                      {displayDate}
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEnter();
                    }}
                    aria-label="Buka undangan"
                    className="mg-btn-ink"
                  >
                    <span>Buka Undangan</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                  {resolvedCover.openHint?.trim() && (
                    <p
                      className="text-[11px] text-[#66625B] leading-snug"
                      style={secondaryTextStyle}
                    >
                      {resolvedCover.openHint}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sharp-Edged Editorial Portrait Block */}
            <figure className="flex flex-col justify-center">
              <div className="relative w-full aspect-[4/5] max-h-[68vh] bg-[#EAE7E0] overflow-hidden border border-[#1A1918]">
                {coverImage ? (
                  <Image
                    src={coverImage}
                    alt={`${brideHeading} & ${groomHeading}`}
                    fill
                    unoptimized={shouldUseUnoptimizedImage(coverImage)}
                    className="object-cover object-top mg-photo-editorial"
                    style={mediaCss.imgStyle}
                    sizes="(max-width: 640px) 100vw, 45vw"
                    priority
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F3F1EC] text-[#111110] p-6 text-center">
                    <span className="mg-display text-7xl sm:text-8xl tracking-[-0.04em] text-[#8F241E]">
                      {monogram}
                    </span>
                    <span className="mg-meta text-[10px] text-[#66625B] mt-3">
                      {displayDate || "Cover Edition"}
                    </span>
                  </div>
                )}
              </div>
              <figcaption className="flex items-center justify-between gap-2 pt-2.5 border-b border-[#D6D2C9] pb-2 mg-meta text-[9px] text-[#66625B]">
                <span>Fig. 00 &mdash; Cover Portrait</span>
                <span>{showMonogram ? monogram : yearLabel}</span>
              </figcaption>
            </figure>
          </div>
        )}

        {/* Bottom Publication Folio Footer */}
        <footer className="flex items-center justify-between gap-3 pt-3 border-t border-[#D6D2C9] mg-meta text-[9px] sm:text-[10px] text-[#66625B]">
          <span>Special Wedding Edition</span>
          <span>{showMonogram ? `Monogram ${monogram}` : "Index 01 — 08"}</span>
        </footer>
      </motion.div>
    </div>
  );
}
