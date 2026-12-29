"use client";

import { useId, type ReactNode } from "react";
import { motion } from "motion/react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";

export const OCEAN_EASE: readonly [number, number, number, number] = [0.22, 1, 0.36, 1];
export const OCEAN_VIEWPORT = { once: true, amount: "some" as const };

function useOceanMotionDisabled(): boolean {
  const { renderMode = "published" } = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  return renderMode === "editor" || Boolean(reduceMotion);
}

/**
 * Engraved scalloped shell crest with pearl dot and radiating lines.
 * Original vector artwork inheriting `currentColor`.
 */
export function CoastalEngravedShell({
  className = "w-14 h-10",
  draw = false,
  delay = 0,
}: {
  className?: string;
  draw?: boolean;
  delay?: number;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldDraw = draw && !disabled;

  return (
    <svg
      viewBox="0 0 88 58"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Outer scalloped crown */}
      <motion.path
        d="M14 44C12 37 14 29 19 24C21 17 28 11 36 10C39 6 49 6 52 10C60 11 67 17 69 24C74 29 76 37 74 44"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldDraw ? { pathLength: 0, opacity: 0.2 } : false}
        animate={shouldDraw ? { pathLength: 1, opacity: 1 } : undefined}
        transition={shouldDraw ? { duration: 1.15, delay, ease: OCEAN_EASE } : undefined}
      />
      {/* Base hinge & lower lip */}
      <motion.path
        d="M14 44C26 42 36 47 44 47C52 47 62 42 74 44"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        initial={shouldDraw ? { pathLength: 0, opacity: 0.2 } : false}
        animate={shouldDraw ? { pathLength: 1, opacity: 1 } : undefined}
        transition={shouldDraw ? { duration: 0.9, delay: delay + 0.2, ease: OCEAN_EASE } : undefined}
      />
      <path
        d="M32 49C36 52 52 52 56 49"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeOpacity="0.72"
        strokeLinecap="round"
      />
      {/* Engraving ribs */}
      {[
        "M44 46L44 10",
        "M41 45L35 12",
        "M47 45L53 12",
        "M38 45L26 17",
        "M50 45L62 17",
        "M35 44L19 25",
        "M53 44L69 25",
      ].map((d, i) => (
        <motion.path
          key={d}
          d={d}
          stroke="currentColor"
          strokeWidth="0.75"
          strokeOpacity="0.7"
          strokeLinecap="round"
          initial={shouldDraw ? { pathLength: 0, opacity: 0 } : false}
          animate={shouldDraw ? { pathLength: 1, opacity: 0.72 } : undefined}
          transition={
            shouldDraw
              ? { duration: 0.7, delay: delay + 0.35 + i * 0.04, ease: OCEAN_EASE }
              : undefined
          }
        />
      ))}
      {/* Inner pearl highlight */}
      <circle cx="44" cy="46.5" r="2.6" fill="currentColor" fillOpacity="0.9" />
      <circle cx="44" cy="46.5" r="4.6" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.45" />
    </svg>
  );
}

/**
 * Fine botanical olive/sea-laurel engraving branch.
 */
export function CoastalBotanicalBranch({
  className = "w-28 h-20",
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 72"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${flip ? "-scale-x-100" : ""} ${className}`}
    >
      <path
        d="M8 62C30 48 64 29 108 16"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeOpacity="0.78"
      />
      {/* Paired engraving leaves */}
      {[
        "M26 51C20 43 21 33 27 29C31 35 31 44 26 51Z",
        "M28 50C36 53 45 50 48 44C41 42 33 44 28 50Z",
        "M48 39C42 31 44 21 51 17C54 24 53 33 48 39Z",
        "M50 38C58 42 68 39 71 33C64 31 56 32 50 38Z",
        "M70 29C65 21 67 13 74 9C76 15 75 23 70 29Z",
        "M72 28C80 31 89 29 93 23C86 21 78 22 72 28Z",
        "M94 20C93 13 98 8 106 7C104 14 99 19 94 20Z",
      ].map((d, idx) => (
        <path
          key={d}
          d={d}
          stroke="currentColor"
          strokeWidth="0.85"
          strokeOpacity={idx % 2 === 0 ? "0.72" : "0.58"}
          fill="currentColor"
          fillOpacity={idx % 2 === 0 ? "0.08" : "0.04"}
        />
      ))}
      <circle cx="111" cy="14" r="1.8" fill="currentColor" fillOpacity="0.65" />
    </svg>
  );
}

