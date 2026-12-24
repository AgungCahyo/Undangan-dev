"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { CornerFrame } from "@/src/components/ui/CornerFrame";
import { Flourish } from "@/src/components/ui/Flourish";
import { WaxSeal } from "@/src/components/ui/WaxSeal";
import { easeOut, fadeUp } from "@/src/lib/motion";
import type { TemplateOpeningProps } from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useResolvedOpening,
} from "@/src/templates/shared/hooks";

const IRIS_ORIGIN = "50% 90%";

export function SignatureOpening(props: TemplateOpeningProps) {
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

  const rootAnimate = isEditorMode
    ? undefined
    : reduceMotion
      ? { opacity: isEntering ? 0 : 1 }
      : {
          clipPath: isEntering
            ? `circle(0% at ${IRIS_ORIGIN})`
            : `circle(150% at ${IRIS_ORIGIN})`,
        };

  const hasCoverImage = Boolean(resolvedCover.image?.trim());
  const unoptimized = shouldUseUnoptimizedImage(resolvedCover.image);
  const blurUrl = hasCoverImage && !unoptimized ? getBlurDataURL(resolvedCover.image) : undefined;

  const backgroundNode = (
    <div className="absolute inset-0">
      {!hasCoverImage ? (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--bg-secondary),var(--bg-primary))]" />
      ) : isEditorMode ? (
        <div className="absolute inset-0">
          <Image
            src={resolvedCover.image}
            alt="Wedding cover"
            fill
            priority
            unoptimized={unoptimized}
            style={mediaCss.imgStyle}
            className="object-cover object-center"
            sizes="100vw"
            placeholder={blurUrl ? "blur" : "empty"}
            blurDataURL={blurUrl}
          />
        </div>
      ) : (
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <Image
            src={resolvedCover.image}
            alt="Wedding cover"
            fill
            priority
            unoptimized={unoptimized}
            style={mediaCss.imgStyle}
            className="object-cover object-center"
            sizes="100vw"
            placeholder={blurUrl ? "blur" : "empty"}
            blurDataURL={blurUrl}
          />
        </motion.div>
      )}

      <div
        className="absolute inset-0"
        style={
          resolvedCover.overlayOpacity !== undefined
            ? {
                backgroundColor: resolvedCover.overlayColor ?? "var(--bg-primary)",
                opacity: resolvedCover.overlayOpacity,
              }
            : undefined
        }
        aria-hidden="true"
      />
      {resolvedCover.overlayOpacity === undefined && (
        <div className="absolute inset-0 bg-[var(--bg-primary)]/25" />
      )}

      <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-primary)]/68 via-[var(--bg-primary)]/34 via-48% to-[var(--bg-primary)]/96" />
    </div>
  );

  const coupleHeadingBlock =
    layoutVariant === "centered" ? (
      <div
        data-inv-cover-layout="centered"
        className="relative w-full max-w-2xl flex flex-col items-center text-center mb-3 md:mb-5 space-y-1 min-w-0 px-2"
      >
        <h1
          data-kn-role="signature-cover-title"
          style={headingFontStyle}
          className="sig-script-name text-[clamp(2.35rem,9vw,5.1rem)] text-[var(--text-primary)] [overflow-wrap:anywhere] max-w-full min-w-0"
        >
          {brideHeading}
        </h1>
        <span
          data-kn-role="signature-cover-ampersand"
          style={secondaryTextStyle}
          className="sig-script-name text-[clamp(2rem,6vw,3.5rem)] text-[var(--accent)] leading-none -my-1"
        >
          &amp;
        </span>
        <h1
          data-kn-role="signature-cover-title"
          style={headingFontStyle}
          className="sig-script-name text-[clamp(2.35rem,9vw,5.1rem)] text-[var(--text-primary)] [overflow-wrap:anywhere] max-w-full min-w-0"
        >
          {groomHeading}
        </h1>
      </div>
    ) : layoutVariant === "editorial" ? (
      <div
        data-inv-cover-layout="editorial"
        className="relative w-full max-w-3xl flex flex-col items-center text-center border-y border-[var(--accent)]/40 py-4 md:py-6 mb-3 md:mb-5 space-y-2 min-w-0 px-2"
      >
        <h1
          data-kn-role="signature-cover-title"
          style={headingFontStyle}
          className="sig-script-name text-[clamp(2.1rem,7.8vw,4.6rem)] text-[var(--text-primary)] [overflow-wrap:anywhere] max-w-full min-w-0"
        >
          {brideHeading}{" "}
          <span
            data-kn-role="signature-cover-ampersand"
            style={secondaryTextStyle}
            className="text-[var(--accent)] font-normal px-1"
          >
            &amp;
          </span>{" "}
          {groomHeading}
        </h1>
      </div>
    ) : (
      <div
        data-inv-cover-layout="asymmetric"
        className="relative w-full max-w-3xl flex flex-col items-center mb-3 md:mb-5 min-w-0 px-1 sm:px-2"
      >
        <div className="w-full min-w-0 sm:pl-3 md:pl-8 lg:pl-14 text-center sm:text-left">
          <h1
            data-kn-role="signature-cover-title"
            style={headingFontStyle}
            className="sig-script-name inline-block text-[clamp(2.35rem,9.2vw,5.35rem)] text-[var(--text-primary)] [overflow-wrap:anywhere] max-w-full min-w-0"
          >
            {brideHeading}
          </h1>
        </div>

        <div className="relative w-full flex items-center justify-center my-0.5 sm:my-1">
          <span className="flex-1 max-w-[110px] sm:max-w-[160px] h-px bg-[var(--accent)]/40" />
          <span
            data-kn-role="signature-cover-ampersand"
            style={secondaryTextStyle}
            className="sig-script-name text-[clamp(2.1rem,7vw,4rem)] text-[var(--accent)] leading-none mx-2 sm:mx-4"
          >
            &amp;
          </span>
          <span className="flex-1 max-w-[110px] sm:max-w-[160px] h-px bg-[var(--accent)]/40" />
        </div>

        <div className="w-full min-w-0 sm:pr-3 md:pr-8 lg:pr-14 text-center sm:text-right">
          <h1
            data-kn-role="signature-cover-title"
            style={headingFontStyle}
            className="sig-script-name inline-block text-[clamp(2.35rem,9.2vw,5.35rem)] text-[var(--text-primary)] [overflow-wrap:anywhere] max-w-full min-w-0"
          >
            {groomHeading}
          </h1>
        </div>
      </div>
    );

  const mainLayoutContent = (
    <div
      data-kn-role="signature-cover-stage"
      className="relative flex min-h-full w-full flex-col items-center justify-between px-4 sm:px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[calc(var(--kn-preview-header-h,0px)+max(1.25rem,env(safe-area-inset-top)))] text-center md:px-10 md:pb-6 lg:pb-8 md:pt-[calc(var(--kn-preview-header-h,0px)+1.5rem)]"
    >
      <div className="flex shrink-0 flex-col items-center max-w-full pt-1">
        {showMonogram && (
          <motion.span
            data-inv-cover-monogram="true"
            initial={isEditorMode ? false : "hidden"}
            animate="visible"
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.1 }}
            style={secondaryTextStyle}
            className="mb-1.5 sm:mb-2 sig-script-name text-3xl sm:text-4xl text-[var(--accent)] leading-none"
            aria-hidden="true"
          >
            {monogram}
          </motion.span>
        )}

        {resolvedCover.label && (
          <motion.p
            initial={isEditorMode ? false : "hidden"}
            animate="visible"
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.25 }}
            style={secondaryTextStyle}
            className="eyebrow text-[var(--text-secondary)] max-w-full [overflow-wrap:anywhere]"
          >
            {resolvedCover.label}
          </motion.p>
        )}
      </div>

      <div className="min-h-4 sm:min-h-6 md:min-h-4 w-full flex-1" aria-hidden="true" />

      <div className="flex w-full max-w-3xl shrink-0 flex-col items-center min-w-0">
        <motion.div
          initial={isEditorMode ? false : "hidden"}
          animate="visible"
          variants={fadeUp}
          transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.25 }}
          className="w-full flex flex-col items-center min-w-0"
        >
          {coupleHeadingBlock}
        </motion.div>

        {showFlourish && (
          <motion.div
            initial={isEditorMode ? false : "hidden"}
            animate="visible"
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.4 }}
            className="mb-2 sm:mb-2.5 md:mb-3"
          >
            <Flourish className="mx-auto w-28 sm:w-32 text-[var(--accent)]/65 md:w-40" />
          </motion.div>
        )}

        {displayDate && (
          <motion.p
            initial={isEditorMode ? false : "hidden"}
            animate="visible"
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.48 }}
            style={secondaryTextStyle}
            className="mb-3 sm:mb-3.5 font-body text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] md:text-sm max-w-full tabular-nums [overflow-wrap:anywhere]"
          >
            {displayDate}
          </motion.p>
        )}

        {showGuestName && (
          <motion.div
            initial={isEditorMode ? false : "hidden"}
            animate="visible"
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.56 }}
            className="mb-3.5 sm:mb-4 flex flex-col items-center max-w-full min-w-0"
          >
            <p
              style={secondaryTextStyle}
              className="mb-1 font-display text-xs italic text-[var(--text-secondary)] md:text-sm max-w-full [overflow-wrap:anywhere]"
            >
              {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
            </p>

            <p
              style={secondaryTextStyle}
              className="border-b border-[var(--accent)]/50 px-4 sm:px-6 pb-1.5 font-display text-base sm:text-lg capitalize text-[var(--text-primary)] md:text-xl [overflow-wrap:anywhere] max-w-full"
            >
              {props.guestName}
            </p>
          </motion.div>
        )}

        <div className="flex flex-col items-center max-w-full pt-1">
          <motion.button
            type="button"
            initial={
              isEditorMode
                ? false
                : reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 1.08, y: -6 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={
              isEditorMode
                ? { duration: 0 }
                : reduceMotion
                  ? { duration: 0.4, delay: 0.65 }
                  : { type: "spring", stiffness: 260, damping: 22, delay: 0.65 }
            }
            whileHover={
              isEditorMode || reduceMotion || isEntering
                ? undefined
                : { scale: 1.04, rotate: -2 }
            }
            whileTap={
              isEditorMode || reduceMotion || isEntering
                ? undefined
                : { scale: 0.93 }
            }
            onClick={(e) => {
              if (isEditorMode) {
                e.stopPropagation();
              }
              handleEnter();
            }}
            disabled={!isEditorMode && isEntering}
            data-kn-role="signature-open-btn"
            aria-label={isEditorMode ? "Pilih sampul undangan" : "Buka undangan"}
            className="relative h-20 w-20 min-[390px]:h-24 min-[390px]:w-24 sm:h-28 sm:w-28 md:h-32 md:w-32 rounded-full cursor-pointer select-none touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] disabled:pointer-events-none"
          >
            {!isEditorMode && isEntering && !reduceMotion ? (
              <>
                <motion.span
                  className="absolute inset-0 block"
                  style={{ transformOrigin: "50% 100%" }}
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                  animate={{ x: -16, y: 10, rotate: -12, opacity: 0 }}
                  transition={{ duration: 0.65, ease: [0.4, 0, 0.9, 0.6] }}
                >
                  <WaxSeal monogram={monogram} half="left" className="h-full w-full" />
                </motion.span>
                <motion.span
                  className="absolute inset-0 block"
                  style={{ transformOrigin: "50% 100%" }}
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                  animate={{ x: 16, y: 10, rotate: 12, opacity: 0 }}
                  transition={{ duration: 0.65, ease: [0.4, 0, 0.9, 0.6] }}
                >
                  <WaxSeal monogram={monogram} half="right" className="h-full w-full" />
                </motion.span>
              </>
            ) : (
              <WaxSeal monogram={monogram} className="h-full w-full" />
            )}
          </motion.button>

          <motion.p
            initial={isEditorMode ? false : { opacity: 0 }}
            animate={{ opacity: isEntering ? 0 : 1 }}
            transition={{
              duration: isEditorMode ? 0 : 0.55,
              delay: isEditorMode ? 0 : isEntering ? 0 : 0.85,
            }}
            style={secondaryTextStyle}
            className="mt-1.5 font-display text-xs italic text-[var(--text-secondary)] md:text-sm max-w-full [overflow-wrap:anywhere]"
            aria-hidden="true"
          >
            {resolvedCover.openHint ?? "Ketuk segel untuk membuka"}
          </motion.p>
        </div>
      </div>
    </div>
  );

  if (isEditorMode) {
    return (
      <div
        data-inv-cover=""
        data-inv-cover-editor="true"
        data-kn-template-component="signature-opening"
        data-inv-render-mode="editor"
        onClick={() => props.onSelectInEditor?.()}
        className={`group relative w-full min-h-[680px] md:min-h-[780px] flex flex-col overflow-hidden bg-[var(--bg-primary)] cursor-pointer transition-shadow ${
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
            Sampul Undangan
          </span>
        </div>

        {backgroundNode}

        {showCornerFrame && (
          <div className="pointer-events-none absolute inset-0 text-[var(--accent-muted)]">
            <CornerFrame />
          </div>
        )}

        <div className="relative z-10 flex flex-1 min-h-full">{mainLayoutContent}</div>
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
      transition={{ duration: reduceMotion ? 0.4 : 0.95, ease: [0.76, 0, 0.24, 1] }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[var(--bg-primary)]"
    >
      {backgroundNode}

      {showCornerFrame && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isEntering ? 0 : 1 }}
          transition={{ duration: 1, delay: isEntering ? 0 : 0.3 }}
          style={{ top: "var(--kn-preview-header-h, 0px)" }}
          className="pointer-events-none absolute inset-x-0 bottom-0 text-[var(--accent-muted)]"
        >
          <CornerFrame />
        </motion.div>
      )}

      {mainLayoutContent}
    </motion.div>
  );
}
