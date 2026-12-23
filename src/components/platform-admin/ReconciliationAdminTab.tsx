"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { formatIdr } from "@/src/modules/billing/packages-catalog";
import type { PaymentReconciliationReport } from "@/src/modules/billing/reconciliation";
import { getErrorMessage } from "@/src/lib/errors";
import {
  EmptyState,
  InlineFeedback,
  LoadingRows,
  StatusText,
} from "@/src/components/ui/primitives";

export function ReconciliationAdminTab() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [report, setReport] = useState<PaymentReconciliationReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    const res = await fetch("/api/platform-admin/reconciliation", { cache: "no-store" });
    const json = (await res.json().catch(() => ({}))) as PaymentReconciliationReport & {
      error?: string;
    };
    if (!res.ok) {
      throw new Error(json.error || "Gagal memuat laporan rekonsiliasi.");
    }
    return json;
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const json = await fetchReport();
      setReport(json);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Gagal memuat laporan rekonsiliasi."));
    } finally {
      setRefreshing(false);
    }
  }, [fetchReport]);

  useEffect(() => {
    let active = true;
    fetchReport()
      .then((json) => {
        if (!active) return;
        setReport(json);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(getErrorMessage(err, "Gagal memuat laporan rekonsiliasi."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchReport]);

  if (loading) {
    return (
      <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
        <LoadingRows rows={4} />
      </section>
    );
  }

  if (errorMsg) {
    return (
      <InlineFeedback
        kind="error"
        message={errorMsg}
        onDismiss={() => setErrorMsg(null)}
      />
    );
  }

  if (!report) return null;

  const { summary, anomalies } = report;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
        <div className="space-y-1">
          <h2 className="font-display text-lg text-[var(--text-primary)]">
            Rekonsiliasi Pembayaran & Poin (Hanya Baca)
          </h2>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Pemeriksaan otomatis lintas transaksi Personal, pesanan poin Reseller, buku besar poin, dan hak akses tanpa mengubah data apa pun.
            {report.generatedAt
              ? ` Terakhir diperiksa: ${new Date(report.generatedAt).toLocaleString("id-ID")}.`
              : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusText
            tone={summary.totalAnomalies === 0 ? "success" : "warning"}
            label={
              summary.totalAnomalies === 0
                ? "Semua Data Konsisten"
                : `${summary.totalAnomalies} Temuan Perlu Dicek`
            }
          />
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            className="btn-editorial-sm inline-flex items-center gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Memeriksa..." : "Periksa Ulang"}
          </button>
        </div>
      </div>

      {report.truncatedWarning && (
        <InlineFeedback
          kind="info"
          message="Jumlah baris melebihi batas pemeriksaan 5.000 baris terbaru per tabel; jalankan query SQL penuh jika memerlukan audit historis lengkap."
        />
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        <div className="p-4 space-y-1">
          <p className="font-body text-xs text-[var(--text-tertiary)]">Order Reseller Lunas Tanpa Poin</p>
          <p className="font-display text-2xl tabular-nums">{summary.paidResellerOrdersMissingGrant}</p>
        </div>
        <div className="p-4 space-y-1">
          <p className="font-body text-xs text-[var(--text-tertiary)]">Selisih Saldo vs Ledger Poin</p>
          <p className="font-display text-2xl tabular-nums">{summary.resellerPointBalanceDrift}</p>
        </div>
        <div className="p-4 space-y-1">
          <p className="font-body text-xs text-[var(--text-tertiary)]">Order Personal Lunas Tanpa Akses</p>
          <p className="font-display text-2xl tabular-nums">{summary.paidPersonalOrdersMissingEntitlement}</p>
        </div>
        <div className="p-4 space-y-1">
          <p className="font-body text-xs text-[var(--text-tertiary)]">Pending &gt; 24 Jam / Reservasi Menggantung</p>
          <p className="font-display text-2xl tabular-nums">
            {summary.stalePendingOrders} / {summary.stuckReservedPoints}
          </p>
        </div>
      </div>

      {summary.totalAnomalies === 0 ? (
        <EmptyState
          eyebrow="Rekonsiliasi"
          title="Tidak ada ketidaksesuaian pembayaran atau poin"
          description="Seluruh pesanan lunas, ledger poin reseller, dan hak akses undangan Personal terpantau sinkron."
        />
      ) : (
        <div className="space-y-5">
          {anomalies.paidResellerOrdersMissingGrant.length > 0 && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                <h3 className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Order Poin Reseller Lunas Tanpa Catatan Pemberian Poin ({anomalies.paidResellerOrdersMissingGrant.length})
                </h3>
              </div>
              <table className="w-full text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Kode Order</th>
                    <th className="px-4 py-2.5 font-medium text-right">Poin</th>
                    <th className="px-4 py-2.5 font-medium text-right">Nominal</th>
                    <th className="px-4 py-2.5 font-medium">Penyebab</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {anomalies.paidResellerOrdersMissingGrant.map((item) => (
                    <tr key={item.orderId}>
                      <td className="px-4 py-2.5 font-mono">{item.orderCode}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.pointsAmount}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatIdr(item.priceIdr)}</td>
                      <td className="px-4 py-2.5 font-mono text-[var(--text-secondary)]">{item.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {anomalies.ledgerPurchasesWithUnpaidOrder.length > 0 && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                <h3 className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Ledger Purchase Terkait Order Non-Lunas / Refund ({anomalies.ledgerPurchasesWithUnpaidOrder.length})
                </h3>
              </div>
              <table className="w-full text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Kode Order</th>
                    <th className="px-4 py-2.5 font-medium">Status Order</th>
                    <th className="px-4 py-2.5 font-medium text-right">Poin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {anomalies.ledgerPurchasesWithUnpaidOrder.map((item) => (
                    <tr key={item.ledgerId}>
                      <td className="px-4 py-2.5 font-mono">{item.orderCode ?? item.orderId}</td>
                      <td className="px-4 py-2.5">{item.orderStatus ?? "tidak ditemukan"}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {anomalies.resellerPointBalanceDrift.length > 0 && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                <h3 className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Selisih Akun Saldo Poin vs Rekap Ledger ({anomalies.resellerPointBalanceDrift.length})
                </h3>
              </div>
              <table className="w-full text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Workspace</th>
                    <th className="px-4 py-2.5 font-medium text-right">Saldo Akun</th>
                    <th className="px-4 py-2.5 font-medium text-right">Saldo Ledger</th>
                    <th className="px-4 py-2.5 font-medium text-right">Selisih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {anomalies.resellerPointBalanceDrift.map((item) => (
                    <tr key={item.workspaceId}>
                      <td className="px-4 py-2.5 font-mono">{item.workspaceId}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.accountBalancePoints}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.ledgerComputedBalancePoints}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.balanceDriftPoints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {anomalies.stuckReservedPoints.length > 0 && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                <h3 className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Poin Berstatus Reservasi Aktif / Menggantung ({anomalies.stuckReservedPoints.length})
                </h3>
              </div>
              <table className="w-full text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Workspace</th>
                    <th className="px-4 py-2.5 font-medium text-right">Total Saldo</th>
                    <th className="px-4 py-2.5 font-medium text-right">Reservasi</th>
                    <th className="px-4 py-2.5 font-medium text-right">Tersedia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {anomalies.stuckReservedPoints.map((item) => (
                    <tr key={item.workspaceId}>
                      <td className="px-4 py-2.5 font-mono">{item.workspaceId}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.balancePoints}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.reservedPoints}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.availablePoints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {anomalies.paidPersonalOrdersMissingEntitlement.length > 0 && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                <h3 className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Order Personal Lunas Tanpa Hak Akses Aktif ({anomalies.paidPersonalOrdersMissingEntitlement.length})
                </h3>
              </div>
              <table className="w-full text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Kode Order</th>
                    <th className="px-4 py-2.5 font-medium">Paket</th>
                    <th className="px-4 py-2.5 font-medium text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {anomalies.paidPersonalOrdersMissingEntitlement.map((item) => (
                    <tr key={item.orderId}>
                      <td className="px-4 py-2.5 font-mono">{item.orderCode}</td>
                      <td className="px-4 py-2.5 font-mono">{item.packageCode}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatIdr(item.finalAmountIdr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {anomalies.activeEntitlementsWithUnpaidOrder.length > 0 && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                <h3 className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Hak Akses Aktif dengan Order Tidak Lunas ({anomalies.activeEntitlementsWithUnpaidOrder.length})
                </h3>
              </div>
              <table className="w-full text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Paket</th>
                    <th className="px-4 py-2.5 font-medium">Kode Order</th>
                    <th className="px-4 py-2.5 font-medium">Status Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {anomalies.activeEntitlementsWithUnpaidOrder.map((item) => (
                    <tr key={item.entitlementId}>
                      <td className="px-4 py-2.5 font-mono">{item.packageCode}</td>
                      <td className="px-4 py-2.5 font-mono">{item.orderCode ?? item.sourceOrderId ?? "—"}</td>
                      <td className="px-4 py-2.5">{item.orderStatus ?? "tidak ditemukan"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {anomalies.stalePendingOrders.length > 0 && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                <h3 className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Pesanan Pending Lebih dari 24 Jam ({anomalies.stalePendingOrders.length})
                </h3>
              </div>
              <table className="w-full text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Jalur</th>
                    <th className="px-4 py-2.5 font-medium">Kode Order</th>
                    <th className="px-4 py-2.5 font-medium">Paket</th>
                    <th className="px-4 py-2.5 font-medium text-right">Nominal</th>
                    <th className="px-4 py-2.5 font-medium text-right">Usia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {anomalies.stalePendingOrders.map((item) => (
                    <tr key={`${item.scope}:${item.orderId}`}>
                      <td className="px-4 py-2.5">{item.scope === "personal" ? "Personal" : "Reseller Poin"}</td>
                      <td className="px-4 py-2.5 font-mono">{item.orderCode}</td>
                      <td className="px-4 py-2.5 font-mono">{item.packageCode}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatIdr(item.amountIdr)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{item.ageHours} jam</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
