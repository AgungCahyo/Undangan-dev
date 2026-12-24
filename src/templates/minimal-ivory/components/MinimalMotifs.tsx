"use client";

export function MinimalArchitecturalGridFrame() {
  return (
    <div
      className="pointer-events-none absolute inset-2.5 top-[calc(var(--kn-preview-header-h,0px)+0.625rem)] sm:inset-x-6 sm:bottom-6 sm:top-[calc(var(--kn-preview-header-h,0px)+1.5rem)] z-10 border border-[var(--border)]/70"
      aria-hidden="true"
    >
      <span className="absolute -top-px -left-px h-2.5 w-2.5 border-t-2 border-l-2 border-[var(--text-primary)]" />
      <span className="absolute -top-px -right-px h-2.5 w-2.5 border-t-2 border-r-2 border-[var(--text-primary)]" />
      <span className="absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2 border-[var(--text-primary)]" />
      <span className="absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2 border-[var(--text-primary)]" />
    </div>
  );
}

export function MinimalIndexHeading({
  index,
  title,
  subtitle,
}: {
  index: string;
  title?: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-10 md:mb-14 flex flex-col gap-3 border-b border-[var(--border)] pb-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="eyebrow text-[var(--text-primary)]">{title}</h2>
        <span className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-tertiary)] tabular-nums">
          [{index}]
        </span>
      </div>
      {subtitle && (
        <p className="font-body text-sm text-[var(--text-secondary)] max-w-xl leading-relaxed break-words">
          {subtitle}
        </p>
      )}
    </header>
  );
}
