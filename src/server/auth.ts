import "server-only";

import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import { fail } from "./http";

export type WorkspaceRole = "owner" | "editor" | "moderator" | "viewer";
export type PlatformRole = "user" | "support" | "platform_admin";

export interface AuthContext {
  user: User;
  supabase: SupabaseClient;
}

/**
 * Verifies the active Supabase Auth user on the server via `getUser()`.
 * Never trusts client-provided user IDs or unverified `getSession()` data.
 */
export async function getAuthenticatedUser(): Promise<AuthContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { user: data.user, supabase };
}

/** Requires a verified signed-in user for protected multi-tenant routes. */
export async function requireUser(): Promise<
  { ctx: AuthContext; res: null } | { ctx: null; res: NextResponse }
> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ctx: null, res: fail("Autentikasi belum dikonfigurasi di server.", 500) };
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { ctx: null, res: fail("Silakan masuk terlebih dahulu.", 401) };
  }
  return { ctx: { user: data.user, supabase }, res: null };
}

/**
 * Verifies the signed-in user holds one of `allowedRoles` on the workspace
 * owning `invitationId`. Always enforces checks using RLS-backed queries.
 */
export async function requireWorkspaceRole(
  invitationId: string,
  allowedRoles: readonly WorkspaceRole[]
): Promise<
  | { ctx: AuthContext; workspaceId: string; role: WorkspaceRole; res: null }
  | { ctx: null; workspaceId: null; role: null; res: NextResponse }
> {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) {
    return { ctx: null, workspaceId: null, role: null, res: auth.res };
  }

  const { data: inv, error: invErr } = await auth.ctx.supabase
    .from("invitations")
    .select("id, workspace_id")
    .eq("id", invitationId)
    .maybeSingle();

  if (invErr || !inv) {
    return { ctx: null, workspaceId: null, role: null, res: fail("Undangan tidak ditemukan.", 404) };
  }

  const { data: membership, error: memErr } = await auth.ctx.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", inv.workspace_id)
    .eq("user_id", auth.ctx.user.id)
    .maybeSingle();

  const role = membership?.role as WorkspaceRole | undefined;
  if (memErr || !role || !allowedRoles.includes(role)) {
    return {
      ctx: null,
      workspaceId: null,
      role: null,
      res: fail("Anda tidak memiliki akses ke undangan ini.", 403),
    };
  }

  return { ctx: auth.ctx, workspaceId: inv.workspace_id as string, role, res: null };
}

/** Verifies the signed-in user has `platform_admin` role in `profiles`. */
export async function requirePlatformAdmin(): Promise<
  { ctx: AuthContext; res: null } | { ctx: null; res: NextResponse }
> {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth;

  const { data: profile, error } = await auth.ctx.supabase
    .from("profiles")
    .select("platform_role")
    .eq("id", auth.ctx.user.id)
    .maybeSingle();

  if (error || profile?.platform_role !== "platform_admin") {
    return { ctx: null, res: fail("Akses ditolak.", 403) };
  }
  return auth;
}
