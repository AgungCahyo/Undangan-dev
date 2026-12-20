"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/validation/auth-inputs";

interface LoginFormClientProps {
  initialMode?: "signin" | "signup";
  nextPath: string;
  selectedTemplate?: string;
  isConfigured: boolean;
  allowSignUp: boolean;
  initialError?: string;
}

export function LoginFormClient({
  initialMode = "signin",
  nextPath,
  selectedTemplate,
  isConfigured,
  allowSignUp,
  initialError,
}: LoginFormClientProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);

  const registerNextTarget = selectedTemplate
    ? `/onboarding?template=${encodeURIComponent(selectedTemplate)}`
    : nextPath === "/dashboard"
      ? "/onboarding"
      : nextPath;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !isConfigured) return;

    setError(null);
    setNotice(null);

    if (mode === "signup") {
      if (!allowSignUp) {
        setError("Pendaftaran akun baru sedang ditutup sementara.");
        return;
      }
      if (fullName.trim().length < 2) {
        setError("Nama lengkap minimal 2 karakter.");
        return;
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        setError(`Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`);
        return;
      }
      if (password !== confirmPassword) {
        setError("Konfirmasi kata sandi tidak cocok.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim(),
            password,
            confirmPassword,
            nextPath: registerNextTarget,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          requiresVerification?: boolean;
          redirectTo?: string;
          message?: string;
          error?: string;
        };
        if (!res.ok || !json.ok) {
          throw new Error(json.error || "Gagal mendaftarkan akun.");
        }
        if (json.requiresVerification) {
          setShowResend(true);
          setNotice(
            json.message ??
              "Akun berhasil dibuat. Cek email Anda untuk verifikasi sebelum melanjutkan."
          );
          return;
        }
        router.replace(json.redirectTo ?? registerNextTarget);
        router.refresh();
        return;
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          nextPath,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        redirectTo?: string;
        needsVerification?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        if (json.needsVerification) setShowResend(true);
        throw new Error(json.error || "Email atau kata sandi tidak sesuai.");
      }

      router.replace(json.redirectTo ?? nextPath);
      router.refresh();
    } catch (err) {
      setError(getErrorMessage(err, "Terjadi kendala saat memproses permintaan."));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (resending || !email.trim()) return;
    setResending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          nextPath: registerNextTarget,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal mengirim ulang email verifikasi.");
      setNotice(
        json.message ??
          "Jika email terdaftar dan belum diverifikasi, tautan baru telah dikirim."
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim ulang email verifikasi."));
    } finally {
      setResending(false);
    }
  };

  const submitDisabled =
    loading ||
    !email.trim() ||
    !password ||
    (mode === "signup" && (!fullName.trim() || !confirmPassword));

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md border border-[var(--border)] bg-[var(--bg-elevated)] p-8 md:p-10 space-y-8">
        <header className="space-y-2 text-center">
          <Link
            href="/"
            className="eyebrow inline-block text-[var(--accent)] hover:opacity-80 transition-opacity"
          >
            {BRAND_NAME}
          </Link>
          <h1 className="font-display text-3xl font-light text-[var(--text-primary)]">
            {mode === "signup" ? "Daftar Akun Baru" : "Masuk ke Ruang Kerja"}
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            {mode === "signup"
              ? "Buat akun untuk menyusun draft, mengelola tamu, dan menerbitkan undangan."
              : "Kelola draft undangan, desain Visual Studio, tamu, dan tagihan Anda."}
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
                <label htmlFor="auth-fullname" className="eyebrow block mb-2">
                  Nama Lengkap
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Mis. Nadia Putri"
                  maxLength={100}
                  className="input-editorial"
                  disabled={loading}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="eyebrow block mb-2">
                Email
              </label>
              <input
                id="auth-email"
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
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="auth-password" className="eyebrow !mb-0">
                  Kata Sandi
                </label>
                {mode === "signin" && (
                  <Link
                    href="/forgot-password"
                    className="font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
                  >
                    Lupa kata sandi?
                  </Link>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === "signup" ? MIN_PASSWORD_LENGTH : 1}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "signup"
                    ? `Minimal ${MIN_PASSWORD_LENGTH} karakter (huruf & angka)`
                    : "Masukkan kata sandi"
                }
                className="input-editorial"
                disabled={loading}
              />
            </div>

            {mode === "signup" && allowSignUp && (
              <div>
                <label htmlFor="auth-confirm-password" className="eyebrow block mb-2">
                  Konfirmasi Kata Sandi
                </label>
                <input
                  id="auth-confirm-password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi Anda"
                  className="input-editorial"
                  disabled={loading}
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs font-body text-red-700 bg-red-50 border border-red-200 px-3 py-2"
              >
                {error}
              </p>
            )}

            {notice && (
              <p
                role="status"
                className="text-xs font-body text-[var(--accent)] border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2"
              >
                {notice}
              </p>
            )}

            {showResend && email.trim() && (
              <button
                type="button"
                disabled={resending}
                onClick={() => void handleResendVerification()}
                className="w-full font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
              >
                {resending ? "Mengirim ulang..." : "Kirim ulang email verifikasi"}
              </button>
            )}

            <button
              type="submit"
              disabled={submitDisabled}
              className="btn-editorial-filled w-full"
            >
              {loading
                ? "Memproses..."
                : mode === "signup"
                  ? "Daftar Akun"
                  : "Masuk"}
            </button>

            {allowSignUp && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setShowResend(false);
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
            ← Kembali ke Beranda
          </Link>
          <Link
            href="/i/nadia-dimas"
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Lihat Contoh Undangan →
          </Link>
        </footer>
      </div>
    </main>
  );
}
