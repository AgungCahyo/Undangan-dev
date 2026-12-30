"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";

export const ATELIER_EASE: readonly [number, number, number, number] = [0.25, 0.85, 0.35, 1];
export const ATELIER_VIEWPORT = { once: true, amount: "some" as const };

export const MINIMAL_ASSETS = {
  cosmosStem: "/images/templates/minimal-ivory/cosmos-stem.webp",
  eucalyptusSpray: "/images/templates/minimal-ivory/eucalyptus-spray.webp",
  orchidBloom: "/images/templates/minimal-ivory/orchid-bloom.webp",
  oliveSprig: "/images/templates/minimal-ivory/olive-sprig.webp",
  gypsophilaSpray: "/images/templates/minimal-ivory/gypsophila-spray.webp",
  callaLily: "/images/templates/minimal-ivory/calla-lily.webp",
  jasmineCorner: "/images/templates/minimal-ivory/jasmine-corner.webp",
  botanicalSeal: "/images/templates/minimal-ivory/botanical-seal.webp",
} as const;

function useAtelierMotionDisabled(): boolean {
  const { renderMode = "published" } = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  return renderMode === "editor" || Boolean(reduceMotion);
}

/**
 * Fine botanical cosmos stem illustration rendered from transparent watercolor WebP asset.
 */
