import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PACKAGES,
  PERSONAL_PHOTO_ADDON_CODES,
  getBillingCycleLabel,
  isCustomerVisiblePackage,
  isPersonalPhotoAddonCode,
} from "./packages-catalog";
import {
  deriveCustomerInvitationStatus,
  validateCustomerOrderEligibility,
} from "./customer-status";
import { applyEntitlementsForPublicRender } from "./premium-features";
import { canTransitionOrderStatus, mergeEntitlements } from "./entitlements";
import { parseIncomingWebhookEvent, verifyMidtransSignature } from "./webhook";
import { nadiaDimasDocument } from "../invitations/seeds/nadia-dimas";
import {
  DEFAULT_PHOTO_JPEG_QUALITY,
  MAX_OUTPUT_WIDTH,
  MIN_OUTPUT_WIDTH,
} from "@/src/lib/photobooth/compose";
import {
  RESELLER_PHOTO_ADDON_CODES,
  RESELLER_STANDARD_ENTITLEMENTS,
  isResellerAddonCode,
  resolveResellerEffectiveEntitlements,
} from "../reseller/point-helpers";

vi.mock("server-only", () => ({}));
const mockServiceClient = vi.fn();
vi.mock("@/src/server/db", () => ({
  serviceClient: () => mockServiceClient(),
}));

import { purchaseResellerInvitationAddon } from "../reseller/points";
import type { AuthContext } from "@/src/server/auth";

