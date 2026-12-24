"use client";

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

export function BotanicalV2Crest({
  tone = "sage",
  className = "w-10 h-8",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  const stroke = tone === "brass" ? "#e2d2ae" : "#486853";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 44"
      fill="none"
      className={className}
    >
      <path
        d="M8 38V18L32 4L56 18V38"
        stroke={stroke}
        strokeWidth="1.25"
        strokeOpacity="0.8"
      />
      <path
        d="M22 38C22 28 27 22 32 14C37 22 42 28 42 38"
        stroke={stroke}
        strokeWidth="1.15"
        strokeOpacity="0.7"
      />
      <circle cx="32" cy="14" r="2" fill={stroke} fillOpacity="0.85" />
    </svg>
  );
}

export function BotanicalV2Rule({
  tone = "sage",
  className = "",
}: {
  tone?: "sage" | "brass";
  className?: string;
}) {
  const color =
    tone === "brass" ? "rgba(226, 210, 174, 0.48)" : "rgba(72, 104, 83, 0.32)";
  const accent = tone === "brass" ? "#e2d2ae" : "#486853";
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 ${className}`}
    >
      <span className="h-px flex-1 max-w-[96px]" style={{ backgroundColor: color }} />
      <span
        className="h-2 w-2 rotate-45 border"
        style={{ borderColor: accent }}
      />
      <span className="h-px flex-1 max-w-[96px]" style={{ backgroundColor: color }} />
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
