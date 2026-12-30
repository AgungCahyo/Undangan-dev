"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import {
  CoastalBotanicalBranch,
  CoastalDoubleArchOutline,
  CoastalEngravedShell,
  CoastalGalaCornerBorder,
  CoastalHorizonRule,
  CoastalPearlGarland,
  CoastalSeaFanRight,
  CoastalWaterLightAmbient,
  CoastalWaveCrest,
  CoastalWaveEngraving,
  OCEAN_EASE,
} from "./CoastalMotifs";

export function CoastalOpening(props: TemplateOpeningProps) {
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
  const staticMode = isEditorMode || Boolean(reduceMotion);

  const backgroundBackdrop = (
    <div className="absolute inset-0 overflow-hidden bg-[#091522]" aria-hidden="true">
      {hasCoverImage && (
        <Image
          src={resolvedCover.image}
          alt=""
          fill
          priority
          unoptimized={shouldUseUnoptimizedImage(resolvedCover.image)}
          style={mediaCss.imgStyle}
          className="object-cover object-center opacity-20 scale-[1.03]"
          sizes="100vw"
          placeholder={blurUrl ? "blur" : "empty"}
          blurDataURL={blurUrl}
        />
      )}
      <div
        className="absolute inset-0"
        style={{
          background:
            resolvedCover.overlayOpacity !== undefined
              ? `linear-gradient(180deg, rgba(9, 21, 34, ${Math.max(0.72, resolvedCover.overlayOpacity)}) 0%, rgba(19, 43, 67, ${Math.max(0.68, resolvedCover.overlayOpacity - 0.06)}) 52%, rgba(9, 21, 34, ${Math.max(0.84, resolvedCover.overlayOpacity)}) 100%)`
              : "linear-gradient(180deg, rgba(9, 21, 34, 0.84) 0%, rgba(19, 43, 67, 0.76) 52%, rgba(9, 21, 34, 0.92) 100%)",
        }}
      />
      <div className="absolute inset-0 cn-paper-grain opacity-75" />
      <CoastalWaterLightAmbient />
      {/* Subtle celestial dust stars (tiny static/compositor only) */}
      <span
        data-cn-ambient={staticMode ? undefined : "twinkle"}
        className="hidden sm:block absolute top-[18%] left-[14%] h-1 w-1 rounded-full bg-[#C5A572]/70"
      />
      <span
        data-cn-ambient={staticMode ? undefined : "twinkle"}
        style={{ animationDelay: "2.4s" }}
        className="hidden sm:block absolute top-[24%] right-[16%] h-1 w-1 rounded-full bg-[#F3EDE2]/65"
      />
      <span className="hidden sm:block absolute top-[38%] left-[22%] h-0.5 w-0.5 rounded-full bg-[#F3EDE2]/45" />
      <span className="hidden sm:block absolute top-[46%] right-[20%] h-0.5 w-0.5 rounded-full bg-[#C5A572]/55" />

      {/* Layered oceanic wave engraving + crest silhouettes pinned along cover floor */}
      <div className="absolute inset-x-0 bottom-0 text-[#C5A572]/75">
        <CoastalWaveEngraving className="w-full h-14 sm:h-24 md:h-28" ambient />
        <CoastalWaveCrest className="cn-edge-orn hidden md:block absolute left-8 bottom-3 w-36 opacity-32" />
        <CoastalWaveCrest flip className="cn-edge-orn hidden md:block absolute right-8 bottom-3 w-36 opacity-32" />
      </div>
    </div>
  );

  const archPhotoBlock = (
    <div
      data-kn-role="gala-cover-photo"
      className={`relative w-full mx-auto ${
        isEditorial
          ? "md:order-2 max-w-[162px] min-[360px]:max-w-[190px] sm:max-w-[240px] md:max-w-[280px]"
          : "max-w-[150px] min-[360px]:max-w-[174px] sm:max-w-[196px] md:max-w-[208px]"
      }`}
    >
      {/* Asymmetric coral & sea-fan branches cradling the cover arch on desktop */}
      <CoastalBotanicalBranch
        priority
        className="cn-edge-orn hidden md:block absolute -left-24 bottom-2 w-24 lg:w-28 h-auto opacity-85 -rotate-12"
      />
      <CoastalSeaFanRight
        priority
        className="cn-edge-orn hidden md:block absolute -right-24 bottom-2 w-24 lg:w-28 h-auto opacity-85 rotate-6"
      />

      {/* Crown engraved scallop shell */}
      <div className="flex justify-center mb-1">
        <CoastalEngravedShell className="w-14 sm:w-16 h-auto" draw={!staticMode} delay={0.18} priority />
      </div>

      <div className="relative">
        <CoastalDoubleArchOutline draw={!staticMode} delay={0.08} />
        <CoastalPearlGarland className="cn-edge-orn hidden sm:block absolute -bottom-7 left-1/2 -translate-x-1/2 w-[112%] opacity-70 z-20" />
        <motion.div
          initial={
            staticMode
              ? false
              : { opacity: 0.25, clipPath: "inset(18% 0% 0% 0% round 9999px 9999px 4px 4px)" }
          }
          animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0% round 9999px 9999px 4px 4px)" }}
          transition={staticMode ? { duration: 0 } : { duration: 1.05, delay: 0.28, ease: OCEAN_EASE }}
          className="relative aspect-[3/4] w-full overflow-hidden cn-arch-mask bg-[#132B43] shadow-[0_24px_60px_-20px_rgba(3,9,18,0.9)]"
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
              sizes="(max-width: 768px) 230px, 340px"
              placeholder={blurUrl ? "blur" : "empty"}
              blurDataURL={blurUrl}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#132B43] px-3 text-center">
              <CoastalEngravedShell className="w-14 h-auto opacity-85" priority />
              <span className="font-display text-2xl sm:text-3xl tracking-[0.18em] text-[var(--cn-gold)]">
                {monogram}
              </span>
              <span className="font-body text-[10px] uppercase tracking-[0.18em] text-[var(--cn-pearl-dim)]">
                Foto Sampul
              </span>
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#091522]/45 via-transparent to-[#091522]/15"
          />
        </motion.div>
      </div>
    </div>
  );

  const contentStage = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-role="gala-cover-stage"
      className="relative z-20 flex min-h-full w-full flex-col justify-between gap-2 sm:gap-3 px-5 pt-[calc(var(--kn-preview-header-h,0px)+1rem)] pb-[calc(2rem+env(safe-area-inset-bottom))] sm:px-10 sm:pt-[calc(var(--kn-preview-header-h,0px)+1.4rem)] sm:pb-8 md:px-14 max-w-6xl mx-auto"
    >
      {/* Delicate top metadata bar (unboxed hairline — no heavy opaque rectangle) */}
      <motion.div
        initial={staticMode ? false : { opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={staticMode ? { duration: 0 } : { duration: 0.7, delay: 0.05, ease: OCEAN_EASE }}
        className="w-full shrink-0 border-b border-[var(--cn-gold)]/28 pb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.28em] text-[var(--cn-gold)]"
        style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
      >
        <span style={secondaryTextStyle}>{resolvedCover.label || "Undangan Pernikahan"}</span>
        <span style={secondaryTextStyle} className="tabular-nums text-[var(--cn-pearl-muted)]">
          {displayDate || monogram}
        </span>
      </motion.div>

      {/* Main Oceanic Stage */}
      <div
        data-kn-role="gala-cover-grid"
        className={`my-auto py-1 sm:py-2 w-full ${
          isEditorial
            ? "grid grid-cols-1 md:grid-cols-[1.08fr_0.92fr] gap-3.5 sm:gap-8 md:gap-12 items-center"
            : "flex flex-col items-center text-center gap-2.5 sm:gap-3.5"
        }`}
      >
        {archPhotoBlock}

        <div
          data-kn-role="gala-cover-copy"
          className={`min-w-0 w-full flex flex-col gap-2 sm:gap-2.5 ${
            isEditorial
              ? "md:order-1 items-center text-center md:items-start md:text-left"
              : "items-center text-center"
          }`}
        >
          {showMonogram && (
            <motion.span
              initial={staticMode ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={staticMode ? { duration: 0 } : { duration: 0.45, delay: 0.14, ease: OCEAN_EASE }}
              style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
              className="inline-flex items-center px-3.5 py-1 border-y border-[var(--cn-gold)]/45 text-[11px] uppercase tracking-[0.32em] text-[var(--cn-gold)]"
            >
              {monogram}
            </motion.span>
          )}

          <h1
            data-kn-role="gala-cover-title"
            style={headingFontStyle}
            className="font-display text-[clamp(2.1rem,5.4vw,3.9rem)] font-normal leading-[1.06] tracking-[0.015em] text-[var(--cn-pearl)] break-words max-w-full"
          >
            <motion.span
              initial={staticMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={staticMode ? { duration: 0 } : { duration: 0.55, delay: 0.18, ease: OCEAN_EASE }}
              className="inline-block"
            >
              {brideHeading}
            </motion.span>
            <motion.span
              initial={staticMode ? false : { opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={staticMode ? { duration: 0 } : { duration: 0.45, delay: 0.24, ease: OCEAN_EASE }}
              className="inline-block mx-2.5 sm:mx-3.5 italic text-[var(--cn-gold)] font-light"
            >
              &amp;
            </motion.span>
            <motion.span
              initial={staticMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={staticMode ? { duration: 0 } : { duration: 0.55, delay: 0.28, ease: OCEAN_EASE }}
              className="inline-block"
            >
              {groomHeading}
            </motion.span>
          </h1>

          {showFlourish && (
            <motion.div
              initial={staticMode ? false : { opacity: 0, scaleX: 0.7 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={staticMode ? { duration: 0 } : { duration: 0.5, delay: 0.32, ease: OCEAN_EASE }}
              className={isEditorial ? "md:self-start" : "mx-auto"}
            >
              <CoastalHorizonRule variant="pearl" />
            </motion.div>
          )}

          {showGuestName && (
            <motion.div
              initial={staticMode ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={staticMode ? { duration: 0 } : { duration: 0.5, delay: 0.36, ease: OCEAN_EASE }}
              className={`border-y border-[var(--cn-gold)]/28 px-5 py-2 sm:py-2.5 max-w-full sm:max-w-sm ${
                isEditorial ? "md:px-0" : ""
              }`}
            >
              <p
                style={{ ...secondaryTextStyle, fontFamily: "var(--kn-tpl-font-accent)" }}
                className="text-[10px] uppercase tracking-[0.24em] text-[var(--cn-pearl-dim)]"
              >
                {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
              </p>
              <p className="font-display text-lg sm:text-xl text-[var(--cn-pearl)] mt-0.5 break-words leading-snug">
                {props.guestName}
              </p>
            </motion.div>
          )}

          <motion.button
            type="button"
            onClick={handleEnter}
            aria-label="Buka undangan"
            initial={staticMode ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={staticMode ? { duration: 0 } : { duration: 0.52, delay: 0.42, ease: OCEAN_EASE }}
            className="btn-editorial-filled w-auto max-w-full min-h-[46px] px-8 sm:px-10 py-3 mt-1 cursor-pointer text-center break-words"
          >
            {resolvedCover.openHint ?? "Buka Undangan"}
          </motion.button>
        </div>
      </div>

      {/* Serene bottom spacer so the engraved wave horizon breathes cleanly */}
      <div aria-hidden="true" className="h-4 sm:h-6 w-full shrink-0" />
    </div>
  );

  if (isEditorMode) {
    return (
      <div
        data-inv-cover=""
        data-inv-cover-editor="true"
        data-inv-render-mode="editor"
        onClick={() => props.onSelectInEditor?.()}
        className={`group relative w-full min-h-[700px] md:min-h-[780px] overflow-hidden bg-[#091522] cursor-pointer transition-shadow ${
          props.isSelectedInEditor
            ? "ring-2 ring-[var(--cn-gold)] ring-inset z-[2]"
            : "hover:ring-1 hover:ring-[var(--cn-gold)]/60 hover:ring-inset"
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
                ? "bg-[#C5A572] text-[#091522]"
                : "bg-[#132B43] text-[#F3EDE2] border border-[#C5A572]/40"
            }`}
          >
            Sampul · Coastal Navy
          </span>
        </div>
        {backgroundBackdrop}
        {showCornerFrame && <CoastalGalaCornerBorder />}
        {contentStage}
      </div>
    );
  }

  return (
    <motion.div
      data-inv-cover=""
      data-inv-render-mode={resolvedRenderMode}
      initial={reduceMotion ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)" }}
      animate={
        reduceMotion
          ? { opacity: isEntering ? 0 : 1 }
          : { clipPath: isEntering ? "inset(0% 0% 100% 0%)" : "inset(0% 0% 0% 0%)" }
      }
      transition={{ duration: reduceMotion ? 0.35 : 0.9, ease: OCEAN_EASE }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#091522]"
    >
      {backgroundBackdrop}
      {showCornerFrame && <CoastalGalaCornerBorder />}
      {contentStage}
    </motion.div>
  );
}
