"use client";

export function BotanicalSprig({ className = "w-8 h-8 text-[var(--accent)]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 34" fill="none" aria-hidden="true" className={className}>
      <path
        d="M5 27C18 21 28 15 36 6C44 15 54 21 67 27"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M36 7C31 12 24 13 17 10C19 17 26 20 35 19"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        d="M36 7C41 12 48 13 55 10C53 17 46 20 37 19"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        d="M25 18C21 21 16 21 12 19C14 23 18 25 23 24"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M47 18C51 21 56 21 60 19C58 23 54 25 49 24"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="4.5" r="1.8" fill="currentColor" />
    </svg>
  );
}

export function BotanicalCornerStem({
  className = "w-14 h-14 text-[var(--accent)]/45",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 84 84" fill="none" aria-hidden="true" className={className}>
      <path
        d="M8 76C10 40 34 12 76 8"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M15 50C27 47 35 38 37 28C26 30 18 39 15 50Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.06"
      />
      <path
        d="M31 30C42 27 50 20 53 12C43 11 34 19 31 30Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.06"
      />
      <path
        d="M11 63C19 61 24 55 25 48C17 50 12 56 11 63Z"
        stroke="currentColor"
        strokeWidth="0.95"
      />
      <path
        d="M52 17C59 15 65 11 68 6C61 6 55 10 52 17Z"
        stroke="currentColor"
        strokeWidth="0.95"
      />
      <circle cx="44" cy="21" r="1.4" fill="currentColor" fillOpacity="0.55" />
    </svg>
  );
}

export function BotanicalSectionDivider() {
  return (
    <div className="flex items-center justify-center gap-4 my-4" aria-hidden="true">
      <span className="h-px flex-1 max-w-[96px] bg-[var(--accent)]/30" />
      <BotanicalSprig className="w-12 h-6 text-[var(--accent)]" />
      <span className="h-px flex-1 max-w-[96px] bg-[var(--accent)]/30" />
    </div>
  );
}
