import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import {
  parseIncomingWebhookEvent,
  verifyMidtransSignature,
  verifyWebhookHmacSignature,
} from "@/src/modules/billing/webhook";
import { processVerifiedBillingWebhook } from "@/src/modules/billing/supabase-billing";

export const dynamic = "force-dynamic";

const WEBHOOK_RATE_RULE = {
  bucket: "billing-webhook",
  limit: 120,
  windowMs: 60 * 1000,
};

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, WEBHOOK_RATE_RULE);
  if (limited) return limited;

  const secret = (process.env.PAYMENT_WEBHOOK_SECRET ?? "").trim();
  if (!secret) {
    return fail("Webhook pembayaran belum dikonfigurasi di server.", 503);
  }

  let rawBody = "";
  try {
    rawBody = await req.text();
  } catch {
    return fail("Body webhook tidak dapat dibaca.", 400);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return fail("Payload webhook harus berupa JSON valid.", 400);
  }

  const hmacHeader =
    req.headers.get("x-webhook-signature") ?? req.headers.get("x-signature-256");

  let verified = false;
  if (hmacHeader) {
    verified = verifyWebhookHmacSignature(rawBody, hmacHeader, secret);
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (
      typeof obj.order_id === "string" &&
      typeof obj.status_code === "string" &&
      typeof obj.gross_amount === "string" &&
      typeof obj.signature_key === "string"
    ) {
      verified = verifyMidtransSignature({
        orderId: obj.order_id,
        statusCode: obj.status_code,
        grossAmount: obj.gross_amount,
        signatureKey: obj.signature_key,
        serverKey: secret,
      });
    }
  }

  if (!verified) {
    return fail("Signature webhook tidak valid.", 401);
  }

  const parsed = parseIncomingWebhookEvent(payload);
  if (!parsed.ok) {
    return fail(parsed.error, 400);
  }

  const result = await processVerifiedBillingWebhook(parsed.event);
  if (!result.ok) {
    return fail(result.error, result.status);
  }

  return NextResponse.json({
    ok: true,
    ...result.data,
  });
}
