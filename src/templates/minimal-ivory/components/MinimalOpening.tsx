"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import { shouldUseUnoptimizedImage, useResolvedOpening } from "@/src/templates/shared/hooks";
import { MinimalArchitecturalGridFrame } from "./MinimalMotifs";

export function MinimalOpening(props: TemplateOpeningProps) {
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

  const isCentered = layoutVariant === "centered";
  const isEditorial = layoutVariant === "editorial";
  const hasCoverImage = Boolean(resolvedCover.image?.trim());
  const blurUrl = hasCoverImage ? getBlurDataURL(resolvedCover.image) : undefined;

  const backgroundBackdrop = (
    <div className="absolute inset-0 bg-[var(--bg-primary)]" aria-hidden="true">
      {resolvedCover.overlayOpacity !== undefined && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: resolvedCover.overlayColor ?? "var(--bg-primary)",
            opacity: resolvedCover.overlayOpacity,
          }}
        />
      )}
    </div>
  );

  const innerGrid = (
    <div
      data-inv-cover-layout={layoutVariant}
      data-inv-cover-monogram={showMonogram ? "visible" : "hidden"}
      className={`relative z-10 flex h-full min-h-[inherit] flex-col justify-between px-5 pt-[calc(var(--kn-preview-header-h,0px)+1.15rem)] pb-6 sm:px-10 sm:pt-[calc(var(--kn-preview-header-h,0px)+2rem)] sm:pb-10 max-w-6xl mx-auto ${
        isCentered ? "items-center text-center" : ""
      }`}
    >
      {/* Top Swiss Hairline Meta Row */}
      <div className="w-full flex flex-wrap items-center justify-between gap-1.5 sm:gap-3 border-b border-[var(--border)] pb-2 sm:pb-3.5 text-[10px] sm:text-[11px] font-display uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[var(--text-tertiary)]">
        <span style={secondaryTextStyle}>{resolvedCover.label || "Undangan"}</span>
        <span style={secondaryTextStyle} className="tabular-nums">
          {displayDate || "Hari Pernikahan"}
        </span>
      </div>

      {/* Main Split Architectural Stage */}
      <div
        data-kn-role="minimal-cover-grid"
        className={`my-auto py-2 sm:py-8 w-full ${
          isCentered
            ? "flex flex-col items-center gap-2.5 sm:gap-6 max-w-lg mx-auto"
            : "grid grid-cols-1 md:grid-cols-[1fr_1.05fr] gap-2.5 sm:gap-8 md:gap-12 items-center"
        }`}
      >
        <div
          data-kn-role="minimal-cover-photo"
          className={`w-full ${
            isCentered
              ? "max-w-[185px] sm:max-w-[270px]"
              : isEditorial
                ? "max-w-[185px] mx-auto sm:max-w-[270px] md:max-w-none md:mx-0 md:order-2"
                : "max-w-[185px] mx-auto sm:max-w-[270px] md:max-w-none md:mx-0"
          }`}
        >
          <div className="border border-[var(--border)] p-1 sm:p-1.5 bg-[var(--bg-elevated)]">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--muted)]">
              {hasCoverImage ? (
                <Image
                  src={resolvedCover.image}
                  alt="Wedding cover"
                  fill
                  priority
                  unoptimized={shouldUseUnoptimizedImage(resolvedCover.image)}
                  style={mediaCss.imgStyle}
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 60vw, 45vw"
                  placeholder={blurUrl ? "blur" : "empty"}
                  blurDataURL={blurUrl}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--bg-secondary)] px-3 text-center">
                  <span className="font-mono text-lg sm:text-2xl tracking-[0.2em] text-[var(--text-primary)]/60">
                    {monogram}
                  </span>
                  <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                    Foto Sampul
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          data-kn-role="minimal-cover-copy"
          className={`min-w-0 flex flex-col gap-2 sm:gap-5 ${
            isCentered ? "items-center text-center" : "items-start text-left"
          }`}
        >
          {showMonogram && (
            <span className="inline-flex items-center px-2.5 py-0.5 sm:px-3 sm:py-1 border border-[var(--border)] font-mono text-[11px] sm:text-xs tracking-[0.2em] text-[var(--text-primary)]">
              {monogram}
            </span>
          )}

          <h1
            data-kn-role="minimal-cover-title"
            style={headingFontStyle}
            className="font-display text-[clamp(1.45rem,5.4vw,4.35rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--text-primary)] break-words max-w-full"
          >
            <span className="inline sm:block">{brideHeading}</span>
            <span className="inline sm:block text-[var(--accent)] font-normal text-[0.72em] mx-1.5 sm:mx-0 sm:my-1">&amp;</span>
            <span className="inline sm:block">{groomHeading}</span>
          </h1>

          {showFlourish && (
            <span className="w-12 sm:w-16 h-px bg-[var(--text-primary)]" aria-hidden="true" />
          )}

          {showGuestName && (
            <div className="border-t border-[var(--border)] pt-2 sm:pt-3 w-full max-w-sm">
              <p
                style={secondaryTextStyle}
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]"
              >
                {resolvedCover.guestGreetingLabel ?? "Kepada Yth."}
              </p>
              <p
                style={secondaryTextStyle}
                className="font-display text-base sm:text-lg font-medium text-[var(--text-primary)] mt-0.5 sm:mt-1 break-words"
              >
                {props.guestName}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleEnter}
            aria-label="Buka undangan"
            className="btn-editorial-filled inline-flex items-center gap-2 min-h-[44px] px-5 sm:px-6 py-2 sm:py-2.5"
          >
            <span>Buka Undangan</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>

          {resolvedCover.openHint?.trim() &&
            resolvedCover.openHint.trim().toLowerCase() !== "buka undangan" && (
              <p
                style={secondaryTextStyle}
                className="font-mono text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[var(--text-tertiary)]"
                aria-hidden="true"
              >
                {resolvedCover.openHint}
              </p>
            )}
        </div>
      </div>

      {/* Bottom Swiss Rule */}
      <div className="w-full border-t border-[var(--border)] pt-2 sm:pt-3 flex flex-wrap items-center justify-between gap-2 font-display text-[10px] text-[var(--text-tertiary)] uppercase tracking-[0.14em] sm:tracking-[0.18em]">
        <span>
          {(props.maker === undefined ? "KalaNikah" : props.maker?.name?.trim() || null)
            ? (props.maker === undefined ? "KalaNikah" : props.maker!.name!.trim())
            : monogram}
        </span>
        <span className="tabular-nums">{displayDate || "Undangan Digital"}</span>
      </div>
    </div>
  );

  if (isEditorMode) {
    return (
      <div
        data-inv-cover=""
        data-inv-cover-editor="true"
        data-inv-render-mode="editor"
        onClick={() => props.onSelectInEditor?.()}
        className={`group relative w-full min-h-[700px] md:min-h-[780px] overflow-hidden bg-[var(--bg-primary)] cursor-pointer transition-shadow ${
          props.isSelectedInEditor
            ? "ring-2 ring-[var(--accent)] ring-inset z-[2]"
            : "hover:ring-1 hover:ring-[var(--accent)]/60 hover:ring-inset"
        }`}
      >
        <div
          data-editor-quickbar=""
          className={`absolute top-2 left-2 right-2 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none transition-opacity ${
            props.isSelectedInEditor ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 font-body text-[10px] uppercase tracking-[0.12em] pointer-events-auto shadow-xs ${
              props.isSelectedInEditor
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border)]"
            }`}
          >
            Sampul · Minimal Ivory
          </span>
        </div>
        {backgroundBackdrop}
        {showCornerFrame && <MinimalArchitecturalGridFrame />}
        {innerGrid}
      </div>
    );
  }

  return (
    <motion.div
      data-inv-cover=""
      data-inv-render-mode={resolvedRenderMode}
      initial={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      animate={reduceMotion ? { opacity: isEntering ? 0 : 1 } : { opacity: isEntering ? 0 : 1, y: isEntering ? -24 : 0 }}
      transition={{ duration: reduceMotion ? 0.35 : 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[var(--bg-primary)]"
    >
      {backgroundBackdrop}
      {showCornerFrame && <MinimalArchitecturalGridFrame />}
      {innerGrid}
    </motion.div>
  );
}
