"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Check,
  ChevronRight,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Store,
  User,
} from "lucide-react";
import { WorkspaceShell } from "@/src/components/dashboard/WorkspaceHeader";
import { InlineFeedback } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { getErrorMessage } from "@/src/lib/errors";

interface AccountSettingsClientProps {
  initialDisplayName: string;
  userEmail: string;
  initialPhone: string;
  workspaceName: string;
  tenantType: "personal" | "reseller" | "whitelabel";
  canSwitchWorkspace?: boolean;
}

export function AccountSettingsClient({
  initialDisplayName,
  userEmail,
  initialPhone,
  workspaceName,
  tenantType,
  canSwitchWorkspace = false,
}: AccountSettingsClientProps) {
  const router = useRouter();
  const toast = useToast();
  const isReseller = tenantType !== "personal";
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [phone, setPhone] = useState(initialPhone);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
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
      toast.success("Perubahan akun berhasil disimpan.");
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menyimpan perubahan akun.");
      setFeedback({ kind: "err", text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        toast.error("Gagal keluar dari akun. Coba lagi.");
        setSigningOut(false);
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat keluar. Coba lagi.");
      setSigningOut(false);
    }
  };

  return (
    <WorkspaceShell
      active="account"
      workspaceName={workspaceName}
      userEmail={userEmail}
      tenantType={tenantType}
      canSwitchWorkspace={canSwitchWorkspace}
    >
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
            Akun
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)]">
            Kelola profil, keamanan, perpindahan ruang kerja, dan sesi masuk Anda.
          </p>
        </header>

        {feedback ? (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {/* Quick links for Reseller profile & mode switch */}
        {(isReseller || canSwitchWorkspace) ? (
          <section className="ws-card overflow-hidden divide-y divide-[var(--ws-border-subtle)]">
            {isReseller ? (
              <Link
                href="/business/dashboard?tab=profile"
                className="px-5 py-4 flex items-center gap-3.5 hover:bg-[var(--ws-canvas)] transition-colors"
              >
                <span className="h-9 w-9 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-primary)] inline-flex items-center justify-center shrink-0">
                  <Store size={16} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">Profil usaha</p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Perbarui nama studio, kota, WhatsApp, dan deskripsi reseller.
                  </p>
                </div>
                <ChevronRight size={16} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
              </Link>
            ) : null}

            {canSwitchWorkspace ? (
              <Link
                href={isReseller ? "/dashboard" : "/business/dashboard"}
                className="px-5 py-4 flex items-center gap-3.5 hover:bg-[var(--ws-canvas)] transition-colors"
              >
                <span className="h-9 w-9 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-primary)] inline-flex items-center justify-center shrink-0">
                  <ArrowLeftRight size={16} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">
                    {isReseller ? "Beralih ke Personal" : "Beralih ke Reseller"}
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    {isReseller
                      ? "Kelola undangan pribadi di luar ruang kerja reseller."
                      : "Buka Studio Reseller untuk mengelola undangan klien dan poin."}
                  </p>
                </div>
                <ChevronRight size={16} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
              </Link>
            ) : null}
          </section>
        ) : null}

        {/* Account Form */}
        <section className="ws-card p-5 sm:p-6 space-y-5">
          <div className="space-y-0.5 border-b border-[var(--ws-border-subtle)] pb-4">
            <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">Informasi akun</h2>
            <p className="text-xs text-[var(--ws-text-secondary)]">
              Digunakan untuk konfirmasi transaksi dan dukungan teknis.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="acc-name"
                  className="text-xs font-medium text-[var(--ws-text-secondary)] inline-flex items-center gap-1.5"
                >
                  <User size={13} aria-hidden="true" />
                  Nama lengkap
                </label>
                <input
                  id="acc-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={80}
                  placeholder="Nama Anda"
                  className="input-box !text-base sm:!text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="acc-phone"
                  className="text-xs font-medium text-[var(--ws-text-secondary)] inline-flex items-center gap-1.5"
                >
                  <Phone size={13} aria-hidden="true" />
                  Nomor WhatsApp
                </label>
                <input
                  id="acc-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={32}
                  placeholder="08xxxxxxxxxx"
                  className="input-box !text-base sm:!text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="acc-email"
                className="text-xs font-medium text-[var(--ws-text-secondary)] inline-flex items-center gap-1.5"
              >
                <Mail size={13} aria-hidden="true" />
                Email akun
              </label>
              <input
                id="acc-email"
                type="email"
                readOnly
                value={userEmail}
                className="input-box !text-base sm:!text-sm bg-[var(--ws-canvas)] text-[var(--ws-text-secondary)]"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className="ws-btn-primary px-6">
                <Check size={15} aria-hidden="true" />
                {saving ? "Menyimpan..." : "Simpan perubahan"}
              </button>
            </div>
          </form>
        </section>

        {/* Security */}
        <section className="ws-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="h-9 w-9 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-primary)] inline-flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck size={16} aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">Keamanan &amp; kata sandi</h2>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Ubah kata sandi masuk melalui halaman reset aman.
              </p>
            </div>
          </div>
          <Link href="/forgot-password" className="ws-btn-secondary shrink-0">
            <KeyRound size={15} aria-hidden="true" />
            Ubah kata sandi
          </Link>
        </section>

        {/* Sign out */}
        <section className="ws-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">Keluar dari akun</h2>
            <p className="text-xs text-[var(--ws-text-secondary)]">
              Akhiri sesi aktif Anda pada perangkat ini.
            </p>
          </div>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="btn-editorial-danger rounded-[11px] min-h-[44px] px-5 shrink-0"
          >
            <LogOut size={15} aria-hidden="true" />
            {signingOut ? "Keluar..." : "Keluar"}
          </button>
        </section>
      </main>
    </WorkspaceShell>
  );
}
