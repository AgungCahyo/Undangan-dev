"use client";

import type { ReactNode } from "react";

export const SIGNATURE_V2_ASSETS = {
  cottonVellum: "/images/templates/classic-signature-v2/cotton-vellum.webp",
  atelierStill: "/images/templates/classic-signature-v2/atelier-still.jpg",
} as const;

/**
 * Generates deterministic rose-curve / guilloche security engraving SVG path strings.
 * Built mathematically from harmonic epitrochoid waves so GSAP DrawSVGPlugin can
 * trace the complete filigree hairline stroke with zero raster artifacts.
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

/**
 * Engraved copperplate bevel corner marks — replaces straight v1 L-brackets
 * with chamfered miter corners, inner hairline register, and keystone lozenges.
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
  const strokeColor =
    tone === "ivory"
      ? "#f6f0e4"
      : tone === "champagne"
        ? "#b39059"
        : "#171513";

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
      style={{ color: strokeColor }}
    >
      {corners.map((pos, idx) => (
        <svg
          key={idx}
          viewBox="0 0 48 48"
          fill="none"
          className={`absolute ${pos} ${sizeClassName}`}
          focusable="false"
        >
          <path
            d="M 46 2 L 10 2 L 2 10 L 2 46"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.65"
          />
          <path
            d="M 46 7 L 13 7 L 7 13 L 7 46"
            stroke="currentColor"
            strokeWidth="0.55"
            strokeOpacity="0.38"
          />
          <path
            d="M 8 2 L 11 5 L 8 8 L 5 5 Z"
            fill="currentColor"
            fillOpacity="0.7"
          />
        </svg>
      ))}
    </div>
  );
}

/**
 * Engraved copperplate horizontal divider with tapering hairline & chamfered keystone.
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
  const color =
    tone === "ivory"
      ? "#e9ddc8"
      : tone === "ink"
        ? "#171513"
        : "#9f7e48";

  return (
    <div
      aria-hidden={!label}
      className={`flex items-center justify-center gap-3 w-full ${className}`}
      style={{ color }}
    >
      <svg
        viewBox="0 0 110 14"
        fill="none"
        className="w-20 sm:w-28 h-auto shrink-0"
        aria-hidden="true"
      >
        <path
          d="M 2 7 L 94 7"
          stroke="currentColor"
          strokeWidth="0.65"
          strokeOpacity="0.55"
        />
        <path
          d="M 74 7 C 81 2, 87 2, 94 7 C 87 12, 81 12, 74 7 Z"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeOpacity="0.68"
        />
        <path
          d="M 101 3 L 105 7 L 101 11 L 97 7 Z"
          fill="currentColor"
          fillOpacity="0.75"
        />
      </svg>
      {label ? (
        <span className="shrink-0">{label}</span>
      ) : (
        <span className="w-1.5 h-1.5 rotate-45 border border-current shrink-0 opacity-75" />
      )}
      <svg
        viewBox="0 0 110 14"
        fill="none"
        className="w-20 sm:w-28 h-auto shrink-0 scale-x-[-1]"
        aria-hidden="true"
      >
        <path
          d="M 2 7 L 94 7"
          stroke="currentColor"
          strokeWidth="0.65"
          strokeOpacity="0.55"
        />
        <path
          d="M 74 7 C 81 2, 87 2, 94 7 C 87 12, 81 12, 74 7 Z"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeOpacity="0.68"
        />
        <path
          d="M 101 3 L 105 7 L 101 11 L 97 7 Z"
          fill="currentColor"
          fillOpacity="0.75"
        />
      </svg>
    </div>
  );
}

/**
 * Chamfered architectural bevel corner plaque mark for formal stationery cards.
 */
export function MonogramCornerBracket({
  className = "",
  color = "#9f7e48",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 280 20"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ color }}
    >
      <path
        d="M 2 10 L 122 10"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeOpacity="0.5"
      />
      <path
        d="M 158 10 L 278 10"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeOpacity="0.5"
      />
      <polygon
        points="140,2 148,10 140,18 132,10"
        stroke="currentColor"
        strokeWidth="0.75"
        fill="none"
      />
      <circle cx="140" cy="10" r="1.5" fill="currentColor" />
    </svg>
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

      <div className={`mt-5 ${isLeft ? "max-w-[12rem]" : "max-w-[15rem] mx-auto"}`}>
        <MonogramCornerBracket
          color={isDark ? "#d2b47c" : "#8b6b38"}
          className="w-full h-3.5"
        />
      </div>
    </header>
  );
}

