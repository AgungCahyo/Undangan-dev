"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";

export const ATELIER_EASE: readonly [number, number, number, number] = [0.25, 0.85, 0.35, 1];
export const ATELIER_VIEWPORT = { once: true, amount: "some" as const };

function useAtelierMotionDisabled(): boolean {
  const { renderMode = "published" } = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  return renderMode === "editor" || Boolean(reduceMotion);
}

/**
 * Fine hand-drawn cosmos botanical stem extending gently along paper edges.
 * Original vector artwork inheriting `currentColor`.
 */
export function MinimalCosmosStem({
  className = "w-28 h-48",
  draw = false,
  delay = 0.1,
  flip = false,
  ambient = false,
}: {
  className?: string;
  draw?: boolean;
  delay?: number;
  flip?: boolean;
  ambient?: boolean;
}) {
  const disabled = useAtelierMotionDisabled();
  const shouldDraw = draw && !disabled;

  return (
    <svg
      viewBox="0 0 120 220"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-mi-ambient={ambient && !disabled ? "sway" : undefined}
      className={`pointer-events-none select-none ${flip ? "-scale-x-100" : ""} ${className}`}
    >
      {/* Main graceful stem */}
      <motion.path
        d="M52 214C54 176 48 134 62 94C69 72 72 58 76 42"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        initial={shouldDraw ? { pathLength: 0, opacity: 0.25 } : false}
        animate={shouldDraw ? { pathLength: 1, opacity: 0.85 } : undefined}
        transition={shouldDraw ? { duration: 1.3, delay, ease: ATELIER_EASE } : undefined}
      />
      {/* Secondary bud branch */}
      <motion.path
        d="M54 146C40 132 29 124 22 108"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeLinecap="round"
        strokeOpacity="0.72"
        initial={shouldDraw ? { pathLength: 0, opacity: 0 } : false}
        animate={shouldDraw ? { pathLength: 1, opacity: 0.72 } : undefined}
        transition={shouldDraw ? { duration: 0.9, delay: delay + 0.35, ease: ATELIER_EASE } : undefined}
      />
      {/* Slender cosmos foliage */}
      <path d="M51 168C38 164 26 169 18 176" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.6" strokeLinecap="round" />
      <path d="M56 154C68 148 80 140 88 130" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.6" strokeLinecap="round" />
      <path d="M60 120C74 116 86 119 96 126" stroke="currentColor" strokeWidth="0.72" strokeOpacity="0.52" strokeLinecap="round" />
      {/* Cosmos open blossom petals */}
      <motion.g
        initial={shouldDraw ? { scale: 0.75, opacity: 0 } : false}
        animate={shouldDraw ? { scale: 1, opacity: 1 } : undefined}
        transition={shouldDraw ? { duration: 0.85, delay: delay + 0.55, ease: ATELIER_EASE } : undefined}
        style={{ transformOrigin: "76px 38px" }}
      >
        <path d="M76 38C66 26 62 12 72 8C79 13 80 26 76 38Z" stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.06" />
        <path d="M76 38C82 22 93 12 102 18C101 27 89 35 76 38Z" stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.05" />
        <path d="M76 38C88 34 102 36 106 46C98 52 84 48 76 38Z" stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.06" />
        <path d="M76 38C64 42 50 38 46 28C54 22 68 28 76 38Z" stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.05" />
        <path d="M76 38C66 48 64 62 72 68C80 61 81 48 76 38Z" stroke="currentColor" strokeWidth="0.85" fill="currentColor" fillOpacity="0.04" />
        <circle cx="76" cy="38" r="3.4" fill="currentColor" fillOpacity="0.65" />
        <circle cx="76" cy="38" r="6" stroke="currentColor" strokeWidth="0.6" strokeOpacity="0.38" strokeDasharray="1.5 2.5" />
      </motion.g>
      {/* Closed bud */}
      <path d="M22 108C17 101 16 93 20 89C25 94 26 102 22 108Z" stroke="currentColor" strokeWidth="0.85" fill="currentColor" fillOpacity="0.08" />
    </svg>
  );
}

/**
 * Fine eucalyptus sprig curving gracefully with delicate oval leaves.
 */
