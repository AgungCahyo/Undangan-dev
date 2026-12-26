"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";
import { Check, Copy } from "lucide-react";

export interface AnimatePlateButtonProps {
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  label: string;
  monogram?: string;
  ariaLabel?: string;
  variant?: "ink" | "champagne-outline" | "ivory-outline";
  disableMotion?: boolean;
  className?: string;
  leadingVisual?: ReactNode;
  "data-kn-role"?: string;
}

/**
 * Adapted from Animate UI spring button & interactive feedback primitives (MIT).
 * Provides crisp couturier plate styling, >= 44px hit area, subtle spring compression,
 * and progressive hairline bevel sweep on hover.
 */
export function AnimatePlateButton({
  onClick,
  label,
  monogram,
  ariaLabel,
  variant = "ink",
  disableMotion = false,
  className = "",
  leadingVisual,
  "data-kn-role": dataKnRole,
}: AnimatePlateButtonProps) {
  const reduceMotion = useHydratedReducedMotion();
  const staticOnly = disableMotion || Boolean(reduceMotion);

  const variantClasses =
    variant === "ivory-outline"
      ? "bg-transparent text-[#f7f2e7] border border-[#d2b47c]/70 hover:bg-[#d2b47c] hover:text-[#161412]"
      : variant === "champagne-outline"
        ? "bg-[#f8f3e9] text-[#171513] border border-[#9f7e48]/65 hover:bg-[#171513] hover:text-[#f8f3e9]"
        : "bg-[#171513] text-[#f7f2e7] border border-[#9f7e48]/60 hover:bg-[#2a2520] hover:border-[#d2b47c]";

  return (
    <motion.button
      type="button"
      data-kn-role={dataKnRole}
      aria-label={ariaLabel ?? label}
      onClick={onClick}
      whileHover={staticOnly ? undefined : { y: -1.5 }}
      whileTap={staticOnly ? undefined : { scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      className={`group relative inline-flex items-center justify-center gap-3 min-h-[46px] px-6 sm:px-7 py-2.5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.24em] transition-colors cursor-pointer overflow-hidden ${variantClasses} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] border border-current opacity-20 transition-opacity group-hover:opacity-45"
      />
      {leadingVisual ? (
        <span className="relative z-10 inline-flex items-center shrink-0">
          {leadingVisual}
        </span>
      ) : monogram ? (
        <span
          aria-hidden="true"
          className="relative z-10 inline-flex items-center justify-center pr-2.5 border-r border-current/25 font-display text-sm tracking-[0.14em]"
          style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
        >
          {monogram}
        </span>
      ) : null}
      <span className="relative z-10">{label}</span>
    </motion.button>
  );
}

/**
 * Animated copy-to-clipboard button adapted from Animate UI copy feedback pattern (MIT).
 */
export function AnimateCopyBadgeButton({
  copied,
  onClick,
  label = "Salin",
  copiedLabel = "Tersalin",
  disableMotion = false,
}: {
  copied: boolean;
  onClick: () => void;
  label?: string;
  copiedLabel?: string;
  disableMotion?: boolean;
}) {
  const reduceMotion = useHydratedReducedMotion();
  const staticOnly = disableMotion || Boolean(reduceMotion);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={staticOnly ? undefined : { scale: 0.96 }}
      className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-[11px] uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
        copied
          ? "bg-[#171513] text-[#f7f2e7] border-[#171513]"
          : "bg-transparent text-[#171513] border-[#171513]/30 hover:border-[#9f7e48] hover:text-[#7c5d2c]"
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="copied"
            initial={staticOnly ? false : { opacity: 0, scale: 0.75 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={staticOnly ? undefined : { opacity: 0, scale: 0.75 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copiedLabel}</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={staticOnly ? false : { opacity: 0, scale: 0.75 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={staticOnly ? undefined : { opacity: 0, scale: 0.75 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{label}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
