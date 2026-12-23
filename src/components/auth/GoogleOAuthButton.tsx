"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/src/lib/supabase/browser";
import { safeAuthNextPath } from "@/src/lib/safe-redirect";
import { mapSupabaseAuthError } from "@/src/lib/validation/auth-inputs";
import { useToast } from "@/src/components/ui/Toast";

interface GoogleOAuthButtonProps {
  mode: "signin" | "signup";
  nextPath: string;
  disabled?: boolean;
  onError?: (message: string) => void;
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

/**
 * Triggers Supabase Auth's official PKCE Google OAuth flow.
 * Never stores tokens manually in localStorage or exposes secrets client-side.
 */
export function GoogleOAuthButton({
  mode,
  nextPath,
  disabled = false,
  onError,
}: GoogleOAuthButtonProps) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  const label = mode === "signup" ? "Daftar dengan Google" : "Lanjutkan dengan Google";

  const handleGoogleSignIn = async () => {
    if (loading || disabled) return;
    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        const msg = "Autentikasi Supabase belum dikonfigurasi pada environment ini.";
        onError?.(msg);
        toast.error(msg);
        setLoading(false);
        return;
      }

      const fallback = mode === "signup" ? "/onboarding" : "/dashboard";
      const safeNext = safeAuthNextPath(nextPath, fallback);
      const intent = mode === "signup" ? "signup" : "signin";
      const redirectTo = `${window.location.origin}/auth/callback?intent=${intent}&next=${encodeURIComponent(safeNext)}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) {
        const msg = mapSupabaseAuthError(error.message, "oauth");
        onError?.(msg);
        toast.error(msg);
        setLoading(false);
      }
      // On success, the browser redirects to Google's consent screen.
    } catch {
      const msg = "Gagal memulai proses masuk dengan Google. Silakan coba kembali.";
      onError?.(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleGoogleSignIn()}
      disabled={disabled || loading}
      aria-busy={loading}
      className="w-full min-h-[44px] px-4 py-2.5 border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-body text-sm font-medium inline-flex items-center justify-center gap-3 hover:border-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
      ) : (
        <GoogleMark />
      )}
      <span>{loading ? "Menghubungkan ke Google..." : label}</span>
    </button>
  );
}
