"use client";

export function CoastalGalaCornerBorder() {
  return (
    <div className="pointer-events-none absolute inset-2 top-[calc(var(--kn-preview-header-h,0px)+0.5rem)] sm:inset-x-5 sm:bottom-5 sm:top-[calc(var(--kn-preview-header-h,0px)+1.25rem)] z-10 overflow-hidden" aria-hidden="true">
      <div className="h-full w-full border border-[var(--text-primary)]/45 relative">
        <div className="h-[calc(100%-10px)] w-[calc(100%-10px)] m-[5px] border border-[var(--accent)]/40" />
      </div>
    </div>
  );
}

export function CoastalHorizonRule({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 18"
      fill="none"
      className={`h-4 w-40 text-[var(--accent)] ${className}`}
      aria-hidden="true"
    >
      <path d="M2 9H74M106 9H178" stroke="currentColor" strokeWidth="1.2" />
      <path d="M90 2L94 9L90 16L86 9L90 2Z" stroke="currentColor" strokeWidth="1.1" fill="currentColor" fillOpacity="0.22" />
      <circle cx="80" cy="9" r="1.5" fill="currentColor" />
      <circle cx="100" cy="9" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function CoastalSectionBanner({
  title,
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-12 md:mb-16 text-center space-y-3">
      <h2 className="eyebrow text-[var(--accent)]">{title}</h2>
      <div className="flex justify-center">
        <CoastalHorizonRule />
      </div>
      {subtitle && (
        <p className="font-body text-sm sm:text-[0.95rem] text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed break-words">
          {subtitle}
        </p>
      )}
    </header>
  );
}