function createAddonMockDb(initial?: {
  workspaces?: Array<Record<string, unknown>>;
  workspace_members?: Array<Record<string, unknown>>;
  invitations?: Array<Record<string, unknown>>;
  reseller_addon_configs?: Array<Record<string, unknown>>;
  reseller_point_accounts?: Array<Record<string, unknown>>;
  reseller_point_ledger?: Array<Record<string, unknown>>;
  entitlements?: Array<Record<string, unknown>>;
  audit_logs?: Array<Record<string, unknown>>;
}) {
  const tables: Record<string, Array<Record<string, unknown>>> = {
    workspaces: structuredClone(initial?.workspaces ?? []),
    workspace_members: structuredClone(initial?.workspace_members ?? []),
    invitations: structuredClone(initial?.invitations ?? []),
    reseller_addon_configs: structuredClone(initial?.reseller_addon_configs ?? []),
    reseller_point_accounts: structuredClone(initial?.reseller_point_accounts ?? []),
    reseller_point_ledger: structuredClone(initial?.reseller_point_ledger ?? []),
    entitlements: structuredClone(initial?.entitlements ?? []),
    audit_logs: structuredClone(initial?.audit_logs ?? []),
  };

  const makeBuilder = (table: string) => {
    const filters: Array<(row: Record<string, unknown>) => boolean> = [];
    let pendingInsert: Array<Record<string, unknown>> | null = null;
    let pendingUpdate: Record<string, unknown> | null = null;
    let upsertOnConflict: string | null = null;

    const applyFilters = () =>
      (tables[table] ?? []).filter((row) => filters.every((fn) => fn(row)));

    const execute = () => {
      if (!tables[table]) tables[table] = [];

      if (pendingInsert) {
        const inserted: Array<Record<string, unknown>> = [];
        for (const item of pendingInsert) {
          const row: Record<string, unknown> = {
            id: item.id ?? crypto.randomUUID(),
            created_at: item.created_at ?? new Date().toISOString(),
            ...item,
          };
          if (upsertOnConflict) {
            const idx = tables[table].findIndex((r) => r[upsertOnConflict!] === row[upsertOnConflict!]);
            if (idx >= 0) {
              tables[table][idx] = { ...tables[table][idx], ...row };
              inserted.push(tables[table][idx]!);
              continue;
            }
          }
          tables[table].push(row);
          inserted.push(row);
        }
        return { data: inserted, error: null };
      }

      if (pendingUpdate) {
        const matched = applyFilters();
        for (const row of matched) Object.assign(row, pendingUpdate);
        return { data: matched, error: null };
      }

      return { data: applyFilters(), error: null };
    };

    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: (col: string, val: unknown) => {
        filters.push((row) => row[col] === val);
        return builder;
      },
      neq: (col: string, val: unknown) => {
        filters.push((row) => row[col] !== val);
        return builder;
      },
      is: (col: string, val: unknown) => {
        filters.push((row) => (val === null ? row[col] == null : row[col] === val));
        return builder;
      },
      order: () => builder,
      limit: () => builder,
      insert: (payload: Record<string, unknown> | Array<Record<string, unknown>>) => {
        pendingInsert = Array.isArray(payload) ? payload : [payload];
        return builder;
      },
      upsert: (
        payload: Record<string, unknown> | Array<Record<string, unknown>>,
        opts?: { onConflict?: string }
      ) => {
        pendingInsert = Array.isArray(payload) ? payload : [payload];
        upsertOnConflict = opts?.onConflict ?? null;
        return builder;
      },
      update: (payload: Record<string, unknown>) => {
        pendingUpdate = payload;
        return builder;
      },
      maybeSingle: () => {
        const res = execute();
        return Promise.resolve({ data: res.data[0] ?? null, error: res.error });
      },
      single: () => {
        const res = execute();
        return Promise.resolve({ data: res.data[0] ?? null, error: res.error });
      },
      then: (
        resolve: (value: { data: Array<Record<string, unknown>>; error: null }) => unknown,
        reject?: (reason: unknown) => unknown
      ) => Promise.resolve(execute()).then(resolve, reject),
    };
    return builder;
  };

  const rpc = (name: string, args: Record<string, unknown>) => {
    const wsId = String(args.p_workspace_id);
    const pts = Number(args.p_points ?? 0);
    const idem = String(args.p_idempotency_key);
    let acc = tables.reseller_point_accounts.find((r) => r.workspace_id === wsId);
    if (!acc) {
      acc = { workspace_id: wsId, balance_points: 0, reserved_points: 0 };
      tables.reseller_point_accounts.push(acc);
    }

    const existing = tables.reseller_point_ledger.find((l) => l.idempotency_key === idem);
    if (existing) {
      return Promise.resolve({
        data: [
          {
            ledger_id: existing.id,
            balance_points: Number(acc.balance_points),
            reserved_points: Number(acc.reserved_points),
            available_points: Number(acc.balance_points) - Number(acc.reserved_points),
            duplicate: true,
          },
        ],
        error: null,
      });
    }

    const bal = Number(acc.balance_points);
    const resv = Number(acc.reserved_points);

    if (name === "reseller_point_reserve") {
      if (bal - resv < pts) {
        return Promise.resolve({
          data: null,
          error: { message: "INSUFFICIENT_RESELLER_POINTS" },
        });
      }
      acc.reserved_points = resv + pts;
    } else if (name === "reseller_point_consume") {
      if (bal < pts || resv < pts) {
        return Promise.resolve({
          data: null,
          error: { message: "INSUFFICIENT_RESERVED_POINTS" },
        });
      }
      acc.balance_points = bal - pts;
      acc.reserved_points = resv - pts;
    } else if (name === "reseller_point_release") {
      acc.reserved_points = Math.max(0, resv - pts);
    }

    const entry = {
      id: crypto.randomUUID(),
      workspace_id: wsId,
      idempotency_key: idem,
      entry_type:
        name === "reseller_point_reserve"
          ? "reserve"
          : name === "reseller_point_consume"
            ? "consume"
            : "release",
      points: pts,
      balance_after_points: Number(acc.balance_points),
      reserved_after_points: Number(acc.reserved_points),
      metadata: args.p_metadata ?? {},
      created_at: new Date().toISOString(),
    };
    tables.reseller_point_ledger.push(entry);

    return Promise.resolve({
      data: [
        {
          ledger_id: entry.id,
          balance_points: Number(acc.balance_points),
          reserved_points: Number(acc.reserved_points),
          available_points: Number(acc.balance_points) - Number(acc.reserved_points),
          duplicate: false,
        },
      ],
      error: null,
    });
  };

  return {
    tables,
    from: (table: string) => makeBuilder(table),
    rpc,
  };
}

function makeAuth(userId: string, db: ReturnType<typeof createAddonMockDb>): AuthContext {
  return {
    user: { id: userId, email: "test@kalanikah.id" },
    supabase: db,
    isPlatformAdmin: false,
  } as unknown as AuthContext;
}

