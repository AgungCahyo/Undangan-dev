"use client";

import Image from "next/image";

export const BOTANICAL_V2_ASSETS = {
  heroCrown: {
    src: "/images/templates/botanical-sage-v2/hero-crown.webp",
    width: 559,
    height: 284,
  },
  eucalyptusLeft: {
    src: "/images/templates/botanical-sage-v2/eucalyptus-left.webp",
    width: 263,
    height: 400,
  },
  sageRight: {
    src: "/images/templates/botanical-sage-v2/sage-right.webp",
    width: 268,
    height: 389,
  },
  dividerGarland: {
    src: "/images/templates/botanical-sage-v2/divider-garland.webp",
    width: 548,
    height: 158,
  },
  wreathSeal: {
    src: "/images/templates/botanical-sage-v2/wreath-seal.webp",
    width: 277,
    height: 278,
  },
  berryTwig: {
    src: "/images/templates/botanical-sage-v2/berry-twig.webp",
    width: 167,
    height: 219,
  },
} as const;

function toneFilterClass(tone: "sage" | "brass"): string {
  return tone === "brass"
    ? "brightness-[1.35] contrast-95 saturate-[0.82] opacity-85"
    : "opacity-90";
}

export function BotanicalV2CornerMullion({
  tone = "brass",
}: {
  tone?: "brass" | "sage";
}) {
  const strokeColor =
    tone === "brass" ? "rgba(183, 156, 104, 0.55)" : "rgba(72, 104, 83, 0.35)";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-2.5 sm:inset-5 z-0"
    >
      <span
        className="absolute top-0 left-0 h-5 w-5 border-t border-l"
        style={{ borderColor: strokeColor }}
      />
      <span
        className="absolute top-0 right-0 h-5 w-5 border-t border-r"
        style={{ borderColor: strokeColor }}
      />
      <span
        className="absolute bottom-0 left-0 h-5 w-5 border-b border-l"
        style={{ borderColor: strokeColor }}
      />
      <span
        className="absolute bottom-0 right-0 h-5 w-5 border-b border-r"
        style={{ borderColor: strokeColor }}
      />
    </div>
  );
}

export function BotanicalV2HeroCrown({
  tone = "brass",
  className = "w-36 sm:w-52 h-auto",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  return (
    <Image
      src={BOTANICAL_V2_ASSETS.heroCrown.src}
      width={BOTANICAL_V2_ASSETS.heroCrown.width}
      height={BOTANICAL_V2_ASSETS.heroCrown.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${toneFilterClass(tone)} ${className}`}
    />
  );
}

export function BotanicalV2EucalyptusLeft({
  tone = "sage",
  className = "w-20 sm:w-28 h-auto",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  return (
    <Image
      src={BOTANICAL_V2_ASSETS.eucalyptusLeft.src}
      width={BOTANICAL_V2_ASSETS.eucalyptusLeft.width}
      height={BOTANICAL_V2_ASSETS.eucalyptusLeft.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${toneFilterClass(tone)} ${className}`}
    />
  );
}

export function BotanicalV2SageRight({
  tone = "sage",
  className = "w-20 sm:w-28 h-auto",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  return (
    <Image
      src={BOTANICAL_V2_ASSETS.sageRight.src}
      width={BOTANICAL_V2_ASSETS.sageRight.width}
      height={BOTANICAL_V2_ASSETS.sageRight.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${toneFilterClass(tone)} ${className}`}
    />
  );
}

export function BotanicalV2GarlandDivider({
  tone = "sage",
  className = "w-44 sm:w-56 h-auto",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  return (
    <Image
      src={BOTANICAL_V2_ASSETS.dividerGarland.src}
      width={BOTANICAL_V2_ASSETS.dividerGarland.width}
      height={BOTANICAL_V2_ASSETS.dividerGarland.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${toneFilterClass(tone)} ${className}`}
    />
  );
}

export function BotanicalV2WreathSeal({
  tone = "sage",
  className = "w-28 sm:w-36 h-auto",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  return (
    <Image
      src={BOTANICAL_V2_ASSETS.wreathSeal.src}
      width={BOTANICAL_V2_ASSETS.wreathSeal.width}
      height={BOTANICAL_V2_ASSETS.wreathSeal.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${toneFilterClass(tone)} ${className}`}
    />
  );
}

export function BotanicalV2BerryTwig({
  tone = "sage",
  className = "w-10 sm:w-12 h-auto",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  return (
    <Image
      src={BOTANICAL_V2_ASSETS.berryTwig.src}
      width={BOTANICAL_V2_ASSETS.berryTwig.width}
      height={BOTANICAL_V2_ASSETS.berryTwig.height}
      unoptimized
      alt=""
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${toneFilterClass(tone)} ${className}`}
    />
  );
}

export function BotanicalV2Crest({
  tone = "sage",
  className = "w-9 sm:w-12 h-auto",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  return <BotanicalV2BerryTwig tone={tone} className={className} />;
}

export function BotanicalV2Rule({
  tone = "sage",
  className = "",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  const color =
    tone === "brass" ? "rgba(226, 210, 174, 0.44)" : "rgba(72, 104, 83, 0.28)";
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-2.5 sm:gap-3 ${className}`}
    >
      <span className="h-px flex-1 max-w-[72px]" style={{ backgroundColor: color }} />
      <BotanicalV2GarlandDivider
        tone={tone}
        className="w-20 sm:w-28 h-auto shrink-0"
      />
      <span className="h-px flex-1 max-w-[72px]" style={{ backgroundColor: color }} />
    </div>
  );
}

export function BotanicalV2SectionHeader({
  eyebrow,
  title,
  subtitle,
  tone = "light",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  tone?: "light" | "dark";
}) {
  const isDark = tone === "dark";
  return (
    <header className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 space-y-3">
      {eyebrow && (
        <p className={isDark ? "bs2-eyebrow-dark" : "bs2-eyebrow"}>{eyebrow}</p>
      )}
      <h2
        className={`font-display bs2-heading-balance text-3xl sm:text-5xl leading-[1.1] font-medium break-words ${
          isDark ? "text-[#f1f5ef]" : "text-[#18261d]"
        }`}
      >
        {title}
      </h2>
      <BotanicalV2Rule tone={isDark ? "brass" : "sage"} className="pt-1" />
      {subtitle && (
        <p
          className={`font-body text-sm sm:text-base leading-relaxed max-w-xl mx-auto pt-1 break-words ${
            isDark ? "text-[#c9d6cb]" : "text-[#43574a]"
          }`}
        >
          {subtitle}
        </p>
      )}
    </header>
  );
}
