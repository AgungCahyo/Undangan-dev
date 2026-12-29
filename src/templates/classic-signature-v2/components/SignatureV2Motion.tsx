"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

const CS2_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const CS2_VIEWPORT = { once: true, amount: "some" as const };

/** Dignified letterpress clip-path reveal for quotes, headers, and closing */
export function SignatureV2PressReveal({
  children,
  className = "",
  delay = 0,
  from = "bottom",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  from?: "bottom" | "center";
}) {
  const { disabled } = useTemplateMotion("signature");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{
        opacity: 0.15,
        clipPath: from === "center" ? "inset(0 20% 0 20%)" : "inset(0 0 100% 0)",
        y: from === "bottom" ? 12 : 0,
      }}
      whileInView={{
        opacity: 1,
        clipPath: "inset(0 0% 0 0%)",
        y: 0,
      }}
      viewport={CS2_VIEWPORT}
      transition={{ duration: 0.78, delay, ease: CS2_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Alternating dossier row & programme entry */
export function SignatureV2DossierSlide({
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
  const { disabled } = useTemplateMotion("signature");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{
        opacity: 0,
        x: side === "left" ? -18 : side === "right" ? 18 : 0,
        y: side === "up" ? 16 : 8,
      }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={CS2_VIEWPORT}
      transition={{ duration: 0.74, delay, ease: CS2_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Botanical spray & wax-seal follow-through settle */
export function SignatureV2SealSettle({
  children,
  className = "",
  delay = 0.18,
  tilt = -6,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  tilt?: number;
}) {
  const { disabled } = useTemplateMotion("signature");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, rotate: tilt }}
      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
      viewport={CS2_VIEWPORT}
      transition={{ duration: 0.72, delay, ease: CS2_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Staggered horological cadence for countdown cells */
export function SignatureV2CadenceCell({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { disabled } = useTemplateMotion("signature");
  if (disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={CS2_VIEWPORT}
      transition={{ duration: 0.62, delay, ease: CS2_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
