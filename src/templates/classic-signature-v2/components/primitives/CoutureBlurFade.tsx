"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";

export interface CoutureBlurFadeProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  offset?: number;
  disableMotion?: boolean;
  immediate?: boolean;
}

/**
 * Copied and adapted from Magic UI BlurFade (MIT License).
 * Keeps compositor-friendly opacity/transform settling while bypassing opacity gating
 * cleanly in Visual Editor mode and prefers-reduced-motion environments.
 */
export function CoutureBlurFade({
  children,
  className = "",
  delay = 0,
  duration = 0.62,
  offset = 10,
  disableMotion = false,
  immediate = false,
}: CoutureBlurFadeProps) {
  const reduceMotion = useHydratedReducedMotion();

  if (disableMotion || reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={immediate ? false : { opacity: 0.92, y: offset, filter: "blur(3px)" }}
      {...(immediate
        ? { animate: { opacity: 1, y: 0, filter: "blur(0px)" } }
        : {
            whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
            viewport: { once: true, amount: 0.12 },
          })}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
