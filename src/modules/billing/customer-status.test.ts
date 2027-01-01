import { describe, expect, it } from "vitest";
import {
  deriveCustomerInvitationStatus,
  validateCustomerOrderEligibility,
  type CustomerStatusOrderInput,
} from "./customer-status";
import { mergeEntitlements } from "./entitlements";
import { DEFAULT_PACKAGES } from "./packages-catalog";

const NOW = Date.parse("2026-12-22T00:00:00Z");

const basicEnt = mergeEntitlements([
  {
    isActive: true,
    features: DEFAULT_PACKAGES.find((p) => p.code === "basic")!.entitlements,
  },
]);

const premiumEnt = mergeEntitlements([
  {
    isActive: true,
    features: DEFAULT_PACKAGES.find((p) => p.code === "premium")!.entitlements,
  },
]);

function makeOrder(
  overrides: Partial<CustomerStatusOrderInput>
): CustomerStatusOrderInput {
  return {
    id: "ord-1",
    orderCode: "ORD-261222-ABC123",
    invitationId: "inv-1",
    packageCode: "basic",
    packageName: "Basic",
    finalAmountIdr: 49000,
    status: "pending",
    createdAt: "2026-12-21T23:00:00Z",
    paidAt: null,
    ...overrides,
  };
}

describe("deriveCustomerInvitationStatus", () => {
  it("resolves all 6 customer lifecycle statuses accurately per invitation", () => {
    // 1. Draft Gratis
    const freeDraft = deriveCustomerInvitationStatus({
      invitation: { id: "inv-1", status: "draft" },
      entitlements: mergeEntitlements([]),
      orders: [],
      nowMs: NOW,
    });
    expect(freeDraft.statusKey).toBe("free_draft");
    expect(freeDraft.statusLabel).toBe("Draft Gratis");
    expect(freeDraft.packageTier).toBe("free");

    // 2. Menunggu Pembayaran (isolated from sibling paid invitation inv-2)
    const pendingPay = deriveCustomerInvitationStatus({
      invitation: { id: "inv-1", status: "draft" },
      entitlements: mergeEntitlements([]),
      orders: [
        makeOrder({ id: "ord-1", invitationId: "inv-1", status: "pending" }),
        makeOrder({
          id: "ord-2",
          invitationId: "inv-2",
          packageCode: "premium",
          packageName: "Premium",
          finalAmountIdr: 89000,
          status: "paid",
          paidAt: "2026-12-21T22:00:00Z",
        }),
      ],
      nowMs: NOW,
    });
    expect(pendingPay.statusKey).toBe("pending_payment");
    expect(pendingPay.statusLabel).toBe("Menunggu Pembayaran");
    expect(pendingPay.hasPaidPlan).toBe(false);

    // 3. Pembayaran Berhasil — Siap Diterbitkan (paid draft)
    const paidReady = deriveCustomerInvitationStatus({
      invitation: { id: "inv-1", status: "draft" },
      entitlements: basicEnt,
      orders: [
        makeOrder({
          id: "ord-1",
          invitationId: "inv-1",
          status: "paid",
          paidAt: "2026-12-21T23:30:00Z",
        }),
      ],
      nowMs: NOW,
    });
    expect(paidReady.statusKey).toBe("paid_ready");
    expect(paidReady.statusLabel).toBe("Pembayaran Berhasil — Siap Diterbitkan");
    expect(paidReady.packageTier).toBe("basic");

    // 4. Aktif (> 30 days remaining)
    const active = deriveCustomerInvitationStatus({
      invitation: {
        id: "inv-1",
        status: "published",
        publishedAt: "2026-12-22T00:00:00Z",
        expiresAt: "2027-12-22T00:00:00Z",
      },
      entitlements: basicEnt,
      nowMs: NOW,
    });
    expect(active.statusKey).toBe("active");
    expect(active.statusLabel).toBe("Aktif");
    expect(active.daysUntilExpiry).toBe(365);

    // 5. Akan Berakhir (<= 30 days remaining)
    const expiringSoon = deriveCustomerInvitationStatus({
      invitation: {
        id: "inv-1",
        status: "published",
        publishedAt: "2025-12-22T00:00:00Z",
        expiresAt: "2027-01-10T00:00:00Z",
      },
      entitlements: premiumEnt,
      nowMs: NOW,
    });
    expect(expiringSoon.statusKey).toBe("expiring_soon");
    expect(expiringSoon.statusLabel).toBe("Akan Berakhir");
    expect(expiringSoon.packageTier).toBe("premium");

    // 6. Kedaluwarsa (expired / grace period)
    const expired = deriveCustomerInvitationStatus({
      invitation: {
        id: "inv-1",
        status: "published",
        publishedAt: "2025-12-01T00:00:00Z",
        expiresAt: "2026-12-20T00:00:00Z",
        graceEndsAt: "2027-01-19T00:00:00Z",
      },
      entitlements: basicEnt,
      nowMs: NOW,
    });
    expect(expired.statusKey).toBe("expired");
    expect(expired.statusLabel).toBe("Kedaluwarsa");
  });

  it("surfaces failed/expired previous orders on unpaid draft without blocking new checkout", () => {
    const res = deriveCustomerInvitationStatus({
      invitation: { id: "inv-1", status: "draft" },
      entitlements: mergeEntitlements([]),
      orders: [
        makeOrder({
          id: "ord-exp",
          orderCode: "ORD-261220-FAIL01",
          status: "expired",
          createdAt: "2026-12-20T10:00:00Z",
        }),
      ],
      nowMs: NOW,
    });

    expect(res.statusKey).toBe("free_draft");
    expect(res.latestFailedOrExpiredOrder?.orderCode).toBe("ORD-261220-FAIL01");
  });
});

