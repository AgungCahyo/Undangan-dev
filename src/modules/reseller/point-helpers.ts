import type { EntitlementsMap } from "@/src/modules/billing/packages-catalog";
import { addUtcMonths } from "@/src/modules/billing/publication-lifecycle";

export const RESELLER_PUBLISH_POINT_COST = 25;
export const RESELLER_REACTIVATION_POINT_COST = 19;
export const RESELLER_KALAPOIN_VALUE_IDR = 1_000;
export const RESELLER_LEGACY_POINT_VALUE_KALAPOIN = 25;
export const RESELLER_PUBLICATION_MONTHS = 6;
export const RESELLER_EXPIRING_SOON_DAYS = 14;

export type ResellerPointEntryType =
  | "purchase"
  | "admin_grant"
  | "reserve"
  | "consume"
  | "release"
  | "refund"
  | "adjustment_credit"
  | "adjustment_debit"
  | "legacy_migration";

export type ResellerPointOrderStatus =
  | "pending"
  | "paid"
  | "cancelled"
  | "expired"
  | "refunded";

export type ResellerInvitationLifecycleState =
  | "draft"
  | "active"
  | "expiring_soon"
  | "expired"
  | "archived"
  | "suspended";

export type ResellerActivationMode = "publish" | "reactivate" | "edit_free" | "blocked";

export interface ResellerInvitationLifecycle {
  state: ResellerInvitationLifecycleState;
  isPubliclyAccessible: boolean;
  canEditFree: boolean;
  requiresPointToActivate: boolean;
  isExpired: boolean;
  activationMode: ResellerActivationMode;
  daysUntilExpiry: number | null;
  expiresAtIso: string | null;
}

/**
 * Full standard feature set granted to every published/reactivated reseller invitation
 * for 6 months under the Prepaid Points System (no Basic vs Premium split).
 * Paid add-ons (`photoBooth`, `photoWall`) and infrastructure items
 * (`removeBranding`, `customDomain`) remain separated per invitation.
 */
export const RESELLER_STANDARD_ENTITLEMENTS: EntitlementsMap = {
  maxInvitations: 999,
  maxGuests: null,
  maxStorageMb: 500,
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
};

export const RESELLER_PHOTO_ADDON_CODES = [
  "photobooth",
  "photowall",
  "photobooth_bundle",
] as const;

export type ResellerAddonCode = (typeof RESELLER_PHOTO_ADDON_CODES)[number];

