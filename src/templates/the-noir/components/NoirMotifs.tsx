"use client";

import Image from "next/image";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";

export const NOIR_ASSETS = {
  cinemaStill: "/images/templates/noir-cinema-still.webp",
  lightLeak: "/images/templates/noir-light-leak.webp",
  silkShadow: "/images/templates/noir-silk-shadow.webp",
  filmGrain: "/images/templates/noir-film-grain.webp",
  callaSilhouette: "/images/templates/the-noir/calla-silhouette.webp",
  cinemaCrestSeal: "/images/templates/the-noir/cinema-crest-seal.webp",
  filmSprocketMark: "/images/templates/the-noir/film-sprocket-mark.webp",
  lightLeakCorner: "/images/templates/the-noir/light-leak-corner.webp",
  silkRibbonSwirl: "/images/templates/the-noir/silk-ribbon-swirl.webp",
} as const;

type Corner = "tl" | "tr" | "bl" | "br";

function useNoirMotionDisabled(): boolean {
  const { renderMode = "published" } = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  return renderMode === "editor" || Boolean(reduceMotion);
}

export function NoirLightLeak({
  className = "",
  opacity = 0.34,
  drift = false,
}: {
  className?: string;
  opacity?: number;
  drift?: boolean;
}) {
  const disabled = useNoirMotionDisabled();
  return (
    <Image
      src={NOIR_ASSETS.lightLeak}
      alt=""
      width={1238}
      height={691}
      unoptimized
      aria-hidden="true"
      style={{ opacity }}
      className={`nr-light-leak ${drift && !disabled ? "nr-leak-drift" : ""} ${className}`}
    />
  );
}

export function NoirCinemaStill({
  alt = "",
  className = "h-full w-full object-cover",
  priority = false,
}: {
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={NOIR_ASSETS.cinemaStill}
      alt={alt}
      width={1376}
      height={768}
      priority={priority}
      unoptimized
      aria-hidden={!alt}
      className={className}
    />
  );
}

export function NoirSilkShadow({
  alt = "",
  className = "h-full w-full object-cover",
}: {
  alt?: string;
  className?: string;
}) {
  return (
    <Image
      src={NOIR_ASSETS.silkShadow}
      alt={alt}
      width={896}
      height={1200}
      unoptimized
      aria-hidden={!alt}
      className={className}
    />
  );
}

/**
 * Silver-pewter & oxblood minimalist calla lily cutout (natural vertical stem).
 */
export function NoirCallaSilhouette({
  className = "",
  flip = false,
  float = false,
  priority = false,
}: {
  className?: string;
  flip?: boolean;
  float?: boolean;
  priority?: boolean;
}) {
  const disabled = useNoirMotionDisabled();
  return (
    <Image
      src={NOIR_ASSETS.callaSilhouette}
      alt=""
      width={284}
      height={415}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${
        flip ? "-scale-x-100" : ""
      } ${float && !disabled ? "nr-silk-float" : ""} ${className}`}
    />
  );
}

/**
 * Embossed oxblood crimson & silver laurel cinema crest wax seal.
 */
export function NoirCinemaCrestSeal({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={NOIR_ASSETS.cinemaCrestSeal}
      alt=""
      width={337}
      height={346}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}

const SPROCKET_ORIENT: Record<Corner, string> = {
  tl: "",
  tr: "-scale-x-100",
  bl: "-scale-y-100",
  br: "-scale-x-100 -scale-y-100",
};

/**
 * 35mm silver sprocket perforation & optical viewfinder frame corner cutout (natural = tl).
 */
export function NoirFilmSprocketMark({
  corner = "tl",
  className = "",
  priority = false,
}: {
  corner?: Corner;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={NOIR_ASSETS.filmSprocketMark}
      alt=""
      width={358}
      height={358}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${SPROCKET_ORIENT[corner]} ${className}`}
    />
  );
}

const CORNER_FLARE_ORIENT: Record<Corner, string> = {
  tr: "",
  tl: "-scale-x-100",
  br: "-scale-y-100",
  bl: "-scale-x-100 -scale-y-100",
};

/**
 * Warm oxblood & amber anamorphic bokeh corner light-leak cutout (natural = tr).
 */
export function NoirLightLeakCorner({
  corner = "tr",
  className = "",
  float = false,
  priority = false,
}: {
  corner?: Corner;
  className?: string;
  float?: boolean;
  priority?: boolean;
}) {
  const disabled = useNoirMotionDisabled();
  return (
    <Image
      src={NOIR_ASSETS.lightLeakCorner}
      alt=""
      width={420}
      height={420}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain mix-blend-screen ${CORNER_FLARE_ORIENT[corner]} ${
        float && !disabled ? "nr-leak-breathe" : ""
      } ${className}`}
    />
  );
}

/**
 * Sinuous dark burgundy & pewter silk ribbon drape cutout.
 */
export function NoirSilkRibbonSwirl({
  className = "",
  flip = false,
  float = false,
  priority = false,
}: {
  className?: string;
  flip?: boolean;
  float?: boolean;
  priority?: boolean;
}) {
  const disabled = useNoirMotionDisabled();
  return (
    <Image
      src={NOIR_ASSETS.silkRibbonSwirl}
      alt=""
      width={228}
      height={492}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${
        flip ? "-scale-x-100" : ""
      } ${float && !disabled ? "nr-silk-float" : ""} ${className}`}
    />
  );
}

export function NoirFilmRule({
  align = "center",
  className = "",
}: {
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`${align === "left" ? "nr-film-rule-left" : "nr-film-rule"} ${className}`}
    />
  );
}

export function NoirTimecodeBadge({
  reel,
  label,
  className = "",
}: {
  reel: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex items-center gap-3 text-[11px] nr-mono text-[var(--nr-accent-text)] ${className}`}
    >
      <span className="inline-block h-[5px] w-[5px] bg-[var(--nr-accent-line)] shrink-0" aria-hidden="true" />
      <span className="nr-num text-[var(--nr-ivory)]">{reel}</span>
      <span className="text-[var(--nr-muted)]" aria-hidden="true">/</span>
      <span className="text-[var(--nr-silver)]">{label}</span>
    </div>
  );
}
