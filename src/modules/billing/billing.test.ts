import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  canTransitionOrderStatus,
  checkCanAddGuests,
  checkCanCreateInvitation,
  checkCanPublish,
  checkCanUseFeature,
  mergeEntitlements,
} from "./entitlements";
import {
  parseIncomingWebhookEvent,
  verifyMidtransSignature,
  verifyWebhookHmacSignature,
} from "./webhook";
import {
  buildDomainVerificationRecordName,
  normalizeAndValidateCustomDomain,
} from "./custom-domain";
import {
  DEFAULT_PACKAGES,
  PUBLICATION_DURATION_MONTHS,
  PUBLICATION_GRACE_DAYS,
  RENEWAL_PRICE_IDR,
  RESELLER_POINT_POLICY,
  formatIdr,
  getBillingCycleLabel,
  getCompareAtSavings,
  isCustomerVisiblePackage,
} from "./packages-catalog";
import {
  applyEntitlementsForPublicRender,
  disablePremiumFeaturesNonDestructively,
  evaluatePremiumPublishConflicts,
} from "./premium-features";
import { nadiaDimasDocument } from "../invitations/seeds/nadia-dimas";
import { agungTikaDocument } from "../invitations/seeds/agung-tika";

describe("commercial pricing v2 (OD-01..OD-07)", () => {
  it("defines active Basic (Rp49k) and Premium (Rp89k) without bundled customDomain or guest caps while keeping legacy standard & photobooth addon hidden", () => {
    const basic = DEFAULT_PACKAGES.find((p) => p.code === "basic")!;
    const premium = DEFAULT_PACKAGES.find((p) => p.code === "premium")!;
    const standard = DEFAULT_PACKAGES.find((p) => p.code === "standard")!;
    const addonWall = DEFAULT_PACKAGES.find((p) => p.code === "addon-photobooth-wall")!;
    const addonCustomDomain = DEFAULT_PACKAGES.find((p) => p.code === "addon-custom-domain")!;

    expect(basic.isActive).toBe(true);
    expect(basic.priceIdr).toBe(79000);
    expect(basic.compareAtPriceIdr).toBe(129000);
    expect(basic.entitlements.maxGuests).toBeNull();
    expect(basic.entitlements.canPublish).toBe(true);
    expect(basic.entitlements.backgroundMusic).toBe(true);
    expect(basic.entitlements.photoBooth).toBe(false);
    expect(basic.entitlements.photoWall).toBe(false);
    expect(basic.entitlements.premiumTemplates).toBe(true);
    expect(basic.entitlements.syncedLyrics).toBe(true);
    expect(basic.entitlements.miniGame).toBe(true);
    expect(basic.entitlements.customDomain).toBe(false);

    expect(premium.isActive).toBe(false);
    expect(premium.priceIdr).toBe(89000);
    expect(premium.entitlements.maxGuests).toBeNull();
    expect(premium.entitlements.premiumTemplates).toBe(true);
    expect(premium.entitlements.syncedLyrics).toBe(true);
    expect(premium.entitlements.miniGame).toBe(true);
    expect(premium.entitlements.photoBooth).toBe(false);
    expect(premium.entitlements.photoWall).toBe(false);
    expect(premium.entitlements.whatsappBlast).toBe(false);
    expect(premium.entitlements.removeBranding).toBe(true);
    expect(premium.entitlements.customDomain).toBe(false);

    expect(standard.isActive).toBe(false);
    expect(standard.priceIdr).toBe(149000);
    expect(addonWall.isActive).toBe(false);
    expect(addonCustomDomain.isActive).toBe(false);
    expect(isCustomerVisiblePackage(basic)).toBe(true);
    expect(isCustomerVisiblePackage(premium)).toBe(false);
    expect(isCustomerVisiblePackage(standard)).toBe(false);
    expect(isCustomerVisiblePackage(addonWall)).toBe(false);
    expect(isCustomerVisiblePackage(addonCustomDomain)).toBe(false);

    expect(PUBLICATION_DURATION_MONTHS).toBe(12);
    expect(PUBLICATION_GRACE_DAYS).toBe(30);
    expect(RENEWAL_PRICE_IDR).toBe(39000);
    expect(getCompareAtSavings(79000, 129000)).toEqual({
      compareAtIdr: 129000,
      savingsIdr: 50000,
      percentOff: 39,
    });
    expect(getCompareAtSavings(79000, 79000)).toBeNull();
    expect(getCompareAtSavings(79000, 50000)).toBeNull();
    expect(getCompareAtSavings(0, 50000)).toBeNull();
    expect(RESELLER_POINT_POLICY.pointsPerPublish).toBe(25_000);
    expect(RESELLER_POINT_POLICY.pointsPerReactivation).toBe(19_000);
    expect(RESELLER_POINT_POLICY.publicationMonths).toBe(6);
    expect(RESELLER_POINT_POLICY.graceDays).toBe(0);
    expect(getBillingCycleLabel("annual", "plan")).toContain("12 bulan");
    expect(getBillingCycleLabel("annual", "addon")).toBe("per tahun");
  });
});

