"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Send, ShieldAlert, Wallet } from "lucide-react";
import { formatIdr } from "@/src/modules/billing/packages-catalog";
import {
  RESELLER_CREDIT_TIERS,
  type ResellerCreditEntryType,
  type ResellerPublishTier,
} from "@/src/modules/reseller/credit-helpers";
import type { ResellerCreditSnapshot } from "@/src/modules/reseller/credits";

export interface SimpleResellerInvitation {
  id: string;
  slug: string;
  title: string;
  status: string;
  primaryEventDate: string | null;
}

interface ResellerCreditsPanelProps {
  workspaceId: string;
  accountStatus: "active" | "suspended";
  invitations: SimpleResellerInvitation[];
  onPublished?: () => Promise<void> | void;
}

const ENTRY_LABELS: Record<ResellerCreditEntryType, string> = {
  topup: "Top-up",
  reserve: "Reservasi",
  consume: "Pemakaian",
  release: "Pengembalian Reservasi",
  refund: "Refund",
  adjustment: "Penyesuaian",
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function makeClientRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function ResellerCreditsPanel({
  workspaceId,
  accountStatus,
  invitations,
  onPublished,
}: ResellerCreditsPanelProps) {
  const draftInvitations = invitations.filter((inv) => inv.status === "draft");

  const [snapshot, setSnapshot] = useState<ResellerCreditSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedInvId, setSelectedInvId] = useState(draftInvitations[0]?.id ?? "");
  const [selectedTier, setSelectedTier] = useState<ResellerPublishTier>("basic");
  const [publishing, setPublishing] = useState(false);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/business/credits?workspaceId=${encodeURIComponent(workspaceId)}`,
        { cache: "no-store" }
      );
      const body = (await res.json()) as ResellerCreditSnapshot & { error?: string };
      if (!res.ok) {
        setError(body.error ?? "Gagal memuat saldo kredit reseller.");
      } else {
        setSnapshot(body);
      }
    } catch {
      setError("Koneksi gagal saat memuat saldo kredit.");
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/business/credits?workspaceId=${encodeURIComponent(workspaceId)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const body = (await res.json()) as ResellerCreditSnapshot & { error?: string };
        if (!active) return;
        if (!res.ok) {
          setError(body.error ?? "Gagal memuat saldo kredit reseller.");
        } else {
          setSnapshot(body);
        }
      })
      .catch(() => {
        if (active) setError("Koneksi gagal saat memuat saldo kredit.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspaceId]);

  const effectiveSelectedInvId =
    selectedInvId && draftInvitations.some((inv) => inv.id === selectedInvId)
      ? selectedInvId
      : (draftInvitations[0]?.id ?? "");

  const handlePublishWithCredit = async () => {
    if (accountStatus === "suspended" || !effectiveSelectedInvId || publishing) return;
    setPublishing(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/business/credits/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: effectiveSelectedInvId,
          tier: selectedTier,
          clientRequestId: makeClientRequestId(),
        }),
      });
      const body = (await res.json()) as {
        error?: string;
        slug?: string;
        costIdr?: number;
      };
      if (!res.ok) {
        setError(body.error ?? "Publikasi menggunakan kredit gagal.");
      } else {
        setNotice(
          `Undangan /i/${body.slug} berhasil diterbitkan. Kredit terpakai ${formatIdr(body.costIdr ?? 0)}.`
        );
        setSelectedInvId("");
        await loadSnapshot();
        await onPublished?.();
      }
    } catch {
      setError("Koneksi gagal saat menerbitkan undangan.");
    } finally {
      setPublishing(false);
    }
  };

  const selectedCost = RESELLER_CREDIT_TIERS[selectedTier].platformCostIdr;
  const availableIdr = snapshot?.availableIdr ?? 0;
  const isSuspended = accountStatus === "suspended" || snapshot?.workspaceStatus === "suspended";

  return (
    <div className="space-y-6">
      {isSuspended && (
        <div className="border border-[var(--status-error-border)] bg-[var(--bg-elevated)] px-4 py-3 flex items-start gap-2.5 font-body text-sm text-[var(--status-error)]">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Akun reseller Anda sedang ditangguhkan. Publikasi menggunakan kredit dinonaktifkan
            hingga akun diaktifkan kembali oleh admin.
          </span>
        </div>
      )}

      {/* Balance summary */}
      <div className="grid sm:grid-cols-3 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        <div className="p-6 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] flex items-center gap-1.5">
            <Wallet size={13} aria-hidden="true" />
            Saldo Tersedia
          </p>
          <p className="font-display text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {loading ? "…" : availableIdr > 0 ? formatIdr(availableIdr) : "Rp0"}
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Tidak kedaluwarsa selama akun reseller aktif.
          </p>
        </div>
        <div className="p-6 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
            Saldo Tertahan
          </p>
          <p className="font-display text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {loading ? "…" : (snapshot?.reservedIdr ?? 0) > 0 ? formatIdr(snapshot?.reservedIdr ?? 0) : "Rp0"}
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Otomatis dikembalikan jika publikasi gagal.
          </p>
        </div>
        <div className="p-6 space-y-2">
          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
            Biaya Publikasi Platform
          </p>
          <div className="font-body text-sm text-[var(--text-primary)] space-y-1 tabular-nums">
            <div className="flex justify-between">
              <span>Basic</span>
              <span className="font-medium">{formatIdr(RESELLER_CREDIT_PRICING_COST.basic)}</span>
            </div>
            <div className="flex justify-between">
              <span>Premium</span>
              <span className="font-medium">{formatIdr(RESELLER_CREDIT_PRICING_COST.premium)}</span>
            </div>
          </div>
          <p className="font-body text-[11px] text-[var(--text-tertiary)]">
            Draft &amp; edit gratis — kredit hanya dipotong saat terbit.
          </p>
        </div>
      </div>

      {notice && (
        <div className="border border-emerald-700/30 bg-emerald-50 px-4 py-3 font-body text-sm text-emerald-900">
          {notice}
        </div>
      )}
      {error && (
        <div className="border border-red-700/30 bg-red-50 px-4 py-3 font-body text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Publish draft with credit */}
      <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Terbitkan Draft dengan Kredit
            </h2>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Penambahan saldo kredit dilakukan secara manual oleh admin KalaNikah setelah transfer
              terverifikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            className="btn-editorial-sm inline-flex items-center gap-1.5"
            disabled={loading}
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Muat Ulang
          </button>
        </div>

        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 space-y-1.5">
            <label
              htmlFor="rc-invitation"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Pilih Draft Undangan
            </label>
            <select
              id="rc-invitation"
              value={effectiveSelectedInvId}
              onChange={(e) => setSelectedInvId(e.target.value)}
              disabled={isSuspended || draftInvitations.length === 0}
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2.5 font-body text-sm text-[var(--text-primary)] disabled:opacity-50"
            >
              {draftInvitations.length === 0 ? (
                <option value="">Tidak ada draft siap diterbitkan</option>
              ) : (
                draftInvitations.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.title} (/i/{inv.slug})
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="rc-tier"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Paket Publikasi
            </label>
            <select
              id="rc-tier"
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value as ResellerPublishTier)}
              disabled={isSuspended}
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2.5 font-body text-sm text-[var(--text-primary)] disabled:opacity-50"
            >
              <option value="basic">Basic — {formatIdr(RESELLER_CREDIT_PRICING_COST.basic)}</option>
              <option value="premium">Premium — {formatIdr(RESELLER_CREDIT_PRICING_COST.premium)}</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <button
              type="button"
              onClick={() => void handlePublishWithCredit()}
              disabled={isSuspended || publishing || !effectiveSelectedInvId || availableIdr < selectedCost}
              className="btn-editorial-filled w-full inline-flex items-center justify-center gap-2 min-h-[42px] disabled:opacity-50"
            >
              <Send size={14} aria-hidden="true" />
              {publishing ? "Memproses…" : "Terbitkan"}
            </button>
          </div>
        </div>
      </div>

      {/* Immutable Ledger History */}
      <div className="border border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="border-b border-[var(--border-subtle)] px-6 py-4">
          <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
            Riwayat Penggunaan Kredit
          </h3>
        </div>
        {!snapshot || snapshot.ledger.length === 0 ? (
          <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
            Belum ada riwayat transaksi kredit pada akun ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse font-body text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                  <th className="px-4 py-2.5 text-left font-medium text-[var(--text-primary)]">Waktu</th>
                  <th className="px-4 py-2.5 text-left font-medium text-[var(--text-primary)]">Jenis</th>
                  <th className="px-4 py-2.5 text-left font-medium text-[var(--text-primary)]">Catatan</th>
                  <th className="px-4 py-2.5 text-right font-medium text-[var(--text-primary)]">Nominal</th>
                  <th className="px-4 py-2.5 text-right font-medium text-[var(--text-primary)]">Saldo Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {snapshot.ledger.map((row) => {
                  const isCredit =
                    row.entryType === "topup" ||
                    row.entryType === "refund" ||
                    row.entryType === "release";
                  return (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)] whitespace-nowrap">
                        {formatDateTime(row.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)] whitespace-nowrap">
                        {ENTRY_LABELS[row.entryType] ?? row.entryType}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                        {row.note || row.referenceType}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right tabular-nums whitespace-nowrap ${
                          isCredit ? "text-emerald-700" : "text-[var(--text-primary)]"
                        }`}
                      >
                        {isCredit ? "+" : "−"}
                        {formatIdr(row.amountIdr)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap text-[var(--text-primary)]">
                        {row.balanceAfterIdr > 0 ? formatIdr(row.balanceAfterIdr) : "Rp0"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const RESELLER_CREDIT_PRICING_COST = {
  basic: RESELLER_CREDIT_TIERS.basic.platformCostIdr,
  premium: RESELLER_CREDIT_TIERS.premium.platformCostIdr,
};
