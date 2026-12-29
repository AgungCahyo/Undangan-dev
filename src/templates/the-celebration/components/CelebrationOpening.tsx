"use client";

import Image from "next/image";
import { ArrowRight, Sparkles, Ticket } from "lucide-react";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";
import {
  CelebrationMarqueeRibbon,
  CelebrationSparkle,
  CelebrationSquiggle,
  CelebrationStarburst,
} from "./CelebrationMotifs";

export function CelebrationOpening(props: TemplateOpeningProps) {
  const {
    resolvedRenderMode,
    isEditorMode,
    isEntering,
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
  const eyebrow = resolvedCover.label?.trim() || "THE BIG CELEBRATION";
  const greetingLabel = resolvedCover.guestGreetingLabel?.trim() || "Special Pass Untuk";
  const openLabel = isEditorMode ? "Pilih Sampul" : "Buka Undangan";
  const ribbonItems = [
    `${brideHeading} & ${groomHeading}`.toUpperCase(),
    displayDate || "SAVE THE DATE",
    "YOU'RE INVITED",
    "LET'S CELEBRATE",
  ];

  const renderPosterPhoto = (extraClass = "") => (
    <div className={`cb-cover-frame ${extraClass}`}>
      {coverSrc ? (
        <Image
          src={coverSrc}
          alt={`${brideHeading} & ${groomHeading}`}
          fill
          priority
          sizes="(max-width: 640px) 320px, (max-width: 1024px) 420px, 480px"
          unoptimized={shouldUseUnoptimizedImage(coverSrc)}
          style={mediaCss.imgStyle}
          className="object-cover object-top"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[var(--cb-marigold)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/templates/celebration-party-toast.webp"
            alt=""
            className="w-4/5 max-w-[260px] h-auto object-contain cb-float-gentle"
          />
        </div>
      )}

      {showMonogram && monogram && (
        <div
          className="absolute -top-3 -right-3 sm:top-4 sm:right-4 w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <CelebrationStarburst
            color="#ffc928"
            stroke="#1c1815"
            className="absolute inset-0 w-full h-full cb-spin-slow"
            points={12}
          />
          <span className="relative z-10 cb-display text-[0.95rem] sm:text-[1.1rem] text-[var(--cb-ink)] leading-none">
            {monogram}
          </span>
        </div>
      )}

      {showCornerFrame && (
        <div
          className="absolute bottom-3 left-3 right-3 px-3.5 py-2 bg-[var(--cb-paper)] border-2 border-[var(--cb-ink)] rounded-xl flex items-center justify-between gap-2"
          style={{ boxShadow: "3px 3px 0 var(--cb-ink)" }}
        >
          <span className="cb-mono text-[0.65rem] font-bold text-[var(--cb-ink)] truncate">
            ADMIT ONE · CELEBRATION PASS
          </span>
          <CelebrationSparkle color="#e03e1a" className="w-4 h-4 shrink-0" />
        </div>
      )}
    </div>
  );

  const renderGuestPassAndCta = (centered = false) => (
    <div className={`mt-6 sm:mt-7 ${centered ? "flex flex-col items-center" : ""}`}>
      {showGuestName && (
        <div
          className="w-full max-w-[410px] mb-5 bg-[var(--cb-paper)] border-2 border-[var(--cb-ink)] rounded-2xl overflow-hidden"
          style={{ boxShadow: "4px 4px 0 var(--cb-ink)" }}
        >
          <div className="px-4 py-2 bg-[var(--cb-mint)] text-[var(--cb-paper)] border-b-2 border-[var(--cb-ink)] flex items-center justify-between gap-2">
            <span className="cb-mono text-[0.64rem] font-bold">{greetingLabel}</span>
            <Ticket className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </div>
          <div className="px-4 py-3 text-left">
            <p className="cb-body font-bold text-[1.05rem] text-[var(--cb-ink)] cb-word-safe leading-snug">
              {props.guestName}
            </p>
          </div>
        </div>
      )}

      <div className={`flex flex-wrap items-center gap-3 ${centered ? "justify-center" : ""}`}>
        <button
          type="button"
          onClick={handleEnter}
          data-kn-open-button="true"
          className="cb-btn cb-btn-coral"
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{openLabel}</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>

        {resolvedCover.openHint && !isEditorMode && (
          <span className="cb-mono text-[0.68rem] font-bold text-[var(--cb-ink-soft)]">
            {resolvedCover.openHint}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div
      data-inv-cover=""
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-template-component="celebration-opening"
      data-kn-cover-variant={layoutVariant}
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      className={`cb-cover overflow-x-clip ${isEditorMode ? "relative" : "fixed inset-0 z-50 overflow-y-auto"} transition-opacity duration-500 ${isEntering ? "opacity-0 scale-[1.01]" : "opacity-100"}`}
      onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
    >
      {/* Top poster strip */}
      <header className="cb-container flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-4 sm:mb-6">
        <div className="inline-flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full bg-[var(--cb-coral)] border-2 border-[var(--cb-ink)] shrink-0"
          />
          <span className="cb-mono text-[0.68rem] sm:text-[0.7rem] font-bold text-[var(--cb-ink)]">
            {eyebrow}
          </span>
        </div>
        {displayDate && (
          <span className="cb-mono cb-num text-[0.68rem] sm:text-[0.7rem] font-bold text-[var(--cb-ink)] shrink-0">
            {displayDate}
          </span>
        )}
      </header>

      {/* Main hero layout */}
      <main className="cb-container flex-1 flex items-center py-2 sm:py-4">
        {layoutVariant === "centered" ? (
          <div className="w-full max-w-2xl mx-auto text-center">
            <div
              className="bg-[var(--cb-paper)] border-2 border-[var(--cb-ink)] rounded-[28px] p-6 sm:p-10"
              style={{ boxShadow: "7px 7px 0 var(--cb-ink)" }}
            >
              {showFlourish && (
                <div className="flex justify-center mb-4">
                  <CelebrationSquiggle color="#e03e1a" className="w-24 h-4" />
                </div>
              )}
              <h1
                style={headingFontStyle}
                className="cb-display cb-word-safe text-[clamp(2.35rem,7.2vw,4.5rem)] text-[var(--cb-ink)]"
              >
                <span className="block">{brideHeading}</span>
                <span className="inline-flex items-center gap-2 my-1 text-[var(--cb-coral)] text-[0.55em] align-middle">
                  &amp;
                </span>
                <span className="block">{groomHeading}</span>
              </h1>
              {displayDate && (
                <p
                  style={secondaryTextStyle}
                  className="cb-mono cb-num text-[0.78rem] font-bold text-[var(--cb-ink-soft)] mt-4"
                >
                  {displayDate}
                </p>
              )}
              <div className="mt-6 max-w-[300px] mx-auto">
                {renderPosterPhoto()}
              </div>
              {renderGuestPassAndCta(true)}
            </div>
          </div>
        ) : layoutVariant === "editorial" ? (
          <div className="w-full grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-8 lg:gap-12 items-center">
            <div className="order-2 lg:order-1">
              {renderPosterPhoto()}
            </div>
            <div className="order-1 lg:order-2">
              {showFlourish && (
                <div className="mb-4 flex items-center gap-3">
                  <CelebrationSparkle color="#b8296b" className="w-6 h-6 shrink-0" />
                  <span className="cb-mono text-[0.72rem] font-bold text-[var(--cb-coral-deep)]">
                    The Official Party Announcement
                  </span>
                </div>
              )}
              <h1
                style={headingFontStyle}
                className="cb-display cb-word-safe text-[clamp(2.3rem,6.5vw,4.45rem)] text-[var(--cb-ink)]"
              >
                <span className="block">{brideHeading}</span>
                <span className="block text-[var(--cb-coral)] mt-1">&amp; {groomHeading}</span>
              </h1>
              <p
                style={secondaryTextStyle}
                className="cb-body text-[1rem] sm:text-[1.08rem] text-[var(--cb-ink-soft)] mt-4 max-w-lg"
              >
                Hari besar kami siap dirayakan dengan penuh tawa, warna, dan cerita terbaik bersama orang-orang tersayang.
              </p>
              {renderGuestPassAndCta(false)}
            </div>
          </div>
        ) : (
          <div className="w-full cb-cover-grid">
            <div className="min-w-0">
              {showFlourish && (
                <div className="flex items-center gap-3 mb-4">
                  <CelebrationSquiggle color="#e03e1a" className="w-20 sm:w-24 h-4 shrink-0" />
                  <span className="cb-mono text-[0.7rem] font-bold text-[var(--cb-ink-soft)]">
                    Save the Date
                  </span>
                </div>
              )}

              <h1
                style={headingFontStyle}
                className="cb-display cb-word-safe text-[clamp(2.4rem,7.2vw,4.9rem)] text-[var(--cb-ink)] leading-[0.98]"
              >
                <span className="block">{brideHeading}</span>
                <span className="flex items-center gap-3 my-1 sm:my-1.5">
                  <span
                    className="inline-flex items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-[var(--cb-marigold)] border-2 border-[var(--cb-ink)] text-[var(--cb-ink)] text-[0.46em] shrink-0"
                    style={{ boxShadow: "3px 3px 0 var(--cb-ink)" }}
                    aria-hidden="true"
                  >
                    &amp;
                  </span>
                  <span className="cb-word-safe">{groomHeading}</span>
                </span>
              </h1>

              <p
                style={secondaryTextStyle}
                className="cb-body text-[0.98rem] sm:text-[1.08rem] text-[var(--cb-ink-soft)] mt-4 sm:mt-5 max-w-lg"
              >
                Satu undangan spesial untuk merayakan hari paling seru tahun ini—siapkan energi terbaik Anda!
              </p>

              {renderGuestPassAndCta(false)}
            </div>

            <div className="flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[380px] sm:max-w-[420px]">
                {showFlourish && (
                  <div
                    className="hidden lg:block absolute -left-24 bottom-20 w-24 z-20 pointer-events-none cb-float-gentle"
                    aria-hidden="true"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/templates/celebration-party-toast.webp"
                      alt=""
                      className="cb-spot-img"
                    />
                  </div>
                )}
                {renderPosterPhoto()}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom expressive poster marquee ribbon */}
      <div className="mt-4 sm:mt-6">
        <CelebrationMarqueeRibbon items={ribbonItems} />
      </div>
    </div>
  );
}
