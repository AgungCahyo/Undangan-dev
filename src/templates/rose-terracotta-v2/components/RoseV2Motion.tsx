"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

const TERRACOTTA_EASE = [0.22, 0.9, 0.3, 1] as const;

export function RoseV2ArchCurtain({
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
  const { disabled } = useTemplateMotion("artistic");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{
        opacity: 0.72,
        clipPath: "inset(14% 0% 0% 0% round 999px 999px 6px 6px)",
        scale: 1.03,
      }}
      {...(immediate
        ? { animate: { opacity: 1, clipPath: "inset(0% 0% 0% 0% round 999px 999px 6px 6px)", scale: 1 } }
        : {
            whileInView: {
              opacity: 1,
              clipPath: "inset(0% 0% 0% 0% round 999px 999px 6px 6px)",
              scale: 1,
            },
            viewport: { once: true, amount: "some" },
          })}
      transition={{ duration: 0.85, delay, ease: TERRACOTTA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RoseV2TerracottaSlide({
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
  const { disabled } = useTemplateMotion("artistic");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  const offset =
    from === "left"
      ? { x: -18, y: 0 }
      : from === "right"
        ? { x: 18, y: 0 }
        : { x: 0, y: 16 };

  return (
    <motion.div
      initial={{ opacity: 0.01, ...offset }}
      {...(immediate
        ? { animate: { opacity: 1, x: 0, y: 0 } }
        : {
            whileInView: { opacity: 1, x: 0, y: 0 },
            viewport: { once: true, amount: "some" },
          })}
      transition={{ duration: 0.72, delay, ease: TERRACOTTA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RoseV2ClayStampSettle({
  children,
  className = "",
  delay = 0.08,
  initialRotate = -7,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  initialRotate?: number;
  immediate?: boolean;
}) {
  const { disabled } = useTemplateMotion("artistic");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.01, scale: 0.88, rotate: initialRotate }}
      {...(immediate
        ? { animate: { opacity: 1, scale: 1, rotate: 0 } }
        : {
            whileInView: { opacity: 1, scale: 1, rotate: 0 },
            viewport: { once: true, amount: "some" },
          })}
      transition={{ duration: 0.68, delay, ease: TERRACOTTA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RoseV2PetalFloat({
  children,
  className = "",
  delay = 0.05,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { disabled } = useTemplateMotion("artistic");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.01, scale: 0.96, y: 10 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.92, delay, ease: TERRACOTTA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RoseV2SunTick({
  children,
  className = "",
  index = 0,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
}) {
  const { disabled } = useTemplateMotion("artistic");

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.01, y: 14, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.56,
        delay: index * 0.08,
        ease: TERRACOTTA_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
