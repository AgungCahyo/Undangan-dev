import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import { fail, readJson } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { isSameOriginRequest } from "@/src/server/origin";
import {
  buildPublicOrigin,
  forgotPasswordInputSchema,
} from "@/src/lib/validation/auth-inputs";

export const dynamic = "force-dynamic";

const FORGOT_RATE_RULE = {
  bucket: "auth_forgot_password",
  limit: 5,
  windowMs: 15 * 60 * 1000,
};

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  const parsed = forgotPasswordInputSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Alamat email tidak valid.", 400);
  }

  const limited = enforceRateLimit(req, FORGOT_RATE_RULE, parsed.data.email);
  if (limited) return limited;

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return fail("Autentikasi Supabase belum dikonfigurasi di server.", 503);
  }

  const origin = buildPublicOrigin(req);
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`;

  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo });

  // Always respond neutrally so attackers cannot enumerate registered emails.
  return NextResponse.json(
    {
      ok: true,
      message:
        "Jika email tersebut terdaftar, tautan pemulihan kata sandi telah dikirim. Periksa kotak masuk atau folder spam Anda.",
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
