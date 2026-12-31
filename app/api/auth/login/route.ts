import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import { fail, readJson } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { isSameOriginRequest } from "@/src/server/origin";
import {
  extractAuthTemplateParam,
  resolvePostAuthTemplateDestination,
  safeAuthNextPath,
} from "@/src/lib/safe-redirect";
import { loginInputSchema, mapSupabaseAuthError } from "@/src/lib/validation/auth-inputs";
import {
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";

export const dynamic = "force-dynamic";

const LOGIN_RATE_RULE = {
  bucket: "auth_login",
  limit: 10,
  windowMs: 15 * 60 * 1000,
};

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  const body = await readJson<unknown>(req);
  const parsed = loginInputSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data masuk tidak valid.", 400);
  }

  const limited = enforceRateLimit(req, LOGIN_RATE_RULE, parsed.data.email);
  if (limited) return limited;

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return fail("Autentikasi Supabase belum dikonfigurasi di server.", 503);
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    const rawMsg = error?.message ?? "Invalid login credentials";
    const needsVerification = rawMsg.toLowerCase().includes("email not confirmed");
    return NextResponse.json(
      {
        error: mapSupabaseAuthError(rawMsg, "login"),
        needsVerification,
      },
      { status: needsVerification ? 403 : 401 }
    );
  }

  // Ensure profile + workspace exist idempotently (recovers partial signups safely).
  const wsRes = await ensurePersonalWorkspaceForUser({ user: data.user, supabase });
  let redirectTo = safeAuthNextPath(parsed.data.nextPath, "/dashboard");
  const templateParam = extractAuthTemplateParam(redirectTo);
  if (templateParam) {
    const invRes = await listUserInvitations(supabase);
    const hasInvitations = invRes.ok && invRes.data.length > 0;
    redirectTo = resolvePostAuthTemplateDestination(redirectTo, hasInvitations);
  } else if (wsRes.ok && redirectTo === "/dashboard") {
    const hasReseller = wsRes.data.some(
      (w) => w.tenantType === "reseller" || w.tenantType === "whitelabel"
    );
    if (hasReseller) {
      const invRes = await listUserInvitations(supabase);
      const hasInvitations = invRes.ok && invRes.data.length > 0;
      if (!hasInvitations) {
        redirectTo = "/business/dashboard";
      }
    }
  }

  return NextResponse.json(
    {
      ok: true,
      redirectTo,
      user: {
        id: data.user.id,
        email: data.user.email ?? parsed.data.email,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
