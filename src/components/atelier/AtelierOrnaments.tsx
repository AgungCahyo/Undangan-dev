"use client";

import type { ReactNode } from "react";

/**
 * Curated catalog of transparent ornaments, botanical illustrations,
 * wax seals, stamps, and archival paper textures drawn from KalaNikah's
 * 15 wedding invitation collections.
 */
export const ATELIER_ASSETS = {
  // Corners
  cornerUkiran: "/images/templates/classic-burgundy-v2/corner-ukiran.webp",
  cornerDeco: "/images/templates/editorial-gold/corner-deco.webp",
  cornerScroll: "/images/templates/heritage-corner-scroll.png",
  fernCorner: "/images/templates/garden-fern-corner.webp",

  // Dividers
  dividerKawung: "/images/templates/classic-burgundy-v2/divider-kawung.webp",
  dividerGarland: "/images/templates/botanical-sage-v2/divider-garland.webp",
  dividerRibbon: "/images/templates/the-heritage/divider-ribbon.webp",
  dividerFiligree: "/images/templates/classic-signature-v2/divider-filigree.webp",
  dividerBaroque: "/images/templates/the-heritage/divider-baroque.webp",
  cardCartouche: "/images/templates/the-heritage/card-cartouche.webp",

  // Botanicals & Emblems
  eucalyptusLeft: "/images/templates/botanical-sage-v2/eucalyptus-left.webp",
  oliveBranch: "/images/templates/rose-terracotta-v2/olive-branch-left.webp",
  roseBudSpray: "/images/templates/the-letter/rose-bud-spray.webp",
  berryTwig: "/images/templates/botanical-sage-v2/berry-twig.webp",
  gununganCrest: "/images/templates/classic-burgundy-v2/gunungan-crest.webp",
  crestWreath: "/images/templates/classic-signature-v2/crest-wreath.webp",
  heritageWreath: "/images/templates/heritage-wreath.png",
  poppyEtching: "/images/templates/the-magazine/poppy-etching.webp",
  floralSpray: "/images/templates/heritage-floral-spray.png",

  // Seals & Stamps
  waxSealGold: "/images/templates/editorial-gold/wax-seal.webp",
  waxSealBronze: "/images/templates/the-heritage/wax-seal.webp",
  postageStamp: "/images/templates/letter-postage-stamp.webp",
  specimenStamp: "/images/templates/garden-specimen-stamp.webp",
  sunEmblem: "/images/templates/riviera-sun-emblem.webp",

  // Archival Papers
  cottonPaper: "/images/templates/heritage-cotton-paper.jpg",
  vellumPaper: "/images/templates/classic-signature-v2/cotton-vellum.webp",
  herbariumPaper: "/images/templates/garden-herbarium-paper.webp",
  linenPaper: "/images/templates/letter-linen-texture.webp",

  // Celebrations
  celebrationToast: "/images/templates/celebration-party-toast.webp",
  celebrationCake: "/images/templates/celebration-cake.webp",
  celebrationBouquet: "/images/templates/celebration-bouquet.webp",
} as const;

