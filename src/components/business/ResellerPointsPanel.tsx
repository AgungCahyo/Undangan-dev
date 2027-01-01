"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CreditCard, ExternalLink, RefreshCw, RotateCw, Send, ShieldAlert, ShoppingBag } from "lucide-react";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import { formatIdr, getCompareAtSavings } from "@/src/modules/billing/packages-catalog";
import {
  RESELLER_POINT_ENTRY_LABELS,
  RESELLER_PUBLICATION_MONTHS,
  RESELLER_PUBLISH_POINT_COST,
  RESELLER_REACTIVATION_POINT_COST,
  formatPoints,
  getResellerTopupBonus,
  isPointAdditionEntry,
} from "@/src/modules/reseller/point-helpers";
import type {
  ResellerPointOrderRow,
  ResellerPointPackageRow,
  ResellerPointSnapshot,
} from "@/src/modules/reseller/points";
import { InlineFeedback, StatusText, TableSkeleton, type StatusTone } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { isSafeMidtransUrl, loadMidtransSnapScript } from "@/src/components/dashboard/billing/midtrans-client";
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

const ORDER_STATUS_META: Record<
  "pending" | "paid" | "cancelled" | "expired" | "refunded",
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Menunggu Verifikasi", tone: "warning" },
  paid: { label: "KalaPoin Ditambahkan", tone: "success" },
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
        setError(body.error ?? "Gagal memuat saldo KalaPoin reseller.");
      } else {
        setFetchedSnapshot(body);
      }
    } catch {
      setError("Koneksi gagal saat memuat saldo KalaPoin.");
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
          setError(body.error ?? "Gagal memuat saldo KalaPoin reseller.");
        } else {
          setFetchedSnapshot(body);
        }
      })
      .catch(() => {
        if (active) setError("Koneksi gagal saat memuat saldo KalaPoin.");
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
              : "Pembayaran berhasil diverifikasi. KalaPoin telah ditambahkan."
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
              `Pembayaran ${pendingMidtrans.orderCode} terverifikasi. KalaPoin telah ditambahkan.`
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
            Akun reseller Anda sedang ditangguhkan. Pembelian KalaPoin serta aktivasi undangan
            sementara dinonaktifkan.
          </span>
        </div>
      )}

      {snapshot && !snapshot.schemaReady && (
        <InlineFeedback
          kind="info"
          message="Informasi KalaPoin reseller sedang belum tersedia saat ini. Silakan hubungi tim KalaNikah atau coba kembali beberapa saat lagi."
        />
      )}

      {/* Balance summary */}
      <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="ws-card p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--ws-text-muted)] flex items-center gap-1.5">
            <KalaPoinIcon size={15} variant="brand" aria-hidden />
            Sisa KalaPoin
          </p>
          <p className="text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-[var(--ws-primary)] tabular-nums">
            {loading && !snapshot ? (
              <span className="inline-block h-8 w-24 rounded-md bg-[var(--ws-soft)] animate-pulse align-middle" />
            ) : (
              formatPoints(availablePoints)
            )}
          </p>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Siap digunakan untuk publikasi, perpanjangan, dan layanan tambahan.
          </p>
        </div>

        <div className="ws-card p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--ws-text-muted)]">KalaPoin tertahan</p>
          <p className="text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-[var(--ws-text)] tabular-nums">
            {loading && !snapshot ? (
              <span className="inline-block h-8 w-20 rounded-md bg-[var(--ws-soft)] animate-pulse align-middle" />
            ) : (
              formatPoints(reservedPoints)
            )}
          </p>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Otomatis kembali jika aktivasi gagal.
          </p>
        </div>

        <div className="ws-card p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--ws-text-muted)]">Tarif normal</p>
          <p className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--ws-text)]">
            {formatPoints(RESELLER_PUBLISH_POINT_COST)} / {RESELLER_PUBLICATION_MONTHS} bln
          </p>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Perpanjangan {formatPoints(RESELLER_REACTIVATION_POINT_COST)}. Draft dan edit gratis.
          </p>
        </div>
      </div>

      {(snapshot?.walletUnit === "PTS" || snapshot?.walletUnit === "IDR") && (
        <InlineFeedback
          kind="info"
          message="Dompet reseller sedang menunggu konversi otomatis ke KalaPoin (migrasi database 055: 1 poin lama = 25 KalaPoin, 1 KalaPoin = nilai tukar dasar Rp1.000)."
        />
      )}

      {snapshot && snapshot.legacyCreditBalanceIdr > 0 && (
        <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/50 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
              Saldo Kredit Lama Tercatat
            </p>
            <p className="font-body text-sm text-[var(--text-primary)]">
              Tercatat sisa kredit prabayar lama sebesar{" "}
              <strong className="tabular-nums">{formatIdr(snapshot.legacyCreditBalanceIdr)}</strong>.
              Hubungi admin platform untuk penyesuaian atau konversi ke KalaPoin.
            </p>
          </div>
        </div>
      )}

      {error && (
        <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
      )}

      {/* Point packages & orders */}
      <div id="reseller-point-packages" className="ws-card p-5 sm:p-6 space-y-5 scroll-mt-6">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--ws-border-subtle)] pb-4">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-lg font-semibold tracking-[-0.015em] text-[var(--ws-text)]">
              Top-up KalaPoin reseller
            </h2>
            <p className="text-xs leading-relaxed text-[var(--ws-text-secondary)]">
              {midtransEnabled
                ? "Pilih paket KalaPoin dan bayar langsung melalui Midtrans. KalaPoin beserta bonusnya masuk otomatis tanpa masa kedaluwarsa."
                : "Pilih paket KalaPoin, lalu konfirmasikan pembayaran kepada admin platform agar KalaPoin masuk ke akun Anda."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void loadSnapshot().then(() => toast.info("Data KalaPoin & paket top-up diperbarui."));
            }}
            aria-label="Segarkan KalaPoin dan paket top-up"
            title="Segarkan"
            className="ws-btn-secondary !px-2.5 !min-h-[44px] !min-w-[44px] sm:!min-h-[38px] sm:!min-w-[38px] shrink-0"
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          </button>
        </div>

        {!snapshot || snapshot.packages.length === 0 ? (
          <div className="border border-dashed border-[var(--border)] bg-[var(--bg-primary)] p-5 space-y-1.5">
            <p className="font-body text-sm font-medium text-[var(--text-primary)]">
              Belum ada paket top-up KalaPoin yang diaktifkan oleh admin.
            </p>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Silakan hubungi admin KalaNikah atau jalankan migrasi database terbaru agar pilihan top-up KalaPoin tampil di sini.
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

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {snapshot.packages.map((pkg) => {
                const bonus = getResellerTopupBonus(pkg.priceIdr, pkg.points);
                const savings = getCompareAtSavings(pkg.priceIdr, pkg.compareAtPriceIdr);
                const isPopular = pkg.code === "kalapoin-500";
                return (
                <article
                  key={pkg.id}
                  className={`rounded-[14px] border p-5 flex flex-col justify-between gap-4 ${
                    isPopular
                      ? "border-[var(--ws-primary)]/45 bg-[var(--ws-surface)] shadow-sm"
                      : "border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)]"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[var(--ws-accent)] inline-flex items-center gap-1.5 tabular-nums">
                        <KalaPoinIcon size={15} variant="brand" aria-hidden />
                        {formatPoints(pkg.points)}
                      </p>
                      {isPopular ? (
                        <span className="text-[11px] font-semibold text-[var(--ws-primary)]">
                          Favorit
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-base font-semibold text-[var(--ws-text)]">
                      {pkg.name}
                    </h3>
                    {savings ? (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="text-xs text-[var(--ws-text-muted)] line-through tabular-nums">
                          {formatIdr(savings.compareAtIdr)}
                        </span>
                        <span className="text-xs font-semibold text-[var(--status-success)] tabular-nums">
                          Hemat {savings.percentOff}%
                        </span>
                      </div>
                    ) : null}
                    <p className="text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--ws-text)]">
                      {pkg.priceIdr > 0 ? formatIdr(pkg.priceIdr) : "Hubungi Admin"}
                    </p>
                    {bonus && (
                      <p className="text-xs text-[var(--ws-text-muted)] tabular-nums">
                        {bonus.bonusKalaPoin > 0
                          ? `Bonus +${bonus.bonusKalaPoin.toLocaleString("id-ID")} KalaPoin · `
                          : ""}
                        {bonus.publishCount > 0
                          ? `untuk hingga ${bonus.publishCount} publikasi`
                          : ""}
                      </p>
                    )}
                    {pkg.description && (
                      <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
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
                    className="ws-btn-primary w-full"
                  >
                    {midtransEnabled && pkg.priceIdr > 0 ? (
                      <CreditCard size={15} aria-hidden="true" />
                    ) : (
                      <ShoppingBag size={15} aria-hidden="true" />
                    )}
                    {orderingPackageId === pkg.id
                      ? "Memproses…"
                      : midtransEnabled && pkg.priceIdr > 0
                        ? "Top-up & bayar"
                        : "Pesan top-up"}
                  </button>
                </article>
                );
              })}
            </div>
          </div>
        )}

        {snapshot && snapshot.orders.length > 0 && (
          <div className="pt-2 space-y-3">
            <h3 className="text-xs font-semibold text-[var(--ws-text-secondary)]">
              Riwayat top-up terbaru
            </h3>

            {/* Mobile card list (zero horizontal scroll) */}
            <div className="md:hidden space-y-2.5">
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
                    ? { label: "Menunggu pembayaran", tone: "warning" as const }
                    : baseMeta;
                const storedRedirect = fallbackRedirects[ord.id] ?? ord.snapRedirectUrl;
                const safeRedirect = isSafeMidtransUrl(storedRedirect)
                  ? storedRedirect
                  : null;

                return (
                  <div
                    key={ord.id}
                    className="rounded-[12px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--ws-text)] truncate">
                          {ord.packageName}
                        </p>
                        <p className="font-mono text-xs text-[var(--ws-text-muted)]">
                          {ord.orderCode}
                        </p>
                      </div>
                      <StatusText tone={meta.tone} label={meta.label} />
                    </div>
                    <p className="text-xs text-[var(--ws-text-secondary)] tabular-nums">
                      {formatPoints(ord.pointsAmount)} · {ord.priceIdr > 0 ? formatIdr(ord.priceIdr) : "—"}
                    </p>
                    {midtransEnabled && ord.status === "pending" ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {ord.priceIdr > 0 && !isSuspended ? (
                          <button
                            type="button"
                            disabled={payingOrderId !== null || syncingOrderId !== null}
                            onClick={() => void payOrderWithMidtrans(ord.id, ord.orderCode)}
                            className="ws-btn-primary !min-h-[44px] sm:!min-h-[36px] !px-3.5 !text-xs"
                          >
                            {payingOrderId === ord.id ? "Membuka…" : "Bayar"}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={syncingOrderId !== null || payingOrderId !== null}
                          onClick={() => void syncOrderStatus(ord.id)}
                          className="ws-btn-secondary !min-h-[44px] sm:!min-h-[36px] !px-3 !text-xs"
                        >
                          {syncingOrderId === ord.id ? "Mengecek…" : "Cek status"}
                        </button>
                        {safeRedirect ? (
                          <a
                            href={safeRedirect}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ws-btn-soft !min-h-[44px] sm:!min-h-[36px] !px-3 !text-xs"
                          >
                            Buka
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block rounded-[12px] border border-[var(--ws-border-subtle)] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] text-[var(--ws-text-muted)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Kode</th>
                    <th className="px-4 py-2.5 font-medium">Paket</th>
                    <th className="px-4 py-2.5 font-medium text-right">KalaPoin Diterima</th>
                    <th className="px-4 py-2.5 font-medium text-right">Bayar</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    {midtransEnabled && (
                      <th className="px-4 py-2.5 font-medium text-right">Tindakan</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ws-border-subtle)] bg-[var(--ws-surface)]">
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
                        ? { label: "Menunggu pembayaran", tone: "warning" as const }
                        : baseMeta;
                    const storedRedirect = fallbackRedirects[ord.id] ?? ord.snapRedirectUrl;
                    const safeRedirect = isSafeMidtransUrl(storedRedirect)
                      ? storedRedirect
                      : null;

                    return (
                      <tr key={ord.id}>
                        <td className="px-4 py-3 font-mono text-[var(--ws-text)] whitespace-nowrap">
                          {ord.orderCode}
                        </td>
                        <td className="px-4 py-3 text-[var(--ws-text)]">{ord.packageName}</td>
                        <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                          {formatPoints(ord.pointsAmount)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                          {ord.priceIdr > 0 ? formatIdr(ord.priceIdr) : "—"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusText tone={meta.tone} label={meta.label} />
                        </td>
                        {midtransEnabled && (
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {ord.status === "pending" ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                {ord.priceIdr > 0 && !isSuspended && (
                                  <button
                                    type="button"
                                    disabled={payingOrderId !== null || syncingOrderId !== null}
                                    onClick={() =>
                                      void payOrderWithMidtrans(ord.id, ord.orderCode)
                                    }
                                    className="ws-btn-primary !min-h-[44px] sm:!min-h-[32px] !px-3 !text-xs"
                                  >
                                    {payingOrderId === ord.id ? "Membuka…" : "Bayar"}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={syncingOrderId !== null || payingOrderId !== null}
                                  onClick={() => void syncOrderStatus(ord.id)}
                                  className="ws-btn-secondary !min-h-[44px] sm:!min-h-[32px] !px-2.5 !text-xs"
                                >
                                  {syncingOrderId === ord.id ? "Mengecek…" : "Cek status"}
                                </button>
                                {safeRedirect && (
                                  <a
                                    href={safeRedirect}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[var(--ws-text-secondary)] underline underline-offset-4 hover:text-[var(--ws-text)]"
                                  >
                                    Buka
                                    <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <span className="text-[var(--ws-text-muted)]">—</span>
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

      {/* Quick publish or reactivate with Rupiah wallet */}
      <div className="ws-card p-5 sm:p-6 space-y-4">
        <div className="border-b border-[var(--ws-border-subtle)] pb-3.5 space-y-0.5">
          <h2 className="text-lg font-semibold tracking-[-0.015em] text-[var(--ws-text)]">
            Terbitkan atau aktifkan ulang
          </h2>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Publikasi baru {formatPoints(RESELLER_PUBLISH_POINT_COST)} dan perpanjangan {formatPoints(RESELLER_REACTIVATION_POINT_COST)} untuk masa aktif {RESELLER_PUBLICATION_MONTHS} bulan.
          </p>
        </div>

        <div className="grid md:grid-cols-12 gap-3.5 items-end">
          <div className="md:col-span-8 space-y-1.5">
            <label
              htmlFor="rp-invitation"
              className="block text-xs font-medium text-[var(--ws-text-secondary)]"
            >
              Pilih undangan (draft atau kedaluwarsa)
            </label>
            <select
              id="rp-invitation"
              value={effectiveSelectedInvId}
              onChange={(e) => setSelectedInvId(e.target.value)}
              disabled={isSuspended || activatableInvitations.length === 0}
              className="input-box"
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
          <div className="md:col-span-4 space-y-2">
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
              className="ws-btn-primary w-full"
            >
              {selectedInvitation?.isExpired ? (
                <>
                  <RotateCw size={15} aria-hidden="true" />
                  Aktifkan ulang ({formatPoints(RESELLER_REACTIVATION_POINT_COST)})
                </>
              ) : (
                <>
                  <Send size={15} aria-hidden="true" />
                  Terbitkan ({formatPoints(RESELLER_PUBLISH_POINT_COST)})
                </>
              )}
            </button>
            {selectedInvitation && !isSuspended && (
              <Link
                href={`/dashboard/${selectedInvitation.id}/publish`}
                className="block text-center text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] underline underline-offset-4"
              >
                Cek kesiapan &amp; terbitkan
              </Link>
            )}
          </div>
        </div>
      </div>

      <ResellerPhotoAddonsPanel
        workspaceId={workspaceId}
        accountStatus={isSuspended ? "suspended" : "active"}
        invitations={invitations}
        availablePoints={availablePoints}
        onTopUpPoints={() => {
          document
            .getElementById("reseller-point-packages")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        onUpdated={async () => {
          await loadSnapshot();
          await onUpdated?.();
        }}
      />

      {/* Immutable Ledger History */}
      <div className="ws-card overflow-hidden">
        <div className="border-b border-[var(--ws-border-subtle)] px-5 py-4">
          <h3 className="text-[15px] font-semibold text-[var(--ws-text)]">
            Riwayat mutasi KalaPoin
          </h3>
        </div>
        {loading && !snapshot ? (
          <TableSkeleton rows={4} cols={5} />
        ) : !snapshot || snapshot.ledger.length === 0 ? (
          <p className="p-5 text-sm text-[var(--ws-text-secondary)]">
            Belum ada riwayat transaksi KalaPoin pada akun ini.
          </p>
        ) : (
          <>
            {/* Mobile card list */}
            <ul className="md:hidden divide-y divide-[var(--ws-border-subtle)]">
              {snapshot.ledger.map((row) => {
                const isAddition =
                  isPointAdditionEntry(row.entryType) || row.entryType === "release";
                const isNeutralReserve =
                  row.entryType === "reserve" || row.entryType === "release";
                return (
                  <li key={row.id} className="px-5 py-3.5 space-y-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--ws-text)]">
                          {RESELLER_POINT_ENTRY_LABELS[row.entryType] ?? row.entryType}
                        </p>
                        <p className="text-xs text-[var(--ws-text-secondary)]">
                          {row.note || row.referenceType}
                        </p>
                      </div>
                      <span
                        className={`text-sm font-semibold tabular-nums shrink-0 ${
                          isNeutralReserve
                            ? "text-[var(--ws-text-muted)]"
                            : isAddition
                              ? "text-[var(--status-success)]"
                              : "text-[var(--ws-text)]"
                        }`}
                      >
                        {isAddition ? "+" : "−"}
                        {formatPoints(row.points)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ws-text-muted)] tabular-nums">
                      {formatDateTime(row.createdAt)} · Sisa {formatPoints(row.balanceAfterPoints)}
                    </p>
                  </li>
                );
              })}
            </ul>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] text-xs text-[var(--ws-text-muted)]">
                    <th className="px-5 py-2.5 text-left font-medium">Waktu</th>
                    <th className="px-4 py-2.5 text-left font-medium">Jenis</th>
                    <th className="px-4 py-2.5 text-left font-medium">Catatan</th>
                    <th className="px-4 py-2.5 text-right font-medium">Jumlah</th>
                    <th className="px-5 py-2.5 text-right font-medium">Sisa KalaPoin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ws-border-subtle)]">
                  {snapshot.ledger.map((row) => {
                    const isAddition =
                      isPointAdditionEntry(row.entryType) || row.entryType === "release";
                    const isNeutralReserve =
                      row.entryType === "reserve" || row.entryType === "release";
                    return (
                      <tr key={row.id}>
                        <td className="px-5 py-3 text-xs text-[var(--ws-text-secondary)] whitespace-nowrap tabular-nums">
                          {formatDateTime(row.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[var(--ws-text)] whitespace-nowrap">
                          {RESELLER_POINT_ENTRY_LABELS[row.entryType] ?? row.entryType}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--ws-text-secondary)]">
                          {row.note || row.referenceType}
                        </td>
                        <td
                          className={`px-4 py-3 text-right text-xs font-semibold tabular-nums whitespace-nowrap ${
                            isNeutralReserve
                              ? "text-[var(--ws-text-muted)]"
                              : isAddition
                                ? "text-[var(--status-success)]"
                                : "text-[var(--ws-text)]"
                          }`}
                        >
                          {isAddition ? "+" : "−"}
                          {formatPoints(row.points)}
                        </td>
                        <td className="px-5 py-3 text-right text-xs tabular-nums whitespace-nowrap text-[var(--ws-text)]">
                          {formatPoints(row.balanceAfterPoints)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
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
