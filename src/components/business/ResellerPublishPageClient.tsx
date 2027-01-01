"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  RotateCw,
  Send,
  ShieldAlert,
} from "lucide-react";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import { formatIndonesianDate } from "@/src/modules/billing/customer-status";
import type { PublicationReadinessResult } from "@/src/modules/invitations/readiness";
import {
  RESELLER_PUBLICATION_MONTHS,
  RESELLER_PUBLISH_POINT_COST,
  RESELLER_REACTIVATION_POINT_COST,
  deriveResellerInvitationLifecycle,
  formatPoints,
} from "@/src/modules/reseller/point-helpers";
import type { ResellerPointSnapshot } from "@/src/modules/reseller/points";
import { WorkspaceShell } from "@/src/components/dashboard/WorkspaceHeader";
import {
  FlowProgressStepper,
  InlineFeedback,
  StatusText,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { buildBuilderTargetHref } from "@/src/components/dashboard/builder/builder-helpers";
import {
  ResellerPublishDialog,
  type ResellerPublishReceipt,
} from "./ResellerPublishDialog";
import { ResellerPhotoAddonsPanel } from "./ResellerPhotoAddonsPanel";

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
    expiresAt: string | null;
    hasUnpublishedChanges: boolean;
  };
  preview: {
    coverImage: string;
    coupleLabel: string;
    templateLabel: string;
  };
  readiness: PublicationReadinessResult;
  pointSnapshot: ResellerPointSnapshot | null;
  highlightPhotoAddons?: boolean;
}

