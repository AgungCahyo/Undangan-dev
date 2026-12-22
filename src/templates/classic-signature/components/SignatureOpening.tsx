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

  const unoptimized = shouldUseUnoptimizedImage(resolvedCover.image);
  const blurUrl = unoptimized ? undefined : getBlurDataURL(resolvedCover.image);

  const backgroundNode = (
    <div className="absolute inset-0">
      {isEditorMode ? (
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

      <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-primary)]/50 via-transparent via-45% to-[var(--bg-primary)]/92" />
    </div>
  );

  const coupleHeadingBlock =
    layoutVariant === "centered" ? (
      <div
        data-inv-cover-layout="centered"
        className="relative w-full max-w-2xl flex flex-col items-center text-center mb-5 md:mb-7 space-y-1.5"
      >
        <h1
          data-kn-role="signature-cover-title"
          style={headingFontStyle}
          className="font-maellen text-[clamp(2.4rem,7.5vw,5rem)] leading-[0.98] text-[var(--text-primary)] break-words max-w-full"
        >
          {brideHeading}
        </h1>
        <span
          style={secondaryTextStyle}
          className="font-maellen italic text-[clamp(2rem,5vw,3.5rem)] text-[var(--accent)]/85 leading-none"
        >
          &amp;
        </span>
        <h1
          data-kn-role="signature-cover-title"
          style={headingFontStyle}
          className="font-maellen text-[clamp(2.4rem,7.5vw,5rem)] leading-[0.98] text-[var(--text-primary)] break-words max-w-full"
        >
          {groomHeading}
        </h1>
      </div>
    ) : layoutVariant === "editorial" ? (
      <div
        data-inv-cover-layout="editorial"
        className="relative w-full max-w-2xl flex flex-col items-center text-center border-y border-[var(--accent)]/35 py-4 md:py-5 mb-5 md:mb-7 space-y-2"
      >
        <h1
          data-kn-role="signature-cover-title"
          style={headingFontStyle}
          className="font-maellen text-[clamp(2.25rem,7vw,4.5rem)] leading-[1.02] text-[var(--text-primary)] break-words max-w-full"
        >
          {brideHeading}{" "}
          <span
            style={secondaryTextStyle}
            className="italic text-[var(--accent)]/90 font-normal"
          >
            &amp;
          </span>{" "}
          {groomHeading}
        </h1>
      </div>
    ) : (
      <div
        data-inv-cover-layout="asymmetric"
        className="relative w-full max-w-3xl flex flex-col items-center mb-5 md:mb-7"
      >
        <div className="w-full md:pl-4 lg:pl-12 text-left">
          <h1
            data-kn-role="signature-cover-title"
            style={headingFontStyle}
            className="font-maellen text-[clamp(2.4rem,8vw,5.5rem)] leading-[0.95] text-[var(--text-primary)] break-words max-w-full"
          >
            {brideHeading}
          </h1>
        </div>

        <div className="relative w-full flex items-center justify-center my-1 md:my-2">
          <span className="absolute left-0 top-1/2 w-[25%] h-px bg-[var(--accent)]/35" />
          <span
            style={secondaryTextStyle}
            className="font-maellen italic text-[clamp(2.6rem,7vw,5rem)] text-[var(--accent)]/85 leading-none"
          >
            &amp;
          </span>
          <span className="absolute right-0 top-1/2 w-[25%] h-px bg-[var(--accent)]/35" />
        </div>

        <div className="w-full md:pr-4 lg:pr-12 text-right">
          <h1
            data-kn-role="signature-cover-title"
            style={headingFontStyle}
            className="font-maellen text-[clamp(2.4rem,8vw,5.5rem)] leading-[0.95] text-[var(--text-primary)] break-words max-w-full"
          >
            {groomHeading}
          </h1>
        </div>
      </div>
    );

  const mainLayoutContent = (
    <div
      data-kn-role="signature-cover-stage"
      className="relative flex h-full min-h-[inherit] flex-col items-center justify-between px-5 pb-7 pt-8 text-center md:px-10 md:pb-10 md:pt-10"
    >
      <div className="flex shrink-0 flex-col items-center">
        {showMonogram && (
          <motion.span
            data-inv-cover-monogram="true"
            initial={isEditorMode ? false : "hidden"}
            animate="visible"
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.1 }}
            style={secondaryTextStyle}
            className="mb-2 font-maellen text-2xl text-[var(--accent)] md:text-3xl"
            aria-hidden="true"
          >
            {monogram}
          </motion.span>
        )}

        <motion.p
          initial={isEditorMode ? false : "hidden"}
          animate="visible"
          variants={fadeUp}
          transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.25 }}
          style={secondaryTextStyle}
          className="eyebrow text-[var(--text-tertiary)]"
        >
          {resolvedCover.label}
        </motion.p>
      </div>

      <div className="min-h-10 w-full flex-1" aria-hidden="true" />

      <div className="flex w-full max-w-3xl shrink-0 flex-col items-center">
        <motion.div
          initial={isEditorMode ? false : "hidden"}
          animate="visible"
          variants={fadeUp}
          transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.4 }}
          className="w-full flex flex-col items-center"
        >
          {coupleHeadingBlock}
        </motion.div>

        {showFlourish && (
          <motion.div
            initial={isEditorMode ? false : "hidden"}
            animate="visible"
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 1.1 }}
            className="mb-3 md:mb-4"
          >
            <Flourish className="mx-auto w-32 text-[var(--accent)]/55 md:w-44" />
          </motion.div>
        )}

        <motion.p
          initial={isEditorMode ? false : "hidden"}
          animate="visible"
          variants={fadeUp}
          transition={{ ...easeOut, delay: isEditorMode ? 0 : 1.2 }}
          style={secondaryTextStyle}
          className="mb-4 font-body text-xs tracking-[0.08em] text-[var(--text-secondary)] md:text-sm"
        >
          {displayDate}
        </motion.p>

        {showGuestName && (
          <motion.div
            initial={isEditorMode ? false : "hidden"}
            animate="visible"
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 1.3 }}
            className="mb-5 flex flex-col items-center max-w-full"
          >
            <p
              style={secondaryTextStyle}
              className="mb-1.5 font-display text-xs italic text-[var(--text-tertiary)] md:text-sm"
            >
              {resolvedCover.guestGreetingLabel ?? "Kepada Yth. Bapak/Ibu/Saudara/i"}
            </p>

            <p
              style={secondaryTextStyle}
              className="border-b border-[var(--accent)]/40 px-6 pb-1.5 font-display text-lg capitalize text-[var(--text-primary)] md:text-xl break-words max-w-full"
            >
              {props.guestName}
            </p>
          </motion.div>
        )}

        <div className="flex flex-col items-center">
          <motion.button
            type="button"
            initial={
              isEditorMode
                ? false
                : reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 1.4, y: -16 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={
              isEditorMode
                ? { duration: 0 }
                : reduceMotion
                  ? { duration: 0.5, delay: 1.45 }
                  : { type: "spring", stiffness: 260, damping: 20, delay: 1.45 }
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
            aria-label={isEditorMode ? "Pilih sampul undangan" : "Buka undangan"}
            className="relative h-28 w-28 sm:h-32 sm:w-32 md:h-36 md:w-36 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] disabled:pointer-events-none"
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
              duration: isEditorMode ? 0 : 0.8,
              delay: isEditorMode ? 0 : isEntering ? 0 : 2.1,
            }}
            style={secondaryTextStyle}
            className="mt-1 font-display text-xs italic text-[var(--text-tertiary)] md:text-sm"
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
            Sampul Undangan
          </span>
        </div>

        {backgroundNode}

        {showCornerFrame && (
          <div className="text-[var(--accent-muted)]">
            <CornerFrame />
          </div>
        )}

        {mainLayoutContent}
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
          className="text-[var(--accent-muted)]"
        >
          <CornerFrame />
        </motion.div>
      )}

      {mainLayoutContent}
    </motion.div>
  );
}
