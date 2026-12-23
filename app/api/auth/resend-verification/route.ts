import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import { fail, readJson } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { isSameOriginRequest } from "@/src/server/origin";
import { safeAuthNextPath } from "@/src/lib/safe-redirect";
import {
  buildPublicOrigin,
  resendVerificationInputSchema,
} from "@/src/lib/validation/auth-inputs";

export const dynamic = "force-dynamic";

const RESEND_RATE_RULE = {
  bucket: "auth_resend_verify",
  limit: 3,
  windowMs: 15 * 60 * 1000,
};

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  const parsed = resendVerificationInputSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Alamat email tidak valid.", 400);
  }

  const limited = enforceRateLimit(req, RESEND_RATE_RULE, parsed.data.email);
  if (limited) return limited;

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return fail("Autentikasi Supabase belum dikonfigurasi di server.", 503);
  }

  const origin = buildPublicOrigin(req);
  const nextPath = safeAuthNextPath(parsed.data.nextPath, "/onboarding");
  const emailRedirectTo = `${origin}/auth/callback?intent=signup&next=${encodeURIComponent(nextPath)}`;

  await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo },
  });

  // Neutral response to avoid exposing whether the email is registered or already verified.
  return NextResponse.json(
    {
      ok: true,
      message:
        "Jika email tersebut terdaftar dan belum diverifikasi, tautan verifikasi baru telah dikirim.",
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
