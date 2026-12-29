"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

const EG_EASE: [number, number, number, number] = [0.19, 1, 0.22, 1];
const EG_VIEWPORT = { once: true, amount: "some" as const };

/** Masked clip-path headline / broadsheet reveal */
export function EditorialMaskReveal({
  children,
  className = "",
  delay = 0,
  from = "bottom",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  from?: "bottom" | "left" | "right" | "center";
}) {
  const { disabled } = useTemplateMotion("editorial");
  if (disabled) return <div className={className}>{children}</div>;

  const initialClip =
    from === "left"
      ? "inset(0 100% 0 0)"
      : from === "right"
        ? "inset(0 0 0 100%)"
        : from === "center"
          ? "inset(0 18% 0 18%)"
          : "inset(0 0 100% 0)";

  return (
    <motion.div
      initial={{ clipPath: initialClip, opacity: 0.2, y: from === "bottom" ? 14 : 0 }}
      whileInView={{ clipPath: "inset(0 0% 0 0%)", opacity: 1, y: 0 }}
      viewport={EG_VIEWPORT}
      transition={{ duration: 0.72, delay, ease: EG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Couple / Event plate curtain frame opening from left or right */
export function EditorialPlateCurtain({
  children,
  className = "",
  delay = 0,
  side = "left",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  side?: "left" | "right";
}) {
  const { disabled } = useTemplateMotion("editorial");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{
        clipPath: side === "left" ? "inset(0 14% 0 0)" : "inset(0 0 0 14%)",
        opacity: 0,
        x: side === "left" ? -16 : 16,
      }}
      whileInView={{
        clipPath: "inset(0 0% 0 0%)",
        opacity: 1,
        x: 0,
      }}
      viewport={EG_VIEWPORT}
      transition={{ duration: 0.78, delay, ease: EG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Accent ornament follow-through settle (subtle tilt + scale) */
export function EditorialAccentSettle({
  children,
  className = "",
  delay = 0.14,
  tilt = -4,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  tilt?: number;
}) {
  const { disabled } = useTemplateMotion("editorial");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, rotate: tilt }}
      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
      viewport={EG_VIEWPORT}
      transition={{ duration: 0.68, delay, ease: EG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Gallery scale-crop reveal inside overflow-hidden frame */
export function EditorialCropReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { disabled } = useTemplateMotion("editorial");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.055 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={EG_VIEWPORT}
      transition={{ duration: 0.76, delay, ease: EG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Cadenced staggered reveal for countdown cells & story rows */
export function EditorialRhythmItem({
  children,
  className = "",
  delay = 0,
  x = 0,
  y = 14,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  x?: number;
  y?: number;
}) {
  const { disabled } = useTemplateMotion("editorial");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, x, y, scale: 0.985 }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={EG_VIEWPORT}
      transition={{ duration: 0.62, delay, ease: EG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
