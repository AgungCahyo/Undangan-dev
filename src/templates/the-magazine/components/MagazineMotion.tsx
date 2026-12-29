"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

const MG_EASE: [number, number, number, number] = [0.16, 1, 0.24, 1];
const MG_VIEWPORT = { once: true, amount: "some" as const };

/** Sharp broadsheet press-reveal for headlines & epigraphs */
export function MagazinePressReveal({
  children,
  className = "",
  delay = 0,
  from = "bottom",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  from?: "bottom" | "left" | "right";
}) {
  const { disabled } = useTemplateMotion("magazine");
  if (disabled) return <div className={className}>{children}</div>;

  const initialClip =
    from === "left"
      ? "inset(0 100% 0 0)"
      : from === "right"
        ? "inset(0 0 0 100%)"
        : "inset(0 0 100% 0)";

  return (
    <motion.div
      initial={{ clipPath: initialClip, opacity: 0.25, y: from === "bottom" ? 12 : 0 }}
      whileInView={{ clipPath: "inset(0 0% 0 0%)", opacity: 1, y: 0 }}
      viewport={MG_VIEWPORT}
      transition={{ duration: 0.64, delay, ease: MG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Directional editorial column slide for spreads & story rows */
export function MagazineColumnGlide({
  children,
  className = "",
  delay = 0,
  side = "left",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  side?: "left" | "right" | "up";
}) {
  const { disabled } = useTemplateMotion("magazine");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{
        opacity: 0,
        x: side === "left" ? -18 : side === "right" ? 18 : 0,
        y: side === "up" ? 16 : 6,
      }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={MG_VIEWPORT}
      transition={{ duration: 0.6, delay, ease: MG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Camera shutter / plate aperture reveal for editorial photographs */
export function MagazineAperture({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { disabled } = useTemplateMotion("magazine");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0.15, clipPath: "inset(6% 0 6% 0)", scale: 1.045 }}
      whileInView={{ opacity: 1, clipPath: "inset(0% 0 0% 0)", scale: 1 }}
      viewport={MG_VIEWPORT}
      transition={{ duration: 0.72, delay, ease: MG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Ink stamp / seal settle with subtle rotation landing */
export function MagazineStampSettle({
  children,
  className = "",
  delay = 0.16,
  fromRotate = -9,
  toRotate = -2,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  fromRotate?: number;
  toRotate?: number;
}) {
  const { disabled } = useTemplateMotion("magazine");
  if (disabled) {
    return (
      <div className={className} style={{ transform: `rotate(${toRotate}deg)` }}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.12, rotate: fromRotate }}
      whileInView={{ opacity: 1, scale: 1, rotate: toRotate }}
      viewport={MG_VIEWPORT}
      transition={{ duration: 0.56, delay, ease: MG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Crisp staggered tick entry for countdown numbers */
export function MagazineTickCell({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { disabled } = useTemplateMotion("magazine");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={MG_VIEWPORT}
      transition={{ duration: 0.5, delay, ease: MG_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
