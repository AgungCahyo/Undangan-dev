"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  BalaiCornerLattice,
  BalaiGununganCrest,
  BalaiKawungRule,
  BalaiMelatiSpray,
} from "./BalaiMotifs";
import {
  BALAI_EASE,
  BalaiArchFrame,
  BalaiCrestSettle,
  BalaiPendopoReveal,
} from "./BalaiMotion";

const PENDOPO_DEFAULT_IMAGE = "/images/templates/balai-keraton/pendopo-arch.jpg";

export function BalaiOpening(props: TemplateOpeningProps) {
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

  const disableMotion = isEditorMode || Boolean(reduceMotion);
  const coverImage = resolvedCover.image?.trim() || PENDOPO_DEFAULT_IMAGE;
  const blurUrl = getBlurDataURL(coverImage);
  const isCustomPhoto = Boolean(resolvedCover.image?.trim());
  const kickerText = resolvedCover.label?.trim() || "Dengan Memohon Rahmat";
  const ctaText =
    resolvedCover.openHint?.trim() &&
    !resolvedCover.openHint.toLowerCase().includes("segel")
      ? resolvedCover.openHint.trim()
      : "Buka Undangan";

  const archImageBlock = (
    <BalaiArchFrame
      disabled={disableMotion}
      immediate
      delay={0.12}
      duration={0.86}
      className={`bk-arch-door bk-cover-arch relative bg-[#1a080b] shrink-0 mx-auto ${
        layoutVariant === "asymmetric"
          ? "w-[132px] sm:w-[190px] lg:w-[295px] aspect-[3/4]"
          : "w-[132px] sm:w-[180px] lg:w-[230px] aspect-[3/4]"
      }`}
    >
      <div className="relative w-full h-full">
      <Image
        src={coverImage}
        alt={
          isCustomPhoto
            ? `Potret ${brideHeading} dan ${groomHeading}`
            : "Gerbang pendopo keraton"
        }
        fill
        priority
        unoptimized={shouldUseUnoptimizedImage(coverImage)}
        style={isCustomPhoto ? mediaCss.imgStyle : undefined}
        className="object-cover object-center bk-image-filter"
        sizes="(max-width: 640px) 220px, 320px"
        placeholder={blurUrl ? "blur" : "empty"}
        blurDataURL={blurUrl}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#260c11]/75 via-[#260c11]/12 to-transparent"
      />
      {showMonogram && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-4 flex justify-center"
        >
          <span className="bk-font-accent text-xs tracking-[0.26em] text-[#f5ecdf]/90 border-t border-b border-[#c8a25a]/60 px-3 py-1 bg-[#260c11]/70">
            {monogram}
          </span>
        </div>
      )}
      </div>
    </BalaiArchFrame>
  );

  const ceremonialCopy = (
    <div
      className={`flex flex-col gap-2.5 sm:gap-3.5 min-w-0 ${
        layoutVariant === "asymmetric"
          ? "bk-cover-copy items-center text-center lg:items-start lg:text-left"
          : "bk-cover-copy items-center text-center"
      }`}
    >
      {showFlourish && (
        <BalaiCrestSettle
          disabled={disableMotion}
          immediate
          delay={0.08}
          className={layoutVariant === "asymmetric" ? "bk-cover-crest lg:self-start" : "bk-cover-crest"}
        >
          <BalaiGununganCrest
            tone="gold"
            className="w-11 sm:w-14 h-auto shrink-0 bk-crest-gleam"
          />
        </BalaiCrestSettle>
      )}

      <p
        className="bk-eyebrow-dark max-w-md break-words"
        style={secondaryTextStyle}
      >
        {kickerText}
      </p>

      <BalaiPendopoReveal disabled={disableMotion} immediate delay={0.22}>
        <h1
          className="bk-cover-title font-display bk-heading-balance text-[1.8rem] sm:text-[2.65rem] lg:text-[3.35rem] leading-[1.08] font-medium text-[#f5ecdf] tracking-[0.01em] break-words max-w-xl"
          style={headingFontStyle}
        >
          <span className="block">{brideHeading}</span>
          <span
            aria-hidden="true"
            className="block my-0.5 text-[0.78em] font-normal italic text-[#c8a25a]"
          >
            &amp;
          </span>
          <span className="block">{groomHeading}</span>
        </h1>
      </BalaiPendopoReveal>

      {showFlourish && (
        <BalaiKawungRule
          tone="gold"
          className={`bk-cover-rule w-full max-w-[240px] ${
            layoutVariant === "asymmetric" ? "lg:justify-start" : ""
          }`}
        />
      )}

      <p
        className="bk-font-accent text-xs sm:text-sm tracking-[0.2em] text-[#dfd0ad] bk-tabular"
        style={secondaryTextStyle}
      >
        {displayDate}
      </p>

      {showGuestName && (
        <div
          className={`bk-cover-guest mt-1 px-5 py-2.5 border-t border-b border-[#c8a25a]/38 max-w-sm w-full ${
            layoutVariant === "asymmetric" ? "lg:text-left" : "text-center"
          }`}
        >
          <p className="bk-font-accent text-[11px] tracking-[0.18em] text-[#d7c5af]">
            {resolvedCover.guestGreetingLabel || "Kepada Yth."}
          </p>
          <p className="font-display text-lg sm:text-xl text-[#f5ecdf] mt-0.5 break-words">
            {props.guestName}
          </p>
        </div>
      )}

      <div className="pt-2">
        <button
          type="button"
          data-kn-role="balai-open-cta"
          onClick={handleEnter}
          className="bk-btn-silk whitespace-nowrap shrink-0"
        >
          <span>{ctaText}</span>
        </button>
      </div>
    </div>
  );

  const stageClass =
    layoutVariant === "asymmetric"
      ? "bk-cover-grid grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] items-center gap-4 sm:gap-9 lg:gap-14"
      : "flex flex-col items-center justify-center gap-4 sm:gap-6";

  const stageContent = (
    <div
      data-kn-role="balai-cover-stage"
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      className={`relative z-10 my-auto shrink-0 w-full max-w-5xl mx-auto bk-cover-frame px-4 py-5 sm:px-9 sm:py-8 lg:px-10 lg:py-10 bg-[#260c11]/62 overflow-hidden ${
        isEntering && !disableMotion ? "bk-entering-left" : ""
      }`}
    >
      {showFlourish && (
        <motion.div
          aria-hidden="true"
          initial={disableMotion ? false : { opacity: 0, x: 16, rotate: 5 }}
          animate={{ opacity: 0.72, x: 0, rotate: 0 }}
          transition={{ duration: 0.85, delay: 0.24, ease: BALAI_EASE }}
          className="bk-edge-orn pointer-events-none hidden sm:block absolute right-2 top-2 lg:right-3 lg:top-3 z-0"
        >
          <BalaiMelatiSpray tone="gold" className="w-20 lg:w-28 h-auto bk-melati-sway" />
        </motion.div>
      )}
      <div className={`relative z-[1] ${stageClass}`}>
        {archImageBlock}
        {ceremonialCopy}
      </div>
    </div>
  );

  if (isEditorMode) {
    return (
      <section
        id="cover"
        data-inv-cover=""
        data-inv-cover-editor="true"
        data-kn-template-component="balai-opening"
        data-inv-render-mode="editor"
        data-inv-cover-layout={layoutVariant}
        data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
        aria-label="Sampul undangan pernikahan"
        onClick={() => props.onSelectInEditor?.()}
        className={`bk-surface-silk group relative w-full min-h-[700px] md:min-h-[780px] flex items-center justify-center overflow-hidden px-4 sm:px-8 py-8 sm:py-12 cursor-pointer transition-shadow ${
          props.isSelectedInEditor
            ? "ring-2 ring-[#c8a25a] ring-inset z-[2]"
            : "hover:ring-1 hover:ring-[#c8a25a]/60 hover:ring-inset"
        }`}
      >
        <div
          data-editor-quickbar=""
          className={`absolute top-2 left-2 right-2 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none transition-opacity ${
            props.isSelectedInEditor
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 bk-font-accent text-[10px] tracking-[0.14em] pointer-events-auto shadow-xs ${
              props.isSelectedInEditor
                ? "bg-[#c8a25a] text-[#260c11]"
                : "bg-[#260c11]/90 text-[#f5ecdf] border border-[#c8a25a]/50"
            }`}
          >
            Sampul · Balai Keraton
          </span>
        </div>
        {showCornerFrame && <BalaiCornerLattice tone="gold" />}
        {stageContent}
      </section>
    );
  }

  return (
    <motion.div
      id="cover"
      data-inv-cover=""
      data-kn-template-component="balai-opening"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      aria-label="Sampul undangan pernikahan"
      initial={false}
      animate={
        isEntering && !disableMotion
          ? { opacity: 0, scale: 0.99 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: reduceMotion ? 0.35 : 0.72, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 bk-surface-silk overflow-y-auto overflow-x-clip"
      style={{
        paddingTop: "calc(var(--kn-preview-header-h, 0px))",
      }}
    >
      <div
        className="relative min-h-full w-full flex flex-col justify-center px-3.5 sm:px-8 py-5 sm:py-8 lg:py-10"
        style={{
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
        }}
      >
        {showCornerFrame && <BalaiCornerLattice tone="gold" />}
        {stageContent}
      </div>
    </motion.div>
  );
}
