"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";

export const OCEAN_EASE: readonly [number, number, number, number] = [0.22, 1, 0.36, 1];
export const OCEAN_VIEWPORT = { once: true, amount: "some" as const };

export const COASTAL_ASSETS = {
  shellCrest: "/images/templates/coastal-navy/shell-crest.webp",
  botanicalCoral: "/images/templates/coastal-navy/botanical-coral.webp",
  seaFanRight: "/images/templates/coastal-navy/sea-fan-right.webp",
  moonCompass: "/images/templates/coastal-navy/moon-compass.webp",
  pearlGarland: "/images/templates/coastal-navy/pearl-garland.webp",
  waveCrest: "/images/templates/coastal-navy/wave-crest.webp",
  constellationSeal: "/images/templates/coastal-navy/constellation-seal.webp",
  ropeKnot: "/images/templates/coastal-navy/rope-knot.webp",
  shellCorner: "/images/templates/coastal-navy/shell-corner.webp",
} as const;

function useOceanMotionDisabled(): boolean {
  const { renderMode = "published" } = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  return renderMode === "editor" || Boolean(reduceMotion);
}

/**
 * Engraved scalloped shell & olive crest rendered from bespoke raster illustration asset.
 */
export function CoastalEngravedShell({
  className = "w-16 h-auto",
  draw = false,
  delay = 0,
  priority = false,
}: {
  className?: string;
  draw?: boolean;
  delay?: number;
  priority?: boolean;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldAnimate = draw && !disabled;

  const img = (
    <Image
      src={COASTAL_ASSETS.shellCrest}
      alt=""
      aria-hidden="true"
      width={452}
      height={298}
      priority={priority}
      unoptimized
      className={`pointer-events-none select-none object-contain h-auto ${className}`}
    />
  );

  if (!shouldAnimate) return img;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.85, delay, ease: OCEAN_EASE }}
      className="inline-flex justify-center"
    >
      {img}
    </motion.div>
  );
}

/**
 * Left-curving sea-sage coral botanical branch rendered from bespoke raster illustration asset.
 */
export function CoastalBotanicalBranch({
  className = "w-24 h-auto",
  flip = false,
  sway = true,
  priority = false,
}: {
  className?: string;
  flip?: boolean;
  sway?: boolean;
  priority?: boolean;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldSway = sway && !disabled;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${flip ? "-scale-x-100" : ""} ${className}`}
    >
      <Image
        src={COASTAL_ASSETS.botanicalCoral}
        alt=""
        width={359}
        height={394}
        priority={priority}
        unoptimized
        data-cn-ambient={shouldSway ? "sway" : undefined}
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Asymmetric right-sweeping sea-fan coral botanical companion (distinct form, never a mirrored clone).
 */
export function CoastalSeaFanRight({
  className = "w-24 h-auto",
  sway = true,
  priority = false,
}: {
  className?: string;
  sway?: boolean;
  priority?: boolean;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldSway = sway && !disabled;

  return (
    <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <Image
        src={COASTAL_ASSETS.seaFanRight}
        alt=""
        width={410}
        height={393}
        priority={priority}
        unoptimized
        data-cn-ambient={shouldSway ? "sway" : undefined}
        style={shouldSway ? { animationDelay: "-5.2s" } : undefined}
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Engraved celestial moon & maritime wind rose dial rendered from bespoke raster illustration asset.
 */
export function CoastalCompassDial({
  className = "w-24 h-auto",
  inViewDraw = false,
  priority = false,
}: {
  className?: string;
  inViewDraw?: boolean;
  priority?: boolean;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldAnimate = inViewDraw && !disabled;

  return (
    <motion.div
      aria-hidden="true"
      initial={shouldAnimate ? { opacity: 0, scale: 0.86, rotate: -6 } : false}
      whileInView={shouldAnimate ? { opacity: 1, scale: 1, rotate: 0 } : undefined}
      viewport={OCEAN_VIEWPORT}
      transition={shouldAnimate ? { duration: 1.05, ease: OCEAN_EASE } : undefined}
      className={`${/\b(absolute|fixed|sticky)\b/.test(className) ? "" : "relative "}inline-flex items-center justify-center pointer-events-none select-none ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-1 rounded-full bg-[radial-gradient(circle,rgba(197,165,114,0.22)_0%,transparent_70%)]"
      />
      <Image
        src={COASTAL_ASSETS.moonCompass}
        alt=""
        width={408}
        height={408}
        priority={priority}
        unoptimized
        className="relative z-10 w-full h-auto object-contain"
      />
    </motion.div>
  );
}

