"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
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
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center px-4 sm:px-6 py-10 sm:py-16">
      <div className="w-full max-w-md border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-9 space-y-6">
        <header className="space-y-2 text-center">
          <Link
            href="/"
            className="font-display text-2xl font-light text-[var(--text-primary)] hover:text-[var(--accent)] inline-block"
          >
            {BRAND_NAME}
          </Link>
          <h1 className="font-display text-3xl font-light text-[var(--text-primary)]">
            Pulihkan Kata Sandi
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Masukkan email akun Anda. Kami akan mengirimkan tautan aman untuk mengatur ulang kata
            sandi.
          </p>
        </header>

        {!isConfigured ? (
          <InlineFeedback
            kind="warning"
            message="Supabase belum dikonfigurasi pada environment aplikasi ini."
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="forgot-email" className="eyebrow block mb-1.5">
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
                className="input-box"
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
              className="btn-editorial-filled w-full min-h-[44px] inline-flex items-center justify-center gap-2"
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
    </main>
  );
}