/**
 * Multi-layered engraved ocean tide waves for Cover floor & Closing horizon.
 */
export function CoastalWaveEngraving({
  className = "w-full h-16 sm:h-24",
  ambient = false,
}: {
  className?: string;
  ambient?: boolean;
}) {
  const disabled = useOceanMotionDisabled();
  const uid = useId();
  const gradId = `cn-wave-${uid.replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 1200 120"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g data-cn-ambient={ambient && !disabled ? "wave" : undefined}>
        <path
          d="M-60 64C120 34 260 94 460 58C640 26 820 88 1020 52C1120 34 1200 50 1260 62V120H-60V64Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M-60 64C120 34 260 94 460 58C640 26 820 88 1020 52C1120 34 1200 50 1260 62"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeOpacity="0.52"
        />
        <path
          d="M-40 80C160 52 320 108 520 74C720 40 900 100 1100 66C1165 56 1220 68 1260 76"
          stroke="currentColor"
          strokeWidth="0.78"
          strokeOpacity="0.34"
        />
        <path
          d="M-20 96C180 72 360 118 560 88C760 58 940 110 1140 82C1190 75 1230 84 1260 90"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeOpacity="0.22"
        />
      </g>
    </svg>
  );
}

/**
 * Fine celestial compass rose dial used in Countdown & cover accents.
 */
export function CoastalCompassDial({
  className = "w-24 h-24",
  inViewDraw = false,
}: {
  className?: string;
  inViewDraw?: boolean;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldDraw = inViewDraw && !disabled;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${className}`}
    >
      <motion.circle
        cx="60"
        cy="60"
        r="52"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.5"
        initial={shouldDraw ? { pathLength: 0, opacity: 0.2 } : false}
        whileInView={shouldDraw ? { pathLength: 1, opacity: 0.5 } : undefined}
        viewport={OCEAN_VIEWPORT}
        transition={shouldDraw ? { duration: 1.2, ease: OCEAN_EASE } : undefined}
      />
      <circle cx="60" cy="60" r="45" stroke="currentColor" strokeWidth="0.6" strokeOpacity="0.28" strokeDasharray="2 5" />
      <circle cx="60" cy="60" r="18" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.32" />
      {/* Cardinal ticks */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const len = deg % 90 === 0 ? 11 : 6;
        const rad = (deg * Math.PI) / 180;
        const x1 = 60 + Math.cos(rad) * (52 - len);
        const y1 = 60 + Math.sin(rad) * (52 - len);
        const x2 = 60 + Math.cos(rad) * 52;
        const y2 = 60 + Math.sin(rad) * 52;
        return (
          <line
            key={deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth={deg % 90 === 0 ? "1.1" : "0.7"}
            strokeOpacity={deg % 90 === 0 ? "0.7" : "0.35"}
          />
        );
      })}
      {/* Four-point nautical star */}
      <motion.path
        d="M60 18L65 55L102 60L65 65L60 102L55 65L18 60L55 55L60 18Z"
        stroke="currentColor"
        strokeWidth="0.95"
        fill="currentColor"
        fillOpacity="0.08"
        initial={shouldDraw ? { scale: 0.72, opacity: 0 } : false}
        whileInView={shouldDraw ? { scale: 1, opacity: 1 } : undefined}
        viewport={OCEAN_VIEWPORT}
        transition={shouldDraw ? { duration: 0.9, delay: 0.2, ease: OCEAN_EASE } : undefined}
      />
      <circle cx="60" cy="60" r="2.6" fill="currentColor" fillOpacity="0.9" />
    </svg>
  );
}

/**
 * Crescent moon with luminous concentric halo rings.
 */
