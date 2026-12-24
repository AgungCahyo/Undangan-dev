"use client";

import Image from "next/image";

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
      src="/images/templates/riviera-lemon-branch.webp"
      alt=""
      aria-hidden="true"
      width={640}
      height={815}
      priority={priority}
      className={`pointer-events-none select-none object-contain ${
        sway ? "rv-tide-sway" : ""
      } ${className}`}
    />
  );
}

export function RivieraSunEmblem({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/images/templates/riviera-sun-emblem.webp"
      alt=""
      aria-hidden="true"
      width={560}
      height={460}
      priority={priority}
      className={`pointer-events-none select-none object-contain ${className}`}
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
      src="/images/templates/riviera-amalfi-villa.webp"
      alt="Ilustrasi tebing pesisir Mediterranean Amalfi"
      width={960}
      height={680}
      priority={priority}
      className={`pointer-events-none select-none object-cover ${className}`}
    />
  );
}

export function RivieraMajolicaRibbon({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rv-majolica-strip ${className}`} />;
}

export function RivieraWaveRule({ className = "w-28 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4 12 C20 5, 36 19, 52 12 C62 8, 66 12, 70 12 C74 12, 78 8, 88 12 C104 19, 120 5, 136 12"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M70 5.5 L75 12 L70 18.5 L65 12 Z"
        stroke="var(--rv-terra)"
        strokeWidth="1.15"
        fill="var(--rv-limestone)"
      />
    </svg>
  );
}

export function RivieraPostmarkStamp({
  label = "COSTIERA",
  subLabel = "AMALFI",
  className = "",
}: {
  label?: string;
  subLabel?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <circle
        cx="56"
        cy="56"
        r="49"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <circle cx="56" cy="56" r="39" stroke="currentColor" strokeWidth="1" />
      <path d="M12 48 H100 M12 64 H100" stroke="currentColor" strokeWidth="0.9" opacity="0.65" />
      <text
        x="56"
        y="34"
        textAnchor="middle"
        fill="currentColor"
        fontSize="8"
        letterSpacing="2.2"
        fontFamily="monospace"
      >
        {label.slice(0, 12)}
      </text>
      <text
        x="56"
        y="59"
        textAnchor="middle"
        fill="currentColor"
        fontSize="9.5"
        fontWeight="600"
        letterSpacing="2"
        fontFamily="monospace"
      >
        {subLabel.slice(0, 10)}
      </text>
      <text
        x="56"
        y="83"
        textAnchor="middle"
        fill="currentColor"
        fontSize="7"
        letterSpacing="2"
        fontFamily="monospace"
      >
        EDITIO · RIVIERA
      </text>
    </svg>
  );
}
