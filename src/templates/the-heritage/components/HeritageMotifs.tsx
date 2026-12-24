"use client";

import { TemplateDividerReveal } from "@/src/templates/shared/motion-presets";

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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/templates/heritage-corner-scroll.png"
        alt=""
        width={240}
        height={255}
        className="hr-engraving hr-corner-ornament hr-corner-tl"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/templates/heritage-corner-scroll.png"
        alt=""
        width={240}
        height={255}
        className="hr-engraving hr-corner-ornament hr-corner-tr"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/templates/heritage-corner-scroll.png"
        alt=""
        width={240}
        height={255}
        className="hr-engraving hr-corner-ornament hr-corner-bl"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/templates/heritage-corner-scroll.png"
        alt=""
        width={240}
        height={255}
        className="hr-engraving hr-corner-ornament hr-corner-br"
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/templates/heritage-floral-spray.png"
        alt=""
        width={680}
        height={172}
        loading={priority ? "eager" : "lazy"}
        className="hr-engraving w-full h-auto opacity-85"
      />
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
  const safeMono = monogram.trim() || "H";
  const fontSizeClass =
    safeMono.length >= 3
      ? "text-xl sm:text-2xl"
      : "text-2xl sm:text-3xl";

  return (
    <div
      data-kn-role="heritage-monogram-crest"
      className={`relative mx-auto flex items-center justify-center ${sizeClass}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/templates/heritage-wreath.png"
        alt=""
        width={412}
        height={439}
        loading={priority ? "eager" : "lazy"}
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
  className = "max-w-[14rem] mx-auto",
}: {
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-3 ${className}`}>
      <TemplateDividerReveal
        personality="heritage"
        origin="right"
        className="h-px flex-1 bg-[#B79F7A]"
      />
      <svg
        width="16"
        height="10"
        viewBox="0 0 16 10"
        fill="none"
        className="shrink-0 text-[#8A6A3E]"
      >
        <path
          d="M1 5L8 1L15 5L8 9L1 5Z"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <circle cx="8" cy="5" r="1.4" fill="currentColor" />
      </svg>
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
