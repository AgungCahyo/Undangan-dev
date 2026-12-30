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
  { key: "botanical-sage", label: "Botanical Sage", previewImage: "/images/templates/thumb-botanical-sage.jpg?v=20261230", tier: "free", categoryLabel: "Botanical" },
  { key: "editorial-gold", label: "Editorial Gold", previewImage: "/images/templates/thumb-editorial-gold.jpg?v=20261230", tier: "free", categoryLabel: "Editorial" },
  { key: "minimal-ivory", label: "Minimal Ivory", previewImage: "/images/templates/thumb-minimal-ivory.jpg?v=20261230", tier: "free", categoryLabel: "Minimalis" },
  { key: "rose-terracotta", label: "Rose Terracotta", previewImage: "/images/templates/thumb-rose-terracotta.jpg?v=20261230", tier: "free", categoryLabel: "Editorial" },
  { key: "coastal-navy", label: "Coastal Navy", previewImage: "/images/templates/thumb-coastal-navy.jpg?v=20261230", tier: "free", categoryLabel: "Klasik" },
  { key: "classic-burgundy", label: "Balai Keraton", previewImage: "/images/templates/thumb-classic-burgundy.jpg?v=20261230", tier: "free", categoryLabel: "Klasik" },
  { key: "classic-signature", label: "Classic Signature", previewImage: "/images/templates/thumb-classic-signature.jpg?v=20261230", tier: "free", categoryLabel: "Klasik" },
  { key: "the-heritage", label: "The Heritage", previewImage: "/images/templates/thumb-the-heritage.jpg?v=20261230", tier: "free", categoryLabel: "Klasik" },
  { key: "the-magazine", label: "The Magazine", previewImage: "/images/templates/thumb-the-magazine.jpg?v=20261230", tier: "free", categoryLabel: "Editorial" },
  { key: "the-garden", label: "The Garden", previewImage: "/images/templates/thumb-the-garden.jpg?v=20261230", tier: "free", categoryLabel: "Botanical" },
  { key: "the-riviera", label: "The Riviera", previewImage: "/images/templates/thumb-the-riviera.jpg?v=20261230", tier: "free", categoryLabel: "Editorial" },
  { key: "the-letter", label: "The Letter", previewImage: "/images/templates/thumb-the-letter.jpg?v=20261230", tier: "free", categoryLabel: "Klasik" },
  { key: "the-atelier", label: "The Atelier", previewImage: "/images/templates/thumb-the-atelier.jpg?v=20261230", tier: "free", categoryLabel: "Editorial" },
  { key: "the-noir", label: "The Noir", previewImage: "/images/templates/thumb-the-noir.jpg?v=20261230", tier: "free", categoryLabel: "Editorial" },
  { key: "the-celebration", label: "The Celebration", previewImage: "/images/templates/thumb-the-celebration.jpg?v=20261230", tier: "free", categoryLabel: "Editorial" },
] as const;