export function MinimalCosmosStem({
  className = "w-28 h-auto",
  draw = false,
  delay = 0.1,
  flip = false,
  ambient = false,
  priority = false,
}: {
  className?: string;
  draw?: boolean;
  delay?: number;
  flip?: boolean;
  ambient?: boolean;
  priority?: boolean;
}) {
  const disabled = useAtelierMotionDisabled();
  const shouldAnimate = draw && !disabled;

  const content = (
    <Image
      src={MINIMAL_ASSETS.cosmosStem}
      alt=""
      aria-hidden="true"
      width={174}
      height={412}
      priority={priority}
      unoptimized
      data-mi-ambient={ambient && !disabled ? "sway" : undefined}
      className="w-full h-auto object-contain"
    />
  );

  if (!shouldAnimate) {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none ${flip ? "-scale-x-100" : ""} ${className}`}
      >
        {content}
      </div>
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.95, delay, ease: ATELIER_EASE }}
      className={`pointer-events-none select-none ${flip ? "-scale-x-100" : ""} ${className}`}
    >
      {content}
    </motion.div>
  );
}

/**
 * Graceful eucalyptus & olive botanical spray rendered from transparent watercolor WebP asset.
 */
export function MinimalEucalyptusBranch({
  className = "w-28 h-auto",
  flip = false,
  inViewDraw = false,
  sway = false,
  priority = false,
}: {
  className?: string;
  flip?: boolean;
  inViewDraw?: boolean;
  sway?: boolean;
  priority?: boolean;
}) {
  const disabled = useAtelierMotionDisabled();
  const shouldAnimate = inViewDraw && !disabled;

  return (
    <motion.div
      aria-hidden="true"
      initial={shouldAnimate ? { opacity: 0, scale: 0.94 } : false}
      whileInView={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
      viewport={ATELIER_VIEWPORT}
      transition={shouldAnimate ? { duration: 0.85, ease: ATELIER_EASE } : undefined}
      className={`pointer-events-none select-none ${flip ? "-scale-x-100" : ""} ${className}`}
    >
      <Image
        src={MINIMAL_ASSETS.eucalyptusSpray}
        alt=""
        width={291}
        height={386}
        priority={priority}
        unoptimized
        data-mi-ambient={sway && !disabled ? "sway" : undefined}
        className="w-full h-auto object-contain"
      />
    </motion.div>
  );
}

/**
 * Delicate white phalaenopsis orchid illustration rendered from transparent watercolor WebP asset.
 */
export function MinimalWhiteOrchid({
  className = "w-16 h-auto",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={MINIMAL_ASSETS.orchidBloom}
      alt=""
      aria-hidden="true"
      width={297}
      height={377}
      priority={priority}
      unoptimized
      className={`pointer-events-none select-none object-contain h-auto ${className}`}
    />
  );
}

/**
 * Delicate pressed olive sprig watercolor illustration.
 */
export function MinimalWildflowerSprig({
  className = "w-12 h-auto",
}: {
  className?: string;
}) {
  return (
    <Image
      src={MINIMAL_ASSETS.oliveSprig}
      alt=""
      aria-hidden="true"
      width={279}
      height={393}
      unoptimized
      className={`pointer-events-none select-none object-contain h-auto ${className}`}
    />
  );
}

/**
 * Airy dried gypsophila (baby's breath) herbarium spray.
 */
export function MinimalGypsophilaSpray({
  className = "w-24 h-auto",
  sway = false,
  priority = false,
}: {
  className?: string;
  sway?: boolean;
  priority?: boolean;
}) {
  const disabled = useAtelierMotionDisabled();
  return (
    <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <Image
        src={MINIMAL_ASSETS.gypsophilaSpray}
        alt=""
        width={429}
        height={441}
        priority={priority}
        unoptimized
        data-mi-ambient={sway && !disabled ? "sway" : undefined}
        style={sway && !disabled ? { animationDelay: "-4s" } : undefined}
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Sculptural ivory calla lily line-and-wash botanical stem.
 */
export function MinimalCallaLily({
  className = "w-20 h-auto",
  sway = false,
  priority = false,
}: {
  className?: string;
  sway?: boolean;
  priority?: boolean;
}) {
  const disabled = useAtelierMotionDisabled();
  return (
    <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <Image
        src={MINIMAL_ASSETS.callaLily}
        alt=""
        width={223}
        height={386}
        priority={priority}
        unoptimized
        data-mi-ambient={sway && !disabled ? "sway" : undefined}
        style={sway && !disabled ? { animationDelay: "-6.5s" } : undefined}
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Pressed jasmine blossoms & fern L-shaped corner arrangement (natural orientation = bl).
 */
export function MinimalJasmineCorner({
  corner,
  className = "w-20 h-auto",
}: {
  corner: "tl" | "tr" | "bl" | "br";
  className?: string;
}) {
  const orientation =
    corner === "br"
      ? "-scale-x-100"
      : corner === "tl"
        ? "-scale-y-100"
        : corner === "tr"
          ? "-scale-x-100 -scale-y-100"
          : "";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${orientation} ${className}`}
    >
      <Image
        src={MINIMAL_ASSETS.jasmineCorner}
        alt=""
        width={384}
        height={410}
        unoptimized
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Stone-taupe oval botanical wax seal embossed with olive sprig.
 */
export function MinimalBotanicalSeal({
  className = "w-14 h-auto",
  inView = false,
}: {
  className?: string;
  inView?: boolean;
}) {
  const disabled = useAtelierMotionDisabled();
  const shouldAnimate = inView && !disabled;

  const img = (
    <Image
      src={MINIMAL_ASSETS.botanicalSeal}
      alt=""
      aria-hidden="true"
      width={300}
      height={302}
      unoptimized
      className={`pointer-events-none select-none object-contain h-auto ${className}`}
    />
  );

  if (!shouldAnimate) return img;

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.88, rotate: -6 }}
      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
      viewport={ATELIER_VIEWPORT}
      transition={{ duration: 0.78, ease: ATELIER_EASE }}
      className="inline-flex justify-center pointer-events-none select-none"
    >
      {img}
    </motion.div>
  );
}

/**
 * Delicate watercolor corner eucalyptus accent hanging naturally along atelier card corners.
 */
