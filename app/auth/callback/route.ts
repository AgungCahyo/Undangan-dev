import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import {
  extractAuthTemplateParam,
  resolvePostAuthTemplateDestination,
  safeAuthNextPath,
} from "@/src/lib/safe-redirect";
import { buildPublicOrigin } from "@/src/lib/validation/auth-inputs";
import {
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";

export const dynamic = "force-dynamic";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>(["signup", "email", "recovery", "email_change"]);

function mapCallbackErrorCode(rawError: string, rawDescription: string): string {
  const combined = `${rawError} ${rawDescription}`.toLowerCase();
  if (combined.includes("access_denied") || combined.includes("cancel")) {
    return "oauth_cancelled";
  }
  if (combined.includes("provider is not enabled") || combined.includes("unsupported provider")) {
    return "oauth_provider_disabled";
  }
  if (
    combined.includes("identity_already_exists") ||
    combined.includes("manual linking") ||
    combined.includes("already exists") ||
    combined.includes("already registered") ||
    combined.includes("different provider")
  ) {
    return "oauth_account_conflict";
  }
  if (
    combined.includes("code verifier") ||
    combined.includes("pkce") ||
    combined.includes("flow state") ||
    combined.includes("invalid_grant")
  ) {
    return "oauth_pkce_expired";
  }
  return "auth_callback_failed";
}

function redirectNoStore(url: URL): NextResponse {
  const res = NextResponse.redirect(url);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const publicOrigin = buildPublicOrigin(req);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const rawType = url.searchParams.get("type") as EmailOtpType | null;
  const rawNext = url.searchParams.get("next");
  const rawError = url.searchParams.get("error") ?? "";
  const rawErrorDescription = url.searchParams.get("error_description") ?? "";
  const intent = url.searchParams.get("intent");

  const isRecovery = rawType === "recovery" || Boolean(rawNext?.startsWith("/reset-password"));
  const fallbackNext = isRecovery
    ? "/reset-password"
    : intent === "signup"
      ? "/onboarding"
      : "/dashboard";
  const nextPath = safeAuthNextPath(rawNext, fallbackNext);

  if (rawError) {
    if (isRecovery) {
      return redirectNoStore(new URL("/reset-password?error=invalid_or_expired", publicOrigin));
    }
    const errCode = mapCallbackErrorCode(rawError, rawErrorDescription);
    return redirectNoStore(new URL(`/login?error=${errCode}`, publicOrigin));
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return redirectNoStore(new URL("/login?error=auth_not_configured", publicOrigin));
  }

  let verified = false;
  let errorCode = "auth_callback_failed";

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      verified = true;
    } else {
      errorCode = mapCallbackErrorCode(error.code ?? "", error.message ?? "");
    }
  } else if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: rawType,
      token_hash: tokenHash,
    });
    if (!error) {
      verified = true;
    } else {
      errorCode = mapCallbackErrorCode(error.code ?? "", error.message ?? "");
    }
  }

  if (!verified) {
    const errorTarget = isRecovery
      ? "/reset-password?error=invalid_or_expired"
      : `/login?error=${errorCode}`;
    return redirectNoStore(new URL(errorTarget, publicOrigin));
  }

  let destination = nextPath;

  if (!isRecovery) {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      const wsRes = await ensurePersonalWorkspaceForUser({ user: data.user, supabase });

      // Prevent returning users (e.g. Google login from /register or default /onboarding)
      // from being forced back into onboarding when they already own invitations,
      // and ensure new users arriving with `?template=` always land on `/onboarding`.
      const templateParam = extractAuthTemplateParam(nextPath);
      if (wsRes.ok && templateParam) {
        const invRes = await listUserInvitations(supabase);
        const hasInvitations = invRes.ok && invRes.data.length > 0;
        destination = resolvePostAuthTemplateDestination(nextPath, hasInvitations);
      } else if (wsRes.ok && (!rawNext || rawNext === "/onboarding" || rawNext.startsWith("/onboarding?"))) {
        const invRes = await listUserInvitations(supabase);
        const hasInvitations = invRes.ok && invRes.data.length > 0;
        const hasReseller = wsRes.data.some(
          (w) => w.tenantType === "reseller" || w.tenantType === "whitelabel"
        );
        if (hasInvitations) {
          destination = "/dashboard";
        } else if (!rawNext && hasReseller) {
          destination = "/business/dashboard";
        } else if (!rawNext && !hasInvitations) {
          destination = "/onboarding";
        }
      }
    }
  }

  return redirectNoStore(new URL(destination, publicOrigin));
}
