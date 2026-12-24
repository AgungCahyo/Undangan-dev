export type StarterTemplateKey =
  | "botanical-sage"
  | "editorial-gold"
  | "minimal-ivory"
  | "rose-terracotta"
  | "coastal-navy"
  | "classic-burgundy"
  | "classic-signature"
  | "the-heritage"
  | "the-magazine"
  | "the-garden"
  | "the-riviera"
  | "the-letter"
  | "the-atelier"
  | "the-noir"
  | "the-celebration";

export interface StarterTemplateOption {
  key: StarterTemplateKey;
  label: string;
  previewImage: string;
  tier: "free" | "premium";
  categoryLabel: string;
}

/**
 * Lightweight template option metadata without seed documents or Zod schemas,
 * keeping client dashboards and dropdowns out of the heavy template catalog bundle.
 */
export const STARTER_TEMPLATE_OPTIONS: readonly StarterTemplateOption[] = [
  { key: "botanical-sage", label: "Botanical Sage", previewImage: "/images/templates/botanical-sage-v2/conservatory-hero.jpg", tier: "free", categoryLabel: "Botanical" },
  { key: "editorial-gold", label: "Editorial Gold", previewImage: "/images/templates/thumb-editorial-gold.jpg", tier: "free", categoryLabel: "Editorial" },
  { key: "minimal-ivory", label: "Minimal Ivory", previewImage: "/images/templates/thumb-minimal-ivory.jpg", tier: "free", categoryLabel: "Minimalis" },
  { key: "rose-terracotta", label: "Rose Terracotta", previewImage: "/images/templates/rose-terracotta-v2/courtyard-arch.jpg", tier: "free", categoryLabel: "Editorial" },
  { key: "coastal-navy", label: "Coastal Navy", previewImage: "/images/templates/thumb-coastal-navy.jpg", tier: "free", categoryLabel: "Klasik" },
  { key: "classic-burgundy", label: "Balai Keraton", previewImage: "/images/templates/balai-keraton/pendopo-arch.jpg", tier: "free", categoryLabel: "Klasik" },
  { key: "classic-signature", label: "Classic Signature", previewImage: "/images/templates/classic-signature-v2/atelier-still.jpg", tier: "free", categoryLabel: "Klasik" },
  { key: "the-heritage", label: "The Heritage", previewImage: "/images/templates/thumb-the-heritage.jpg", tier: "free", categoryLabel: "Klasik" },
  { key: "the-magazine", label: "The Magazine", previewImage: "/images/templates/thumb-the-magazine.jpg", tier: "free", categoryLabel: "Editorial" },
  { key: "the-garden", label: "The Garden", previewImage: "/images/templates/thumb-the-garden.jpg", tier: "free", categoryLabel: "Botanical" },
  { key: "the-riviera", label: "The Riviera", previewImage: "/images/templates/thumb-the-riviera.jpg", tier: "free", categoryLabel: "Editorial" },
  { key: "the-letter", label: "The Letter", previewImage: "/images/templates/thumb-the-letter.jpg", tier: "free", categoryLabel: "Klasik" },
  { key: "the-atelier", label: "The Atelier", previewImage: "/images/templates/thumb-the-atelier.jpg", tier: "free", categoryLabel: "Editorial" },
  { key: "the-noir", label: "The Noir", previewImage: "/images/templates/thumb-the-noir.jpg", tier: "free", categoryLabel: "Editorial" },
  { key: "the-celebration", label: "The Celebration", previewImage: "/images/templates/thumb-the-celebration.jpg", tier: "free", categoryLabel: "Editorial" },
] as const;
