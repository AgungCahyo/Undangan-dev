import type { TemplateId } from "../types";

export interface TemplateDefaultCopyConfig {
  /** Whether the template cover genuinely renders an interactive wax-seal trigger. */
  hasSealInteraction: boolean;
  /** Default opening hint / button fallback copy when `document.cover.openHint` is blank or absent. */
  openHint: string;
}

/**
 * Single source of truth for template-aware opening copy defaults.
 * Non-seal templates never inherit seal-specific language ("Ketuk segel...").
 */
export const TEMPLATE_DEFAULT_COPY: Record<TemplateId, TemplateDefaultCopyConfig> = {
  "botanical-sage": {
    hasSealInteraction: false,
    openHint: "Ketuk untuk membuka undangan",
  },
  "editorial-gold": {
    hasSealInteraction: true,
    openHint: "Ketuk segel untuk membuka",
  },
  "minimal-ivory": {
    hasSealInteraction: false,
    openHint: "Ketuk untuk membuka",
  },
  "rose-terracotta": {
    hasSealInteraction: false,
    openHint: "Buka Undangan",
  },
  "coastal-navy": {
    hasSealInteraction: false,
    openHint: "Buka Undangan",
  },
  "classic-burgundy": {
    hasSealInteraction: false,
    openHint: "Buka Undangan",
  },
  "classic-signature": {
    hasSealInteraction: true,
    openHint: "Ketuk segel untuk membuka",
  },
  "the-heritage": {
    hasSealInteraction: false,
    openHint: "Ketuk tombol di atas untuk membuka surat undangan",
  },
  "the-magazine": {
    hasSealInteraction: false,
    openHint: "Buka untuk membaca edisi lengkap",
  },
  "the-garden": {
    hasSealInteraction: false,
    openHint: "Ketuk untuk membuka lembaran undangan",
  },
  "the-riviera": {
    hasSealInteraction: false,
    openHint: "Ketuk untuk membuka kartu perjalanan kami",
  },
  "the-letter": {
    hasSealInteraction: true,
    openHint: "Ketuk segel lilin untuk membuka amplop",
  },
  "the-atelier": {
    hasSealInteraction: false,
    openHint: "Masuk untuk melihat katalog acara & cerita kami",
  },
  "the-noir": {
    hasSealInteraction: false,
    openHint: "Ketuk untuk memulai pemutaran",
  },
  "the-celebration": {
    hasSealInteraction: false,
    openHint: "Sobek tiket untuk masuk",
  },
};

export const NEUTRAL_OPEN_HINT_FALLBACK = "Buka Undangan";

export function templateHasSealInteraction(templateId?: string | null): boolean {
  if (!templateId) return false;
  const key = templateId.trim().toLowerCase() as TemplateId;
  return Boolean(TEMPLATE_DEFAULT_COPY[key]?.hasSealInteraction);
}

export function getTemplateDefaultOpenHint(templateId?: string | null): string {
  if (!templateId) return NEUTRAL_OPEN_HINT_FALLBACK;
  const key = templateId.trim().toLowerCase() as TemplateId;
  return TEMPLATE_DEFAULT_COPY[key]?.openHint ?? NEUTRAL_OPEN_HINT_FALLBACK;
}

/**
 * Preserves any explicit user-customized `openHint` verbatim.
 * Only falls back to the template's own default copy when `openHint` is missing or blank.
 */
export function resolveTemplateOpenHint(
  templateId: string | undefined | null,
  explicitOpenHint: string | undefined | null
): string {
  const trimmed = explicitOpenHint?.trim();
  if (trimmed) return trimmed;
  return getTemplateDefaultOpenHint(templateId);
}
