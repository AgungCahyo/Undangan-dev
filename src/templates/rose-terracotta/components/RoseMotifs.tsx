"use client";

export function RoseFiligreeFrame() {
  return (
    <div className="pointer-events-none absolute inset-2.5 top-[calc(var(--kn-preview-header-h,0px)+0.625rem)] sm:inset-x-6 sm:bottom-6 sm:top-[calc(var(--kn-preview-header-h,0px)+1.5rem)] z-10 overflow-visible" aria-hidden="true">
      <div className="h-full w-full rounded-xl border border-[var(--accent)]/35 relative">
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-[var(--bg-primary)] px-2 text-[var(--accent)] text-[10px] leading-none">
          ✦
        </span>
        <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[var(--bg-primary)] px-2 text-[var(--accent)] text-[10px] leading-none">
          ✦
        </span>
      </div>
    </div>
  );
}

export function RoseDiamondFlourish({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 20"
      fill="none"
      className={`h-4 w-32 text-[var(--accent)] ${className}`}
      aria-hidden="true"
    >
      <path d="M4 10H54M86 10H136" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
      <circle cx="62" cy="10" r="1.6" fill="currentColor" fillOpacity="0.65" />
      <path d="M70 4L75 10L70 16L65 10L70 4Z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1" />
      <circle cx="78" cy="10" r="1.6" fill="currentColor" fillOpacity="0.65" />
    </svg>
  );
}
