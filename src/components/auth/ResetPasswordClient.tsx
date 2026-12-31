"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { KalaNikahMark } from "@/src/components/brand/KalaNikahMark";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/validation/auth-inputs";
import { InlineFeedback } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { PasswordStrengthChecklist } from "./PasswordStrengthChecklist";

interface ResetPasswordClientProps {
  hasSession: boolean;
  isConfigured: boolean;
  initialError?: string;
}

export function ResetPasswordClient({
  hasSession,
  isConfigured,
  initialError,
}: ResetPasswordClientProps) {
  const router = useRouter();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  // Handle legacy hash-fragment recovery errors cleanly if Supabase sends them.
  useEffect(() => {
    if (typeof window === "undefined" || !window.location.hash) return;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (hashParams.get("error") || hashParams.get("error_code")) {
      const timer = window.setTimeout(() => {
        setError(
          "Tautan reset kata sandi tidak valid, sudah digunakan, atau sudah kedaluwarsa. Silakan minta tautan baru."
        );
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const confirmMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !hasSession) return;

    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`);
      return;
    }
    if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError("Kata sandi harus mengandung minimal 1 huruf dan 1 angka.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal memperbarui kata sandi.");
      }
      setDone(true);
      toast.success("Kata sandi Anda berhasil diperbarui.");
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memperbarui kata sandi."));
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Proceed to login even if logout request fails transiently.
    }
    router.replace("/login");
    router.refresh();
  };

  return (
    <main className="kn-workspace min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center px-4 sm:px-6 py-10 sm:py-16">
      <div className="ws-card w-full max-w-md p-6 sm:p-9 space-y-6">
        <header className="space-y-2 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-body text-xl font-semibold tracking-tight text-[var(--text-primary)] hover:text-[var(--accent)]"
          >
            <KalaNikahMark size={28} />
            <span>{BRAND_NAME}</span>
          </Link>
          <h1 className="font-body text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Atur Ulang Kata Sandi
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Buat kata sandi baru minimal {MIN_PASSWORD_LENGTH} karakter dengan kombinasi huruf dan
            angka.
          </p>
        </header>

        {!isConfigured ? (
          <InlineFeedback
            kind="warning"
            message="Supabase belum dikonfigurasi pada environment aplikasi ini."
          />
        ) : done ? (
          <div className="space-y-4">
            <InlineFeedback
              kind="success"
              message="Kata sandi Anda berhasil diperbarui. Anda dapat langsung melanjutkan ke dashboard atau kembali masuk dengan kata sandi baru."
            />
            <button
              type="button"
              onClick={() => {
                router.replace("/dashboard");
                router.refresh();
              }}
              className="ws-btn-primary w-full min-h-[44px] inline-flex items-center justify-center"
            >
              Lanjut ke Dashboard
            </button>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleBackToLogin()}
              className="ws-btn-secondary w-full min-h-[44px] inline-flex items-center justify-center"
            >
              {signingOut ? "Mengalihkan..." : "Masuk Ulang dengan Kata Sandi Baru"}
            </button>
          </div>
        ) : !hasSession ? (
          <div className="space-y-5">
            <InlineFeedback
              kind="error"
              message={
                error ??
                "Tautan reset kata sandi tidak valid, sudah digunakan, atau sudah kedaluwarsa. Silakan ajukan permintaan reset baru."
              }
            />
            <Link
              href="/forgot-password"
              className="ws-btn-primary inline-flex items-center justify-center w-full min-h-[44px]"
            >
              Minta Tautan Reset Baru
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reset-password" className="font-body text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
                  className="ws-input !text-base sm:!text-sm min-h-[44px] pr-11"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-0 top-0 h-full px-3 flex items-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              <PasswordStrengthChecklist password={password} />
            </div>

            <div>
              <label htmlFor="reset-confirm" className="font-body text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                Konfirmasi Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  id="reset-confirm"
                  type={showConfirm ? "text" : "password"}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  aria-invalid={confirmMismatch}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="ws-input !text-base sm:!text-sm min-h-[44px] pr-11"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={
                    showConfirm
                      ? "Sembunyikan konfirmasi kata sandi"
                      : "Tampilkan konfirmasi kata sandi"
                  }
                  className="absolute right-0 top-0 h-full px-3 flex items-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                >
                  {showConfirm ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              {confirmMismatch ? (
                <p className="mt-1 font-body text-xs text-[var(--status-error)]">
                  Konfirmasi kata sandi belum cocok.
                </p>
              ) : null}
            </div>

            {error ? <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} /> : null}

            <button
              type="submit"
              disabled={loading || !password || !confirmPassword || confirmMismatch}
              className="ws-btn-primary w-full min-h-[44px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                "Simpan Kata Sandi Baru"
              )}
            </button>
          </form>
        )}

        <footer className="pt-4 border-t border-[var(--border-subtle)] text-center text-xs font-body text-[var(--text-tertiary)]">
          <Link href="/login" className="hover:text-[var(--text-primary)] underline underline-offset-4">
            Kembali ke halaman masuk
          </Link>
        </footer>
      </div>
    </main>
  );
}
