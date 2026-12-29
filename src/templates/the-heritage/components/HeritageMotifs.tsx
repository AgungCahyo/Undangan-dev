"use client";

import Image from "next/image";
import {
  TemplateDividerReveal,
  useTemplateMotion,
} from "@/src/templates/shared/motion-presets";

export const HERITAGE_ASSETS = {
  cottonPaper: "/images/templates/the-heritage/cotton-paper.webp",
  wreathCrest: "/images/templates/the-heritage/wreath-crest.webp",
  acanthusLeft: "/images/templates/the-heritage/acanthus-left.webp",
  laurelRight: "/images/templates/the-heritage/laurel-right.webp",
  dividerBaroque: "/images/templates/the-heritage/divider-baroque.webp",
  dividerRibbon: "/images/templates/the-heritage/divider-ribbon.webp",
  waxSeal: "/images/templates/the-heritage/wax-seal.webp",
  cornerScroll: "/images/templates/the-heritage/corner-scroll.webp",
  fernSpecimen: "/images/templates/the-heritage/fern-specimen.webp",
  cardCartouche: "/images/templates/the-heritage/card-cartouche.webp",
} as const;

export function toRomanNumeral(num: number): string {
  const numerals: [number, string][] = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let n = Math.max(1, Math.min(20, Math.floor(num)));
  let out = "";
  for (const [value, symbol] of numerals) {
    while (n >= value) {
      out += symbol;
      n -= value;
    }
  }
  return out;
}

export function HeritageCornerScrolls() {
  return (
    <div aria-hidden="true" className="pointer-events-none select-none">
      <Image
        src={HERITAGE_ASSETS.cornerScroll}
        alt=""
        aria-hidden="true"
        width={298}
        height={304}
        loading="lazy"
        unoptimized
        className="hr-engraving hr-corner-ornament hr-corner-tl object-contain"
      />
      <Image
        src={HERITAGE_ASSETS.cornerScroll}
        alt=""
        aria-hidden="true"
        width={298}
        height={304}
        loading="lazy"
        unoptimized
        className="hr-engraving hr-corner-ornament hr-corner-tr object-contain"
      />
      <Image
        src={HERITAGE_ASSETS.cornerScroll}
        alt=""
        aria-hidden="true"
        width={298}
        height={304}
        loading="lazy"
        unoptimized
        className="hr-engraving hr-corner-ornament hr-corner-bl object-contain"
      />
      <Image
        src={HERITAGE_ASSETS.cornerScroll}
        alt=""
        aria-hidden="true"
        width={298}
        height={304}
        loading="lazy"
        unoptimized
        className="hr-engraving hr-corner-ornament hr-corner-br object-contain"
      />
    </div>
  );
}

export function HeritageFloralSpray({
  className = "w-56 sm:w-72 mx-auto",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <div aria-hidden="true" className={`flex justify-center ${className}`}>
      <Image
        src={HERITAGE_ASSETS.dividerBaroque}
        alt=""
        aria-hidden="true"
        width={456}
        height={127}
        priority={priority}
        loading={priority ? "eager" : "lazy"}
        unoptimized
        className="hr-engraving w-full h-auto object-contain opacity-88"
      />
    </div>
  );
}

export function HeritageRibbonDivider({
  className = "w-52 sm:w-64 mx-auto",
}: {
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`flex justify-center ${className}`}>
      <Image
        src={HERITAGE_ASSETS.dividerRibbon}
        alt=""
        aria-hidden="true"
        width={509}
        height={121}
        loading="lazy"
        unoptimized
        className="hr-engraving w-full h-auto object-contain opacity-85"
      />
    </div>
  );
}