export function CoastalMoonHalo({
  className = "w-20 h-20",
  ambient = true,
}: {
  className?: string;
  ambient?: boolean;
}) {
  const disabled = useOceanMotionDisabled();
  const uid = useId();
  const maskId = `cn-moon-${uid.replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="100" height="100" fill="black" />
          <circle cx="50" cy="50" r="19" fill="white" />
          <circle cx="59" cy="43" r="16" fill="black" />
        </mask>
      </defs>
      <circle
        data-cn-ambient={ambient && !disabled ? "halo" : undefined}
        cx="50"
        cy="50"
        r="41"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeOpacity="0.28"
        strokeDasharray="2 4"
      />
      <circle cx="50" cy="50" r="32" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.34" />
      <rect x="28" y="28" width="44" height="44" fill="currentColor" mask={`url(#${maskId})`} fillOpacity="0.9" />
      {/* Tiny guiding stars */}
      <circle data-cn-ambient={ambient && !disabled ? "twinkle" : undefined} cx="72" cy="30" r="1.4" fill="currentColor" />
      <circle cx="26" cy="34" r="1.1" fill="currentColor" fillOpacity="0.6" />
      <circle cx="77" cy="62" r="1" fill="currentColor" fillOpacity="0.5" />
    </svg>
  );
}

/**
 * Fine celestial constellation line accent for Quote / Ayat section.
 */
