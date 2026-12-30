"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  NoirCallaSilhouette,
  NoirCinemaCrestSeal,
  NoirCinemaStill,
  NoirFilmRule,
  NoirFilmSprocketMark,
  NoirLightLeak,
  NoirLightLeakCorner,
  NoirSilkRibbonSwirl,
} from "./NoirMotifs";

export function NoirOpening(props: TemplateOpeningProps) {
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

  const coverSrc = resolvedCover.image?.trim() || "";
  const useUnoptimized = shouldUseUnoptimizedImage(coverSrc);
  const blurUrl = !useUnoptimized && coverSrc ? getBlurDataURL(coverSrc) : undefined;
  const isCentered = layoutVariant === "centered";
  const isEditorial = layoutVariant === "editorial";

  const customOverlayOpacity =
    typeof resolvedCover.overlayOpacity === "number"
      ? Math.max(0, Math.min(0.85, resolvedCover.overlayOpacity))
      : undefined;

  const shellModeClass = isEditorMode
    ? `nr-cover-root relative w-full min-h-[700px] md:min-h-[780px] cursor-pointer ${
        props.isSelectedInEditor ? "ring-2 ring-[var(--nr-accent-text)] ring-inset z-[2]" : ""
      }`
    : `nr-cover-root fixed inset-0 z-50 overflow-y-auto overflow-x-hidden ${
        isEntering ? "pointer-events-none" : ""
      }`;

  return (
    <motion.section
      data-inv-cover=""
      data-kn-template-component="noir-opening"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-cover-variant={layoutVariant}
      data-selected={props.isSelectedInEditor ? "true" : undefined}
      onClick={isEditorMode ? props.onSelectInEditor : undefined}
      initial={false}
      style={isEditorMode ? undefined : { top: "var(--kn-preview-header-h, 0px)" }}
      animate={
        isEntering && !isEditorMode
          ? { opacity: 0, scale: reduceMotion ? 1 : 1.02 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: reduceMotion ? 0.35 : 0.85, ease: [0.22, 0.88, 0.28, 1] }}
      className={shellModeClass}
    >
      {/* Atmospheric theater backdrop — always dark, moody, & cohesive regardless of uploaded photo */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#09070a]">
        {isCentered && coverSrc ? (
          <>
            <Image
              src={coverSrc}
              alt={`${brideHeading} & ${groomHeading}`}
              fill
              priority
              unoptimized={useUnoptimized}
              placeholder={blurUrl ? "blur" : "empty"}
              blurDataURL={blurUrl}
              sizes="100vw"
              style={mediaCss.imgStyle}
              className="object-cover object-[50%_30%] nr-cinema-photo"
            />
            <div aria-hidden="true" className="nr-cover-scrim" />
          </>
        ) : (
          <>
            <NoirCinemaStill className="h-full w-full object-cover object-center opacity-30" />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 75% 70% at 72% 48%, rgba(110, 28, 39, 0.14) 0%, rgba(9, 7, 10, 0.72) 55%, rgba(9, 7, 10, 0.96) 100%), linear-gradient(to bottom, rgba(9, 7, 10, 0.72) 0%, rgba(9, 7, 10, 0.25) 45%, rgba(9, 7, 10, 0.88) 100%)",
              }}
            />
          </>
        )}

        {resolvedCover.overlayColor && customOverlayOpacity !== undefined && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: resolvedCover.overlayColor,
              opacity: customOverlayOpacity,
            }}
          />
        )}

        {/* Subtle analog 35mm oxblood/halogen light leak + corner flare */}
        {showFlourish && (
          <>
            <NoirLightLeak opacity={0.3} drift={!isEditorMode && !reduceMotion} />
            <NoirLightLeakCorner
              corner="tr"
              priority
              float={!isEditorMode && !reduceMotion}
              className="absolute top-0 right-0 w-[210px] sm:w-[320px] h-auto opacity-65 z-[1]"
            />
          </>
        )}
      </div>

      {/* Organic cinema edge accents (desktop/tablet margin only, hidden in mobile preview) */}
      {showFlourish && (
        <>
          <NoirFilmSprocketMark
            corner="tl"
            priority
            className="nr-edge-orn hidden lg:block absolute top-16 left-5 w-24 h-auto opacity-40 z-10"
          />
          <NoirSilkRibbonSwirl
            float={!isEditorMode && !reduceMotion}
            priority
            className="nr-edge-orn hidden md:block absolute bottom-0 left-4 lg:left-8 w-24 lg:w-28 h-auto opacity-38 z-10 rotate-180"
          />
          <NoirCallaSilhouette
            flip
            float={!isEditorMode && !reduceMotion}
            priority
            className="nr-edge-orn hidden md:block absolute bottom-10 right-4 lg:right-8 w-28 lg:w-36 h-auto opacity-45 z-10"
          />
        </>
      )}

      {/* Hairline viewfinder corner markers */}
      {showCornerFrame && (
        <div className="pointer-events-none absolute inset-2.5 sm:inset-6 z-10" aria-hidden="true">
          <span className="absolute top-0 left-0 h-5 w-5 border-t border-l border-[#f2ede6]/45" />
          <span className="absolute top-0 right-0 h-5 w-5 border-t border-r border-[#f2ede6]/45" />
          <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-[#f2ede6]/45" />
          <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-[#f2ede6]/45" />
        </div>
      )}

      {/* Top cinema billing strip */}
      <header className="relative z-20 nr-container pt-5 sm:pt-10 flex items-center justify-between gap-4">
        <span
          style={secondaryTextStyle}
          className="nr-mono text-[10px] sm:text-[11px] text-[#e6dfd5]/90"
        >
          {resolvedCover.label || "A Wedding Film"}
        </span>
        {showMonogram && (
          <span
            style={secondaryTextStyle}
            className="nr-condensed text-[12px] tracking-[0.28em] text-[#f2ede6]"
          >
            {monogram}
          </span>
        )}
        <span
          style={secondaryTextStyle}
          className="hidden sm:inline nr-mono nr-num text-[10px] text-[#d4ccc1]/85"
        >
          {displayDate}
        </span>
      </header>

      {/* Main layout — theater poster stage for asymmetric/editorial, full-bleed lockup for centered */}
      {isCentered ? (
        <div className="relative z-20 nr-container pb-12 sm:pb-16 pt-24 text-center flex flex-col items-center">
          <div className="max-w-3xl">
            {showFlourish && (
              <NoirCinemaCrestSeal
                priority
                className="w-11 h-11 sm:w-12 sm:h-12 mx-auto mb-3.5 opacity-90"
              />
            )}
            <p
              style={secondaryTextStyle}
              className="nr-mono text-[10px] sm:text-[11px] text-[var(--nr-accent-text)] mb-3 sm:mb-4"
            >
              Premiere · <span className="nr-num text-[#f2ede6]">{displayDate}</span>
            </p>
            <h1
              data-kn-role="noir-cover-title"
              style={headingFontStyle}
              className="nr-display nr-cover-title text-[#faf6f0] tracking-[-0.02em] text-[clamp(2.5rem,8.5vw,6.8rem)]"
            >
              <span>{brideHeading}</span>
              <span className="italic font-normal text-[var(--nr-accent-text)] mx-2 sm:mx-3.5 text-[0.78em]">
                &amp;
              </span>
              <span>{groomHeading}</span>
            </h1>
            {showFlourish && <NoirFilmRule align="center" className="mt-5 sm:mt-6 w-48 mx-auto" />}
          </div>

          <div className="flex flex-col items-center gap-4 mt-7">
            {showGuestName && (
              <div className="text-center">
                <p className="nr-mono text-[10px] text-[#c9c2b8]">
                  {resolvedCover.guestGreetingLabel || "Undangan Khusus Kepada"}
                </p>
                <p className="nr-display text-[1.6rem] sm:text-[1.85rem] text-[#faf6f0] mt-0.5">
                  {props.guestName}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={handleEnter}
              disabled={isEntering}
              aria-label="Buka undangan"
              className="nr-btn-primary"
            >
              <span>{isEntering ? "Memulai Film..." : "Buka Undangan"}</span>
              <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
            {resolvedCover.openHint && (
              <p className="nr-mono text-[9.5px] text-[#bfb7ae]">{resolvedCover.openHint}</p>
            )}
          </div>
        </div>
      ) : (
        <div
          className={`relative z-20 nr-container my-auto py-3 sm:py-12 ${
            isEditorial ? "nr-cover-stage nr-cover-stage-editorial" : "nr-cover-stage"
          }`}
        >
          {/* Title Sequence Column */}
          <div className="nr-cover-stage-text">
            {showFlourish && (
              <NoirCinemaCrestSeal
                priority
                className="w-10 h-10 sm:w-12 sm:h-12 mb-3 opacity-90"
              />
            )}
            <p
              style={secondaryTextStyle}
              className="nr-mono text-[10px] sm:text-[11px] text-[var(--nr-accent-text)] mb-2 sm:mb-4"
            >
              Premiere · <span className="nr-num text-[#f2ede6]">{displayDate}</span>
            </p>

            <h1
              data-kn-role="noir-cover-title"
              style={headingFontStyle}
              className="nr-display nr-cover-title text-[#faf6f0] tracking-[-0.02em] text-[clamp(2.2rem,6.6vw,5.9rem)] leading-[0.98]"
            >
              <span>{brideHeading}</span>
              <span className="italic font-normal text-[var(--nr-accent-text)] mx-2 sm:mx-3 text-[0.76em]">
                &amp;
              </span>
              <span>{groomHeading}</span>
            </h1>

            {showFlourish && <NoirFilmRule align="left" className="mt-3 sm:mt-6 w-36 sm:w-44" />}

            {showGuestName && (
              <div className="mt-3.5 sm:mt-8">
                <p className="nr-mono text-[9.5px] sm:text-[10px] text-[#c9c2b8]">
                  {resolvedCover.guestGreetingLabel || "Undangan Khusus Kepada"}
                </p>
                <p className="nr-display text-[1.35rem] sm:text-[1.85rem] text-[#faf6f0] mt-0.5">
                  {props.guestName}
                </p>
              </div>
            )}

            <div className="mt-4 sm:mt-8 flex flex-col items-start gap-2 sm:gap-3">
              <button
                type="button"
                onClick={handleEnter}
                disabled={isEntering}
                aria-label="Buka undangan"
                className="nr-btn-primary"
              >
                <span>{isEntering ? "Memulai Film..." : "Buka Undangan"}</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </button>
              {resolvedCover.openHint && (
                <p className="nr-mono text-[9px] sm:text-[9.5px] text-[#bfb7ae]">
                  {resolvedCover.openHint}
                </p>
              )}
            </div>
          </div>

          {/* Framed 35mm Cinema Portrait Plate — keeps vertical portraits crisp & zero-cropped */}
          <div className="nr-cover-stage-media">
            <div className="relative w-full aspect-[4/5] sm:aspect-[3/4] max-h-[38svh] sm:max-h-[68svh] overflow-hidden border border-[var(--nr-rule)] bg-[#110e13] nr-viewfinder-frame">
              {coverSrc ? (
                <Image
                  src={coverSrc}
                  alt={`${brideHeading} & ${groomHeading}`}
                  fill
                  priority
                  unoptimized={useUnoptimized}
                  placeholder={blurUrl ? "blur" : "empty"}
                  blurDataURL={blurUrl}
                  sizes="(max-width: 640px) 88vw, (max-width: 1024px) 44vw, 440px"
                  style={mediaCss.imgStyle}
                  className="object-cover object-[50%_26%] nr-cover-plate-photo"
                />
              ) : (
                <NoirCinemaStill className="h-full w-full object-cover object-center opacity-90" />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#09070a]/78 via-[#09070a]/18 to-transparent pointer-events-none"
              />
              {showFlourish && (
                <NoirFilmSprocketMark
                  corner="tr"
                  priority
                  className="absolute top-2.5 right-2.5 w-11 sm:w-14 h-auto opacity-55 z-10"
                />
              )}
              <span className="nr-mono nr-num absolute bottom-3 left-3.5 text-[9.5px] tracking-[0.2em] text-[#f2ede6]/90 z-10">
                35MM · FRAME 01
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom subtle film stock strip */}
      <div className="relative z-20 nr-container pb-4 sm:pb-8 flex items-center justify-between gap-4 text-[9.5px] nr-mono text-[#a69e94]">
        <span>Feature Presentation</span>
        <span className="nr-num">24 FPS · 2.39:1</span>
      </div>
    </motion.section>
  );
}
