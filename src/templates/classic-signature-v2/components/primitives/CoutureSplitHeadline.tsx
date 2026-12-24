"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, SplitText, ScrollTrigger);
}

export interface CoutureSplitHeadlineProps {
  children: ReactNode;
  as?: "h1" | "h2" | "h3" | "p" | "div";
  splitBy?: "lines" | "words,lines" | "chars,words";
  mode?: "transform-only" | "masked-reveal";
  triggerOnScroll?: boolean;
  disableMotion?: boolean;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  "data-kn-role"?: string;
}

/**
 * Adapted from React Bits SplitText (using official GSAP 3.15 SplitText + useGSAP).
 * Crucial first-paint guarantee: headlines NEVER render stuck at opacity: 0 onSSR or mount;
 * lines animate via subtle vertical baseline settling (transform-only / masked-reveal)
 * while maintaining full WCAG contrast & DOM visibility at t = 0ms.
 */
export function CoutureSplitHeadline({
  children,
  as = "h1",
  splitBy = "words,lines",
  mode = "masked-reveal",
  triggerOnScroll = false,
  disableMotion = false,
  delay = 0,
  className = "",
  style,
  "data-kn-role": dataKnRole,
}: CoutureSplitHeadlineProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (disableMotion || !hostRef.current) return;
      const target = hostRef.current.firstElementChild;
      if (!target) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = SplitText.create(target, {
          type: splitBy,
          mask: mode === "masked-reveal" ? "lines" : undefined,
          aria: "auto",
          reduceWhiteSpace: false,
        });

        const items =
          splitBy.includes("chars") && split.chars.length
            ? split.chars
            : split.words.length
              ? split.words
              : split.lines;

        if (!items.length) {
          split.revert();
          return;
        }

        const tween = gsap.from(items, {
          yPercent: mode === "masked-reveal" ? 38 : 16,
          duration: 0.72,
          stagger: splitBy.includes("chars") ? 0.022 : 0.055,
          delay,
          ease: "power3.out",
          clearProps: "transform",
          ...(triggerOnScroll
            ? {
                scrollTrigger: {
                  trigger: target,
                  start: "top 86%",
                  once: true,
                },
              }
            : {}),
        });

        return () => {
          tween.kill();
          split.revert();
        };
      });
    },
    { scope: hostRef, dependencies: [disableMotion, splitBy, mode, triggerOnScroll, delay] }
  );

  const Tag = as;

  return (
    <div ref={hostRef} className="contents">
      <Tag
        data-kn-role={dataKnRole}
        className={className}
        style={style}
      >
        {children}
      </Tag>
    </div>
  );
}
