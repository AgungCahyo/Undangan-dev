"use client";

export function BalaiGununganCrest({
  className = "",
  tone = "gold",
}: {
  className?: string;
  tone?: "gold" | "ink";
}) {
  const stroke = tone === "gold" ? "#c8a25a" : "#7d5c24";
  return (
    <svg
      viewBox="0 0 64 56"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M32 3C26 14 14 21 10 34C7 43 16 50 32 50C48 50 57 43 54 34C50 21 38 14 32 3Z"
        stroke={stroke}
        strokeWidth="1.2"
      />
      <path
        d="M32 10C28 19 20 24 17 34C15 41 21 45 32 45C43 45 49 41 47 34C44 24 36 19 32 10Z"
        stroke={stroke}
        strokeWidth="0.75"
        opacity="0.7"
      />
      <path d="M32 15V45" stroke={stroke} strokeWidth="0.8" opacity="0.65" />
      <path
        d="M25 32C27.5 30 30 28 32 24C34 28 36.5 30 39 32"
        stroke={stroke}
        strokeWidth="0.85"
        opacity="0.8"
      />
      <circle cx="32" cy="34" r="2.2" fill={stroke} />
    </svg>
  );
}

export function BalaiKawungRule({
  className = "",
  tone = "ink",
}: {
  className?: string;
  tone?: "gold" | "ink";
}) {
  const stroke = tone === "gold" ? "#c8a25a" : "#7d5c24";
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 ${className}`}
    >
      <span
        className="h-px flex-1 max-w-[84px]"
        style={{
          background:
            tone === "gold"
              ? "linear-gradient(to left, rgba(200,162,90,0.6), transparent)"
              : "linear-gradient(to left, rgba(125,92,36,0.45), transparent)",
        }}
      />
      <svg viewBox="0 0 28 28" className="w-5 h-5 shrink-0" fill="none">
        <ellipse
          cx="14"
          cy="8"
          rx="3.2"
          ry="5.2"
          stroke={stroke}
          strokeWidth="0.95"
        />
        <ellipse
          cx="14"
          cy="20"
          rx="3.2"
          ry="5.2"
          stroke={stroke}
          strokeWidth="0.95"
        />
        <ellipse
          cx="8"
          cy="14"
          rx="5.2"
          ry="3.2"
          stroke={stroke}
          strokeWidth="0.95"
        />
        <ellipse
          cx="20"
          cy="14"
          rx="5.2"
          ry="3.2"
          stroke={stroke}
          strokeWidth="0.95"
        />
        <circle cx="14" cy="14" r="1.4" fill={stroke} />
      </svg>
      <span
        className="h-px flex-1 max-w-[84px]"
        style={{
          background:
            tone === "gold"
              ? "linear-gradient(to right, rgba(200,162,90,0.6), transparent)"
              : "linear-gradient(to right, rgba(125,92,36,0.45), transparent)",
        }}
      />
    </div>
  );
}

export function BalaiCornerLattice({
  tone = "gold",
}: {
  tone?: "gold" | "ink";
}) {
  const borderColor =
    tone === "gold" ? "rgba(200, 162, 90, 0.42)" : "rgba(125, 92, 36, 0.34)";
  const corners = [
    "top-4 left-4 border-t border-l",
    "top-4 right-4 border-t border-r",
    "bottom-4 left-4 border-b border-l",
    "bottom-4 right-4 border-b border-r",
  ];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {corners.map((pos) => (
        <span
          key={pos}
          className={`absolute w-8 h-8 ${pos}`}
          style={{ borderColor }}
        >
          <span
            className="absolute w-1.5 h-1.5 rotate-45"
            style={{
              backgroundColor: borderColor,
              top: pos.includes("top") ? "6px" : undefined,
              bottom: pos.includes("bottom") ? "6px" : undefined,
              left: pos.includes("left") ? "6px" : undefined,
              right: pos.includes("right") ? "6px" : undefined,
            }}
          />
        </span>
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
      <BalaiKawungRule
        tone={isSilk ? "gold" : "ink"}
        className="pt-1"
      />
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
