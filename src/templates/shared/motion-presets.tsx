"use client";

import type { ReactNode } from "react";
import { motion, type Transition } from "motion/react";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";

export type TemplateMotionPersonality =
  | "signature"
  | "editorial"
  | "organic"
  | "ceremonial"
  | "artistic"
  | "formal"
  | "minimal"
  | "heritage"
  | "magazine"
  | "garden"
  | "riviera"
  | "letter"
  | "atelier"
  | "noir"
  | "celebration";

export interface TemplateMotionPreset {
  personality: TemplateMotionPersonality;
  duration: number;
  fastDuration: number;
  ease: readonly [number, number, number, number];
  yOffset: number;
  xOffset: number;
  scaleFrom: number;
  staggerStep: number;
}

/**
 * Seven distinct, compositor-only (`transform` + `opacity`) motion personalities.
 * Every template keeps its own entrance rhythm without pulling in GSAP or Lottie.
 */
export const TEMPLATE_MOTION_PRESETS: Record<TemplateMotionPersonality, TemplateMotionPreset> = {
  // Classic Signature: gentle, romantic, unhurried handwriting settle
  signature: {
    personality: "signature",
    duration: 0.82,
    fastDuration: 0.45,
    ease: [0.22, 1, 0.36, 1],
    yOffset: 16,
    xOffset: 0,
    scaleFrom: 0.985,
    staggerStep: 0.08,
  },
  // Editorial Gold: crisp magazine page reveal, minimal vertical travel
  editorial: {
    personality: "editorial",
    duration: 0.68,
    fastDuration: 0.38,
    ease: [0.19, 1, 0.22, 1],
    yOffset: 12,
    xOffset: 0,
    scaleFrom: 0.99,
    staggerStep: 0.06,
  },
  // Botanical Sage: organic soft drift like pressed paper settling
  organic: {
    personality: "organic",
    duration: 0.92,
    fastDuration: 0.52,
    ease: [0.25, 0.8, 0.25, 1],
    yOffset: 18,
    xOffset: 0,
    scaleFrom: 0.975,
    staggerStep: 0.09,
  },
  // Classic Burgundy: stately ceremonial reveal with poised timing
  ceremonial: {
    personality: "ceremonial",
    duration: 0.88,
    fastDuration: 0.48,
    ease: [0.33, 1, 0.68, 1],
    yOffset: 14,
    xOffset: 0,
    scaleFrom: 0.98,
    staggerStep: 0.1,
  },
  // Rose Terracotta: warm artistic sway with gentle lift
  artistic: {
    personality: "artistic",
    duration: 0.78,
    fastDuration: 0.44,
    ease: [0.2, 0.9, 0.3, 1],
    yOffset: 16,
    xOffset: 0,
    scaleFrom: 0.97,
    staggerStep: 0.075,
  },
  // Coastal Navy: formal, measured, crisp linear deceleration
  formal: {
    personality: "formal",
    duration: 0.62,
    fastDuration: 0.34,
    ease: [0.16, 1, 0.3, 1],
    yOffset: 10,
    xOffset: 0,
    scaleFrom: 0.995,
    staggerStep: 0.055,
  },
  // Minimal Ivory: ultra-clean architectural fade with subtle precision
  minimal: {
    personality: "minimal",
    duration: 0.52,
    fastDuration: 0.28,
    ease: [0.25, 0.1, 0.25, 1],
    yOffset: 8,
    xOffset: 0,
    scaleFrom: 1,
    staggerStep: 0.045,
  },
  // The Heritage: delicate letterpress ink impression on warm cotton rag
  heritage: {
    personality: "heritage",
    duration: 0.96,
    fastDuration: 0.56,
    ease: [0.28, 0.85, 0.34, 1],
    yOffset: 10,
    xOffset: 0,
    scaleFrom: 0.988,
    staggerStep: 0.11,
  },
  // The Magazine: restrained broadsheet folio reveal, crisp editorial deceleration
  magazine: {
    personality: "magazine",
    duration: 0.58,
    fastDuration: 0.3,
    ease: [0.16, 1, 0.24, 1],
    yOffset: 14,
    xOffset: 0,
    scaleFrom: 0.992,
    staggerStep: 0.05,
  },
  // The Garden: gentle herbarium sheet settle like pressed petals drifting to rest
  garden: {
    personality: "garden",
    duration: 0.98,
    fastDuration: 0.5,
    ease: [0.24, 0.86, 0.32, 1],
    yOffset: 15,
    xOffset: 0,
    scaleFrom: 0.982,
    staggerStep: 0.085,
  },
  // The Riviera: warm sunlit Mediterranean tide glide with gentle coastal breeze deceleration
  riviera: {
    personality: "riviera",
    duration: 0.86,
    fastDuration: 0.44,
    ease: [0.22, 0.92, 0.3, 1],
    yOffset: 12,
    xOffset: 0,
    scaleFrom: 0.986,
    staggerStep: 0.075,
  },
  // The Letter: delicate ink-on-linen settle, unhurried like unfolding a personal letter
  letter: {
    personality: "letter",
    duration: 0.78,
    fastDuration: 0.4,
    ease: [0.24, 0.9, 0.32, 1],
    yOffset: 10,
    xOffset: 0,
    scaleFrom: 0.988,
    staggerStep: 0.08,
  },
  // The Atelier: kinetic exhibition reveal, crisp architectural deceleration with confident snap
  atelier: {
    personality: "atelier",
    duration: 0.64,
    fastDuration: 0.32,
    ease: [0.18, 0.96, 0.24, 1],
    yOffset: 20,
    xOffset: 0,
    scaleFrom: 0.978,
    staggerStep: 0.065,
  },
  // The Noir: slow atmospheric cinema frame fade-up with luminous deceleration
  noir: {
    personality: "noir",
    duration: 0.94,
    fastDuration: 0.46,
    ease: [0.22, 0.88, 0.28, 1],
    yOffset: 16,
    xOffset: 0,
    scaleFrom: 0.98,
    staggerStep: 0.095,
  },
  // The Celebration: upbeat poster pop with subtle joyful overshoot and brisk settle
  celebration: {
    personality: "celebration",
    duration: 0.56,
    fastDuration: 0.28,
    ease: [0.22, 1.16, 0.36, 1],
    yOffset: 22,
    xOffset: 0,
    scaleFrom: 0.955,
    staggerStep: 0.06,
  },
};

