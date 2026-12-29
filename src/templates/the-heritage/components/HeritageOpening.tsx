"use client";

import Image from "next/image";
import { motion } from "motion/react";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  HeritageAcanthusLeft,
  HeritageCornerScrolls,
  HeritageEngravedRule,
  HeritageFloralSpray,
  HeritageLaurelRight,
  HeritageWreathCrest,
} from "./HeritageMotifs";
import {
  HeritageEngravingAperture,
  HeritageFolioReveal,
  HeritageSealSettle,
} from "./HeritageMotion";

export function HeritageOpening(props: TemplateOpeningProps) {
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
  const showCameoInset = layoutVariant === "editorial" && Boolean(coverImage);
  const disableAnim = isEditorMode || Boolean(reduceMotion);

  const plateTransition = disableAnim
    ? { duration: 0 }
    : { duration: 0.9, ease: [0.28, 0.85, 0.34, 1] as [number, number, number, number] };

  return (
    <div
      data-inv-cover=""
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-template-component="heritage-opening"
      data-kn-role="heritage-opening-plate"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
      className={
        isEditorMode
          ? "relative w-full min-h-[700px] md:min-h-[780px] flex items-center justify-center p-4 sm:p-6 md:p-8 overflow-x-clip cursor-pointer"
          : "fixed inset-0 z-50 overflow-y-auto overflow-x-hidden w-full min-h-[100svh] flex items-start justify-center p-4 sm:p-6 md:p-8"
      }
      style={{
        backgroundColor: "#EFE6D5",
        backgroundImage:
          'radial-gradient(circle at 50% 42%, rgba(255,250,240,0.68), rgba(214,199,173,0.28) 100%), url("/images/templates/the-heritage/cotton-paper.webp")',
        backgroundRepeat: "repeat",
        backgroundSize: "auto, 620px auto",
      }}
    >
      {coverImage && !showCameoInset && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.045] grayscale sepia"
        >
          <Image
            src={coverImage}
            alt=""
            fill
            unoptimized={shouldUseUnoptimizedImage(coverImage)}
            className="object-cover object-center"
            style={mediaCss.imgStyle}
            sizes="100vw"
            priority={false}
          />
        </div>
      )}
      <motion.article
        initial={disableAnim ? false : { opacity: 0, y: 12, scale: 0.99 }}
        animate={
          isEntering && !disableAnim
            ? { opacity: 0, y: -16, scale: 0.985 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={plateTransition}
        className={`hr-plate hr-paper-surface hr-cover-plate relative my-auto w-full ${
          layoutVariant === "centered" ? "max-w-[44rem]" : "max-w-[48rem]"
        } mx-auto flex flex-col items-center justify-center text-center px-6 sm:px-14 md:px-16 py-9 sm:py-11`}
      >
        {showCornerFrame && <HeritageCornerScrolls />}
        {showFlourish && (
          <>
            <HeritageAcanthusLeft
              priority
              sway={!disableAnim}
              className="hr-edge-orn hidden sm:block absolute left-3 top-1/2 -translate-y-1/2 w-16 md:w-24 h-auto opacity-32"
            />
            <HeritageLaurelRight
              priority
              sway={!disableAnim}
              className="hr-edge-orn hidden sm:block absolute right-3 top-1/2 -translate-y-1/2 w-16 md:w-24 h-auto opacity-32"
            />
          </>
        )}

        <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center gap-3 sm:gap-3.5">
          {showMonogram && (
            <HeritageSealSettle immediate delay={0.08}>
              <HeritageWreathCrest
                monogram={monogram}
                sizeClass={
                  layoutVariant === "centered"
                    ? "w-24 h-24 sm:w-32 sm:h-32"
                    : "w-24 h-24 sm:w-28 sm:h-28"
                }
                priority
              />
            </HeritageSealSettle>
          )}

          {resolvedCover.label?.trim() ? (
            <p
              className="hr-eyebrow text-[10px] sm:text-[11px] tracking-[0.3em] text-[#665345]"
              style={secondaryTextStyle}
            >
              {resolvedCover.label}
            </p>
          ) : (
            <p
              className="hr-eyebrow text-[10px] sm:text-[11px] tracking-[0.3em] text-[#665345]"
              style={secondaryTextStyle}
            >
              Undangan Pernikahan
            </p>
          )}

          {showCameoInset && (
            <HeritageEngravingAperture immediate delay={0.14} className="hr-cameo w-28 h-36 sm:w-32 sm:h-40 my-1">
              <div className="hr-cameo-inner">
                <Image
                  src={coverImage}
                  alt={`${brideHeading} & ${groomHeading}`}
                  fill
                  unoptimized={shouldUseUnoptimizedImage(coverImage)}
                  className="object-cover object-top hr-photo-tone"
                  style={mediaCss.imgStyle}
                  sizes="140px"
                  priority
                />
              </div>
            </HeritageEngravingAperture>
          )}

          <HeritageFolioReveal immediate delay={0.18}>
            <h1
              className="hr-script text-[clamp(2.55rem,8vw,4.6rem)] leading-[1.12] px-2 text-balance text-[#2B1F18]"
              style={headingFontStyle}
            >
              <span className="block">{brideHeading}</span>
              <span
                className="hr-italic-serif block text-[0.42em] tracking-[0.2em] text-[#8A6A3E] my-1 sm:my-1.5"
                aria-hidden="true"
              >
                &amp;
              </span>
              <span className="block">{groomHeading}</span>
            </h1>
          </HeritageFolioReveal>

          {showFlourish ? (
            <HeritageFloralSpray className="w-52 sm:w-64 my-0.5" priority />
          ) : (
            <HeritageEngravedRule className="w-40 my-1" />
          )}

          {displayDate?.trim() && (
            <p
              className="hr-ink-display text-xs sm:text-[0.82rem] tracking-[0.26em] uppercase text-[#4A382C] tabular-nums"
              style={secondaryTextStyle}
            >
              {displayDate}
            </p>
          )}

          <div className="mt-2 w-full max-w-sm border-y border-[#D4C4A8] py-3.5 px-4 space-y-1 bg-[#FAF5EB]/70">
            <p
              className="hr-italic-serif text-sm text-[#665345]"
              style={secondaryTextStyle}
            >
              {resolvedCover.guestGreetingLabel || "Kepada Yth."}
            </p>
            <p className="hr-ink-display text-sm sm:text-[0.95rem] tracking-[0.06em] text-[#2B1F18] break-words">
              {showGuestName ? props.guestName : "Tamu Undangan"}
            </p>
          </div>

          <div className="pt-2 w-full sm:w-auto flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleEnter();
              }}
              aria-label="Buka undangan"
              className="hr-btn-primary w-full sm:w-auto"
            >
              <span>Buka Undangan</span>
            </button>
            {resolvedCover.openHint?.trim() && (
              <p
                className="hr-italic-serif text-xs sm:text-[0.8125rem] text-[#6E594A]"
                style={secondaryTextStyle}
              >
                {resolvedCover.openHint}
              </p>
            )}
          </div>
        </div>
      </motion.article>
    </div>
  );
}
