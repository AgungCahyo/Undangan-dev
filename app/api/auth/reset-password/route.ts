import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import { fail, readJson } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { isSameOriginRequest } from "@/src/server/origin";
import {
  mapSupabaseAuthError,
  resetPasswordInputSchema,
} from "@/src/lib/validation/auth-inputs";

export const dynamic = "force-dynamic";

const RESET_RATE_RULE = {
  bucket: "auth_reset_password",
  limit: 6,
  windowMs: 15 * 60 * 1000,
};

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  const limited = enforceRateLimit(req, RESET_RATE_RULE);
  if (limited) return limited;

  const parsed = resetPasswordInputSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Kata sandi baru tidak valid.", 400);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return fail("Autentikasi Supabase belum dikonfigurasi di server.", 503);
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) {
    return fail(
      "Sesi pemulihan tidak ditemukan atau sudah kedaluwarsa. Silakan minta tautan reset baru.",
      401
    );
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return fail(mapSupabaseAuthError(error.message, "reset"), 400);
  }

  return NextResponse.json(
    {
      ok: true,
      message: "Kata sandi Anda berhasil diperbarui.",
      redirectTo: "/dashboard",
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
