"use client";

import Image from "next/image";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

export const ROSE_V2_ASSETS = {
  courtyardArch: "/images/templates/rose-terracotta-v2/courtyard-arch.jpg",
  oliveRoseSprig: "/images/templates/rose-terracotta-v2/olive-rose-sprig.webp",
  terracottaTile: "/images/templates/rose-terracotta-v2/terracotta-tile.jpg",
  watercolorRose: "/images/templates/letter-botanical-rose.webp",
} as const;

export function RoseV2TerracottaCorner({
  tone = "terracotta",
}: {
  tone?: "terracotta" | "cream";
}) {
  const color =
    tone === "cream" ? "text-[#f0d7c9]/50" : "text-[#8d3d28]/45";
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-3 sm:inset-5 z-0 ${color}`}
    >
      {(
        [
          "top-0 left-0",
          "top-0 right-0 rotate-90",
          "bottom-0 right-0 rotate-180",
          "bottom-0 left-0 -rotate-90",
        ] as const
      ).map((pos, idx) => (
        <svg
          key={idx}
          viewBox="0 0 36 36"
          fill="none"
          className={`absolute ${pos} w-7 h-7 sm:w-9 sm:h-9`}
        >
          <path
            d="M36 1H9V9H1V36"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle cx="5" cy="5" r="1.4" fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}

export function RoseV2OliveDivider({
  tone = "terracotta",
  className = "",
}: {
  tone?: "terracotta" | "cream";
  className?: string;
}) {
  const ruleClass =
    tone === "cream" ? "bg-[#f0d7c9]/35" : "bg-[#8d3d28]/30";
  const accentClass =
    tone === "cream" ? "text-[#f0d7c9]" : "text-[#425437]";

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 max-w-[14rem] mx-auto ${className}`}
    >
      <span className={`h-px flex-1 ${ruleClass}`} />
      <svg
        viewBox="0 0 36 18"
        fill="none"
        className={`w-8 h-4 shrink-0 ${accentClass}`}
      >
        <path
          d="M3 10C10 10 14 7 18 9C22 7 26 10 33 10"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M11 9C11.5 5 14.5 3.5 16.5 6C14 7.5 12.5 8.5 11 9Z"
          fill="currentColor"
          fillOpacity="0.35"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <path
          d="M25 9C24.5 5 21.5 3.5 19.5 6C22 7.5 23.5 8.5 25 9Z"
          fill="currentColor"
          fillOpacity="0.35"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <circle cx="18" cy="9" r="2" fill="currentColor" />
      </svg>
      <span className={`h-px flex-1 ${ruleClass}`} />
    </div>
  );
}

export function RoseV2OliveSprig({
  className = "",
  priority = false,
  sway = false,
}: {
  className?: string;
  priority?: boolean;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("artistic");
  const shouldSway = sway && !disabled;

  return (
    <Image
      src={ROSE_V2_ASSETS.oliveRoseSprig}
      alt=""
      aria-hidden="true"
      width={360}
      height={405}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        shouldSway ? "rt2-olive-sway" : ""
      } ${className}`}
    />
  );
}

export function RoseV2WatercolorRose({
  className = "",
}: {
  className?: string;
}) {
  return (
    <Image
      src={ROSE_V2_ASSETS.watercolorRose}
      alt=""
      aria-hidden="true"
      width={360}
      height={360}
      loading="lazy"
      unoptimized
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}

export function RoseV2TileBand({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rt2-tile-band ${className}`} />;
}

export function RoseV2SectionHeader({
  eyebrow,
  title,
  subtitle,
  showDivider = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  showDivider?: boolean;
}) {
  return (
    <header className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 space-y-2.5">
      {eyebrow && <p className="rt2-eyebrow">{eyebrow}</p>}
      <h2 className="font-display rt2-heading-balance text-[2rem] sm:text-[2.65rem] leading-[1.12] font-medium text-[#2f1d18]">
        {title}
      </h2>
      {showDivider && <RoseV2OliveDivider className="pt-1" />}
      {subtitle && (
        <p className="font-body text-sm sm:text-base italic text-[#5b4139] max-w-lg mx-auto leading-relaxed">
          {subtitle}
        </p>
      )}
    </header>
  );
}
