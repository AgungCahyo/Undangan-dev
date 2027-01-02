"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { KalaNikahMark } from "@/src/components/brand/KalaNikahMark";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/validation/auth-inputs";
import { InlineFeedback } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { GoogleOAuthButton } from "./GoogleOAuthButton";
import { PasswordStrengthChecklist } from "./PasswordStrengthChecklist";

interface LoginFormClientProps {
  initialMode?: "signin" | "signup";
  nextPath: string;
  selectedTemplate?: string;
  isConfigured: boolean;
  allowSignUp: boolean;
  initialError?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginFormClient({
  initialMode = "signin",
  nextPath,
  selectedTemplate,
  isConfigured,
  allowSignUp,
  initialError,
}: LoginFormClientProps) {
  const router = useRouter();
  const toast = useToast();
  const mode: "signin" | "signup" = initialMode === "signup" && allowSignUp ? "signup" : "signin";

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
    : nextPath;

  const loginHref = selectedTemplate
    ? `/login?template=${encodeURIComponent(selectedTemplate)}`
    : nextPath && nextPath !== "/dashboard" && nextPath !== "/onboarding"
      ? `/login?next=${encodeURIComponent(nextPath)}`
      : "/login";

  const registerHref = selectedTemplate
    ? `/register?template=${encodeURIComponent(selectedTemplate)}`
    : nextPath && nextPath !== "/dashboard" && nextPath !== "/onboarding"
      ? `/register?next=${encodeURIComponent(nextPath)}`
      : "/register";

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
      if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
        setError("Kata sandi harus mengandung minimal 1 huruf dan 1 angka.");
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
          const msg =
            json.message ??
            "Akun berhasil dibuat. Periksa kotak masuk atau folder spam email Anda untuk verifikasi sebelum masuk.";
          setNotice(msg);
          toast.success("Tautan verifikasi telah dikirim ke email Anda.");
          return;
        }
        toast.success("Akun siap digunakan. Membuka halaman Anda...");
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

