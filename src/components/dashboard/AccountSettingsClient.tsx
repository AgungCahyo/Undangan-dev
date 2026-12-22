"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, KeyRound, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { InlineFeedback } from "@/src/components/ui/primitives";
import { getErrorMessage } from "@/src/lib/errors";

interface AccountSettingsClientProps {
  initialDisplayName: string;
  userEmail: string;
  initialPhone: string;
  workspaceName: string;
  tenantType: "personal" | "reseller" | "whitelabel";
}

export function AccountSettingsClient({
  initialDisplayName,
  userEmail,
  initialPhone,
  workspaceName,
  tenantType,
}: AccountSettingsClientProps) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [phone, setPhone] = useState(initialPhone);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/dashboard/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          phone: phone.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        account?: { displayName: string; phone: string };
      };

      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menyimpan perubahan akun.");
      }

      if (json.account) {
        setDisplayName(json.account.displayName);
        setPhone(json.account.phone);
      }

      setFeedback({
        kind: "ok",
        text: "Profil akun Anda berhasil diperbarui.",
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal menyimpan perubahan akun."),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <WorkspaceHeader
        active="account"
        workspaceName={workspaceName}
        userEmail={userEmail}
        tenantType={tenantType}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
        <div className="space-y-1.5 border-b border-[var(--border-subtle)] pb-5">
          <p className="eyebrow text-[var(--accent)]">Profil &amp; Keamanan</p>
          <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
            Pengaturan Akun
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Kelola data kontak akun Anda untuk keperluan konfirmasi pembayaran dan bantuan teknis.
          </p>
        </div>

        {feedback ? (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-7 space-y-6">
          <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
            <h2 className="font-display text-2xl text-[var(--text-primary)]">Informasi Akun</h2>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Informasi ini digunakan pada tanda terima transaksi dan komunikasi dukungan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="account-display-name"
                  className="eyebrow mb-1.5 inline-flex items-center gap-1.5"
                >
                  <User size={12} aria-hidden="true" />
                  Nama Tampilan
                </label>
                <input
                  id="account-display-name"
                  type="text"
                  required
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Mis. Nadia Putri"
                  className="input-box"
                />
              </div>

              <div>
                <label
                  htmlFor="account-email"
                  className="eyebrow mb-1.5 inline-flex items-center gap-1.5"
                >
                  <Mail size={12} aria-hidden="true" />
                  Email Terdaftar
                </label>
                <input
                  id="account-email"
                  type="email"
                  readOnly
                  value={userEmail}
                  className="input-box bg-[var(--bg-secondary)] text-[var(--text-secondary)] cursor-not-allowed"
                />
                <p className="mt-1 font-body text-[11px] text-[var(--text-tertiary)]">
                  Email digunakan untuk masuk dan menerima notifikasi transaksi.
                </p>
              </div>

              <div>
                <label
                  htmlFor="account-phone"
                  className="eyebrow mb-1.5 inline-flex items-center gap-1.5"
                >
                  <Phone size={12} aria-hidden="true" />
                  Nomor WhatsApp (Opsional)
                </label>
                <input
                  id="account-phone"
                  type="tel"
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mis. 081234567890"
                  className="input-box"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <p className="font-body text-xs text-[var(--text-tertiary)]">
                Perubahan langsung diterapkan ke akun Anda.
              </p>
              <button
                type="submit"
                disabled={saving || !displayName.trim()}
                className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[44px] inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Check size={14} aria-hidden="true" />
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-3">
            <div className="flex items-center gap-2 text-[var(--accent)]">
              <ShieldCheck size={16} aria-hidden="true" />
              <h2 className="font-display text-xl text-[var(--text-primary)]">
                Ringkasan Model Akun
              </h2>
            </div>
            <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Akun KalaNikah Anda tidak dikenakan biaya langganan bulanan. Anda dapat membuat dan
              menyimpan banyak draft undangan gratis, dan membayar per undangan hanya saat siap
              diterbitkan.
            </p>
            <div className="pt-1 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="font-body text-xs text-[var(--accent)] underline underline-offset-4 hover:opacity-80 min-h-[36px] inline-flex items-center"
              >
                Kelola Undangan Saya
              </Link>
              <Link
                href="/dashboard/billing"
                className="font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] min-h-[36px] inline-flex items-center"
              >
                Lihat Paket &amp; Pembayaran
              </Link>
            </div>
          </div>

          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-3">
            <div className="flex items-center gap-2 text-[var(--accent)]">
              <KeyRound size={16} aria-hidden="true" />
              <h2 className="font-display text-xl text-[var(--text-primary)]">
                Keamanan Akses
              </h2>
            </div>
            <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Pastikan email <span className="font-medium text-[var(--text-primary)]">{userEmail}</span>{" "}
              selalu aktif agar Anda dapat menerima tautan masuk atau memulihkan kata sandi kapan
              saja.
            </p>
            {tenantType !== "personal" ? (
              <div className="pt-1">
                <Link
                  href="/business/dashboard"
                  className="font-body text-xs text-[var(--accent)] underline underline-offset-4 hover:opacity-80 min-h-[36px] inline-flex items-center"
                >
                  Buka Dashboard Mitra / Reseller
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
}
