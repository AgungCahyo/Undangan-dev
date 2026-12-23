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

    expect(basic.isActive).toBe(true);
    expect(basic.priceIdr).toBe(49000);
    expect(basic.entitlements.maxGuests).toBeNull();
    expect(basic.entitlements.canPublish).toBe(true);
    expect(basic.entitlements.backgroundMusic).toBe(true);
    expect(basic.entitlements.photoBooth).toBe(false);
    expect(basic.entitlements.photoWall).toBe(false);
    expect(basic.entitlements.premiumTemplates).toBe(false);
    expect(basic.entitlements.syncedLyrics).toBe(false);
    expect(basic.entitlements.miniGame).toBe(false);
    expect(basic.entitlements.customDomain).toBe(false);

    expect(premium.isActive).toBe(true);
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
    expect(isCustomerVisiblePackage(basic)).toBe(true);
    expect(isCustomerVisiblePackage(premium)).toBe(true);
    expect(isCustomerVisiblePackage(standard)).toBe(false);
    expect(isCustomerVisiblePackage(addonWall)).toBe(false);

    expect(PUBLICATION_DURATION_MONTHS).toBe(12);
    expect(PUBLICATION_GRACE_DAYS).toBe(30);
    expect(RENEWAL_PRICE_IDR).toBe(29000);
    expect(RESELLER_POINT_POLICY.pointsPerPublish).toBe(1);
    expect(RESELLER_POINT_POLICY.pointsPerReactivation).toBe(1);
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
    expect(merged.syncedLyrics).toBe(false);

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
    expect(checkCanUseFeature(free, "backgroundMusic", "Musik Latar", true).allowed).toBe(true);
    expect(checkCanUseFeature(free, "syncedLyrics", "Lirik Tersinkron", true).allowed).toBe(false);
    expect(checkCanUseFeature(free, "miniGame", "Mini Game", true).allowed).toBe(false);
  });

  it("keeps background music free while enforcing Premium syncedLyrics and miniGame without removing music on downgrade", () => {
    const free = mergeEntitlements([]);
    const standard = mergeEntitlements([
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

    expect(free.backgroundMusic).toBe(true);
    expect(free.syncedLyrics).toBe(false);
    expect(free.miniGame).toBe(false);
    expect(standard.backgroundMusic).toBe(true);
    expect(standard.syncedLyrics).toBe(false);
    expect(standard.miniGame).toBe(false);
    expect(premium.backgroundMusic).toBe(true);
    expect(premium.syncedLyrics).toBe(true);
    expect(premium.miniGame).toBe(true);

    // 1) Free & Standard CAN publish invitations with background music active (no lyrics rail)
    const docMusicOnly = structuredClone(nadiaDimasDocument);
    docMusicOnly.features.backgroundMusic = true;
    docMusicOnly.features.lyricsRail = false;
    docMusicOnly.audio = {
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

    expect(evaluatePremiumPublishConflicts(docMusicOnly, free).allowed).toBe(true);
    expect(evaluatePremiumPublishConflicts(docMusicOnly, standard).allowed).toBe(true);

    // 2) Enabling syncedLyrics + miniGame blocks Free/Standard publish, passes on Premium
    const docWithPremium = structuredClone(docMusicOnly);
    docWithPremium.features.lyricsRail = true;
    if (docWithPremium.sections.some((s) => s.type === "catch_the_love")) {
      docWithPremium.sections = docWithPremium.sections.map((s) =>
        s.type === "catch_the_love" ? { ...s, visible: true } : s
      );
    } else {
      docWithPremium.sections.push({
        id: "catch-the-love-1",
        type: "catch_the_love",
        visible: true,
        props: {},
      });
    }

    const freeEval = evaluatePremiumPublishConflicts(docWithPremium, free);
    expect(freeEval.allowed).toBe(false);
    expect(freeEval.conflicts.map((c) => c.featureKey)).toEqual(["syncedLyrics", "miniGame"]);

    const standardEval = evaluatePremiumPublishConflicts(docWithPremium, standard);
    expect(standardEval.allowed).toBe(false);
    expect(standardEval.conflicts.map((c) => c.featureKey)).toEqual(["syncedLyrics", "miniGame"]);

    expect(evaluatePremiumPublishConflicts(docWithPremium, premium).allowed).toBe(true);

    // 3) Non-destructive pause turns off lyricsRail & mini-game while KEEPING backgroundMusic active
    const disabledForPublish = disablePremiumFeaturesNonDestructively(docWithPremium);
    expect(evaluatePremiumPublishConflicts(disabledForPublish, free).allowed).toBe(true);
    expect(disabledForPublish.features.backgroundMusic).toBe(true);
    expect(disabledForPublish.features.lyricsRail).toBe(false);
    expect(disabledForPublish.audio?.src).toBe("/audio/wedding3.mp3");
    expect(disabledForPublish.audio?.volume).toBe(0.8);
    expect(disabledForPublish.audio?.startAtSec).toBe(12);
    expect(disabledForPublish.audio?.playerStyle).toBe("vinyl");

    // 4) Runtime downgrade keeps background music playing & audio intact while hiding synced lyrics and mini-game
    const publicDowngraded = applyEntitlementsForPublicRender(docWithPremium, free);
    expect(publicDowngraded.features.backgroundMusic).toBe(true);
    expect(publicDowngraded.features.lyricsRail).toBe(false);
    expect(publicDowngraded.audio?.src).toBe("/audio/wedding3.mp3");
    expect(publicDowngraded.audio?.playerPosition).toBe("bottom-right");
    expect(
      publicDowngraded.sections.some((s) => s.type === "catch_the_love" && s.visible)
    ).toBe(false);
    // Stored source doc completely untouched
    expect(docWithPremium.features.lyricsRail).toBe(true);
    expect(
      docWithPremium.sections.some((s) => s.type === "catch_the_love" && s.visible)
    ).toBe(true);

    // 5) removeBranding strips default KalaNikah maker on Premium, keeps it on Free/Basic
    const docWithMaker = structuredClone(docMusicOnly);
    docWithMaker.maker = { name: "KalaNikah" };
    expect(applyEntitlementsForPublicRender(docWithMaker, premium).maker).toBeUndefined();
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

  it("enforces premiumTemplates entitlement when publishing a premium template", () => {
    const free = mergeEntitlements([]);
    const standard = mergeEntitlements([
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

    const premiumTplDoc = structuredClone(agungTikaDocument);
    premiumTplDoc.template = {
      id: "editorial-gold",
      version: premiumTplDoc.template?.version ?? "1.0.0",
    };
    premiumTplDoc.features.lyricsRail = false;
    premiumTplDoc.sections = premiumTplDoc.sections.map((s) =>
      s.type === "catch_the_love" ? { ...s, visible: false } : s
    );

    const freeEval = evaluatePremiumPublishConflicts(premiumTplDoc, free);
    expect(freeEval.allowed).toBe(false);
    expect(freeEval.conflicts.map((c) => c.code)).toEqual(["PREMIUM_TEMPLATE_REQUIRED"]);

    const standardEval = evaluatePremiumPublishConflicts(premiumTplDoc, standard);
    expect(standardEval.allowed).toBe(false);
    expect(standardEval.conflicts.map((c) => c.code)).toEqual(["PREMIUM_TEMPLATE_REQUIRED"]);

    expect(evaluatePremiumPublishConflicts(premiumTplDoc, premium).allowed).toBe(true);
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
