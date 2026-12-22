"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Send,
  Wallet,
} from "lucide-react";
import { formatIdr } from "@/src/modules/billing/packages-catalog";
import type { PremiumFeatureConflict } from "@/src/modules/billing/premium-features";
import {
  RESELLER_CREDIT_TIERS,
  type ResellerPublishTier,
} from "@/src/modules/reseller/credit-helpers";
import { InlineFeedback, ModalDialog } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

export interface ResellerPublishTarget {
  id: string;
  title: string;
  slug: string;
}

export interface ResellerPublishReceipt {
  slug: string;
  tier: ResellerPublishTier;
  costIdr: number;
  balanceIdr: number;
  availableIdr: number;
  publishedAt: string;
}

interface ResellerPublishDialogProps {
  open: boolean;
  workspaceId: string;
  target: ResellerPublishTarget | null;
  availableCreditIdr: number;
  accountStatus: "active" | "suspended";
  defaultTier?: ResellerPublishTier;
  premiumConflicts?: PremiumFeatureConflict[];
  onClose: () => void;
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
      key={`${props.target.id}:${props.defaultTier ?? "basic"}`}
      {...props}
      target={props.target}
    />
  );
}

function ResellerPublishDialogInner({
  open,
  workspaceId,
  target,
  availableCreditIdr,
  accountStatus,
  defaultTier = "basic",
  premiumConflicts = [],
  onClose,
  onPublished,
}: Omit<ResellerPublishDialogProps, "target"> & { target: ResellerPublishTarget }) {
  const toast = useToast();
  const [tier, setTier] = useState<ResellerPublishTier>(defaultTier);
  const [requestKey] = useState<string>(() => makeClientRequestId());
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ResellerPublishReceipt | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const costIdr = RESELLER_CREDIT_TIERS[tier].platformCostIdr;
  const remainingCredit = availableCreditIdr - costIdr;
  const isSuspended = accountStatus === "suspended";
  const insufficientCredit = availableCreditIdr < costIdr;
  const blockedByPremiumConflict = tier === "basic" && premiumConflicts.length > 0;

  const publicPath = receipt ? `/i/${receipt.slug}` : `/i/${target.slug}`;
  const fullPublicUrl =
    typeof window !== "undefined" && publicPath
      ? `${window.location.origin}${publicPath}`
      : publicPath;

  const whatsappShareHref = receipt
    ? `https://wa.me/?text=${encodeURIComponent(
        `Undangan digital telah terbit dan siap dibagikan:\n${fullPublicUrl}`
      )}`
    : "#";

  const handleConfirmPublish = async () => {
    if (isSuspended || insufficientCredit || blockedByPremiumConflict || publishing) {
      return;
    }
    setPublishing(true);
    setError(null);
    try {
      const res = await fetch("/api/business/credits/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: target.id,
          tier,
          clientRequestId: requestKey,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        slug?: string;
        tier?: ResellerPublishTier;
        costIdr?: number;
        balanceIdr?: number;
        availableIdr?: number;
        publishedAt?: string;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Publikasi menggunakan kredit gagal.");
      }

      const publishedReceipt: ResellerPublishReceipt = {
        slug: json.slug ?? target.slug,
        tier: json.tier ?? tier,
        costIdr: Number(json.costIdr ?? costIdr),
        balanceIdr: Number(json.balanceIdr ?? Math.max(0, availableCreditIdr - costIdr)),
        availableIdr: Number(json.availableIdr ?? Math.max(0, availableCreditIdr - costIdr)),
        publishedAt: json.publishedAt ?? new Date().toISOString(),
      };
      setReceipt(publishedReceipt);
      toast.success(`Undangan /i/${publishedReceipt.slug} berhasil diterbitkan.`);
      await onPublished?.(publishedReceipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Koneksi gagal saat menerbitkan undangan.");
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!fullPublicUrl) return;
    await navigator.clipboard.writeText(fullPublicUrl).catch(() => undefined);
    setCopiedUrl(true);
    toast.success("Tautan undangan berhasil disalin.");
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <ModalDialog
      open={open}
      size="md"
      title={receipt ? "Undangan Berhasil Diterbitkan" : "Konfirmasi Publikasi dengan Kredit"}
      description={
        receipt
          ? `Tautan /i/${receipt.slug} kini aktif dan siap dibagikan ke pasangan maupun tamu.`
          : `${target.title} · /i/${target.slug}`
      }
      busy={publishing}
      onClose={onClose}
      footer={
        receipt ? (
          <>
            <button type="button" onClick={onClose} className="btn-editorial-filled !w-auto !px-6">
              Selesai
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              disabled={publishing}
              className="btn-editorial-sm min-h-[40px] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmPublish()}
              disabled={
                publishing ||
                isSuspended ||
                insufficientCredit ||
                blockedByPremiumConflict ||
                !target
              }
              className="btn-editorial-filled !w-auto !px-6 min-h-[40px] inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Send size={14} aria-hidden="true" />
              {publishing ? "Mereservasi Kredit & Menerbitkan…" : "Terbitkan Sekarang"}
            </button>
          </>
        )
      }
    >
      {receipt ? (
        <div className="space-y-4">
          <div className="border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4 flex items-start gap-3">
            <CheckCircle2
              size={18}
              className="shrink-0 mt-0.5 text-[var(--status-success)]"
              aria-hidden="true"
            />
            <div className="space-y-1 font-body text-sm text-[var(--text-primary)]">
              <p className="font-medium">
                Publikasi paket {receipt.tier === "premium" ? "Premium" : "Basic"} berhasil dicatat.
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Kredit terpakai {formatIdr(receipt.costIdr)} · Sisa saldo tersedia{" "}
                <strong className="tabular-nums text-[var(--text-primary)]">
                  {receipt.availableIdr > 0 ? formatIdr(receipt.availableIdr) : "Rp0"}
                </strong>
                . Perubahan konten draft selanjutnya tetap gratis.
              </p>
            </div>
          </div>

          <div className="border border-[var(--border)] bg-[var(--bg-primary)] p-4 space-y-3">
            <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
              Tautan Undangan Publik
            </p>
            <p className="font-mono text-xs text-[var(--text-primary)] break-all bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2">
              {fullPublicUrl}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="btn-editorial-sm inline-flex items-center gap-1.5"
              >
                {copiedUrl ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                {copiedUrl ? "Tersalin" : "Salin Tautan"}
              </button>
              <a
                href={whatsappShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-editorial-sm inline-flex items-center gap-1.5"
              >
                <MessageCircle size={13} aria-hidden="true" />
                Bagikan ke WhatsApp
              </a>
              <Link
                href={publicPath}
                target="_blank"
                className="btn-editorial-sm inline-flex items-center gap-1.5"
              >
                <ExternalLink size={13} aria-hidden="true" />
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
              message="Akun reseller Anda sedang ditangguhkan oleh admin platform sehingga publikasi sementara dinonaktifkan."
            />
          )}

          {/* Tier Selection */}
          <fieldset className="space-y-2" disabled={publishing}>
            <legend className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              Pilih Paket Kredit Publikasi
            </legend>
            <div className="grid sm:grid-cols-2 gap-3">
              {(["basic", "premium"] as const).map((optKey) => {
                const opt = RESELLER_CREDIT_TIERS[optKey];
                const selected = tier === optKey;
                return (
                  <label
                    key={optKey}
                    className={`border p-4 cursor-pointer transition-colors block space-y-1 ${
                      selected
                        ? "border-[var(--text-primary)] bg-[var(--bg-primary)]"
                        : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg text-[var(--text-primary)]">
                        {opt.label}
                      </span>
                      <input
                        type="radio"
                        name="reseller-publish-tier"
                        value={optKey}
                        checked={selected}
                        onChange={() => setTier(optKey)}
                        className="accent-[var(--text-primary)]"
                      />
                    </div>
                    <p className="font-body text-sm font-medium tabular-nums text-[var(--text-primary)]">
                      {formatIdr(opt.platformCostIdr)}{" "}
                      <span className="font-normal text-xs text-[var(--text-tertiary)]">
                        / publikasi
                      </span>
                    </p>
                    <p className="font-body text-xs text-[var(--text-secondary)]">
                      {optKey === "premium"
                        ? "Mendukung template & fitur Premium (lirik, mini game)."
                        : "Untuk template & fitur standar tanpa add-on berbayar."}
                    </p>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {blockedByPremiumConflict && (
            <div className="border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3.5 space-y-1.5 font-body text-xs">
              <p className="font-medium text-[var(--status-warning)] flex items-center gap-1.5">
                <AlertTriangle size={14} aria-hidden="true" />
                Draft memakai template atau fitur Premium
              </p>
              <ul className="list-disc pl-4 text-[var(--text-secondary)] space-y-0.5">
                {premiumConflicts.map((c) => (
                  <li key={c.code}>{c.label}</li>
                ))}
              </ul>
              <p className="text-[var(--text-secondary)]">
                Pilih paket <strong>Premium ({formatIdr(RESELLER_CREDIT_TIERS.premium.platformCostIdr)})</strong>{" "}
                atau nonaktifkan fitur Premium tersebut di editor terlebih dahulu.
              </p>
            </div>
          )}

          {/* Balance Breakdown */}
          <div className="border border-[var(--border)] bg-[var(--bg-primary)] p-4 space-y-2.5 font-body text-sm">
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Wallet size={14} aria-hidden="true" />
                Saldo Kredit Tersedia
              </span>
              <span className="tabular-nums text-[var(--text-primary)]">
                {availableCreditIdr > 0 ? formatIdr(availableCreditIdr) : "Rp0"}
              </span>
            </div>
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>Biaya Publikasi ({RESELLER_CREDIT_TIERS[tier].label})</span>
              <span className="tabular-nums text-[var(--text-primary)]">
                − {formatIdr(costIdr)}
              </span>
            </div>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between font-medium">
              <span className="text-[var(--text-primary)]">
                {insufficientCredit ? "Kekurangan Saldo" : "Sisa Saldo Setelah Terbit"}
              </span>
              <span
                className={`tabular-nums ${
                  insufficientCredit ? "text-[var(--status-error)]" : "text-[var(--status-success)]"
                }`}
              >
                {insufficientCredit
                  ? formatIdr(costIdr - availableCreditIdr)
                  : remainingCredit > 0
                    ? formatIdr(remainingCredit)
                    : "Rp0"}
              </span>
            </div>
          </div>

          {insufficientCredit && (
            <InlineFeedback
              kind="warning"
              message={`Saldo tersedia belum mencukupi untuk paket ${RESELLER_CREDIT_TIERS[tier].label} (${formatIdr(costIdr)}). Lakukan top-up transfer dan konfirmasi ke admin KalaNikah terlebih dahulu—draft Anda tetap aman tanpa potongan biaya.`}
            />
          )}

          <p className="font-body text-[11px] text-[var(--text-tertiary)] leading-relaxed">
            Kredit hanya dipotong apabila undangan berhasil diterbitkan. Jika terjadi gangguan,
            reservasi kredit dikembalikan otomatis tanpa pemotongan ganda.
          </p>
        </div>
      )}
    </ModalDialog>
  );
}
