"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/validation/auth-inputs";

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
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !hasSession) return;

    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`);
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
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memperbarui kata sandi."));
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
            Atur Ulang Kata Sandi
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Buat kata sandi baru minimal {MIN_PASSWORD_LENGTH} karakter dengan kombinasi huruf dan
            angka.
          </p>
        </header>

        {!isConfigured ? (
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)] p-4 text-sm font-body text-[var(--text-secondary)]">
            Supabase belum dikonfigurasi pada environment aplikasi.
          </div>
        ) : done ? (
          <div className="space-y-5 text-center">
            <p
              role="status"
              className="text-sm font-body text-[var(--accent)] border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3"
            >
              Kata sandi Anda berhasil diperbarui.
            </p>
            <button
              type="button"
              onClick={() => {
                router.replace("/dashboard");
                router.refresh();
              }}
              className="btn-editorial-filled w-full"
            >
              Lanjut ke Dashboard
            </button>
          </div>
        ) : !hasSession ? (
          <div className="space-y-5">
            <p
              role="alert"
              className="text-sm font-body text-red-700 bg-red-50 border border-red-200 px-4 py-3"
            >
              {error ??
                "Tautan reset kata sandi tidak valid atau sudah kedaluwarsa. Silakan ajukan permintaan reset baru."}
            </p>
            <Link
              href="/forgot-password"
              className="btn-editorial-filled inline-flex items-center justify-center w-full"
            >
              Minta Tautan Reset Baru
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="reset-password" className="eyebrow block mb-2">
                Kata Sandi Baru
              </label>
              <input
                id="reset-password"
                type="password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
                className="input-editorial"
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="reset-confirm" className="eyebrow block mb-2">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                id="reset-confirm"
                type="password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru"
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

            <button
              type="submit"
              disabled={loading || !password || !confirmPassword}
              className="btn-editorial-filled w-full"
            >
              {loading ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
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