describe("validateCustomerOrderEligibility", () => {
  it("reuses fresh pending order to prevent duplicate pending checkout clutter", () => {
    const pending = makeOrder({
      id: "ord-pending",
      invitationId: "inv-1",
      packageCode: "basic",
      status: "pending",
      createdAt: "2026-12-21T20:00:00Z",
    });

    const res = validateCustomerOrderEligibility({
      packageCode: "basic",
      packageKind: "plan",
      invitationId: "inv-1",
      invitationStatus: "draft",
      entitlements: mergeEntitlements([]),
      orders: [pending],
      nowMs: NOW,
    });

    expect(res.allowed).toBe(true);
    if (res.allowed) {
      expect(res.reusePendingOrder?.id).toBe("ord-pending");
    }
  });

  it("prevents redundant Personal purchase, blocks retired Premium SKU (400), and validates bundled add-ons", () => {
    const duplicateBasic = validateCustomerOrderEligibility({
      packageCode: "basic",
      packageKind: "plan",
      invitationId: "inv-1",
      invitationStatus: "published",
      entitlements: basicEnt,
      orders: [],
      nowMs: NOW,
    });
    expect(duplicateBasic.allowed).toBe(false);
    if (!duplicateBasic.allowed) expect(duplicateBasic.status).toBe(409);

    const retiredPremiumForBasic = validateCustomerOrderEligibility({
      packageCode: "premium",
      packageKind: "plan",
      invitationId: "inv-1",
      invitationStatus: "published",
      entitlements: basicEnt,
      orders: [],
      nowMs: NOW,
    });
    expect(retiredPremiumForBasic.allowed).toBe(false);
    if (!retiredPremiumForBasic.allowed) expect(retiredPremiumForBasic.status).toBe(400);

    const alreadyPremium = validateCustomerOrderEligibility({
      packageCode: "premium",
      packageKind: "plan",
      invitationId: "inv-1",
      invitationStatus: "published",
      entitlements: premiumEnt,
      orders: [],
      nowMs: NOW,
    });
    expect(alreadyPremium.allowed).toBe(false);
    if (!alreadyPremium.allowed) expect(alreadyPremium.status).toBe(400);

    const bundledAllowed = validateCustomerOrderEligibility({
      packageCode: "basic",
      packageKind: "plan",
      addonPackageCodes: ["addon-photobooth-bundle"],
      invitationId: "inv-1",
      invitationStatus: "draft",
      entitlements: mergeEntitlements([]),
      orders: [],
      nowMs: NOW,
    });
    expect(bundledAllowed.allowed).toBe(true);

    const mixedBundleRejected = validateCustomerOrderEligibility({
      packageCode: "basic",
      packageKind: "plan",
      addonPackageCodes: ["addon-photobooth-bundle", "addon-photobooth"],
      invitationId: "inv-1",
      invitationStatus: "draft",
      entitlements: mergeEntitlements([]),
      orders: [],
      nowMs: NOW,
    });
    expect(mixedBundleRejected.allowed).toBe(false);
    if (!mixedBundleRejected.allowed) expect(mixedBundleRejected.status).toBe(400);

    const partialBundleRejected = validateCustomerOrderEligibility({
      packageCode: "basic",
      packageKind: "plan",
      addonPackageCodes: ["addon-photobooth-bundle"],
      invitationId: "inv-1",
      invitationStatus: "draft",
      entitlements: mergeEntitlements([{ isActive: true, features: { photoBooth: true } }]),
      orders: [],
      nowMs: NOW,
    });
    expect(partialBundleRejected.allowed).toBe(false);
    if (!partialBundleRejected.allowed) {
      expect(partialBundleRejected.status).toBe(409);
      expect(partialBundleRejected.error).toContain("PhotoWall");
    }
  });

  it("blocks retired packages, renewal before publish/paid plan, and duplicate custom domain addon", () => {
    const retiredAddon = validateCustomerOrderEligibility({
      packageCode: "addon-photobooth-wall",
      packageKind: "addon",
      invitationId: "inv-1",
      invitationStatus: "draft",
      nowMs: NOW,
    });
    expect(retiredAddon.allowed).toBe(false);

    const earlyRenewal = validateCustomerOrderEligibility({
      packageCode: "renewal-12m",
      packageKind: "addon",
      invitationId: "inv-1",
      invitationStatus: "draft",
      entitlements: mergeEntitlements([]),
      orders: [],
      nowMs: NOW,
    });
    expect(earlyRenewal.allowed).toBe(false);

    const validRenewal = validateCustomerOrderEligibility({
      packageCode: "renewal-12m",
      packageKind: "addon",
      invitationId: "inv-1",
      invitationStatus: "published",
      entitlements: basicEnt,
      orders: [],
      nowMs: NOW,
    });
    expect(validRenewal.allowed).toBe(true);

    const duplicateDomain = validateCustomerOrderEligibility({
      packageCode: "addon-custom-domain",
      packageKind: "addon",
      invitationId: "inv-1",
      invitationStatus: "published",
      entitlements: { ...basicEnt, customDomain: true },
      orders: [],
      nowMs: NOW,
    });
    expect(duplicateDomain.allowed).toBe(false);
  });
});