      toast.success("Berhasil masuk. Mengalihkan ke dashboard...");
      router.replace(json.redirectTo ?? nextPath);
      router.refresh();
    } catch (err) {
      const msg = getErrorMessage(err, "Terjadi kendala saat memproses permintaan.");
      setError(msg);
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
      const msg =
        json.message ??
        "Jika email terdaftar dan belum diverifikasi, tautan baru telah dikirim.";
      setNotice(msg);
      toast.info("Permintaan kirim ulang verifikasi telah diproses.");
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
    <main className="kn-editorial kn-paper-grain min-h-screen bg-[var(--ed-canvas)] text-[var(--ed-ink)] grid lg:grid-cols-12">
      {/* Atelier visual panel (desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative flex-col justify-between overflow-hidden bg-[var(--ed-forest)] text-[#fdf8f1] p-10 xl:p-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/wedding/editorial-gold/cover.webp"
          alt="Inspirasi fotografi pernikahan KalaNikah"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#193229] via-[#193229]/55 to-[#193229]/75"
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-display text-2xl font-medium tracking-[-0.02em] text-[#fdf8f1] hover:opacity-85 transition-opacity"
          >
            <KalaNikahMark size={30} variant="light" />
            <span>{BRAND_NAME}</span>
          </Link>
          <span className="font-body text-xs tracking-[0.08em] uppercase text-[#e8c67c]">
            Studio Undangan
          </span>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/templates/letter-wax-seal.webp"
            alt=""
            aria-hidden="true"
            width={56}
            height={56}
            className="w-12 h-12 object-contain -rotate-12 opacity-95"
          />
          <h2 className="font-display text-4xl xl:text-5xl font-medium leading-[1.06] tracking-[-0.025em] text-[#fdf8f1]">
            Dirangkai dengan rasa{" "}
            <em className="italic font-normal text-[#f2d28b]">hangat</em> seperti surat cetak
            pilihan.
          </h2>
          <p className="font-body text-sm text-[#e1e8e3] leading-relaxed">
            Susun cerita, galeri foto, jadwal acara, dan daftar tamu dalam satu ruang yang nyaman,
            tanpa biaya sebelum undangan siap ditayangkan.
          </p>
          <div className="grid grid-cols-3 gap-4 border-t border-white/20 pt-5 font-body text-xs text-[#c2d0c7]">
            <div>
              <p className="font-display text-2xl text-[#fdf8f1]">Gratis</p>
              <p className="mt-0.5">Susun draft</p>
            </div>
            <div>
              <p className="font-display text-2xl text-[#fdf8f1]">12 bln</p>
              <p className="mt-0.5">Masa aktif</p>
            </div>
            <div>
              <p className="font-display text-2xl text-[#fdf8f1]">15 tema</p>
              <p className="mt-0.5">Bebas ganti</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Form canvas */}
      <div className="lg:col-span-7 xl:col-span-6 flex items-center justify-center px-4 sm:px-8 py-8 sm:py-16">
        <div className="w-full max-w-md space-y-5 sm:space-y-7">
          {/* 1. Identity + 2. Title & short description */}
          <header className="space-y-2 text-center lg:text-left">
            <Link
              href="/"
              className="lg:hidden inline-flex items-center gap-2.5 min-h-[44px] font-display text-2xl font-medium tracking-[-0.02em] text-[var(--ed-ink)] hover:text-[var(--ed-primary)] transition-colors"
            >
              <KalaNikahMark size={28} />
              <span>{BRAND_NAME}</span>
            </Link>
            <p className="hidden lg:block text-xs font-medium text-[var(--accent-text)]">
              {mode === "signup" ? "Mulai Gratis" : "Akses Akun"}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--ws-text)] leading-tight">
              {mode === "signup" ? "Buat Akun Baru" : "Selamat Datang Kembali"}
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
              {mode === "signup"
                ? "Daftar gratis untuk mulai menyusun dan menyimpan draft undangan pernikahan Anda."
                : "Masuk untuk melanjutkan pengelolaan undangan Anda."}
            </p>
          </header>

        {selectedTemplate ? (
          <InlineFeedback
            kind="info"
            message={`Desain "${selectedTemplate.replace(/-/g, " ")}" sudah dipilih dan siap dipakai setelah Anda ${
              mode === "signup" ? "selesai mendaftar" : "masuk"
            }.`}
          />
        ) : null}

        {!isConfigured ? (
          <InlineFeedback
            kind="warning"
            message="Autentikasi Supabase belum terhubung pada environment ini. Lengkapi konfigurasi server sebelum masuk atau mendaftar."
          />
        ) : (
          <div className="space-y-5">
            {/* 3. Google OAuth button */}
            <GoogleOAuthButton
              mode={mode}
              nextPath={mode === "signup" ? registerNextTarget : nextPath}
              disabled={loading}
              onError={(msg) => {
                setNotice(null);
                setError(msg);
              }}
            />

            {/* 4. Visual divider */}
            <div className="relative flex items-center" role="separator" aria-label="atau">
              <div className="flex-1 border-t border-[var(--border-subtle)]" />
              <span className="px-3 font-body text-xs text-[var(--text-tertiary)] uppercase tracking-[0.08em] whitespace-nowrap">
                {mode === "signup" ? "atau daftar dengan email" : "atau masuk dengan email"}
              </span>
              <div className="flex-1 border-t border-[var(--border-subtle)]" />
            </div>

            {/* 5. Email & Password form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === "signup" && allowSignUp && (
                <div>
                  <label htmlFor="auth-fullname" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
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
                    className="ws-input min-h-[44px] !text-base sm:!text-sm"
                    disabled={loading}
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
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
                  className="ws-input min-h-[44px] !text-base sm:!text-sm"
                  disabled={loading}
                />
                {emailInvalid ? (
                  <p id="auth-email-error" className="mt-1 font-body text-xs text-[var(--status-error)]">
                    Masukkan alamat email yang valid (contoh: nama@domain.com).
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                  Kata Sandi
                </label>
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
                    className="ws-input min-h-[44px] !text-base sm:!text-sm pr-12"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="absolute right-0 top-0 h-full min-w-[44px] px-3 flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]"
                  >
                    {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </button>
                </div>
                {mode === "signup" ? <PasswordStrengthChecklist password={password} /> : null}
              </div>

              {mode === "signup" && allowSignUp && (
                <div>
                  <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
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
                      className="ws-input min-h-[44px] !text-base sm:!text-sm pr-12"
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
                      className="absolute right-0 top-0 h-full min-w-[44px] px-3 flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]"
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

              {/* 6. Forgot password link & quiet session note */}
              {mode === "signin" ? (
                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <span className="font-body text-xs text-[var(--text-tertiary)]">
                    Sesi tersimpan aman otomatis
                  </span>
                  <Link
                    href="/forgot-password"
                    className="inline-flex items-center min-h-[44px] sm:min-h-[32px] font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
                  >
                    Lupa kata sandi?
                  </Link>
                </div>
              ) : (
                <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed pt-0.5">
                  Akun baru dibuat sebagai akun Personal. Pengajuan program Reseller dapat dilakukan
                  terpisah setelah masuk melalui menu Program Reseller.
                </p>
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
                        className="inline-flex items-center min-h-[44px] sm:min-h-0 font-body text-xs font-medium underline underline-offset-4 hover:opacity-80 disabled:opacity-50"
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
                  className="ws-btn-secondary w-full !min-h-[44px]"
                >
                  {resending ? "Mengirim ulang..." : "Kirim ulang email verifikasi"}
                </button>
              ) : null}

              {/* 7. Submit button */}
              <button
                type="submit"
                disabled={submitDisabled}
                className="ws-btn-primary w-full !min-h-[44px] inline-flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    <span>{mode === "signup" ? "Mendaftarkan..." : "Memproses..."}</span>
                  </>
                ) : mode === "signup" ? (
                  "Daftar Akun"
                ) : (
                  "Masuk"
                )}
              </button>
            </form>

            {/* 8. Register / Login switch link */}
            {allowSignUp ? (
              <p className="text-center font-body text-sm text-[var(--text-secondary)]">
                {mode === "signup" ? (
                  <>
                    Sudah punya akun?{" "}
                    <Link
                      href={loginHref}
                      className="inline-flex items-center min-h-[44px] sm:min-h-0 font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
                    >
                      Masuk di sini
                    </Link>
                  </>
                ) : (
                  <>
                    Belum punya akun?{" "}
                    <Link
                      href={registerHref}
                      className="inline-flex items-center min-h-[44px] sm:min-h-0 font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
                    >
                      Daftar gratis
                    </Link>
                  </>
                )}
              </p>
            ) : null}
          </div>
        )}

        <footer className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs font-body text-[var(--text-tertiary)]">
          <Link href="/" className="inline-flex items-center min-h-[44px] sm:min-h-0 hover:text-[var(--text-primary)] transition-colors">
            ← Beranda
          </Link>
          <Link
            href="/i/nadia-dimas"
            className="inline-flex items-center min-h-[44px] sm:min-h-0 hover:text-[var(--text-primary)] transition-colors"
          >
            Lihat Contoh Undangan →
          </Link>
          </footer>
        </div>
      </div>
    </main>
  );
}
