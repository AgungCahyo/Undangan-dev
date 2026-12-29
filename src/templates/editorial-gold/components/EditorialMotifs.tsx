"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { useTemplateMotion } from "@/src/templates/shared/motion-presets";

export const EDITORIAL_GOLD_ASSETS = {
  heroCrest: "/images/templates/editorial-gold/hero-crest.webp",
  cornerDeco: "/images/templates/editorial-gold/corner-deco.webp",
  laurelRibbon: "/images/templates/editorial-gold/laurel-ribbon.webp",
  dividerBotanical: "/images/templates/editorial-gold/divider-botanical.webp",
  dividerLozenge: "/images/templates/editorial-gold/divider-lozenge.webp",
  waxSeal: "/images/templates/editorial-gold/wax-seal.webp",
  cardFlourish: "/images/templates/editorial-gold/card-flourish.webp",
  wreathSeal: "/images/templates/editorial-gold/wreath-seal.webp",
  foilMist: "/images/templates/editorial-gold/foil-mist.webp",
} as const;

export function EditorialMuseumCornerHairlines() {
  const { disabled } = useTemplateMotion("editorial");

  const corners = [
    { pos: "top-0 left-0", rot: "", x: -8, y: -8 },
    { pos: "top-0 right-0", rot: "rotate-90", x: 8, y: -8 },
    { pos: "bottom-0 right-0", rot: "rotate-180", x: 8, y: 8 },
    { pos: "bottom-0 left-0", rot: "-rotate-90", x: -8, y: 8 },
  ];

  return (
    <div
      className="pointer-events-none absolute inset-2.5 top-[calc(var(--kn-preview-header-h,0px)+0.625rem)] sm:inset-x-6 sm:bottom-6 sm:top-[calc(var(--kn-preview-header-h,0px)+1.5rem)] z-10 overflow-hidden"
      aria-hidden="true"
    >
      {corners.map((corner, i) => (
        <motion.div
          key={corner.pos}
          initial={disabled ? false : { opacity: 0, x: corner.x, y: corner.y }}
          animate={{ opacity: 0.78, x: 0, y: 0 }}
          transition={{ duration: 0.65, delay: 0.1 + i * 0.04, ease: [0.19, 1, 0.22, 1] }}
          className={`eg-corner-deco absolute ${corner.pos} w-10 sm:w-20 md:w-24 h-auto`}
        >
          <Image
            src={EDITORIAL_GOLD_ASSETS.cornerDeco}
            alt=""
            width={376}
            height={296}
            unoptimized
            className={`w-full h-auto object-contain select-none pointer-events-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.08)] ${corner.rot}`}
          />
        </motion.div>
      ))}
    </div>
  );
}