export function MinimalEucalyptusBranch({
  className = "w-28 h-24",
  flip = false,
  inViewDraw = false,
}: {
  className?: string;
  flip?: boolean;
  inViewDraw?: boolean;
}) {
  const disabled = useAtelierMotionDisabled();
  const shouldDraw = inViewDraw && !disabled;

  return (
    <svg
      viewBox="0 0 120 110"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${flip ? "-scale-x-100" : ""} ${className}`}
    >
      <motion.path
        d="M12 98C34 74 62 46 104 16"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinecap="round"
        initial={shouldDraw ? { pathLength: 0, opacity: 0.2 } : false}
        whileInView={shouldDraw ? { pathLength: 1, opacity: 0.8 } : undefined}
        viewport={ATELIER_VIEWPORT}
        transition={shouldDraw ? { duration: 1.05, ease: ATELIER_EASE } : undefined}
      />
      {[
        { cx: 30, cy: 76, rx: 11, ry: 6.5, r: -42 },
        { cx: 40, cy: 84, rx: 10, ry: 6, r: 24 },
        { cx: 48, cy: 56, rx: 10.5, ry: 6.2, r: -48 },
        { cx: 58, cy: 65, rx: 9.5, ry: 5.5, r: 18 },
        { cx: 68, cy: 38, rx: 9.5, ry: 5.6, r: -44 },
        { cx: 78, cy: 48, rx: 8.5, ry: 5.2, r: 16 },
        { cx: 88, cy: 24, rx: 7.5, ry: 4.6, r: -35 },
      ].map((leaf, i) => (
        <ellipse
          key={i}
          cx={leaf.cx}
          cy={leaf.cy}
          rx={leaf.rx}
          ry={leaf.ry}
          transform={`rotate(${leaf.r} ${leaf.cx} ${leaf.cy})`}
          stroke="currentColor"
          strokeWidth="0.82"
          strokeOpacity="0.72"
          fill="currentColor"
          fillOpacity={i % 2 === 0 ? "0.08" : "0.04"}
        />
      ))}
    </svg>
  );
}

/**
 * Fine editorial white orchid illustration.
 */
export function MinimalWhiteOrchid({
  className = "w-16 h-16",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${className}`}
    >
      <path d="M40 40C30 24 28 12 40 8C52 12 50 24 40 40Z" stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.06" />
      <path d="M40 40C20 34 8 34 8 46C14 56 28 52 40 40Z" stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.07" />
      <path d="M40 40C60 34 72 34 72 46C66 56 52 52 40 40Z" stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.07" />
      <path d="M40 40C28 54 24 68 34 72C40 66 42 54 40 40Z" stroke="currentColor" strokeWidth="0.82" fill="currentColor" fillOpacity="0.04" />
      <path d="M40 40C52 54 56 68 46 72C40 66 38 54 40 40Z" stroke="currentColor" strokeWidth="0.82" fill="currentColor" fillOpacity="0.04" />
      <circle cx="40" cy="40" r="3" stroke="currentColor" strokeWidth="0.85" fill="currentColor" fillOpacity="0.24" />
      <circle cx="40" cy="40" r="1" fill="currentColor" />
    </svg>
  );
}

/**
 * Delicate wildflower engraving sprig for Guestbook, Quote, and timeline accents.
 */
export function MinimalWildflowerSprig({
  className = "w-12 h-14",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 56 68"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${className}`}
    >
      <path d="M28 64C28 48 26 32 30 16" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M28 46C18 42 13 36 12 28" stroke="currentColor" strokeWidth="0.78" strokeLinecap="round" strokeOpacity="0.72" />
      <path d="M28 38C38 35 43 29 44 22" stroke="currentColor" strokeWidth="0.78" strokeLinecap="round" strokeOpacity="0.72" />
      <circle cx="30" cy="14" r="3.2" stroke="currentColor" strokeWidth="0.85" fill="currentColor" fillOpacity="0.14" />
      <circle cx="12" cy="26" r="2.2" stroke="currentColor" strokeWidth="0.78" />
      <circle cx="44" cy="20" r="2.2" stroke="currentColor" strokeWidth="0.78" />
    </svg>
  );
}

/**
 * Botanical corner spray ornament wrapping atelier cards and cover corners.
 */
export function MinimalBotanicalCornerSpray({
  corner,
  className = "w-20 h-20",
}: {
  corner: "tl" | "tr" | "bl" | "br";
  className?: string;
}) {
  const transform =
    corner === "tr"
      ? "scale(-1, 1)"
      : corner === "bl"
        ? "scale(1, -1)"
        : corner === "br"
          ? "scale(-1, -1)"
          : undefined;

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={transform ? { transform } : undefined}
      className={`pointer-events-none select-none ${className}`}
    >
      <path d="M6 88C6 46 46 6 88 6" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.45" />
      <path d="M12 68C16 40 38 18 68 12" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.65" strokeLinecap="round" />
      <ellipse cx="22" cy="48" rx="8" ry="4" transform="rotate(-55 22 48)" stroke="currentColor" strokeWidth="0.75" fill="currentColor" fillOpacity="0.06" />
      <ellipse cx="48" cy="22" rx="8" ry="4" transform="rotate(-15 48 22)" stroke="currentColor" strokeWidth="0.75" fill="currentColor" fillOpacity="0.06" />
      <circle cx="32" cy="32" r="2" fill="currentColor" fillOpacity="0.52" />
    </svg>
  );
}

