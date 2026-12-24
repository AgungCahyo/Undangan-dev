"use client";

export function NoirLightLeak({
  className = "",
  opacity = 0.34,
  drift = false,
}: {
  className?: string;
  opacity?: number;
  drift?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/templates/noir-light-leak.webp"
      alt=""
      aria-hidden="true"
      loading="eager"
      decoding="async"
      style={{ opacity }}
      className={`nr-light-leak ${drift ? "nr-leak-drift" : ""} ${className}`}
    />
  );
}

export function NoirCinemaStill({
  alt = "",
  className = "h-full w-full object-cover",
}: {
  alt?: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/templates/noir-cinema-still.webp"
      alt={alt}
      aria-hidden={!alt}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

export function NoirSilkShadow({
  alt = "",
  className = "h-full w-full object-cover",
}: {
  alt?: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/templates/noir-silk-shadow.webp"
      alt={alt}
      aria-hidden={!alt}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

export function NoirFilmRule({
  align = "center",
  className = "",
}: {
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`${align === "left" ? "nr-film-rule-left" : "nr-film-rule"} ${className}`}
    />
  );
}

export function NoirTimecodeBadge({
  reel,
  label,
  className = "",
}: {
  reel: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex items-center gap-3 text-[11px] nr-mono text-[var(--nr-accent-text)] ${className}`}
    >
      <span className="inline-block h-[5px] w-[5px] bg-[var(--nr-accent-line)] shrink-0" aria-hidden="true" />
      <span className="nr-num text-[var(--nr-ivory)]">{reel}</span>
      <span className="text-[var(--nr-muted)]" aria-hidden="true">/</span>
      <span className="text-[var(--nr-silver)]">{label}</span>
    </div>
  );
}
