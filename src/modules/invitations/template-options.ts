export type StarterTemplateKey =
  | "botanical-sage"
  | "editorial-gold"
  | "minimal-ivory"
  | "rose-terracotta"
  | "coastal-navy"
  | "classic-burgundy";

export interface StarterTemplateOption {
  key: StarterTemplateKey;
  label: string;
}

/**
 * Lightweight template key/label list without seed documents or Zod schemas,
 * keeping client dashboards and dropdowns out of the heavy template catalog bundle.
 */
export const STARTER_TEMPLATE_OPTIONS: readonly StarterTemplateOption[] = [
  { key: "botanical-sage", label: "Botanical Sage" },
  { key: "editorial-gold", label: "Editorial Gold" },
  { key: "minimal-ivory", label: "Minimal Ivory" },
  { key: "rose-terracotta", label: "Rose Gold" },
  { key: "coastal-navy", label: "Coastal Navy" },
  { key: "classic-burgundy", label: "Classic Burgundy" },
] as const;