describe("migration 036 & architectural isolation invariants", () => {
  it("defines non-destructive idempotent migration 036 with inactive zero-price add-on seeds and legacy backfills", () => {
    const sql = readFileSync("supabase/migrations/036_photobooth_photowall_addons.sql", "utf8");
    expect(sql).toContain("reseller-legacy-photo");
    expect(sql).toContain("addon-photobooth");
    expect(sql).toContain("addon-photowall");
    expect(sql).toContain("addon-photobooth-bundle");
    expect(sql).toContain("create table if not exists public.reseller_addon_configs");
    expect(sql).toContain("enable row level security");
    expect(sql).toContain("is_active = false");
    expect(sql).not.toMatch(/drop\s+table/i);
    expect(sql).not.toMatch(/delete\s+from\s+public\.orders/i);
    const sql037 = readFileSync(
      "supabase/migrations/037_activate_photobooth_addons_and_limits.sql",
      "utf8"
    );
    expect(sql037).toContain("price_idr = 29000");
    expect(sql037).toContain("price_idr = 25000");
    expect(sql037).toContain("price_idr = 45000");
    expect(sql037).toContain("point_cost = 1");
    expect(sql037).toContain("point_cost = 2");
    expect(sql037).not.toMatch(/drop\s+table/i);
    expect(sql037).not.toMatch(/where code = 'basic'/i);
    expect(sql037).not.toMatch(/where code = 'premium'/i);

    const sql038 = readFileSync(
      "supabase/migrations/038_seed_reseller_point_packages.sql",
      "utf8"
    );
    expect(sql038).toContain("'poin-5'");
    expect(sql038).toContain("'poin-10'");
    expect(sql038).toContain("'poin-25'");
    expect(sql038).toContain("'poin-50'");
    expect(sql038).toContain("on conflict (code) do nothing");
    expect(sql038).not.toMatch(/drop\s+table/i);
  });

  it("enforces optimized PhotoBooth JPEG defaults and per-invitation submit quota", () => {
    expect(MIN_OUTPUT_WIDTH).toBe(1080);
    expect(MAX_OUTPUT_WIDTH).toBe(1280);
    expect(DEFAULT_PHOTO_JPEG_QUALITY).toBe(0.82);

    const submitSrc = readFileSync("app/api/photobooth/submit/route.ts", "utf8");
    expect(submitSrc).toContain("existingPhotoCount >= maxPhotos");
    expect(submitSrc).toContain("429");
  });

  it("enforces cross-system isolation between Personal Midtrans checkout and Reseller points", () => {
    const billingSrc = readFileSync("src/modules/billing/supabase-billing.ts", "utf8");
    expect(billingSrc).toContain("isApprovedResellerTenantType");
    expect(billingSrc).toContain("403");

    const workspaceClient = readFileSync(
      "src/components/dashboard/InvitationWorkspaceClient.tsx",
      "utf8"
    );
    expect(workspaceClient).not.toContain(
      "const effectivePhotoBoothEntitled = isResellerWorkspace || detail.entitlements.photoBooth"
    );
    expect(workspaceClient).toContain(
      "const effectivePhotoBoothEntitled = detail.entitlements.photoBooth"
    );

    const pointsSrc = readFileSync("src/modules/reseller/points.ts", "utf8");
    expect(pointsSrc).toContain('.eq("package_code", packageCode)');
  });
});

