"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import type { ResellerApplicationRecord } from "@/src/modules/reseller/applications";
import type { ResellerWorkspaceStatus, WorkspaceTenantType } from "@/src/server/reseller-auth";
import { RESELLER_POINT_POLICY } from "@/src/modules/billing/packages-catalog";
import { InlineFeedback } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

interface BusinessOnboardingClientProps {
  workspaceId: string;
  schemaReady: boolean;
  tenantType: WorkspaceTenantType;
  accountStatus: ResellerWorkspaceStatus;
  initialApplication: ResellerApplicationRecord | null;
  initialBusinessName: string;
  initialCity: string;
  initialWhatsapp: string;
  initialEmail: string;
  initialDescription: string;
  canManage: boolean;
}

export function BusinessOnboardingClient({
  workspaceId,
  schemaReady,
  tenantType,
  accountStatus,
  initialApplication,
  initialBusinessName,
  initialCity,
  initialWhatsapp,
  initialEmail,
  initialDescription,
  canManage,
}: BusinessOnboardingClientProps) {
  const toast = useToast();
  const [application, setApplication] = useState<ResellerApplicationRecord | null>(
    initialApplication
  );
  const [businessName, setBusinessName] = useState(initialBusinessName);
  const [city, setCity] = useState(initialCity);
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp);
  const [email, setEmail] = useState(initialEmail);
  const [description, setDescription] = useState(initialDescription);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isApprovedReseller = tenantType === "reseller" || tenantType === "whitelabel";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const res = await fetch("/api/business/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          businessName: businessName.trim(),
          city: city.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim(),
          description: description.trim(),
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        application?: ResellerApplicationRecord;
      };
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengirim pengajuan reseller.");
      }
      if (json.application) {
        setApplication(json.application);
      }
      setSuccess("Pengajuan reseller berhasil dikirim dan menunggu persetujuan admin.");
      toast.success("Pengajuan reseller berhasil dikirim.");
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal mengirim pengajuan reseller.");
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Kembali ke Dashboard
        </Link>
      </div>

      <header className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
        <p className="font-body text-xs uppercase tracking-[0.18em] text-[var(--accent)]">
          Program Reseller KalaNikah
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
          Pengajuan Akun Reseller
        </h1>
        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
          Sistem poin prabayar reseller: {RESELLER_POINT_POLICY.pointsPerPublish} poin per publikasi
          atau aktivasi ulang undangan untuk masa aktif {RESELLER_POINT_POLICY.publicationMonths}{" "}
          bulan dengan seluruh template dan fitur standar terbuka. Pembuatan draft serta edit selama
          masa aktif gratis. Setiap pengajuan wajib disetujui admin.
        </p>
      </header>

      {!schemaReady && (
        <InlineFeedback
          kind="warning"
          message="Skema pengajuan reseller belum aktif pada database. Hubungi admin platform untuk informasi lebih lanjut."
        />
      )}

      {/* Already approved reseller account state (strictly separated from application status) */}
      {isApprovedReseller && (
        <section
          className={`border p-6 space-y-4 ${
            accountStatus === "suspended"
              ? "border-[var(--status-error-border)] bg-[var(--bg-elevated)]"
              : "border-[var(--status-success-border)] bg-[var(--bg-elevated)]"
          }`}
        >
          <div className="flex items-start gap-3">
            {accountStatus === "suspended" ? (
              <ShieldAlert size={20} className="text-[var(--status-error)] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={20} className="text-[var(--status-success)] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <p className="font-body text-xs uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
                Status Akun Reseller: {accountStatus === "suspended" ? "Ditangguhkan" : "Aktif"}
              </p>
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                {accountStatus === "suspended"
                  ? "Akun reseller Anda sedang ditangguhkan."
                  : "Akun reseller Anda sudah disetujui."}
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                {accountStatus === "suspended"
                  ? "Publikasi baru sementara dinonaktifkan. Hubungi admin KalaNikah untuk informasi lebih lanjut."
                  : "Silakan kelola undangan, saldo poin prabayar, dan profil usaha Anda melalui Dashboard Reseller."}
              </p>
            </div>
          </div>
          <div className="pt-2">
            <Link
              href="/business/dashboard"
              className="btn-editorial-filled inline-flex items-center gap-2 !w-auto !py-2.5 !px-6"
            >
              Buka Dashboard Reseller
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* Pending application card */}
      {!isApprovedReseller && application?.status === "pending" && (
        <section className="border border-amber-700/30 bg-[var(--bg-elevated)] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Clock size={20} className="text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-body text-xs uppercase tracking-[0.14em] text-amber-800">
                Status Pengajuan: Menunggu Review
              </p>
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Pengajuan &ldquo;{application.businessName}&rdquo; sedang ditinjau.
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Admin KalaNikah akan memeriksa pengajuan Anda. Selama menunggu, akun personal dan
                seluruh draft undangan Anda tetap dapat digunakan seperti biasa.
              </p>
            </div>
          </div>
          <dl className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--border-subtle)] font-body text-xs">
            <div>
              <dt className="text-[var(--text-tertiary)]">Kota</dt>
              <dd className="text-[var(--text-primary)]">{application.city || "—"}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-tertiary)]">WhatsApp</dt>
              <dd className="text-[var(--text-primary)]">{application.whatsapp || "—"}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-tertiary)]">Email</dt>
              <dd className="text-[var(--text-primary)]">{application.email || "—"}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-tertiary)]">Tanggal Pengajuan</dt>
              <dd className="text-[var(--text-primary)] tabular-nums">
                {new Date(application.submittedAt).toLocaleDateString("id-ID")}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* Rejected application notice (allows re-submission below) */}
      {!isApprovedReseller && application?.status === "rejected" && (
        <div className="border border-[var(--status-error-border)] bg-[var(--bg-elevated)] p-5 space-y-1">
          <p className="font-body text-xs uppercase tracking-[0.14em] text-[var(--status-error)]">
            Status Pengajuan: Ditolak
          </p>
          <p className="font-body text-sm text-[var(--text-primary)]">
            Pengajuan sebelumnya belum disetujui.
            {application.rejectionReason ? ` Alasan: ${application.rejectionReason}` : ""}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Silakan perbarui data di bawah ini jika ingin mengajukan ulang.
          </p>
        </div>
      )}

      {/* Application Form */}
      {!isApprovedReseller && application?.status !== "pending" && (
        <form
          onSubmit={handleSubmit}
          className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5"
        >
          {error && (
            <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
          )}
          {success && (
            <InlineFeedback kind="success" message={success} />
          )}

          {!canManage && (
            <InlineFeedback
              kind="warning"
              message="Hanya pemilik workspace yang dapat mengirim pengajuan reseller."
            />
          )}

          <label className="block space-y-1.5">
            <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              Nama Usaha / Studio *
            </span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Contoh: Studio Undangan Harmoni"
              className="input-box"
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Kota / Domisili
              </span>
              <input
                type="text"
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Contoh: Yogyakarta"
                className="input-box"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Nomor WhatsApp Aktif
              </span>
              <input
                type="text"
                maxLength={30}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Contoh: 0812xxxxxxxx"
                className="input-box"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              Email Usaha
            </span>
            <input
              type="email"
              maxLength={160}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="studio@contoh.id"
              className="input-box"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              Keterangan Singkat Usaha
            </span>
            <textarea
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan singkat layanan undangan digital yang Anda jalankan."
              className="input-box"
            />
          </label>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={!canManage || saving || !schemaReady}
              className="btn-editorial-filled !w-auto !px-7 !py-3 disabled:opacity-50"
            >
              {saving ? "Mengirim Pengajuan…" : "Kirim Pengajuan Reseller"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