export function useTemplateMotion(personality: TemplateMotionPersonality) {
  const { renderMode = "published" } = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  const isEditorMode = renderMode === "editor";
  const preset = TEMPLATE_MOTION_PRESETS[personality];
  const disabled = isEditorMode || Boolean(reduceMotion);

  const transition: Transition = {
    duration: preset.duration,
    ease: preset.ease as [number, number, number, number],
  };

  return { preset, disabled, isEditorMode, reduceMotion: Boolean(reduceMotion), transition };
}

/**
 * Scroll-safe section/element reveal inspired by editorial motion primitives.
 * - Disabled completely in editor mode so content is always immediately selectable.
 * - Respects `prefers-reduced-motion`.
 * - Uses `viewport={{ once: true, amount: "some" }}` so tall mobile sections never stall hidden.
 */
export function TemplateReveal({
  personality,
  children,
  className = "",
  delay = 0,
  direction = "up",
}: {
  personality: TemplateMotionPersonality;
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "down" | "left" | "right" | "none";
}) {
  const { preset, disabled } = useTemplateMotion(personality);

  if (disabled) {
    return (
      <div key="static" data-kn-reveal="static" className={className}>
        {children}
      </div>
    );
  }

  const dist = preset.yOffset;
  const initialOffset =
    direction === "up"
      ? { y: dist, x: 0 }
      : direction === "down"
        ? { y: -dist, x: 0 }
        : direction === "left"
          ? { x: dist, y: 0 }
          : direction === "right"
            ? { x: -dist, y: 0 }
            : { x: 0, y: 0 };

  return (
    <motion.div
      key="motion"
      data-kn-reveal=""
      initial={{
        opacity: 0,
        scale: preset.scaleFrom,
        ...initialOffset,
      }}
      whileInView={{
        opacity: 1,
        scale: 1,
        x: 0,
        y: 0,
      }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: preset.duration,
        delay,
        ease: preset.ease as [number, number, number, number],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle hairline rule draw animation for dividers across templates.
 */
export function TemplateDividerReveal({
  personality,
  className = "h-px bg-[var(--border)]",
  origin = "center",
  delay = 0,
}: {
  personality: TemplateMotionPersonality;
  className?: string;
  origin?: "left" | "center" | "right";
  delay?: number;
}) {
  const { preset, disabled } = useTemplateMotion(personality);

  if (disabled) {
    return (
      <span
        key="static"
        data-kn-reveal="static"
        aria-hidden="true"
        className={`block ${className}`}
      />
    );
  }

  const originClass =
    origin === "left" ? "origin-left" : origin === "right" ? "origin-right" : "origin-center";

  return (
    <motion.span
      key="motion"
      data-kn-reveal=""
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0.4 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: preset.duration * 0.9,
        delay,
        ease: preset.ease as [number, number, number, number],
      }}
      className={`block ${originClass} ${className}`}
    />
  );
}

/**
 * Shared accessible backdrop image layer for Quote and Story sections.
 * Supports customer-uploaded `backdropImage`, `backdropPosition`, and `backdropStyle`
 * while guaranteeing legible text contrast via a theme-aware scrim.
 */
export function TemplateSectionBackdrop({
  image,
  position = "center",
  overlayClass = "bg-[var(--bg-primary)]/84",
  opacityClass = "opacity-18",
}: {
  image?: string;
  position?: string;
  overlayClass?: string;
  opacityClass?: string;
}) {
  const src = image?.trim();
  if (!src) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        style={{ objectPosition: position }}
        className={`h-full w-full object-cover ${opacityClass}`}
      />
      <div className={`absolute inset-0 ${overlayClass}`} />
    </div>
  );
}
