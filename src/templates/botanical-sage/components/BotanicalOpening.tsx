"use client";

import Image from "next/image";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import { BotanicalCornerStem, BotanicalSprig } from "./BotanicalMotifs";
import { TemplateReveal } from "@/src/templates/shared/motion-presets";

export function BotanicalOpening(props: TemplateOpeningProps) {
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

  const isSplit = layoutVariant === "asymmetric";
  const hasCoverImage = Boolean(resolvedCover.image?.trim());

  const content = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-role="botanical-cover-stage"
      className={`relative z-10 my-auto w-full max-w-4xl border border-[var(--accent)]/25 bg-[var(--bg-elevated)]/92 p-3.5 sm:p-8 md:p-10 shadow-sm ${
        isSplit
          ? "grid grid-cols-1 md:grid-cols-[0.92fr_1.08fr] gap-2.5 sm:gap-6 md:gap-10 items-center text-center md:text-left rounded-[22px] sm:rounded-none"
          : "flex flex-col items-center text-center gap-2.5 sm:gap-6 rounded-[22px] sm:rounded-[28px]"
      }`}
    >
      {/* Arch Botanical Frame */}
      <TemplateReveal
        personality="organic"
        className={`relative overflow-hidden border border-[var(--accent)]/40 bg-[var(--bg-secondary)] shrink-0 mx-auto ${
          isSplit
            ? "w-[min(12.25rem,54vw)] sm:w-full sm:max-w-[300px] aspect-[3/4] rounded-t-full rounded-b-2xl"
            : "w-[min(12.25rem,54vw)] sm:w-[min(16rem,72vw)] aspect-[3/4] rounded-t-full rounded-b-2xl"
        }`}
      >
        <div data-kn-role="botanical-cover-photo" className="relative h-full w-full">
        {hasCoverImage ? (
          <>
            <Image
              src={resolvedCover.image}
              alt="Sampul botanical pernikahan"
              fill
              priority
              sizes="(max-width: 640px) 40vw, 320px"
              unoptimized={shouldUseUnoptimizedImage(resolvedCover.image)}
              style={mediaCss.imgStyle}
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundColor: resolvedCover.overlayColor ?? "var(--bg-primary)",
                opacity:
                  resolvedCover.overlayOpacity !== undefined
                    ? resolvedCover.overlayOpacity * 0.65
                    : 0.14,
              }}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-3 text-center">
            <span className="font-display text-2xl sm:text-3xl italic text-[var(--accent)]/75">
              {monogram}
            </span>
            <span className="font-body text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
              Foto Sampul
            </span>
          </div>
        )}
        </div>
      </TemplateReveal>

      {/* Invitation Typography Stack */}
      <div
        data-kn-role="botanical-cover-copy"
        className={`min-w-0 flex flex-col ${
          isSplit ? "items-center md:items-start" : "items-center"
        }`}
      >
        {showMonogram && (
          <span className="mb-1 sm:mb-2 inline-flex h-7 w-7 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[var(--accent)]/40 font-display text-[11px] sm:text-sm tracking-widest text-[var(--accent)]">
            {monogram}
          </span>
        )}

        {resolvedCover.label && (
          <p className="eyebrow mb-1 sm:mb-3" style={secondaryTextStyle}>
            {resolvedCover.label}
          </p>
        )}

        <h1
          data-kn-role="botanical-cover-title"
          className="font-display text-[clamp(1.85rem,6.5vw,4.2rem)] leading-[1.08] text-[var(--text-primary)] break-words max-w-full"
          style={headingFontStyle}
        >
          <span className="inline-block max-w-full">{brideHeading}</span>
          <span className="mx-1.5 sm:mx-2 font-normal italic text-[var(--accent)]">&amp;</span>
          <span className="inline-block max-w-full">{groomHeading}</span>
        </h1>

        {showFlourish && (
          <div className="my-1 sm:my-3">
            <BotanicalSprig className="w-10 h-5 sm:w-16 sm:h-8 text-[var(--accent)]/80" />
          </div>
        )}

        {displayDate && (
          <p
            className="font-body text-xs sm:text-sm tracking-[0.06em] text-[var(--text-secondary)] mb-1.5 sm:mb-4"
            style={secondaryTextStyle}
          >
            {displayDate}
          </p>
        )}

        {showGuestName && (
          <div className="mb-2.5 sm:mb-5 border-y border-[var(--accent)]/25 py-1.5 sm:py-2.5 px-3 sm:px-4 max-w-full">
            <p className="font-body text-[11px] italic text-[var(--text-tertiary)]">
              {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
            </p>
            <p className="font-display text-sm sm:text-lg text-[var(--text-primary)] break-words">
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
          className="btn-editorial inline-flex items-center justify-center min-h-[44px] px-6 sm:px-7 max-w-full"
        >
          Buka Undangan
        </button>
        <p
          className="mt-1 sm:mt-2 font-body text-[11px] italic text-[var(--text-tertiary)]"
          style={secondaryTextStyle}
        >
          {resolvedCover.openHint ?? "Ketuk untuk membuka undangan"}
        </p>
      </div>
    </div>
  );

  return (
    <div
      data-inv-cover=""
      data-kn-template-component="botanical-opening"
      data-inv-render-mode={resolvedRenderMode}
      data-inv-cover-editor={isEditorMode ? "true" : undefined}
      onClick={isEditorMode ? () => props.onSelectInEditor?.() : undefined}
      style={secondaryTextStyle}
      className={
        isEditorMode
          ? `group relative w-full min-h-[700px] md:min-h-[760px] overflow-hidden bg-[var(--bg-primary)] px-4 py-8 sm:px-8 flex flex-col justify-center cursor-pointer transition-shadow ${
              props.isSelectedInEditor
                ? "ring-2 ring-[var(--accent)] ring-inset z-[2]"
                : "hover:ring-1 hover:ring-[var(--accent)]/60 hover:ring-inset"
            }`
          : `fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[var(--bg-primary)] px-3 sm:px-8 pt-[calc(var(--kn-preview-header-h,0px)+0.625rem)] sm:pt-[calc(var(--kn-preview-header-h,0px)+2rem)] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col transition-all duration-700 ${
              isEntering ? "opacity-0 scale-105 pointer-events-none" : "opacity-100 scale-100"
            }`
      }
    >
      {/* Subtle Garden Arch Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 12%, color-mix(in srgb, var(--accent) 26%, transparent), transparent 46%), radial-gradient(circle at 84% 88%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 44%)",
        }}
      />

      {showCornerFrame && (
        <>
          <BotanicalCornerStem className="pointer-events-none absolute top-[calc(var(--kn-preview-header-h,0px)+0.5rem)] sm:top-4 left-2 sm:left-4 w-9 h-9 sm:w-14 sm:h-14 text-[var(--accent)]/45" />
          <BotanicalCornerStem className="pointer-events-none absolute bottom-2 sm:bottom-4 right-2 sm:right-4 w-9 h-9 sm:w-14 sm:h-14 rotate-180 text-[var(--accent)]/45" />
        </>
      )}

      {content}
    </div>
  );
}
