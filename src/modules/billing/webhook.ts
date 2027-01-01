import crypto from "node:crypto";
import { z } from "zod";

export const billingWebhookEventSchema = z.object({
  eventId: z.string().trim().min(1).max(160),
  provider: z.enum(["webhook", "midtrans", "xendit", "manual"]).default("webhook"),
  orderCode: z.string().trim().min(1).max(120),
  status: z.enum(["paid", "failed", "expired", "refunded", "pending", "partial_refund"]),
  providerRef: z.string().trim().max(160).optional(),
  amountIdr: z.number().int().min(0).optional(),
  fraudStatus: z.string().trim().max(40).optional(),
  paymentType: z.string().trim().max(60).optional(),
  statusCode: z.string().trim().max(20).optional(),
  rawTxStatus: z.string().trim().max(40).optional(),
});

export type BillingWebhookEvent = z.infer<typeof billingWebhookEventSchema>;

function safeHexEqual(a: string, b: string): boolean {
  const cleanA = a.trim().toLowerCase().replace(/^sha256=/, "");
  const cleanB = b.trim().toLowerCase().replace(/^sha256=/, "");
  if (cleanA.length !== cleanB.length || cleanA.length === 0) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(cleanA, "utf8"), Buffer.from(cleanB, "utf8"));
  } catch {
    return false;
  }
}

export function verifyWebhookHmacSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return safeHexEqual(expected, signatureHeader);
}

export function verifyMidtransSignature(input: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
  serverKey: string;
}): boolean {
  if (!input.serverKey || !input.signatureKey) return false;
  const raw = `${input.orderId}${input.statusCode}${input.grossAmount}${input.serverKey}`;
  const expected = crypto.createHash("sha512").update(raw, "utf8").digest("hex");
  return safeHexEqual(expected, input.signatureKey);
}

export function isMidtransWebhookPayload(payload: unknown): payload is {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status?: string;
} {
  if (!payload || typeof payload !== "object") return false;
  const obj = payload as Record<string, unknown>;
  return (
    typeof obj.order_id === "string" &&
    typeof obj.status_code === "string" &&
    typeof obj.gross_amount === "string" &&
    typeof obj.signature_key === "string"
  );
}

export function parseIncomingWebhookEvent(
  payload: unknown
): { ok: true; event: BillingWebhookEvent } | { ok: false; error: string } {
  const canonical = billingWebhookEventSchema.safeParse(payload);
  if (canonical.success) {
    return { ok: true, event: canonical.data };
  }

  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.order_id === "string" && typeof obj.transaction_status === "string") {
      const txStatus = obj.transaction_status.trim().toLowerCase();
      const fraudStatus =
        typeof obj.fraud_status === "string" ? obj.fraud_status.trim().toLowerCase() : undefined;
      const paymentType =
        typeof obj.payment_type === "string" ? obj.payment_type.trim().toLowerCase() : undefined;
      const statusCode =
        typeof obj.status_code === "string" ? obj.status_code.trim() : undefined;

      let mapped: BillingWebhookEvent["status"] | null = null;
      if (txStatus === "settlement") {
        mapped = fraudStatus === "deny" ? "failed" : "paid";
      } else if (txStatus === "capture") {
        if (fraudStatus === "accept") mapped = "paid";
        else if (fraudStatus === "deny") mapped = "failed";
        else mapped = "pending";
      } else if (txStatus === "pending" || txStatus === "authorize") {
        mapped = "pending";
      } else if (txStatus === "expire") {
        mapped = "expired";
      } else if (txStatus === "deny" || txStatus === "cancel" || txStatus === "failure") {
        mapped = "failed";
      } else if (txStatus === "refund" || txStatus === "chargeback") {
        mapped = "refunded";
      } else if (txStatus === "partial_refund" || txStatus === "partial_chargeback") {
        mapped = "partial_refund";
      }

      if (mapped) {
        const gross = Number(obj.gross_amount);
        const suffix = fraudStatus ? `${txStatus}:${fraudStatus}` : txStatus;
        const eventId =
          typeof obj.transaction_id === "string" && obj.transaction_id
            ? `midtrans:${obj.transaction_id}:${suffix}`
            : `midtrans:${obj.order_id}:${suffix}`;
        return {
          ok: true,
          event: {
            eventId,
            provider: "midtrans",
            orderCode: obj.order_id,
            status: mapped,
            providerRef: typeof obj.transaction_id === "string" ? obj.transaction_id : undefined,
            amountIdr: Number.isFinite(gross) && gross >= 0 ? Math.round(gross) : undefined,
            fraudStatus,
            paymentType,
            statusCode,
            rawTxStatus: txStatus,
          },
        };
      }
    }
  }

  return { ok: false, error: "Format payload webhook pembayaran tidak valid." };
}
