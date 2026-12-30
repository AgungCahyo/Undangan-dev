"use client";

import Image from "next/image";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";

export const ATELIER_ASSETS = {
  inkBrush: "/images/templates/atelier-ink-brush.webp",
  sculptureForm: "/images/templates/atelier-sculpture-form.webp",
  exhibitionPoster: "/images/templates/atelier-exhibition-poster.webp",
  cobaltBrushArc: "/images/templates/the-atelier/cobalt-brush-arc.webp",
  paperFoldTape: "/images/templates/the-atelier/paper-fold-tape.webp",
  exhibitionSeal: "/images/templates/the-atelier/exhibition-seal.webp",
  monolithSketch: "/images/templates/the-atelier/monolith-sketch.webp",
} as const;

function useAtelierFloatDisabled(): boolean {
  const { renderMode = "published" } = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  return renderMode === "editor" || Boolean(reduceMotion);
}

/**
 * Alpha-transparent charcoal dry-brush & International Klein ultramarine arc.
 */
export function AtelierInkBrush({
  className = "",
  priority = false,
  float = false,
}: {
  className?: string;
  priority?: boolean;
  float?: boolean;
}) {
  const disabled = useAtelierFloatDisabled();
  return (
    <Image
      src={ATELIER_ASSETS.inkBrush}
      alt=""
      width={717}
      height={725}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${
        float && !disabled ? "at-brush-float" : ""
      } ${className}`}
    />
  );
}

/**
 * Asymmetric curved charcoal & ultramarine sweeping brush gesture cutout.
 */
export function AtelierCobaltBrushArc({
  className = "",
  priority = false,
  float = false,
}: {
  className?: string;
  priority?: boolean;
  float?: boolean;
}) {
  const disabled = useAtelierFloatDisabled();
  return (
    <Image
      src={ATELIER_ASSETS.cobaltBrushArc}
      alt=""
      width={378}
      height={381}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${
        float && !disabled ? "at-brush-float" : ""
      } ${className}`}
    />
  );
}

/**
 * Deckled warm cotton archival paper scrap pinned with minimalist masking tape.
 */
export function AtelierPaperFoldTape({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={ATELIER_ASSETS.paperFoldTape}
      alt=""
      width={386}
      height={397}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}

/**
 * Geometric Bauhaus vermilion-red & cobalt-blue exhibition stamp block.
 */
export function AtelierExhibitionSeal({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={ATELIER_ASSETS.exhibitionSeal}
      alt=""
      width={378}
      height={339}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}

/**
 * Brutalist charcoal & cobalt abstract steel arch sculpture cutout.
 */
export function AtelierMonolithSketch({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={ATELIER_ASSETS.monolithSketch}
      alt=""
      width={378}
      height={340}
      priority={priority}
      unoptimized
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
      src={ATELIER_ASSETS.sculptureForm}
      alt=""
      width={896}
      height={984}
      priority={priority}
      unoptimized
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
      src={ATELIER_ASSETS.exhibitionPoster}
      alt={alt}
      width={1376}
      height={768}
      priority={priority}
      unoptimized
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
