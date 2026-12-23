import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import { fail, readJson } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { isSameOriginRequest } from "@/src/server/origin";
import { safeAuthNextPath } from "@/src/lib/safe-redirect";
import {
  buildPublicOrigin,
  mapSupabaseAuthError,
  registerInputSchema,
} from "@/src/lib/validation/auth-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";

export const dynamic = "force-dynamic";

const REGISTER_RATE_RULE = {
  bucket: "auth_register",
  limit: 6,
  windowMs: 15 * 60 * 1000,
};

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  if (process.env.NEXT_PUBLIC_ALLOW_SIGNUP === "false") {
    return fail("Pendaftaran akun baru sedang ditutup sementara.", 403);
  }

  const body = await readJson<unknown>(req);
  const parsed = registerInputSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid.", 400);
  }

  const limited = enforceRateLimit(req, REGISTER_RATE_RULE, parsed.data.email);
  if (limited) return limited;

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return fail("Autentikasi Supabase belum dikonfigurasi di server.", 503);
  }

  const origin = buildPublicOrigin(req);
  const nextPath = safeAuthNextPath(parsed.data.nextPath, "/onboarding");
  const emailRedirectTo = `${origin}/auth/callback?intent=signup&next=${encodeURIComponent(nextPath)}`;

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
      },
      emailRedirectTo,
    },
  });

  if (error) {
    const isDuplicate = error.message.toLowerCase().includes("already");
    return fail(mapSupabaseAuthError(error.message, "register"), isDuplicate ? 409 : 400);
  }

  // Supabase returns an obfuscated user with empty identities array for duplicate emails
  // when email confirmations are enabled.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return fail(
      "Alamat email ini sudah terdaftar. Silakan masuk atau gunakan menu lupa kata sandi.",
      409
    );
  }

  if (data.session && data.user) {
    await ensurePersonalWorkspaceForUser({ user: data.user, supabase });
    return NextResponse.json(
      {
        ok: true,
        requiresVerification: false,
        redirectTo: nextPath,
      },
      { status: 201, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      requiresVerification: true,
      message:
        "Akun berhasil dibuat. Kami telah mengirim tautan verifikasi ke email Anda. Silakan buka email tersebut untuk melanjutkan onboarding.",
    },
    { status: 201, headers: { "Cache-Control": "private, no-store" } }
  );
}
