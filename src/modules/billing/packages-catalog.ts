import { z } from "zod";

export const entitlementsSchema = z.object({
  maxInvitations: z.number().int().min(0).max(500).default(1),
  maxGuests: z.number().int().min(0).max(100000).default(25),
  maxStorageMb: z.number().int().min(0).max(100000).default(25),
  canPublish: z.boolean().default(false),
  photoBooth: z.boolean().default(false),
  photoWall: z.boolean().default(false),
  whatsappBlast: z.boolean().default(false),
  removeBranding: z.boolean().default(false),
  premiumTemplates: z.boolean().default(false),
  customDomain: z.boolean().default(false),
  backgroundMusic: z.boolean().default(true),
  syncedLyrics: z.boolean().default(false),
  miniGame: z.boolean().default(false),
});

export type EntitlementsMap = z.infer<typeof entitlementsSchema>;

export const partialEntitlementsSchema = entitlementsSchema.partial();
export type PartialEntitlementsMap = z.infer<typeof partialEntitlementsSchema>;

export type PackageKind = "plan" | "addon";
export type BillingCycle = "one_time" | "annual";
export type OrderStatus = "pending" | "paid" | "expired" | "failed" | "refunded";
export type PaymentProvider = "manual" | "midtrans" | "xendit" | "webhook";

export interface PackageCatalogItem {
  id: string;
  code: string;
  name: string;
  tagline: string;
  kind: PackageKind;
  priceIdr: number;
  billingCycle: BillingCycle;
  entitlements: PartialEntitlementsMap;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
}

export const FREE_DRAFT_ENTITLEMENTS: EntitlementsMap = {
  maxInvitations: 1,
  maxGuests: 25,
  maxStorageMb: 25,
  canPublish: false,
  photoBooth: false,
  photoWall: false,
  whatsappBlast: false,
  removeBranding: false,
  premiumTemplates: false,
  customDomain: false,
  backgroundMusic: true,
  syncedLyrics: false,
  miniGame: false,
};

export const FULL_LEGACY_ENTITLEMENTS: EntitlementsMap = {
  maxInvitations: 20,
  maxGuests: 5000,
  maxStorageMb: 2000,
  canPublish: true,
  photoBooth: true,
  photoWall: true,
  whatsappBlast: true,
  removeBranding: true,
  premiumTemplates: true,
  customDomain: true,
  backgroundMusic: true,
  syncedLyrics: true,
  miniGame: true,
};

export const DEFAULT_PACKAGES: readonly PackageCatalogItem[] = [
  {
    id: "seed-free-draft",
    code: "free-draft",
    name: "Draft Gratis",
    tagline: "Untuk mencoba editor & menyusun konsep undangan.",
    kind: "plan",
    priceIdr: 0,
    billingCycle: "one_time",
    entitlements: { ...FREE_DRAFT_ENTITLEMENTS },
    isActive: true,
    isFeatured: false,
    sortOrder: 10,
  },
  {
    id: "seed-standard",
    code: "standard",
    name: "Standard",
    tagline: "Untuk pasangan yang ingin segera menerbitkan undangan elegan.",
    kind: "plan",
    priceIdr: 149000,
    billingCycle: "one_time",
    entitlements: {
      maxInvitations: 1,
      maxGuests: 300,
      maxStorageMb: 200,
      canPublish: true,
      photoBooth: true,
      photoWall: false,
      whatsappBlast: false,
      removeBranding: false,
      premiumTemplates: false,
      customDomain: false,
      backgroundMusic: true,
      syncedLyrics: false,
      miniGame: false,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 20,
  },
  {
    id: "seed-premium",
    code: "premium",
    name: "Premium",
    tagline: "Untuk perayaan lengkap dengan Lirik Tersinkron, Mini Game, PhotoWall, dan WA Blast.",
    kind: "plan",
    priceIdr: 299000,
    billingCycle: "one_time",
    entitlements: {
      maxInvitations: 3,
      maxGuests: 1500,
      maxStorageMb: 1000,
      canPublish: true,
      photoBooth: true,
      photoWall: true,
      whatsappBlast: true,
      removeBranding: true,
      premiumTemplates: true,
      customDomain: true,
      backgroundMusic: true,
      syncedLyrics: true,
      miniGame: true,
    },
    isActive: true,
    isFeatured: true,
    sortOrder: 30,
  },
  {
    id: "seed-addon-photobooth-wall",
    code: "addon-photobooth-wall",
    name: "Add-on PhotoBooth & Wall",
    tagline: "Aktifkan PhotoBooth dan layar PhotoWall realtime di venue.",
    kind: "addon",
    priceIdr: 99000,
    billingCycle: "one_time",
    entitlements: {
      photoBooth: true,
      photoWall: true,
      maxStorageMb: 500,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 40,
  },
  {
    id: "seed-addon-custom-domain",
    code: "addon-custom-domain",
    name: "Add-on Custom Domain",
    tagline: "Gunakan domain pribadi (mis. nama-pasangan.id) untuk undangan.",
    kind: "addon",
    priceIdr: 129000,
    billingCycle: "annual",
    entitlements: {
      customDomain: true,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 50,
  },
];

export function formatIdr(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getBillingCycleLabel(cycle: BillingCycle): string {
  return cycle === "annual" ? "per tahun" : "sekali bayar";
}
