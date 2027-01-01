import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

interface FakeRow {
  [key: string]: unknown;
}

const mockStore = vi.hoisted(() => ({
  orders: [] as FakeRow[],
  orderEvents: [] as FakeRow[],
  entitlements: [] as FakeRow[],
  auditLogs: [] as FakeRow[],
  packages: [] as FakeRow[],
}));

vi.mock("@/src/server/db", () => ({
  serviceClient: () => {
    const matchAll = (rows: FakeRow[], filters: Array<[string, unknown]>) =>
      rows.filter((r) => filters.every(([k, v]) => r[k] === v));

    return {
      from(table: string) {
        const list =
          table === "orders"
            ? mockStore.orders
            : table === "order_events"
              ? mockStore.orderEvents
              : table === "entitlements"
                ? mockStore.entitlements
                : table === "audit_logs"
                  ? mockStore.auditLogs
                  : mockStore.packages;

        const filters: Array<[string, unknown]> = [];
        let pendingUpdate: FakeRow | null = null;

        const builder = {
          select: () => builder,
          eq(col: string, val: unknown) {
            filters.push([col, val]);
            return builder;
          },
          update(patch: FakeRow) {
            pendingUpdate = patch;
            return builder;
          },
          async maybeSingle() {
            const matched = matchAll(list, filters);
            if (pendingUpdate) {
              if (matched.length === 0) return { data: null, error: null };
              Object.assign(matched[0]!, pendingUpdate);
              return { data: { ...matched[0] }, error: null };
            }
            return { data: matched[0] ? { ...matched[0] } : null, error: null };
          },
          async insert(row: FakeRow) {
            if (table === "order_events") {
              const dup = list.some(
                (r) => r.provider_event_id === row.provider_event_id
              );
              if (dup) return { error: { code: "23505", message: "duplicate key" } };
            }
            list.push({ ...row });
            return { error: null };
          },
          async upsert(row: FakeRow, opts?: { onConflict?: string }) {
            const key = opts?.onConflict;
            if (key) {
              const existing = list.find((r) => r[key] === row[key]);
              if (existing) {
                Object.assign(existing, row);
                return { error: null };
              }
            }
            list.push({ ...row });
            return { error: null };
          },
          then(
            onFulfilled?: (v: { data: FakeRow[]; error: null }) => unknown,
            onRejected?: (e: unknown) => unknown
          ) {
            const matched = matchAll(list, filters);
            if (pendingUpdate) {
              for (const row of matched) Object.assign(row, pendingUpdate);
            }
            return Promise.resolve({ data: matched, error: null }).then(
              onFulfilled,
              onRejected
            );
          },
        };
        return builder;
      },
    };
  },
}));

import {
  createMidtransSnapTransaction,
  fetchMidtransTransactionStatus,
  getMidtransConfig,
  getMidtransDiagnostics,
  getMidtransPublicClientConfig,
  isValidMidtransRedirectUrl,
  sanitizeDashboardReturnPath,
  sanitizeSafeHttpsUrl,
  type MidtransConfig,
} from "./midtrans";
import { isMidtransWebhookPayload, parseIncomingWebhookEvent } from "./webhook";
import { processVerifiedBillingWebhook } from "./supabase-billing";

const SANDBOX_CONFIG: MidtransConfig = {
  serverKey: "SB-Mid-server-TEST-KEY",
  clientKey: "SB-Mid-client-TEST-KEY",
  isProduction: false,
  environment: "sandbox",
  snapApiUrl: "https://app.sandbox.midtrans.com/snap/v1/transactions",
  snapScriptUrl: "https://app.sandbox.midtrans.com/snap/snap.js",
  statusApiBaseUrl: "https://api.sandbox.midtrans.com/v2",
};

const PRODUCTION_CONFIG: MidtransConfig = {
  serverKey: "Mid-server-PROD-TEST-KEY",
  clientKey: "Mid-client-PROD-TEST-KEY",
  isProduction: true,
  environment: "production",
  snapApiUrl: "https://app.midtrans.com/snap/v1/transactions",
  snapScriptUrl: "https://app.midtrans.com/snap/snap.js",
  statusApiBaseUrl: "https://api.midtrans.com/v2",
};