export function CoastalConstellation({
  className = "w-56 h-12",
}: {
  className?: string;
}) {
  const disabled = useOceanMotionDisabled();

  return (
    <svg
      viewBox="0 0 260 44"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${className}`}
    >
      <motion.path
        d="M16 26L68 18L130 28L192 14L244 24"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeOpacity="0.38"
        initial={disabled ? false : { pathLength: 0, opacity: 0.2 }}
        whileInView={disabled ? undefined : { pathLength: 1, opacity: 0.45 }}
        viewport={OCEAN_VIEWPORT}
        transition={disabled ? undefined : { duration: 1.25, ease: OCEAN_EASE }}
      />
      {[
        [16, 26, 2],
        [68, 18, 2.2],
        [130, 28, 3],
        [192, 14, 2.2],
        [244, 24, 2],
      ].map(([cx, cy, r], i) => (
        <g key={`${cx}-${cy}`}>
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="currentColor"
            fillOpacity={i === 2 ? "0.9" : "0.68"}
          />
          {i === 2 && (
            <path
              d="M130 16L131.5 26.5L142 28L131.5 29.5L130 40L128.5 29.5L118 28L128.5 26.5L130 16Z"
              fill="currentColor"
              fillOpacity="0.55"
            />
          )}
        </g>
      ))}
      <circle cx="42" cy="11" r="1" fill="currentColor" fillOpacity="0.4" />
      <circle cx="158" cy="10" r="1" fill="currentColor" fillOpacity="0.4" />
      <circle cx="218" cy="34" r="1" fill="currentColor" fillOpacity="0.38" />
    </svg>
  );
}

/**
 * Corner flourish ornament with thin double hairline and pearl terminal.
 */
export function CoastalCornerFlourish({
  corner,
  className = "w-9 h-9",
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
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={transform ? { transform } : undefined}
      className={`pointer-events-none select-none ${className}`}
    >
      <path d="M2 40V10C2 5.6 5.6 2 10 2H40" stroke="currentColor" strokeWidth="1.05" strokeOpacity="0.72" />
      <path d="M7 35V12C7 9.2 9.2 7 12 7H35" stroke="currentColor" strokeWidth="0.65" strokeOpacity="0.42" />
      <path d="M2 16C8 16 16 8 16 2" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.48" />
      <circle cx="8" cy="8" r="2" fill="currentColor" fillOpacity="0.85" />
    </svg>
  );
}

/**
 * Full-bleed thin antique-gold architectural border with engraved corner flourishes.
 */
export function CoastalGalaCornerBorder() {
  return (
    <div
      className="pointer-events-none absolute inset-2.5 top-[calc(var(--kn-preview-header-h,0px)+0.625rem)] sm:inset-x-5 sm:bottom-5 sm:top-[calc(var(--kn-preview-header-h,0px)+1.25rem)] z-10 overflow-hidden text-[var(--cn-gold)]"
      aria-hidden="true"
    >
      <div className="relative h-full w-full border border-[var(--cn-gold)]/34">
        <div className="absolute inset-[5px] border border-[var(--cn-gold)]/16" />
        <CoastalCornerFlourish corner="tl" className="absolute top-0 left-0 w-7 h-7 sm:w-10 sm:h-10" />
        <CoastalCornerFlourish corner="tr" className="absolute top-0 right-0 w-7 h-7 sm:w-10 sm:h-10" />
        <CoastalCornerFlourish corner="bl" className="absolute bottom-0 left-0 w-7 h-7 sm:w-10 sm:h-10" />
        <CoastalCornerFlourish corner="br" className="absolute bottom-0 right-0 w-7 h-7 sm:w-10 sm:h-10" />
      </div>
    </div>
  );
}

/**
 * Oceanic wave & pearl engraved rule divider.
 */
export function CoastalHorizonRule({
  className = "",
  variant = "pearl",
}: {
  className?: string;
  variant?: "pearl" | "wave" | "compass";
}) {
  if (variant === "wave") {
    return (
      <svg
        viewBox="0 0 220 20"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className={`h-5 w-48 text-[var(--cn-gold)] pointer-events-none ${className}`}
      >
        <path
          d="M4 10C22 3 40 17 58 10C76 3 94 17 110 10C126 3 144 17 162 10C180 3 198 17 216 10"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeOpacity="0.72"
        />
        <circle cx="110" cy="10" r="2.8" fill="var(--cn-midnight)" stroke="currentColor" strokeWidth="1" />
        <circle cx="110" cy="10" r="1.2" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 200 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`h-5 w-44 text-[var(--cn-gold)] pointer-events-none ${className}`}
    >
      <path d="M4 10H82M118 10H196" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.58" />
      <path d="M100 3L105 10L100 17L95 10L100 3Z" stroke="currentColor" strokeWidth="0.95" fill="currentColor" fillOpacity="0.16" />
      <circle cx="88" cy="10" r="1.5" fill="currentColor" fillOpacity="0.8" />
      <circle cx="112" cy="10" r="1.5" fill="currentColor" fillOpacity="0.8" />
    </svg>
  );
}

/**
 * Lightweight ambient moonlight reflection layer drifting across midnight navy canvas.
 * Pure compositor transform/opacity; disabled automatically in editor & reduced-motion.
 */
export function CoastalWaterLightAmbient({
  className = "",
}: {
  className?: string;
}) {
  const disabled = useOceanMotionDisabled();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        data-cn-ambient={disabled ? undefined : "waterlight"}
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[140%] h-[58%] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(197, 165, 114, 0.14) 0%, rgba(41, 76, 99, 0.22) 38%, transparent 72%)",
        }}
      />
      <div
        data-cn-ambient={disabled ? undefined : "halo"}
        className="absolute -bottom-28 left-1/2 -translate-x-1/2 w-[130%] h-[46%] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(41, 76, 99, 0.24) 0%, rgba(19, 43, 67, 0.18) 46%, transparent 76%)",
        }}
      />
    </div>
  );
}

/**
 * Double-arch antique gold SVG hairline outline wrapping cover portrait photo.
 */
export function CoastalDoubleArchOutline({
  draw = false,
  delay = 0.15,
}: {
  draw?: boolean;
  delay?: number;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldDraw = draw && !disabled;

  return (
    <svg
      viewBox="0 0 260 350"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute -inset-2 sm:-inset-3 w-[calc(100%+1rem)] sm:w-[calc(100%+1.5rem)] h-[calc(100%+1rem)] sm:h-[calc(100%+1.5rem)] text-[var(--cn-gold)] z-10"
    >
      <motion.path
        d="M6 344V130C6 61 61 6 130 6C199 6 254 61 254 130V344H6Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeOpacity="0.82"
        initial={shouldDraw ? { pathLength: 0, opacity: 0.2 } : false}
        animate={shouldDraw ? { pathLength: 1, opacity: 0.85 } : undefined}
        transition={shouldDraw ? { duration: 1.35, delay, ease: OCEAN_EASE } : undefined}
      />
      <motion.path
        d="M14 336V132C14 68 66 16 130 16C194 16 246 68 246 132V336H14Z"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeOpacity="0.44"
        initial={shouldDraw ? { pathLength: 0, opacity: 0 } : false}
        animate={shouldDraw ? { pathLength: 1, opacity: 0.45 } : undefined}
        transition={shouldDraw ? { duration: 1.15, delay: delay + 0.2, ease: OCEAN_EASE } : undefined}
      />
      <circle cx="130" cy="6" r="2.8" fill="currentColor" fillOpacity="0.92" />
    </svg>
  );
}

/**
 * Distinct oceanic reveal primitives — never generic fade-up everywhere.
 */
export function CoastalMotionReveal({
  children,
  variant = "poise",
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  variant?: "poise" | "mask" | "halo" | "horizon";
  delay?: number;
  className?: string;
}) {
  const disabled = useOceanMotionDisabled();

  if (disabled) {
    return (
      <div data-kn-reveal="static" className={className}>
        {children}
      </div>
    );
  }

  if (variant === "mask") {
    return (
      <motion.div
        data-kn-reveal=""
        initial={{ opacity: 0.35, clipPath: "inset(14% 0% 0% 0% round 9999px 9999px 4px 4px)" }}
        whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0% round 9999px 9999px 4px 4px)" }}
        viewport={OCEAN_VIEWPORT}
        transition={{ duration: 0.95, delay, ease: OCEAN_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  if (variant === "halo") {
    return (
      <motion.div
        data-kn-reveal=""
        initial={{ opacity: 0, scale: 0.94 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={OCEAN_VIEWPORT}
        transition={{ duration: 0.9, delay, ease: OCEAN_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  if (variant === "horizon") {
    return (
      <motion.div
        data-kn-reveal=""
        initial={{ opacity: 0, x: -14 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={OCEAN_VIEWPORT}
        transition={{ duration: 0.72, delay, ease: OCEAN_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      data-kn-reveal=""
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={OCEAN_VIEWPORT}
      transition={{ duration: 0.76, delay, ease: OCEAN_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export type CoastalBannerMotif = "shell" | "moon" | "compass" | "wave" | "constellation" | "pearl";

export function CoastalSectionBanner({
  title,
  subtitle,
  eyebrow,
  motif = "pearl",
}: {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  motif?: CoastalBannerMotif;
}) {
  return (
    <header className="mb-12 md:mb-16 text-center space-y-3 relative">
      <div className="flex justify-center text-[var(--cn-gold)]">
        {motif === "shell" && <CoastalEngravedShell className="w-14 h-9" />}
        {motif === "moon" && <CoastalMoonHalo className="w-14 h-14" ambient={false} />}
        {motif === "compass" && <CoastalCompassDial className="w-14 h-14" />}
        {motif === "constellation" && <CoastalConstellation className="w-48 h-9" />}
        {motif === "wave" && <CoastalHorizonRule variant="wave" />}
        {motif === "pearl" && <CoastalHorizonRule variant="pearl" />}
      </div>
      {eyebrow && <p className="eyebrow text-[var(--cn-gold)]/85">{eyebrow}</p>}
      {title && (
        <h2 className="font-display text-[clamp(1.9rem,4vw,3rem)] leading-[1.12] tracking-[0.02em] text-[var(--cn-pearl)] break-words">
          {title}
        </h2>
      )}
      {motif !== "wave" && motif !== "pearl" && (
        <div className="flex justify-center pt-0.5">
          <CoastalHorizonRule variant="pearl" />
        </div>
      )}
      {subtitle && (
        <p className="font-body text-sm sm:text-[0.95rem] text-[var(--cn-pearl-muted)] max-w-lg mx-auto leading-relaxed break-words">
          {subtitle}
        </p>
      )}
    </header>
  );
}
