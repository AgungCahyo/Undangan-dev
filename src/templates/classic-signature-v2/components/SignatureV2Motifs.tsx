"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

export const SIGNATURE_V2_ASSETS = {
  cottonVellum: "/images/templates/classic-signature-v2/cotton-vellum.webp",
  crestWreath: "/images/templates/classic-signature-v2/crest-wreath.webp",
  jasmineBranch: "/images/templates/classic-signature-v2/jasmine-branch.webp",
  scrollSpray: "/images/templates/classic-signature-v2/scroll-spray.webp",
  dividerFiligree: "/images/templates/classic-signature-v2/divider-filigree.webp",
  waxSeal: "/images/templates/classic-signature-v2/wax-seal.webp",
  cornerMiter: "/images/templates/classic-signature-v2/corner-miter.webp",
} as const;

/**
 * Deterministic rose-curve / guilloche path builders kept exported for backwards
 * compatibility with benchmarking utilities.
 */
export function buildGuillocheWavePath(options?: {
  cx?: number;
  cy?: number;
  baseRadius?: number;
  amplitude?: number;
  lobes?: number;
  phaseRad?: number;
  steps?: number;
}): string {
  const cx = options?.cx ?? 120;
  const cy = options?.cy ?? 120;
  const baseR = options?.baseRadius ?? 94;
  const amp = options?.amplitude ?? 7.5;
  const lobes = options?.lobes ?? 24;
  const phase = options?.phaseRad ?? 0;
  const steps = options?.steps ?? 240;

  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = baseR + amp * Math.sin(lobes * t + phase);
    const x = +(cx + r * Math.cos(t)).toFixed(2);
    const y = +(cy + r * Math.sin(t)).toFixed(2);
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  }
  return `${d} Z`;
}

export const GUILLOCHE_OUTER_WAVE = buildGuillocheWavePath({
  cx: 120,
  cy: 120,
  baseRadius: 96,
  amplitude: 7,
  lobes: 28,
  phaseRad: 0,
  steps: 240,
});

export const GUILLOCHE_INNER_WAVE = buildGuillocheWavePath({
  cx: 120,
  cy: 120,
  baseRadius: 96,
  amplitude: 7,
  lobes: 28,
  phaseRad: Math.PI / 28,
  steps: 240,
});

export const GUILLOCHE_INNER_ROSETTE = buildGuillocheWavePath({
  cx: 120,
  cy: 120,
  baseRadius: 71,
  amplitude: 3.8,
  lobes: 16,
  phaseRad: 0,
  steps: 160,
});

export function splitMonogramLetters(
  monogram: string,
  brideHeading?: string,
  groomHeading?: string
): { left: string; right: string } {
  const bFirst = brideHeading?.trim().charAt(0).toUpperCase();
  const gFirst = groomHeading?.trim().charAt(0).toUpperCase();
  if (bFirst && gFirst) {
    return { left: bFirst, right: gFirst };
  }
  const clean = monogram.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (clean.length >= 2) {
    return { left: clean.charAt(0), right: clean.charAt(clean.length - 1) };
  }
  if (clean.length === 1) {
    return { left: clean, right: clean };
  }
  return { left: "S", right: "D" };
}

export function SignatureV2CrestWreath({
  className = "w-36 sm:w-44",
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const { disabled } = useTemplateMotion("signature");
  return (
    <Image
      src={SIGNATURE_V2_ASSETS.crestWreath}
      alt=""
      aria-hidden="true"
      width={388}
      height={446}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        tone === "dark" ? "brightness-125 contrast-105" : ""
      } ${disabled ? "" : "cs2-crest-breath"} ${className}`}
    />
  );
}

export function SignatureV2JasmineBranch({
  className = "w-24 sm:w-32",
  flip = false,
  tone = "light",
}: {
  className?: string;
  flip?: boolean;
  tone?: "light" | "dark";
}) {
  const { disabled } = useTemplateMotion("signature");
  return (
    <Image
      src={SIGNATURE_V2_ASSETS.jasmineBranch}
      alt=""
      aria-hidden="true"
      width={267}
      height={417}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        flip ? "-scale-x-100" : ""
      } ${tone === "dark" ? "brightness-125 opacity-75" : ""} ${
        disabled ? "" : "cs2-branch-sway"
      } ${className}`}
    />
  );
}