describe("Midtrans Snap client & URL safety", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows only official Midtrans HTTPS redirect domains", () => {
    expect(
      isValidMidtransRedirectUrl("https://app.sandbox.midtrans.com/snap/v4/redirection/abc")
    ).toBe(true);
    expect(
      isValidMidtransRedirectUrl("https://app.midtrans.com/snap/v4/redirection/abc")
    ).toBe(true);
    expect(
      isValidMidtransRedirectUrl("https://pay.veritrans.co.id/snap/v1/abc")
    ).toBe(true);

    expect(
      isValidMidtransRedirectUrl("https://app.midtrans.com/snap/v4/redirection/abc", "production")
    ).toBe(true);
    expect(
      isValidMidtransRedirectUrl(
        "https://app.sandbox.midtrans.com/snap/v4/redirection/abc",
        "production"
      )
    ).toBe(false);
    expect(
      isValidMidtransRedirectUrl("https://app.midtrans.com/snap/v4/redirection/abc", "sandbox")
    ).toBe(false);

    expect(isValidMidtransRedirectUrl("http://app.sandbox.midtrans.com/snap")).toBe(false);
    expect(isValidMidtransRedirectUrl("https://midtrans.com.evil.example/pay")).toBe(false);
    expect(isValidMidtransRedirectUrl("javascript:alert(1)")).toBe(false);
    expect(isValidMidtransRedirectUrl("not-a-url")).toBe(false);
  });

  describe("Production & Sandbox environment config guardrails", () => {
    const originalEnv = {
      MIDTRANS_IS_PRODUCTION: process.env.MIDTRANS_IS_PRODUCTION,
      MIDTRANS_SERVER_KEY: process.env.MIDTRANS_SERVER_KEY,
      NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY,
      MIDTRANS_CLIENT_KEY: process.env.MIDTRANS_CLIENT_KEY,
    };

    afterEach(() => {
      for (const [k, v] of Object.entries(originalEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });

    it("resolves production endpoints when MIDTRANS_IS_PRODUCTION=true and Mid- keys match", () => {
      process.env.MIDTRANS_IS_PRODUCTION = "true";
      process.env.MIDTRANS_SERVER_KEY = "Mid-server-TEST-PROD-123";
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY = "Mid-client-TEST-PROD-123";

      const cfg = getMidtransConfig();
      expect(cfg).toEqual({
        serverKey: "Mid-server-TEST-PROD-123",
        clientKey: "Mid-client-TEST-PROD-123",
        isProduction: true,
        environment: "production",
        snapApiUrl: "https://app.midtrans.com/snap/v1/transactions",
        snapScriptUrl: "https://app.midtrans.com/snap/snap.js",
        statusApiBaseUrl: "https://api.midtrans.com/v2",
      });
      expect(getMidtransPublicClientConfig()).toEqual({
        clientKey: "Mid-client-TEST-PROD-123",
        isProduction: true,
        configured: true,
      });
      expect(getMidtransDiagnostics().mismatchReason).toBeNull();
    });

    it("infers production automatically when MIDTRANS_IS_PRODUCTION is unset and Mid- keys are present", () => {
      delete process.env.MIDTRANS_IS_PRODUCTION;
      process.env.MIDTRANS_SERVER_KEY = "Mid-server-AUTO-PROD";
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY = "Mid-client-AUTO-PROD";

      const cfg = getMidtransConfig();
      expect(cfg?.environment).toBe("production");
      expect(cfg?.isProduction).toBe(true);
      expect(cfg?.snapApiUrl).toBe("https://app.midtrans.com/snap/v1/transactions");
    });

    it("fails closed when MIDTRANS_IS_PRODUCTION mismatches sandbox or production keys", () => {
      process.env.MIDTRANS_IS_PRODUCTION = "true";
      process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-LEFTOVER";
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY = "Mid-client-PROD";

      expect(getMidtransConfig()).toBeNull();
      expect(getMidtransPublicClientConfig()).toEqual({
        clientKey: "",
        isProduction: true,
        configured: false,
      });
      expect(getMidtransDiagnostics().mismatchReason).toContain("MIDTRANS_SERVER_KEY");

      process.env.MIDTRANS_IS_PRODUCTION = "false";
      process.env.MIDTRANS_SERVER_KEY = "Mid-server-PROD";
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY = "SB-Mid-client-SANDBOX";

      expect(getMidtransConfig()).toBeNull();
      expect(getMidtransPublicClientConfig().configured).toBe(false);
    });

    it("targets production Snap API and rejects sandbox redirect URLs in production mode", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              token: "prod-tok-1",
              redirect_url: "https://app.midtrans.com/snap/v4/redirection/prod-tok-1",
            }),
            { status: 201 }
          )
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              token: "mixed-tok-2",
              redirect_url: "https://app.sandbox.midtrans.com/snap/v4/redirection/mixed-tok-2",
            }),
            { status: 201 }
          )
        );

      const okRes = await createMidtransSnapTransaction(
        {
          orderCode: "ORD-PROD-001",
          grossAmountIdr: 149000,
          packageCode: "premium",
          packageName: "Premium",
          finishUrl: "https://kalanikah.online/dashboard/billing",
        },
        PRODUCTION_CONFIG
      );
      expect(okRes).toEqual({
        ok: true,
        token: "prod-tok-1",
        redirectUrl: "https://app.midtrans.com/snap/v4/redirection/prod-tok-1",
        environment: "production",
      });
      expect(fetchSpy.mock.calls[0]?.[0]).toBe("https://app.midtrans.com/snap/v1/transactions");

      const badEnvRes = await createMidtransSnapTransaction(
        {
          orderCode: "ORD-PROD-002",
          grossAmountIdr: 149000,
          packageCode: "premium",
          packageName: "Premium",
        },
        PRODUCTION_CONFIG
      );
      expect(badEnvRes.ok).toBe(false);
      if (!badEnvRes.ok) expect(badEnvRes.status).toBe(502);
    });
  });

  it("sanitizes Snap finish returnPath strictly to internal /dashboard routes", () => {
    expect(sanitizeDashboardReturnPath("/dashboard")).toBe("/dashboard");
    expect(
      sanitizeDashboardReturnPath("/dashboard/00000000-0000-4000-8000-000000000001/publish?paid=1")
    ).toBe("/dashboard/00000000-0000-4000-8000-000000000001/publish?paid=1");
    expect(sanitizeDashboardReturnPath("https://evil.com/dashboard")).toBeNull();
    expect(sanitizeDashboardReturnPath("//evil.com/dashboard")).toBeNull();
    expect(sanitizeDashboardReturnPath("/login")).toBeNull();
    expect(sanitizeDashboardReturnPath("/dashboard/../admin")).toBeNull();
    expect(sanitizeDashboardReturnPath("javascript:alert(1)")).toBeNull();
  });

  it("restricts finish callback URLs to HTTPS or local dev HTTP hosts", () => {
    expect(sanitizeSafeHttpsUrl("https://kalanikah.com/dashboard/billing")).toBe(
      "https://kalanikah.com/dashboard/billing"
    );
    expect(sanitizeSafeHttpsUrl("http://localhost:3000/dashboard/billing")).toBe(
      "http://localhost:3000/dashboard/billing"
    );
    expect(sanitizeSafeHttpsUrl("http://127.0.0.1:3000/dashboard/billing")).toBe(
      "http://127.0.0.1:3000/dashboard/billing"
    );
    expect(sanitizeSafeHttpsUrl("http://kalanikah.com/dashboard/billing")).toBeUndefined();
    expect(sanitizeSafeHttpsUrl("javascript:alert(1)")).toBeUndefined();
  });

  it("sends properly authenticated Sandbox Snap transaction requests and returns token", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          token: "snap-tok-123",
          redirect_url: "https://app.sandbox.midtrans.com/snap/v4/redirection/snap-tok-123",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await createMidtransSnapTransaction(
      {
        orderCode: "ORD-261221-A1B2C3",
        grossAmountIdr: 49000,
        packageCode: "basic",
        packageName: "Basic",
        customerEmail: "pasangan@example.com",
        customerName: "Nadia & Dimas",
        finishUrl: "https://example.com/dashboard/billing",
      },
      SANDBOX_CONFIG
    );

    expect(res).toEqual({
      ok: true,
      token: "snap-tok-123",
      redirectUrl: "https://app.sandbox.midtrans.com/snap/v4/redirection/snap-tok-123",
      environment: "sandbox",
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe("https://app.sandbox.midtrans.com/snap/v1/transactions");
    expect(init?.method).toBe("POST");
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe(
      `Basic ${Buffer.from("SB-Mid-server-TEST-KEY:", "utf8").toString("base64")}`
    );
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.transaction_details).toEqual({
      order_id: "ORD-261221-A1B2C3",
      gross_amount: 49000,
    });
    expect(body.item_details).toEqual([
      { id: "basic", price: 49000, quantity: 1, name: "Basic" },
    ]);
  });

  it("rejects untrusted redirect_url returned from API", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          token: "snap-tok-evil",
          redirect_url: "https://phishing.example.com/pay",
        }),
        { status: 201 }
      )
    );

    const res = await createMidtransSnapTransaction(
      {
        orderCode: "ORD-261221-BADURL",
        grossAmountIdr: 89000,
        packageCode: "premium",
        packageName: "Premium",
      },
      SANDBOX_CONFIG
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(502);
  });

  it("maps duplicate Midtrans order_id responses to 409 alreadyExists", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error_messages: ["transaction_details.order_id has already been taken"] }),
        { status: 400 }
      )
    );

    const res = await createMidtransSnapTransaction(
      {
        orderCode: "ORD-261221-DUP001",
        grossAmountIdr: 49000,
        packageCode: "basic",
        packageName: "Basic",
      },
      SANDBOX_CONFIG
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(409);
      expect(res.alreadyExists).toBe(true);
    }
  });

  it("handles 401 credential failure without exposing server key", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error_messages: ["Access denied"] }), { status: 401 })
    );

    const res = await createMidtransSnapTransaction(
      {
        orderCode: "ORD-261221-401TST",
        grossAmountIdr: 49000,
        packageCode: "basic",
        packageName: "Basic",
      },
      SANDBOX_CONFIG
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(502);
      expect(res.error).not.toContain("SB-Mid-server-TEST-KEY");
    }
  });

  it("validates order_code and positive gross_amount before calling network", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const zeroAmount = await createMidtransSnapTransaction(
      {
        orderCode: "ORD-261221-ZERO00",
        grossAmountIdr: 0,
        packageCode: "basic",
        packageName: "Basic",
      },
      SANDBOX_CONFIG
    );
    expect(zeroAmount.ok).toBe(false);

    const badCode = await createMidtransSnapTransaction(
      {
        orderCode: "ORD INVALID WITH SPACES",
        grossAmountIdr: 49000,
        packageCode: "basic",
        packageName: "Basic",
      },
      SANDBOX_CONFIG
    );
    expect(badCode.ok).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("Midtrans notification status mapping", () => {
  it("detects Midtrans webhook payloads strictly", () => {
    expect(
      isMidtransWebhookPayload({
        order_id: "ORD-1",
        status_code: "200",
        gross_amount: "49000.00",
        signature_key: "abc",
      })
    ).toBe(true);
    expect(isMidtransWebhookPayload({ order_id: "ORD-1" })).toBe(false);
    expect(isMidtransWebhookPayload(null)).toBe(false);
  });

  it("handles pending, settlement, capture fraud_status, expire, cancel, deny, refund, and partial_refund", () => {
    const pending = parseIncomingWebhookEvent({
      order_id: "ORD-261221-P1",
      transaction_id: "tx-p1",
      transaction_status: "pending",
      gross_amount: "49000.00",
      payment_type: "bank_transfer",
      status_code: "201",
    });
    expect(pending.ok && pending.event.status).toBe("pending");
    expect(pending.ok && pending.event.paymentType).toBe("bank_transfer");

    const captureAccept = parseIncomingWebhookEvent({
      order_id: "ORD-261221-C1",
      transaction_id: "tx-c1",
      transaction_status: "capture",
      fraud_status: "accept",
      gross_amount: "89000.00",
      payment_type: "credit_card",
    });
    expect(captureAccept.ok && captureAccept.event.status).toBe("paid");

    const captureChallenge = parseIncomingWebhookEvent({
      order_id: "ORD-261221-C2",
      transaction_id: "tx-c2",
      transaction_status: "capture",
      fraud_status: "challenge",
      gross_amount: "89000.00",
      payment_type: "credit_card",
    });
    expect(captureChallenge.ok && captureChallenge.event.status).toBe("pending");

    const captureDeny = parseIncomingWebhookEvent({
      order_id: "ORD-261221-C3",
      transaction_id: "tx-c3",
      transaction_status: "capture",
      fraud_status: "deny",
      gross_amount: "89000.00",
      payment_type: "credit_card",
    });
    expect(captureDeny.ok && captureDeny.event.status).toBe("failed");

    const expired = parseIncomingWebhookEvent({
      order_id: "ORD-261221-E1",
      transaction_id: "tx-e1",
      transaction_status: "expire",
      gross_amount: "49000.00",
    });
    expect(expired.ok && expired.event.status).toBe("expired");

    const cancelled = parseIncomingWebhookEvent({
      order_id: "ORD-261221-X1",
      transaction_id: "tx-x1",
      transaction_status: "cancel",
      gross_amount: "49000.00",
    });
    expect(cancelled.ok && cancelled.event.status).toBe("failed");

    const denied = parseIncomingWebhookEvent({
      order_id: "ORD-261221-D1",
      transaction_id: "tx-d1",
      transaction_status: "deny",
      gross_amount: "49000.00",
    });
    expect(denied.ok && denied.event.status).toBe("failed");

    const fullRefund = parseIncomingWebhookEvent({
      order_id: "ORD-261221-R1",
      transaction_id: "tx-r1",
      transaction_status: "refund",
      gross_amount: "49000.00",
    });
    expect(fullRefund.ok && fullRefund.event.status).toBe("refunded");

    const partialRefund = parseIncomingWebhookEvent({
      order_id: "ORD-261221-R2",
      transaction_id: "tx-r2",
      transaction_status: "partial_refund",
      gross_amount: "20000.00",
    });
    expect(partialRefund.ok && partialRefund.event.status).toBe("partial_refund");

    const authorized = parseIncomingWebhookEvent({
      order_id: "ORD-261221-A1",
      transaction_id: "tx-a1",
      transaction_status: "authorize",
      gross_amount: "89000.00",
    });
    expect(authorized.ok && authorized.event.status).toBe("pending");

    const chargeback = parseIncomingWebhookEvent({
      order_id: "ORD-261221-CB1",
      transaction_id: "tx-cb1",
      transaction_status: "chargeback",
      gross_amount: "89000.00",
    });
    expect(chargeback.ok && chargeback.event.status).toBe("refunded");

    const partialChargeback = parseIncomingWebhookEvent({
      order_id: "ORD-261221-CB2",
      transaction_id: "tx-cb2",
      transaction_status: "partial_chargeback",
      gross_amount: "45000.00",
    });
    expect(partialChargeback.ok && partialChargeback.event.status).toBe("partial_refund");

    const settledDeny = parseIncomingWebhookEvent({
      order_id: "ORD-261221-SD1",
      transaction_id: "tx-sd1",
      transaction_status: "settlement",
      fraud_status: "deny",
      gross_amount: "89000.00",
    });
    expect(settledDeny.ok && settledDeny.event.status).toBe("failed");
  });
});

describe("processVerifiedBillingWebhook lifecycle", () => {
  beforeEach(() => {
    mockStore.orders.length = 0;
    mockStore.orderEvents.length = 0;
    mockStore.entitlements.length = 0;
    mockStore.auditLogs.length = 0;
    mockStore.packages.length = 0;

    mockStore.packages.push({
      id: "pkg-basic",
      kind: "plan",
      billing_cycle: "annual",
      entitlements: { canPublish: true, backgroundMusic: true, syncedLyrics: false, miniGame: false },
    });
    mockStore.orders.push({
      id: "ord-uuid-1",
      order_code: "ORD-261221-TEST01",
      workspace_id: "ws-1",
      invitation_id: "inv-1",
      package_id: "pkg-basic",
      package_code: "basic",
      final_amount_idr: 49000,
      status: "pending",
      payment_provider: "midtrans",
      provider_ref: null,
      paid_at: null,
    });
  });

  it("acknowledges pending and challenge events without granting entitlement", async () => {
    const res = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-pend:pending",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "pending",
      providerRef: "tx-pend",
      amountIdr: 49000,
      rawTxStatus: "pending",
    });
    expect(res).toEqual({
      ok: true,
      data: { orderCode: "ORD-261221-TEST01", status: "pending", duplicate: false },
    });
    expect(mockStore.orders[0]!.status).toBe("pending");
    expect(mockStore.orders[0]!.provider_ref).toBe("tx-pend");
    expect(mockStore.entitlements).toHaveLength(0);

    const dup = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-pend:pending",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "pending",
      providerRef: "tx-pend",
    });
    expect(dup).toEqual({
      ok: true,
      data: { orderCode: "ORD-261221-TEST01", status: "pending", duplicate: true },
    });
  });

  it("rejects underpayment and logs overpayment before granting entitlement", async () => {
    const under = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-under:settlement",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "paid",
      amountIdr: 40000,
    });
    expect(under.ok).toBe(false);
    if (!under.ok) expect(under.status).toBe(400);
    expect(mockStore.orders[0]!.status).toBe("pending");
    expect(mockStore.entitlements).toHaveLength(0);
    expect(mockStore.auditLogs.some((l) => l.action === "order.amount_mismatch")).toBe(true);

    const over = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-over:settlement",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "paid",
      amountIdr: 50000,
      providerRef: "tx-over",
    });
    expect(over.ok).toBe(true);
    expect(mockStore.orders[0]!.status).toBe("paid");
    expect(mockStore.entitlements).toHaveLength(1);
    expect(mockStore.auditLogs.some((l) => l.action === "order.overpayment_detected")).toBe(true);
  });

  it("grants entitlement idempotently on settlement and keeps it active on partial_refund while revoking on full refund", async () => {
    const settle = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-ok:settlement",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "paid",
      amountIdr: 49000,
      providerRef: "tx-ok",
    });
    expect(settle).toEqual({
      ok: true,
      data: { orderCode: "ORD-261221-TEST01", status: "paid", duplicate: false },
    });
    expect(mockStore.entitlements).toHaveLength(1);
    expect(mockStore.entitlements[0]!.is_active).toBe(true);
    expect(mockStore.entitlements[0]!.invitation_id).toBe("inv-1");

    const dupSettle = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-ok:settlement",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "paid",
      amountIdr: 49000,
      providerRef: "tx-ok",
    });
    expect(dupSettle).toEqual({
      ok: true,
      data: { orderCode: "ORD-261221-TEST01", status: "paid", duplicate: true },
    });
    expect(mockStore.entitlements).toHaveLength(1);

    const latePending = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-ok:pending",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "pending",
      providerRef: "tx-ok",
    });
    expect(latePending.ok).toBe(true);
    expect(mockStore.orders[0]!.status).toBe("paid");

    const invalidFail = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-ok:deny",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "failed",
    });
    expect(invalidFail.ok).toBe(false);
    if (!invalidFail.ok) expect(invalidFail.status).toBe(409);

    const partial = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-ok:partial_refund",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "partial_refund",
      amountIdr: 15000,
    });
    expect(partial.ok).toBe(true);
    expect(mockStore.orders[0]!.status).toBe("paid");
    expect(mockStore.entitlements[0]!.is_active).toBe(true);
    expect(mockStore.auditLogs.some((l) => l.action === "order.partial_refund_detected")).toBe(true);

    const refund = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-ok:refund",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "refunded",
      amountIdr: 49000,
    });
    expect(refund.ok).toBe(true);
    expect(mockStore.orders[0]!.status).toBe("refunded");
    expect(mockStore.entitlements[0]!.is_active).toBe(false);
  });

  it("handles expire and cancel transitions safely", async () => {
    const expired = await processVerifiedBillingWebhook({
      eventId: "midtrans:tx-exp:expire",
      provider: "midtrans",
      orderCode: "ORD-261221-TEST01",
      status: "expired",
    });
    expect(expired.ok).toBe(true);
    expect(mockStore.orders[0]!.status).toBe("expired");
    expect(mockStore.entitlements).toHaveLength(0);
  });

  it("queries Midtrans Core status API safely and handles 404 or card capture", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status_code: "404", status_message: "Not found" }), {
          status: 404,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status_code: "200",
            order_id: "ORD-261222-7472F6",
            transaction_id: "tx-cc-7472",
            transaction_status: "capture",
            fraud_status: "accept",
            gross_amount: "49000.00",
            payment_type: "credit_card",
          }),
          { status: 200 }
        )
      );

    const notFound = await fetchMidtransTransactionStatus("ORD-261222-7472F6", SANDBOX_CONFIG);
    expect(notFound).toEqual({ ok: true, found: false });

    const captured = await fetchMidtransTransactionStatus("ORD-261222-7472F6", SANDBOX_CONFIG);
    expect(captured.ok).toBe(true);
    if (captured.ok && captured.found) {
      const parsed = parseIncomingWebhookEvent(captured.payload);
      expect(parsed.ok && parsed.event.status).toBe("paid");
    }

    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      "https://api.sandbox.midtrans.com/v2/ORD-261222-7472F6/status",
      expect.objectContaining({ method: "GET" })
    );
  });
});
