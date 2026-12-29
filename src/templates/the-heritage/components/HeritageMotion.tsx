"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

const HERITAGE_EASE = [0.28, 0.85, 0.34, 1] as const;

export function HeritageFolioReveal({
  children,
  className = "",
  delay = 0,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const { disabled } = useTemplateMotion("heritage");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.01, y: 14, scale: 0.99 }}
      {...(immediate
        ? { animate: { opacity: 1, y: 0, scale: 1 } }
        : {
            whileInView: { opacity: 1, y: 0, scale: 1 },
            viewport: { once: true, amount: "some" },
          })}
      transition={{ duration: 0.86, delay, ease: HERITAGE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeritagePlateSlide({
  children,
  className = "",
  from = "up",
  delay = 0,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  from?: "left" | "right" | "up";
  delay?: number;
  immediate?: boolean;
}) {
  const { disabled } = useTemplateMotion("heritage");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  const offset =
    from === "left"
      ? { x: -16, y: 0 }
      : from === "right"
        ? { x: 16, y: 0 }
        : { x: 0, y: 14 };

  return (
    <motion.div
      initial={{ opacity: 0.01, ...offset }}
      {...(immediate
        ? { animate: { opacity: 1, x: 0, y: 0 } }
        : {
            whileInView: { opacity: 1, x: 0, y: 0 },
            viewport: { once: true, amount: "some" },
          })}
      transition={{ duration: 0.78, delay, ease: HERITAGE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeritageEngravingAperture({
  children,
  className = "",
  delay = 0.08,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const { disabled } = useTemplateMotion("heritage");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{
        opacity: 0.65,
        clipPath: "inset(10% 0% 0% 0% round 50% / 50%)",
        scale: 1.025,
      }}
      {...(immediate
        ? {
            animate: {
              opacity: 1,
              clipPath: "inset(0% 0% 0% 0% round 50% / 50%)",
              scale: 1,
            },
          }
        : {
            whileInView: {
              opacity: 1,
              clipPath: "inset(0% 0% 0% 0% round 50% / 50%)",
              scale: 1,
            },
            viewport: { once: true, amount: "some" },
          })}
      transition={{ duration: 0.9, delay, ease: HERITAGE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeritageSealSettle({
  children,
  className = "",
  delay = 0.1,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const { disabled } = useTemplateMotion("heritage");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.01, scale: 0.88, rotate: -6 }}
      {...(immediate
        ? { animate: { opacity: 1, scale: 1, rotate: 0 } }
        : {
            whileInView: { opacity: 1, scale: 1, rotate: 0 },
            viewport: { once: true, amount: "some" },
          })}
      transition={{ duration: 0.7, delay, ease: HERITAGE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeritageChronicleTick({
  children,
  className = "",
  index = 0,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
}) {
  const { disabled } = useTemplateMotion("heritage");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.01, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.58,
        delay: index * 0.08,
        ease: HERITAGE_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
