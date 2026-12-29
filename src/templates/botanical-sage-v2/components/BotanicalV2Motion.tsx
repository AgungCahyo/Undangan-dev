"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

/**
 * Botanical Sage v2 — Glasshouse Herbarium Motion Choreography
 * Compositor-only GPU properties (transform, opacity, clip-path).
 * Respects editor mode (immediately static) and prefers-reduced-motion.
 */

export const BOTANICAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const BOTANICAL_SETTLE_EASE: [number, number, number, number] = [0.25, 0.9, 0.35, 1];
const BS2_VIEWPORT = { once: true, amount: "some" as const };

export function BotanicalV2CanopyReveal({
  children,
  className = "",
  delay = 0,
  duration = 0.72,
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
  const { disabled: motionDisabled } = useTemplateMotion("organic");
  if (disabled || motionDisabled) {
    return <div className={className}>{children}</div>;
  }

  const initial = { opacity: 0, clipPath: "inset(8% 0% 8% 0% round 12px)", y: 12 };
  const target = { opacity: 1, clipPath: "inset(0% 0% 0% 0% round 0px)", y: 0 };

  return (
    <motion.div
      className={className}
      initial={initial}
      {...(immediate
        ? { animate: target }
        : { whileInView: target, viewport: BS2_VIEWPORT })}
      transition={{ duration, delay, ease: BOTANICAL_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BotanicalV2FoliageSlide({
  children,
  className = "",
  side = "left",
  delay = 0,
  duration = 0.68,
  distance = 20,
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
  const { disabled: motionDisabled } = useTemplateMotion("organic");
  if (disabled || motionDisabled) {
    return <div className={className}>{children}</div>;
  }

  const initial =
    side === "left"
      ? { opacity: 0, x: -distance, y: 8 }
      : side === "right"
        ? { opacity: 0, x: distance, y: 8 }
        : { opacity: 0, y: distance };

  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={BS2_VIEWPORT}
      transition={{ duration, delay, ease: BOTANICAL_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BotanicalV2SpecimenSettle({
  children,
  className = "",
  fromRotate = -7,
  delay = 0.15,
  duration = 0.78,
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
  const { disabled: motionDisabled } = useTemplateMotion("organic");
  if (disabled || motionDisabled) {
    return <div className={className}>{children}</div>;
  }

  const initial = { opacity: 0, scale: 0.9, rotate: fromRotate };
  const target = { opacity: 1, scale: 1, rotate: 0 };

  return (
    <motion.div
      className={className}
      initial={initial}
      {...(immediate
        ? { animate: target }
        : { whileInView: target, viewport: BS2_VIEWPORT })}
      transition={{ duration, delay, ease: BOTANICAL_SETTLE_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BotanicalV2ApertureFrame({
  children,
  className = "",
  delay = 0,
  duration = 0.85,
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
  const { disabled: motionDisabled } = useTemplateMotion("organic");
  if (disabled || motionDisabled) {
    return <div className={`overflow-hidden ${className}`}>{children}</div>;
  }

  const initial = { opacity: 0, scale: 1.06, clipPath: "inset(6% 4% 6% 4%)" };
  const target = { opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" };

  return (
    <motion.div
      className={`overflow-hidden ${className}`}
      initial={initial}
      {...(immediate
        ? { animate: target }
        : { whileInView: target, viewport: BS2_VIEWPORT })}
      transition={{ duration, delay, ease: BOTANICAL_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BotanicalV2SeasonTick({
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
  const { disabled: motionDisabled } = useTemplateMotion("organic");
  if (disabled || motionDisabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={BS2_VIEWPORT}
      transition={{ duration: 0.56, delay: 0.07 * index, ease: BOTANICAL_EASE }}
    >
      {children}
    </motion.div>
  );
}
