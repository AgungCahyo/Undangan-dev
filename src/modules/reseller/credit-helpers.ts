export type ResellerPublishTier = "basic" | "premium";

export type ResellerCreditEntryType =
  | "topup"
  | "reserve"
  | "consume"
  | "release"
  | "refund"
  | "adjustment";

export interface ResellerCreditTierInfo {
  tier: ResellerPublishTier;
  label: string;
  platformCostIdr: number;
  recommendedSellPriceIdr: number;
  indicativeGrossMarginIdr: number;
}

/** @deprecated Legacy IDR tier archive preserved only for read-only historical credit lookups. */
export const RESELLER_CREDIT_TIERS: Record<ResellerPublishTier, ResellerCreditTierInfo> = {
  basic: {
    tier: "basic",
    label: "Basic (Legacy)",
    platformCostIdr: 25000,
    recommendedSellPriceIdr: 49000,
    indicativeGrossMarginIdr: 24000,
  },
  premium: {
    tier: "premium",
    label: "Premium (Legacy)",
    platformCostIdr: 45000,
    recommendedSellPriceIdr: 89000,
    indicativeGrossMarginIdr: 44000,
  },
};

export const RESELLER_MIN_TOPUP_IDR = 25000;
export const RESELLER_MAX_TOPUP_IDR = 50000000;

export function getResellerPublishCostIdr(tier: ResellerPublishTier): number {
  return RESELLER_CREDIT_TIERS[tier].platformCostIdr;
}

export function validateResellerTopupAmount(amountIdr: number): {
  ok: true;
  amountIdr: number;
} | {
  ok: false;
  error: string;
} {
  if (!Number.isInteger(amountIdr) || amountIdr <= 0) {
    return { ok: false, error: "Nominal top-up harus berupa angka bulat positif." };
  }
  if (amountIdr < RESELLER_MIN_TOPUP_IDR) {
    return {
      ok: false,
      error: `Nominal top-up minimal Rp${RESELLER_MIN_TOPUP_IDR.toLocaleString("id-ID")}.`,
    };
  }
  if (amountIdr > RESELLER_MAX_TOPUP_IDR) {
    return {
      ok: false,
      error: `Nominal top-up maksimal Rp${RESELLER_MAX_TOPUP_IDR.toLocaleString("id-ID")} per transaksi.`,
    };
  }
  return { ok: true, amountIdr };
}

export function buildResellerCreditIdempotencyKey(
  action: ResellerCreditEntryType,
  referenceId: string,
  suffix?: string
): string {
  const cleanRef = referenceId.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  const cleanSuffix = suffix ? `:${suffix.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)}` : "";
  return `rc:${action}:${cleanRef}${cleanSuffix}`;
}
