"use client";

export function EditorialMuseumCornerHairlines() {
  return (
    <div className="pointer-events-none absolute inset-2.5 top-[calc(var(--kn-preview-header-h,0px)+0.625rem)] sm:inset-x-7 sm:bottom-7 sm:top-[calc(var(--kn-preview-header-h,0px)+1.75rem)] z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute top-0 left-0 w-7 h-7 sm:w-10 sm:h-10 border-t border-l border-[var(--accent)]/60" />
      <div className="absolute top-0 right-0 w-7 h-7 sm:w-10 sm:h-10 border-t border-r border-[var(--accent)]/60" />
      <div className="absolute bottom-0 left-0 w-7 h-7 sm:w-10 sm:h-10 border-b border-l border-[var(--accent)]/60" />
      <div className="absolute bottom-0 right-0 w-7 h-7 sm:w-10 sm:h-10 border-b border-r border-[var(--accent)]/60" />
    </div>
  );
}

export function EditorialFolioHeader({
  folio,
  title,
  subtitle,
  align = "center",
}: {
  folio: string;
  title?: string;
  subtitle?: string;
  align?: "left" | "center";
}) {
  return (
    <header
      className={`mb-12 md:mb-16 ${
        align === "left" ? "text-left" : "text-center max-w-xl mx-auto"
      }`}
    >
      <div
        className={`inline-flex items-center gap-3 mb-4 ${
          align === "center" ? "justify-center" : ""
        }`}
      >
        <span className="font-mono text-[10px] tracking-[0.26em] text-[var(--accent)]">
          {folio}
        </span>
        <span className="w-8 h-px bg-[var(--border)]" aria-hidden="true" />
        <span className="eyebrow">{title}</span>
      </div>
      {subtitle && (
        <p className="font-body text-sm md:text-[0.95rem] leading-relaxed text-[var(--text-secondary)] break-words">
          {subtitle}
        </p>
      )}
    </header>
  );
}

export function EditorialWaxSealBadge({
  monogram,
  split,
}: {
  monogram: string;
  split?: boolean;
}) {
  return (
    <span
      className={`relative flex h-full w-full items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--bg-elevated)] shadow-sm transition-transform ${
        split ? "scale-95 opacity-80" : ""
      }`}
    >
      <span className="absolute inset-1.5 rounded-full border border-[var(--border)]" aria-hidden="true" />
      <span className="relative z-10 font-display text-lg sm:text-xl tracking-[0.14em] text-[var(--text-primary)]">
        {monogram}
      </span>
    </span>
  );
}
