import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import { safeRedirectPath } from "@/src/lib/safe-redirect";
import { buildPublicOrigin } from "@/src/lib/validation/auth-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";

export const dynamic = "force-dynamic";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>(["signup", "email", "recovery", "email_change"]);

export async function GET(req: Request) {
  const url = new URL(req.url);
  const publicOrigin = buildPublicOrigin(req);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const rawType = url.searchParams.get("type") as EmailOtpType | null;
  const nextPath = safeRedirectPath(
    url.searchParams.get("next"),
    rawType === "recovery" ? "/reset-password" : "/onboarding"
  );

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(new URL("/login?error=auth_callback_failed", publicOrigin));
  }

  let verified = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verified = !error;
  } else if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: rawType,
      token_hash: tokenHash,
    });
    verified = !error;
  }

  if (!verified) {
    const errorTarget =
      rawType === "recovery" || nextPath.startsWith("/reset-password")
        ? "/reset-password?error=invalid_or_expired"
        : "/login?error=auth_callback_failed";
    return NextResponse.redirect(new URL(errorTarget, publicOrigin));
  }

  if (rawType !== "recovery" && !nextPath.startsWith("/reset-password")) {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await ensurePersonalWorkspaceForUser({ user: data.user, supabase });
    }
  }

  return NextResponse.redirect(new URL(nextPath, publicOrigin));
}
