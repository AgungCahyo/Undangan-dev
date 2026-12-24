"use client";

export function BurgundyRoyalCornerFrame() {
  return (
    <div className="pointer-events-none fixed sm:absolute inset-2.5 top-[calc(var(--kn-preview-header-h,0px)+0.625rem)] sm:inset-x-5 sm:bottom-5 sm:top-[calc(var(--kn-preview-header-h,0px)+1.25rem)] z-10 overflow-visible" aria-hidden="true">
      <div className="h-full w-full border border-[var(--accent)]/55 p-1 sm:p-1.5">
        <div className="h-full w-full border border-[var(--accent)]/35 relative">
          <span className="absolute -top-1.5 -left-1.5 h-3 w-3 border-t-2 border-l-2 border-[var(--accent)]" />
          <span className="absolute -top-1.5 -right-1.5 h-3 w-3 border-t-2 border-r-2 border-[var(--accent)]" />
          <span className="absolute -bottom-1.5 -left-1.5 h-3 w-3 border-b-2 border-l-2 border-[var(--accent)]" />
          <span className="absolute -bottom-1.5 -right-1.5 h-3 w-3 border-b-2 border-r-2 border-[var(--accent)]" />
        </div>
      </div>
    </div>
  );
}

export function BurgundyRoyalDivider({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 24"
      fill="none"
      className={`h-5 w-36 sm:w-44 max-w-full text-[var(--accent)] ${className}`}
      aria-hidden="true"
    >
      <path d="M4 10H78M122 10H196" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1" />
      <path d="M16 14H78M122 14H184" stroke="currentColor" strokeOpacity="0.35" strokeWidth="0.8" />
      <path
        d="M100 3L106 12L100 21L94 12L100 3Z"
        stroke="currentColor"
        strokeWidth="1.2"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <circle cx="86" cy="12" r="2" fill="currentColor" />
      <circle cx="114" cy="12" r="2" fill="currentColor" />
    </svg>
  );
}

export function BurgundySectionHeader({
  title,
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-12 md:mb-16 text-center space-y-3">
      <h2 className="eyebrow">{title}</h2>
      <div className="flex justify-center">
        <BurgundyRoyalDivider />
      </div>
      {subtitle && (
        <p className="font-body text-base sm:text-lg italic text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed break-words">
          {subtitle}
        </p>
      )}
    </header>
  );
}