export function HeritageAcanthusLeft({
  className = "",
  priority = false,
  sway = false,
}: {
  className?: string;
  priority?: boolean;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("heritage");
  return (
    <Image
      src={HERITAGE_ASSETS.acanthusLeft}
      alt=""
      aria-hidden="true"
      width={348}
      height={338}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      unoptimized
      className={`hr-engraving object-contain ${
        sway && !disabled ? "hr-spray-sway" : ""
      } ${className}`}
    />
  );
}

export function HeritageLaurelRight({
  className = "",
  priority = false,
  sway = false,
}: {
  className?: string;
  priority?: boolean;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("heritage");
  return (
    <Image
      src={HERITAGE_ASSETS.laurelRight}
      alt=""
      aria-hidden="true"
      width={325}
      height={332}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      unoptimized
      className={`hr-engraving object-contain ${
        sway && !disabled ? "hr-spray-sway" : ""
      } ${className}`}
    />
  );
}

export function HeritageFernSpecimen({
  className = "",
}: {
  className?: string;
}) {
  return (
    <Image
      src={HERITAGE_ASSETS.fernSpecimen}
      alt=""
      aria-hidden="true"
      width={175}
      height={336}
      loading="lazy"
      unoptimized
      className={`hr-engraving object-contain ${className}`}
    />
  );
}

export function HeritageCardCartouche({
  className = "",
}: {
  className?: string;
}) {
  return (
    <Image
      src={HERITAGE_ASSETS.cardCartouche}
      alt=""
      aria-hidden="true"
      width={294}
      height={178}
      loading="lazy"
      unoptimized
      className={`hr-engraving object-contain ${className}`}
    />
  );
}

export function HeritageWaxSeal({
  className = "",
  monogram,
}: {
  className?: string;
  monogram?: string;
}) {
  const { disabled } = useTemplateMotion("heritage");
  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center pointer-events-none select-none ${className}`}
    >
      <Image
        src={HERITAGE_ASSETS.waxSeal}
        alt=""
        aria-hidden="true"
        width={325}
        height={327}
        loading="lazy"
        unoptimized
        className={`w-full h-full object-contain drop-shadow-sm ${
          !disabled ? "hr-seal-gleam" : ""
        }`}
      />
      {monogram && (
        <span
          className="absolute inset-0 flex items-center justify-center font-[var(--font-cinzel)] font-medium text-xs sm:text-sm tracking-[0.12em] pl-[0.12em] select-none drop-shadow-[0_1px_2px_rgba(31,22,17,0.85)]"
          style={{ color: "#FAF5EB" }}
        >
          {monogram}
        </span>
      )}
    </div>
  );
}

export function HeritageWreathCrest({
  monogram,
  sizeClass = "w-28 h-28 sm:w-36 sm:h-36",
  priority = false,
}: {
  monogram: string;
  sizeClass?: string;
  priority?: boolean;
}) {
  const { disabled } = useTemplateMotion("heritage");
  const safeMono = monogram.trim() || "H";
  const fontSizeClass =
    safeMono.length >= 3
      ? "text-xl sm:text-2xl"
      : "text-2xl sm:text-3xl";

  return (
    <div
      data-kn-role="heritage-monogram-crest"
      className={`relative mx-auto flex items-center justify-center ${sizeClass} ${
        !disabled ? "hr-crest-breath" : ""
      }`}
    >
      <Image
        src={HERITAGE_ASSETS.wreathCrest}
        alt=""
        aria-hidden="true"
        width={334}
        height={441}
        priority={priority}
        loading={priority ? "eager" : "lazy"}
        unoptimized
        className="hr-engraving absolute inset-0 w-full h-full object-contain opacity-92"
      />
      <span
        className={`relative z-10 hr-ink-display ${fontSizeClass} tracking-[0.14em] pl-[0.14em] text-[#35251B] select-none`}
      >
        {safeMono}
      </span>
    </div>
  );
}

export function HeritageEngravedRule({
  className = "max-w-[16rem] mx-auto",
}: {
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-2.5 ${className}`}>
      <TemplateDividerReveal
        personality="heritage"
        origin="right"
        className="h-px flex-1 bg-[#B79F7A]"
      />
      <Image
        src={HERITAGE_ASSETS.dividerRibbon}
        alt=""
        aria-hidden="true"
        width={509}
        height={121}
        loading="lazy"
        unoptimized
        className="hr-engraving w-20 sm:w-24 h-auto shrink-0 object-contain opacity-80"
      />
      <TemplateDividerReveal
        personality="heritage"
        origin="left"
        className="h-px flex-1 bg-[#B79F7A]"
      />
    </div>
  );
}

export function HeritageSectionHeader({
  eyebrow,
  title,
  subtitle,
  useScript = false,
}: {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  useScript?: boolean;
}) {
  return (
    <header className="text-center max-w-xl mx-auto mb-10 sm:mb-14 space-y-3">
      {eyebrow && (
        <p className="hr-eyebrow text-[#756051]">{eyebrow}</p>
      )}
      {title && (
        <h2
          className={
            useScript
              ? "hr-script text-4xl sm:text-5xl text-[var(--text-primary)]"
              : "hr-ink-display text-2xl sm:text-3xl md:text-[2.15rem] leading-snug text-balance"
          }
        >
          {title}
        </h2>
      )}
      <HeritageEngravedRule />
      {subtitle && (
        <p className="hr-italic-serif text-base sm:text-lg text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
          {subtitle}
        </p>
      )}
    </header>
  );
}
