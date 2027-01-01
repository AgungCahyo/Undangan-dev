"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  RotateCw,
  Send,
} from "lucide-react";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import { formatIndonesianDate } from "@/src/modules/billing/customer-status";
import {
  RESELLER_PUBLICATION_MONTHS,
  RESELLER_PUBLISH_POINT_COST,
  RESELLER_REACTIVATION_POINT_COST,
  formatPoints,
} from "@/src/modules/reseller/point-helpers";
import { InlineFeedback, ModalDialog } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

export interface ResellerPublishTarget {
  id: string;
  title: string;
  slug: string;
  mode: "publish" | "reactivate";
  expiresAt?: string | null;
}

export interface ResellerPublishReceipt {
  mode: "publish" | "reactivate";
  invitationId: string;
  slug: string;
  publishedAt: string;
  expiresAt: string;
  graceEndsAt: string;
  pointsConsumed: number;
  balancePoints: number;
  availablePoints: number;
  duplicate: boolean;
}

interface ResellerPublishDialogProps {
  open: boolean;
  workspaceId: string;
  target: ResellerPublishTarget | null;
  availablePoints: number;
  accountStatus: "active" | "suspended";
  onClose: () => void;
  onTopUpPoints?: () => void;
  onPublished?: (receipt: ResellerPublishReceipt) => Promise<void> | void;
}

function makeClientRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function ResellerPublishDialog(props: ResellerPublishDialogProps) {
  if (!props.open || props.target === null) {
    return null;
  }
  return (
    <ResellerPublishDialogInner
      key={`${props.target.id}:${props.target.mode}`}
      {...props}
      target={props.target}
    />
  );
}

