"use client";

import Image from "next/image";

export const CELEBRATION_ASSETS = {
  confettiCluster: "/images/templates/the-celebration/confetti-cluster.webp",
  champagneRibbon: "/images/templates/the-celebration/champagne-ribbon.webp",
  starburstBadge: "/images/templates/the-celebration/starburst-badge.webp",
  sparkleMark: "/images/templates/the-celebration/sparkle-mark.webp",
  partyToast: "/images/templates/celebration-party-toast.webp",
  bouquet: "/images/templates/celebration-bouquet.webp",
  cake: "/images/templates/celebration-cake.webp",
} as const;

export function CelebrationStarburst({
  className = "w-12 h-12",
}: {
  color?: string;
  stroke?: string;
  className?: string;
  points?: number;
}) {
  return (
    <Image
      src={CELEBRATION_ASSETS.starburstBadge}
      alt=""
      aria-hidden="true"
      width={420}
      height={419}
      unoptimized
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}

export function CelebrationSquiggle({
  color = "#e03e1a",
  className = "w-24 h-4",
}: {
  color?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center gap-1.5 pointer-events-none select-none ${className}`}
    >
      <span
        className="h-1 flex-1 rounded-full"
        style={{
          background: `repeating-linear-gradient(125deg, ${color} 0px, ${color} 6px, transparent 6px, transparent 10px)`,
        }}
      />
      <Image
        src={CELEBRATION_ASSETS.sparkleMark}
        alt=""
        width={318}
        height={320}
        unoptimized
        className="w-3.5 h-3.5 object-contain shrink-0"
      />
    </span>
  );
}

export function CelebrationSparkle({
  className = "w-6 h-6",
}: {
  color?: string;
  className?: string;
}) {
  return (
    <Image
      src={CELEBRATION_ASSETS.sparkleMark}
      alt=""
      aria-hidden="true"
      width={318}
      height={320}
      unoptimized
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}

export function CelebrationConfettiCluster({
  className = "",
  float = false,
}: {
  className?: string;
  float?: boolean;
}) {
  return (
    <Image
      src={CELEBRATION_ASSETS.confettiCluster}
      alt=""
      aria-hidden="true"
      width={740}
      height={539}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        float ? "cb-confetti-float" : ""
      } ${className}`}
    />
  );
}

export function CelebrationChampagneRibbon({
  className = "",
  sway = false,
}: {
  className?: string;
  sway?: boolean;
}) {
  return (
    <Image
      src={CELEBRATION_ASSETS.champagneRibbon}
      alt=""
      aria-hidden="true"
      width={468}
      height={680}
      unoptimized
      className={`pointer-events-none select-none object-contain ${
        sway ? "cb-bow-sway" : ""
      } ${className}`}
    />
  );
}

export function CelebrationSectionHeader({
  eyebrow,
  title,
  accentColor = "var(--cb-coral)",
  subtitle,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  accentColor?: string;
  subtitle?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={align === "center" ? "text-center max-w-2xl mx-auto mb-10 sm:mb-12" : "max-w-2xl mb-10 sm:mb-12"}>
      <div
        className={`inline-flex items-center gap-2.5 mb-3 ${align === "center" ? "justify-center" : ""}`}
      >
        <span
          aria-hidden="true"
          className="inline-block w-3 h-3 rounded-full border-2 border-[var(--cb-ink)]"
          style={{ backgroundColor: accentColor }}
        />
        <span className="cb-mono text-[0.72rem] font-bold text-[var(--cb-ink-soft)]">
          {eyebrow}
        </span>
      </div>
      <h2 className="cb-display cb-word-safe text-[clamp(2rem,4.8vw,3.35rem)] text-[var(--cb-ink)]">
        {title}
      </h2>
      {subtitle && (
        <p className="cb-body text-[0.98rem] sm:text-[1.04rem] text-[var(--cb-ink-soft)] mt-3.5">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function CelebrationPerforatedDivider({
  label,
  tone = "light",
}: {
  label?: string;
  tone?: "light" | "dark";
}) {
  const ruleClass =
    tone === "dark"
      ? "flex-1 border-t-2 border-dashed border-[#f2e8da]/35"
      : "flex-1 border-t-2 border-dashed border-[var(--cb-ink)]/40";
  const labelClass =
    tone === "dark"
      ? "cb-mono text-[0.68rem] font-bold text-[#e6dac9] shrink-0"
      : "cb-mono text-[0.68rem] font-bold text-[var(--cb-ink-soft)] shrink-0";

  return (
    <div
      className="flex items-center gap-4 my-8 sm:my-10"
      aria-hidden="true"
    >
      <span className={ruleClass} />
      {label ? (
        <span className={labelClass}>
          {label}
        </span>
      ) : (
        <CelebrationSparkle className="w-5 h-5 shrink-0" />
      )}
      <span className={ruleClass} />
    </div>
  );
}

export function CelebrationMarqueeRibbon({
  items,
}: {
  items: string[];
}) {
  const repeated = [...items, ...items, ...items, ...items];
  return (
    <div className="cb-ribbon-wrap" aria-hidden="true">
      <div className="cb-ribbon-track">
        {repeated.map((text, idx) => (
          <span
            key={`${text}-${idx}`}
            className="inline-flex items-center gap-4 cb-mono text-[0.75rem] font-bold tracking-[0.14em] whitespace-nowrap"
          >
            <span>{text}</span>
            <CelebrationSparkle className="w-4 h-4 shrink-0" />
          </span>
        ))}
      </div>
    </div>
  );
}
