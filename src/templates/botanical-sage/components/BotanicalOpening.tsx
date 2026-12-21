"use client";

import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { useResolvedOpening } from "@/src/templates/shared/hooks";
import { BotanicalCornerStem, BotanicalSprig } from "./BotanicalMotifs";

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

  const content = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      data-kn-role="botanical-cover-stage"
      className={`relative z-10 w-full max-w-4xl border border-[var(--accent)]/25 bg-[var(--bg-elevated)]/92 p-5 sm:p-8 md:p-10 shadow-sm ${
        isSplit
          ? "grid grid-cols-1 md:grid-cols-[0.92fr_1.08fr] gap-6 md:gap-10 items-center text-center md:text-left"
          : "flex flex-col items-center text-center gap-6 rounded-[28px]"
      }`}
    >
      {/* Arch Botanical Frame */}
      <div
        data-kn-role="botanical-cover-photo"
        className={`relative overflow-hidden border border-[var(--accent)]/35 bg-[var(--bg-secondary)] shrink-0 ${
          isSplit
            ? "w-full max-w-[300px] mx-auto aspect-[3/4] rounded-t-full rounded-b-2xl"
            : "w-[min(16rem,72vw)] aspect-[3/4] rounded-t-full rounded-b-2xl"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedCover.image}
          alt="Sampul botanical pernikahan"
          referrerPolicy="no-referrer"
          style={mediaCss.imgStyle}
          className="h-full w-full object-cover"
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
      </div>

      {/* Invitation Typography Stack */}
      <div
        data-kn-role="botanical-cover-copy"
        className={`min-w-0 flex flex-col ${
          isSplit ? "items-center md:items-start" : "items-center"
        }`}
      >
        {showMonogram && (
          <span className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--accent)]/40 font-display text-sm tracking-widest text-[var(--accent)]">
            {monogram}
          </span>
        )}

        <p className="eyebrow mb-3" style={secondaryTextStyle}>
          {resolvedCover.label}
        </p>

        <h1
          data-kn-role="botanical-cover-title"
          className="font-display text-[clamp(1.85rem,5.5vw,4rem)] leading-[1.08] text-[var(--text-primary)] break-words max-w-full"
          style={headingFontStyle}
        >
          <span className="inline-block max-w-full">{brideHeading}</span>
          <span className="mx-2 font-normal italic text-[var(--accent)]">&amp;</span>
          <span className="inline-block max-w-full">{groomHeading}</span>
        </h1>

        {showFlourish && (
          <div className="my-3">
            <BotanicalSprig className="w-16 h-8 text-[var(--accent)]/80" />
          </div>
        )}

        <p
          className="font-body text-xs sm:text-sm tracking-[0.06em] text-[var(--text-secondary)] mb-4"
          style={secondaryTextStyle}
        >
          {displayDate}
        </p>

        {showGuestName && (
          <div className="mb-5 border-y border-[var(--accent)]/25 py-2.5 px-4">
            <p className="font-body text-[11px] italic text-[var(--text-tertiary)]">
              {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
            </p>
            <p className="font-display text-lg text-[var(--text-primary)] break-words">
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
          className="btn-editorial inline-flex items-center justify-center min-h-[44px] px-7"
        >
          Buka Undangan
        </button>
        <p
          className="mt-2 font-body text-[11px] italic text-[var(--text-tertiary)]"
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
          ? `group relative w-full min-h-[700px] md:min-h-[760px] overflow-hidden bg-[var(--bg-primary)] px-4 py-8 sm:px-8 flex items-center justify-center cursor-pointer transition-shadow ${
              props.isSelectedInEditor
                ? "ring-2 ring-[var(--accent)] ring-inset z-[2]"
                : "hover:ring-1 hover:ring-[var(--accent)]/60 hover:ring-inset"
            }`
          : `fixed inset-0 z-50 overflow-y-auto bg-[var(--bg-primary)] px-4 py-8 sm:px-8 flex items-center justify-center transition-all duration-700 ${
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
          <BotanicalCornerStem className="pointer-events-none absolute top-4 left-4 w-14 h-14 text-[var(--accent)]/45" />
          <BotanicalCornerStem className="pointer-events-none absolute bottom-4 right-4 w-14 h-14 rotate-180 text-[var(--accent)]/45" />
        </>
      )}

      {content}
    </div>
  );
}
