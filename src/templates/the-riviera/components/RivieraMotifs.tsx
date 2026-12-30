"use client";

import Image from "next/image";

export const RIVIERA_ASSETS = {
  lemonBranch: "/images/templates/riviera-lemon-branch.webp",
  sunEmblem: "/images/templates/riviera-sun-emblem.webp",
  amalfiVilla: "/images/templates/riviera-amalfi-villa.webp",
  majolicaCorner: "/images/templates/the-riviera/majolica-corner.webp",
  citrusBlossomRight: "/images/templates/the-riviera/citrus-blossom-right.webp",
  coastalShellStamp: "/images/templates/the-riviera/coastal-shell-stamp.webp",
  waveCrestDivider: "/images/templates/the-riviera/wave-crest-divider.webp",
} as const;

export function RivieraLemonBranch({
  className = "",
  sway = false,
  priority = false,
}: {
  className?: string;
  sway?: boolean;
  priority?: boolean;
}) {
  return (
    <Image
      src={RIVIERA_ASSETS.lemonBranch}
      alt=""
      aria-hidden="true"
      width={640}
      height={815}
      priority={priority}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        sway ? "rv-tide-sway" : ""
      } ${className}`}
    />
  );
}

export function RivieraCitrusBlossom({
  className = "",
  sway = false,
  priority = false,
}: {
  className?: string;
  sway?: boolean;
  priority?: boolean;
}) {
  return (
    <Image
      src={RIVIERA_ASSETS.citrusBlossomRight}
      alt=""
      aria-hidden="true"
      width={602}
      height={720}
      priority={priority}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        sway ? "rv-blossom-sway" : ""
      } ${className}`}
    />
  );
}

export function RivieraMajolicaCorner({
  className = "",
  flip = "none",
  priority = false,
}: {
  className?: string;
  flip?: "none" | "x" | "y" | "xy";
  priority?: boolean;
}) {
  const flipClass =
    flip === "x"
      ? "-scale-x-100"
      : flip === "y"
        ? "-scale-y-100"
        : flip === "xy"
          ? "-scale-x-100 -scale-y-100"
          : "";
  return (
    <Image
      src={RIVIERA_ASSETS.majolicaCorner}
      alt=""
      aria-hidden="true"
      width={676}
      height={680}
      priority={priority}
      unoptimized
      className={`pointer-events-none select-none object-contain ${flipClass} ${className}`}
    />
  );
}

export function RivieraSunEmblem({
  className = "",
  priority = false,
  drift = false,
}: {
  className?: string;
  priority?: boolean;
  drift?: boolean;
}) {
  return (
    <Image
      src={RIVIERA_ASSETS.sunEmblem}
      alt=""
      aria-hidden="true"
      width={560}
      height={460}
      priority={priority}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        drift ? "rv-sun-drift" : ""
      } ${className}`}
    />
  );
}

export function RivieraAmalfiVilla({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={RIVIERA_ASSETS.amalfiVilla}
      alt="Ilustrasi tebing pesisir Mediterranean Amalfi"
      width={960}
      height={680}
      priority={priority}
      unoptimized
      className={`pointer-events-none select-none object-cover ${className}`}
    />
  );
}

export function RivieraMajolicaRibbon({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rv-majolica-strip ${className}`} />;
}

export function RivieraWaveRule({ className = "w-28 h-auto" }: { className?: string }) {
  return (
    <Image
      src={RIVIERA_ASSETS.waveCrestDivider}
      alt=""
      aria-hidden="true"
      width={760}
      height={402}
      unoptimized
      className={`pointer-events-none select-none object-contain rv-ink-blend ${className}`}
    />
  );
}

export function RivieraPostmarkStamp({
  label,
  subLabel,
  className = "",
}: {
  label?: string;
  subLabel?: string;
  className?: string;
}) {
  const caption = [label, subLabel].filter(Boolean).join(" · ");
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none inline-flex flex-col items-center justify-center ${className}`}
    >
      <Image
        src={RIVIERA_ASSETS.coastalShellStamp}
        alt=""
        width={478}
        height={480}
        unoptimized
        className="w-full h-full object-contain rv-ink-blend"
      />
      {caption && (
        <span className="sr-only">{caption}</span>
      )}
    </span>
  );
}
