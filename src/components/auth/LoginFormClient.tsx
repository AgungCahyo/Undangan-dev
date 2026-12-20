"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/src/lib/supabase/browser";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";

interface LoginFormClientProps {
  nextPath: string;
  isConfigured: boolean;
  allowSignUp: boolean;
  initialError?: string;
}

export function LoginFormClient({
  nextPath,
  isConfigured,
  allowSignUp,
  initialError,
}: LoginFormClientProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !isConfigured) return;

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Autentikasi Supabase belum dikonfigurasi.");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      if (mode === "signup" && allowSignUp) {
        const origin = window.location.origin;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: fullName.trim() ? { full_name: fullName.trim() } : undefined,
            emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          router.replace(nextPath);
          router.refresh();
          return;
        }
        setNotice("Akun dibuat. Silakan cek email Anda untuk verifikasi sebelum masuk.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        router.replace(nextPath);
        router.refresh();
      }
    } catch (err) {
      setError(getErrorMessage(err, "Gagal masuk. Periksa email dan kata sandi Anda."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md border border-[var(--border)] bg-[var(--bg-elevated)] p-8 md:p-10 space-y-8">
        <header className="space-y-2 text-center">
          <p className="eyebrow">{BRAND_NAME}</p>
          <h1 className="font-display text-3xl font-light text-[var(--text-primary)]">
            {mode === "signup" ? "Buat Akun Undangan" : "Masuk ke Dashboard"}
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Kelola draf undangan, tema, dan publikasi dalam satu ruang kerja.
          </p>
        </header>

        {!isConfigured ? (
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)] p-4 text-sm font-body text-[var(--text-secondary)] space-y-2">
            <p className="font-medium text-[var(--text-primary)]">Supabase belum terhubung</p>
            <p>
              Lengkapi <code className="text-xs">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
              <code className="text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> pada environment
              aplikasi terlebih dahulu.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === "signup" && allowSignUp && (
              <div>
                <label htmlFor="login-fullname" className="eyebrow block mb-2">
                  Nama Lengkap
                </label>
                <input
                  id="login-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Mis. Nadia & Dimas"
                  maxLength={100}
                  className="input-editorial"
                  disabled={loading}
                />
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="eyebrow block mb-2">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="input-editorial"
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="eyebrow block mb-2">
                Kata Sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="input-editorial"
                disabled={loading}
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-body text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                {error}
              </p>
            )}

            {notice && (
              <p className="text-xs font-body text-[var(--accent)] border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !email.trim() || password.length < 6}
              className="btn-editorial-filled w-full"
            >
              {loading
                ? "Memproses..."
                : mode === "signup"
                  ? "Daftar & Lanjutkan"
                  : "Masuk"}
            </button>

            {allowSignUp && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setMode((prev) => (prev === "signin" ? "signup" : "signin"));
                  }}
                  className="font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
                >
                  {mode === "signin"
                    ? "Belum punya akun? Daftar di sini"
                    : "Sudah punya akun? Masuk"}
                </button>
              </div>
            )}
          </form>
        )}

        <footer className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-body text-[var(--text-tertiary)]">
          <Link href="/" className="hover:text-[var(--text-primary)] transition-colors">
            ← Kembali ke Undangan
          </Link>
          <Link href="/i/nadia-dimas" className="hover:text-[var(--text-primary)] transition-colors">
            Lihat Demo Multi-Tenant →
          </Link>
        </footer>
      </div>
    </main>
  );
}
