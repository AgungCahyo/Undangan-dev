"use client";

import { useState } from "react";
import Link from "next/link";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";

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
          "Jika email tersebut terdaftar, tautan pemulihan kata sandi telah dikirim."
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim tautan pemulihan kata sandi."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md border border-[var(--border)] bg-[var(--bg-elevated)] p-8 md:p-10 space-y-8">
        <header className="space-y-2 text-center">
          <Link href="/" className="eyebrow inline-block text-[var(--accent)]">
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
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)] p-4 text-sm font-body text-[var(--text-secondary)]">
            Supabase belum dikonfigurasi pada environment aplikasi.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="forgot-email" className="eyebrow block mb-2">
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
                className="input-editorial"
                disabled={loading}
              />
            </div>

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

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="btn-editorial-filled w-full"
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
