"use client";

import Image from "next/image";
import {
  TemplateDividerReveal,
  useTemplateMotion,
} from "@/src/templates/shared/motion-presets";

export const ROSE_V2_ASSETS = {
  courtyardArch: "/images/templates/rose-terracotta-v2/courtyard-arch.jpg",
  terracottaTile: "/images/templates/rose-terracotta-v2/terracotta-tile.jpg",
  plasterCream: "/images/templates/rose-terracotta-v2/plaster-cream.webp",
  linenTerracotta: "/images/templates/rose-terracotta-v2/linen-terracotta.webp",
  archCrown: "/images/templates/rose-terracotta-v2/arch-crown.webp",
  oliveBranchLeft: "/images/templates/rose-terracotta-v2/olive-branch-left.webp",
  ranunculusRight: "/images/templates/rose-terracotta-v2/ranunculus-right.webp",
  oliveRoseSprig: "/images/templates/rose-terracotta-v2/olive-rose-sprig.webp",
  dividerOlive: "/images/templates/rose-terracotta-v2/divider-olive.webp",
  clayWaxSeal: "/images/templates/rose-terracotta-v2/clay-wax-seal.webp",
  ceramicCorner: "/images/templates/rose-terracotta-v2/ceramic-corner.webp",
  petalCluster: "/images/templates/rose-terracotta-v2/petal-cluster.webp",
  ceramicBorder: "/images/templates/rose-terracotta-v2/ceramic-border.webp",
  sunStamp: "/images/templates/rose-terracotta-v2/sun-stamp.webp",
  roseRibbon: "/images/templates/rose-terracotta-v2/rose-ribbon.webp",
} as const;

export function RoseV2TerracottaCorner({
  tone = "terracotta",
}: {
  tone?: "terracotta" | "cream";
}) {
  const imgFilter =
    tone === "cream"
      ? "brightness-140 saturate-70 opacity-38"
      : "opacity-60";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-3 sm:inset-5 z-0"
    >
      {(
        [
          "top-0 left-0",
          "top-0 right-0 scale-x-[-1]",
          "bottom-0 right-0 scale-[-1]",
          "bottom-0 left-0 scale-y-[-1]",
        ] as const
      ).map((pos, idx) => (
        <Image
          key={idx}
          src={ROSE_V2_ASSETS.ceramicCorner}
          alt=""
          aria-hidden="true"
          width={231}
          height={235}
          loading="lazy"
          unoptimized
          className={`absolute ${pos} w-10 h-10 sm:w-14 sm:h-14 object-contain pointer-events-none select-none ${imgFilter}`}
        />
      ))}
    </div>
  );
}

export function RoseV2ArchCrown({
  className = "",
  priority = false,
  tone = "terracotta",
}: {
  className?: string;
  priority?: boolean;
  tone?: "terracotta" | "cream";
}) {
  const { disabled } = useTemplateMotion("artistic");
  return (
    <Image
      src={ROSE_V2_ASSETS.archCrown}
      alt=""
      aria-hidden="true"
      width={390}
      height={359}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        tone === "cream" ? "brightness-125 contrast-95" : ""
      } ${!disabled ? "rt2-clay-breathe" : ""} ${className}`}
    />
  );
}

export function RoseV2OliveBranchLeft({
  className = "",
  priority = false,
  sway = false,
}: {
  className?: string;
  priority?: boolean;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("artistic");
  return (
    <Image
      src={ROSE_V2_ASSETS.oliveBranchLeft}
      alt=""
      aria-hidden="true"
      width={191}
      height={405}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        sway && !disabled ? "rt2-olive-sway" : ""
      } ${className}`}
    />
  );
}

export function RoseV2RanunculusRight({
  className = "",
  priority = false,
  sway = false,
}: {
  className?: string;
  priority?: boolean;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("artistic");
  return (
    <Image
      src={ROSE_V2_ASSETS.ranunculusRight}
      alt=""
      aria-hidden="true"
      width={196}
      height={406}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        sway && !disabled ? "rt2-ranunculus-sway" : ""
      } ${className}`}
    />
  );
}

export function RoseV2OliveDivider({
  tone = "terracotta",
  className = "",
}: {
  tone?: "terracotta" | "cream";
  className?: string;
}) {
  const ruleClass =
    tone === "cream" ? "bg-[#f0d7c9]/35" : "bg-[#8d3d28]/28";
  const imgClass =
    tone === "cream"
      ? "brightness-140 saturate-70 opacity-85"
      : "opacity-90";

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-2.5 max-w-[16rem] mx-auto ${className}`}
    >
      <TemplateDividerReveal
        personality="artistic"
        origin="right"
        className={`h-px flex-1 ${ruleClass}`}
      />
      <Image
        src={ROSE_V2_ASSETS.dividerOlive}
        alt=""
        aria-hidden="true"
        width={444}
        height={115}
        loading="lazy"
        unoptimized
        className={`w-24 sm:w-28 h-auto shrink-0 object-contain pointer-events-none select-none ${imgClass}`}
      />
      <TemplateDividerReveal
        personality="artistic"
        origin="left"
        className={`h-px flex-1 ${ruleClass}`}
      />
    </div>
  );
}

