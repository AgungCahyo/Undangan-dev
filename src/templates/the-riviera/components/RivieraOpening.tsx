"use client";

import Image from "next/image";
import { motion } from "motion/react";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  RivieraAmalfiVilla,
  RivieraCitrusBlossom,
  RivieraLemonBranch,
  RivieraMajolicaCorner,
  RivieraMajolicaRibbon,
  RivieraPostmarkStamp,
  RivieraSunEmblem,
  RivieraWaveRule,
} from "./RivieraMotifs";

function extractYear(displayDate: string): string {
  const match = displayDate.match(/\b(19|20)\d{2}\b/);
  return match ? match[0] : "COSTIERA";
}

export function RivieraOpening(props: TemplateOpeningProps) {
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
  const issueLabel = resolvedCover.label?.trim() || "Edizione Amalfi";
  const isCentered = layoutVariant === "centered";
  const isEditorial = layoutVariant === "editorial";

  const shellClasses = isEditorMode
    ? `group relative w-full min-h-[700px] md:min-h-[780px] overflow-x-clip rv-surface-limestone text-[var(--rv-ink)] flex flex-col justify-between cursor-pointer transition-shadow ${
        props.isSelectedInEditor
          ? "ring-2 ring-[var(--rv-sea-deep)] ring-inset z-[2]"
          : "hover:ring-1 hover:ring-[var(--rv-sea)]/60 hover:ring-inset"
      }`
    : `fixed inset-0 z-50 overflow-y-auto overflow-x-hidden w-full min-h-[100svh] rv-surface-limestone text-[var(--rv-ink)] flex flex-col justify-between transition-opacity duration-500 ${
        isEntering ? "opacity-0 pointer-events-none" : "opacity-100"
      }`;

  return (
    <div
      data-inv-cover=""
      data-kn-template-component="riviera-opening"
      data-kn-role="riviera-opening-cover"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
      className={shellClasses}
    >
      {/* Top Italian majolica tile hairline anchoring sunlit limestone canvas */}
      <RivieraMajolicaRibbon />

      {/* Outer Vietri ceramic corner inlays framing the sunlit limestone canvas cleanly away from copy */}
      {showCornerFrame && (
        <>
          <RivieraMajolicaCorner
            priority
            className="hidden lg:block rv-edge-orn absolute left-5 top-[calc(var(--kn-preview-header-h,0px)+1.5rem)] w-22 h-22 opacity-50 z-0"
          />
          <RivieraMajolicaCorner
            flip="xy"
            className="hidden lg:block rv-edge-orn absolute right-5 bottom-8 w-22 h-22 opacity-45 z-0"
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
            : { duration: 0.72, ease: [0.22, 0.92, 0.3, 1] }
        }
        className="relative z-10 my-auto w-full rv-container rv-cover-shell"
      >

        {/* Top Destination Airmail Dispatch Header */}
        <header className="relative z-10 flex items-center justify-between gap-3 border-b border-[var(--rv-rule)] pb-3 mb-7 sm:mb-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="inline-block h-2 w-2 bg-[var(--rv-terra)] shrink-0"
              aria-hidden="true"
            />
            <span className="rv-mono text-[10px] sm:text-[11px] text-[var(--rv-sea-deep)] font-medium truncate">
              {issueLabel}
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            {showMonogram && (
              <span className="rv-mono text-[10px] sm:text-[11px] text-[var(--rv-terra)] font-medium">
                {monogram}
              </span>
            )}
            <span className="rv-mono text-[10px] text-[var(--rv-muted)] rv-num whitespace-nowrap">
              <span className="hidden sm:inline">Carta Postale &middot; </span>
              {yearLabel}
            </span>
          </div>
        </header>

        {isCentered ? (
          <div className="relative z-10 max-w-xl mx-auto text-center space-y-6">
            {showFlourish && (
              <RivieraSunEmblem
                className="w-24 sm:w-28 h-auto mx-auto -mb-2"
                priority
                drift={!disableAnim}
              />
            )}

            <div className="relative mx-auto w-[min(15.5rem,68vw)] sm:w-[18rem]">
              {showFlourish && (
                <RivieraCitrusBlossom
                  className="hidden sm:block rv-edge-orn absolute -left-14 top-3 w-24 h-auto opacity-90 z-20"
                  sway={!disableAnim}
                />
              )}
              <div className="rv-stamp-mat">
                <div className="rv-arch-frame relative w-full aspect-[3/4]">
                  {coverImage ? (
                    <Image
                      src={coverImage}
                      alt={`${brideHeading} dan ${groomHeading}`}
                      fill
                      priority
                      unoptimized={shouldUseUnoptimizedImage(coverImage)}
                      style={mediaCss.imgStyle}
                      className="object-cover object-top rv-photo-sunlit"
                      sizes="(max-width: 640px) 70vw, 310px"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-4 rv-surface-sand">
                      <RivieraAmalfiVilla className="w-full h-full opacity-90" priority />
                    </div>
                  )}
                </div>
              </div>
              {showCornerFrame && (
                <RivieraPostmarkStamp
                  label="POSTA"
                  subLabel={monogram}
                  className="hidden sm:block rv-edge-orn absolute -right-10 -top-6 w-24 h-24 opacity-75 rotate-12"
                />
              )}
            </div>

            <div className="space-y-2.5">
              <h1
                data-kn-role="riviera-cover-title"
                className="rv-display rv-cover-title text-[clamp(2.4rem,7vw,4.3rem)] leading-[1.03] text-[var(--rv-ink)]"
                style={headingFontStyle}
              >
                {brideHeading}{" "}
                <span className="italic text-[var(--rv-terra)] font-normal">&amp;</span>{" "}
                {groomHeading}
              </h1>
              {displayDate && (
                <p
                  className="rv-mono text-[11px] text-[var(--rv-ink-soft)] rv-num"
                  style={secondaryTextStyle}
                >
                  {displayDate}
                </p>
              )}
            </div>

            {showGuestName && (
              <div className="border-y border-[var(--rv-rule)] py-3 px-4 max-w-sm mx-auto space-y-0.5">
                <p className="rv-mono text-[10px] text-[var(--rv-muted)]">
                  {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
                </p>
                <p className="rv-display text-xl text-[var(--rv-ink)] break-words">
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
                className="rv-btn-primary"
              >
                Buka Undangan
              </button>
              <p className="rv-body text-xs italic text-[var(--rv-muted)]" style={secondaryTextStyle}>
                {resolvedCover.openHint ?? "Ketuk untuk membuka kartu perjalanan kami"}
              </p>
            </div>
          </div>
        ) : isEditorial ? (
          <div className="relative z-10 space-y-7">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2.5 min-w-0">
                {showFlourish && (
                  <RivieraWaveRule className="w-32 sm:w-36 h-auto opacity-85" />
                )}
                <h1
                  data-kn-role="riviera-cover-title"
                  className="rv-display rv-cover-title text-[clamp(2.5rem,7.4vw,5.4rem)] leading-[0.98] text-[var(--rv-ink)]"
                  style={headingFontStyle}
                >
                  {brideHeading}{" "}
                  <span className="italic text-[var(--rv-terra)] font-normal">&amp;</span>{" "}
                  {groomHeading}
                </h1>
              </div>
              {showCornerFrame && (
                <RivieraPostmarkStamp
                  label="DESTINAZIONE"
                  subLabel={yearLabel}
                  className="hidden md:block rv-edge-orn w-24 h-24 opacity-80 shrink-0"
                />
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1.35fr_0.65fr] gap-6 md:gap-10 items-end">
              <div className="relative rv-stamp-mat">
                <div className="rv-portal-frame relative w-full aspect-[16/10]">
                  {coverImage ? (
                    <Image
                      src={coverImage}
                      alt={`${brideHeading} dan ${groomHeading}`}
                      fill
                      priority
                      unoptimized={shouldUseUnoptimizedImage(coverImage)}
                      style={mediaCss.imgStyle}
                      className="object-cover object-top rv-photo-sunlit"
                      sizes="(max-width: 768px) 100vw, 65vw"
                    />
                  ) : (
                    <div className="absolute inset-0 rv-surface-sand">
                      <RivieraAmalfiVilla className="w-full h-full" priority />
                    </div>
                  )}
                </div>
                {showFlourish && (
                  <RivieraCitrusBlossom
                    className="hidden md:block rv-edge-orn absolute -right-10 -top-9 w-28 h-auto z-20"
                    sway={!disableAnim}
                  />
                )}
              </div>

              <div className="space-y-5 border-t md:border-t-0 md:border-l border-[var(--rv-rule)] pt-4 md:pt-0 md:pl-7">
                {displayDate && (
                  <div className="space-y-1">
                    <span className="rv-mono text-[10px] text-[var(--rv-muted)] block">
                      Tanggal Perayaan
                    </span>
                    <p className="rv-display text-xl text-[var(--rv-ink)] rv-num">
                      {displayDate}
                    </p>
                  </div>
                )}
                {showGuestName && (
                  <div className="space-y-0.5">
                    <span className="rv-mono text-[10px] text-[var(--rv-muted)] block">
                      {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
                    </span>
                    <p className="rv-body text-base font-medium text-[var(--rv-ink)] break-words">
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
                  className="rv-btn-primary w-full"
                >
                  Buka Undangan
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Default Asymmetric Amalfi Destination Poster & Postcard Mat */
          <div className="relative z-10 rv-cover-grid">
            {/* Left Sunlit Typographic Manifesto & Guest Boarding Block */}
            <div className="space-y-6 sm:space-y-7 min-w-0 order-2 md:order-1">
              <div className="space-y-3 sm:space-y-4">
                {showFlourish && (
                  <div className="flex items-center gap-3">
                    <RivieraWaveRule className="w-24 sm:w-28 h-auto shrink-0 opacity-85" />
                    <span className="rv-mono text-[10px] text-[var(--rv-terra)]">
                      Viaggio d&rsquo;Amore
                    </span>
                  </div>
                )}

                <h1
                  data-kn-role="riviera-cover-title"
                  className="rv-display rv-cover-title text-[clamp(2.45rem,6.5vw,4.95rem)] leading-[1.02] text-[var(--rv-ink)]"
                  style={headingFontStyle}
                >
                  <span className="block break-words">{brideHeading}</span>
                  <span className="italic text-[0.68em] font-normal text-[var(--rv-terra)] block my-0.5 sm:my-1">
                    &amp;
                  </span>
                  <span className="block break-words">{groomHeading}</span>
                </h1>

                {displayDate && (
                  <div className="pt-1 flex items-center gap-3">
                    <span className="h-px w-8 bg-[var(--rv-lemon)]" aria-hidden="true" />
                    <p
                      className="rv-mono text-[11px] text-[var(--rv-ink-soft)] rv-num"
                      style={secondaryTextStyle}
                    >
                      {displayDate}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-5 max-w-md pt-3 border-t border-[var(--rv-rule)]">
                {showGuestName && (
                  <div className="space-y-1">
                    <p className="rv-mono text-[10px] text-[var(--rv-muted)]">
                      {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
                    </p>
                    <p className="rv-display text-xl sm:text-2xl text-[var(--rv-ink)] break-words">
                      {props.guestName}
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pt-1">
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
                    className="rv-btn-primary w-full sm:w-auto whitespace-nowrap"
                  >
                    Buka Undangan
                  </button>
                  <p
                    className="rv-body text-xs italic text-[var(--rv-muted)]"
                    style={secondaryTextStyle}
                  >
                    {resolvedCover.openHint ?? "Ketuk untuk membuka undangan"}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Amalfi Limestone Arch framed asymmetrically by Citrus Blossom (top-right) & Lemon Branch (bottom-left) */}
            <figure className="relative order-1 md:order-2 flex flex-col items-center md:items-end">
              <div className="relative w-[min(14rem,66vw)] sm:w-[min(22rem,70vw)] md:w-full md:max-w-[24rem]">
                {showCornerFrame && (
                  <RivieraPostmarkStamp
                    label="RIVIERA"
                    subLabel={showMonogram ? monogram : yearLabel}
                    className="hidden sm:block rv-edge-orn absolute -left-10 -top-8 w-24 h-24 opacity-80 -rotate-12 z-20"
                  />
                )}

                {showFlourish && (
                  <RivieraCitrusBlossom
                    className="hidden sm:block rv-edge-orn absolute -right-12 -top-10 w-28 md:w-32 h-auto z-20 opacity-95"
                    sway={!disableAnim}
                    priority
                  />
                )}

                <div className="rv-stamp-mat">
                  <div className="rv-arch-frame relative w-full aspect-[4/5]">
                    {coverImage ? (
                      <Image
                        src={coverImage}
                        alt={`${brideHeading} dan ${groomHeading}`}
                        fill
                        priority
                        unoptimized={shouldUseUnoptimizedImage(coverImage)}
                        style={mediaCss.imgStyle}
                        className="object-cover object-top rv-photo-sunlit"
                        sizes="(max-width: 640px) 72vw, (max-width: 1024px) 44vw, 390px"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center rv-surface-sand">
                        <RivieraAmalfiVilla className="w-full h-full" priority />
                      </div>
                    )}
                  </div>
                </div>

                {showFlourish && (
                  <RivieraLemonBranch
                    className="absolute -left-5 sm:-left-11 -bottom-5 sm:-bottom-9 w-16 sm:w-28 md:w-32 h-auto z-20 -scale-x-100"
                    sway={!disableAnim}
                    priority
                  />
                )}
              </div>

              <figcaption className="mt-3.5 sm:mt-4 w-[min(14rem,66vw)] sm:w-[min(22rem,70vw)] md:w-full md:max-w-[24rem] flex items-center justify-between gap-2 border-b border-[var(--rv-rule-soft)] pb-1.5 rv-mono text-[9px] sm:text-[10px] text-[var(--rv-muted)]">
                <span>Cartolina &middot; Amalfi</span>
                <span>{showMonogram ? monogram : yearLabel}</span>
              </figcaption>
            </figure>
          </div>
        )}
      </motion.div>

      <RivieraMajolicaRibbon />
    </div>
  );
}