/**
 * Organic atelier blind-emboss hairline frame with soft corner sprays (keeps MinimalArchitecturalGridFrame export alias intact).
 */
export function MinimalArchitecturalGridFrame() {
  return (
    <div
      className="pointer-events-none absolute inset-3 top-[calc(var(--kn-preview-header-h,0px)+0.75rem)] sm:inset-x-6 sm:bottom-6 sm:top-[calc(var(--kn-preview-header-h,0px)+1.5rem)] z-10 text-[var(--mi-taupe)]"
      aria-hidden="true"
    >
      <div className="relative h-full w-full border border-[var(--mi-taupe)]/28 rounded-[10px]">
        <div className="absolute inset-[6px] border border-[var(--mi-sage)]/45 rounded-[6px]" />
        <MinimalBotanicalCornerSpray corner="tl" className="absolute -top-1 -left-1 w-14 h-14 sm:w-20 sm:h-20 opacity-70" />
        <MinimalBotanicalCornerSpray corner="tr" className="absolute -top-1 -right-1 w-14 h-14 sm:w-20 sm:h-20 opacity-70" />
        <MinimalBotanicalCornerSpray corner="bl" className="absolute -bottom-1 -left-1 w-14 h-14 sm:w-20 sm:h-20 opacity-70" />
        <MinimalBotanicalCornerSpray corner="br" className="absolute -bottom-1 -right-1 w-14 h-14 sm:w-20 sm:h-20 opacity-70" />
      </div>
    </div>
  );
}

/**
 * Organic arch double hairline outline wrapping cover portrait photo.
 */
export function MinimalOrganicArchOutline({
  draw = false,
  delay = 0.14,
}: {
  draw?: boolean;
  delay?: number;
}) {
  const disabled = useAtelierMotionDisabled();
  const shouldDraw = draw && !disabled;

  return (
    <svg
      viewBox="0 0 260 340"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute -inset-2 sm:-inset-3 w-[calc(100%+1rem)] sm:w-[calc(100%+1.5rem)] h-[calc(100%+1rem)] sm:h-[calc(100%+1.5rem)] text-[var(--mi-taupe)] z-10"
    >
      <motion.path
        d="M8 332V128C8 58 62 8 130 8C198 8 252 58 252 128V332H8Z"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.65"
        initial={shouldDraw ? { pathLength: 0, opacity: 0.2 } : false}
        animate={shouldDraw ? { pathLength: 1, opacity: 0.65 } : undefined}
        transition={shouldDraw ? { duration: 1.35, delay, ease: ATELIER_EASE } : undefined}
      />
      <motion.path
        d="M16 324V130C16 66 68 18 130 18C192 18 244 66 244 130V324H16Z"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeOpacity="0.32"
        initial={shouldDraw ? { pathLength: 0, opacity: 0 } : false}
        animate={shouldDraw ? { pathLength: 1, opacity: 0.34 } : undefined}
        transition={shouldDraw ? { duration: 1.15, delay: delay + 0.22, ease: ATELIER_EASE } : undefined}
      />
    </svg>
  );
}

/**
 * Hand-drawn botanical divider with tiny central bud & leaves.
 */
export function MinimalHandDrawnDivider({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`h-5 w-44 text-[var(--mi-taupe)] pointer-events-none ${className}`}
    >
      <path d="M8 10C48 11 72 9 96 10M124 10C148 9 172 11 212 10" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.55" strokeLinecap="round" />
      <path d="M110 10C106 5 101 5 98 10C101 15 106 15 110 10Z" stroke="currentColor" strokeWidth="0.8" fill="currentColor" fillOpacity="0.08" />
      <path d="M110 10C114 5 119 5 122 10C119 15 114 15 110 10Z" stroke="currentColor" strokeWidth="0.8" fill="currentColor" fillOpacity="0.08" />
      <circle cx="110" cy="10" r="1.5" fill="currentColor" fillOpacity="0.72" />
    </svg>
  );
}

/**
 * Moving sunlit botanical shadow simulating natural afternoon window light across ivory cotton paper.
 */
