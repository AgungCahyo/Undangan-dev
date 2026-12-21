"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Send, Wallet } from "lucide-react";
import { formatIdr } from "@/src/modules/billing/packages-catalog";
import {
  RESELLER_CREDIT_TIERS,
  type ResellerCreditEntryType,
  type ResellerPublishTier,
} from "@/src/modules/reseller/credit-helpers";
import type { ResellerCreditSnapshot } from "@/src/modules/reseller/credits";
import type { ResellerInvitationRow } from "@/src/modules/reseller/supabase-reseller";

interface ResellerCreditsPanelProps {
  workspaceId: string;
  invitations: ResellerInvitationRow[];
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
  invitations,
  onPublished,
}: ResellerCreditsPanelProps) {
  const [snapshot, setSnapshot] = useState<ResellerCreditSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedInvId, setSelectedInvId] = useState(invitations[0]?.id ?? "");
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
    const url = `/api/business/credits?workspaceId=${encodeURIComponent(workspaceId)}`;
    fetch(url, { cache: "no-store" })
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

  const handlePublishWithCredit = async () => {
    if (!selectedInvId || publishing) return;
    setPublishing(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/business/credits/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: selectedInvId,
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

  return (
    <div className="space-y-6">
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
            Tidak kedaluwarsa selama akun mitra aktif.
          </p>
        </div>
        <div className="p-6 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
            Saldo Direservasi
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
            Tarif Publikasi Mitra
          </p>
          <div className="font-body text-sm text-[var(--text-primary)] space-y-1 tabular-nums">
            <div className="flex justify-between">
              <span>Basic</span>
              <span className="font-medium">{formatIdr(RESELLER_CREDIT_TIERS.basic.platformCostIdr)}</span>
            </div>
            <div className="flex justify-between">
              <span>Premium</span>
              <span className="font-medium">{formatIdr(RESELLER_CREDIT_TIERS.premium.platformCostIdr)}</span>
            </div>
          </div>
          <p className="font-body text-[11px] text-[var(--text-tertiary)]">
            Draft &amp; edit gratis — kredit hanya dipotong saat terbit.
          </p>
        </div>
      </div>

      {notice ? (
        <div className="border border-emerald-700/30 bg-emerald-50 px-4 py-3 font-body text-sm text-emerald-900">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div className="border border-red-700/30 bg-red-50 px-4 py-3 font-body text-sm text-red-900">
          {error}
        </div>
      ) : null}

      {/* Publish with credit */}
      <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Terbitkan dengan Kredit Prabayar
            </h2>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Top-up saldo dilakukan melalui verifikasi admin platform sebelum gateway pembayaran aktif penuh.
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
            <label htmlFor="rc-invitation" className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              Pilih Undangan
            </label>
            <select
              id="rc-invitation"
              value={selectedInvId}
              onChange={(e) => setSelectedInvId(e.target.value)}
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2.5 font-body text-sm text-[var(--text-primary)]"
            >
              {invitations.length === 0 ? (
                <option value="">Belum ada undangan</option>
              ) : (
                invitations.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.title} ({inv.status})
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="rc-tier" className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              Paket Publikasi
            </label>
            <select
              id="rc-tier"
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value as ResellerPublishTier)}
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2.5 font-body text-sm text-[var(--text-primary)]"
            >
              <option value="basic">Basic — {formatIdr(RESELLER_CREDIT_TIERS.basic.platformCostIdr)}</option>
              <option value="premium">Premium — {formatIdr(RESELLER_CREDIT_TIERS.premium.platformCostIdr)}</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <button
              type="button"
              onClick={() => void handlePublishWithCredit()}
              disabled={publishing || !selectedInvId || availableIdr < selectedCost}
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
            Riwayat Mutasi Kredit (Audit Ledger)
          </h3>
        </div>
        {!snapshot || snapshot.ledger.length === 0 ? (
          <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
            Belum ada riwayat transaksi kredit pada workspace ini.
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
                  const isCredit = row.entryType === "topup" || row.entryType === "refund" || row.entryType === "release";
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
