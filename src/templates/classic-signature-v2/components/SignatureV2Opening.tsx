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
  SignatureV2CrestWreath,
  SignatureV2EngravedCorners,
  SignatureV2EngravedDivider,
  SignatureV2JasmineBranch,
  SignatureV2ScrollSpray,
  SignatureV2WaxSeal,
  splitMonogramLetters,
} from "./SignatureV2Motifs";
import { GsapMonogramEngraving } from "./primitives/GsapMonogramEngraving";
import { CoutureSplitHeadline } from "./primitives/CoutureSplitHeadline";
import { AtelierMaskFrame } from "./primitives/AtelierMaskFrame";
import { AnimatePlateButton } from "./primitives/AnimatePlateButton";

const IRIS_ORIGIN = "50% 84%";

function MiniMonogramSealBadge({
  monogram,
  brideHeading,
  groomHeading,
}: {
  monogram: string;
  brideHeading: string;
  groomHeading: string;
  tone?: "light" | "dark";
}) {
  const { left, right } = splitMonogramLetters(monogram, brideHeading, groomHeading);

  return (
    <span
      aria-hidden="true"
      className="relative inline-flex items-center justify-center w-7 h-7 shrink-0"
    >
      <SignatureV2WaxSeal className="w-full h-full" />
      <span className="absolute inset-0 flex items-center justify-center text-[8px] font-display font-semibold tracking-tighter text-[#2c1f0e]">
        {left}
        {right}
      </span>
    </span>
  );
}

