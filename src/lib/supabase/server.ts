import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-side Supabase Auth client reading/writing HTTP-only session cookies.
 * Uses SameSite=None + Secure in HTTPS environments so iframe previews work cleanly.
 * Returns null when Supabase credentials are not configured.
 */
export async function createServerSupabaseClient(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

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
              secure: isProd,
              sameSite: isProd ? "none" : "lax",
              ...(isProd ? { partitioned: true } : {}),
            });
          }
        } catch {
          // Called from a Server Component where mutating cookies is disallowed;
          // middleware / route handlers handle refreshes.
        }
      },
    },
  });
}
