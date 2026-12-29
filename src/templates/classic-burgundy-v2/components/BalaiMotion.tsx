"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

/**
 * Classic Burgundy v2 (Balai Keraton) — Stately Ceremonial Motion Choreography
 * Compositor-only GPU properties (transform, opacity, clip-path).
 * Respects editor mode and prefers-reduced-motion.
 */

export const BALAI_EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];
export const BALAI_SETTLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const BK_VIEWPORT = { once: true, amount: "some" as const };

export function BalaiPendopoReveal({
  children,
  className = "",
  delay = 0,
  duration = 0.82,
  disabled = false,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  disabled?: boolean;
  immediate?: boolean;
}) {
  const { disabled: motionDisabled } = useTemplateMotion("ceremonial");
  if (disabled || motionDisabled) {
    return <div className={className}>{children}</div>;
  }

  const initial = { opacity: 0, clipPath: "inset(10% 0% 10% 0%)", y: 12 };
  const target = { opacity: 1, clipPath: "inset(0% 0% 0% 0%)", y: 0 };

  return (
    <motion.div
      className={className}
      initial={initial}
      {...(immediate
        ? { animate: target }
        : { whileInView: target, viewport: BK_VIEWPORT })}
      transition={{ duration, delay, ease: BALAI_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BalaiDiptychGlide({
  children,
  className = "",
  side = "left",
  delay = 0,
  duration = 0.74,
  distance = 22,
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  side?: "left" | "right" | "up";
  delay?: number;
  duration?: number;
  distance?: number;
  disabled?: boolean;
}) {
  const { disabled: motionDisabled } = useTemplateMotion("ceremonial");
  if (disabled || motionDisabled) {
    return <div className={className}>{children}</div>;
  }

  const initial =
    side === "left"
      ? { opacity: 0, x: -distance, y: 6 }
      : side === "right"
        ? { opacity: 0, x: distance, y: 6 }
        : { opacity: 0, y: distance };

  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={BK_VIEWPORT}
      transition={{ duration, delay, ease: BALAI_SETTLE_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BalaiCrestSettle({
  children,
  className = "",
  fromRotate = -5,
  delay = 0.14,
  duration = 0.8,
  disabled = false,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  fromRotate?: number;
  delay?: number;
  duration?: number;
  disabled?: boolean;
  immediate?: boolean;
}) {
  const { disabled: motionDisabled } = useTemplateMotion("ceremonial");
  if (disabled || motionDisabled) {
    return <div className={className}>{children}</div>;
  }

  const initial = { opacity: 0, scale: 0.91, rotate: fromRotate };
  const target = { opacity: 1, scale: 1, rotate: 0 };

  return (
    <motion.div
      className={className}
      initial={initial}
      {...(immediate
        ? { animate: target }
        : { whileInView: target, viewport: BK_VIEWPORT })}
      transition={{ duration, delay, ease: BALAI_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BalaiArchFrame({
  children,
  className = "",
  delay = 0,
  duration = 0.88,
  disabled = false,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  disabled?: boolean;
  immediate?: boolean;
}) {
  const { disabled: motionDisabled } = useTemplateMotion("ceremonial");
  if (disabled || motionDisabled) {
    return <div className={`overflow-hidden ${className}`}>{children}</div>;
  }

  const initial = { opacity: 0, scale: 1.05, clipPath: "inset(8% 0% 0% 0%)" };
  const target = { opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" };

  return (
    <motion.div
      className={`overflow-hidden ${className}`}
      initial={initial}
      {...(immediate
        ? { animate: target }
        : { whileInView: target, viewport: BK_VIEWPORT })}
      transition={{ duration, delay, ease: BALAI_SETTLE_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BalaiProcessionTick({
  children,
  className = "",
  index = 0,
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
  disabled?: boolean;
}) {
  const { disabled: motionDisabled } = useTemplateMotion("ceremonial");
  if (disabled || motionDisabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={BK_VIEWPORT}
      transition={{ duration: 0.62, delay: 0.08 * index, ease: BALAI_EASE }}
    >
      {children}
    </motion.div>
  );
}