describe("Personal PhotoBooth & PhotoWall add-on rules", () => {
  it("applies approved migration 053 Personal & PhotoBooth/PhotoWall prices and compare-at anchors", () => {
    const basic = DEFAULT_PACKAGES.find((p) => p.code === "basic")!;
    const premium = DEFAULT_PACKAGES.find((p) => p.code === "premium")!;
    expect(basic.priceIdr).toBe(79000);
    expect(basic.compareAtPriceIdr).toBe(129000);
    expect(basic.entitlements.photoBooth).toBe(false);
    expect(basic.entitlements.photoWall).toBe(false);

    expect(premium.priceIdr).toBe(89000);
    expect(premium.entitlements.photoBooth).toBe(false);
    expect(premium.entitlements.photoWall).toBe(false);

    const expectedPrices: Record<string, { price: number; compareAt: number }> = {
      "addon-photobooth": { price: 49000, compareAt: 69000 },
      "addon-photowall": { price: 39000, compareAt: 59000 },
      "addon-photobooth-bundle": { price: 69000, compareAt: 88000 },
    };

    for (const code of PERSONAL_PHOTO_ADDON_CODES) {
      expect(isPersonalPhotoAddonCode(code)).toBe(true);
      const sku = DEFAULT_PACKAGES.find((p) => p.code === code)!;
      expect(sku.isActive).toBe(true);
      expect(sku.priceIdr).toBe(expectedPrices[code]!.price);
      expect(sku.compareAtPriceIdr).toBe(expectedPrices[code]!.compareAt);
      expect(sku.billingCycle).toBe("one_time");
      expect(isCustomerVisiblePackage(sku)).toBe(true);
      expect(getBillingCycleLabel(sku.billingCycle, sku.kind, sku.code)).toBe(
        "mengikuti masa aktif undangan"
      );
    }
  });

  it("blocks duplicate add-on purchases, preserves legacy entitlements, and blocks retired addon-photobooth-wall", () => {
    const retired = validateCustomerOrderEligibility({
      packageCode: "addon-photobooth-wall",
      packageKind: "addon",
      invitationId: "inv-1",
      invitationStatus: "published",
    });
    expect(retired.allowed).toBe(false);

    const entNone = mergeEntitlements([{ isActive: true, features: { canPublish: true } }]);
    expect(
      validateCustomerOrderEligibility({
        packageCode: "addon-photobooth",
        packageKind: "addon",
        invitationId: "inv-1",
        invitationStatus: "published",
        entitlements: entNone,
      }).allowed
    ).toBe(true);

    const entBooth = mergeEntitlements([
      { isActive: true, features: { canPublish: true, photoBooth: true } },
    ]);
    const dupBooth = validateCustomerOrderEligibility({
      packageCode: "addon-photobooth",
      packageKind: "addon",
      invitationId: "inv-1",
      invitationStatus: "published",
      entitlements: entBooth,
    });
    expect(dupBooth.allowed).toBe(false);
    if (!dupBooth.allowed) expect(dupBooth.status).toBe(409);

    // Bundle blocked when only photoBooth is owned so user buys single PhotoWall instead of overpaying
    const partialBundleBooth = validateCustomerOrderEligibility({
      packageCode: "addon-photobooth-bundle",
      packageKind: "addon",
      invitationId: "inv-1",
      invitationStatus: "published",
      entitlements: entBooth,
    });
    expect(partialBundleBooth.allowed).toBe(false);
    if (!partialBundleBooth.allowed) {
      expect(partialBundleBooth.status).toBe(409);
      expect(partialBundleBooth.error).toContain("PhotoWall");
    }

    const entWall = mergeEntitlements([
      { isActive: true, features: { canPublish: true, photoWall: true } },
    ]);
    const partialBundleWall = validateCustomerOrderEligibility({
      packageCode: "addon-photobooth-bundle",
      packageKind: "addon",
      invitationId: "inv-1",
      invitationStatus: "published",
      entitlements: entWall,
    });
    expect(partialBundleWall.allowed).toBe(false);
    if (!partialBundleWall.allowed) {
      expect(partialBundleWall.status).toBe(409);
      expect(partialBundleWall.error).toContain("PhotoBooth");
    }

    // Legacy root always protected from paying again for PhotoBooth/PhotoWall
    const legacyBooth = validateCustomerOrderEligibility({
      packageCode: "addon-photobooth",
      packageKind: "addon",
      invitationId: "inv-legacy",
      invitationStatus: "published",
      isLegacyRoot: true,
    });
    expect(legacyBooth.allowed).toBe(false);

    const legacyWall = validateCustomerOrderEligibility({
      packageCode: "addon-photowall",
      packageKind: "addon",
      invitationId: "inv-legacy",
      invitationStatus: "published",
      isLegacyRoot: true,
    });
    expect(legacyWall.allowed).toBe(false);
  });

  it("exposes hasPhotoBoothAddon & hasPhotoWallAddon accurately on customer summary and preserves after reactivation", () => {
    const newBasic = mergeEntitlements([{ isActive: true, features: { canPublish: true } }]);
    const summaryNew = deriveCustomerInvitationStatus({
      invitation: { id: "inv-new", status: "published", expiresAt: "2027-06-01T00:00:00.000Z" },
      entitlements: newBasic,
    });
    expect(summaryNew.hasPhotoBoothAddon).toBe(false);
    expect(summaryNew.hasPhotoWallAddon).toBe(false);

    // Add-on stored with expires_at: null follows invitation lifecycle across reactivation
    const withAddon = mergeEntitlements([
      {
        isActive: true,
        features: { canPublish: true },
        expiresAt: "2028-06-01T00:00:00.000Z",
      },
      {
        isActive: true,
        features: { photoBooth: true, photoWall: true },
        expiresAt: null,
      },
    ]);
    const summaryReactivated = deriveCustomerInvitationStatus({
      invitation: {
        id: "inv-react",
        status: "published",
        expiresAt: "2028-06-01T00:00:00.000Z",
        renewalCount: 1,
      },
      entitlements: withAddon,
    });
    expect(summaryReactivated.hasPhotoBoothAddon).toBe(true);
    expect(summaryReactivated.hasPhotoWallAddon).toBe(true);
  });

  it("verifies Midtrans webhook statuses (paid, pending, failed, duplicate) cleanly", () => {
    const serverKey = "SB-Mid-server-test-key";
    const orderCode = "ORD-ADDON-001";
    const statusCode = "200";
    const grossAmount = "25000.00";
    const validSig = crypto
      .createHash("sha512")
      .update(`${orderCode}${statusCode}${grossAmount}${serverKey}`)
      .digest("hex");

    expect(
      verifyMidtransSignature({
        orderId: orderCode,
        statusCode,
        grossAmount,
        signatureKey: validSig,
        serverKey,
      })
    ).toBe(true);
    expect(
      verifyMidtransSignature({
        orderId: orderCode,
        statusCode,
        grossAmount,
        signatureKey: "invalid",
        serverKey,
      })
    ).toBe(false);

    const paidEvt = parseIncomingWebhookEvent({
      order_id: orderCode,
      transaction_status: "settlement",
      status_code: statusCode,
      gross_amount: grossAmount,
      transaction_id: "tx-1",
    });
    expect(paidEvt.ok).toBe(true);
    if (paidEvt.ok) expect(paidEvt.event.status).toBe("paid");

    const pendingEvt = parseIncomingWebhookEvent({
      order_id: orderCode,
      transaction_status: "pending",
      status_code: "201",
      gross_amount: grossAmount,
      transaction_id: "tx-2",
    });
    expect(pendingEvt.ok).toBe(true);
    if (pendingEvt.ok) expect(pendingEvt.event.status).toBe("pending");

    const failedEvt = parseIncomingWebhookEvent({
      order_id: orderCode,
      transaction_status: "deny",
      status_code: "202",
      gross_amount: grossAmount,
      transaction_id: "tx-3",
    });
    expect(failedEvt.ok).toBe(true);
    if (failedEvt.ok) expect(failedEvt.event.status).toBe("failed");

    // One-way status transitions protect paid orders from late duplicate/failed callbacks
    expect(canTransitionOrderStatus("pending", "paid")).toBe(true);
    expect(canTransitionOrderStatus("paid", "failed")).toBe(false);
    expect(canTransitionOrderStatus("paid", "pending")).toBe(false);
  });

  it("masks PhotoBooth non-destructively during public render when unentitled", () => {
    const doc = structuredClone(nadiaDimasDocument);
    doc.features.photoBooth = true;

    const masked = applyEntitlementsForPublicRender(doc, {
      ...RESELLER_STANDARD_ENTITLEMENTS,
      photoBooth: false,
    });
    expect(masked.features.photoBooth).toBe(false);
    // Original stored document stays untouched
    expect(doc.features.photoBooth).toBe(true);

    const allowed = applyEntitlementsForPublicRender(doc, {
      ...RESELLER_STANDARD_ENTITLEMENTS,
      photoBooth: true,
    });
    expect(allowed.features.photoBooth).toBe(true);
  });
});

