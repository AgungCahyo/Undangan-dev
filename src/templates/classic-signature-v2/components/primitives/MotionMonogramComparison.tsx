"use client";

import { motion } from "motion/react";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";
import {
  GUILLOCHE_INNER_ROSETTE,
  GUILLOCHE_OUTER_WAVE,
  splitMonogramLetters,
} from "../SignatureV2Motifs";

/**
 * Motion SVG pathLength comparison implementation for Prototype 1 & Prototype 2
 * head-to-head benchmarking against GSAP DrawSVGPlugin.
 */
export function MotionMonogramComparison({
  monogram = "S & D",
}: {
  monogram?: string;
}) {
  const reduceMotion = useHydratedReducedMotion();
  const { left, right } = splitMonogramLetters(monogram);

  return (
    <div className="relative inline-flex items-center justify-center w-40 h-40 sm:w-48 sm:h-48 select-none">
      <svg viewBox="0 0 240 240" fill="none" className="w-full h-full" aria-hidden="true">
        <motion.path
          d={GUILLOCHE_OUTER_WAVE}
          stroke="#9c7c46"
          strokeWidth="0.65"
          strokeOpacity="0.68"
          initial={reduceMotion ? false : { pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 0.68 }}
          transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.circle
          cx="120"
          cy="120"
          r="82"
          stroke="#191714"
          strokeWidth="1.05"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d={GUILLOCHE_INNER_ROSETTE}
          stroke="#9c7c46"
          strokeWidth="0.55"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.0, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span
          className="text-4xl tracking-[-0.04em] -mr-2 -translate-y-1 text-[#141210]"
          style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
        >
          {left}
        </span>
        <span
          className="text-sm italic px-1 text-[#8e6f3d]"
          style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
        >
          &amp;
        </span>
        <span
          className="text-4xl tracking-[-0.04em] -ml-2 translate-y-1 text-[#141210]"
          style={{ fontFamily: 'var(--font-italiana), Georgia, serif' }}
        >
          {right}
        </span>
      </div>
    </div>
  );
}
