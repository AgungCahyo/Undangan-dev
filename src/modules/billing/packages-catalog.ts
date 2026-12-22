import { z } from "zod";

export const entitlementsSchema = z.object({
  maxInvitations: z.number().int().min(0).max(500).default(1),
  maxGuests: z.number().int().min(0).max(100000).nullable().default(null),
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
  priceVersion?: number;
}

export const FREE_DRAFT_ENTITLEMENTS: EntitlementsMap = {
  maxInvitations: 1,
  maxGuests: null,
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
  maxGuests: null,
  maxStorageMb: 2000,
  canPublish: true,
  photoBooth: true,
  photoWall: true,
  whatsappBlast: false,
  removeBranding: false,
  premiumTemplates: true,
  customDomain: true,
  backgroundMusic: true,
  syncedLyrics: true,
  miniGame: true,
};

export const HIDDEN_CUSTOMER_PACKAGE_CODES: ReadonlySet<string> = new Set([
  "standard",
  "addon-photobooth-wall",
]);

export function isCustomerVisiblePackage(
  pkg: Pick<PackageCatalogItem, "code" | "isActive">
): boolean {
  return pkg.isActive && !HIDDEN_CUSTOMER_PACKAGE_CODES.has(pkg.code);
}

export const DEFAULT_PACKAGES: readonly PackageCatalogItem[] = [
  {
    id: "seed-free-draft",
    code: "free-draft",
    name: "Draft Gratis",
    tagline: "Buat dan ubah konsep undangan gratis tanpa batas waktu sebelum diterbitkan.",
    kind: "plan",
    priceIdr: 0,
    billingCycle: "one_time",
    entitlements: { ...FREE_DRAFT_ENTITLEMENTS },
    isActive: true,
    isFeatured: false,
    sortOrder: 10,
    priceVersion: 1,
  },
  {
    id: "seed-standard",
    code: "standard",
    name: "Standard (Legacy)",
    tagline: "Paket lama yang diarsipkan untuk menjaga histori pesanan sebelumnya.",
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
    isActive: false,
    isFeatured: false,
    sortOrder: 15,
    priceVersion: 1,
  },
  {
    id: "seed-basic",
    code: "basic",
    name: "Basic",
    tagline:
      "Terbitkan undangan 12 bulan dengan tamu tak terbatas, musik latar, galeri, RSVP, PhotoBooth, dan bebas edit.",
    kind: "plan",
    priceIdr: 49000,
    billingCycle: "annual",
    entitlements: {
      maxInvitations: 1,
      maxGuests: null,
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
    priceVersion: 3,
  },
  {
    id: "seed-premium",
    code: "premium",
    name: "Premium",
    tagline:
      "Semua fitur Basic plus template premium, lirik tersinkron, Mini Game, PhotoWall venue, tanpa label KalaNikah, dan ruang media 1.000 MB.",
    kind: "plan",
    priceIdr: 89000,
    billingCycle: "annual",
    entitlements: {
      maxInvitations: 1,
      maxGuests: null,
      maxStorageMb: 1000,
      canPublish: true,
      photoBooth: true,
      photoWall: true,
      whatsappBlast: false,
      removeBranding: true,
      premiumTemplates: true,
      customDomain: false,
      backgroundMusic: true,
      syncedLyrics: true,
      miniGame: true,
    },
    isActive: true,
    isFeatured: true,
    sortOrder: 30,
    priceVersion: 3,
  },
  {
    id: "seed-addon-photobooth-wall",
    code: "addon-photobooth-wall",
    name: "Add-on PhotoBooth & Wall",
    tagline: "Paket lama yang disatukan ke Basic (PhotoBooth) dan Premium (PhotoWall).",
    kind: "addon",
    priceIdr: 99000,
    billingCycle: "one_time",
    entitlements: {
      photoBooth: true,
      photoWall: true,
      maxStorageMb: 500,
    },
    isActive: false,
    isFeatured: false,
    sortOrder: 40,
    priceVersion: 1,
  },
  {
    id: "seed-addon-custom-domain",
    code: "addon-custom-domain",
    name: "Add-on Custom Domain",
    tagline:
      "Opsional — pakai domain pribadi sendiri (tidak menggantikan paket publikasi, aktif 1 tahun terpisah).",
    kind: "addon",
    priceIdr: 129000,
    billingCycle: "annual",
    entitlements: {
      customDomain: true,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 50,
    priceVersion: 1,
  },
  {
    id: "seed-renewal-12m",
    code: "renewal-12m",
    name: "Perpanjangan 12 Bulan",
    tagline: "Perpanjang masa aktif publikasi undangan selama 12 bulan tambahan.",
    kind: "addon",
    priceIdr: 29000,
    billingCycle: "annual",
    entitlements: {
      canPublish: true,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 60,
    priceVersion: 2,
  },
];

export const PUBLICATION_DURATION_MONTHS = 12;
export const PUBLICATION_GRACE_DAYS = 30;
export const RENEWAL_PRICE_IDR = 29000;

export const RESELLER_CREDIT_PRICING = {
  basic: {
    platformCostIdr: 25000,
    recommendedSellPriceIdr: 49000,
  },
  premium: {
    platformCostIdr: 45000,
    recommendedSellPriceIdr: 89000,
  },
} as const;

export function formatIdr(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getBillingCycleLabel(cycle: BillingCycle, kind?: PackageKind): string {
  if (kind === "plan" && cycle === "annual") {
    return "aktif 12 bulan sejak terbit";
  }
  return cycle === "annual" ? "per tahun" : "sekali bayar";
}
