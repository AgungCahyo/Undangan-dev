"use client";

import Image from "next/image";

export const BALAI_ASSETS = {
  gununganCrest: {
    src: "/images/templates/classic-burgundy-v2/gunungan-crest.webp",
    width: 233,
    height: 389,
  },
  cornerUkiran: {
    src: "/images/templates/classic-burgundy-v2/corner-ukiran.webp",
    width: 359,
    height: 357,
  },
  melatiSpray: {
    src: "/images/templates/classic-burgundy-v2/melati-spray.webp",
    width: 334,
    height: 366,
  },
  dividerKawung: {
    src: "/images/templates/classic-burgundy-v2/divider-kawung.webp",
    width: 422,
    height: 96,
  },
  waxSeal: {
    src: "/images/templates/classic-burgundy-v2/wax-seal.webp",
    width: 294,
    height: 293,
  },
  lotusFlourish: {
    src: "/images/templates/classic-burgundy-v2/lotus-flourish.webp",
    width: 416,
    height: 255,
  },
} as const;

function toneClass(tone: "gold" | "ink"): string {
  return tone === "gold"
    ? "opacity-92 drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
    : "brightness-[0.82] contrast-[1.08] opacity-88";
}

export function BalaiGununganCrest({
  className = "w-11 sm:w-14 h-auto",
  tone = "gold",
}: {
  className?: string;
  tone?: "gold" | "ink";
}) {
  return (
    <Image
      src={BALAI_ASSETS.gununganCrest.src}
      width={BALAI_ASSETS.gununganCrest.width}
      height={BALAI_ASSETS.gununganCrest.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${toneClass(tone)} ${className}`}
    />
  );
}

export function BalaiMelatiSpray({
  className = "w-24 sm:w-32 h-auto",
  tone = "gold",
}: {
  className?: string;
  tone?: "gold" | "ink";
}) {
  return (
    <Image
      src={BALAI_ASSETS.melatiSpray.src}
      width={BALAI_ASSETS.melatiSpray.width}
      height={BALAI_ASSETS.melatiSpray.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${
        tone === "gold" ? "opacity-88" : "brightness-[0.9] contrast-[1.06] opacity-82"
      } ${className}`}
    />
  );
}

export function BalaiLotusFlourish({
  className = "w-28 sm:w-40 h-auto",
  tone = "gold",
}: {
  className?: string;
  tone?: "gold" | "ink";
}) {
  return (
    <Image
      src={BALAI_ASSETS.lotusFlourish.src}
      width={BALAI_ASSETS.lotusFlourish.width}
      height={BALAI_ASSETS.lotusFlourish.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${toneClass(tone)} ${className}`}
    />
  );
}

export function BalaiWaxSeal({
  className = "w-14 h-14",
  monogram = "",
}: {
  className?: string;
  monogram?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
    >
      <Image
        src={BALAI_ASSETS.waxSeal.src}
        width={BALAI_ASSETS.waxSeal.width}
        height={BALAI_ASSETS.waxSeal.height}
        unoptimized
        alt=""
        className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(24,6,10,0.42)]"
      />
      {monogram && (
        <span className="absolute inset-0 flex items-center justify-center font-display text-[0.72rem] tracking-[0.12em] text-[#f3e1b7] font-medium pl-[0.12em]">
          {monogram}
        </span>
      )}
    </div>
  );
}

export function BalaiKawungRule({
  className = "",
  tone = "ink",
}: {
  className?: string;
  tone?: "gold" | "ink";
}) {
  const lineGrad =
    tone === "gold" ? "rgba(200,162,90,0.55)" : "rgba(125,92,36,0.42)";
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-2.5 sm:gap-3 ${className}`}
    >
      <span
        className="h-px flex-1 max-w-[72px]"
        style={{ background: `linear-gradient(to left, ${lineGrad}, transparent)` }}
      />
      <Image
        src={BALAI_ASSETS.dividerKawung.src}
        width={BALAI_ASSETS.dividerKawung.width}
        height={BALAI_ASSETS.dividerKawung.height}
        unoptimized
        alt=""
        className={`w-28 sm:w-36 h-auto object-contain shrink-0 pointer-events-none select-none ${toneClass(tone)}`}
      />
      <span
        className="h-px flex-1 max-w-[72px]"
        style={{ background: `linear-gradient(to right, ${lineGrad}, transparent)` }}
      />
    </div>
  );
}

export function BalaiCornerLattice({
  tone = "gold",
}: {
  tone?: "gold" | "ink";
}) {
  const corners = [
    { pos: "top-2.5 left-2.5 sm:top-4 sm:left-4", tf: "" },
    { pos: "top-2.5 right-2.5 sm:top-4 sm:right-4", tf: "scale-x-[-1]" },
    { pos: "bottom-2.5 left-2.5 sm:bottom-4 sm:left-4", tf: "scale-y-[-1]" },
    { pos: "bottom-2.5 right-2.5 sm:bottom-4 sm:right-4", tf: "scale-[-1]" },
  ];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      {corners.map(({ pos, tf }) => (
        <Image
          key={pos}
          src={BALAI_ASSETS.cornerUkiran.src}
          width={BALAI_ASSETS.cornerUkiran.width}
          height={BALAI_ASSETS.cornerUkiran.height}
          unoptimized
          alt=""
          className={`absolute ${pos} w-11 sm:w-16 lg:w-20 h-auto object-contain pointer-events-none select-none ${tf} ${
            tone === "gold"
              ? "opacity-75"
              : "brightness-[0.8] contrast-[1.06] opacity-55"
          }`}
        />
      ))}
    </div>
  );
}

export function BalaiSectionHeader({
  eyebrow,
  title,
  subtitle,
  tone = "bone",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  tone?: "bone" | "silk";
}) {
  const isSilk = tone === "silk";
  return (
    <header className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3">
      {eyebrow && (
        <p className={isSilk ? "bk-eyebrow-dark" : "bk-eyebrow"}>{eyebrow}</p>
      )}
      <h2
        className={`font-display bk-heading-balance text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.15] font-medium ${
          isSilk ? "text-[#f5ecdf]" : "text-[#231416]"
        }`}
      >
        {title}
      </h2>
      <BalaiKawungRule tone={isSilk ? "gold" : "ink"} className="pt-1" />
      {subtitle && (
        <p
          className={`font-body text-base leading-relaxed pt-1 ${
            isSilk ? "text-[#d7c5af]" : "text-[#5a4044]"
          }`}
        >
          {subtitle}
        </p>
      )}
    </header>
  );
}
