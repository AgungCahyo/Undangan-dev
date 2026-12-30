"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  LetterBotanicalRose,
  LetterEnvelopeDivider,
  LetterInkFlourish,
  LetterPostageStamp,
  LetterPostmarkRing,
  LetterPressedPetals,
  LetterRoseBudSpray,
  LetterWaxSeal,
} from "./LetterMotifs";

function extractYear(displayDate: string): string {
  const match = displayDate.match(/\b(19|20)\d{2}\b/);
  return match ? match[0] : "CORRESPONDANCE";
}

export function LetterOpening(props: TemplateOpeningProps) {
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

  const [flapOpen, setFlapOpen] = useState(false);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const coverImage = resolvedCover.image?.trim() || "";
  const disableAnim = isEditorMode || Boolean(reduceMotion);
  const yearLabel = extractYear(displayDate || "");
  const issueLabel = resolvedCover.label?.trim() || "Surat Undangan Pribadi";
  const isCentered = layoutVariant === "centered";
  const isEditorial = layoutVariant === "editorial";

  const triggerEnvelopeOpen = () => {
    if (isEditorMode) {
      props.onSelectInEditor?.();
      return;
    }
    if (flapOpen || isEntering) return;
    if (disableAnim) {
      handleEnter();
      return;
    }
    setFlapOpen(true);
    openTimerRef.current = window.setTimeout(() => {
      handleEnter();
    }, 520);
  };

  const shellClasses = isEditorMode
    ? `group relative w-full min-h-[700px] md:min-h-[780px] overflow-x-clip lt-surface-cream text-[var(--lt-ink)] flex flex-col justify-between cursor-pointer transition-shadow ${
        props.isSelectedInEditor
          ? "ring-2 ring-[var(--lt-wax-deep)] ring-inset z-[2]"
          : "hover:ring-1 hover:ring-[var(--lt-rose)]/60 hover:ring-inset"
      }`
    : `fixed inset-0 z-50 overflow-y-auto overflow-x-hidden w-full min-h-[100svh] lt-surface-cream text-[var(--lt-ink)] flex flex-col justify-between transition-opacity duration-500 ${
        isEntering ? "opacity-0 pointer-events-none" : "opacity-100"
      }`;

  return (
    <div
      data-inv-cover=""
      data-kn-template-component="letter-opening"
      data-kn-role="letter-opening-cover"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
      className={shellClasses}
    >
      {/* Top Correspondence Rule */}
      <header className="relative z-20 w-full lt-container pt-6 sm:pt-8">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--lt-rule)] pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-1.5 w-1.5 rotate-45 bg-[var(--lt-wax)] shrink-0" aria-hidden="true" />
            <span className="lt-mono text-[10px] sm:text-[11px] text-[var(--lt-ink-soft)] truncate">
              {issueLabel}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {showMonogram && (
              <span className="lt-mono text-[10px] sm:text-[11px] text-[var(--lt-wax)] font-medium">
                {monogram}
              </span>
            )}
            <span className="hidden sm:inline lt-mono text-[10px] text-[var(--lt-muted)] lt-num">
              {yearLabel}
            </span>
          </div>
        </div>
      </header>

      <motion.div
        data-inv-cover-layout={layoutVariant}
        data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
        initial={disableAnim ? false : { opacity: 1, y: 10 }}
        animate={
          isEntering && !disableAnim
            ? { opacity: 0, y: -12 }
            : { opacity: 1, y: 0 }
        }
        transition={
          disableAnim
            ? { duration: 0 }
            : { duration: 0.72, ease: [0.24, 0.9, 0.32, 1] }
        }
        className="relative z-10 my-auto w-full lt-container py-5 sm:py-10 md:py-12"
      >
        {isEditorial ? (
          /* Open Folio Correspondence Sheet Variant */
          <div className="relative max-w-4xl mx-auto lt-story-sheet p-6 sm:p-11 md:p-14">
            <LetterPressedPetals
              drift
              className="hidden md:block lt-edge-orn absolute -right-10 -bottom-8 w-36 h-auto opacity-80 rotate-12 z-0"
            />
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-[1.08fr_0.92fr] gap-8 md:gap-12 items-center">
              <div className="space-y-5 min-w-0">
                <p className="lt-script text-2xl sm:text-[1.9rem] text-[var(--lt-wax)]">
                  Kepada sahabat terkasih,
                </p>
                <h1
                  data-kn-role="letter-cover-title"
                  className="lt-display lt-cover-title text-[clamp(2.35rem,5.5vw,3.9rem)] leading-[1.05] text-[var(--lt-ink)]"
                  style={headingFontStyle}
                >
                  {brideHeading}{" "}
                  <span className="lt-script text-[0.9em] text-[var(--lt-rose)] font-normal">
                    &amp;
                  </span>{" "}
                  {groomHeading}
                </h1>
                {displayDate && (
                  <p className="lt-mono text-[11px] text-[var(--lt-ink-soft)] lt-num" style={secondaryTextStyle}>
                    {displayDate}
                  </p>
                )}
                {showGuestName && (
                  <div className="border-y border-[var(--lt-rule-soft)] py-3 space-y-0.5">
                    <span className="lt-mono text-[9.5px] text-[var(--lt-muted)] block">
                      {resolvedCover.guestGreetingLabel ?? "Ditujukan kepada"}
                    </span>
                    <p className="lt-display text-xl text-[var(--lt-ink)] break-words">
                      {props.guestName}
                    </p>
                  </div>
                )}
                <div className="pt-1 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerEnvelopeOpen();
                    }}
                    aria-label="Buka undangan"
                    className="lt-btn-wax"
                  >
                    Buka Surat
                  </button>
                  <p className="lt-body text-xs italic text-[var(--lt-muted)]" style={secondaryTextStyle}>
                    {resolvedCover.openHint ?? "Ketuk segel untuk membuka surat kami"}
                  </p>
                </div>
              </div>

              <div className="relative">
                <div className="lt-polaroid mx-auto max-w-[18rem] md:rotate-[1.8deg]">
                  <span className="lt-tape" aria-hidden="true" />
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--lt-linen)]">
                    {coverImage ? (
                      <Image
                        src={coverImage}
                        alt={`${brideHeading} dan ${groomHeading}`}
                        fill
                        priority
                        unoptimized={shouldUseUnoptimizedImage(coverImage)}
                        style={mediaCss.imgStyle}
                        className="object-cover object-top lt-photo-warm"
                        sizes="(max-width: 768px) 78vw, 300px"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center p-4">
                        <LetterBotanicalRose className="w-40 h-40 opacity-90" priority />
                      </div>
                    )}
                  </div>
                  <p className="lt-script text-lg text-center text-[var(--lt-ink-soft)] pt-2.5">
                    Dengan segenap cinta
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : isCentered ? (
          /* Centered Sealed Envelope Variant */
          <div className="max-w-[33rem] mx-auto text-center space-y-6">
            {showFlourish && (
              <p className="lt-script text-2xl sm:text-3xl text-[var(--lt-wax)]">
                A love story, personally addressed to you
              </p>
            )}

            <div className="lt-envelope-stage" data-open={flapOpen ? "true" : "false"}>
              <div className="lt-envelope-body px-6 pt-14 pb-9 sm:px-10 sm:pt-16 sm:pb-11 text-center">
                <div className="lt-envelope-pocket" aria-hidden="true" />
                <div className="lt-envelope-flap" aria-hidden="true">
                  <div className="lt-envelope-flap-inner" />
                </div>

                {showCornerFrame && (
                  <>
                    <LetterPostageStamp
                      priority
                      className="hidden sm:block absolute -right-5 -top-7 w-16 h-auto rotate-[5deg] z-20"
                    />
                    <LetterPostmarkRing
                      label="PAR AVION"
                      subLabel="LOVE POST"
                      dateLabel={yearLabel}
                      className="hidden sm:block lt-edge-orn absolute right-7 -top-4 w-22 h-22 opacity-60 -rotate-12 z-10"
                    />
                  </>
                )}

                <div className="lt-letter-slip relative z-10 space-y-5">
                  <div className="flex justify-center">
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerEnvelopeOpen();
                      }}
                      aria-hidden="true"
                      className="group/seal relative inline-flex items-center justify-center rounded-full cursor-pointer transition-transform duration-300 hover:scale-[1.04]"
                    >
                      <LetterWaxSeal
                        monogram={showMonogram ? monogram : undefined}
                        size={86}
                        priority
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h1
                      data-kn-role="letter-cover-title"
                      className="lt-display text-[clamp(2.1rem,6vw,3.35rem)] leading-[1.06] text-[var(--lt-ink)]"
                      style={headingFontStyle}
                    >
                      {brideHeading}{" "}
                      <span className="lt-script text-[0.9em] text-[var(--lt-rose)] font-normal">
                        &amp;
                      </span>{" "}
                      {groomHeading}
                    </h1>
                    {displayDate && (
                      <p className="lt-mono text-[10.5px] text-[var(--lt-ink-soft)] lt-num" style={secondaryTextStyle}>
                        {displayDate}
                      </p>
                    )}
                  </div>

                  {showGuestName && (
                    <div className="border-t border-[var(--lt-rule-soft)] pt-3 max-w-xs mx-auto space-y-0.5">
                      <span className="lt-mono text-[9.5px] text-[var(--lt-muted)] block">
                        {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
                      </span>
                      <p className="lt-display text-lg text-[var(--lt-ink)] break-words">
                        {props.guestName}
                      </p>
                    </div>
                  )}

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerEnvelopeOpen();
                      }}
                      className="lt-btn-wax"
                    >
                      Buka Undangan
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <p className="lt-body text-xs italic text-[var(--lt-muted)]" style={secondaryTextStyle}>
              {resolvedCover.openHint ?? "Ketuk segel lilin atau tombol untuk membuka amplop"}
            </p>
          </div>
        ) : (
          /* Default Asymmetric Romantic Stationery Desk & Closed 3D Wax-Sealed Envelope */
          <div className="relative grid grid-cols-1 md:grid-cols-[1.08fr_0.92fr] gap-6 sm:gap-9 md:gap-12 items-center">
            {/* Left Hand-Addressed Closed Envelope */}
            <div className="relative order-2 md:order-1">
              <div className="lt-envelope-stage relative z-10" data-open={flapOpen ? "true" : "false"}>
                <div className="lt-envelope-body px-5 pt-7 pb-6 sm:px-9 sm:pt-14 sm:pb-10">
                  <div className="lt-envelope-pocket" aria-hidden="true" />
                  <div className="lt-envelope-flap" aria-hidden="true">
                    <div className="lt-envelope-flap-inner" />
                  </div>

                  {/* Top postage stamp & postmark cancellation */}
                  {showCornerFrame && (
                    <div className="absolute top-3 right-3 sm:top-4 sm:right-5 flex items-start pointer-events-none z-20">
                      <LetterPostmarkRing
                        label="LOVE POST"
                        subLabel="EDITION"
                        dateLabel={yearLabel}
                        className="hidden sm:block lt-edge-orn w-22 h-22 -mr-8 -mt-3 opacity-60 -rotate-12"
                      />
                      <LetterPostageStamp
                        priority
                        className="w-12 sm:w-16 h-auto rotate-[4deg]"
                      />
                    </div>
                  )}

                  {/* Envelope Face Content */}
                  <div className="lt-letter-slip relative z-10 space-y-4 sm:space-y-6 pt-2 sm:pt-8">
                    <div className="space-y-1.5 sm:space-y-2.5 pr-12 sm:pr-24">
                      <p className="lt-script text-lg sm:text-2xl text-[var(--lt-wax)]">
                        Sebuah surat cinta,
                      </p>
                      <h1
                        data-kn-role="letter-cover-title"
                        className="lt-display lt-cover-title text-[clamp(2rem,5.4vw,3.9rem)] leading-[1.04] text-[var(--lt-ink)]"
                        style={headingFontStyle}
                      >
                        <span className="block break-words">{brideHeading}</span>
                        <span className="lt-script text-[0.72em] text-[var(--lt-rose)] font-normal block my-0.5">
                          &amp;
                        </span>
                        <span className="block break-words">{groomHeading}</span>
                      </h1>
                      {displayDate && (
                        <p className="lt-mono text-[10.5px] text-[var(--lt-ink-soft)] lt-num pt-1" style={secondaryTextStyle}>
                          {displayDate}
                        </p>
                      )}
                    </div>

                    <div className="border-t border-[var(--lt-rule)] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {showGuestName ? (
                        <div className="space-y-0.5 min-w-0">
                          <span className="lt-mono text-[9.5px] text-[var(--lt-muted)] block">
                            {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
                          </span>
                          <p className="lt-display text-lg sm:text-xl text-[var(--lt-ink)] break-words">
                            {props.guestName}
                          </p>
                        </div>
                      ) : (
                        <p className="lt-script text-xl text-[var(--lt-ink-soft)]">
                          Untuk Anda yang terkasih
                        </p>
                      )}

                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerEnvelopeOpen();
                        }}
                        aria-hidden="true"
                        className="group/seal relative inline-flex items-center self-start sm:self-center cursor-pointer shrink-0"
                      >
                        <LetterWaxSeal
                          monogram={showMonogram ? monogram : undefined}
                          size={76}
                          priority
                          className="transition-transform duration-300 group-hover/seal:scale-[1.06]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3.5 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerEnvelopeOpen();
                        }}
                        data-kn-role="letter-open-cta"
                        className="lt-btn-wax w-full sm:w-auto"
                      >
                        Buka Undangan
                      </button>
                      <p className="lt-body text-xs italic text-[var(--lt-muted)]" style={secondaryTextStyle}>
                        {resolvedCover.openHint ?? "Ketuk segel lilin untuk membuka amplop"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Tucked Keepsake Photograph / Rose Stationery Art */}
            <figure className="relative order-1 md:order-2 flex flex-col items-center">
              <div className="relative w-[min(11.25rem,54vw)] sm:w-[min(19rem,60vw)] md:w-full md:max-w-[21.5rem]">
                <div className="lt-polaroid relative z-10 md:rotate-[2deg]">
                  <span className="lt-tape" aria-hidden="true" />
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--lt-linen)]">
                    {coverImage ? (
                      <Image
                        src={coverImage}
                        alt={`${brideHeading} dan ${groomHeading}`}
                        fill
                        priority
                        unoptimized={shouldUseUnoptimizedImage(coverImage)}
                        style={mediaCss.imgStyle}
                        className="object-cover object-top lt-photo-warm"
                        sizes="(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 350px"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 lt-surface-blush gap-2">
                        <LetterBotanicalRose className="w-40 h-40 opacity-90" priority />
                        <LetterInkFlourish className="w-32 h-6 text-[var(--lt-rose)]" />
                      </div>
                    )}
                  </div>
                  <figcaption className="pt-2.5 flex items-center justify-between gap-2 px-0.5">
                    <span className="lt-script text-base sm:text-lg text-[var(--lt-ink-soft)] truncate">
                      {brideHeading} &amp; {groomHeading}
                    </span>
                    <span className="lt-mono text-[9px] text-[var(--lt-muted)] lt-num shrink-0">
                      {yearLabel}
                    </span>
                  </figcaption>
                </div>

                {showFlourish && (
                  <>
                    <LetterBotanicalRose
                      priority
                      sway={!disableAnim}
                      className="hidden md:block lt-edge-orn absolute -right-11 -top-10 w-24 h-24 opacity-90 rotate-[24deg] z-20"
                    />
                    <LetterRoseBudSpray
                      priority
                      sway={!disableAnim}
                      className="hidden md:block lt-edge-orn absolute -left-14 -bottom-8 w-24 h-auto opacity-85 -rotate-[14deg] z-0"
                    />
                    <LetterPressedPetals
                      drift={!disableAnim}
                      className="hidden lg:block lt-edge-orn absolute -right-10 -bottom-12 w-32 h-auto opacity-80 rotate-[-8deg] z-20"
                    />
                  </>
                )}
              </div>
            </figure>
          </div>
        )}
      </motion.div>

      <footer className="relative z-10 w-full lt-container pb-5 sm:pb-6">
        <LetterEnvelopeDivider />
      </footer>
    </div>
  );
}
