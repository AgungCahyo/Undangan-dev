"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, Minus } from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/validation/auth-inputs";
import { InlineFeedback } from "@/src/components/ui/primitives";

interface LoginFormClientProps {
  initialMode?: "signin" | "signup";
  nextPath: string;
  selectedTemplate?: string;
  isConfigured: boolean;
  allowSignUp: boolean;
  initialError?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function PasswordStrengthChecklist({ password }: { password: string }) {
  const checks = useMemo(
    () => [
      { ok: password.length >= MIN_PASSWORD_LENGTH, label: `Minimal ${MIN_PASSWORD_LENGTH} karakter` },
      { ok: /[a-zA-Z]/.test(password), label: "Mengandung huruf" },
      { ok: /\d/.test(password), label: "Mengandung angka" },
    ],
    [password]
  );

  const score = checks.filter((c) => c.ok).length;
  const strengthLabel =
    score === 0 ? "Belum diisi" : score === 1 ? "Lemah" : score === 2 ? "Cukup" : "Kuat";
  const barColor =
    score === 3
      ? "bg-[var(--status-success)]"
      : score === 2
        ? "bg-[var(--status-warning)]"
        : score === 1
          ? "bg-[var(--status-error)]"
          : "bg-[var(--border)]";

  return (
    <div className="mt-2.5 space-y-2" aria-live="polite">
      <div className="flex items-center justify-between gap-2 text-[11px] font-body text-[var(--text-tertiary)]">
        <span>Kekuatan kata sandi</span>
        <span
          className={
            score === 3
              ? "text-[var(--status-success)] font-medium"
              : score === 2
                ? "text-[var(--status-warning)] font-medium"
                : score === 1
                  ? "text-[var(--status-error)] font-medium"
                  : ""
          }
        >
          {strengthLabel}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <div
            key={step}
            className={`h-1 transition-colors ${score >= step ? barColor : "bg-[var(--border-subtle)]"}`}
          />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-1 pt-0.5">
        {checks.map((c) => (
          <li
            key={c.label}
            className={`flex items-center gap-1.5 text-[11px] font-body ${
              c.ok ? "text-[var(--status-success)]" : "text-[var(--text-tertiary)]"
            }`}
          >
            {c.ok ? (
              <Check size={12} aria-hidden="true" className="shrink-0" />
            ) : (
              <Minus size={12} aria-hidden="true" className="shrink-0 opacity-60" />
            )}
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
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
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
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

  const emailInvalid = emailTouched && email.trim().length > 0 && !EMAIL_RE.test(email.trim());
  const confirmMismatch =
    mode === "signup" && confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !isConfigured) return;

    setError(null);
    setNotice(null);

    if (!EMAIL_RE.test(email.trim())) {
      setEmailTouched(true);
      setError("Format alamat email belum valid.");
      return;
    }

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
              "Akun berhasil dibuat. Periksa kotak masuk atau folder spam email Anda untuk verifikasi sebelum melanjutkan."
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
    emailInvalid ||
    confirmMismatch ||
    (mode === "signup" && (!fullName.trim() || !confirmPassword));

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
      <div className="w-full max-w-md border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-9 space-y-6">
        <header className="space-y-2 text-center">
          <Link
            href="/"
            className="font-display text-2xl font-light text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors inline-block"
          >
            {BRAND_NAME}
          </Link>
          <h1 className="font-display text-3xl font-light text-[var(--text-primary)]">
            {mode === "signup" ? "Daftar Akun Baru" : "Masuk ke Ruang Kerja"}
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            {mode === "signup"
              ? "Cukup isi nama, email, dan kata sandi untuk mulai menyusun draft undangan."
              : "Kelola draft undangan, desain Visual Studio, tamu, dan tagihan Anda."}
          </p>
        </header>

        {selectedTemplate ? (
          <InlineFeedback
            kind="info"
            message={`Template "${selectedTemplate.replace(/-/g, " ")}" tersimpan dan akan siap dipakai setelah Anda ${
              mode === "signup" ? "selesai mendaftar" : "masuk"
            }.`}
          />
        ) : null}

        {allowSignUp ? (
          <div
            role="tablist"
            aria-label="Mode autentikasi"
            className="grid grid-cols-2 border border-[var(--border)] bg-[var(--bg-primary)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => {
                setError(null);
                setNotice(null);
                setShowResend(false);
                setMode("signin");
              }}
              className={`min-h-[40px] font-body text-xs font-medium transition-colors ${
                mode === "signin"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => {
                setError(null);
                setNotice(null);
                setShowResend(false);
                setMode("signup");
              }}
              className={`min-h-[40px] font-body text-xs font-medium border-l border-[var(--border)] transition-colors ${
                mode === "signup"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Daftar Gratis
            </button>
          </div>
        ) : null}

        {!isConfigured ? (
          <InlineFeedback
            kind="warning"
            message="Autentikasi Supabase belum terhubung pada environment ini. Lengkapi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY terlebih dahulu."
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === "signup" && allowSignUp && (
              <div>
                <label htmlFor="auth-fullname" className="eyebrow block mb-1.5">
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
                  className="input-box"
                  disabled={loading}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="eyebrow block mb-1.5">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                aria-invalid={emailInvalid}
                aria-describedby={emailInvalid ? "auth-email-error" : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                placeholder="nama@email.com"
                className="input-box"
                disabled={loading}
              />
              {emailInvalid ? (
                <p id="auth-email-error" className="mt-1 font-body text-xs text-[var(--status-error)]">
                  Masukkan alamat email yang valid (contoh: nama@domain.com).
                </p>
              ) : null}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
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
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === "signup" ? MIN_PASSWORD_LENGTH : 1}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "signup"
                      ? `Minimal ${MIN_PASSWORD_LENGTH} karakter`
                      : "Masukkan kata sandi"
                  }
                  className="input-box pr-11"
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
              {mode === "signup" ? <PasswordStrengthChecklist password={password} /> : null}
            </div>

            {mode === "signup" && allowSignUp && (
              <div>
                <label htmlFor="auth-confirm-password" className="eyebrow block mb-1.5">
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    aria-invalid={confirmMismatch}
                    aria-describedby={confirmMismatch ? "auth-confirm-error" : undefined}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi Anda"
                    className="input-box pr-11"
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
                  <p id="auth-confirm-error" className="mt-1 font-body text-xs text-[var(--status-error)]">
                    Konfirmasi kata sandi belum cocok.
                  </p>
                ) : null}
              </div>
            )}

            {error ? <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} /> : null}

            {notice ? (
              <InlineFeedback
                kind="success"
                message={notice}
                action={
                  showResend && email.trim() ? (
                    <button
                      type="button"
                      disabled={resending}
                      onClick={() => void handleResendVerification()}
                      className="font-body text-xs font-medium underline underline-offset-4 hover:opacity-80 disabled:opacity-50"
                    >
                      {resending ? "Mengirim ulang..." : "Kirim ulang email verifikasi"}
                    </button>
                  ) : undefined
                }
              />
            ) : null}

            {!notice && showResend && email.trim() ? (
              <button
                type="button"
                disabled={resending}
                onClick={() => void handleResendVerification()}
                className="w-full btn-editorial-sm min-h-[40px]"
              >
                {resending ? "Mengirim ulang..." : "Kirim ulang email verifikasi"}
              </button>
            ) : null}

            <button
              type="submit"
              disabled={submitDisabled}
              className="btn-editorial-filled w-full min-h-[44px]"
            >
              {loading
                ? "Memproses..."
                : mode === "signup"
                  ? "Daftar Akun"
                  : "Masuk"}
            </button>
          </form>
        )}

        <footer className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs font-body text-[var(--text-tertiary)]">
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
