import { RESELLER_CREDIT_PRICING } from "@/src/modules/billing/packages-catalog";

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

export const RESELLER_CREDIT_TIERS: Record<ResellerPublishTier, ResellerCreditTierInfo> = {
  basic: {
    tier: "basic",
    label: "Basic",
    platformCostIdr: RESELLER_CREDIT_PRICING.basic.platformCostIdr,
    recommendedSellPriceIdr: RESELLER_CREDIT_PRICING.basic.recommendedSellPriceIdr,
    indicativeGrossMarginIdr:
      RESELLER_CREDIT_PRICING.basic.recommendedSellPriceIdr -
      RESELLER_CREDIT_PRICING.basic.platformCostIdr,
  },
  premium: {
    tier: "premium",
    label: "Premium",
    platformCostIdr: RESELLER_CREDIT_PRICING.premium.platformCostIdr,
    recommendedSellPriceIdr: RESELLER_CREDIT_PRICING.premium.recommendedSellPriceIdr,
    indicativeGrossMarginIdr:
      RESELLER_CREDIT_PRICING.premium.recommendedSellPriceIdr -
      RESELLER_CREDIT_PRICING.premium.platformCostIdr,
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
