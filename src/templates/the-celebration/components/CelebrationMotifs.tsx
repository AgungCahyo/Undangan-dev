"use client";

export function CelebrationStarburst({
  color = "#ffc928",
  stroke = "#1c1815",
  className = "w-12 h-12",
  points = 12,
}: {
  color?: string;
  stroke?: string;
  className?: string;
  points?: number;
}) {
  const cx = 50;
  const cy = 50;
  const outerR = 45;
  const innerR = 27;
  const d = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ") + " Z";

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} fill={color} stroke={stroke} strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}

export function CelebrationSquiggle({
  color = "#e03e1a",
  className = "w-28 h-5",
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 140 24"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4 12 C16 2, 28 22, 40 12 C52 2, 64 22, 76 12 C88 2, 100 22, 112 12 C124 2, 130 16, 136 12"
        stroke={color}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CelebrationSparkle({
  color = "#b8296b",
  className = "w-6 h-6",
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M20 2 L24.5 15.5 L38 20 L24.5 24.5 L20 38 L15.5 24.5 L2 20 L15.5 15.5 Z"
        fill={color}
        stroke="#1c1815"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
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
        <CelebrationSparkle color="#ffc928" className="w-5 h-5 shrink-0" />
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
            <CelebrationSparkle color={idx % 2 === 0 ? "#e03e1a" : "#1b7a5c"} className="w-4 h-4 shrink-0" />
          </span>
        ))}
      </div>
    </div>
  );
}
