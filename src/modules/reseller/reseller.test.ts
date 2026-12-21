import { describe, expect, it } from "vitest";
import {
  canTransitionResellerOrderStatus,
  canUseEditLinkScope,
  computeResellerMargin,
  generateEditShareToken,
  getAllowedNextResellerOrderStatuses,
  hashEditShareToken,
  isShareLinkUsable,
  isValidEditTokenFormat,
  sanitizeEditLinkScopes,
} from "./share-token";

describe("reseller share tokens and margin calculations", () => {
  it("generates unique 256-bit tokens and deterministic SHA-256 hashes", () => {
    const first = generateEditShareToken();
    const second = generateEditShareToken();

    expect(first.token).not.toBe(second.token);
    expect(isValidEditTokenFormat(first.token)).toBe(true);
    expect(first.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(hashEditShareToken(first.token)).toBe(first.tokenHash);
    expect(isValidEditTokenFormat("short")).toBe(false);
  });

  it("enforces expiry, revocation, and strictly blocks dangerous scopes", () => {
    const now = Date.parse("2026-12-21T00:00:00Z");
    expect(
      isShareLinkUsable({ expiresAt: "2026-12-25T00:00:00Z", revokedAt: null }, now)
    ).toBe(true);
    expect(
      isShareLinkUsable({ expiresAt: "2026-12-20T00:00:00Z", revokedAt: null }, now)
    ).toBe(false);
    expect(
      isShareLinkUsable(
        { expiresAt: "2026-12-25T00:00:00Z", revokedAt: "2026-12-21T00:00:00Z" },
        now
      )
    ).toBe(false);

    const sanitized = sanitizeEditLinkScopes(["content", "publish", "billing", "delete", "media"]);
    expect(sanitized).toEqual(["content", "media"]);
    expect(canUseEditLinkScope(sanitized, "content")).toBe(true);
    expect(canUseEditLinkScope(sanitized, "media")).toBe(true);
    expect(canUseEditLinkScope(["content"], "media")).toBe(false);
    expect(canUseEditLinkScope(sanitized, "publish" as "content")).toBe(false);
    expect(sanitizeEditLinkScopes(["publish"])).toEqual(["content"]);
  });

  it("computes gross reseller margin safely without NaN or negative drift", () => {
    expect(computeResellerMargin({ sellPriceIdr: 350000, platformCostIdr: 150000 })).toEqual({
      marginIdr: 200000,
      marginPercent: 57.1,
    });
    expect(computeResellerMargin({ sellPriceIdr: 0, platformCostIdr: 50000 })).toEqual({
      marginIdr: -50000,
      marginPercent: 0,
    });
  });

  it("validates reseller order status transitions safely", () => {
    expect(canTransitionResellerOrderStatus("draft_order", "draft_order")).toBe(true);
    expect(canTransitionResellerOrderStatus("draft_order", "waiting_data")).toBe(true);
    expect(canTransitionResellerOrderStatus("draft_order", "completed")).toBe(false);
    expect(canTransitionResellerOrderStatus("ready_to_publish", "published")).toBe(true);
    expect(canTransitionResellerOrderStatus("published", "completed")).toBe(true);
    expect(canTransitionResellerOrderStatus("completed", "draft_order")).toBe(false);
    expect(canTransitionResellerOrderStatus("cancelled", "draft_order")).toBe(true);
    expect(getAllowedNextResellerOrderStatuses("completed")).toEqual([]);
  });
});