export function SignatureV2Opening(props: TemplateOpeningProps) {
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
  const rawCoverImage = resolvedCover.image?.trim() || "";
  const coverImage = rawCoverImage;
  const isCustomPhoto = Boolean(rawCoverImage);
  const unoptimized = coverImage ? shouldUseUnoptimizedImage(coverImage) : true;
  const blurUrl = coverImage && !unoptimized ? getBlurDataURL(coverImage) : undefined;
  const { left, right } = splitMonogramLetters(monogram, brideHeading, groomHeading);
  const kickerText = resolvedCover.label?.trim() || "THE WEDDING OF";
  const ctaText = resolvedCover.openHint?.trim() || "Ketuk segel untuk membuka";

  const rootAnimate = isEditorMode
    ? undefined
    : reduceMotion
      ? { opacity: isEntering ? 0 : 1 }
      : {
          clipPath: isEntering
            ? `circle(0% at ${IRIS_ORIGIN})`
            : `circle(150% at ${IRIS_ORIGIN})`,
        };

  const guestGreetingBlock = showGuestName ? (
    <div className="min-w-0 max-w-full">
      <p
        style={secondaryTextStyle}
        className="text-[11px] font-body italic text-[#585046] [overflow-wrap:anywhere]"
      >
        {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
      </p>
      <p
        style={secondaryTextStyle}
        className="mt-0.5 font-display text-base sm:text-lg text-[#151311] capitalize border-b border-[#8b6b38]/40 inline-block pb-0.5 [overflow-wrap:anywhere]"
      >
        {props.guestName}
      </p>
    </div>
  ) : null;

  const openTriggerButton = (variant: "ink" | "champagne-outline" | "ivory-outline" = "ink") => (
    <div className="pt-1 flex flex-col items-start sm:items-start gap-1.5 max-w-full">
      <AnimatePlateButton
        data-kn-role="signature-open-btn"
        ariaLabel={isEditorMode ? "Pilih sampul undangan" : "Buka undangan"}
        label={ctaText}
        variant={variant}
        disableMotion={disableMotion || isEntering}
        leadingVisual={
          <MiniMonogramSealBadge
            monogram={monogram}
            brideHeading={brideHeading}
            groomHeading={groomHeading}
            tone={variant === "champagne-outline" ? "dark" : "light"}
          />
        }
        onClick={(e) => {
          if (isEditorMode) {
            e.stopPropagation();
          }
          handleEnter();
        }}
        className="max-w-full"
      />
    </div>
  );

  // Direction A — Centered Monogram Seal Composition
  const centeredComposition = (
    <div
      data-inv-cover-layout="centered"
      data-kn-role="signature-cover-stage"
      className="relative flex-1 w-full cs2-surface-vellum px-4 sm:px-8 py-6 sm:py-10 pt-[calc(var(--kn-preview-header-h,0px)+1.5rem)] pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center justify-center text-center"
    >
      {showCornerFrame ? (
        <SignatureV2EngravedCorners
          tone="champagne"
          insetClassName="inset-3 sm:inset-6"
          sizeClassName="w-8 h-8 sm:w-11 sm:h-11"
        />
      ) : null}
      <div
        aria-hidden="true"
        className="cs2-edge-orn pointer-events-none hidden sm:block absolute left-3 top-1/4 opacity-45 z-[2]"
      >
        <SignatureV2JasmineBranch className="w-24 md:w-32" />
      </div>
      <div
        aria-hidden="true"
        className="cs2-edge-orn pointer-events-none hidden sm:block absolute right-3 bottom-1/4 opacity-45 z-[2]"
      >
        <SignatureV2ScrollSpray className="w-24 md:w-32" />
      </div>

      <div className="relative z-10 max-w-xl w-full flex flex-col items-center gap-3 sm:gap-4 min-w-0">
        {showMonogram ? (
          <div data-inv-cover-monogram="true">
            <GsapMonogramEngraving
              monogram={monogram}
              brideHeading={brideHeading}
              groomHeading={groomHeading}
              tone="ink-on-ivory"
              size="md"
              disableMotion={disableMotion}
            />
          </div>
        ) : null}

        <p style={secondaryTextStyle} className="cs2-eyebrow [overflow-wrap:anywhere]">
          {kickerText}
        </p>

        <CoutureSplitHeadline
          as="h1"
          splitBy="words,lines"
          mode="masked-reveal"
          disableMotion={disableMotion}
          data-kn-role="signature-cover-title"
          style={headingFontStyle}
          className="cs2-cover-title font-display cs2-heading-balance text-[clamp(2rem,6vw,3.85rem)] leading-[1.06] font-normal text-[#151311] tracking-[-0.025em] [overflow-wrap:anywhere]"
        >
          {brideHeading}{" "}
          <span className="italic font-light text-[#6e5329]">&amp;</span>{" "}
          {groomHeading}
        </CoutureSplitHeadline>

        {showFlourish ? (
          <SignatureV2EngravedDivider tone="champagne" className="max-w-xs" />
        ) : null}

        <div className="hidden min-[380px]:block w-36 sm:w-44 aspect-[4/3]">
          <AtelierMaskFrame
            maskShape="chamfer-oct"
            disableMotion={disableMotion}
            className="w-full h-full border border-[#8b6b38]/40 bg-[#e5dac5]"
          >
            <div className="relative w-full h-full" style={isCustomPhoto ? mediaCss.containerStyle : undefined}>
              {isCustomPhoto ? (
                <Image
                  src={coverImage}
                  alt={`${brideHeading} & ${groomHeading}`}
                  fill
                  priority
                  unoptimized={unoptimized}
                  style={mediaCss.imgStyle}
                  className="object-cover object-top cs2-image-filter"
                  sizes="190px"
                  placeholder={blurUrl ? "blur" : "empty"}
                  blurDataURL={blurUrl}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center cs2-surface-vellum-warm p-3">
                  <SignatureV2CrestWreath className="w-24 sm:w-28 opacity-85" />
                </div>
              )}
            </div>
          </AtelierMaskFrame>
        </div>

        {displayDate ? (
          <p
            style={secondaryTextStyle}
            className="cs2-eyebrow text-[#4f4840] cs2-tabular [overflow-wrap:anywhere]"
          >
            {displayDate}
          </p>
        ) : null}

        {guestGreetingBlock ? (
          <div className="flex flex-col items-center text-center">{guestGreetingBlock}</div>
        ) : null}

        <div className="flex justify-center">{openTriggerButton("ink")}</div>
      </div>
    </div>
  );

  // Direction C — Engraved Obsidian Matte Invitation Plate
  const editorialComposition = (
    <div
      data-inv-cover-layout="editorial"
      data-kn-role="signature-cover-stage"
      className="relative flex-1 w-full cs2-surface-ink p-3 sm:p-6 lg:p-10 pt-[calc(var(--kn-preview-header-h,0px)+1rem)] pb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center justify-center"
    >
      <div className="relative w-full max-w-4xl cs2-surface-vellum border border-[#d2b47c]/55 p-5 sm:p-9 lg:p-12 shadow-[0_32px_72px_-24px_rgba(0,0,0,0.65)]">
        {showCornerFrame ? (
          <SignatureV2EngravedCorners
            tone="ink"
            insetClassName="inset-2.5 sm:inset-5"
            sizeClassName="w-7 h-7 sm:w-10 sm:h-10"
          />
        ) : null}

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-5 sm:gap-8 items-center">
          <div className="hidden sm:flex flex-col items-center gap-3">
            <AtelierMaskFrame
              maskShape="oval-medallion"
              interactiveSheen
              disableMotion={disableMotion}
              className="w-44 md:w-56 aspect-[3/4] border border-[#151311]/25 bg-[#e5dac5]"
            >
              <div className="relative w-full h-full" style={isCustomPhoto ? mediaCss.containerStyle : undefined}>
                {isCustomPhoto ? (
                  <Image
                    src={coverImage}
                    alt={`${brideHeading} & ${groomHeading}`}
                    fill
                    priority
                    unoptimized={unoptimized}
                    style={mediaCss.imgStyle}
                    className="object-cover object-top cs2-image-filter"
                    sizes="(max-width: 768px) 200px, 260px"
                    placeholder={blurUrl ? "blur" : "empty"}
                    blurDataURL={blurUrl}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center cs2-surface-vellum-warm p-4">
                    <SignatureV2CrestWreath className="w-32 md:w-36 opacity-85" />
                  </div>
                )}
              </div>
            </AtelierMaskFrame>
          </div>

          <div className="flex flex-col items-center md:items-start text-center md:text-left gap-3 sm:gap-4 min-w-0">
            {showMonogram ? (
              <div data-inv-cover-monogram="true" className="flex items-center gap-3">
                <GsapMonogramEngraving
                  monogram={monogram}
                  brideHeading={brideHeading}
                  groomHeading={groomHeading}
                  tone="ink-on-ivory"
                  size="sm"
                  disableMotion={disableMotion}
                />
                <span className="cs2-eyebrow [overflow-wrap:anywhere]">{kickerText}</span>
              </div>
            ) : (
              <p style={secondaryTextStyle} className="cs2-eyebrow [overflow-wrap:anywhere]">
                {kickerText}
              </p>
            )}

            <CoutureSplitHeadline
              as="h1"
              splitBy="words,lines"
              mode="masked-reveal"
              disableMotion={disableMotion}
              data-kn-role="signature-cover-title"
              style={headingFontStyle}
              className="cs2-cover-title font-display cs2-heading-balance text-[clamp(2rem,5.2vw,3.55rem)] leading-[1.06] font-normal text-[#151311] tracking-[-0.025em] [overflow-wrap:anywhere]"
            >
              {brideHeading}{" "}
              <span className="italic font-light text-[#6e5329]">&amp;</span>{" "}
              {groomHeading}
            </CoutureSplitHeadline>

            {showFlourish ? (
              <div className="w-full max-w-[14rem]">
                <SignatureV2EngravedDivider tone="ink" />
              </div>
            ) : null}

            {displayDate ? (
              <p
                style={secondaryTextStyle}
                className="cs2-eyebrow text-[#4f4840] cs2-tabular [overflow-wrap:anywhere]"
              >
                {displayDate}
              </p>
            ) : null}

            {guestGreetingBlock}
            {openTriggerButton("ink")}
          </div>
        </div>
      </div>
    </div>
  );

  // Direction B (Default — Asymmetric Couture Editorial + Obsidian Spine + Guilloche Monogram)
  const asymmetricComposition = (
    <div
      data-inv-cover-layout="asymmetric"
      data-kn-role="signature-cover-stage"
      className="relative flex-1 w-full cs2-surface-vellum cs2-cover-shell min-h-full pt-[var(--kn-preview-header-h,0px)]"
    >
      {/* Left Ink Atelier Spine (Desktop >= 1024px) */}
      <aside
        aria-hidden="true"
        className="cs2-desktop-only hidden lg:flex flex-col items-center justify-between py-9 bg-[#151311] text-[#d2b47c] border-r border-[#d2b47c]/25"
      >
        <span className="text-[10px] tracking-[0.34em] uppercase font-display">
          {left}·{right}
        </span>
        <span className="text-[9px] tracking-[0.32em] uppercase [writing-mode:vertical-rl] rotate-180 text-[#cbb48c]/85">
          Classic Signature · Atelier Monogramme
        </span>
        <span className="w-2 h-2 rotate-45 border border-[#d2b47c]/75" />
      </aside>

      {/* Main Typographic Field */}
      <div className="relative flex flex-col justify-between px-4 sm:px-8 lg:px-14 py-5 sm:py-9 lg:py-12 pb-[max(1.25rem,env(safe-area-inset-bottom))] min-w-0">
        {showCornerFrame ? (
          <SignatureV2EngravedCorners
            tone="champagne"
            insetClassName="inset-2.5 sm:inset-5"
            sizeClassName="w-6 h-6 sm:w-9 sm:h-9"
          />
        ) : null}

        {/* Watermarked Didone Cipher Background */}
        {showMonogram ? (
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-4 sm:right-8 top-4 sm:top-8 font-display text-[5.5rem] sm:text-[9.5rem] lg:text-[12rem] leading-none tracking-[-0.06em] text-[#8b6b38]/[0.075]"
          >
            {left}
            {right}
          </span>
        ) : null}

        {/* Top Header Row: Engraved Guilloche Crest + Compact Mobile Thumbnail on small viewports */}
        <div className="relative z-10 flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            {showMonogram ? (
              <div data-inv-cover-monogram="true" className="shrink-0">
                <GsapMonogramEngraving
                  monogram={monogram}
                  brideHeading={brideHeading}
                  groomHeading={groomHeading}
                  tone="ink-on-ivory"
                  size="sm"
                  disableMotion={disableMotion}
                />
              </div>
            ) : null}
            <div className="min-w-0">
              <p
                style={secondaryTextStyle}
                className="cs2-eyebrow [overflow-wrap:anywhere]"
              >
                {kickerText}
              </p>
              {displayDate ? (
                <p
                  style={secondaryTextStyle}
                  className="mt-1 text-xs font-body text-[#4f4840] tracking-[0.14em] uppercase cs2-tabular [overflow-wrap:anywhere]"
                >
                  {displayDate}
                </p>
              ) : null}
            </div>
          </div>

          {/* Mobile/Tablet Inset Portrait Thumbnail (visible on 360px..1023px, hidden below 360px to guarantee CTA fits above 568px fold!) */}
          <div className="hidden min-[360px]:block lg:hidden w-[72px] sm:w-[104px] aspect-[3/4] shrink-0">
            <AtelierMaskFrame
              maskShape="tall-aperture"
              disableMotion={disableMotion}
              className="w-full h-full border border-[#8b6b38]/40 bg-[#e5dac5]"
            >
              <div className="relative w-full h-full" style={isCustomPhoto ? mediaCss.containerStyle : undefined}>
                {isCustomPhoto ? (
                  <Image
                    src={coverImage}
                    alt={`${brideHeading} & ${groomHeading}`}
                    fill
                    priority
                    unoptimized={unoptimized}
                    style={mediaCss.imgStyle}
                    className="object-cover object-top cs2-image-filter"
                    sizes="110px"
                    placeholder={blurUrl ? "blur" : "empty"}
                    blurDataURL={blurUrl}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center cs2-surface-vellum-warm p-2">
                    <SignatureV2CrestWreath className="w-16 opacity-85" />
                  </div>
                )}
              </div>
            </AtelierMaskFrame>
          </div>
        </div>

        {/* Center-Lower Typographic Couple Headline */}
        <div className="relative z-10 my-auto py-3 sm:py-5 min-w-0">
          <div className="max-w-xl space-y-2.5 sm:space-y-3.5 min-w-0">
            <CoutureSplitHeadline
              as="h1"
              splitBy="words,lines"
              mode="masked-reveal"
              disableMotion={disableMotion}
              data-kn-role="signature-cover-title"
              style={headingFontStyle}
              className="cs2-cover-title font-display cs2-heading-balance text-[clamp(2.15rem,6.4vw,4.35rem)] leading-[1.03] font-normal text-[#151311] tracking-[-0.028em] [overflow-wrap:anywhere]"
            >
              {brideHeading}
              <span
                data-kn-role="signature-cover-ampersand"
                className="block font-display italic font-light text-[0.58em] text-[#6e5329] my-0.5 sm:my-1"
              >
                &amp;
              </span>
              {groomHeading}
            </CoutureSplitHeadline>

            {showFlourish ? (
              <div className="max-w-[13rem]">
                <SignatureV2EngravedDivider tone="ink" />
              </div>
            ) : null}
          </div>
        </div>

        {/* Bottom Slip: Guest Addressing + Monogram Seal Plate CTA */}
        <div className="relative z-10 flex flex-col gap-3 pt-2 border-t border-[#8b6b38]/25 min-w-0">
          {guestGreetingBlock}
          {openTriggerButton("ink")}
        </div>
      </div>

      {/* Right Atelier Chamfered Portrait Plate (Desktop >= 1024px) */}
      <div className="cs2-desktop-only hidden lg:flex items-center justify-center p-10 xl:p-14 bg-[#efe6d5] border-l border-[#8b6b38]/22">
        <div className="w-full max-w-[360px] space-y-3">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.26em] text-[#6e5329] font-body">
            <span>Monogram Edition</span>
            <span className="cs2-tabular">No. {left}{right}-02</span>
          </div>
          <AtelierMaskFrame
            maskShape="tall-aperture"
            interactiveSheen
            disableMotion={disableMotion}
            className="w-full aspect-[3/4] border border-[#151311]/25 bg-[#e5dac5] shadow-[0_24px_60px_-28px_rgba(21,19,17,0.34)]"
          >
            <div className="relative w-full h-full" style={isCustomPhoto ? mediaCss.containerStyle : undefined}>
              {isCustomPhoto ? (
                <Image
                  src={coverImage}
                  alt={`Potret ${brideHeading} & ${groomHeading}`}
                  fill
                  priority
                  unoptimized={unoptimized}
                  style={mediaCss.imgStyle}
                  className="object-cover object-top cs2-image-filter"
                  sizes="380px"
                  placeholder={blurUrl ? "blur" : "empty"}
                  blurDataURL={blurUrl}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center cs2-surface-vellum-warm gap-4 p-6">
                  <SignatureV2CrestWreath className="w-44 opacity-90" />
                  <SignatureV2EngravedDivider tone="champagne" className="max-w-[160px]" />
                </div>
              )}
            </div>
          </AtelierMaskFrame>
          <p className="text-[11px] font-body italic text-[#585046] text-right">
            Edisi Surat Undangan · {brideHeading} &amp; {groomHeading}
          </p>
        </div>
      </div>
    </div>
  );

  const selectedStage =
    layoutVariant === "centered"
      ? centeredComposition
      : layoutVariant === "editorial"
        ? editorialComposition
        : asymmetricComposition;

  if (isEditorMode) {
    return (
      <div
        data-inv-cover=""
        data-inv-cover-editor="true"
        data-kn-template-component="signature-opening"
        data-inv-render-mode="editor"
        onClick={() => props.onSelectInEditor?.()}
        className={`group relative w-full min-h-[680px] md:min-h-[760px] flex flex-col overflow-hidden bg-[#f7f1e6] cursor-pointer transition-shadow ${
          props.isSelectedInEditor
            ? "ring-2 ring-[#9f7e48] ring-inset z-[2]"
            : "hover:ring-1 hover:ring-[#9f7e48]/60 hover:ring-inset"
        }`}
      >
        <div
          data-editor-quickbar=""
          className={`absolute top-2 left-2 right-2 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none transition-opacity ${
            props.isSelectedInEditor ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 font-body text-[10px] uppercase tracking-[0.14em] pointer-events-auto shadow-xs ${
              props.isSelectedInEditor
                ? "bg-[#151311] text-[#f7f1e6]"
                : "bg-[#fcf8f0] text-[#151311] border border-[#8b6b38]/40"
            }`}
          >
            Sampul · Classic Signature v2
          </span>
        </div>
        {selectedStage}
      </div>
    );
  }

  return (
    <motion.div
      data-inv-cover=""
      data-kn-template-component="signature-opening"
      data-inv-render-mode={resolvedRenderMode}
      initial={reduceMotion ? { opacity: 1 } : { clipPath: `circle(150% at ${IRIS_ORIGIN})` }}
      animate={rootAnimate}
      transition={{ duration: reduceMotion ? 0.35 : 0.9, ease: [0.76, 0, 0.24, 1] }}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto overflow-x-hidden bg-[#f7f1e6]"
    >
      {selectedStage}
    </motion.div>
  );
}