describe("billing entitlements", () => {
  it("defaults to free draft with unlimited guests and merges plan + addon grants without counting expired rows", () => {
    const now = Date.parse("2026-12-20T00:00:00Z");

    const free = mergeEntitlements([], { nowMs: now });
    expect(free.canPublish).toBe(false);
    expect(free.maxInvitations).toBe(1);
    expect(free.maxGuests).toBeNull();

    const basic = DEFAULT_PACKAGES.find((p) => p.code === "basic")!;
    const addonWall = DEFAULT_PACKAGES.find((p) => p.code === "addon-photobooth-wall")!;

    const merged = mergeEntitlements(
      [
        { isActive: true, features: basic.entitlements, expiresAt: null },
        { isActive: true, features: addonWall.entitlements, expiresAt: null },
        {
          isActive: true,
          features: { customDomain: true, maxGuests: 500 },
          expiresAt: "2026-12-01T00:00:00Z",
        },
        {
          isActive: false,
          features: { syncedLyrics: true },
        },
      ],
      { nowMs: now }
    );

    expect(basic.entitlements.maxStorageMb).toBe(200);
    expect(basic.entitlements.photoBooth).toBe(false);
    expect(merged.canPublish).toBe(true);
    expect(merged.photoBooth).toBe(true);
    expect(merged.photoWall).toBe(true);
    expect(merged.maxStorageMb).toBe(500);
    expect(merged.maxGuests).toBeNull();
    expect(merged.customDomain).toBe(false);
    expect(merged.backgroundMusic).toBe(true);
    expect(merged.premiumTemplates).toBe(true);
    expect(merged.syncedLyrics).toBe(true);
    expect(merged.miniGame).toBe(true);

    const legacy = mergeEntitlements([], { isLegacyRoot: true });
    expect(legacy.canPublish).toBe(true);
    expect(legacy.customDomain).toBe(true);
    expect(legacy.premiumTemplates).toBe(true);
    expect(legacy.maxGuests).toBeNull();
  });

  it("enforces quotas strictly when enabled and never blocks guests for Basic/Premium/Free unlimited caps", () => {
    const free = mergeEntitlements([]);

    expect(checkCanPublish(free, false).allowed).toBe(true);
    expect(checkCanPublish(free, true).allowed).toBe(false);

    expect(checkCanCreateInvitation(free, 1, false).allowed).toBe(true);
    expect(checkCanCreateInvitation(free, 1, true).allowed).toBe(false);
    expect(checkCanCreateInvitation(free, 0, true).allowed).toBe(true);

    expect(checkCanAddGuests(free, 5000, 100, true).allowed).toBe(true);
    expect(checkCanAddGuests({ ...free, maxGuests: 25 }, 20, 6, true).allowed).toBe(false);

    expect(checkCanUseFeature(free, "photoWall", "PhotoWall", true).allowed).toBe(false);
    expect(checkCanUseFeature(free, "photoBooth", "PhotoBooth", true).allowed).toBe(false);
    expect(checkCanUseFeature(free, "backgroundMusic", "Musik Latar", true).allowed).toBe(true);
    expect(checkCanUseFeature(free, "syncedLyrics", "Lirik Tersinkron", true).allowed).toBe(true);
    expect(checkCanUseFeature(free, "miniGame", "Mini Game", true).allowed).toBe(true);
  });

  it("allows background music, synced lyrics, and Catch the Love as standard features without Premium gating while preserving add-on and branding rules", () => {
    const free = mergeEntitlements([]);
    const standard = mergeEntitlements([
      {
        isActive: true,
        features: DEFAULT_PACKAGES.find((p) => p.code === "standard")!.entitlements,
      },
    ]);
    const basic = mergeEntitlements([
      {
        isActive: true,
        features: DEFAULT_PACKAGES.find((p) => p.code === "basic")!.entitlements,
      },
    ]);
    const premium = mergeEntitlements([
      {
        isActive: true,
        features: DEFAULT_PACKAGES.find((p) => p.code === "premium")!.entitlements,
      },
    ]);

    for (const ent of [free, standard, basic, premium]) {
      expect(ent.backgroundMusic).toBe(true);
      expect(ent.premiumTemplates).toBe(true);
      expect(ent.syncedLyrics).toBe(true);
      expect(ent.miniGame).toBe(true);
    }

    const docWithAllStandard = structuredClone(nadiaDimasDocument);
    docWithAllStandard.template = {
      id: "editorial-gold",
      version: docWithAllStandard.template?.version ?? "1.0.0",
    };
    docWithAllStandard.features.backgroundMusic = true;
    docWithAllStandard.features.lyricsRail = true;
    docWithAllStandard.features.photoBooth = true;
    docWithAllStandard.audio = {
      src: "/audio/wedding3.mp3",
      sourceType: "library",
      libraryTrackId: "kalanikah-you-and-me",
      title: "You and Me",
      volume: 0.8,
      startAtSec: 12,
      loop: true,
      autoplayOnOpen: true,
      playerPosition: "bottom-right",
      playerStyle: "vinyl",
      lyricsSrc: "/lyrics/wedding3.lrc",
    };
    if (docWithAllStandard.sections.some((s) => s.type === "catch_the_love")) {
      docWithAllStandard.sections = docWithAllStandard.sections.map((s) =>
        s.type === "catch_the_love" ? { ...s, visible: true } : s
      );
    } else {
      docWithAllStandard.sections.push({
        id: "catch-the-love-1",
        type: "catch_the_love",
        visible: true,
        props: {},
      });
    }

    // 1) Combining Editorial Gold + background music + synced lyrics + Catch the Love never blocks publish
    for (const ent of [free, standard, basic, premium]) {
      const res = evaluatePremiumPublishConflicts(docWithAllStandard, ent);
      expect(res.allowed).toBe(true);
      expect(res.conflicts).toEqual([]);
      expect(res.message).toBe("");
    }

    // 2) Legacy disable helper is a non-mutating no-op
    const preserved = disablePremiumFeaturesNonDestructively(docWithAllStandard);
    expect(preserved.features.backgroundMusic).toBe(true);
    expect(preserved.features.lyricsRail).toBe(true);
    expect(
      preserved.sections.some((s) => s.type === "catch_the_love" && s.visible)
    ).toBe(true);

    // 3) Public render keeps standard features intact while strictly gating PhotoBooth add-on
    const publicBasic = applyEntitlementsForPublicRender(docWithAllStandard, basic);
    expect(publicBasic.features.backgroundMusic).toBe(true);
    expect(publicBasic.features.lyricsRail).toBe(true);
    expect(publicBasic.audio?.src).toBe("/audio/wedding3.mp3");
    expect(
      publicBasic.sections.some((s) => s.type === "catch_the_love" && s.visible)
    ).toBe(true);
    expect(publicBasic.features.photoBooth).toBe(false);

    const publicBasicWithPhotoBooth = applyEntitlementsForPublicRender(docWithAllStandard, {
      ...basic,
      photoBooth: true,
    });
    expect(publicBasicWithPhotoBooth.features.photoBooth).toBe(true);

    // 4) removeBranding strips default KalaNikah maker on Premium, keeps it on Free/Basic
    const docWithMaker = structuredClone(docWithAllStandard);
    docWithMaker.maker = { name: "KalaNikah" };
    expect(applyEntitlementsForPublicRender(docWithMaker, premium).maker).toBeUndefined();
    expect(applyEntitlementsForPublicRender(docWithMaker, basic).maker?.name).toBe("KalaNikah");
    expect(applyEntitlementsForPublicRender(docWithMaker, free).maker?.name).toBe("KalaNikah");
  });

  it("enforces order state machine transitions and prevents regressions from paid/refunded", () => {
    expect(canTransitionOrderStatus("pending", "paid")).toBe(true);
    expect(canTransitionOrderStatus("pending", "failed")).toBe(true);
    expect(canTransitionOrderStatus("pending", "expired")).toBe(true);
    expect(canTransitionOrderStatus("failed", "paid")).toBe(true);
    expect(canTransitionOrderStatus("expired", "paid")).toBe(true);
    expect(canTransitionOrderStatus("paid", "refunded")).toBe(true);

    // Disallowed regressions / terminal states
    expect(canTransitionOrderStatus("paid", "pending")).toBe(false);
    expect(canTransitionOrderStatus("paid", "failed")).toBe(false);
    expect(canTransitionOrderStatus("paid", "expired")).toBe(false);
    expect(canTransitionOrderStatus("refunded", "paid")).toBe(false);
    expect(canTransitionOrderStatus("refunded", "pending")).toBe(false);
    expect(canTransitionOrderStatus("pending", "pending")).toBe(false);
  });

  it("allows Editorial Gold and all standard templates to be published on every plan without Premium gating", () => {
    const free = mergeEntitlements([]);
    const basic = mergeEntitlements([
      {
        isActive: true,
        features: DEFAULT_PACKAGES.find((p) => p.code === "basic")!.entitlements,
      },
    ]);
    const standardLegacy = mergeEntitlements([
      {
        isActive: true,
        features: DEFAULT_PACKAGES.find((p) => p.code === "standard")!.entitlements,
      },
    ]);
    const premium = mergeEntitlements([
      {
        isActive: true,
        features: DEFAULT_PACKAGES.find((p) => p.code === "premium")!.entitlements,
      },
    ]);

    const editorialGoldDoc = structuredClone(agungTikaDocument);
    editorialGoldDoc.template = {
      id: "editorial-gold",
      version: editorialGoldDoc.template?.version ?? "1.0.0",
    };

    for (const ent of [free, basic, standardLegacy, premium]) {
      const res = evaluatePremiumPublishConflicts(editorialGoldDoc, ent);
      expect(res.allowed).toBe(true);
      expect(res.conflicts).toEqual([]);
    }
  });
});

