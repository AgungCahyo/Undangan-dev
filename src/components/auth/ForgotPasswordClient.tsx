"use client";

import { useState } from "react";
import Link from "next/link";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { InlineFeedback } from "@/src/components/ui/primitives";

export function ForgotPasswordClient({ isConfigured }: { isConfigured: boolean }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !isConfigured) return;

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
      setNotice(
        json.message ??
          "Jika email tersebut terdaftar, tautan pemulihan kata sandi telah dikirim. Periksa kotak masuk maupun folder spam Anda."
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim tautan pemulihan kata sandi."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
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
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="eyebrow block mb-1.5">
                Email Terdaftar
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="input-box"
                disabled={loading}
              />
            </div>

            {error ? <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} /> : null}
            {notice ? <InlineFeedback kind="success" message={notice} /> : null}

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="btn-editorial-filled w-full min-h-[44px]"
            >
              {loading ? "Mengirim..." : "Kirim Tautan Reset"}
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
