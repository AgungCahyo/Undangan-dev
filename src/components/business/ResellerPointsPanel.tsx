"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Coins, CreditCard, ExternalLink, RefreshCw, RotateCw, Send, ShieldAlert, ShoppingBag } from "lucide-react";
import { formatIdr } from "@/src/modules/billing/packages-catalog";
import {
  RESELLER_POINT_ENTRY_LABELS,
  RESELLER_PUBLICATION_MONTHS,
  formatPoints,
  isPointAdditionEntry,
} from "@/src/modules/reseller/point-helpers";
import type {
  ResellerPointOrderRow,
  ResellerPointPackageRow,
  ResellerPointSnapshot,
} from "@/src/modules/reseller/points";
import { InlineFeedback, StatusText, TableSkeleton, type StatusTone } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { loadMidtransSnapScript } from "@/src/components/dashboard/billing/midtrans-client";
import { ResellerPublishDialog, type ResellerPublishTarget } from "./ResellerPublishDialog";
import { ResellerPhotoAddonsPanel } from "./ResellerPhotoAddonsPanel";

export interface SimpleResellerInvitation {
  id: string;
  slug: string;
  title: string;
  status: string;
  primaryEventDate: string | null;
  publishedAt?: string | null;
  expiresAt?: string | null;
  renewalCount?: number;
  isExpired?: boolean;
  addons?: {
    photoBooth: boolean;
    photoWall: boolean;
  };
}

interface MidtransClientConfig {
  clientKey: string;
  isProduction: boolean;
  configured: boolean;
}

interface ResellerPointsPanelProps {
  workspaceId: string;
  accountStatus: "active" | "suspended";
  invitations: SimpleResellerInvitation[];
  initialSnapshot?: ResellerPointSnapshot | null;
  midtransConfig?: MidtransClientConfig;
  onUpdated?: () => Promise<void> | void;
}

const ALLOWED_MIDTRANS_SUFFIXES = [".midtrans.com", ".veritrans.co.id"] as const;

