"use client";

import Image from "next/image";
import { motion } from "motion/react";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  GardenDriedPetalScatter,
  GardenFernSpray,
  GardenSpecimenBranch,
  GardenStemTick,
  GardenWildflowerStem,
} from "./GardenMotifs";

function extractYear(displayDate: string): string {
  const m = displayDate.match(/\b(19|20)\d{2}\b/);
  return m ? m[0] : "EDITION";
}

export function GardenOpening(props: TemplateOpeningProps) {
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
  const yearLabel = extractYear(displayDate || "");
  const issueLabel = resolvedCover.label?.trim() || "Herbarium Undangan";
  const isCentered = layoutVariant === "centered";
  const isEditorial = layoutVariant === "editorial";

  const shellClasses = isEditorMode
    ? `group relative w-full min-h-[700px] md:min-h-[780px] overflow-x-clip gd-paper-surface text-[var(--gd-ink)] flex flex-col justify-center cursor-pointer transition-shadow ${
        props.isSelectedInEditor
          ? "ring-2 ring-[var(--gd-accent)] ring-inset z-[2]"
          : "hover:ring-1 hover:ring-[var(--gd-accent-decor)]/60 hover:ring-inset"
      }`
    : `fixed inset-0 z-50 overflow-y-auto overflow-x-hidden w-full min-h-[100svh] gd-paper-surface text-[var(--gd-ink)] flex flex-col items-stretch transition-opacity duration-500 ${
        isEntering ? "opacity-0 pointer-events-none" : "opacity-100"
      }`;

  return (
    <div
      data-inv-cover=""
      data-kn-template-component="garden-opening"
      data-kn-role="garden-opening-cover"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
      className={shellClasses}
    >
      {/* Asymmetrical botanical specimens anchored organically away from copy */}
      {showCornerFrame && (
        <>
          <GardenFernSpray
            className="hidden md:block gd-edge-orn absolute -bottom-16 -left-24 w-[210px] lg:w-[250px] h-auto opacity-[0.18] -rotate-6 z-0"
            sway={!disableAnim}
          />
          <GardenWildflowerStem
            className="hidden lg:block gd-edge-orn absolute top-14 -right-6 w-[112px] h-auto opacity-[0.26] rotate-[12deg] z-0"
            sway={!disableAnim}
          />
          <GardenDriedPetalScatter
            className="hidden lg:block gd-edge-orn absolute bottom-10 left-[38%] w-[165px] h-auto opacity-[0.38] -rotate-6 z-0"
            drift={!disableAnim}
          />
        </>
      )}

      <motion.div
        data-inv-cover-layout={layoutVariant}
        data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
        initial={disableAnim ? false : { opacity: 1, y: 12 }}
        animate={
          isEntering && !disableAnim
            ? { opacity: 0, y: -14 }
            : { opacity: 1, y: 0 }
        }
        transition={
          disableAnim
            ? { duration: 0 }
            : { duration: 0.72, ease: [0.24, 0.86, 0.32, 1] }
        }
        className="relative z-10 my-auto w-full gd-container gd-cover-shell"
      >
        {/* Top Herbarium Specimen Header Bar */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--gd-rule)] pb-3 mb-7 sm:mb-10">
          <span className="gd-mono text-[10px] sm:text-[11px] text-[var(--gd-muted)] truncate">
            {issueLabel}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            {showMonogram && (
              <span className="gd-mono text-[10px] sm:text-[11px] text-[var(--gd-accent)] font-medium">
                {monogram}
              </span>
            )}
            <span className="gd-mono text-[10px] text-[var(--gd-muted)] whitespace-nowrap">
              <span className="hidden sm:inline">No. 01 &middot; </span>
              {yearLabel}
            </span>
          </div>
        </header>

        {isCentered ? (
          <div className="max-w-xl mx-auto text-center space-y-6">
            <div className="relative mx-auto w-[min(14.5rem,64vw)] sm:w-[17rem]">
              <div className="gd-arch-organic relative w-full aspect-[3/4]">
                {coverImage ? (
                  <Image
                    src={coverImage}
                    alt={`${brideHeading} dan ${groomHeading}`}
                    fill
                    priority
                    unoptimized={shouldUseUnoptimizedImage(coverImage)}
                    style={mediaCss.imgStyle}
                    className="object-cover object-top gd-photo-botanical"
                    sizes="(max-width: 640px) 68vw, 300px"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 gd-paper-alt">
                    <GardenSpecimenBranch className="w-32 h-auto opacity-90" sway={!disableAnim} priority />
                    <span className="gd-mono text-[10px] text-[var(--gd-muted)] mt-2">
                      Spec. {monogram}
                    </span>
                  </div>
                )}
              </div>
              {showFlourish && (
                <>
                  <GardenWildflowerStem
                    className="hidden sm:block gd-edge-orn absolute -left-11 -top-3 w-18 sm:w-22 h-auto opacity-85 -rotate-[14deg] z-10"
                    sway={!disableAnim}
                  />
                  <GardenSpecimenBranch
                    className="absolute -right-5 sm:-right-12 -bottom-4 w-22 sm:w-30 h-auto z-10"
                    sway={!disableAnim}
                    priority
                  />
                </>
              )}
            </div>

            <div className="space-y-2.5">
              <h1
                className="gd-display gd-cover-title text-[clamp(2.35rem,7vw,4.25rem)] leading-[1.03] text-[var(--gd-ink)]"
                style={headingFontStyle}
              >
                {brideHeading}{" "}
                <span className="gd-display-italic text-[var(--gd-accent)]">&amp;</span>{" "}
                {groomHeading}
              </h1>
              {displayDate && (
                <p className="gd-mono text-[11px] text-[var(--gd-ink-soft)]" style={secondaryTextStyle}>
                  {displayDate}
                </p>
              )}
            </div>

            {showGuestName && (
              <div className="border-y border-[var(--gd-rule)] py-3 px-4 max-w-sm mx-auto space-y-0.5">
                <p className="gd-mono text-[10px] text-[var(--gd-muted)]">
                  {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
                </p>
                <p className="gd-display text-lg text-[var(--gd-ink)] break-words">
                  {props.guestName}
                </p>
              </div>
            )}

            <div className="pt-1 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  if (isEditorMode) {
                    e.stopPropagation();
                    props.onSelectInEditor?.();
                    return;
                  }
                  handleEnter();
                }}
                aria-label="Buka undangan"
                className="gd-btn-primary"
              >
                Buka Undangan
              </button>
              <p className="gd-body text-xs italic text-[var(--gd-muted)]" style={secondaryTextStyle}>
                {resolvedCover.openHint ?? "Ketuk untuk membuka lembaran undangan"}
              </p>
            </div>
          </div>
        ) : isEditorial ? (
          <div className="space-y-7">
            <div className="space-y-3">
              {showFlourish && <GardenStemTick className="w-12 h-auto opacity-85" />}
              <h1
                className="gd-display gd-cover-title text-[clamp(2.5rem,7.5vw,5.4rem)] leading-[0.98] text-[var(--gd-ink)]"
                style={headingFontStyle}
              >
                {brideHeading}{" "}
                <span className="gd-display-italic text-[var(--gd-accent)]">&amp;</span>{" "}
                {groomHeading}
              </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1.35fr_0.65fr] gap-6 md:gap-10 items-end">
              <div className="relative">
                <div className="gd-arch-bevel relative w-full aspect-[16/10]">
                  {coverImage ? (
                    <Image
                      src={coverImage}
                      alt={`${brideHeading} dan ${groomHeading}`}
                      fill
                      priority
                      unoptimized={shouldUseUnoptimizedImage(coverImage)}
                      style={mediaCss.imgStyle}
                      className="object-cover object-top gd-photo-botanical"
                      sizes="(max-width: 768px) 100vw, 65vw"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center gd-paper-alt">
                      <GardenSpecimenBranch className="h-[85%] w-auto" sway={!disableAnim} priority />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-5 border-t md:border-t-0 md:border-l border-[var(--gd-rule)] pt-4 md:pt-0 md:pl-7">
                {displayDate && (
                  <div className="space-y-1">
                    <span className="gd-mono text-[10px] text-[var(--gd-muted)] block">
                      Tanggal Koleksi
                    </span>
                    <p className="gd-display text-lg text-[var(--gd-ink)]">{displayDate}</p>
                  </div>
                )}
                {showGuestName && (
                  <div className="space-y-0.5">
                    <span className="gd-mono text-[10px] text-[var(--gd-muted)] block">
                      {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
                    </span>
                    <p className="gd-body text-base font-semibold text-[var(--gd-ink)] break-words">
                      {props.guestName}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    if (isEditorMode) {
                      e.stopPropagation();
                      props.onSelectInEditor?.();
                      return;
                    }
                    handleEnter();
                  }}
                  aria-label="Buka undangan"
                  className="gd-btn-primary w-full"
                >
                  Buka Undangan
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Default Asymmetric Botanical Herbarium Opening */
          <div className="gd-cover-grid">
            {/* Left Open Negative Space & Specimen Typography */}
            <div className="space-y-6 sm:space-y-8 min-w-0 order-2 md:order-1">
              <div className="space-y-3 sm:space-y-4">
                {showFlourish && (
                  <div className="flex items-center gap-2.5">
                    <GardenStemTick className="w-11 h-auto opacity-85 shrink-0" />
                    <span className="gd-mono text-[10px] text-[var(--gd-accent)]">
                      Plate 00 &mdash; Specimen Undangan
                    </span>
                  </div>
                )}

                <h1
                  data-kn-role="garden-cover-title"
                  className="gd-display gd-cover-title text-[clamp(2.45rem,6.4vw,4.85rem)] leading-[1.02] text-[var(--gd-ink)]"
                  style={headingFontStyle}
                >
                  <span className="block">{brideHeading}</span>
                  <span className="gd-display-italic text-[0.7em] font-normal text-[var(--gd-accent)] block my-0.5 sm:my-1">
                    &amp;
                  </span>
                  <span className="block">{groomHeading}</span>
                </h1>

                {displayDate && (
                  <div className="pt-1 flex items-center gap-3">
                    <span className="h-px w-8 bg-[var(--gd-accent-decor)]" aria-hidden="true" />
                    <p
                      className="gd-mono text-[11px] text-[var(--gd-ink-soft)]"
                      style={secondaryTextStyle}
                    >
                      {displayDate}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-5 max-w-md pt-2 border-t border-[var(--gd-rule)]">
                {showGuestName && (
                  <div className="space-y-1">
                    <p className="gd-mono text-[10px] text-[var(--gd-muted)]">
                      {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
                    </p>
                    <p className="gd-display text-lg sm:text-xl text-[var(--gd-ink)] break-words">
                      {props.guestName}
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      if (isEditorMode) {
                        e.stopPropagation();
                        props.onSelectInEditor?.();
                        return;
                      }
                      handleEnter();
                    }}
                    aria-label="Buka undangan"
                    className="gd-btn-primary w-full sm:w-auto"
                  >
                    Buka Undangan
                  </button>
                  <p
                    className="gd-body text-xs italic text-[var(--gd-muted)]"
                    style={secondaryTextStyle}
                  >
                    {resolvedCover.openHint ?? "Ketuk untuk membuka undangan"}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Asymmetric Herbarium Arch + Overlapping Botanical Specimen Branch */}
            <figure className="relative order-1 md:order-2 flex flex-col items-center md:items-end">
              <div className="relative w-[min(12.5rem,60vw)] sm:w-[min(22rem,70vw)] md:w-full md:max-w-[23.5rem]">
                <div className="gd-arch-organic relative w-full aspect-[4/5]">
                  {coverImage ? (
                    <Image
                      src={coverImage}
                      alt={`${brideHeading} dan ${groomHeading}`}
                      fill
                      priority
                      unoptimized={shouldUseUnoptimizedImage(coverImage)}
                      style={mediaCss.imgStyle}
                      className="object-cover object-top gd-photo-botanical"
                      sizes="(max-width: 640px) 72vw, (max-width: 1024px) 44vw, 390px"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 gd-paper-alt text-center">
                      <GardenSpecimenBranch
                        className="w-[72%] h-auto opacity-95"
                        sway={!disableAnim}
                        priority
                      />
                      <span className="gd-mono text-[10px] text-[var(--gd-muted)] mt-2">
                        Herbarium &middot; {monogram}
                      </span>
                    </div>
                  )}
                </div>

                {/* Layered wildflower + watercolor olive & chamomile branch framing the arch */}
                {showFlourish && coverImage && (
                  <>
                    <GardenWildflowerStem
                      className="hidden md:block gd-edge-orn absolute -left-12 -top-6 w-22 lg:w-24 h-auto opacity-85 -rotate-[12deg] z-10"
                      sway={!disableAnim}
                    />
                    <GardenSpecimenBranch
                      className="absolute -right-4 sm:-right-12 -bottom-4 sm:-bottom-9 w-20 sm:w-30 md:w-36 h-auto z-10"
                      sway={!disableAnim}
                      priority
                    />
                  </>
                )}
              </div>

              <figcaption className="mt-3 sm:mt-4 w-[min(12.5rem,60vw)] sm:w-[min(22rem,70vw)] md:w-full md:max-w-[23.5rem] flex items-center justify-between gap-2 border-b border-[var(--gd-rule-soft)] pb-1.5 gd-mono text-[9px] sm:text-[10px] text-[var(--gd-muted)]">
                <span>Fig. 00 &middot; Specimen</span>
                <span>{showMonogram ? monogram : yearLabel}</span>
              </figcaption>
            </figure>
          </div>
        )}
      </motion.div>
    </div>
  );
}