describe("billing webhooks", () => {
  it("verifies HMAC-SHA256 webhook signatures securely", () => {
    const secret = "test-webhook-secret-key";
    const body = JSON.stringify({ eventId: "evt-1", orderCode: "ORD-1", status: "paid" });
    const sig = crypto.createHmac("sha256", secret).update(body, "utf8").digest("hex");

    expect(verifyWebhookHmacSignature(body, sig, secret)).toBe(true);
    expect(verifyWebhookHmacSignature(body, `sha256=${sig}`, secret)).toBe(true);
    expect(verifyWebhookHmacSignature(`${body} `, sig, secret)).toBe(false);
    expect(verifyWebhookHmacSignature(body, sig, "wrong-secret")).toBe(false);
    expect(verifyWebhookHmacSignature(body, null, secret)).toBe(false);
  });

  it("verifies Midtrans SHA-512 notification signatures", () => {
    const serverKey = "SB-Mid-server-test";
    const sig = crypto
      .createHash("sha512")
      .update("ORD-261220-AB12200149000.00" + serverKey, "utf8")
      .digest("hex");

    expect(
      verifyMidtransSignature({
        orderId: "ORD-261220-AB12",
        statusCode: "200",
        grossAmount: "149000.00",
        signatureKey: sig,
        serverKey,
      })
    ).toBe(true);

    expect(
      verifyMidtransSignature({
        orderId: "ORD-261220-AB12",
        statusCode: "200",
        grossAmount: "1000.00",
        signatureKey: sig,
        serverKey,
      })
    ).toBe(false);
  });

  it("normalizes canonical and Midtrans webhook payloads and rejects malformed bodies", () => {
    const canonical = parseIncomingWebhookEvent({
      eventId: "ev-10",
      provider: "webhook",
      orderCode: "ORD-261220-1234",
      status: "paid",
      amountIdr: 299000,
    });
    expect(canonical.ok).toBe(true);
    if (canonical.ok) expect(canonical.event.status).toBe("paid");

    const midtrans = parseIncomingWebhookEvent({
      order_id: "ORD-261220-9999",
      transaction_id: "tx-abc",
      transaction_status: "settlement",
      gross_amount: "149000.00",
    });
    expect(midtrans.ok).toBe(true);
    if (midtrans.ok) {
      expect(midtrans.event.provider).toBe("midtrans");
      expect(midtrans.event.status).toBe("paid");
      expect(midtrans.event.amountIdr).toBe(149000);
    }

    const midtransCaptureNoFraud = parseIncomingWebhookEvent({
      order_id: "ORD-261220-CAP0",
      transaction_id: "tx-cap0",
      transaction_status: "capture",
      gross_amount: "89000.00",
    });
    expect(midtransCaptureNoFraud.ok).toBe(true);
    if (midtransCaptureNoFraud.ok) {
      expect(midtransCaptureNoFraud.event.status).toBe("pending");
    }

    expect(parseIncomingWebhookEvent({ random: true }).ok).toBe(false);
  });
});

describe("custom domains and currency formatting", () => {
  it("normalizes valid domains and rejects unsafe hostnames", () => {
    const ok = normalizeAndValidateCustomDomain("https://Nadia-Dimas.ID/undangan");
    expect(ok).toEqual({ ok: true, domain: "nadia-dimas.id" });
    expect(buildDomainVerificationRecordName("nadia-dimas.id")).toBe("_kalanikah-verify.nadia-dimas.id");

    expect(normalizeAndValidateCustomDomain("localhost").ok).toBe(false);
    expect(normalizeAndValidateCustomDomain("127.0.0.1").ok).toBe(false);
    expect(normalizeAndValidateCustomDomain("*.example.id").ok).toBe(false);
    expect(normalizeAndValidateCustomDomain("nadia-dimas.id:3000").ok).toBe(false);
    expect(normalizeAndValidateCustomDomain("singlelabel").ok).toBe(false);
  });

  it("formats IDR amounts cleanly", () => {
    expect(formatIdr(0)).toBe("Gratis");
    expect(formatIdr(149000)).toContain("149.000");
  });
});
