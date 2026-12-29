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
  BotanicalV2CornerMullion,
  BotanicalV2Crest,
  BotanicalV2EucalyptusLeft,
  BotanicalV2HeroCrown,
  BotanicalV2Rule,
  BotanicalV2SageRight,
} from "./BotanicalV2Motifs";
import {
  BOTANICAL_EASE,
  BotanicalV2ApertureFrame,
  BotanicalV2CanopyReveal,
  BotanicalV2SpecimenSettle,
} from "./BotanicalV2Motion";

const CONSERVATORY_HERO_IMAGE =
  "/images/templates/botanical-sage-v2/conservatory-hero.jpg";

export function BotanicalV2Opening(props: TemplateOpeningProps) {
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
  const coverImage = resolvedCover.image?.trim() || CONSERVATORY_HERO_IMAGE;
  const blurUrl = getBlurDataURL(coverImage);
  const isCustomPhoto = Boolean(resolvedCover.image?.trim());
  const kickerText = resolvedCover.label?.trim() || "Undangan Pernikahan";
  const ctaText =
    resolvedCover.openHint?.trim() &&
    !resolvedCover.openHint.toLowerCase().includes("segel")
      ? resolvedCover.openHint.trim()
      : "Ketuk untuk membuka undangan";

  const isAsymmetric = layoutVariant === "asymmetric";
  const isEditorial = layoutVariant === "editorial";

  const conservatoryPhotoFrame = (
    <BotanicalV2ApertureFrame
      disabled={disableMotion}
      immediate
      delay={0.14}
      duration={0.82}
      className={`bs2-glasshouse-pane relative bg-[#101e15] shrink-0 mx-auto ${
        isEditorial
          ? "w-full max-w-2xl aspect-[16/9] max-h-[160px] sm:max-h-[290px]"
          : isAsymmetric
            ? "w-[132px] sm:w-[235px] lg:w-[300px] aspect-[3/4]"
            : "w-[146px] sm:w-[240px] aspect-[4/3]"
      }`}
    >
      <div data-kn-role="botanical-cover-photo" className="relative h-full w-full">
      <Image
        src={coverImage}
        alt={
          isCustomPhoto
            ? `Potret ${brideHeading} dan ${groomHeading}`
            : "Pavilion kaca botani pernikahan"
        }
        fill
        priority
        unoptimized={shouldUseUnoptimizedImage(coverImage)}
        style={isCustomPhoto ? mediaCss.imgStyle : undefined}
        className="object-cover object-center bs2-image-filter"
        sizes="(max-width: 640px) 260px, 480px"
        placeholder={blurUrl ? "blur" : "empty"}
        blurDataURL={blurUrl}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#16291e]/72 via-[#16291e]/10 to-transparent"
      />
      {showMonogram && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-2 sm:bottom-3 flex justify-center"
        >
          <span className="bs2-font-accent text-[10px] sm:text-[11px] font-medium tracking-[0.24em] text-[#f1f5ef] border border-[#e2d2ae]/55 px-2.5 sm:px-3 py-0.5 bg-[#16291e]/78">
            {monogram}
          </span>
        </div>
      )}
      </div>
    </BotanicalV2ApertureFrame>
  );

  const invitationCopy = (
    <div
      data-kn-role="botanical-cover-copy"
      className={`flex flex-col gap-1.5 sm:gap-4 min-w-0 ${
        isAsymmetric
          ? "items-center text-center lg:items-start lg:text-left"
          : "items-center text-center"
      }`}
    >
      {showFlourish && (
        <BotanicalV2SpecimenSettle
          disabled={disableMotion}
          immediate
          fromRotate={-5}
          delay={0.22}
          duration={0.7}
          className={isAsymmetric ? "lg:self-start" : ""}
        >
          <BotanicalV2Crest
            tone="brass"
            className="w-8 sm:w-11 h-auto shrink-0 bs2-crown-breath"
          />
        </BotanicalV2SpecimenSettle>
      )}

      <p
        className="bs2-eyebrow-dark text-[10px] sm:text-xs max-w-md break-words"
        style={secondaryTextStyle}
      >
        {kickerText}
      </p>

      <BotanicalV2CanopyReveal
        disabled={disableMotion}
        immediate
        delay={0.28}
        duration={0.68}
      >
        <h1
          data-kn-role="botanical-cover-title"
          className="bs2-cover-title font-display bs2-heading-balance text-[1.6rem] sm:text-5xl lg:text-[3.5rem] leading-[1.06] font-medium text-[#f1f5ef] tracking-[-0.015em] break-words max-w-xl"
          style={headingFontStyle}
        >
          <span>{brideHeading}</span>
          <span
            aria-hidden="true"
            className="mx-1.5 sm:mx-3 font-normal italic text-[#e2d2ae]"
          >
            &amp;
          </span>
          <span>{groomHeading}</span>
        </h1>
      </BotanicalV2CanopyReveal>

      {showFlourish && (
        <BotanicalV2Rule
          tone="brass"
          className={`w-full max-w-[180px] sm:max-w-[230px] ${
            isAsymmetric ? "lg:justify-start" : ""
          }`}
        />
      )}

      {displayDate && (
        <p
          className="bs2-font-accent text-[11px] sm:text-sm tracking-[0.2em] uppercase text-[#c9d6cb] bs2-tabular"
          style={secondaryTextStyle}
        >
          {displayDate}
        </p>
      )}

      {showGuestName && (
        <div
          className={`mt-0.5 px-3 sm:px-4 py-1.5 sm:py-2.5 border-y border-[#e2d2ae]/35 max-w-sm w-full ${
            isAsymmetric ? "lg:text-left" : "text-center"
          }`}
        >
          <p className="bs2-font-accent text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[#c9d6cb]">
            {resolvedCover.guestGreetingLabel || "Kepada Yth."}
          </p>
          <p className="font-display text-base sm:text-xl text-[#f1f5ef] leading-snug break-words">
            {props.guestName}
          </p>
        </div>
      )}

      <div className="pt-1 sm:pt-2">
        <button
          type="button"
          data-kn-role="botanical-open-cta"
          onClick={(e) => {
            if (isEditorMode) {
              e.stopPropagation();
              props.onSelectInEditor?.();
              return;
            }
            handleEnter();
          }}
          aria-label="Buka undangan"
          className="bs2-btn-cypress max-w-full"
        >
          <span>Buka Undangan</span>
        </button>
        <p
          className="mt-1 sm:mt-2 font-body text-[11px] sm:text-xs text-[#c9d6cb] break-words"
          style={secondaryTextStyle}
        >
          {ctaText}
        </p>
      </div>
    </div>
  );

  const stageClass = isAsymmetric
    ? "bs2-cover-grid grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] items-center gap-3.5 sm:gap-9 lg:gap-12"
    : "flex flex-col items-center justify-center gap-2.5 sm:gap-6";

  const stageContent = (
    <div
      data-kn-role="botanical-cover-stage"
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      className="relative z-10 my-auto w-full max-w-5xl mx-auto bs2-pavilion-frame px-3.5 py-3.5 sm:px-10 sm:py-10 bg-[#16291e]/68 overflow-hidden"
    >
      {showFlourish && (
        <>
          <motion.div
            aria-hidden="true"
            initial={disableMotion ? false : { opacity: 0, x: -24, rotate: -6 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            transition={{ duration: 0.85, delay: 0.16, ease: BOTANICAL_EASE }}
            className="bs2-edge-orn pointer-events-none hidden sm:block absolute -left-5 -top-4 z-0 opacity-68"
          >
            <BotanicalV2EucalyptusLeft
              tone="brass"
              className="w-24 lg:w-32 h-auto bs2-leaf-drift"
            />
          </motion.div>
          <motion.div
            aria-hidden="true"
            initial={disableMotion ? false : { opacity: 0, x: 24, rotate: 6 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            transition={{ duration: 0.85, delay: 0.22, ease: BOTANICAL_EASE }}
            className="bs2-edge-orn pointer-events-none hidden sm:block absolute -right-5 -bottom-4 z-0 opacity-68"
          >
            <BotanicalV2SageRight
              tone="brass"
              className="w-24 lg:w-32 h-auto bs2-leaf-drift-slow"
            />
          </motion.div>
          <motion.div
            aria-hidden="true"
            initial={disableMotion ? false : { opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.72, delay: 0.08, ease: BOTANICAL_EASE }}
            className="flex justify-center mb-2 sm:mb-4 relative z-[1]"
          >
            <BotanicalV2HeroCrown
              tone="brass"
              className="w-32 sm:w-48 lg:w-56 h-auto bs2-crown-breath"
            />
          </motion.div>
        </>
      )}
      <div className={`relative z-[1] ${stageClass}`}>
        {isAsymmetric ? (
          <>
            <div className="order-2 lg:order-1 min-w-0">{invitationCopy}</div>
            <div className="order-1 lg:order-2 min-w-0">{conservatoryPhotoFrame}</div>
          </>
        ) : (
          <>
            {conservatoryPhotoFrame}
            {invitationCopy}
          </>
        )}
      </div>
    </div>
  );

  if (isEditorMode) {
    return (
      <section
        id="cover"
        data-inv-cover=""
        data-inv-cover-editor="true"
        data-kn-template-component="botanical-opening"
        data-inv-render-mode="editor"
        data-inv-cover-layout={layoutVariant}
        data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
        aria-label="Sampul undangan pernikahan"
        onClick={() => props.onSelectInEditor?.()}
        className={`bs2-surface-cypress group relative w-full min-h-[700px] md:min-h-[780px] flex items-center justify-center overflow-hidden px-4 sm:px-8 py-8 sm:py-12 cursor-pointer transition-shadow ${
          props.isSelectedInEditor
            ? "ring-2 ring-[#e2d2ae] ring-inset z-[2]"
            : "hover:ring-1 hover:ring-[#e2d2ae]/60 hover:ring-inset"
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
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 bs2-font-accent text-[10px] tracking-[0.14em] uppercase pointer-events-auto shadow-xs ${
              props.isSelectedInEditor
                ? "bg-[#e2d2ae] text-[#16291e]"
                : "bg-[#16291e]/90 text-[#f1f5ef] border border-[#e2d2ae]/50"
            }`}
          >
            Sampul · Botanical Sage v2
          </span>
        </div>
        {showCornerFrame && <BotanicalV2CornerMullion tone="brass" />}
        {stageContent}
      </section>
    );
  }

  return (
    <motion.div
      id="cover"
      data-inv-cover=""
      data-kn-template-component="botanical-opening"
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
      className="fixed inset-0 z-50 bs2-surface-cypress flex flex-col overflow-y-auto overflow-x-clip px-3.5 sm:px-8"
      style={{
        paddingTop: "calc(var(--kn-preview-header-h, 0px) + 1rem)",
        paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
      }}
    >
      {showCornerFrame && <BotanicalV2CornerMullion tone="brass" />}
      {stageContent}
    </motion.div>
  );
}
