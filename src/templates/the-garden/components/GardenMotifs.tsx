"use client";

import Image from "next/image";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

export const GARDEN_ASSETS = {
  heroSpecimen: "/images/templates/garden-hero-specimen.webp",
  fernCorner: "/images/templates/garden-fern-corner.webp",
  pressedSprig: "/images/templates/garden-pressed-sprig.webp",
  specimenStamp: "/images/templates/garden-specimen-stamp.webp",
  paper: "/images/templates/garden-herbarium-paper.webp",
  wildflowerStem: "/images/templates/the-garden/wildflower-stem.webp",
  oliveSpecimen: "/images/templates/the-garden/olive-specimen.webp",
  driedPetalScatter: "/images/templates/the-garden/dried-petal-scatter.webp",
  stemTick: "/images/templates/the-garden/stem-tick.webp",
} as const;

export function GardenStemTick({
  className = "w-11 h-auto",
}: {
  className?: string;
}) {
  return (
    <Image
      src={GARDEN_ASSETS.stemTick}
      alt=""
      aria-hidden="true"
      width={420}
      height={148}
      unoptimized
      className={`pointer-events-none select-none object-contain gd-ink-blend ${className}`}
    />
  );
}

export function GardenSpecimenBranch({
  className = "",
  sway = true,
  priority = false,
}: {
  className?: string;
  sway?: boolean;
  priority?: boolean;
}) {
  const { disabled } = useTemplateMotion("garden");
  const shouldSway = sway && !disabled;

  return (
    <Image
      src={GARDEN_ASSETS.heroSpecimen}
      alt=""
      aria-hidden="true"
      width={515}
      height={949}
      priority={priority}
      unoptimized
      className={`pointer-events-none select-none object-contain ${shouldSway ? "gd-breeze-sway" : ""} ${className}`}
    />
  );
}

export function GardenFernSpray({
  className = "",
  sway = false,
}: {
  className?: string;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("garden");
  const shouldSway = sway && !disabled;

  return (
    <Image
      src={GARDEN_ASSETS.fernCorner}
      alt=""
      aria-hidden="true"
      width={620}
      height={839}
      unoptimized
      className={`pointer-events-none select-none object-contain ${shouldSway ? "gd-breeze-sway" : ""} ${className}`}
    />
  );
}

export function GardenWildflowerStem({
  className = "",
  sway = false,
}: {
  className?: string;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("garden");
  const shouldSway = sway && !disabled;

  return (
    <Image
      src={GARDEN_ASSETS.wildflowerStem}
      alt=""
      aria-hidden="true"
      width={372}
      height={720}
      unoptimized
      className={`pointer-events-none select-none object-contain ${shouldSway ? "gd-breeze-sway" : ""} ${className}`}
    />
  );
}

export function GardenOliveSpecimen({
  className = "",
  sway = false,
}: {
  className?: string;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("garden");
  const shouldSway = sway && !disabled;

  return (
    <Image
      src={GARDEN_ASSETS.oliveSpecimen}
      alt=""
      aria-hidden="true"
      width={389}
      height={720}
      unoptimized
      className={`pointer-events-none select-none object-contain ${shouldSway ? "gd-breeze-sway" : ""} ${className}`}
    />
  );
}

export function GardenDriedPetalScatter({
  className = "",
  drift = false,
}: {
  className?: string;
  drift?: boolean;
}) {
  const { disabled } = useTemplateMotion("garden");
  const shouldDrift = drift && !disabled;

  return (
    <Image
      src={GARDEN_ASSETS.driedPetalScatter}
      alt=""
      aria-hidden="true"
      width={740}
      height={360}
      unoptimized
      className={`pointer-events-none select-none object-contain ${shouldDrift ? "gd-petal-float" : ""} ${className}`}
    />
  );
}

export function GardenPressedDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-4 ${className}`}
    >
      <span className="h-px flex-1 max-w-[140px] bg-[var(--gd-rule)]" />
      <Image
        src={GARDEN_ASSETS.pressedSprig}
        alt=""
        width={760}
        height={288}
        unoptimized
        className="w-36 sm:w-48 h-auto object-contain shrink-0"
      />
      <span className="h-px flex-1 max-w-[140px] bg-[var(--gd-rule)]" />
    </div>
  );
}

export function GardenSpecimenStamp({
  initials,
  className = "w-28 h-28 sm:w-32 sm:h-32",
}: {
  initials: string;
  className?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <Image
        src={GARDEN_ASSETS.specimenStamp}
        alt=""
        aria-hidden="true"
        fill
        unoptimized
        className="object-contain opacity-90"
      />
      <span className="relative z-10 gd-mono text-[10px] tracking-[0.2em] text-[var(--gd-ink)] mt-14 sm:mt-16 bg-[var(--gd-paper)]/85 px-1.5">
        {initials}
      </span>
    </div>
  );
}

export function GardenSectionHeader({
  index,
  eyebrow,
  title,
  subtitle,
  align = "left",
}: {
  index: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
}) {
  const isCenter = align === "center";
  return (
    <header
      className={`mb-10 sm:mb-12 space-y-2.5 ${
        isCenter ? "text-center mx-auto max-w-xl" : "max-w-2xl"
      }`}
    >
      <div
        className={`flex items-center gap-2.5 ${
          isCenter ? "justify-center" : "justify-start"
        }`}
      >
        <span className="gd-mono text-[var(--gd-muted)]">{index}</span>
        <span aria-hidden="true" className="text-[var(--gd-rule)]">
          /
        </span>
        <span className="gd-mono text-[var(--gd-accent)]">{eyebrow}</span>
      </div>
      <h2 className="gd-display text-[clamp(2rem,4.4vw,3.15rem)] leading-[1.05] text-[var(--gd-ink)]">
        {title}
      </h2>
      {subtitle?.trim() && (
        <p className="gd-body text-sm sm:text-[0.95rem] text-[var(--gd-ink-soft)] leading-relaxed pt-1">
          {subtitle}
        </p>
      )}
    </header>
  );
}
