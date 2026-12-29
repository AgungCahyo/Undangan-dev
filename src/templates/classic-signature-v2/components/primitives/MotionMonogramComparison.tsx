"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";
import { SIGNATURE_V2_ASSETS, splitMonogramLetters } from "../SignatureV2Motifs";

/**
 * Motion monogram comparison component backed by transparent raster wreath ornament.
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
      <motion.div
        initial={reduceMotion ? false : { opacity: 0.25, scale: 0.9, rotate: -6 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
        className="w-full h-full flex items-center justify-center"
      >
        <Image
          src={SIGNATURE_V2_ASSETS.crestWreath}
          alt=""
          aria-hidden="true"
          width={388}
          height={446}
          unoptimized
          className="w-full h-full object-contain pointer-events-none select-none"
        />
      </motion.div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span
          className="text-3xl sm:text-4xl tracking-[-0.04em] -mr-2 -translate-y-1 text-[#141210]"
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
          className="text-3xl sm:text-4xl tracking-[-0.04em] -ml-2 translate-y-1 text-[#141210]"
          style={{ fontFamily: 'var(--font-italiana), Georgia, serif' }}
        >
          {right}
        </span>
      </div>
    </div>
  );
}