export function SignatureV2ScrollSpray({
  className = "w-24 sm:w-32",
  flip = false,
  tone = "light",
}: {
  className?: string;
  flip?: boolean;
  tone?: "light" | "dark";
}) {
  const { disabled } = useTemplateMotion("signature");
  return (
    <Image
      src={SIGNATURE_V2_ASSETS.scrollSpray}
      alt=""
      aria-hidden="true"
      width={248}
      height={409}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        flip ? "-scale-x-100" : ""
      } ${tone === "dark" ? "brightness-125 opacity-75" : ""} ${
        disabled ? "" : "cs2-branch-sway"
      } ${className}`}
    />
  );
}

export function SignatureV2WaxSeal({
  className = "w-6 h-6",
}: {
  className?: string;
}) {
  const { disabled } = useTemplateMotion("signature");
  return (
    <Image
      src={SIGNATURE_V2_ASSETS.waxSeal}
      alt=""
      aria-hidden="true"
      width={300}
      height={293}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        disabled ? "" : "cs2-seal-gleam"
      } ${className}`}
    />
  );
}

/**
 * Engraved copperplate corner ornaments rendered via transparent raster `.webp`.
 */
export function SignatureV2EngravedCorners({
  tone = "ink",
  insetClassName = "inset-3 sm:inset-6",
  sizeClassName = "w-9 h-9 sm:w-12 sm:h-12",
}: {
  tone?: "ink" | "champagne" | "ivory";
  insetClassName?: string;
  sizeClassName?: string;
}) {
  const filterClass =
    tone === "ivory"
      ? "brightness-150 saturate-50 opacity-80"
      : tone === "ink"
        ? "brightness-50 saturate-50 opacity-60"
        : "opacity-85";

  const corners = [
    "top-0 left-0",
    "top-0 right-0 rotate-90",
    "bottom-0 right-0 rotate-180",
    "bottom-0 left-0 -rotate-90",
  ];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${insetClassName} z-[3]`}
    >
      {corners.map((pos, idx) => (
        <Image
          key={idx}
          src={SIGNATURE_V2_ASSETS.cornerMiter}
          alt=""
          width={238}
          height={245}
          unoptimized
          className={`absolute object-contain pointer-events-none select-none ${pos} ${sizeClassName} ${filterClass}`}
        />
      ))}
    </div>
  );
}

/**
 * Engraved horizontal filigree divider rendered via transparent raster `.webp`.
 */
export function SignatureV2EngravedDivider({
  tone = "champagne",
  className = "",
  label,
}: {
  tone?: "ink" | "champagne" | "ivory";
  className?: string;
  label?: ReactNode;
}) {
  const filterClass =
    tone === "ivory"
      ? "brightness-150 saturate-50 opacity-85"
      : tone === "ink"
        ? "brightness-75 opacity-75"
        : "opacity-90";

  return (
    <div
      aria-hidden={!label}
      className={`flex items-center justify-center gap-3 w-full ${className}`}
    >
      <span className="h-px flex-1 max-w-[80px] bg-current opacity-25" />
      {label ? (
        <div className="flex items-center gap-3 shrink-0">
          <Image
            src={SIGNATURE_V2_ASSETS.dividerFiligree}
            alt=""
            width={480}
            height={167}
            unoptimized
            className={`w-16 sm:w-20 h-auto object-contain pointer-events-none select-none ${filterClass}`}
          />
          <span className="shrink-0">{label}</span>
          <Image
            src={SIGNATURE_V2_ASSETS.dividerFiligree}
            alt=""
            width={480}
            height={167}
            unoptimized
            className={`w-16 sm:w-20 h-auto object-contain pointer-events-none select-none -scale-x-100 ${filterClass}`}
          />
        </div>
      ) : (
        <Image
          src={SIGNATURE_V2_ASSETS.dividerFiligree}
          alt=""
          width={480}
          height={167}
          unoptimized
          className={`w-28 sm:w-36 h-auto object-contain pointer-events-none select-none shrink-0 ${filterClass}`}
        />
      )}
      <span className="h-px flex-1 max-w-[80px] bg-current opacity-25" />
    </div>
  );
}

/**
 * Stationery filigree bracket rule rendered via transparent raster `.webp`.
 */
export function MonogramCornerBracket({
  className = "",
  color = "#9f7e48",
}: {
  className?: string;
  color?: string;
}) {
  const isLight = color.toLowerCase().includes("d2b4") || color.toLowerCase().includes("f7f1");
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-2 ${className}`}
    >
      <span className="h-px flex-1 opacity-35" style={{ backgroundColor: color }} />
      <Image
        src={SIGNATURE_V2_ASSETS.dividerFiligree}
        alt=""
        width={480}
        height={167}
        unoptimized
        className={`w-20 sm:w-24 h-auto object-contain pointer-events-none select-none shrink-0 ${
          isLight ? "brightness-135 opacity-85" : "opacity-80"
        }`}
      />
      <span className="h-px flex-1 opacity-35" style={{ backgroundColor: color }} />
    </div>
  );
}

