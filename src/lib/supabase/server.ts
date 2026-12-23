import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function isSecureRequestContext(): Promise<boolean> {
  try {
    const h = await headers();
    const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
    if (proto === "https") return true;
    if (proto === "http") return false;
    const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0]?.trim().toLowerCase();
    if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/.test(host)) {
      return false;
    }
  } catch {
    // Fallback to NODE_ENV outside request header contexts.
  }
  return process.env.NODE_ENV === "production";
}

/**
 * Server-side Supabase Auth client reading/writing HTTP-only session cookies.
 * Uses SameSite=None + Secure + Partitioned in HTTPS environments so iframe previews
 * and cross-site auth redirects work cleanly, while allowing plain HTTP on localhost.
 * Returns null when Supabase credentials are not configured.
 */
export async function createServerSupabaseClient(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const [cookieStore, useSecure] = await Promise.all([cookies(), isSecureRequestContext()]);

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, {
              ...options,
              httpOnly: true,
              secure: useSecure,
              sameSite: useSecure ? "none" : "lax",
              ...(useSecure ? { partitioned: true } : {}),
            });
          }
        } catch {
          // Called from a Server Component where mutating cookies is disallowed;
          // proxy.ts / route handlers persist refreshed tokens.
        }
      },
    },
  });
}