function isSafeMidtransUrl(raw?: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_MIDTRANS_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

const ORDER_STATUS_META: Record<
  "pending" | "paid" | "cancelled" | "expired" | "refunded",
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Menunggu Verifikasi", tone: "warning" },
  paid: { label: "Poin Ditambahkan", tone: "success" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
  expired: { label: "Kedaluwarsa", tone: "neutral" },
  refunded: { label: "Dikembalikan", tone: "info" },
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

function makeOrderClientRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  }
  return `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function ResellerPointsPanel({
  workspaceId,
  accountStatus,
  invitations,
  initialSnapshot = null,
  midtransConfig,
  onUpdated,
}: ResellerPointsPanelProps) {
  const toast = useToast();
  const midtransEnabled = Boolean(midtransConfig?.configured && midtransConfig.clientKey);
  const activatableInvitations = invitations.filter(
    (inv) => inv.status === "draft" || Boolean(inv.isExpired)
  );

  const [fetchedSnapshot, setFetchedSnapshot] = useState<ResellerPointSnapshot | null>(null);
  const [loadingState, setLoadingState] = useState(initialSnapshot === null);
  const [error, setError] = useState<string | null>(null);
  const [selectedInvId, setSelectedInvId] = useState(activatableInvitations[0]?.id ?? "");
  const [publishDialogTarget, setPublishDialogTarget] = useState<ResellerPublishTarget | null>(null);
  const [orderingPackageId, setOrderingPackageId] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [fallbackRedirects, setFallbackRedirects] = useState<Record<string, string>>({});
  const [orderNote, setOrderNote] = useState("");
  const autoSyncedRef = useRef(false);

  const snapshot = fetchedSnapshot ?? initialSnapshot;
  const loading = loadingState && snapshot === null;

  const loadSnapshot = useCallback(async () => {
    setLoadingState(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/business/points?workspaceId=${encodeURIComponent(workspaceId)}`,
        { cache: "no-store" }
      );
      const body = (await res.json()) as ResellerPointSnapshot & { error?: string };
      if (!res.ok) {
        setError(body.error ?? "Gagal memuat saldo poin reseller.");
      } else {
        setFetchedSnapshot(body);
      }
    } catch {
      setError("Koneksi gagal saat memuat saldo poin.");
    } finally {
      setLoadingState(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    if (initialSnapshot !== null) return;
    let active = true;
    fetch(`/api/business/points?workspaceId=${encodeURIComponent(workspaceId)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const body = (await res.json()) as ResellerPointSnapshot & { error?: string };
        if (!active) return;
        if (!res.ok) {
          setError(body.error ?? "Gagal memuat saldo poin reseller.");
        } else {
          setFetchedSnapshot(body);
        }
      })
      .catch(() => {
        if (active) setError("Koneksi gagal saat memuat saldo poin.");
      })
      .finally(() => {
        if (active) setLoadingState(false);
      });
    return () => {
      active = false;
    };
  }, [workspaceId, initialSnapshot]);

  const effectiveSelectedInvId =
    selectedInvId && activatableInvitations.some((inv) => inv.id === selectedInvId)
      ? selectedInvId
      : (activatableInvitations[0]?.id ?? "");

  const selectedInvitation =
    activatableInvitations.find((inv) => inv.id === effectiveSelectedInvId) ?? null;

  const availablePoints = snapshot?.availablePoints ?? 0;
  const reservedPoints = snapshot?.reservedPoints ?? 0;
  const isSuspended = accountStatus === "suspended" || snapshot?.workspaceStatus === "suspended";

  const syncOrderStatus = useCallback(
    async (orderId: string, options?: { silent?: boolean }) => {
      if (!options?.silent) setSyncingOrderId(orderId);
      try {
        const res = await fetch(
          `/api/business/points/orders/${encodeURIComponent(orderId)}/sync`,
          { method: "POST" }
        );
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          order?: ResellerPointOrderRow;
          pointsGranted?: boolean;
        };
        if (!res.ok) {
          if (!options?.silent) {
            toast.error(body.error ?? "Gagal memeriksa status pembayaran.");
          }
          return;
        }
        await loadSnapshot();
        if (body.pointsGranted || body.order?.status === "paid") {
          await onUpdated?.();
          toast.success(
            body.order
              ? `Pembayaran ${body.order.orderCode} berhasil diverifikasi. ${formatPoints(body.order.pointsAmount)} telah ditambahkan.`
              : "Pembayaran berhasil diverifikasi. Poin telah ditambahkan."
          );
        } else if (!options?.silent) {
          if (body.order?.status === "expired") {
            toast.info("Transaksi telah kedaluwarsa. Silakan buat pesanan baru.");
          } else if (body.order?.status === "cancelled") {
            toast.info("Transaksi telah dibatalkan.");
          } else {
            toast.info("Pembayaran masih menunggu penyelesaian.");
          }
        }
      } catch {
        if (!options?.silent) {
          toast.error("Koneksi gagal saat memeriksa status pembayaran.");
        }
      } finally {
        if (!options?.silent) setSyncingOrderId(null);
      }
    },
    [loadSnapshot, onUpdated, toast]
  );

  // Auto-sync the most recent pending Midtrans order once when returning to this tab.
  useEffect(() => {
    if (!midtransEnabled || autoSyncedRef.current || !snapshot) return;
    const pendingMidtrans = snapshot.orders.find(
      (ord) =>
        ord.status === "pending" &&
        (ord.paymentProvider === "midtrans" || ord.paymentMethod === "midtrans_snap")
    );
    if (!pendingMidtrans) return;
    autoSyncedRef.current = true;
    let active = true;
    fetch(`/api/business/points/orders/${encodeURIComponent(pendingMidtrans.id)}/sync`, {
      method: "POST",
    })
      .then(async (res) => {
        if (!active || !res.ok) return;
        const body = (await res.json().catch(() => ({}))) as {
          pointsGranted?: boolean;
          order?: ResellerPointOrderRow;
        };
        if (!active) return;
        if (body.pointsGranted || (body.order && body.order.status !== "pending")) {
          await loadSnapshot();
          if (body.pointsGranted) {
            await onUpdated?.();
            toast.success(
              `Pembayaran ${pendingMidtrans.orderCode} terverifikasi. Poin telah ditambahkan.`
            );
          }
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [midtransEnabled, snapshot, loadSnapshot, onUpdated, toast]);

  const payOrderWithMidtrans = useCallback(
    async (orderId: string, orderCode?: string) => {
      if (!midtransConfig?.configured || !midtransConfig.clientKey) {
        setError("Pembayaran otomatis Midtrans belum dikonfigurasi di server.");
        return;
      }
      setPayingOrderId(orderId);
      setError(null);
      try {
        const res = await fetch(
          `/api/business/points/orders/${encodeURIComponent(orderId)}/snap`,
          { method: "POST" }
        );
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          snapToken?: string;
          redirectUrl?: string | null;
        };
        if (!res.ok || !body.snapToken) {
          throw new Error(body.error ?? "Gagal memulai pembayaran Midtrans.");
        }

        if (isSafeMidtransUrl(body.redirectUrl)) {
          setFallbackRedirects((prev) => ({ ...prev, [orderId]: body.redirectUrl! }));
        }

        const loaded = await loadMidtransSnapScript(
          midtransConfig.clientKey,
          midtransConfig.isProduction
        );
        if (!loaded || !window.snap) {
          toast.info(
            "Popup pembayaran tidak dapat dimuat. Gunakan tautan Buka Pembayaran pada baris pesanan."
          );
          await loadSnapshot();
          return;
        }

        window.snap.pay(body.snapToken, {
          onSuccess: () => {
            void (async () => {
              await syncOrderStatus(orderId);
              window.setTimeout(() => {
                void syncOrderStatus(orderId, { silent: true });
              }, 1800);
            })();
          },
          onPending: () => {
            toast.info(
              `Pesanan ${orderCode ?? ""} menunggu pembayaran. Klik Cek Status setelah menyelesaikan pembayaran.`
            );
            void loadSnapshot();
          },
          onError: () => {
            toast.error("Pembayaran belum berhasil. Silakan coba kembali.");
            void syncOrderStatus(orderId, { silent: true });
          },
          onClose: () => {
            void syncOrderStatus(orderId, { silent: true });
          },
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal membuka pembayaran Midtrans.");
      } finally {
        setPayingOrderId(null);
      }
    },
    [midtransConfig, loadSnapshot, syncOrderStatus, toast]
  );

  const handleOrderPackage = async (pkg: ResellerPointPackageRow) => {
    if (isSuspended || orderingPackageId) return;
    setOrderingPackageId(pkg.id);
    setError(null);
    try {
      const res = await fetch("/api/business/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          packageId: pkg.id,
          clientRequestId: makeOrderClientRequestId(),
          paymentNote: orderNote.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        order?: { id: string; orderCode: string };
      };
      if (!res.ok) {
        throw new Error(json.error || "Gagal membuat pesanan poin.");
      }
      setOrderNote("");
      await loadSnapshot();

      if (midtransEnabled && pkg.priceIdr > 0 && json.order?.id) {
        toast.info(
          `Pesanan ${json.order.orderCode} dibuat. Membuka pembayaran Midtrans…`
        );
        await payOrderWithMidtrans(json.order.id, json.order.orderCode);
      } else {
        toast.success(
          `Pesanan ${json.order?.orderCode ?? ""} (${formatPoints(pkg.points)}) dibuat. Cantumkan kode pesanan ini saat konfirmasi pembayaran ke admin.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat pesanan paket poin.");
    } finally {
      setOrderingPackageId(null);
    }
  };

  return (
    <div className="space-y-6">
      {isSuspended && (
        <div className="border border-[var(--status-error-border)] bg-[var(--bg-elevated)] px-4 py-3 flex items-start gap-2.5 font-body text-sm text-[var(--status-error)]">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Akun reseller Anda sedang ditangguhkan. Pembelian poin serta aktivasi undangan
            sementara dinonaktifkan.
          </span>
        </div>
      )}

      {snapshot && !snapshot.schemaReady && (
        <InlineFeedback
          kind="info"
          message="Skema sistem poin reseller (migrasi 035) belum dijalankan di database. Jalankan migrasi 035 pada Supabase SQL Editor."
        />
      )}

      {/* Balance summary */}
      <div className="grid sm:grid-cols-3 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        <div className="p-6 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] flex items-center gap-1.5">
            <Coins size={13} aria-hidden="true" />
            Poin Tersedia
          </p>
          <p className="font-display text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {loading && !snapshot ? (
              <span className="inline-block h-8 w-24 bg-[var(--bg-secondary)] animate-pulse align-middle" />
            ) : (
              formatPoints(availablePoints)
            )}
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Siap digunakan untuk publikasi maupun aktivasi ulang.
          </p>
        </div>

        <div className="p-6 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
            Poin Tertahan
          </p>
          <p className="font-display text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {loading && !snapshot ? (
              <span className="inline-block h-8 w-20 bg-[var(--bg-secondary)] animate-pulse align-middle" />
            ) : (
              formatPoints(reservedPoints)
            )}
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Otomatis kembali jika aktivasi gagal.
          </p>
        </div>

        <div className="p-6 space-y-1.5">
          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
            Aturan Pemakaian Poin
          </p>
          <p className="font-display text-2xl font-light tabular-nums text-[var(--text-primary)]">
            1 Poin = {RESELLER_PUBLICATION_MONTHS} Bulan
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Berlaku rata untuk semua template &amp; fitur standar. Draft dan edit selama aktif gratis.
          </p>
        </div>
      </div>

      {snapshot && snapshot.legacyCreditBalanceIdr > 0 && (
        <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/50 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
              Saldo Kredit Lama Tercatat
            </p>
            <p className="font-body text-sm text-[var(--text-primary)]">
              Tercatat sisa kredit prabayar lama sebesar{" "}
              <strong className="tabular-nums">{formatIdr(snapshot.legacyCreditBalanceIdr)}</strong>.
              Hubungi admin platform untuk penyesuaian atau konversi ke saldo poin.
            </p>
          </div>
        </div>
      )}

      {error && (
        <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
      )}

      {/* Point packages & orders */}
      <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Beli Paket Poin Prabayar
            </h2>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              {midtransEnabled
                ? "Pilih paket poin yang tersedia dan bayar langsung melalui Midtrans. Poin masuk otomatis setelah pembayaran terverifikasi."
                : "Pilih paket poin yang tersedia, lalu konfirmasikan pembayaran kepada admin platform agar poin masuk ke saldo Anda."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void loadSnapshot().then(() => toast.info("Data saldo & paket poin diperbarui."));
            }}
            className="btn-editorial-sm inline-flex items-center gap-1.5"
            disabled={loading}
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Muat Ulang
          </button>
        </div>

        {!snapshot || snapshot.packages.length === 0 ? (
          <div className="border border-dashed border-[var(--border)] bg-[var(--bg-primary)] p-5 space-y-1.5">
            <p className="font-body text-sm font-medium text-[var(--text-primary)]">
              Belum ada paket poin yang dipublikasikan oleh admin.
            </p>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Silakan hubungi admin KalaNikah untuk pembelian poin atau tunggu paket poin resmi
              diaktifkan melalui konsol admin.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {!midtransEnabled && (
              <label className="block max-w-md space-y-1">
                <span className="font-body text-xs text-[var(--text-secondary)]">
                  Catatan Pembayaran / Referensi (Opsional)
                </span>
                <input
                  type="text"
                  maxLength={200}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Mis. Nama pengirim / bank transfer"
                  className="input-box"
                  disabled={isSuspended}
                />
              </label>
            )}

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {snapshot.packages.map((pkg) => (
                <article
                  key={pkg.id}
                  className="border border-[var(--border)] bg-[var(--bg-primary)] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
                      {formatPoints(pkg.points)}
                    </p>
                    <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">
                      {pkg.name}
                    </h3>
                    <p className="font-display text-2xl tabular-nums text-[var(--text-primary)]">
                      {pkg.priceIdr > 0 ? formatIdr(pkg.priceIdr) : "Hubungi Admin"}
                    </p>
                    {pkg.priceIdr > 0 && pkg.points > 0 && (
                      <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                        {formatIdr(Math.round(pkg.priceIdr / pkg.points))} / poin
                      </p>
                    )}
                    {pkg.description && (
                      <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                        {pkg.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={
                      isSuspended ||
                      orderingPackageId !== null ||
                      payingOrderId !== null ||
                      !snapshot.schemaReady
                    }
                    onClick={() => void handleOrderPackage(pkg)}
                    className="btn-editorial-filled w-full inline-flex items-center justify-center gap-1.5 min-h-[40px] disabled:opacity-50"
                  >
                    {midtransEnabled && pkg.priceIdr > 0 ? (
                      <CreditCard size={14} aria-hidden="true" />
                    ) : (
                      <ShoppingBag size={14} aria-hidden="true" />
                    )}
                    {orderingPackageId === pkg.id
                      ? "Memproses…"
                      : midtransEnabled && pkg.priceIdr > 0
                        ? "Beli & Bayar"
                        : "Pesan Paket Poin"}
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}

        {snapshot && snapshot.orders.length > 0 && (
          <div className="pt-2 space-y-2">
            <h3 className="font-body text-xs uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
              Pesanan Poin Terbaru
            </h3>
            <div className="border border-[var(--border)] overflow-x-auto">
              <table className="w-full min-w-[680px] text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Kode</th>
                    <th className="px-4 py-2.5 font-medium">Paket</th>
                    <th className="px-4 py-2.5 font-medium text-right">Poin</th>
                    <th className="px-4 py-2.5 font-medium text-right">Nominal</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    {midtransEnabled && (
                      <th className="px-4 py-2.5 font-medium text-right">Tindakan</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  {snapshot.orders.map((ord) => {
                    const isMidtransOrder =
                      ord.paymentProvider === "midtrans" ||
                      ord.paymentMethod === "midtrans_snap";
                    const baseMeta = ORDER_STATUS_META[ord.status] ?? {
                      label: ord.status,
                      tone: "neutral" as const,
                    };
                    const meta =
                      ord.status === "pending" && (midtransEnabled || isMidtransOrder)
                        ? { label: "Menunggu Pembayaran", tone: "warning" as const }
                        : baseMeta;
                    const storedRedirect = fallbackRedirects[ord.id] ?? ord.snapRedirectUrl;
                    const safeRedirect = isSafeMidtransUrl(storedRedirect)
                      ? storedRedirect
                      : null;

                    return (
                      <tr key={ord.id}>
                        <td className="px-4 py-2.5 font-mono text-[var(--text-primary)] whitespace-nowrap">
                          {ord.orderCode}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--text-primary)]">{ord.packageName}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">
                          {formatPoints(ord.pointsAmount)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">
                          {ord.priceIdr > 0 ? formatIdr(ord.priceIdr) : "—"}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <StatusText tone={meta.tone} label={meta.label} />
                        </td>
                        {midtransEnabled && (
                          <td className="px-4 py-2.5 text-right whitespace-nowrap">
                            {ord.status === "pending" ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                {ord.priceIdr > 0 && !isSuspended && (
                                  <button
                                    type="button"
                                    disabled={payingOrderId !== null || syncingOrderId !== null}
                                    onClick={() =>
                                      void payOrderWithMidtrans(ord.id, ord.orderCode)
                                    }
                                    className="btn-editorial-filled !w-auto !min-h-[30px] !py-1 !px-3 text-xs disabled:opacity-50"
                                  >
                                    {payingOrderId === ord.id ? "Membuka…" : "Bayar"}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={syncingOrderId !== null || payingOrderId !== null}
                                  onClick={() => void syncOrderStatus(ord.id)}
                                  className="btn-editorial-sm !min-h-[30px] !py-1 !px-2.5 text-xs disabled:opacity-50"
                                >
                                  {syncingOrderId === ord.id ? "Mengecek…" : "Cek Status"}
                                </button>
                                {safeRedirect && (
                                  <a
                                    href={safeRedirect}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
                                  >
                                    Buka
                                    <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <span className="text-[var(--text-tertiary)]">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Quick publish or reactivate with 1 point */}
      <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
            Terbitkan Draft atau Aktifkan Ulang (1 Poin)
          </h2>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Setiap aktivasi berlaku selama {RESELLER_PUBLICATION_MONTHS} bulan dengan seluruh data
            undangan tetap tersimpan aman.
          </p>
        </div>

        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-8 space-y-1.5">
            <label
              htmlFor="rp-invitation"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Pilih Undangan (Draft atau Kedaluwarsa)
            </label>
            <select
              id="rp-invitation"
              value={effectiveSelectedInvId}
              onChange={(e) => setSelectedInvId(e.target.value)}
              disabled={isSuspended || activatableInvitations.length === 0}
              className="w-full min-h-[42px] border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)] disabled:opacity-50"
            >
              {activatableInvitations.length === 0 ? (
                <option value="">Semua undangan saat ini sudah aktif atau belum ada draft</option>
              ) : (
                activatableInvitations.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.isExpired ? "[Kedaluwarsa] " : "[Draft] "}
                    {inv.title} (/i/{inv.slug})
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="md:col-span-4">
            <button
              type="button"
              disabled={isSuspended || !selectedInvitation}
              onClick={() => {
                if (!selectedInvitation) return;
                setPublishDialogTarget({
                  id: selectedInvitation.id,
                  title: selectedInvitation.title,
                  slug: selectedInvitation.slug,
                  mode: selectedInvitation.isExpired ? "reactivate" : "publish",
                  expiresAt: selectedInvitation.expiresAt ?? null,
                });
              }}
              className="btn-editorial-filled w-full inline-flex items-center justify-center gap-2 min-h-[42px] disabled:opacity-50"
            >
              {selectedInvitation?.isExpired ? (
                <>
                  <RotateCw size={14} aria-hidden="true" />
                  Aktifkan Ulang (1 Poin)
                </>
              ) : (
                <>
                  <Send size={14} aria-hidden="true" />
                  Terbitkan (1 Poin)
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ResellerPhotoAddonsPanel
        workspaceId={workspaceId}
        accountStatus={isSuspended ? "suspended" : "active"}
        invitations={invitations}
        availablePoints={availablePoints}
        onUpdated={async () => {
          await loadSnapshot();
          await onUpdated?.();
        }}
      />

      {/* Immutable Ledger History */}
      <div className="border border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="border-b border-[var(--border-subtle)] px-6 py-4">
          <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
            Riwayat Mutasi Poin
          </h3>
        </div>
        {loading && !snapshot ? (
          <TableSkeleton rows={4} cols={5} />
        ) : !snapshot || snapshot.ledger.length === 0 ? (
          <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
            Belum ada riwayat transaksi poin pada akun ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse font-body text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                  <th className="px-4 py-2.5 text-left font-medium text-[var(--text-primary)]">Waktu</th>
                  <th className="px-4 py-2.5 text-left font-medium text-[var(--text-primary)]">Jenis</th>
                  <th className="px-4 py-2.5 text-left font-medium text-[var(--text-primary)]">Catatan</th>
                  <th className="px-4 py-2.5 text-right font-medium text-[var(--text-primary)]">Poin</th>
                  <th className="px-4 py-2.5 text-right font-medium text-[var(--text-primary)]">Saldo Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {snapshot.ledger.map((row) => {
                  const isAddition =
                    isPointAdditionEntry(row.entryType) || row.entryType === "release";
                  const isNeutralReserve =
                    row.entryType === "reserve" || row.entryType === "release";
                  return (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)] whitespace-nowrap">
                        {formatDateTime(row.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)] whitespace-nowrap">
                        {RESELLER_POINT_ENTRY_LABELS[row.entryType] ?? row.entryType}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                        {row.note || row.referenceType}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right tabular-nums whitespace-nowrap ${
                          isNeutralReserve
                            ? "text-[var(--text-tertiary)]"
                            : isAddition
                              ? "text-[var(--status-success)]"
                              : "text-[var(--text-primary)]"
                        }`}
                      >
                        {isAddition ? "+" : "−"}
                        {row.points}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap text-[var(--text-primary)]">
                        {formatPoints(row.balanceAfterPoints)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ResellerPublishDialog
        open={publishDialogTarget !== null}
        workspaceId={workspaceId}
        target={publishDialogTarget}
        availablePoints={availablePoints}
        accountStatus={isSuspended ? "suspended" : "active"}
        onClose={() => setPublishDialogTarget(null)}
        onPublished={async () => {
          setSelectedInvId("");
          await loadSnapshot();
          await onUpdated?.();
        }}
      />
    </div>
  );
}