export function ResellerPublishPageClient({
  workspaceId,
  workspaceName,
  userEmail,
  tenantType,
  invitation,
  preview,
  readiness,
  pointSnapshot,
  highlightPhotoAddons = false,
}: ResellerPublishPageClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [availablePoints, setAvailablePoints] = useState(pointSnapshot?.availablePoints ?? 0);
  const [reservedPoints, setReservedPoints] = useState(pointSnapshot?.reservedPoints ?? 0);
  const [receipt, setReceipt] = useState<ResellerPublishReceipt | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const lifecycle = deriveResellerInvitationLifecycle({
    status: receipt ? "published" : invitation.status,
    expiresAt: receipt ? receipt.expiresAt : invitation.expiresAt,
  });

  const isActivePublished = lifecycle.isPubliclyAccessible;
  const isExpired = lifecycle.isExpired && !receipt;
  const isSuspendedWorkspace = pointSnapshot?.workspaceStatus === "suspended";
  const effectiveSlug = receipt?.slug ?? invitation.slug;
  const effectiveExpiresAt = receipt?.expiresAt ?? invitation.expiresAt;
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => ""
  );
  const publicPath = `/i/${effectiveSlug}`;
  const fullPublicUrl = origin ? `${origin}${publicPath}` : publicPath;

  const actionCostIdr = isExpired ? RESELLER_REACTIVATION_POINT_COST : RESELLER_PUBLISH_POINT_COST;
  const steps = isActivePublished
    ? [
        { key: "draft", label: "Kesiapan Konten", status: "done" as const },
        { key: "confirm", label: `Konfirmasi ${formatPoints(actionCostIdr)}`, status: "done" as const },
        { key: "live", label: "Aktif 6 Bulan", status: "done" as const },
      ]
    : [
        {
          key: "draft",
          label: "Kesiapan Konten",
          status: readiness.ready ? ("done" as const) : ("current" as const),
        },
        {
          key: "confirm",
          label: isExpired
            ? `Aktivasi Ulang (${formatPoints(actionCostIdr)})`
            : `Konfirmasi ${formatPoints(actionCostIdr)}`,
          status: readiness.ready ? ("current" as const) : ("upcoming" as const),
        },
        { key: "live", label: "Aktif 6 Bulan", status: "upcoming" as const },
      ];

  const handleCopyPublicUrl = async () => {
    try {
      await navigator.clipboard.writeText(fullPublicUrl);
      setCopiedUrl(true);
      toast.success("Tautan undangan berhasil disalin.");
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast.error(`Salin tautan secara manual: ${fullPublicUrl}`);
    }
  };

  return (
    <WorkspaceShell
      active="invitations"
      workspaceName={workspaceName}
      userEmail={userEmail}
      tenantType={tenantType}
    >
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 md:pt-10 pb-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/dashboard/${invitation.id}`}
            className="inline-flex items-center gap-1.5 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[44px]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Kembali ke Editor Undangan
          </Link>
          <a
            href="#layanan-tambahan"
            className="inline-flex items-center font-body text-xs text-[var(--accent)] underline underline-offset-4 hover:opacity-80 min-h-[44px]"
          >
            Layanan Tambahan Undangan Ini
          </a>
        </div>

        <header className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
          <p className="font-body text-xs font-semibold text-[var(--accent-text)]">
            {isExpired ? "Aktivasi Ulang Undangan Reseller" : "Publikasi Undangan Reseller"}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-body text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] min-w-0 break-words">
              {invitation.title}
            </h1>
            <StatusText
              tone={
                isActivePublished
                  ? "success"
                  : isExpired
                    ? "warning"
                    : readiness.ready
                      ? "info"
                      : "neutral"
              }
              label={
                isActivePublished
                  ? "Aktif"
                  : isExpired
                    ? "Kedaluwarsa"
                    : readiness.ready
                      ? "Siap Diterbitkan"
                      : "Perlu Dilengkapi"
              }
            />
          </div>
          <p className="font-body text-sm text-[var(--text-secondary)] max-w-[65ch]">
            Undangan reseller diterbitkan dengan{" "}
            <strong>{formatPoints(RESELLER_PUBLISH_POINT_COST)}</strong> (atau aktivasi ulang{" "}
            <strong>{formatPoints(RESELLER_REACTIVATION_POINT_COST)}</strong>) untuk masa aktif penuh{" "}
            <strong>{RESELLER_PUBLICATION_MONTHS} bulan</strong> dengan semua template dan fitur
            standar terbuka.
          </p>
        </header>

        <FlowProgressStepper steps={steps} ariaLabel="Tahap aktivasi reseller" />

        {isSuspendedWorkspace && (
          <div className="rounded-xl border border-[var(--status-error-border)] bg-[var(--bg-elevated)] px-4 py-3 flex items-start gap-2.5 font-body text-sm text-[var(--status-error)]">
            <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Akun reseller sedang ditangguhkan oleh admin platform. Publikasi KalaPoin sementara
              dinonaktifkan.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          {/* Main Column */}
          <div className="space-y-6">
            <section className="ws-card p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
              {preview.coverImage ? (
                <div className="w-full sm:w-32 aspect-[4/3] shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview.coverImage}
                    alt={preview.coupleLabel}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
              <div className="space-y-1.5 min-w-0">
                <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">
                  {preview.templateLabel}
                </p>
                <h2 className="font-body text-xl font-semibold tracking-[-0.015em] text-[var(--text-primary)] break-words min-w-0">
                  {preview.coupleLabel}
                </h2>
                <p className="font-mono text-xs text-[var(--text-secondary)] break-all">
                  {publicPath}
                </p>
              </div>
            </section>

            {isActivePublished ? (
              <section className="ws-card !border-[var(--status-success-border)] p-4 sm:p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    size={20}
                    className="shrink-0 mt-0.5 text-[var(--status-success)]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 min-w-0">
                    <h2 className="font-body text-lg font-semibold tracking-[-0.01em] text-[var(--text-primary)] break-words">
                      Undangan Aktif di <span className="break-all">{publicPath}</span>
                    </h2>
                    <p className="font-body text-sm text-[var(--text-secondary)]">
                      {effectiveExpiresAt
                        ? `Masa aktif berlaku hingga ${formatIndonesianDate(effectiveExpiresAt)}. `
                        : ""}
                      {receipt
                        ? `KalaPoin terpakai ${formatPoints(receipt.pointsConsumed)} · Sisa KalaPoin ${formatPoints(receipt.availablePoints)}.`
                        : "Anda dapat terus memperbarui teks, foto, musik, dan template di editor secara gratis selama masa aktif berjalan."}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyPublicUrl()}
                    className="ws-btn-secondary min-h-[44px] px-4 w-full sm:w-auto justify-center inline-flex items-center gap-1.5"
                  >
                    {copiedUrl ? (
                      <Check size={13} aria-hidden="true" />
                    ) : (
                      <Copy size={13} aria-hidden="true" />
                    )}
                    {copiedUrl ? "Tersalin" : "Salin Tautan"}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Undangan digital Anda sudah aktif:\n${fullPublicUrl}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ws-btn-secondary min-h-[44px] px-4 w-full sm:w-auto justify-center inline-flex items-center gap-1.5"
                  >
                    <MessageCircle size={13} aria-hidden="true" />
                    Kirim ke WhatsApp
                  </a>
                  <Link
                    href={publicPath}
                    target="_blank"
                    className="ws-btn-primary min-h-[44px] px-5 w-full sm:w-auto justify-center inline-flex items-center gap-1.5"
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    Lihat Undangan
                  </Link>
                </div>
              </section>
            ) : (
              <section className="ws-card p-4 sm:p-6 space-y-5">
                {isExpired && (
                  <InlineFeedback
                    kind="warning"
                    message={`Masa aktif 6 bulan undangan ini telah berakhir${
                      invitation.expiresAt
                        ? ` pada ${formatIndonesianDate(invitation.expiresAt)}`
                        : ""
                    }. Tautan publik saat ini tertutup, namun seluruh data tamu, RSVP, ucapan, dan konten tetap tersimpan. Gunakan ${formatPoints(RESELLER_REACTIVATION_POINT_COST)} untuk mengaktifkan ulang selama 6 bulan baru.`}
                  />
                )}

                <div className="space-y-1 border-b border-[var(--border-subtle)] pb-3">
                  <h2 className="font-body text-lg font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                    Kesiapan Konten Undangan
                  </h2>
                  <p className="font-body text-xs text-[var(--text-secondary)]">
                    Semua desain, musik latar, lirik tersinkron, dan mini game termasuk
                    untuk akun reseller tanpa biaya tambahan. PhotoBooth &amp; PhotoWall tersedia
                    sebagai layanan tambahan KalaPoin terpisah per undangan.
                  </p>
                </div>

                <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 overflow-hidden">
                  {readiness.checks.map((item) => (
                    <li
                      key={item.key}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-body text-sm text-[var(--text-primary)]">{item.label}</p>
                        {!item.passed && item.hint ? (
                          <p className="font-body text-xs text-[var(--text-secondary)]">
                            {item.hint}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        {!item.passed && (
                          <Link
                            href={buildBuilderTargetHref(invitation.id, item.key)}
                            className="inline-flex items-center min-h-[44px] sm:min-h-[40px] font-body text-xs font-medium text-[var(--accent)] underline underline-offset-4 hover:opacity-80"
                          >
                            Lengkapi
                          </Link>
                        )}
                        <StatusText
                          tone={item.passed ? "success" : "warning"}
                          label={item.passed ? "Lengkap" : "Belum"}
                        />
                      </div>
                    </li>
                  ))}
                </ul>

                {!readiness.ready && (
                  <InlineFeedback
                    kind="warning"
                    message="Lengkapi butir yang masih bertanda Belum di Editor Undangan sebelum menerbitkan."
                  />
                )}

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={!readiness.ready || isSuspendedWorkspace}
                    onClick={() => setDialogOpen(true)}
                    className="ws-btn-primary w-full sm:w-auto px-7 min-h-[44px] inline-flex items-center justify-center gap-2 whitespace-normal text-center disabled:opacity-50"
                  >
                    {isExpired ? (
                      <>
                        <RotateCw size={14} aria-hidden="true" className="shrink-0" />
                        Aktifkan Ulang ({formatPoints(RESELLER_REACTIVATION_POINT_COST)})
                      </>
                    ) : (
                      <>
                        <Send size={14} aria-hidden="true" className="shrink-0" />
                        Terbitkan Undangan ({formatPoints(RESELLER_PUBLISH_POINT_COST)})
                      </>
                    )}
                  </button>
                  <Link
                    href={`/dashboard/${invitation.id}`}
                    className="ws-btn-secondary w-full sm:w-auto px-4 min-h-[44px] inline-flex items-center justify-center"
                  >
                    Ubah Data di Editor
                  </Link>
                </div>
              </section>
            )}

            <section id="layanan-tambahan" className="scroll-mt-24">
              <ResellerPhotoAddonsPanel
                workspaceId={workspaceId}
                accountStatus={isSuspendedWorkspace ? "suspended" : "active"}
                invitations={[
                  {
                    id: invitation.id,
                    title: invitation.title,
                    slug: invitation.slug,
                    status: receipt ? "published" : invitation.status,
                    primaryEventDate: null,
                  },
                ]}
                lockedInvitationId={invitation.id}
                highlighted={highlightPhotoAddons}
                availablePoints={availablePoints}
                onPointsUpdated={(nextPoints) => setAvailablePoints(nextPoints)}
                onUpdated={() => router.refresh()}
              />
            </section>
          </div>

          {/* Right Wallet Summary Card */}
          <aside className="ws-card p-4 sm:p-6 space-y-4">
            <div className="space-y-1 border-b border-[var(--border-subtle)] pb-3">
              <p className="font-body text-xs font-medium text-[var(--text-tertiary)] flex items-center gap-1.5">
                <KalaPoinIcon size={15} variant="brand" aria-hidden />
                Saldo KalaPoin
              </p>
              <p className="font-body text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                {formatPoints(availablePoints)}
              </p>
              {reservedPoints > 0 && (
                <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                  KalaPoin tertahan: {formatPoints(reservedPoints)}
                </p>
              )}
            </div>

            <div className="space-y-2 font-body text-xs">
              <p className="font-semibold text-[var(--text-tertiary)]">
                Rincian Biaya KalaPoin
              </p>
              <div className="flex items-center justify-between gap-3 text-[var(--text-secondary)]">
                <span>{isExpired ? "Aktivasi Ulang" : "Publikasi Pertama"}</span>
                <span className="tabular-nums font-medium text-[var(--text-primary)] shrink-0">
                  {formatPoints(actionCostIdr)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 text-[var(--text-secondary)]">
                <span>Masa Aktif</span>
                <span className="tabular-nums font-medium text-[var(--text-primary)] shrink-0">
                  {RESELLER_PUBLICATION_MONTHS} Bulan
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 text-[var(--text-secondary)]">
                <span>Edit &amp; Ganti Desain</span>
                <span className="font-medium text-[var(--status-success)] shrink-0">Gratis</span>
              </div>
            </div>

            <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed pt-2 border-t border-[var(--border-subtle)]">
              Draft dan revisi gratis. Top-up KalaPoin atau riwayat mutasi
              dilakukan di Dashboard Reseller.
            </p>

            <Link
              href="/business/dashboard?tab=points"
              className="ws-btn-secondary min-h-[44px] w-full inline-flex items-center justify-center"
            >
              Top-up &amp; Riwayat KalaPoin
            </Link>
          </aside>
        </div>
      </main>

      <ResellerPublishDialog
        open={dialogOpen}
        workspaceId={workspaceId}
        target={{
          id: invitation.id,
          title: invitation.title,
          slug: invitation.slug,
          mode: isExpired ? "reactivate" : "publish",
          expiresAt: invitation.expiresAt,
        }}
        availablePoints={availablePoints}
        accountStatus={isSuspendedWorkspace ? "suspended" : "active"}
        onClose={() => setDialogOpen(false)}
        onPublished={(res) => {
          setReceipt(res);
          setAvailablePoints(res.availablePoints);
          setReservedPoints(0);
          router.refresh();
        }}
      />
    </WorkspaceShell>
  );
}
