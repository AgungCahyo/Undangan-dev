"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SIGNATURE_V2_ASSETS, splitMonogramLetters } from "../SignatureV2Motifs";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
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
          letterPrimary: "#f7f1e3",
          letterSecondary: "#d2b47c",
          wreathFilter: "brightness-125 contrast-105 opacity-95",
        }
      : tone === "ink-on-champagne"
        ? {
            letterPrimary: "#141210",
            letterSecondary: "#5e4a28",
            wreathFilter: "brightness-90 contrast-105 opacity-90",
          }
        : {
            letterPrimary: "#141210",
            letterSecondary: "#8e6f3d",
            wreathFilter: "opacity-92",
          };

  useGSAP(
    () => {
      if (disableMotion) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const wreathEl = containerRef.current?.querySelector("[data-monogram-wreath]");
        const crestCore = containerRef.current?.querySelector("[data-monogram-core]");
        if (!wreathEl) return;

        const tl = gsap.timeline({
          ...(triggerOnScroll
            ? {
                scrollTrigger: {
                  trigger: containerRef.current,
                  start: "top 95%",
                  once: true,
                },
              }
            : {}),
        });

        tl.fromTo(
          wreathEl,
          { scale: 0.88, opacity: 0.25, rotate: -6 },
          { scale: 1, opacity: 1, rotate: 0, duration: 0.92, ease: "power3.out" }
        );

        if (crestCore) {
          tl.fromTo(
            crestCore,
            { scale: 0.92, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.68, ease: "power3.out" },
            "-=0.58"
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
        <div
          data-monogram-wreath=""
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <Image
            src={SIGNATURE_V2_ASSETS.crestWreath}
            alt=""
            aria-hidden="true"
            width={388}
            height={446}
            unoptimized
            className={`w-full h-full object-contain pointer-events-none select-none ${palette.wreathFilter}`}
          />
        </div>

        {/* Interlocking Didone Couture Initials */}
        <div
          data-monogram-core=""
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="relative flex items-center justify-center leading-none">
            <span
              className="font-display text-[1.9em] sm:text-[2.2em] font-normal tracking-[-0.04em] -mr-[0.12em] -translate-y-[0.06em]"
              style={{
                color: palette.letterPrimary,
                fontFamily: 'var(--font-bodoni), "Cormorant Garamond", serif',
              }}
            >
              {left}
            </span>
            <span
              aria-hidden="true"
              className="relative z-10 text-[0.65em] px-1 italic"
              style={{
                color: palette.letterSecondary,
                fontFamily: 'var(--font-bodoni), Georgia, serif',
              }}
            >
              &amp;
            </span>
            <span
              className="font-display text-[1.9em] sm:text-[2.2em] font-normal tracking-[-0.04em] -ml-[0.12em] translate-y-[0.08em]"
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