function ResellerPublishDialogInner({
  open,
  workspaceId,
  target,
  availablePoints,
  accountStatus,
  onClose,
  onTopUpPoints,
  onPublished,
}: Omit<ResellerPublishDialogProps, "target"> & { target: ResellerPublishTarget }) {
  const toast = useToast();
  const [requestKey] = useState<string>(() => makeClientRequestId());
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ResellerPublishReceipt | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isReactivate = target.mode === "reactivate";
  const pointCost = isReactivate ? RESELLER_REACTIVATION_POINT_COST : RESELLER_PUBLISH_POINT_COST;
  const remainingPoints = availablePoints - pointCost;
  const isSuspended = accountStatus === "suspended";
  const insufficientPoints = availablePoints < pointCost;

  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => ""
  );
  const publicPath = receipt ? `/i/${receipt.slug}` : `/i/${target.slug}`;
  const fullPublicUrl = origin && publicPath ? `${origin}${publicPath}` : publicPath;

  const whatsappShareHref = receipt
    ? `https://wa.me/?text=${encodeURIComponent(
        `Undangan digital telah aktif dan siap dibagikan:\n${fullPublicUrl}`
      )}`
    : "#";

  const handleConfirmPublish = async () => {
    if (isSuspended || insufficientPoints || publishing) {
      return;
    }
    setPublishing(true);
    setError(null);
    try {
      const res = await fetch("/api/business/points/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: target.id,
          clientRequestId: requestKey,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as Partial<ResellerPublishReceipt> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Aktivasi undangan menggunakan KalaPoin gagal.");
      }

      const publishedReceipt: ResellerPublishReceipt = {
        mode: json.mode === "reactivate" ? "reactivate" : target.mode,
        invitationId: json.invitationId ?? target.id,
        slug: json.slug ?? target.slug,
        publishedAt: json.publishedAt ?? new Date().toISOString(),
        expiresAt: json.expiresAt ?? new Date().toISOString(),
        graceEndsAt: json.graceEndsAt ?? json.expiresAt ?? new Date().toISOString(),
        pointsConsumed: Number(json.pointsConsumed ?? pointCost),
        balancePoints: Number(json.balancePoints ?? Math.max(0, availablePoints - pointCost)),
        availablePoints: Number(json.availablePoints ?? Math.max(0, availablePoints - pointCost)),
        duplicate: Boolean(json.duplicate),
      };
      setReceipt(publishedReceipt);
      toast.success(
        publishedReceipt.mode === "reactivate"
          ? `Undangan /i/${publishedReceipt.slug} berhasil diaktifkan ulang untuk 6 bulan.`
          : `Undangan /i/${publishedReceipt.slug} berhasil diterbitkan.`
      );
      await onPublished?.(publishedReceipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Koneksi gagal saat mengaktifkan undangan.");
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!fullPublicUrl) return;
    try {
      await navigator.clipboard.writeText(fullPublicUrl);
      setCopiedUrl(true);
      toast.success("Tautan undangan berhasil disalin.");
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast.error(`Salin tautan secara manual: ${fullPublicUrl}`);
    }
  };

  const modalTitle = receipt
    ? receipt.mode === "reactivate"
      ? "Undangan Berhasil Diaktifkan Ulang"
      : "Undangan Berhasil Diterbitkan"
    : isReactivate
      ? `Konfirmasi Aktivasi Ulang (${formatPoints(pointCost)})`
      : `Konfirmasi Publikasi (${formatPoints(pointCost)})`;

  return (
    <ModalDialog
      open={open}
      size="md"
      title={modalTitle}
      description={
        receipt
          ? `Tautan /i/${receipt.slug} kini aktif hingga ${formatIndonesianDate(receipt.expiresAt)}.`
          : `${target.title} · /i/${target.slug}`
      }
      busy={publishing}
      onClose={onClose}
      footer={
        receipt ? (
          <button
            type="button"
            onClick={onClose}
            className="ws-btn-primary min-h-[44px] w-full sm:w-auto px-6 inline-flex items-center justify-center"
          >
            Selesai
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              disabled={publishing}
              className="ws-btn-secondary min-h-[44px] px-4 w-full sm:w-auto inline-flex items-center justify-center disabled:opacity-50"
            >
              Batal
            </button>
            {insufficientPoints && !isSuspended ? (
              <Link
                href="/business/dashboard?tab=points"
                onClick={() => {
                  onTopUpPoints?.();
                  onClose();
                }}
                className="ws-btn-primary w-full sm:w-auto px-6 min-h-[44px] inline-flex items-center justify-center gap-2 whitespace-normal text-center"
              >
                <KalaPoinIcon size={14} variant="current" aria-hidden className="shrink-0" />
                Top-up KalaPoin
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void handleConfirmPublish()}
                disabled={publishing || isSuspended || insufficientPoints || !target}
                className="ws-btn-primary w-full sm:w-auto px-6 min-h-[44px] inline-flex items-center justify-center gap-2 whitespace-normal text-center disabled:opacity-50"
              >
                {isReactivate ? (
                  <RotateCw size={14} aria-hidden="true" className="shrink-0" />
                ) : (
                  <Send size={14} aria-hidden="true" className="shrink-0" />
                )}
                {publishing
                  ? `Memproses ${formatPoints(pointCost)}…`
                  : isReactivate
                    ? `Aktifkan Ulang (${formatPoints(pointCost)})`
                    : `Terbitkan Sekarang (${formatPoints(pointCost)})`}
              </button>
            )}
          </>
        )
      }
    >
      {receipt ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4 flex items-start gap-3">
            <CheckCircle2
              size={18}
              className="shrink-0 mt-0.5 text-[var(--status-success)]"
              aria-hidden="true"
            />
            <div className="space-y-1 font-body text-sm text-[var(--text-primary)]">
              <p className="font-medium">
                {receipt.mode === "reactivate"
                  ? "Aktivasi ulang berhasil untuk masa aktif 6 bulan baru."
                  : "Publikasi berhasil untuk masa aktif 6 bulan."}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                KalaPoin terpakai: {formatPoints(receipt.pointsConsumed)} · Sisa KalaPoin:{" "}
                <strong className="tabular-nums text-[var(--text-primary)]">
                  {formatPoints(receipt.availablePoints)}
                </strong>
                . Seluruh perubahan isi dan desain selama masa aktif gratis.
              </p>
            </div>
          </div>

          <div className="ws-card-soft p-4 space-y-3">
            <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">
              Tautan Undangan Publik
            </p>
            <p className="font-mono text-xs text-[var(--text-primary)] break-all bg-[var(--bg-elevated)] rounded-lg border border-[var(--border-subtle)] px-3 py-2">
              {fullPublicUrl}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="ws-btn-secondary min-h-[44px] px-4 w-full sm:w-auto justify-center inline-flex items-center gap-1.5"
              >
                {copiedUrl ? (
                  <Check size={13} aria-hidden="true" className="shrink-0" />
                ) : (
                  <Copy size={13} aria-hidden="true" className="shrink-0" />
                )}
                {copiedUrl ? "Tersalin" : "Salin Tautan"}
              </button>
              <a
                href={whatsappShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="ws-btn-secondary min-h-[44px] px-4 w-full sm:w-auto justify-center inline-flex items-center gap-1.5 whitespace-normal text-center"
              >
                <MessageCircle size={13} aria-hidden="true" className="shrink-0" />
                Bagikan ke WhatsApp
              </a>
              <Link
                href={publicPath}
                target="_blank"
                className="ws-btn-secondary min-h-[44px] px-4 w-full sm:w-auto justify-center inline-flex items-center gap-1.5"
              >
                <ExternalLink size={13} aria-hidden="true" className="shrink-0" />
                Buka Undangan
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {error && (
            <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
          )}

          {isSuspended && (
            <InlineFeedback
              kind="error"
              message="Akun reseller Anda sedang ditangguhkan oleh admin platform sehingga aktivasi sementara dinonaktifkan."
            />
          )}

          <div className="ws-card p-4 space-y-2 font-body text-xs text-[var(--text-secondary)]">
            <p className="font-medium text-sm text-[var(--text-primary)]">
              {isReactivate
                ? "Aktivasi ulang mempertahankan seluruh data lama"
                : "Seluruh template & fitur standar terbuka penuh"}
            </p>
            <p className="leading-relaxed">
              {isReactivate
                ? `Slug /i/${target.slug}, custom domain, tautan tamu, RSVP, ucapan, galeri, dan konten undangan tetap sama. Undangan akan aktif kembali selama ${RESELLER_PUBLICATION_MONTHS} bulan sejak hari ini.`
                : `Semua desain, musik latar, lirik tersinkron, dan mini game aktif otomatis selama ${RESELLER_PUBLICATION_MONTHS} bulan tanpa biaya tambahan. PhotoBooth & PhotoWall tersedia sebagai layanan tambahan KalaPoin terpisah.`}
            </p>
          </div>

          <div className="ws-card-soft p-4 space-y-2.5 font-body text-sm">
            <div className="flex items-center justify-between gap-3 text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <KalaPoinIcon size={15} variant="brand" aria-hidden className="shrink-0" />
                Saldo KalaPoin Tersedia
              </span>
              <span className="tabular-nums text-[var(--text-primary)] shrink-0">
                {formatPoints(availablePoints)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-[var(--text-secondary)]">
              <span className="min-w-0">
                {isReactivate ? "Biaya Aktivasi Ulang (6 Bulan)" : "Biaya Publikasi (6 Bulan)"}
              </span>
              <span className="tabular-nums text-[var(--text-primary)] shrink-0">
                − {formatPoints(pointCost)}
              </span>
            </div>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 font-medium">
              <span className="text-[var(--text-primary)] min-w-0">
                {insufficientPoints ? "Kekurangan KalaPoin" : "Sisa KalaPoin Setelah Aktif"}
              </span>
              <span
                className={`tabular-nums shrink-0 ${
                  insufficientPoints
                    ? "text-[var(--status-error)]"
                    : "text-[var(--status-success)]"
                }`}
              >
                {insufficientPoints
                  ? formatPoints(pointCost - availablePoints)
                  : formatPoints(remainingPoints)}
              </span>
            </div>
          </div>

          {insufficientPoints && (
            <InlineFeedback
              kind="warning"
              message={`KalaPoin Anda saat ini ${formatPoints(availablePoints)}, sedangkan aktivasi membutuhkan ${formatPoints(pointCost)}. Top-up KalaPoin melalui tab KalaPoin di Dashboard Reseller agar undangan dapat diterbitkan.`}
            />
          )}

          <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
            KalaPoin hanya dipotong apabila proses publikasi atau aktivasi ulang berhasil. Jika terjadi
            gangguan sistem, KalaPoin otomatis dikembalikan tanpa pemotongan ganda.
          </p>
        </div>
      )}
    </ModalDialog>
  );
}