export function EditorialHeroCrest({
  className = "w-32 sm:w-44 md:w-52",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  const { disabled } = useTemplateMotion("editorial");
  return (
    <Image
      src={EDITORIAL_GOLD_ASSETS.heroCrest}
      alt=""
      aria-hidden="true"
      width={562}
      height={203}
      priority={priority}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        disabled ? "" : "eg-crest-float"
      } ${className}`}
    />
  );
}

export function EditorialLaurelRibbon({
  className = "w-36 sm:w-48",
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  const { disabled } = useTemplateMotion("editorial");
  return (
    <Image
      src={EDITORIAL_GOLD_ASSETS.laurelRibbon}
      alt=""
      aria-hidden="true"
      width={529}
      height={271}
      unoptimized
      className={`h-auto object-contain pointer-events-none select-none ${
        flip ? "-scale-x-100" : ""
      } ${disabled ? "" : "eg-breeze-sway"} ${className}`}
    />
  );
}

export function EditorialBotanicalDivider({
  className = "w-48 sm:w-64",
  variant = "botanical",
}: {
  className?: string;
  variant?: "botanical" | "lozenge";
}) {
  const src =
    variant === "lozenge"
      ? EDITORIAL_GOLD_ASSETS.dividerLozenge
      : EDITORIAL_GOLD_ASSETS.dividerBotanical;
  const w = variant === "lozenge" ? 632 : 575;
  const h = variant === "lozenge" ? 242 : 106;

  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-3 w-full">
      <span className="h-px flex-1 max-w-[90px] bg-[var(--accent)]/35" />
      <Image
        src={src}
        alt=""
        width={w}
        height={h}
        unoptimized
        className={`h-auto object-contain pointer-events-none select-none shrink-0 ${className}`}
      />
      <span className="h-px flex-1 max-w-[90px] bg-[var(--accent)]/35" />
    </div>
  );
}

export function EditorialCardFlourish({
  className = "w-16 sm:w-20",
  corner = "bottom-right",
}: {
  className?: string;
  corner?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}) {
  const posClass =
    corner === "top-left"
      ? "top-1.5 left-1.5 -scale-y-100"
      : corner === "top-right"
        ? "top-1.5 right-1.5 rotate-180"
        : corner === "bottom-left"
          ? "bottom-1.5 left-1.5"
          : "bottom-1.5 right-1.5 -scale-x-100";

  return (
    <Image
      src={EDITORIAL_GOLD_ASSETS.cardFlourish}
      alt=""
      aria-hidden="true"
      width={460}
      height={286}
      unoptimized
      className={`pointer-events-none select-none absolute opacity-75 object-contain h-auto ${posClass} ${className}`}
    />
  );
}

export function EditorialWreathSeal({
  children,
  className = "w-44 h-44 sm:w-56 sm:h-56",
  ambient = true,
}: {
  children?: React.ReactNode;
  className?: string;
  ambient?: boolean;
}) {
  const { disabled } = useTemplateMotion("editorial");
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <Image
        src={EDITORIAL_GOLD_ASSETS.wreathSeal}
        alt=""
        aria-hidden="true"
        width={367}
        height={344}
        unoptimized
        className={`absolute inset-0 w-full h-full object-contain pointer-events-none select-none ${
          ambient && !disabled ? "eg-wreath-breath" : ""
        }`}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function EditorialFoilMistLayer({ className = "opacity-45" }: { className?: string }) {
  const { disabled } = useTemplateMotion("editorial");
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      <Image
        src={EDITORIAL_GOLD_ASSETS.foilMist}
        alt=""
        fill
        unoptimized
        sizes="100vw"
        className={`object-cover ${disabled ? "" : "eg-foil-drift"}`}
      />
    </div>
  );
}

export function EditorialFolioHeader({
  folio,
  title,
  subtitle,
  align = "center",
  dividerVariant,
}: {
  folio: string;
  title?: string;
  subtitle?: string;
  align?: "left" | "center";
  dividerVariant?: "botanical" | "lozenge";
}) {
  return (
    <header
      className={`mb-12 md:mb-16 ${
        align === "left" ? "text-left" : "text-center max-w-xl mx-auto"
      }`}
    >
      <div
        className={`inline-flex items-center gap-3 mb-4 ${
          align === "center" ? "justify-center" : ""
        }`}
      >
        <span className="font-mono text-[10px] tracking-[0.26em] text-[var(--accent)]">
          {folio}
        </span>
        <span className="w-8 h-px bg-[var(--accent)]/55" aria-hidden="true" />
        <span className="eyebrow">{title}</span>
      </div>
      {dividerVariant && (
        <div className="mb-4 max-w-xs mx-auto">
          <EditorialBotanicalDivider
            variant={dividerVariant}
            className={dividerVariant === "lozenge" ? "w-28 sm:w-36" : "w-32 sm:w-40"}
          />
        </div>
      )}
      {subtitle && (
        <p className="font-body text-sm md:text-[0.95rem] leading-relaxed text-[var(--text-secondary)] break-words">
          {subtitle}
        </p>
      )}
    </header>
  );
}

export function EditorialWaxSealBadge({
  monogram,
  split,
}: {
  monogram: string;
  split?: boolean;
}) {
  const { disabled } = useTemplateMotion("editorial");
  return (
    <span
      className={`relative flex h-full w-full items-center justify-center rounded-full transition-transform ${
        split ? "scale-95 opacity-80" : ""
      } ${!disabled && !split ? "eg-seal-shimmer" : ""}`}
    >
      <Image
        src={EDITORIAL_GOLD_ASSETS.waxSeal}
        alt=""
        aria-hidden="true"
        width={319}
        height={327}
        unoptimized
        className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(92,66,24,0.28)]"
      />
      <span className="absolute inset-0 z-10 flex items-center justify-center font-display text-base sm:text-lg tracking-[0.12em] text-[#3a2a12] font-semibold">
        {monogram}
      </span>
    </span>
  );
}
