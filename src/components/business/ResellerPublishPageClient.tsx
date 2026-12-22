"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Send,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { formatIdr } from "@/src/modules/billing/packages-catalog";
import type { PremiumFeatureConflict } from "@/src/modules/billing/premium-features";
import type { PublicationReadinessResult } from "@/src/modules/invitations/readiness";
import {
  RESELLER_CREDIT_TIERS,
  type ResellerPublishTier,
} from "@/src/modules/reseller/credit-helpers";
import type { ResellerCreditSnapshot } from "@/src/modules/reseller/credits";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import {
  FlowProgressStepper,
  InlineFeedback,
  StatusText,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import {
  ResellerPublishDialog,
  type ResellerPublishReceipt,
} from "./ResellerPublishDialog";

interface ResellerPublishPageClientProps {
  workspaceId: string;
  workspaceName: string;
  userEmail?: string;
  tenantType: "reseller" | "whitelabel";
  invitation: {
    id: string;
    title: string;
    slug: string;
    status: "draft" | "published" | "archived" | "suspended";
    publishedAt: string | null;
    hasUnpublishedChanges: boolean;
  };
  preview: {
    coverImage: string;
    coupleLabel: string;
    templateLabel: string;
  };
  readiness: PublicationReadinessResult;
  premiumConflicts: PremiumFeatureConflict[];
  creditSnapshot: ResellerCreditSnapshot | null;
}

export function ResellerPublishPageClient({
  workspaceId,
  workspaceName,
  userEmail,
  tenantType,
  invitation,
  preview,
  readiness,
  premiumConflicts,
  creditSnapshot,
}: ResellerPublishPageClientProps) {
  const router = useRouter();
  const toast = useToast();

  const defaultTier: ResellerPublishTier = premiumConflicts.length > 0 ? "premium" : "basic";
  const [dialogOpen, setDialogOpen] = useState(false);
  const [availableIdr, setAvailableIdr] = useState(creditSnapshot?.availableIdr ?? 0);
  const [reservedIdr, setReservedIdr] = useState(creditSnapshot?.reservedIdr ?? 0);
  const [receipt, setReceipt] = useState<ResellerPublishReceipt | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isPublished = invitation.status === "published" || receipt !== null;
  const isSuspendedWorkspace = creditSnapshot?.workspaceStatus === "suspended";
  const effectiveSlug = receipt?.slug ?? invitation.slug;
  const publicPath = `/i/${effectiveSlug}`;
  const fullPublicUrl =
    typeof window !== "undefined" ? `${window.location.origin}${publicPath}` : publicPath;

  const steps = isPublished
    ? [
        { key: "draft", label: "Ringkasan Draft", status: "done" as const },
        { key: "tier", label: "Paket Kredit", status: "done" as const },
        { key: "confirm", label: "Konfirmasi Saldo", status: "done" as const },
        { key: "live", label: "Terbit", status: "done" as const },
      ]
    : [
        {
          key: "draft",
          label: "Ringkasan Draft",
          status: readiness.ready ? ("done" as const) : ("current" as const),
        },
        {
          key: "tier",
          label: "Paket Kredit",
          status: readiness.ready ? ("current" as const) : ("upcoming" as const),
        },
        { key: "confirm", label: "Konfirmasi Saldo", status: "upcoming" as const },
        { key: "live", label: "Terbit", status: "upcoming" as const },
      ];

  const handleCopyPublicUrl = async () => {
    await navigator.clipboard.writeText(fullPublicUrl).catch(() => undefined);
    setCopiedUrl(true);
    toast.success("Tautan undangan berhasil disalin.");
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <WorkspaceHeader
        active="business"
        workspaceName={workspaceName}
        userEmail={userEmail}
        tenantType={tenantType}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/dashboard/${invitation.id}`}
            className="inline-flex items-center gap-1.5 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Kembali ke Editor Undangan
          </Link>
          <Link
            href="/business/dashboard"
            className="font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
          >
            Buka Dashboard Reseller
          </Link>
        </div>

        <header className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
          <p className="eyebrow text-[var(--accent)]">Publikasi Undangan Reseller</p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
              {invitation.title}
            </h1>
            <StatusText
              tone={isPublished ? "success" : readiness.ready ? "info" : "neutral"}
              label={
                isPublished
                  ? "Sudah Terbit"
                  : readiness.ready
                    ? "Siap Diterbitkan"
                    : "Perlu Dilengkapi"
              }
            />
          </div>
          <p className="font-body text-sm text-[var(--text-secondary)] max-w-[65ch]">
            Undangan reseller diterbitkan menggunakan saldo kredit platform (Basic Rp25.000 atau
            Premium Rp45.000). Pelanggan Anda membayar langsung kepada Anda, tanpa checkout terpisah
            di halaman tamu.
          </p>
        </header>

        <FlowProgressStepper steps={steps} ariaLabel="Tahap publikasi reseller" />

        {isSuspendedWorkspace && (
          <div className="border border-[var(--status-error-border)] bg-[var(--bg-elevated)] px-4 py-3 flex items-start gap-2.5 font-body text-sm text-[var(--status-error)]">
            <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Akun reseller sedang ditangguhkan oleh admin platform. Publikasi kredit sementara
              dinonaktifkan.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          {/* Main Column */}
          <div className="space-y-6">
            {/* Invitation Card Summary */}
            <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 flex flex-col sm:flex-row gap-4">
              {preview.coverImage ? (
                <div className="w-full sm:w-32 aspect-[4/3] shrink-0 overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview.coverImage}
                    alt={preview.coupleLabel}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
              <div className="space-y-1.5 min-w-0">
                <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
                  {preview.templateLabel}
                </p>
                <h2 className="font-display text-2xl font-light text-[var(--text-primary)] truncate">
                  {preview.coupleLabel}
                </h2>
                <p className="font-mono text-xs text-[var(--text-secondary)]">
                  {publicPath}
                </p>
              </div>
            </section>

            {/* Published Receipt OR Readiness + Publish Action */}
            {isPublished ? (
              <section className="border border-[var(--status-success-border)] bg-[var(--bg-elevated)] p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    size={20}
                    className="shrink-0 mt-0.5 text-[var(--status-success)]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                      Undangan Aktif di {publicPath}
                    </h2>
                    <p className="font-body text-sm text-[var(--text-secondary)]">
                      {receipt
                        ? `Kredit terpakai ${formatIdr(receipt.costIdr)} · Sisa saldo ${
                            receipt.availableIdr > 0 ? formatIdr(receipt.availableIdr) : "Rp0"
                          }.`
                        : "Anda tetap dapat memperbarui teks, jadwal, maupun foto dari editor tanpa pemotongan kredit lagi."}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyPublicUrl()}
                    className="btn-editorial-sm inline-flex items-center gap-1.5"
                  >
                    {copiedUrl ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                    {copiedUrl ? "Tersalin" : "Salin Tautan"}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Undangan digital Anda sudah aktif:\n${fullPublicUrl}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-editorial-sm inline-flex items-center gap-1.5"
                  >
                    <MessageCircle size={13} aria-hidden="true" />
                    Kirim ke WhatsApp
                  </a>
                  <Link
                    href={publicPath}
                    target="_blank"
                    className="btn-editorial-filled !w-auto !px-5 inline-flex items-center gap-1.5"
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    Lihat Undangan
                  </Link>
                </div>
              </section>
            ) : (
              <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5">
                <div className="space-y-1 border-b border-[var(--border-subtle)] pb-3">
                  <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                    Kesiapan Draft Sebelum Terbit
                  </h2>
                  <p className="font-body text-xs text-[var(--text-secondary)]">
                    Pastikan seluruh data utama mempelai dan acara sudah lengkap agar tamu menerima
                    undangan tanpa informasi kosong.
                  </p>
                </div>

                <ul className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-primary)]/40">
                  {readiness.checks.map((item) => (
                    <li key={item.key} className="px-4 py-3 flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="font-body text-sm text-[var(--text-primary)]">{item.label}</p>
                        {!item.passed && item.hint ? (
                          <p className="font-body text-xs text-[var(--text-secondary)]">
                            {item.hint}
                          </p>
                        ) : null}
                      </div>
                      <StatusText
                        tone={item.passed ? "success" : "warning"}
                        label={item.passed ? "Lengkap" : "Belum"}
                      />
                    </li>
                  ))}
                </ul>

                {!readiness.ready && (
                  <InlineFeedback
                    kind="warning"
                    message="Lengkapi butir yang masih bertanda Belum di Editor Undangan sebelum menerbitkan."
                  />
                )}

                {premiumConflicts.length > 0 && (
                  <InlineFeedback
                    kind="info"
                    message={`Draft menggunakan ${premiumConflicts
                      .map((c) => c.label)
                      .join(" & ")}. Saat konfirmasi, pilih paket kredit Premium (${formatIdr(
                      RESELLER_CREDIT_TIERS.premium.platformCostIdr
                    )}) atau sesuaikan fitur di editor.`}
                  />
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={!readiness.ready || isSuspendedWorkspace}
                    onClick={() => setDialogOpen(true)}
                    className="btn-editorial-filled !w-auto !px-7 min-h-[44px] inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <Send size={14} aria-hidden="true" />
                    Konfirmasi &amp; Terbitkan dengan Kredit
                  </button>
                  <Link
                    href={`/dashboard/${invitation.id}`}
                    className="btn-editorial-sm min-h-[44px]"
                  >
                    Ubah Data di Editor
                  </Link>
                </div>
              </section>
            )}
          </div>

          {/* Right Credit Summary Card */}
          <aside className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
            <div className="space-y-1 border-b border-[var(--border-subtle)] pb-3">
              <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] flex items-center gap-1.5">
                <Wallet size={13} aria-hidden="true" />
                Saldo Kredit Reseller
              </p>
              <p className="font-display text-3xl font-light tabular-nums text-[var(--text-primary)]">
                {availableIdr > 0 ? formatIdr(availableIdr) : "Rp0"}
              </p>
              {reservedIdr > 0 && (
                <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                  Saldo tertahan: {formatIdr(reservedIdr)}
                </p>
              )}
            </div>

            <div className="space-y-2 font-body text-xs">
              <p className="uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
                Tarif Publikasi Platform
              </p>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Paket Basic</span>
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {formatIdr(RESELLER_CREDIT_TIERS.basic.platformCostIdr)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Paket Premium</span>
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {formatIdr(RESELLER_CREDIT_TIERS.premium.platformCostIdr)}
                </span>
              </div>
            </div>

            <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed pt-2 border-t border-[var(--border-subtle)]">
              Draft dan revisi gratis. Untuk menambah saldo kredit, transfer dan konfirmasikan ke
              admin KalaNikah.
            </p>

            <Link href="/business/dashboard" className="btn-editorial-sm w-full justify-center">
              Lihat Riwayat Kredit Reseller
            </Link>
          </aside>
        </div>
      </main>

      <ResellerPublishDialog
        open={dialogOpen}
        workspaceId={workspaceId}
        target={{ id: invitation.id, title: invitation.title, slug: invitation.slug }}
        availableCreditIdr={availableIdr}
        accountStatus={isSuspendedWorkspace ? "suspended" : "active"}
        defaultTier={defaultTier}
        premiumConflicts={premiumConflicts}
        onClose={() => setDialogOpen(false)}
        onPublished={(res) => {
          setReceipt(res);
          setAvailableIdr(res.availableIdr);
          setReservedIdr(0);
          router.refresh();
        }}
      />
    </div>
  );
}
