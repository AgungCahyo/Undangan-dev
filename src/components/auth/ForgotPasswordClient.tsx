"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { KalaNikahMark } from "@/src/components/brand/KalaNikahMark";
import { InlineFeedback } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordClient({ isConfigured }: { isConfigured: boolean }) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const emailInvalid = touched && email.trim().length > 0 && !EMAIL_RE.test(email.trim());

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !isConfigured) return;

    if (!EMAIL_RE.test(email.trim())) {
      setTouched(true);
      setError("Format alamat email belum valid.");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Permintaan pemulihan belum dapat diproses.");
      }
      const msg =
        json.message ??
        "Jika email tersebut terdaftar, tautan pemulihan kata sandi telah dikirim. Periksa kotak masuk maupun folder spam Anda.";
      setNotice(msg);
      toast.success("Permintaan reset kata sandi telah dikirim.");
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim tautan pemulihan kata sandi."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="kn-workspace min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] grid lg:grid-cols-12">
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative flex-col justify-between overflow-hidden bg-[var(--surface-ink)] text-[var(--surface-ink-fg)] p-10 xl:p-14 border-r border-[var(--surface-ink-border)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/wedding/minimal-ivory/cover.webp"
          alt="KalaNikah Studio Undangan Pernikahan"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[var(--surface-ink)] via-[var(--surface-ink)]/60 to-[var(--surface-ink)]/70"
        />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-body text-xl font-semibold tracking-tight text-[var(--surface-ink-fg)] hover:opacity-85 transition-opacity"
          >
            <KalaNikahMark size={28} variant="light" />
            <span>{BRAND_NAME}</span>
          </Link>
          <span className="font-body text-xs tracking-[0.04em] text-[var(--surface-ink-muted)]">
            Pemulihan Akun
          </span>
        </div>
        <div className="relative z-10 space-y-4 max-w-md">
          <h2 className="font-body text-3xl xl:text-4xl font-semibold tracking-[-0.02em] leading-[1.18] text-[var(--surface-ink-fg)]">
            Akses kembali draft dan cerita undangan Anda dengan aman.
          </h2>
          <p className="font-body text-sm text-[var(--surface-ink-muted)] leading-relaxed">
            Kami akan mengirimkan tautan pemulihan sekali pakai ke alamat email yang terdaftar pada
            akun Anda.
          </p>
        </div>
      </aside>

      <div className="lg:col-span-7 xl:col-span-6 flex items-center justify-center px-5 sm:px-8 py-12 sm:py-16">
        <div className="w-full max-w-md space-y-7">
          <header className="space-y-2.5 text-center lg:text-left">
            <Link
              href="/"
              className="lg:hidden inline-flex items-center gap-2.5 font-body text-xl font-semibold tracking-tight text-[var(--text-primary)] hover:text-[var(--accent)]"
            >
              <KalaNikahMark size={28} />
              <span>{BRAND_NAME}</span>
            </Link>
            <p className="hidden lg:block font-body text-xs font-semibold tracking-[0.04em] text-[var(--accent-text)]">
              Pemulihan Sandi
            </p>
            <h1 className="font-body text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Pulihkan Kata Sandi
            </h1>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Masukkan email akun Anda. Kami akan mengirimkan tautan aman untuk mengatur ulang kata
              sandi.
            </p>
          </header>

        {!isConfigured ? (
          <InlineFeedback
            kind="warning"
            message="Layanan pemulihan kata sandi sedang belum tersedia pada lingkungan ini."
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="forgot-email" className="font-body text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                Email Terdaftar
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                aria-invalid={emailInvalid}
                aria-describedby={emailInvalid ? "forgot-email-error" : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder="nama@email.com"
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
                disabled={loading}
              />
              {emailInvalid ? (
                <p id="forgot-email-error" className="mt-1 font-body text-xs text-[var(--status-error)]">
                  Masukkan alamat email yang valid.
                </p>
              ) : null}
            </div>

            {error ? <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} /> : null}
            {notice ? (
              <InlineFeedback
                kind="success"
                message={notice}
                action={
                  <Link
                    href="/login"
                    className="font-body text-xs font-medium underline underline-offset-4 hover:opacity-80"
                  >
                    Kembali ke halaman masuk
                  </Link>
                }
              />
            ) : null}

            <button
              type="submit"
              disabled={loading || !email.trim() || emailInvalid}
              className="ws-btn-primary w-full min-h-[44px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  <span>Mengirim...</span>
                </>
              ) : (
                "Kirim Tautan Reset"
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
      </div>
    </main>
  );
}
