"use client";

import Image from "next/image";

/**
 * Alpha-transparent charcoal dry-brush & International Klein ultramarine arc.
 */
export function AtelierInkBrush({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/images/templates/atelier-ink-brush.webp"
      alt=""
      width={717}
      height={725}
      priority={priority}
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}

/**
 * Brutalist raw plaster arch & curved monolith gallery plate photograph.
 */
export function AtelierSculpturePlate({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/images/templates/atelier-sculpture-form.webp"
      alt=""
      width={896}
      height={984}
      priority={priority}
      aria-hidden="true"
      className={`select-none object-cover ${className}`}
    />
  );
}

/**
 * Museum installation artwork (Klein ultramarine plinth, plaster sphere, black steel arc).
 */
export function AtelierExhibitionArtwork({
  className = "",
  priority = false,
  alt = "Instalasi seni kontemporer berbentuk lengkungan baja dan plint biru ultramarine",
}: {
  className?: string;
  priority?: boolean;
  alt?: string;
}) {
  return (
    <Image
      src="/images/templates/atelier-exhibition-poster.webp"
      alt={alt}
      width={1376}
      height={768}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}

/**
 * Geometric gallery registration mark & crisp exhibition divider rule.
 */
export function AtelierGridRule({
  label,
  code,
  dark = false,
}: {
  label?: string;
  code?: string;
  dark?: boolean;
}) {
  const lineClass = dark ? "bg-[var(--at-on-dark)]/25" : "bg-[var(--at-rule-strong)]";
  const textClass = dark ? "text-[var(--at-on-dark-muted)]" : "text-[var(--at-muted)]";
  const dotClass = dark ? "bg-[var(--at-on-dark)]" : "bg-[var(--at-vermilion)]";

  return (
    <div className="flex items-center gap-3 w-full" aria-hidden="true">
      <span className={`h-1.5 w-1.5 shrink-0 ${dotClass}`} />
      {label && <span className={`at-mono text-[9.5px] shrink-0 ${textClass}`}>{label}</span>}
      <span className={`h-px flex-1 ${lineClass}`} />
      {code && <span className={`at-mono text-[9.5px] at-num shrink-0 ${textClass}`}>{code}</span>}
    </div>
  );
}

/**
 * Architectural square exhibition catalogue stamp badge (zero pill).
 */
export function AtelierCatalogStamp({
  monogram = "A·T",
  index = "EX. 01",
  className = "",
}: {
  monogram?: string;
  index?: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex flex-col items-center justify-center border border-[var(--at-rule-strong)] bg-[var(--at-paper)] px-3 py-2 text-center select-none ${className}`}
      aria-hidden="true"
    >
      <span className="at-condensed text-base leading-none font-bold tracking-wider text-[var(--at-ink)]">
        {monogram}
      </span>
      <span className="w-full h-px bg-[var(--at-cobalt)] my-1" />
      <span className="at-mono text-[8px] leading-none text-[var(--at-vermilion)] at-num">
        {index}
      </span>
    </div>
  );
}
