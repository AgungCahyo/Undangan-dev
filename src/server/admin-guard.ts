import "server-only";

import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { serviceClient } from "./db";
import { clientIp, checkRateLimit } from "./rate-limit";

const ADMIN_AUTH_RULE = {
  bucket: "admin-pin-fail",
  limit: 5,
  windowMs: 15 * 60 * 1000,
};

let warnedLegacyEnv = false;

function readExpectedPin(): string | undefined {
  if (process.env.ADMIN_PIN) return process.env.ADMIN_PIN;
  if (process.env.NEXT_PUBLIC_ADMIN_PIN) {
    if (!warnedLegacyEnv) {
      warnedLegacyEnv = true;
      console.warn(
        "[Security] Using deprecated NEXT_PUBLIC_ADMIN_PIN fallback. Set server-only ADMIN_PIN and remove NEXT_PUBLIC_ADMIN_PIN."
      );
    }
    return process.env.NEXT_PUBLIC_ADMIN_PIN;
  }
  return undefined;
}

/**
 * Admin PIN verification — ONLY for server-side use.
 * Rate-limits failed guesses per IP and uses constant-time comparison.
 */
async function authorized(req: Request, expected: string): Promise<{ ok: boolean; limited: boolean; retryAfter: number }> {
  const given = Buffer.from(req.headers.get("x-admin-pin") ?? "");
  const want = Buffer.from(expected);
  const ok = given.length === want.length && timingSafeEqual(given, want);
  if (ok) return { ok: true, limited: false, retryAfter: 0 };

  const rl = checkRateLimit(clientIp(req), ADMIN_AUTH_RULE);
  if (!rl.allowed) {
    return { ok: false, limited: true, retryAfter: rl.retryAfterSeconds };
  }
  await new Promise((r) => setTimeout(r, 600));
  return { ok: false, limited: false, retryAfter: 0 };
}

/** Checks the PIN; with `needsDb` (default) also returns a service-role client. */
export async function guard(req: Request, needsDb = true): Promise<{
  db: ReturnType<typeof serviceClient> | null;
  res: NextResponse | null;
}> {
  const expected = readExpectedPin();
  if (!expected) {
    return { db: null, res: NextResponse.json({ error: "ADMIN_PIN belum diset di server." }, { status: 500 }) };
  }
  const auth = await authorized(req, expected);
  if (auth.limited) {
    return {
      db: null,
      res: NextResponse.json(
        { error: "Terlalu banyak percobaan login. Silakan coba lagi nanti." },
        { status: 429, headers: { "Retry-After": String(auth.retryAfter) } }
      ),
    };
  }
  if (!auth.ok) {
    return { db: null, res: NextResponse.json({ error: "PIN salah atau sesi habis. Login ulang." }, { status: 401 }) };
  }
  if (!needsDb) return { db: null, res: null };
  const db = serviceClient();
  if (!db) {
    return { db: null, res: NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY belum diset di server." }, { status: 500 }) };
  }
  return { db, res: null };
}