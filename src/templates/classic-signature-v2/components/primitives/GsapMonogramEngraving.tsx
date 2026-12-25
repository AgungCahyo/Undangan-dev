"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  GUILLOCHE_INNER_ROSETTE,
  GUILLOCHE_INNER_WAVE,
  GUILLOCHE_OUTER_WAVE,
  splitMonogramLetters,
} from "../SignatureV2Motifs";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, DrawSVGPlugin, ScrollTrigger);
}

export interface GsapMonogramEngravingProps {
  monogram: string;
  brideHeading?: string;
  groomHeading?: string;
  tone?: "ink-on-ivory" | "champagne-on-obsidian" | "ink-on-champagne";
  size?: "sm" | "md" | "lg" | "xl";
  triggerOnScroll?: boolean;
  disableMotion?: boolean;
  className?: string;
  subtitle?: string;
}

const SIZE_MAP = {
  sm: "w-24 h-24 sm:w-28 sm:h-28",
  md: "w-32 h-32 sm:w-40 sm:h-40",
  lg: "w-40 h-40 sm:w-52 sm:h-52",
  xl: "w-44 h-44 sm:w-60 sm:h-60",
} as const;

export function GsapMonogramEngraving({
  monogram,
  brideHeading,
  groomHeading,
  tone = "ink-on-ivory",
  size = "lg",
  triggerOnScroll = false,
  disableMotion = false,
  className = "",
  subtitle,
}: GsapMonogramEngravingProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { left, right } = splitMonogramLetters(monogram, brideHeading, groomHeading);

  const palette =
    tone === "champagne-on-obsidian"
      ? {
          ringPrimary: "#d2b47c",
          ringSecondary: "#9b7e4b",
          letterPrimary: "#f7f1e3",
          letterSecondary: "#d2b47c",
          centerRule: "rgba(210, 180, 124, 0.55)",
        }
      : tone === "ink-on-champagne"
        ? {
            ringPrimary: "#171513",
            ringSecondary: "#6c5631",
            letterPrimary: "#141210",
            letterSecondary: "#5e4a28",
            centerRule: "rgba(23, 21, 19, 0.45)",
          }
        : {
            ringPrimary: "#191714",
            ringSecondary: "#9c7c46",
            letterPrimary: "#141210",
            letterSecondary: "#8e6f3d",
            centerRule: "rgba(142, 111, 61, 0.5)",
          };

  useGSAP(
    () => {
      if (disableMotion) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const strokeTargets = containerRef.current?.querySelectorAll("[data-engraved-stroke]");
        const crestCore = containerRef.current?.querySelector("[data-monogram-core]");
        if (!strokeTargets?.length) return;

        const tl = gsap.timeline({
          ...(triggerOnScroll
            ? {
                scrollTrigger: {
                  trigger: containerRef.current,
                  start: "top 98%",
                  once: true,
                },
              }
            : {}),
        });

        tl.from(strokeTargets, {
          drawSVG: "0%",
          duration: 1.05,
          stagger: 0.14,
          ease: "power2.inOut",
        });

        if (crestCore) {
          tl.fromTo(
            crestCore,
            { scale: 0.96 },
            { scale: 1, duration: 0.72, ease: "power3.out" },
            "-=0.7"
          );
        }
      });
    },
    { scope: containerRef, dependencies: [disableMotion, triggerOnScroll, left, right] }
  );

  return (
    <div
      ref={containerRef}
      data-kn-role="monogram-engraved-crest"
      className={`inline-flex flex-col items-center select-none ${className}`}
      aria-label={`Monogram ${left} & ${right}`}
    >
      <div className={`relative inline-flex items-center justify-center ${SIZE_MAP[size]}`}>
        <svg
          viewBox="0 0 240 240"
          fill="none"
          className="w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <path
            data-engraved-stroke=""
            d={GUILLOCHE_OUTER_WAVE}
            stroke={palette.ringSecondary}
            strokeWidth="0.6"
            strokeOpacity="0.68"
          />
          <path
            data-engraved-stroke=""
            d={GUILLOCHE_INNER_WAVE}
            stroke={palette.ringSecondary}
            strokeWidth="0.55"
            strokeOpacity="0.45"
          />
          <circle
            data-engraved-stroke=""
            cx="120"
            cy="120"
            r="82"
            stroke={palette.ringPrimary}
            strokeWidth="1.05"
            strokeOpacity="0.82"
          />
          <path
            data-engraved-stroke=""
            d={GUILLOCHE_INNER_ROSETTE}
            stroke={palette.ringSecondary}
            strokeWidth="0.5"
            strokeOpacity="0.52"
          />
          <circle
            data-engraved-stroke=""
            cx="120"
            cy="120"
            r="62"
            stroke={palette.ringPrimary}
            strokeWidth="0.5"
            strokeOpacity="0.34"
          />
          {/* Cardinal diamond compass ticks */}
          <path
            data-engraved-stroke=""
            d="M 120 12 L 123 16 L 120 20 L 117 16 Z M 120 220 L 123 224 L 120 228 L 117 224 Z M 12 120 L 16 117 L 20 120 L 16 123 Z M 220 120 L 224 117 L 228 120 L 224 123 Z"
            stroke={palette.ringSecondary}
            strokeWidth="0.7"
          />
        </svg>

        {/* Interlocking Didone Couture Initials */}
        <div
          data-monogram-core=""
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="relative flex items-center justify-center leading-none">
            <span
              className="font-display text-[2.3em] sm:text-[2.65em] font-normal tracking-[-0.04em] -mr-[0.14em] -translate-y-[0.06em]"
              style={{
                color: palette.letterPrimary,
                fontFamily: 'var(--font-bodoni), "Cormorant Garamond", serif',
              }}
            >
              {left}
            </span>
            <span
              aria-hidden="true"
              className="relative z-10 text-[0.72em] px-1 italic"
              style={{
                color: palette.letterSecondary,
                fontFamily: 'var(--font-bodoni), Georgia, serif',
              }}
            >
              &amp;
            </span>
            <span
              className="font-display text-[2.3em] sm:text-[2.65em] font-normal tracking-[-0.04em] -ml-[0.14em] translate-y-[0.08em]"
              style={{
                color: palette.letterPrimary,
                fontFamily: 'var(--font-italiana), var(--font-bodoni), serif',
              }}
            >
              {right}
            </span>
          </div>
        </div>
      </div>

      {subtitle ? (
        <span
          className="mt-2.5 text-[9px] sm:text-[10px] uppercase tracking-[0.26em] font-medium text-center"
          style={{ color: palette.letterSecondary }}
        >
          {subtitle}
        </span>
      ) : null}
    </div>
  );
}
