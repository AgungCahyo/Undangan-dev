"use client";

export function BotanicalSprig({ className = "w-8 h-8 text-[var(--accent)]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4 26C16 20 26 15 32 6C38 15 48 20 60 26"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M32 6C28 11 21 12 16 10C18 16 24 19 32 18"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M32 6C36 11 43 12 48 10C46 16 40 19 32 18"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="4" r="1.8" fill="currentColor" />
    </svg>
  );
}

export function BotanicalCornerStem({
  className = "w-14 h-14 text-[var(--accent)]/45",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" fill="none" aria-hidden="true" className={className}>
      <path
        d="M8 64C8 34 30 10 64 8"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M14 42C24 40 31 32 32 24C22 25 16 32 14 42Z"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M28 24C37 22 44 16 47 10C38 9 30 15 28 24Z"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}

export function BotanicalSectionDivider() {
  return (
    <div className="flex items-center justify-center gap-4 my-4" aria-hidden="true">
      <span className="h-px flex-1 max-w-[96px] bg-[var(--accent)]/30" />
      <BotanicalSprig className="w-10 h-5 text-[var(--accent)]" />
      <span className="h-px flex-1 max-w-[96px] bg-[var(--accent)]/30" />
    </div>
  );
}
