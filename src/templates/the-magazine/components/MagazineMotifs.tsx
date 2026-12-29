"use client";

import Image from "next/image";
import { TemplateDividerReveal, useTemplateMotion } from "@/src/templates/shared/motion-presets";

export const MAGAZINE_ASSETS = {
  roseEtching: "/images/templates/the-magazine/rose-etching.webp",
  colophonSeal: "/images/templates/the-magazine/colophon-seal.webp",
  oliveLilyCutout: "/images/templates/the-magazine/olive-lily-cutout.webp",
  dividerCompass: "/images/templates/the-magazine/divider-compass.webp",
  bookmarkRibbon: "/images/templates/the-magazine/bookmark-ribbon.webp",
  poppyEtching: "/images/templates/the-magazine/poppy-etching.webp",
  ovalStamp: "/images/templates/the-magazine/oval-stamp.webp",
  dividerFleuron: "/images/templates/the-magazine/divider-fleuron.webp",
  linenPlate: "/images/templates/the-magazine/linen-plate.webp",
} as const;

export function MagazineBookmarkRibbon({
  className = "w-10 sm:w-14",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const { disabled } = useTemplateMotion("magazine");
  return (
    <Image
      src={MAGAZINE_ASSETS.bookmarkRibbon}
      alt=""
      aria-hidden="true"
      width={113}
      height={355}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        inverted ? "invert opacity-70" : "opacity-85 mix-blend-multiply"
      } ${disabled ? "" : "mg-ribbon-sway"} ${className}`}
    />
  );
}

export function MagazineRoseEtching({
  className = "w-28 sm:w-40",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const { disabled } = useTemplateMotion("magazine");
  return (
    <Image
      src={MAGAZINE_ASSETS.roseEtching}
      alt=""
      aria-hidden="true"
      width={282}
      height={265}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        inverted ? "invert opacity-30" : "mix-blend-multiply"
      } ${disabled ? "" : "mg-etching-breathe"} ${className}`}
    />
  );
}

export function MagazineOliveLily({
  className = "w-20 sm:w-28",
}: {
  className?: string;
}) {
  const { disabled } = useTemplateMotion("magazine");
  return (
    <Image
      src={MAGAZINE_ASSETS.oliveLilyCutout}
      alt=""
      aria-hidden="true"
      width={195}
      height={355}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none mix-blend-multiply ${
        disabled ? "" : "mg-etching-breathe"
      } ${className}`}
    />
  );
}

export function MagazinePoppyEtching({
  className = "w-10 sm:w-14",
}: {
  className?: string;
}) {
  const { disabled } = useTemplateMotion("magazine");
  return (
    <Image
      src={MAGAZINE_ASSETS.poppyEtching}
      alt=""
      aria-hidden="true"
      width={89}
      height={337}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none mix-blend-multiply ${
        disabled ? "" : "mg-etching-breathe"
      } ${className}`}
    />
  );
}

export function MagazineOvalStamp({
  className = "w-28 sm:w-36",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <Image
      src={MAGAZINE_ASSETS.ovalStamp}
      alt=""
      aria-hidden="true"
      width={456}
      height={312}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        inverted ? "invert opacity-60" : "mix-blend-multiply opacity-75"
      } ${className}`}
    />
  );
}

export function MagazineColophonSeal({
  className = "w-24 sm:w-32",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const { disabled } = useTemplateMotion("magazine");
  return (
    <Image
      src={MAGAZINE_ASSETS.colophonSeal}
      alt=""
      aria-hidden="true"
      width={294}
      height={294}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        inverted ? "invert opacity-75" : "mix-blend-multiply opacity-85"
      } ${disabled ? "" : "mg-seal-turn"} ${className}`}
    />
  );
}

export function MagazineCompassDivider({
  className = "w-56 sm:w-72",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <div aria-hidden="true" className="flex items-center justify-center w-full">
      <Image
        src={MAGAZINE_ASSETS.dividerCompass}
        alt=""
        width={488}
        height={34}
        unoptimized
        className={`h-auto object-contain pointer-events-none select-none ${
          inverted ? "invert opacity-65" : "mix-blend-multiply opacity-80"
        } ${className}`}
      />
    </div>
  );
}

export function MagazineFleuronDivider({
  className = "w-36 sm:w-48",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-3 w-full">
      <span
        className={`h-px flex-1 max-w-[72px] ${inverted ? "bg-white/25" : "bg-[#1A1918]/25"}`}
      />
      <Image
        src={MAGAZINE_ASSETS.dividerFleuron}
        alt=""
        width={546}
        height={128}
        unoptimized
        className={`h-auto object-contain pointer-events-none select-none shrink-0 ${
          inverted ? "invert opacity-75" : "mix-blend-multiply opacity-80"
        } ${className}`}
      />
      <span
        className={`h-px flex-1 max-w-[72px] ${inverted ? "bg-white/25" : "bg-[#1A1918]/25"}`}
      />
    </div>
  );
}

export function MagazineLinenLayer({
  className = "opacity-[0.06]",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 bg-repeat bg-[length:280px_280px] ${className}`}
      style={{ backgroundImage: `url(${MAGAZINE_ASSETS.linenPlate})` }}
    />
  );
}

export function MagazineSectionMasthead({
  folio,
  label,
  title,
  note,
  divider,
}: {
  folio: string;
  label: string;
  title?: string;
  note?: string;
  divider?: "compass" | "fleuron";
}) {
  return (
    <header className="mb-10 sm:mb-14">
      <div className="flex items-center justify-between gap-4 pb-2.5 border-b-2 border-[#111110]">
        <span className="mg-meta text-[#111110]">{label}</span>
        <span className="mg-meta text-[#8F241E]">{folio}</span>
      </div>
      {(title || note) && (
        <div className="pt-5 sm:pt-7 flex flex-col md:flex-row md:items-end justify-between gap-4">
          {title && (
            <h2 className="mg-display text-[clamp(2.35rem,5.8vw,4.5rem)] leading-[0.95] text-[#111110] text-balance">
              {title}
            </h2>
          )}
          {note && (
            <p className="text-xs sm:text-sm text-[#57534C] max-w-sm leading-relaxed md:text-right">
              {note}
            </p>
          )}
        </div>
      )}
      {divider && (
        <div className="pt-4">
          {divider === "compass" ? (
            <MagazineCompassDivider className="w-48 sm:w-64" />
          ) : (
            <MagazineFleuronDivider className="w-32 sm:w-40" />
          )}
        </div>
      )}
    </header>
  );
}

export function MagazineRule({
  strong = false,
  className = "",
}: {
  strong?: boolean;
  className?: string;
}) {
  return (
    <TemplateDividerReveal
      personality="magazine"
      origin="left"
      className={`${strong ? "h-[2px] bg-[#111110]" : "h-px bg-[#D6D2C9]"} ${className}`}
    />
  );
}