export function AtelierPaperWash({
  variant = "cotton",
  className = "",
}: {
  variant?: "cotton" | "vellum" | "herbarium" | "linen";
  className?: string;
}) {
  const src =
    variant === "vellum"
      ? ATELIER_ASSETS.vellumPaper
      : variant === "herbarium"
        ? ATELIER_ASSETS.herbariumPaper
        : variant === "linen"
          ? ATELIER_ASSETS.linenPaper
          : ATELIER_ASSETS.cottonPaper;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 bg-cover bg-center ${className}`}
      style={{ backgroundImage: `url(${src})` }}
    />
  );
}

export function AtelierDivider({
  variant = "filigree",
  className = "",
  widthClass = "w-28 sm:w-36",
  tone = "dark",
}: {
  variant?: "kawung" | "garland" | "ribbon" | "filigree" | "baroque" | "cartouche";
  className?: string;
  widthClass?: string;
  tone?: "dark" | "light";
}) {
  const src =
    variant === "kawung"
      ? ATELIER_ASSETS.dividerKawung
      : variant === "garland"
        ? ATELIER_ASSETS.dividerGarland
        : variant === "ribbon"
          ? ATELIER_ASSETS.dividerRibbon
          : variant === "baroque"
            ? ATELIER_ASSETS.dividerBaroque
            : variant === "cartouche"
              ? ATELIER_ASSETS.cardCartouche
              : ATELIER_ASSETS.dividerFiligree;

  const lineClass =
    tone === "light"
      ? "bg-gradient-to-r from-transparent via-[#e8c67c]/45 to-[#e8c67c]/45"
      : "bg-gradient-to-r from-transparent via-[#c7ad87]/65 to-[#c7ad87]/65";
  const lineRightClass =
    tone === "light"
      ? "bg-gradient-to-l from-transparent via-[#e8c67c]/45 to-[#e8c67c]/45"
      : "bg-gradient-to-l from-transparent via-[#c7ad87]/65 to-[#c7ad87]/65";

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 select-none ${className}`}
    >
      <span className={`h-px flex-1 ${lineClass}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        decoding="async"
        className={`${widthClass} h-auto object-contain shrink-0 ${
          tone === "light"
            ? variant === "kawung"
              ? "opacity-75 brightness-125"
              : "opacity-55 invert brightness-150"
            : variant === "garland"
              ? "opacity-85"
              : "opacity-65"
        }`}
      />
      <span className={`h-px flex-1 ${lineRightClass}`} />
    </div>
  );
}

export function AtelierCornerOrnament({
  variant = "deco",
  position = "tl",
  className = "",
}: {
  variant?: "ukiran" | "deco" | "scroll" | "fern";
  position?: "tl" | "tr" | "bl" | "br";
  className?: string;
}) {
  const src =
    variant === "ukiran"
      ? ATELIER_ASSETS.cornerUkiran
      : variant === "scroll"
        ? ATELIER_ASSETS.cornerScroll
        : variant === "fern"
          ? ATELIER_ASSETS.fernCorner
          : ATELIER_ASSETS.cornerDeco;

  const posClass =
    position === "tl"
      ? "top-0 left-0"
      : position === "tr"
        ? "top-0 right-0 -scale-x-100"
        : position === "bl"
          ? "bottom-0 left-0 -scale-y-100"
          : "bottom-0 right-0 -scale-x-100 -scale-y-100";

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      decoding="async"
      className={`pointer-events-none select-none absolute ${posClass} ${className}`}
    />
  );
}

export function AtelierBotanicalSprig({
  variant = "eucalyptus",
  className = "",
  sway = true,
}: {
  variant?: "eucalyptus" | "olive" | "rose" | "berry" | "floral";
  className?: string;
  sway?: boolean;
}) {
  const src =
    variant === "olive"
      ? ATELIER_ASSETS.oliveBranch
      : variant === "rose"
        ? ATELIER_ASSETS.roseBudSpray
        : variant === "berry"
          ? ATELIER_ASSETS.berryTwig
          : variant === "floral"
            ? ATELIER_ASSETS.floralSpray
            : ATELIER_ASSETS.eucalyptusLeft;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      decoding="async"
      className={`pointer-events-none select-none ${sway ? "kn-botanical-sway" : ""} ${className}`}
    />
  );
}

export function AtelierWaxSeal({
  variant = "gold",
  size = "md",
  className = "",
  children,
}: {
  variant?: "gold" | "bronze";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  children?: ReactNode;
}) {
  const src =
    variant === "bronze" ? ATELIER_ASSETS.waxSealBronze : ATELIER_ASSETS.waxSealGold;
  const dims =
    size === "sm"
      ? "h-11 w-11"
      : size === "md"
        ? "h-14 w-14"
        : size === "lg"
          ? "h-20 w-20"
          : "h-24 w-24";

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center select-none ${dims} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(30,21,18,0.28)]"
      />
      <span className="relative z-10 flex flex-col items-center justify-center text-center leading-none">
        {children}
      </span>
    </div>
  );
}

export function AtelierWreathMedallion({
  variant = "crest",
  className = "",
  children,
}: {
  variant?: "crest" | "heritage";
  className?: string;
  children?: ReactNode;
}) {
  const src =
    variant === "heritage" ? ATELIER_ASSETS.heritageWreath : ATELIER_ASSETS.crestWreath;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="h-full w-full object-contain pointer-events-none"
      />
      {children ? (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function AtelierSpecimenStamp({
  variant = "specimen",
  className = "",
}: {
  variant?: "postage" | "specimen" | "sun";
  className?: string;
}) {
  const src =
    variant === "postage"
      ? ATELIER_ASSETS.postageStamp
      : variant === "sun"
        ? ATELIER_ASSETS.sunEmblem
        : ATELIER_ASSETS.specimenStamp;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      decoding="async"
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}