export function MinimalWindowLightShadow({ className = "" }: { className?: string }) {
  const disabled = useAtelierMotionDisabled();

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div
        data-mi-ambient={disabled ? undefined : "windowlight"}
        className="absolute -top-24 -right-24 w-[65%] h-[110%] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(200, 194, 175, 0.28) 0%, rgba(238, 232, 220, 0.14) 48%, transparent 74%)",
        }}
      />
      <div
        className="absolute -bottom-24 -left-24 w-[55%] h-[75%] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.45) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}

/**
 * Calm falling botanical leaf accents used sparingly in the Closing section only.
 */
export function MinimalFallingLeaves() {
  const disabled = useAtelierMotionDisabled();
  if (disabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden">
      {[
        { left: "18%", delay: "0s" },
        { left: "78%", delay: "5.5s" },
        { left: "48%", delay: "10.5s" },
      ].map((leaf) => (
        <svg
          key={leaf.left}
          data-mi-ambient="leaf"
          style={{ left: leaf.left, animationDelay: leaf.delay }}
          viewBox="0 0 20 12"
          fill="none"
          className="absolute top-2 w-5 h-3 text-[var(--mi-taupe)]/55"
        >
          <path d="M1 6C6 1 14 1 19 6C14 11 6 11 1 6Z" stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.12" />
        </svg>
      ))}
    </div>
  );
}

/**
 * Distinct botanical atelier motion primitives (petal-mask, paper-lift, breeze-settle).
 */
export function MinimalBotanicalReveal({
  children,
  variant = "paper-lift",
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  variant?: "paper-lift" | "petal-mask" | "gentle-scale" | "breeze";
  delay?: number;
  className?: string;
}) {
  const disabled = useAtelierMotionDisabled();

  if (disabled) {
    return (
      <div data-kn-reveal="static" className={className}>
        {children}
      </div>
    );
  }

  if (variant === "petal-mask") {
    return (
      <motion.div
        data-kn-reveal=""
        initial={{ opacity: 0.35, clipPath: "inset(12% 0% 0% 0% round 9999px 9999px 6px 6px)" }}
        whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0% round 9999px 9999px 6px 6px)" }}
        viewport={ATELIER_VIEWPORT}
        transition={{ duration: 0.96, delay, ease: ATELIER_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  if (variant === "gentle-scale") {
    return (
      <motion.div
        data-kn-reveal=""
        initial={{ opacity: 0, scale: 0.96 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={ATELIER_VIEWPORT}
        transition={{ duration: 0.82, delay, ease: ATELIER_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  if (variant === "breeze") {
    return (
      <motion.div
        data-kn-reveal=""
        initial={{ opacity: 0, x: 10, y: 6 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={ATELIER_VIEWPORT}
        transition={{ duration: 0.82, delay, ease: ATELIER_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      data-kn-reveal=""
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={ATELIER_VIEWPORT}
      transition={{ duration: 0.78, delay, ease: ATELIER_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export type MinimalBannerMotif = "cosmos" | "eucalyptus" | "orchid" | "wildflower" | "divider";

/**
 * Romantic editorial section header (keeps `MinimalIndexHeading` alias for clean compatibility,
 * removing harsh monospace `[01]` brackets in favor of refined botanical motifs).
 */
export function MinimalIndexHeading({
  title,
  subtitle,
  eyebrow,
  motif = "divider",
}: {
  index?: string;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  motif?: MinimalBannerMotif;
}) {
  return (
    <header className="mb-12 md:mb-16 text-center flex flex-col items-center gap-3 relative">
      <div className="text-[var(--mi-taupe)] flex justify-center">
        {motif === "cosmos" && <MinimalCosmosStem className="w-12 h-20" />}
        {motif === "eucalyptus" && <MinimalEucalyptusBranch className="w-16 h-14" inViewDraw />}
        {motif === "orchid" && <MinimalWhiteOrchid className="w-12 h-12" />}
        {motif === "wildflower" && <MinimalWildflowerSprig className="w-10 h-12" />}
        {motif === "divider" && <MinimalHandDrawnDivider />}
      </div>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      {title && (
        <h2 className="font-display text-[clamp(2rem,4.2vw,3.1rem)] leading-[1.1] text-[var(--mi-ink)] break-words">
          {title}
        </h2>
      )}
      {motif !== "divider" && <MinimalHandDrawnDivider className="mt-0.5" />}
      {subtitle && (
        <p className="font-body text-sm sm:text-[0.95rem] text-[var(--mi-ink-soft)] max-w-lg leading-relaxed break-words">
          {subtitle}
        </p>
      )}
    </header>
  );
}