/**
 * Luminous crescent moon & compass emblem with gentle ambient moonlight aura.
 */
export function CoastalMoonHalo({
  className = "w-20 h-auto",
  ambient = true,
  priority = false,
}: {
  className?: string;
  ambient?: boolean;
  priority?: boolean;
}) {
  const disabled = useOceanMotionDisabled();

  return (
    <div
      aria-hidden="true"
      className={`${/\b(absolute|fixed|sticky)\b/.test(className) ? "" : "relative "}inline-flex items-center justify-center pointer-events-none select-none ${className}`}
    >
      <span
        data-cn-ambient={ambient && !disabled ? "halo" : undefined}
        className="absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(197,165,114,0.24)_0%,rgba(41,76,99,0.16)_48%,transparent_74%)]"
      />
      <Image
        src={COASTAL_ASSETS.moonCompass}
        alt=""
        width={408}
        height={408}
        priority={priority}
        unoptimized
        className="relative z-10 w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Engraved brushed-gold & slate ocean wave crest vignette.
 */
export function CoastalWaveCrest({
  className = "w-28 h-auto",
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${flip ? "-scale-x-100" : ""} ${className}`}
    >
      <Image
        src={COASTAL_ASSETS.waveCrest}
        alt=""
        width={428}
        height={215}
        unoptimized
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Antique-gold sextant & celestial wax crest medallion seal.
 */
export function CoastalConstellationSeal({
  className = "w-14 h-auto",
  reveal = false,
}: {
  className?: string;
  reveal?: boolean;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldAnimate = reveal && !disabled;

  const content = (
    <Image
      src={COASTAL_ASSETS.constellationSeal}
      alt=""
      aria-hidden="true"
      width={312}
      height={313}
      unoptimized
      className={`pointer-events-none select-none object-contain h-auto ${className}`}
    />
  );

  if (!shouldAnimate) return content;

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.85, rotate: -10 }}
      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
      viewport={OCEAN_VIEWPORT}
      transition={{ duration: 0.82, ease: OCEAN_EASE }}
      className="inline-flex justify-center pointer-events-none select-none"
    >
      {content}
    </motion.div>
  );
}

/**
 * Curved ivory pearl strand & coastal starlight cradle.
 */
export function CoastalPearlGarland({
  className = "w-44 h-auto",
}: {
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <Image
        src={COASTAL_ASSETS.pearlGarland}
        alt=""
        width={416}
        height={333}
        unoptimized
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Braided antique-gold maritime rope knot emblem.
 */
export function CoastalRopeKnot({
  className = "w-24 h-auto",
}: {
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <Image
        src={COASTAL_ASSETS.ropeKnot}
        alt=""
        width={342}
        height={91}
        unoptimized
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Engraved scalloped shell & baroque filigree L-corner bracket (natural orientation = br).
 */
export function CoastalShellCorner({
  corner,
  className = "w-12 h-auto",
}: {
  corner: "tl" | "tr" | "bl" | "br";
  className?: string;
}) {
  const transform =
    corner === "bl"
      ? "scale(-1, 1)"
      : corner === "tr"
        ? "scale(1, -1)"
        : corner === "tl"
          ? "scale(-1, -1)"
          : undefined;

  return (
    <div
      aria-hidden="true"
      style={transform ? { transform } : undefined}
      className={`pointer-events-none select-none ${className}`}
    >
      <Image
        src={COASTAL_ASSETS.shellCorner}
        alt=""
        width={213}
        height={164}
        unoptimized
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Starlight horizontal hairline accent.
 */
export function CoastalConstellation({
  className = "w-56",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-center justify-center gap-3 text-[var(--cn-gold)] ${className}`}
    >
      <span className="h-1 w-1 rounded-full bg-current opacity-55" />
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-current/45 to-current/70" />
      <span className="h-2 w-2 rotate-45 border border-current/80 bg-current/25 shrink-0" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-current/45 to-current/70" />
      <span className="h-1 w-1 rounded-full bg-current opacity-55" />
    </div>
  );
}

/**
 * Oceanic moonlight horizon sheen pinned softly to Cover & Closing bottom edges (pure CSS shimmer, zero SVG).
 */
export function CoastalWaveEngraving({
  className = "w-full h-16 sm:h-24",
  ambient = false,
}: {
  className?: string;
  ambient?: boolean;
}) {
  const disabled = useOceanMotionDisabled();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${/\b(absolute|fixed|sticky)\b/.test(className) ? "" : "relative "}overflow-hidden ${className}`}
    >
      <div
        data-cn-ambient={ambient && !disabled ? "wave" : undefined}
        className="absolute inset-x-[-6%] bottom-0 h-full"
        style={{
          background:
            "radial-gradient(ellipse 65% 85% at 50% 100%, rgba(197, 165, 114, 0.2) 0%, rgba(41, 76, 99, 0.28) 42%, transparent 76%)",
        }}
      />
      <div className="absolute inset-x-0 bottom-8 sm:bottom-11 h-px bg-gradient-to-r from-transparent via-[#C5A572]/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-4 sm:bottom-6 h-px bg-gradient-to-r from-transparent via-[#C5A572]/20 to-transparent" />
    </div>
  );
}

/**
 * Architectural antique-gold double corner bracket with tiny diamond accent (pure CSS, zero SVG).
 */
export function CoastalCornerFlourish({
  corner,
  className = "w-8 h-8",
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
    <div
      aria-hidden="true"
      style={transform ? { transform } : undefined}
      className={`pointer-events-none select-none ${className}`}
    >
      <span className="absolute top-0 left-0 h-full w-px bg-gradient-to-b from-current via-current/60 to-transparent" />
      <span className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-current via-current/60 to-transparent" />
      <span className="absolute top-1.5 left-1.5 h-[70%] w-px bg-gradient-to-b from-current/45 to-transparent" />
      <span className="absolute top-1.5 left-1.5 w-[70%] h-px bg-gradient-to-r from-current/45 to-transparent" />
      <span className="absolute top-1 left-1 h-1.5 w-1.5 rotate-45 bg-current/85" />
    </div>
  );
}

/**
 * Full-bleed thin antique-gold architectural border with clean bracket corners.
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
 * Editorial pearl/crest hairline divider replacing SVG dividers.
 */
export function CoastalHorizonRule({
  className = "",
  variant = "pearl",
}: {
  className?: string;
  variant?: "pearl" | "wave" | "compass";
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 w-full max-w-[230px] text-[var(--cn-gold)] pointer-events-none ${className}`}
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-current/45 to-current/70" />
      {variant === "compass" ? (
        <Image
          src={COASTAL_ASSETS.moonCompass}
          alt=""
          width={408}
          height={408}
          unoptimized
          className="w-7 h-auto object-contain shrink-0"
        />
      ) : variant === "wave" ? (
        <Image
          src={COASTAL_ASSETS.waveCrest}
          alt=""
          width={428}
          height={215}
          unoptimized
          className="w-14 h-auto object-contain shrink-0"
        />
      ) : (
        <Image
          src={COASTAL_ASSETS.ropeKnot}
          alt=""
          width={342}
          height={91}
          unoptimized
          className="w-14 h-auto object-contain shrink-0 opacity-85"
        />
      )}
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-current/45 to-current/70" />
    </div>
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
 * Double-arch antique gold architectural outline wrapping cover portrait photo (pure CSS, zero SVG).
 */
export function CoastalDoubleArchOutline({
  draw = false,
  delay = 0.15,
}: {
  draw?: boolean;
  delay?: number;
}) {
  const disabled = useOceanMotionDisabled();
  const shouldAnimate = draw && !disabled;

  return (
    <motion.div
      aria-hidden="true"
      initial={shouldAnimate ? { opacity: 0.2, scale: 0.96 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={shouldAnimate ? { duration: 1.05, delay, ease: OCEAN_EASE } : { duration: 0 }}
      className="pointer-events-none absolute -inset-2 sm:-inset-3 z-10 cn-arch-mask border border-[var(--cn-gold)]/78"
    >
      <div className="absolute inset-[5px] cn-arch-mask border border-[var(--cn-gold)]/36" />
      <span className="absolute -top-[3px] left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-[var(--cn-gold)]" />
    </motion.div>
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
        initial={{ opacity: 0.35, clipPath: "inset(14% 0% 0% 0%)" }}
        whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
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
        {motif === "shell" && <CoastalEngravedShell className="w-16 sm:w-20 h-auto" />}
        {motif === "moon" && <CoastalMoonHalo className="w-16 sm:w-20 h-auto" ambient={false} />}
        {motif === "compass" && <CoastalCompassDial className="w-16 sm:w-20 h-auto" />}
        {motif === "constellation" && <CoastalConstellation className="w-48" />}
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