export function RoseV2CeramicBorder({
  className = "",
  tone = "terracotta",
}: {
  className?: string;
  tone?: "terracotta" | "cream";
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex justify-center pointer-events-none select-none ${className}`}
    >
      <Image
        src={ROSE_V2_ASSETS.ceramicBorder}
        alt=""
        aria-hidden="true"
        width={459}
        height={141}
        loading="lazy"
        unoptimized
        className={`w-44 sm:w-56 h-auto object-contain ${
          tone === "cream" ? "brightness-125 opacity-80" : "opacity-85"
        }`}
      />
    </div>
  );
}

export function RoseV2RoseRibbon({
  className = "",
  tone = "terracotta",
}: {
  className?: string;
  tone?: "terracotta" | "cream";
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex justify-center pointer-events-none select-none ${className}`}
    >
      <Image
        src={ROSE_V2_ASSETS.roseRibbon}
        alt=""
        aria-hidden="true"
        width={453}
        height={286}
        loading="lazy"
        unoptimized
        className={`w-36 sm:w-44 h-auto object-contain ${
          tone === "cream" ? "brightness-115 opacity-90" : "opacity-90"
        }`}
      />
    </div>
  );
}

export function RoseV2ClayWaxSeal({
  className = "",
  monogram,
}: {
  className?: string;
  monogram?: string;
}) {
  const { disabled } = useTemplateMotion("artistic");
  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center pointer-events-none select-none ${className}`}
    >
      <Image
        src={ROSE_V2_ASSETS.clayWaxSeal}
        alt=""
        aria-hidden="true"
        width={231}
        height={233}
        loading="lazy"
        unoptimized
        className={`w-full h-full object-contain drop-shadow-sm ${
          !disabled ? "rt2-clay-breathe" : ""
        }`}
      />
      {monogram && (
        <span className="absolute inset-0 flex items-center justify-center font-display text-sm sm:text-base tracking-[0.14em] pl-[0.14em] text-[#fcf6ee] drop-shadow-[0_1px_2px_rgba(47,29,24,0.65)]">
          {monogram}
        </span>
      )}
    </div>
  );
}

export function RoseV2SunStamp({
  className = "",
}: {
  className?: string;
}) {
  return (
    <Image
      src={ROSE_V2_ASSETS.sunStamp}
      alt=""
      aria-hidden="true"
      width={200}
      height={258}
      loading="lazy"
      unoptimized
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}

export function RoseV2PetalCluster({
  className = "",
  drift = false,
}: {
  className?: string;
  drift?: boolean;
}) {
  const { disabled } = useTemplateMotion("artistic");
  return (
    <Image
      src={ROSE_V2_ASSETS.petalCluster}
      alt=""
      aria-hidden="true"
      width={446}
      height={288}
      loading="lazy"
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        drift && !disabled ? "rt2-petal-drift" : ""
      } ${className}`}
    />
  );
}

export function RoseV2OliveSprig({
  className = "",
  priority = false,
  sway = false,
}: {
  className?: string;
  priority?: boolean;
  sway?: boolean;
}) {
  const { disabled } = useTemplateMotion("artistic");
  const shouldSway = sway && !disabled;

  return (
    <Image
      src={ROSE_V2_ASSETS.oliveRoseSprig}
      alt=""
      aria-hidden="true"
      width={635}
      height={717}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        shouldSway ? "rt2-olive-sway" : ""
      } ${className}`}
    />
  );
}

export function RoseV2TileBand({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rt2-tile-band ${className}`} />;
}

export function RoseV2SectionHeader({
  eyebrow,
  title,
  subtitle,
  showDivider = false,
  useCeramicDivider = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  showDivider?: boolean;
  useCeramicDivider?: boolean;
}) {
  return (
    <header className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 space-y-2.5">
      {eyebrow && <p className="rt2-eyebrow">{eyebrow}</p>}
      <h2 className="font-display rt2-heading-balance text-[2rem] sm:text-[2.65rem] leading-[1.12] font-medium text-[#2f1d18]">
        {title}
      </h2>
      {showDivider &&
        (useCeramicDivider ? (
          <RoseV2CeramicBorder className="pt-1" />
        ) : (
          <RoseV2OliveDivider className="pt-1" />
        ))}
      {subtitle && (
        <p className="font-body text-sm sm:text-base italic text-[#5b4139] max-w-lg mx-auto leading-relaxed">
          {subtitle}
        </p>
      )}
    </header>
  );
}
