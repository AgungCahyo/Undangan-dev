import crypto from "node:crypto";
import { z } from "zod";

export const billingWebhookEventSchema = z.object({
  eventId: z.string().trim().min(1).max(160),
  provider: z.enum(["webhook", "midtrans", "xendit", "manual"]).default("webhook"),
  orderCode: z.string().trim().min(1).max(120),
  status: z.enum(["paid", "failed", "expired", "refunded"]),
  providerRef: z.string().trim().max(160).optional(),
  amountIdr: z.number().int().min(0).optional(),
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

/**
 * Verifies an HMAC-SHA256 webhook signature calculated over the raw request body.
 */
export function verifyWebhookHmacSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return safeHexEqual(expected, signatureHeader);
}

/**
 * Verifies Midtrans SHA-512 notification signature:
 * SHA512(order_id + status_code + gross_amount + server_key)
 */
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

/**
 * Normalizes either our canonical webhook JSON payload or a Midtrans-shaped
 * notification payload into a single validated `BillingWebhookEvent`.
 */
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
      const txStatus = obj.transaction_status.toLowerCase();
      let mapped: BillingWebhookEvent["status"] | null = null;
      if (txStatus === "settlement" || txStatus === "capture") mapped = "paid";
      else if (txStatus === "expire") mapped = "expired";
      else if (txStatus === "deny" || txStatus === "cancel" || txStatus === "failure") mapped = "failed";
      else if (txStatus === "refund" || txStatus === "partial_refund") mapped = "refunded";

      if (mapped) {
        const gross = Number(obj.gross_amount);
        const eventId =
          typeof obj.transaction_id === "string" && obj.transaction_id
            ? `midtrans:${obj.transaction_id}:${txStatus}`
            : `midtrans:${obj.order_id}:${txStatus}`;
        return {
          ok: true,
          event: {
            eventId,
            provider: "midtrans",
            orderCode: obj.order_id,
            status: mapped,
            providerRef: typeof obj.transaction_id === "string" ? obj.transaction_id : undefined,
            amountIdr: Number.isFinite(gross) && gross >= 0 ? Math.round(gross) : undefined,
          },
        };
      }
    }
  }

  return { ok: false, error: "Format payload webhook pembayaran tidak valid." };
}
