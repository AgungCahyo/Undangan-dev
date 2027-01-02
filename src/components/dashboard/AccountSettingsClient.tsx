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
import {
  AtelierBotanicalSprig,
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
} from "@/src/components/atelier/AtelierOrnaments";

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
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        <header className="ws-folio-panel overflow-hidden p-5 sm:p-7 space-y-1.5">
          <AtelierPaperWash variant="vellum" className="opacity-30 mix-blend-multiply" />
          <AtelierCornerOrnament
            variant={isReseller ? "ukiran" : "deco"}
            position="tl"
            className="w-16 opacity-20 pointer-events-none"
          />
          <AtelierBotanicalSprig
            variant={isReseller ? "olive" : "berry"}
            className="hidden sm:block absolute -right-4 -bottom-6 w-24 opacity-50 pointer-events-none"
          />
          <div className="relative z-10 space-y-1.5">
            <p className="ws-kicker">Profil &amp; Keamanan</p>
            <h1 className="font-display text-3xl sm:text-[38px] font-medium leading-tight tracking-[-0.025em] text-[var(--ws-text)]">
              Pengaturan <em className="italic text-[var(--ws-primary)]">Akun</em>
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)]">
              Kelola profil, keamanan kata sandi, ruang kerja aktif, dan sesi masuk Anda.
            </p>
          </div>
        </header>

        <AtelierDivider variant="filigree" widthClass="w-28" className="-my-2" />

        {feedback ? (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {/* Quick links for Reseller profile & mode switch */}
        {(isReseller || canSwitchWorkspace) ? (
          <section className="divide-y divide-[var(--ws-border-subtle)] border-b border-[var(--ws-border-subtle)]">
            {isReseller ? (
              <Link
                href="/business/dashboard?tab=profile"
                className="py-4 flex items-center justify-between gap-4 hover:text-[var(--ws-primary)] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)] inline-flex items-center gap-2">
                    <Store size={15} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
                    Profil usaha
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5 pl-[23px]">
                    Perbarui nama studio, kota, WhatsApp, dan deskripsi reseller.
                  </p>
                </div>
                <ChevronRight size={16} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
              </Link>
            ) : null}

            {canSwitchWorkspace ? (
              <Link
                href={isReseller ? "/dashboard" : "/business/dashboard"}
                className="py-4 flex items-center justify-between gap-4 hover:text-[var(--ws-primary)] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)] inline-flex items-center gap-2">
                    <ArrowLeftRight size={15} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
                    {isReseller ? "Beralih ke Personal" : "Beralih ke Reseller"}
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5 pl-[23px]">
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
        <section className="space-y-5 pb-8 border-b border-[var(--ws-border-subtle)]">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--ws-text)]">Informasi akun</h2>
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
                  className="ws-input !text-base sm:!text-sm"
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
                  className="ws-input !text-base sm:!text-sm"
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
                className="ws-input !text-base sm:!text-sm bg-[var(--ws-soft)]/50 text-[var(--ws-text-secondary)]"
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

        {/* Security & Sign out */}
        <div className="divide-y divide-[var(--ws-border-subtle)]">
          <section className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-[15px] font-semibold text-[var(--ws-text)] inline-flex items-center gap-2">
                <ShieldCheck size={15} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
                Keamanan &amp; kata sandi
              </h2>
              <p className="text-xs text-[var(--ws-text-secondary)] pl-[23px]">
                Ubah kata sandi masuk melalui halaman reset aman.
              </p>
            </div>
            <Link href="/forgot-password" className="ws-btn-secondary shrink-0">
              <KeyRound size={15} aria-hidden="true" />
              Ubah kata sandi
            </Link>
          </section>

          <section className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">Keluar dari akun</h2>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Akhiri sesi aktif Anda pada perangkat ini.
              </p>
            </div>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="btn-editorial-danger rounded-[8px] min-h-[44px] px-5 shrink-0"
            >
              <LogOut size={15} aria-hidden="true" />
              {signingOut ? "Keluar..." : "Keluar"}
            </button>
          </section>
        </div>
      </main>
    </WorkspaceShell>
  );
}
