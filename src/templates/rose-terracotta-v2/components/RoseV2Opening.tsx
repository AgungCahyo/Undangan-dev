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
  ROSE_V2_ASSETS,
  RoseV2ArchCrown,
  RoseV2ClayWaxSeal,
  RoseV2OliveBranchLeft,
  RoseV2OliveDivider,
  RoseV2RanunculusRight,
  RoseV2TerracottaCorner,
  RoseV2TileBand,
} from "./RoseV2Motifs";
import {
  RoseV2ArchCurtain,
  RoseV2ClayStampSettle,
  RoseV2TerracottaSlide,
} from "./RoseV2Motion";

export function RoseV2Opening(props: TemplateOpeningProps) {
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
  const isCustomPhoto = Boolean(resolvedCover.image?.trim());
  const coverImage = resolvedCover.image?.trim() || ROSE_V2_ASSETS.courtyardArch;
  const blurUrl = getBlurDataURL(coverImage);
  const kickerText = resolvedCover.label?.trim() || "Walimatul Ursy";
  const ctaHint =
    resolvedCover.openHint?.trim() &&
    !resolvedCover.openHint.toLowerCase().includes("segel")
      ? resolvedCover.openHint.trim()
      : "Ketuk untuk membuka undangan";

  const isCentered = layoutVariant === "centered";
  const isEditorial = layoutVariant === "editorial";
  const isAsymmetric = !isCentered && !isEditorial;

  const archFrame = (
    <div
      data-kn-role="romantic-frame"
      className={`rt2-cover-arch relative mx-auto shrink-0 ${
        isEditorial
          ? "w-full max-w-xl"
          : isAsymmetric
            ? "w-[104px] sm:w-[230px] lg:w-[295px]"
            : "w-[108px] sm:w-[228px]"
      }`}
    >
      {showFlourish && (
        <>
          <RoseV2ArchCrown
            priority
            className="rt2-edge-orn hidden sm:block absolute -top-9 left-1/2 -translate-x-1/2 w-24 sm:w-28 h-auto z-20 opacity-92"
          />
          <RoseV2OliveBranchLeft
            priority
            sway={!disableMotion}
            className="rt2-edge-orn hidden sm:block absolute -bottom-3 -left-8 w-14 sm:w-20 h-auto z-20 opacity-90 -rotate-6"
          />
          <RoseV2RanunculusRight
            priority
            sway={!disableMotion}
            className="rt2-edge-orn hidden sm:block absolute -top-4 -right-8 w-14 sm:w-20 h-auto z-20 opacity-90 rotate-6"
          />
        </>
      )}

      <RoseV2ArchCurtain immediate delay={0.1}>
        <div
          className={
            isEditorial
              ? "rt2-stationery-card p-1.5 sm:p-2.5"
              : "rt2-arch-mask relative"
          }
        >
          <div
            className={`relative w-full overflow-hidden bg-[#e6d7c8] ${
              isEditorial
                ? "aspect-[16/9] max-h-[145px] sm:max-h-[260px] rounded-[3px]"
                : "rt2-arch-inner aspect-[3/4]"
            }`}
          >
            <Image
              src={coverImage}
              alt={
                isCustomPhoto
                  ? `Potret ${brideHeading} dan ${groomHeading}`
                  : "Lengkung halaman villa terakota Mediterania"
              }
              fill
              priority
              unoptimized={shouldUseUnoptimizedImage(coverImage)}
              style={isCustomPhoto ? mediaCss.imgStyle : undefined}
              className="object-cover object-center"
              sizes="(max-width: 640px) 240px, 420px"
              placeholder={blurUrl ? "blur" : "empty"}
              blurDataURL={blurUrl}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#2f1d18]/45 via-transparent to-transparent"
            />
          </div>
        </div>
      </RoseV2ArchCurtain>

      {showMonogram && (
        <RoseV2ClayStampSettle
          immediate
          delay={0.28}
          className="flex justify-center -mt-6 sm:-mt-7 relative z-20"
        >
          <RoseV2ClayWaxSeal
            monogram={monogram}
            className="w-12 h-12 sm:w-14 sm:h-14"
          />
        </RoseV2ClayStampSettle>
      )}
    </div>
  );

  const coverCopy = (
    <div
      data-kn-role="romantic-cover-copy"
      className={`rt2-cover-copy flex flex-col gap-1.5 sm:gap-3.5 min-w-0 ${
        isAsymmetric
          ? "items-center text-center lg:items-start lg:text-left"
          : "items-center text-center"
      }`}
    >
      <RoseV2TerracottaSlide immediate from="up" delay={0.14}>
        <p
          className="rt2-eyebrow text-[10px] sm:text-xs max-w-md break-words"
          style={secondaryTextStyle}
        >
          {kickerText}
        </p>
      </RoseV2TerracottaSlide>

      <RoseV2TerracottaSlide immediate from="up" delay={0.22}>
        <h1
          data-kn-role="romantic-cover-title"
          className="rt2-cover-title font-display rt2-heading-balance text-[1.45rem] sm:text-5xl lg:text-[3.65rem] leading-[1.06] font-medium text-[#2f1d18] tracking-[-0.012em] break-words max-w-xl"
          style={headingFontStyle}
        >
          <span>{brideHeading}</span>
          <span
            aria-hidden="true"
            className="mx-1.5 sm:mx-3 rt2-font-script text-[1.08em] text-[#8d3d28] font-normal"
          >
            &amp;
          </span>
          <span>{groomHeading}</span>
        </h1>
      </RoseV2TerracottaSlide>

      {showFlourish && (
        <RoseV2OliveDivider
          tone="terracotta"
          className={`rt2-edge-orn hidden sm:flex w-full max-w-[180px] sm:max-w-[220px] ${
            isAsymmetric ? "lg:mx-0" : ""
          }`}
        />
      )}

      {displayDate && (
        <p
          className="font-body text-xs sm:text-sm tracking-[0.16em] uppercase text-[#5b4139] rt2-tabular"
          style={secondaryTextStyle}
        >
          {displayDate}
        </p>
      )}

      {showGuestName && (
        <div
          className={`mt-0.5 px-3 sm:px-4 py-1.5 sm:py-2.5 border-y border-[#8d3d28]/24 bg-[#fffcf8]/78 max-w-sm w-full ${
            isAsymmetric ? "lg:text-left" : "text-center"
          }`}
        >
          <p className="rt2-eyebrow text-[10px] sm:text-[11px] text-[#75584e]">
            {resolvedCover.guestGreetingLabel || "Kepada Yth."}
          </p>
          <p className="font-display text-base sm:text-xl text-[#2f1d18] leading-snug break-words">
            {props.guestName}
          </p>
        </div>
      )}

      <div
        data-kn-role="romantic-cover-cta"
        className={`pt-1 sm:pt-2 flex flex-col gap-1.5 ${
          isAsymmetric ? "items-center lg:items-start" : "items-center"
        }`}
      >
        <button
          type="button"
          data-kn-role="rose-open-cta"
          onClick={(e) => {
            if (isEditorMode) {
              e.stopPropagation();
              props.onSelectInEditor?.();
              return;
            }
            handleEnter();
          }}
          aria-label="Buka undangan"
          className="rt2-btn-primary max-w-full"
        >
          <span>Buka Undangan</span>
        </button>
        {ctaHint && ctaHint !== "Buka Undangan" && (
          <p
            className="font-body text-[11px] sm:text-xs italic text-[#5b4139] break-words"
            style={secondaryTextStyle}
          >
            {ctaHint}
          </p>
        )}
      </div>
    </div>
  );

  const stageGridClass = isAsymmetric
    ? "rt2-cover-grid grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] items-center gap-2 sm:gap-8 lg:gap-12"
    : "flex flex-col items-center justify-center gap-2 sm:gap-5";

  const stageContent = (
    <div
      data-kn-role="romantic-cover-stage"
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      className="relative z-10 my-auto w-full max-w-5xl mx-auto rt2-stationery-card px-3.5 py-2.5 sm:px-10 sm:py-10"
    >
      <div className={stageGridClass}>
        {isAsymmetric ? (
          <>
            <div className="order-2 lg:order-1 min-w-0">{coverCopy}</div>
            <div className="order-1 lg:order-2 min-w-0">{archFrame}</div>
          </>
        ) : (
          <>
            {archFrame}
            {coverCopy}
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
        data-kn-template-component="rose-opening"
        data-inv-render-mode="editor"
        data-inv-cover-layout={layoutVariant}
        data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
        aria-label="Sampul undangan pernikahan"
        onClick={() => props.onSelectInEditor?.()}
        className={`rt2-surface-limewash group relative w-full min-h-[700px] md:min-h-[780px] flex flex-col justify-between overflow-hidden cursor-pointer transition-shadow ${
          props.isSelectedInEditor
            ? "ring-2 ring-[#8d3d28] ring-inset z-[2]"
            : "hover:ring-1 hover:ring-[#8d3d28]/55 hover:ring-inset"
        }`}
      >
        <RoseV2TileBand className="shrink-0" />
        <div
          data-editor-quickbar=""
          className={`absolute top-5 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none transition-opacity ${
            props.isSelectedInEditor
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 font-body text-[10px] tracking-[0.14em] uppercase pointer-events-auto shadow-xs ${
              props.isSelectedInEditor
                ? "bg-[#5c2419] text-[#fcf6ee]"
                : "bg-[#fffcf8] text-[#2f1d18] border border-[#8d3d28]/35"
            }`}
          >
            Sampul · Rose Terracotta v2
          </span>
        </div>
        {showCornerFrame && <RoseV2TerracottaCorner tone="terracotta" />}
        <div className="px-4 sm:px-8 py-6 sm:py-10 my-auto">{stageContent}</div>
        <RoseV2TileBand className="shrink-0" />
      </section>
    );
  }

  return (
    <motion.div
      id="cover"
      data-inv-cover=""
      data-kn-template-component="rose-opening"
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
      transition={{ duration: reduceMotion ? 0.35 : 0.72, ease: [0.22, 0.9, 0.3, 1] }}
      className="fixed inset-0 z-50 rt2-surface-limewash flex flex-col justify-between overflow-y-auto overflow-x-clip"
      style={{
        paddingTop: "calc(var(--kn-preview-header-h, 0px))",
      }}
    >
      <RoseV2TileBand className="shrink-0" />
      {showCornerFrame && <RoseV2TerracottaCorner tone="terracotta" />}
      <div
        className="flex-1 flex flex-col justify-center px-3.5 sm:px-8 py-2 sm:py-8"
        style={{
          paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
        }}
      >
        {stageContent}
      </div>
      <RoseV2TileBand className="hidden sm:block shrink-0" />
    </motion.div>
  );
}
