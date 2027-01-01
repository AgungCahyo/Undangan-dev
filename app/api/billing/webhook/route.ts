import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import {
  isMidtransWebhookPayload,
  parseIncomingWebhookEvent,
  verifyMidtransSignature,
  verifyWebhookHmacSignature,
} from "@/src/modules/billing/webhook";
import { processVerifiedBillingWebhook } from "@/src/modules/billing/supabase-billing";
import {
  isResellerPointOrderCode,
  processVerifiedResellerPointWebhook,
} from "@/src/modules/reseller/points";

export const dynamic = "force-dynamic";

const WEBHOOK_INGRESS_RATE_RULE = {
  bucket: "billing-webhook",
  limit: 600,
  windowMs: 60 * 1000,
};

const WEBHOOK_INVALID_SIG_RULE = {
  bucket: "billing-webhook-invalid-sig",
  limit: 60,
  windowMs: 60 * 1000,
};

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, WEBHOOK_INGRESS_RATE_RULE);
  if (limited) return limited;

  const midtransServerKey = (process.env.MIDTRANS_SERVER_KEY ?? "").trim();
  const hmacSecret = (process.env.PAYMENT_WEBHOOK_SECRET ?? "").trim();

  if (!midtransServerKey && !hmacSecret) {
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
  let verifiedSource: "hmac" | "midtrans" | null = null;

  if (hmacHeader) {
    if (!hmacSecret) {
      return fail("Secret webhook pembayaran belum dikonfigurasi di server.", 503);
    }
    verified = verifyWebhookHmacSignature(rawBody, hmacHeader, hmacSecret);
    if (verified) verifiedSource = "hmac";
  } else if (isMidtransWebhookPayload(payload)) {
    if (!midtransServerKey) {
      return fail("Kunci server Midtrans belum dikonfigurasi di server.", 503);
    }
    verified = verifyMidtransSignature({
      orderId: payload.order_id,
      statusCode: payload.status_code,
      grossAmount: payload.gross_amount,
      signatureKey: payload.signature_key,
      serverKey: midtransServerKey,
    });
    if (verified) verifiedSource = "midtrans";
  }

  if (!verified || !verifiedSource) {
    const invalidLimited = enforceRateLimit(req, WEBHOOK_INVALID_SIG_RULE);
    if (invalidLimited) return invalidLimited;
    return fail("Signature webhook tidak valid.", 401);
  }

  const parsed = parseIncomingWebhookEvent(payload);
  if (!parsed.ok) {
    return fail(parsed.error, 400);
  }

  if (verifiedSource === "midtrans" && parsed.event.provider !== "midtrans") {
    return fail("Sumber notifikasi Midtrans tidak sesuai format payload.", 400);
  }

  if (
    verifiedSource === "midtrans" &&
    parsed.event.orderCode.startsWith("payment_notif_test_")
  ) {
    return NextResponse.json({
      ok: true,
      testNotification: true,
      orderCode: parsed.event.orderCode,
    });
  }

  if (isResellerPointOrderCode(parsed.event.orderCode)) {
    const pointResult = await processVerifiedResellerPointWebhook(parsed.event);
    if (!pointResult.ok) {
      return fail(pointResult.error, pointResult.status);
    }
    return NextResponse.json({
      ok: true,
      scope: "reseller_points",
      ...pointResult.data,
    });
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
