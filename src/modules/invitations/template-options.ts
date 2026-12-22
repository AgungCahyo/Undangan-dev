export type StarterTemplateKey =
  | "botanical-sage"
  | "editorial-gold"
  | "minimal-ivory"
  | "rose-terracotta"
  | "coastal-navy"
  | "classic-burgundy"
  | "classic-signature";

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
  { key: "botanical-sage", label: "Botanical Sage", previewImage: "/images/gallery-0.jpg", tier: "free", categoryLabel: "Botanical" },
  { key: "editorial-gold", label: "Editorial Gold", previewImage: "/images/gallery-1.jpg", tier: "premium", categoryLabel: "Editorial" },
  { key: "minimal-ivory", label: "Minimal Ivory", previewImage: "/images/gallery-2.jpg", tier: "free", categoryLabel: "Minimalis" },
  { key: "rose-terracotta", label: "Rose Gold", previewImage: "/images/gallery-3.jpg", tier: "free", categoryLabel: "Editorial" },
  { key: "coastal-navy", label: "Coastal Navy", previewImage: "/images/gallery-4.jpg", tier: "premium", categoryLabel: "Minimalis" },
  { key: "classic-burgundy", label: "Classic Burgundy", previewImage: "/images/gallery-5.jpg", tier: "premium", categoryLabel: "Klasik" },
  { key: "classic-signature", label: "Classic Signature", previewImage: "/images/gallery-6.jpg", tier: "free", categoryLabel: "Klasik" },
] as const;