describe("Reseller PhotoBooth & PhotoWall point add-ons", () => {
  beforeEach(() => {
    mockServiceClient.mockReset();
  });

  it("recognizes valid reseller add-on codes and merges DB-backed add-ons without losing standard features", () => {
    for (const code of RESELLER_PHOTO_ADDON_CODES) {
      expect(isResellerAddonCode(code)).toBe(true);
    }
    expect(isResellerAddonCode("unknown")).toBe(false);

    const resolved = resolveResellerEffectiveEntitlements({
      ...RESELLER_STANDARD_ENTITLEMENTS,
      photoBooth: true,
      photoWall: false,
      customDomain: true,
    });
    expect(resolved.photoBooth).toBe(true);
    expect(resolved.photoWall).toBe(false);
    expect(resolved.customDomain).toBe(true);
    expect(resolved.premiumTemplates).toBe(true);
    expect(resolved.syncedLyrics).toBe(true);
    expect(resolved.miniGame).toBe(true);
  });

  it("blocks Personal workspace, inactive config, insufficient points, and duplicate active add-ons; supports idempotent purchase", async () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    const personalWsId = "22222222-2222-4222-8222-222222222222";
    const resellerWsId = "33333333-3333-4333-8333-333333333333";
    const invId = "44444444-4444-4444-8444-444444444444";

    const db = createAddonMockDb({
      workspaces: [
        { id: personalWsId, tenant_type: "personal", status: "active" },
        { id: resellerWsId, tenant_type: "reseller", status: "active" },
      ],
      workspace_members: [
        { workspace_id: personalWsId, user_id: userId, role: "owner" },
        { workspace_id: resellerWsId, user_id: userId, role: "owner" },
      ],
      invitations: [
        { id: invId, workspace_id: resellerWsId, slug: "rina-budi", status: "published", is_legacy_root: false },
      ],
      reseller_addon_configs: [
        {
          code: "photobooth",
          name: "Add-on PhotoBooth",
          description: "Kamera tamu",
          features: { photoBooth: true },
          point_cost: 0,
          is_active: false,
          sort_order: 10,
          updated_at: "2026-12-22T00:00:00Z",
        },
      ],
      reseller_point_accounts: [
        { workspace_id: resellerWsId, balance_points: 1, reserved_points: 0 },
      ],
    });
    mockServiceClient.mockReturnValue(db);
    const auth = makeAuth(userId, db);

    // 1) Personal workspace blocked (403)
    const personalAttempt = await purchaseResellerInvitationAddon(auth, {
      workspaceId: personalWsId,
      invitationId: invId,
      addonCode: "photobooth",
      clientRequestId: "req_personal_1",
    });
    expect(personalAttempt.ok).toBe(false);
    if (!personalAttempt.ok) expect(personalAttempt.status).toBe(403);

    // 2) Inactive / 0-point config blocked (400)
    const inactiveAttempt = await purchaseResellerInvitationAddon(auth, {
      workspaceId: resellerWsId,
      invitationId: invId,
      addonCode: "photobooth",
      clientRequestId: "req_inactive_1",
    });
    expect(inactiveAttempt.ok).toBe(false);
    if (!inactiveAttempt.ok) expect(inactiveAttempt.status).toBe(400);

    // Activate config at 2 points -> reseller only has 1 point -> insufficient (402)
    db.tables.reseller_addon_configs[0]!.is_active = true;
    db.tables.reseller_addon_configs[0]!.point_cost = 2;
    const lowBalanceAttempt = await purchaseResellerInvitationAddon(auth, {
      workspaceId: resellerWsId,
      invitationId: invId,
      addonCode: "photobooth",
      clientRequestId: "req_lowbal_1",
    });
    expect(lowBalanceAttempt.ok).toBe(false);
    if (!lowBalanceAttempt.ok) expect(lowBalanceAttempt.status).toBe(402);

    // Top up to 5 points and buy -> succeeds, grants expires_at: null entitlement, deducts 2 pts
    db.tables.reseller_point_accounts[0]!.balance_points = 5;
    const okPurchase = await purchaseResellerInvitationAddon(auth, {
      workspaceId: resellerWsId,
      invitationId: invId,
      addonCode: "photobooth",
      clientRequestId: "req_ok_1",
    });
    expect(okPurchase.ok).toBe(true);
    if (okPurchase.ok) {
      expect(okPurchase.data.duplicate).toBe(false);
      expect(okPurchase.data.pointsConsumed).toBe(2);
      expect(okPurchase.data.balancePoints).toBe(3);
      expect(okPurchase.data.availablePoints).toBe(3);
    }

    const grantedEnt = db.tables.entitlements.find(
      (e) => e.invitation_id === invId && e.package_code === "reseller-addon-photobooth"
    );
    expect(grantedEnt).toBeDefined();
    expect(grantedEnt?.expires_at).toBeNull();
    expect(grantedEnt?.is_active).toBe(true);

    // Idempotent retry with SAME clientRequestId -> duplicate: true, balance stays 3
    const retryPurchase = await purchaseResellerInvitationAddon(auth, {
      workspaceId: resellerWsId,
      invitationId: invId,
      addonCode: "photobooth",
      clientRequestId: "req_ok_1",
    });
    expect(retryPurchase.ok).toBe(true);
    if (retryPurchase.ok) {
      expect(retryPurchase.data.duplicate).toBe(true);
      expect(retryPurchase.data.balancePoints).toBe(3);
    }

    // Separate request for already-active add-on -> 409 conflict
    const dupPurchase = await purchaseResellerInvitationAddon(auth, {
      workspaceId: resellerWsId,
      invitationId: invId,
      addonCode: "photobooth",
      clientRequestId: "req_dup_2",
    });
    expect(dupPurchase.ok).toBe(false);
    if (!dupPurchase.ok) expect(dupPurchase.status).toBe(409);
  });
});