export function MinimalBotanicalCornerSpray({
  corner,
  className = "w-16 h-auto",
}: {
  corner: "tl" | "tr" | "bl" | "br";
  className?: string;
}) {
  const orientation =
    corner === "tl"
      ? "-scale-x-100 -scale-y-100"
      : corner === "tr"
        ? "-scale-y-100"
        : corner === "bl"
          ? "-scale-x-100"
          : "";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${orientation} ${className}`}
    >
      <Image
        src={MINIMAL_ASSETS.eucalyptusSpray}
        alt=""
        width={291}
        height={386}
        unoptimized
        className="w-full h-auto object-contain"
      />
    </div>
  );
}

/**
 * Clean atelier blind-emboss hairline frame with soft watercolor corner foliage (zero SVG).
 */
export function MinimalArchitecturalGridFrame() {
  return (
    <div
      className="pointer-events-none absolute inset-3 top-[calc(var(--kn-preview-header-h,0px)+0.75rem)] sm:inset-x-6 sm:bottom-6 sm:top-[calc(var(--kn-preview-header-h,0px)+1.5rem)] z-10 text-[var(--mi-taupe)] overflow-hidden"
      aria-hidden="true"
    >
      <div className="relative h-full w-full border border-[var(--mi-taupe)]/28 rounded-[10px]">
        <div className="absolute inset-[6px] border border-[var(--mi-sage)]/45 rounded-[6px]" />
        <MinimalJasmineCorner
          corner="tl"
          className="mi-edge-orn hidden sm:block absolute top-0 left-0 w-20 md:w-24 h-auto opacity-38"
        />
        <MinimalJasmineCorner
          corner="br"
          className="mi-edge-orn hidden sm:block absolute bottom-0 right-0 w-20 md:w-24 h-auto opacity-38"
        />
      </div>
    </div>
  );
}

/**
 * Organic arch double hairline outline wrapping cover portrait photo (pure CSS, zero SVG).
 */
export function MinimalOrganicArchOutline({
  draw = false,
  delay = 0.14,
}: {
  draw?: boolean;
  delay?: number;
}) {
  const disabled = useAtelierMotionDisabled();
  const shouldAnimate = draw && !disabled;

  return (
    <motion.div
      aria-hidden="true"
      initial={shouldAnimate ? { opacity: 0.25, scale: 0.96 } : false}
      animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
      transition={shouldAnimate ? { duration: 1.0, delay, ease: ATELIER_EASE } : undefined}
      className="pointer-events-none absolute -inset-2 sm:-inset-3 z-10 mi-arch-mask border border-[var(--mi-taupe)]/55"
    >
      <div className="absolute inset-[5px] mi-arch-mask border border-[var(--mi-taupe)]/26" />
    </motion.div>
  );
}

/**
 * Pressed olive sprig horizontal divider matching bespoke herbarium paper craft (zero SVG).
 */
export function MinimalHandDrawnDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-center justify-center gap-3 w-full max-w-[240px] ${className}`}
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#8A806F]/35 to-[#8A806F]/55" />
      <Image
        src={MINIMAL_ASSETS.oliveSprig}
        alt=""
        width={279}
        height={393}
        unoptimized
        className="w-8 sm:w-9 h-auto object-contain shrink-0 opacity-90"
      />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#8A806F]/35 to-[#8A806F]/55" />
    </div>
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
 * Calm falling botanical petal accents used sparingly in the Closing section only (pure CSS, zero SVG).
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
        <span
          key={leaf.left}
          data-mi-ambient="leaf"
          style={{ left: leaf.left, animationDelay: leaf.delay }}
          className="absolute top-2 w-3.5 h-2 rounded-[80%_10%_80%_10%] bg-[#C8C2AF]/80 border border-[#8A806F]/35"
        />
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
        initial={{ opacity: 0.35, clipPath: "inset(12% 0% 0% 0%)" }}
        whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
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
 * Romantic editorial section header paired with transparent watercolor botanical specimen images.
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
      <div className="flex justify-center">
        {motif === "cosmos" && <MinimalCosmosStem className="w-12 sm:w-14 h-auto" />}
        {motif === "eucalyptus" && <MinimalEucalyptusBranch className="w-16 sm:w-20 h-auto" inViewDraw />}
        {motif === "orchid" && <MinimalWhiteOrchid className="w-14 sm:w-16 h-auto" />}
        {motif === "wildflower" && <MinimalWildflowerSprig className="w-12 sm:w-14 h-auto" />}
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
