import "server-only";
import { z } from "zod";

export type MidtransEnvironment = "sandbox" | "production";

export interface MidtransConfig {
  serverKey: string;
  clientKey: string;
  isProduction: boolean;
  environment: MidtransEnvironment;
  snapApiUrl: string;
  snapScriptUrl: string;
  statusApiBaseUrl: string;
}

const snapResponseSchema = z.object({
  token: z.string().min(1),
  redirect_url: z.string().url(),
});

const ALLOWED_REDIRECT_HOST_SUFFIXES = [".midtrans.com", ".veritrans.co.id"] as const;

export function getMidtransConfig(): MidtransConfig | null {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY ?? "").trim();
  const clientKey = (process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "").trim();
  if (!serverKey) return null;

  const isProduction =
    (process.env.MIDTRANS_IS_PRODUCTION ?? "").trim().toLowerCase() === "true";

  return {
    serverKey,
    clientKey,
    isProduction,
    environment: isProduction ? "production" : "sandbox",
    snapApiUrl: isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    snapScriptUrl: isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js",
    statusApiBaseUrl: isProduction
      ? "https://api.midtrans.com/v2"
      : "https://api.sandbox.midtrans.com/v2",
  };
}

export function getMidtransPublicClientConfig(): {
  clientKey: string;
  isProduction: boolean;
  configured: boolean;
} {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY ?? "").trim();
  const clientKey = (process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "").trim();
  const isProduction =
    (process.env.MIDTRANS_IS_PRODUCTION ?? "").trim().toLowerCase() === "true";
  return {
    clientKey,
    isProduction,
    configured: Boolean(serverKey && clientKey),
  };
}

/**
 * Ensures any redirect URL returned from Midtrans or stored in metadata
 * strictly points to an official Midtrans HTTPS domain.
 */
export function isValidMidtransRedirectUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_REDIRECT_HOST_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

const DASHBOARD_RETURN_PATH_RE =
  /^\/dashboard(\/[a-zA-Z0-9_-]+)*(\?[a-zA-Z0-9_=&-]+)?$/;

/**
 * Restricts Snap finish redirects to safe internal `/dashboard...` paths only,
 * preventing open-redirect injection into payment callback URLs.
 */
export function sanitizeDashboardReturnPath(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!DASHBOARD_RETURN_PATH_RE.test(trimmed)) return null;
  return trimmed;
}

export interface CreateSnapTransactionInput {
  orderCode: string;
  grossAmountIdr: number;
  packageCode: string;
  packageName: string;
  customerEmail?: string | null;
  customerName?: string | null;
  finishUrl?: string | null;
}

export type CreateSnapTransactionResult =
  | {
      ok: true;
      token: string;
      redirectUrl: string;
      environment: MidtransEnvironment;
    }
  | {
      ok: false;
      status: number;
      error: string;
      alreadyExists?: boolean;
    };

function sanitizeItemName(name: string): string {
  const cleaned = name.replace(/[\r\n\t]+/g, " ").trim();
  return (cleaned || "Paket KalaNikah").slice(0, 50);
}

export function sanitizeSafeHttpsUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export async function createMidtransSnapTransaction(
  input: CreateSnapTransactionInput,
  configOverride?: MidtransConfig
): Promise<CreateSnapTransactionResult> {
  const config = configOverride ?? getMidtransConfig();
  if (!config) {
    return {
      ok: false,
      status: 503,
      error: "Pembayaran otomatis Midtrans belum dikonfigurasi di server.",
    };
  }

  const grossAmount = Math.round(input.grossAmountIdr);
  if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Nominal transaksi Midtrans tidak valid.",
    };
  }

  if (!/^[A-Za-z0-9._-]{1,50}$/.test(input.orderCode)) {
    return {
      ok: false,
      status: 400,
      error: "Kode pesanan tidak memenuhi format Midtrans.",
    };
  }

  const authHeader = `Basic ${Buffer.from(`${config.serverKey}:`, "utf8").toString("base64")}`;
  const finishCallback = sanitizeSafeHttpsUrl(input.finishUrl);

  const payload: Record<string, unknown> = {
    transaction_details: {
      order_id: input.orderCode,
      gross_amount: grossAmount,
    },
    item_details: [
      {
        id: input.packageCode.slice(0, 50),
        price: grossAmount,
        quantity: 1,
        name: sanitizeItemName(input.packageName),
      },
    ],
  };

  if (input.customerEmail || input.customerName) {
    payload.customer_details = {
      ...(input.customerName ? { first_name: input.customerName.trim().slice(0, 50) } : {}),
      ...(input.customerEmail ? { email: input.customerEmail.trim().slice(0, 100) } : {}),
    };
  }

  if (finishCallback) {
    payload.callbacks = {
      finish: finishCallback,
    };
  }

  let response: Response;
  try {
    response = await fetch(config.snapApiUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    return {
      ok: false,
      status: 502,
      error: "Tidak dapat terhubung ke layanan pembayaran Midtrans. Silakan coba lagi.",
    };
  }

  let rawBody: unknown = null;
  try {
    rawBody = await response.json();
  } catch {
    rawBody = null;
  }

  if (!response.ok) {
    const messages =
      rawBody &&
      typeof rawBody === "object" &&
      Array.isArray((rawBody as { error_messages?: unknown }).error_messages)
        ? ((rawBody as { error_messages: unknown[] }).error_messages
            .filter((m): m is string => typeof m === "string")
            .join(" ")
            .toLowerCase())
        : "";

    const alreadyExists =
      messages.includes("already been taken") || messages.includes("already exists");

    if (response.status === 401) {
      return {
        ok: false,
        status: 502,
        error: "Kredensial Midtrans server tidak valid.",
      };
    }

    return {
      ok: false,
      status: alreadyExists ? 409 : 502,
      alreadyExists,
      error: alreadyExists
        ? "Transaksi Midtrans untuk kode pesanan ini sudah pernah dibuat. Buat pesanan baru jika transaksi sebelumnya kedaluwarsa."
        : "Midtrans menolak permintaan transaksi. Silakan coba beberapa saat lagi.",
    };
  }

  const parsed = snapResponseSchema.safeParse(rawBody);
  if (!parsed.success || !isValidMidtransRedirectUrl(parsed.data.redirect_url)) {
    return {
      ok: false,
      status: 502,
      error: "Respons Midtrans tidak sesuai format yang diharapkan.",
    };
  }

  return {
    ok: true,
    token: parsed.data.token,
    redirectUrl: parsed.data.redirect_url,
    environment: config.environment,
  };
}

export type FetchMidtransStatusResult =
  | {
      ok: true;
      found: false;
    }
  | {
      ok: true;
      found: true;
      payload: Record<string, unknown>;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

export async function fetchMidtransTransactionStatus(
  orderCode: string,
  configOverride?: MidtransConfig
): Promise<FetchMidtransStatusResult> {
  const config = configOverride ?? getMidtransConfig();
  if (!config) {
    return {
      ok: false,
      status: 503,
      error: "Pembayaran otomatis Midtrans belum dikonfigurasi di server.",
    };
  }

  if (!/^[A-Za-z0-9._-]{1,50}$/.test(orderCode)) {
    return {
      ok: false,
      status: 400,
      error: "Kode pesanan tidak memenuhi format Midtrans.",
    };
  }

  const baseUrl = config.statusApiBaseUrl.replace(/\/+$/, "");
  const authHeader = `Basic ${Buffer.from(`${config.serverKey}:`, "utf8").toString("base64")}`;

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/${encodeURIComponent(orderCode)}/status`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: authHeader,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return {
      ok: false,
      status: 502,
      error: "Tidak dapat memeriksa status transaksi ke Midtrans.",
    };
  }

  let rawBody: unknown = null;
  try {
    rawBody = await response.json();
  } catch {
    rawBody = null;
  }

  if (response.status === 404) {
    return { ok: true, found: false };
  }

  if (response.status === 401) {
    return {
      ok: false,
      status: 502,
      error: "Kredensial Midtrans server tidak valid.",
    };
  }

  if (!rawBody || typeof rawBody !== "object") {
    return {
      ok: false,
      status: 502,
      error: "Respons status Midtrans tidak valid.",
    };
  }

  const obj = rawBody as Record<string, unknown>;
  if (String(obj.status_code ?? "") === "404") {
    return { ok: true, found: false };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: 502,
      error: "Gagal mengambil status transaksi dari Midtrans.",
    };
  }

  if (typeof obj.order_id === "string" && obj.order_id !== orderCode) {
    return {
      ok: false,
      status: 502,
      error: "Kode pesanan dari Midtrans tidak cocok.",
    };
  }

  return {
    ok: true,
    found: true,
    payload: obj,
  };
}
