"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase Auth client configured for PKCE OAuth (`signInWithOAuth`).
 * Stores the short-lived PKCE code verifier cookie so `/auth/callback` can exchange
 * the authorization code server-side into HTTP-only SSR session cookies.
 * Returns null gracefully when Supabase env vars are not configured.
 */
export function createBrowserSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  return createBrowserClient(url, anonKey, {
    auth: {
      flowType: "pkce",
      detectSessionInUrl: false,
      autoRefreshToken: true,
      persistSession: true,
    },
  });
}
