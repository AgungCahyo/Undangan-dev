import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";

export const dynamic = "force-dynamic";

export type SessionRoleKind = "personal" | "reseller" | "admin";

export type PublicSessionResponse =
  | { authenticated: false }
  | { authenticated: true; role: SessionRoleKind };

const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
};

/**
 * Lightweight, read-only session role probe for static/cached public pages.
 * Returns no PII (no email, user id, or tokens) so public headers can adapt
 * their CTA without forcing dynamic SSR on public marketing/catalog routes.
 */
export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json<PublicSessionResponse>(
      { authenticated: false },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json<PublicSessionResponse>(
      { authenticated: false },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("platform_role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.platform_role === "platform_admin") {
    return NextResponse.json<PublicSessionResponse>(
      { authenticated: true, role: "admin" },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspaces(tenant_type)")
    .eq("user_id", user.id);

  const hasResellerWorkspace = Array.isArray(memberships)
    ? memberships.some((row) => {
        const ws = row.workspaces as
          | { tenant_type?: string }
          | Array<{ tenant_type?: string }>
          | null;
        if (Array.isArray(ws)) {
          return ws.some(
            (w) => w.tenant_type === "reseller" || w.tenant_type === "whitelabel"
          );
        }
        return ws?.tenant_type === "reseller" || ws?.tenant_type === "whitelabel";
      })
    : false;

  return NextResponse.json<PublicSessionResponse>(
    {
      authenticated: true,
      role: hasResellerWorkspace ? "reseller" : "personal",
    },
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
}
