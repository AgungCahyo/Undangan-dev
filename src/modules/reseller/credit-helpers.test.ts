import { describe, expect, it } from "vitest";
import {
  buildResellerCreditIdempotencyKey,
  getResellerPublishCostIdr,
  RESELLER_CREDIT_TIERS,
  RESELLER_MAX_TOPUP_IDR,
  RESELLER_MIN_TOPUP_IDR,
  validateResellerTopupAmount,
} from "./credit-helpers";

describe("reseller prepaid credits (OD-05 / OD-06)", () => {
  it("uses finalized wholesale credit pricing and indicative gross margins", () => {
    expect(getResellerPublishCostIdr("basic")).toBe(25000);
    expect(getResellerPublishCostIdr("premium")).toBe(45000);
    expect(RESELLER_CREDIT_TIERS.basic.recommendedSellPriceIdr).toBe(49000);
    expect(RESELLER_CREDIT_TIERS.basic.indicativeGrossMarginIdr).toBe(24000);
    expect(RESELLER_CREDIT_TIERS.premium.recommendedSellPriceIdr).toBe(89000);
    expect(RESELLER_CREDIT_TIERS.premium.indicativeGrossMarginIdr).toBe(44000);
  });

  it("validates top-up bounds strictly", () => {
    expect(validateResellerTopupAmount(RESELLER_MIN_TOPUP_IDR).ok).toBe(true);
    expect(validateResellerTopupAmount(RESELLER_MAX_TOPUP_IDR).ok).toBe(true);
    expect(validateResellerTopupAmount(0).ok).toBe(false);
    expect(validateResellerTopupAmount(-1000).ok).toBe(false);
    expect(validateResellerTopupAmount(10000).ok).toBe(false);
    expect(validateResellerTopupAmount(25000.5).ok).toBe(false);
    expect(validateResellerTopupAmount(RESELLER_MAX_TOPUP_IDR + 1).ok).toBe(false);
  });

  it("builds deterministic, sanitized idempotency keys per action", () => {
    const k1 = buildResellerCreditIdempotencyKey("reserve", "inv-123", "req-abc");
    const k2 = buildResellerCreditIdempotencyKey("reserve", "inv-123", "req-abc");
    const k3 = buildResellerCreditIdempotencyKey("consume", "inv-123", "req-abc");
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
    expect(k1).toBe("rc:reserve:inv-123:req-abc");
    expect(buildResellerCreditIdempotencyKey("topup", "ref/../../bad")).toBe("rc:topup:refbad");
  });
});
