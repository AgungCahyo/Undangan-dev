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
  maxPhotoBoothPhotos: z.number().int().min(0).max(50000).optional(),
  maxPhotoBoothMb: z.number().int().min(0).max(100000).optional(),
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
  compareAtPriceIdr?: number | null;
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
  premiumTemplates: true,
  customDomain: false,
  backgroundMusic: true,
  syncedLyrics: true,
  miniGame: true,
  maxPhotoBoothPhotos: 0,
  maxPhotoBoothMb: 0,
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
  maxPhotoBoothPhotos: 1000,
  maxPhotoBoothMb: 2000,
};

export const HIDDEN_CUSTOMER_PACKAGE_CODES: ReadonlySet<string> = new Set([
  "standard",
  "premium",
  "addon-photobooth-wall",
  "addon-custom-domain",
]);

export const PERSONAL_PHOTO_ADDON_CODES = [
  "addon-photobooth",
  "addon-photowall",
  "addon-photobooth-bundle",
] as const;

export type PersonalPhotoAddonCode = (typeof PERSONAL_PHOTO_ADDON_CODES)[number];

export function isPersonalPhotoAddonCode(code: string): code is PersonalPhotoAddonCode {
  return (PERSONAL_PHOTO_ADDON_CODES as readonly string[]).includes(code);
}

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
    name: "Paket Personal",
    tagline:
      "Semua template standar, musik latar, lirik tersinkron, Mini Game, tamu & edit tak terbatas, ruang media 200 MB, serta label halus KalaNikah. Aktif 12 bulan sejak terbit. PhotoBooth & PhotoWall tersedia sebagai add-on.",
    kind: "plan",
    priceIdr: 79000,
    compareAtPriceIdr: 129000,
    billingCycle: "annual",
    entitlements: {
      maxInvitations: 1,
      maxGuests: null,
      maxStorageMb: 200,
      canPublish: true,
      photoBooth: false,
      photoWall: false,
      whatsappBlast: false,
      removeBranding: false,
      premiumTemplates: true,
      customDomain: false,
      backgroundMusic: true,
      syncedLyrics: true,
      miniGame: true,
    },
    isActive: true,
    isFeatured: true,
    sortOrder: 20,
    priceVersion: 6,
  },
  {
    id: "seed-premium",
    code: "premium",
    name: "Premium",
    tagline:
      "Paket lama yang diarsipkan untuk menjaga histori pesanan dan hak akses pelanggan sebelumnya.",
    kind: "plan",
    priceIdr: 89000,
    billingCycle: "annual",
    entitlements: {
      maxInvitations: 1,
      maxGuests: null,
      maxStorageMb: 1000,
      canPublish: true,
      photoBooth: false,
      photoWall: false,
      whatsappBlast: false,
      removeBranding: true,
      premiumTemplates: true,
      customDomain: false,
      backgroundMusic: true,
      syncedLyrics: true,
      miniGame: true,
    },
    isActive: false,
    isFeatured: false,
    sortOrder: 30,
    priceVersion: 4,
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
    id: "seed-addon-photobooth",
    code: "addon-photobooth",
    name: "Add-on PhotoBooth",
    tagline:
      "Aktifkan kamera PhotoBooth tamu untuk undangan ini (kuota terpisah maks. 300 foto atau 250 MB · maks. 2 MB/foto). Mengikuti masa aktif publikasi undangan.",
    kind: "addon",
    priceIdr: 49000,
    compareAtPriceIdr: 69000,
    billingCycle: "one_time",
    entitlements: {
      photoBooth: true,
      maxPhotoBoothPhotos: 300,
      maxPhotoBoothMb: 250,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 42,
    priceVersion: 3,
  },
  {
    id: "seed-addon-photowall",
    code: "addon-photowall",
    name: "Add-on PhotoWall",
    tagline:
      "Aktifkan layar Live PhotoWall untuk venue acara menggunakan foto PhotoBooth yang sama (tanpa kuota penyimpanan tambahan). Mengikuti masa aktif publikasi undangan.",
    kind: "addon",
    priceIdr: 39000,
    compareAtPriceIdr: 59000,
    billingCycle: "one_time",
    entitlements: {
      photoWall: true,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 44,
    priceVersion: 3,
  },
  {
    id: "seed-addon-photobooth-bundle",
    code: "addon-photobooth-bundle",
    name: "Bundel PhotoBooth & PhotoWall",
    tagline:
      "Aktifkan PhotoBooth tamu dan Live PhotoWall sekaligus (kuota bersama maks. 300 foto atau 250 MB · maks. 2 MB/foto). Mengikuti masa aktif publikasi undangan.",
    kind: "addon",
    priceIdr: 69000,
    compareAtPriceIdr: 88000,
    billingCycle: "one_time",
    entitlements: {
      photoBooth: true,
      photoWall: true,
      maxPhotoBoothPhotos: 300,
      maxPhotoBoothMb: 250,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 46,
    priceVersion: 3,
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
    isActive: false,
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
    priceIdr: 39000,
    compareAtPriceIdr: 59000,
    billingCycle: "annual",
    entitlements: {
      canPublish: true,
    },
    isActive: true,
    isFeatured: false,
    sortOrder: 60,
    priceVersion: 3,
  },
];

export const PUBLICATION_DURATION_MONTHS = 12;
export const PUBLICATION_GRACE_DAYS = 30;
export const RENEWAL_PRICE_IDR = 39000;
export const PERSONAL_INVITATION_STORAGE_MB = 200;
export const PHOTOBOOTH_DEFAULT_MAX_PHOTOS = 300;
export const PHOTOBOOTH_DEFAULT_MAX_MB = 250;

export const RESELLER_POINT_POLICY = {
  pointsPerPublish: 25_000,
  pointsPerReactivation: 19_000,
  publicationMonths: 6,
  graceDays: 0,
} as const;

export function formatIdr(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getCompareAtSavings(
  priceIdr: number,
  compareAtPriceIdr?: number | null
): { compareAtIdr: number; savingsIdr: number; percentOff: number } | null {
  if (
    !Number.isFinite(priceIdr) ||
    priceIdr <= 0 ||
    typeof compareAtPriceIdr !== "number" ||
    !Number.isFinite(compareAtPriceIdr) ||
    compareAtPriceIdr <= priceIdr
  ) {
    return null;
  }
  const savingsIdr = compareAtPriceIdr - priceIdr;
  const percentOff = Math.round((savingsIdr / compareAtPriceIdr) * 100);
  if (savingsIdr <= 0 || percentOff <= 0) return null;
  return { compareAtIdr: compareAtPriceIdr, savingsIdr, percentOff };
}

export function getBillingCycleLabel(
  cycle: BillingCycle,
  kind?: PackageKind,
  code?: string
): string {
  if (kind === "plan" && cycle === "annual") {
    return "aktif 12 bulan sejak terbit";
  }
  if (code && isPersonalPhotoAddonCode(code)) {
    return "mengikuti masa aktif undangan";
  }
  return cycle === "annual" ? "per tahun" : "sekali bayar";
}