export interface ResellerAddonConfigRow {
  code: ResellerAddonCode;
  name: string;
  description: string;
  features: { photoBooth?: boolean; photoWall?: boolean };
  pointCost: number;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export function isResellerAddonCode(code: string): code is ResellerAddonCode {
  return (RESELLER_PHOTO_ADDON_CODES as readonly string[]).includes(code);
}

/**
 * Prevents duplicate add-on point deductions and blocks purchasing the full
 * 2-point bundle when one of the single add-ons is already active on the invitation.
 */
export function checkResellerAddonPurchaseConflict(
  addonCode: ResellerAddonCode,
  entitlements: { photoBooth?: boolean; photoWall?: boolean }
): string | null {
  const hasBooth = Boolean(entitlements.photoBooth);
  const hasWall = Boolean(entitlements.photoWall);

  if (addonCode === "photobooth" && hasBooth) {
    return "Add-on PhotoBooth sudah aktif pada undangan ini.";
  }
  if (addonCode === "photowall" && hasWall) {
    return "Add-on PhotoWall sudah aktif pada undangan ini.";
  }
  if (addonCode === "photobooth_bundle") {
    if (hasBooth && hasWall) {
      return "Add-on PhotoBooth dan PhotoWall sudah aktif pada undangan ini.";
    }
    if (hasBooth) {
      return "Add-on PhotoBooth sudah aktif pada undangan ini. Pilih add-on PhotoWall satuan agar tidak memotong poin ganda.";
    }
    if (hasWall) {
      return "Add-on PhotoWall sudah aktif pada undangan ini. Pilih add-on PhotoBooth satuan agar tidak memotong poin ganda.";
    }
  }
  return null;
}

/**
 * Merges standard reseller entitlements while preserving per-invitation
 * DB-backed add-ons (`photoBooth`, `photoWall`, `removeBranding`, `customDomain`).
 */
export function resolveResellerEffectiveEntitlements(
  dbEntitlements: EntitlementsMap
): EntitlementsMap {
  return {
    ...dbEntitlements,
    ...RESELLER_STANDARD_ENTITLEMENTS,
    photoBooth: Boolean(dbEntitlements.photoBooth),
    photoWall: Boolean(dbEntitlements.photoWall),
    removeBranding: Boolean(dbEntitlements.removeBranding),
    customDomain: Boolean(dbEntitlements.customDomain),
  };
}

export const RESELLER_ADDON_COMPARE_AT_KALAPOIN: Partial<Record<ResellerAddonCode, number>> = {
  photobooth_bundle: 48,
};

export const RESELLER_POINT_ENTRY_LABELS: Record<ResellerPointEntryType, string> = {
  purchase: "Top-up KalaPoin",
  admin_grant: "Pemberian KalaPoin Admin",
  reserve: "Reservasi KalaPoin",
  consume: "Pemakaian KalaPoin",
  release: "Pengembalian Reservasi",
  refund: "Pengembalian KalaPoin",
  adjustment_credit: "Penyesuaian (+)",
  adjustment_debit: "Penyesuaian (-)",
  legacy_migration: "Konversi ke KalaPoin",
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildResellerPointIdempotencyKey(
  action:
    | "purchase"
    | "admin_grant"
    | "adjustment_credit"
    | "adjustment_debit"
    | "reserve"
    | "consume"
    | "release"
    | "order"
    | "legacy_migration",
  referenceId: string,
  requestId?: string
): string {
  const cleanRef = referenceId.trim().replace(/[^a-zA-Z0-9:_-]/g, "_").slice(0, 96);
  const cleanReq = (requestId ?? "").trim().replace(/[^a-zA-Z0-9:_-]/g, "_").slice(0, 64);
  return cleanReq ? `rp:${action}:${cleanRef}:${cleanReq}` : `rp:${action}:${cleanRef}`;
}

/**
 * Computes the exact 6-month active publication window for a reseller
 * first publish or reactivation (`graceEndsAt === endsAt`, zero post-expiry grace).
 */
export function computeResellerPublicationWindow(
  nowDate: Date = new Date()
): { startsAt: string; endsAt: string; graceEndsAt: string } {
  const start = new Date(nowDate.getTime());
  const end = addUtcMonths(start, RESELLER_PUBLICATION_MONTHS);
  const endsAtIso = end.toISOString();
  return {
    startsAt: start.toISOString(),
    endsAt: endsAtIso,
    graceEndsAt: endsAtIso,
  };
}

/**
 * Evaluates a reseller invitation's lifecycle without mutating state.
 * Reseller invitations expire cleanly at `expiresAt` with ZERO post-expiry grace access,
 * while preserving full dashboard visibility & editing for reactivation with 1 point.
 */
export function deriveResellerInvitationLifecycle(input: {
  status: string;
  isLegacyRoot?: boolean;
  expiresAt?: string | null;
  nowMs?: number;
}): ResellerInvitationLifecycle {
  const nowMs = input.nowMs ?? Date.now();
  const status = input.status.trim().toLowerCase();

  if (status === "suspended") {
    return {
      state: "suspended",
      isPubliclyAccessible: false,
      canEditFree: false,
      requiresPointToActivate: false,
      isExpired: false,
      activationMode: "blocked",
      daysUntilExpiry: null,
      expiresAtIso: input.expiresAt ?? null,
    };
  }

  if (status === "archived") {
    return {
      state: "archived",
      isPubliclyAccessible: false,
      canEditFree: false,
      requiresPointToActivate: false,
      isExpired: false,
      activationMode: "blocked",
      daysUntilExpiry: null,
      expiresAtIso: input.expiresAt ?? null,
    };
  }

  if (status !== "published") {
    return {
      state: "draft",
      isPubliclyAccessible: false,
      canEditFree: true,
      requiresPointToActivate: true,
      isExpired: false,
      activationMode: "publish",
      daysUntilExpiry: null,
      expiresAtIso: null,
    };
  }

  if (input.isLegacyRoot || !input.expiresAt) {
    return {
      state: "active",
      isPubliclyAccessible: true,
      canEditFree: true,
      requiresPointToActivate: false,
      isExpired: false,
      activationMode: "edit_free",
      daysUntilExpiry: null,
      expiresAtIso: null,
    };
  }

  const expiresMs = Date.parse(input.expiresAt);
  if (Number.isNaN(expiresMs)) {
    return {
      state: "active",
      isPubliclyAccessible: true,
      canEditFree: true,
      requiresPointToActivate: false,
      isExpired: false,
      activationMode: "edit_free",
      daysUntilExpiry: null,
      expiresAtIso: null,
    };
  }

  const expiresAtIso = new Date(expiresMs).toISOString();
  if (nowMs >= expiresMs) {
    return {
      state: "expired",
      isPubliclyAccessible: false,
      canEditFree: true,
      requiresPointToActivate: true,
      isExpired: true,
      activationMode: "reactivate",
      daysUntilExpiry: 0,
      expiresAtIso,
    };
  }

  const daysUntilExpiry = Math.max(1, Math.ceil((expiresMs - nowMs) / DAY_MS));
  return {
    state: daysUntilExpiry <= RESELLER_EXPIRING_SOON_DAYS ? "expiring_soon" : "active",
    isPubliclyAccessible: true,
    canEditFree: true,
    requiresPointToActivate: false,
    isExpired: false,
    activationMode: "edit_free",
    daysUntilExpiry,
    expiresAtIso,
  };
}

export function validateResellerPointCount(amountKalaPoin: number): string | null {
  if (!Number.isInteger(amountKalaPoin) || amountKalaPoin <= 0) {
    return "Jumlah KalaPoin harus bilangan bulat lebih dari 0.";
  }
  if (amountKalaPoin > 100_000) {
    return "Maksimal jumlah KalaPoin per transaksi adalah 100.000 KalaPoin.";
  }
  return null;
}

export function validatePointPackageInput(input: {
  code: string;
  name: string;
  points: number;
  priceIdr: number;
}): string | null {
  if (!/^[a-z0-9][a-z0-9_-]{1,48}$/.test(input.code.trim())) {
    return "Kode paket harus huruf kecil/angka/tanda hubung (2–49 karakter).";
  }
  if (input.name.trim().length < 2 || input.name.trim().length > 80) {
    return "Nama paket KalaPoin wajib 2–80 karakter.";
  }
  const ptErr = validateResellerPointCount(input.points);
  if (ptErr) return ptErr;
  if (!Number.isFinite(input.priceIdr) || !Number.isInteger(input.priceIdr) || input.priceIdr < 0) {
    return "Nominal bayar paket KalaPoin harus bilangan bulat >= 0.";
  }
  return null;
}

export function formatKalaPoinValue(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.trunc(amount) : 0;
  if (safe < 0) {
    return `-${Math.abs(safe).toLocaleString("id-ID")} KalaPoin`;
  }
  return `${safe.toLocaleString("id-ID")} KalaPoin`;
}

export function formatPoints(amount: number): string {
  return formatKalaPoinValue(amount);
}

export function getResellerTopupBonus(
  priceIdr: number,
  kalaPoinAmount: number
): {
  baseKalaPoin: number;
  bonusKalaPoin: number;
  discountPercent: number;
  effectiveCostPerPublishIdr: number;
  publishCount: number;
} | null {
  if (
    !Number.isFinite(priceIdr) ||
    priceIdr <= 0 ||
    !Number.isFinite(kalaPoinAmount) ||
    kalaPoinAmount <= 0
  ) {
    return null;
  }
  const baseKalaPoin = Math.round(priceIdr / RESELLER_KALAPOIN_VALUE_IDR);
  const bonusKalaPoin = Math.max(0, Math.round(kalaPoinAmount - baseKalaPoin));
  const discountPercent =
    bonusKalaPoin > 0 ? Math.round((bonusKalaPoin / kalaPoinAmount) * 100) : 0;
  const effectiveCostPerPublishIdr = Math.round(
    (RESELLER_PUBLISH_POINT_COST / kalaPoinAmount) * priceIdr
  );
  const publishCount = Math.floor(kalaPoinAmount / RESELLER_PUBLISH_POINT_COST);
  return {
    baseKalaPoin,
    bonusKalaPoin,
    discountPercent,
    effectiveCostPerPublishIdr,
    publishCount,
  };
}

export function isPointDeductionEntry(entryType: ResellerPointEntryType): boolean {
  return entryType === "consume" || entryType === "adjustment_debit";
}

export function isPointAdditionEntry(entryType: ResellerPointEntryType): boolean {
  return (
    entryType === "purchase" ||
    entryType === "admin_grant" ||
    entryType === "refund" ||
    entryType === "adjustment_credit" ||
    entryType === "legacy_migration"
  );
}