export function SignatureV2SectionHeader({
  eyebrow,
  title,
  subtitle,
  tone = "light",
  align = "center",
  chapterCode,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  tone?: "light" | "dark";
  align?: "center" | "left";
  chapterCode?: string;
}) {
  const isDark = tone === "dark";
  const isLeft = align === "left";

  return (
    <header
      className={`mb-10 sm:mb-14 min-w-0 ${
        isLeft ? "text-left" : "text-center max-w-2xl mx-auto"
      }`}
    >
      <div
        className={`flex items-center gap-3 mb-3.5 ${
          isLeft ? "justify-start" : "justify-center"
        }`}
      >
        {chapterCode ? (
          <span
            className={`font-display italic text-sm tracking-[0.06em] ${
              isDark ? "text-[#d2b47c]" : "text-[#6e5329]"
            }`}
          >
            {chapterCode}
          </span>
        ) : null}
        {chapterCode && eyebrow ? (
          <span
            aria-hidden="true"
            className={`w-4 h-px ${isDark ? "bg-[#d2b47c]/55" : "bg-[#6e5329]/45"}`}
          />
        ) : null}
        {eyebrow ? (
          <p className={isDark ? "cs2-eyebrow-dark" : "cs2-eyebrow"}>{eyebrow}</p>
        ) : null}
      </div>

      <h2
        className={`font-display cs2-heading-balance text-[clamp(2rem,4.5vw,3.15rem)] leading-[1.08] font-normal tracking-[-0.025em] [overflow-wrap:anywhere] ${
          isDark ? "text-[#f7f1e6]" : "text-[#151311]"
        }`}
      >
        {title}
      </h2>

      {subtitle ? (
        <p
          className={`mt-3.5 font-body italic text-sm sm:text-base leading-relaxed [overflow-wrap:anywhere] ${
            isLeft ? "max-w-xl" : "max-w-lg mx-auto"
          } ${isDark ? "text-[#cfc4b2]" : "text-[#585046]"}`}
        >
          {subtitle}
        </p>
      ) : null}

      <div className={`mt-5 ${isLeft ? "max-w-[14rem]" : "max-w-[17rem] mx-auto"}`}>
        <MonogramCornerBracket
          color={isDark ? "#d2b47c" : "#8b6b38"}
          className="w-full"
        />
      </div>
    </header>
  );
}

