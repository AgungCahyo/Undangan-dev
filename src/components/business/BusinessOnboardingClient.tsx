"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import {
  formatIdr,
  getCompareAtSavings,
  RESELLER_POINT_POLICY,
} from "@/src/modules/billing/packages-catalog";
import { formatPoints, getResellerTopupBonus } from "@/src/modules/reseller/point-helpers";
import type {
  ResellerActivationSnapshot,
  ResellerPointOrderRow,
  ResellerPointPackageRow,
} from "@/src/modules/reseller/points";
import {
  isSafeMidtransUrl,
  loadMidtransSnapScript,
} from "@/src/components/dashboard/billing/midtrans-client";
import { InlineFeedback, StatusText, type StatusTone } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

interface MidtransClientConfig {
  clientKey: string;
  isProduction: boolean;
  configured: boolean;
}

interface BusinessOnboardingClientProps {
  workspaceId: string;
  initialSnapshot: ResellerActivationSnapshot;
  initialCheckOrderId?: string;
  midtransConfig: MidtransClientConfig;
  canManage: boolean;
}

const ORDER_STATUS_META: Record<
  ResellerPointOrderRow["status"],
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Menunggu Pembayaran", tone: "warning" },
  paid: { label: "Lunas · Aktif", tone: "success" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
  expired: { label: "Kedaluwarsa", tone: "neutral" },
  refunded: { label: "Dikembalikan", tone: "info" },
};

function makeClientRequestId(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `act-${rand}`;
}

export function BusinessOnboardingClient({
  workspaceId,
  initialSnapshot,
  initialCheckOrderId,
  midtransConfig,
  canManage,
}: BusinessOnboardingClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [snapshot, setSnapshot] = useState<ResellerActivationSnapshot>(initialSnapshot);
  const [businessNote, setBusinessNote] = useState("");
  const [orderingPkgId, setOrderingPkgId] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [fallbackRedirects, setFallbackRedirects] = useState<Record<string, string>>({});
  const [activated, setActivated] = useState(initialSnapshot.hasActiveReseller);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const midtransEnabled = Boolean(midtransConfig.configured && midtransConfig.clientKey);

  const refreshSnapshot = useCallback(async (): Promise<ResellerActivationSnapshot | null> => {
    try {
      const res = await fetch(
        `/api/business/points?scope=activation&workspaceId=${encodeURIComponent(workspaceId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return null;
      const data = (await res.json()) as ResellerActivationSnapshot;
      setSnapshot(data);
      if (data.hasActiveReseller) {
        setActivated(true);
      }
      return data;
    } catch {
      return null;
    }
  }, [workspaceId]);

  const syncOrderStatus = useCallback(
    async (orderId: string, opts?: { silent?: boolean }) => {
      setSyncingOrderId(orderId);
      if (!opts?.silent) setError(null);
      try {
        const res = await fetch(
          `/api/business/points/orders/${encodeURIComponent(orderId)}/sync`,
          { method: "POST" }
        );
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          order?: ResellerPointOrderRow;
          pointsGranted?: boolean;
          balancePoints?: number;
          availablePoints?: number;
          activatedReseller?: boolean;
        };
        if (!res.ok) {
          if (!opts?.silent) {
            setError(body.error ?? "Gagal memeriksa status pembayaran.");
          }
          return;
        }

        if (body.order?.status === "paid" || body.activatedReseller) {
          setActivated(true);
          const ptsText =
            typeof body.availablePoints === "number"
              ? ` Saldo KalaPoin Anda: ${formatPoints(body.availablePoints)}.`
              : "";
          const msg = `Pembayaran terverifikasi. Akses reseller Anda sudah aktif.${ptsText}`;
          setInfo(msg);
          toast.success(msg);
          router.push("/business/dashboard");
          router.refresh();
          return;
        }

        await refreshSnapshot();
        if (!opts?.silent) {
          if (body.order?.status === "expired") {
            setInfo("Sesi pembayaran sudah kedaluwarsa. Silakan buat pesanan paket poin baru.");
          } else if (body.order?.status === "cancelled") {
            setInfo("Pesanan dibatalkan. Silakan pilih paket poin untuk melanjutkan.");
          } else {
            setInfo(
              "Pembayaran masih menunggu konfirmasi dari penyedia pembayaran. Akses reseller akan aktif otomatis setelah pembayaran terverifikasi."
            );
          }
        }
      } catch (err) {
        if (!opts?.silent) {
          setError(getErrorMessage(err, "Gagal memeriksa status pembayaran."));
        }
      } finally {
        setSyncingOrderId(null);
      }
    },
    [refreshSnapshot, router, toast]
  );

  const autoCheckedRef = useRef(false);

  // Auto-verify payment status on mount after Midtrans redirect (?checkOrder=...)
  useEffect(() => {
    if (!initialCheckOrderId || autoCheckedRef.current) return;
    if (activated || snapshot.hasSuspendedReseller) return;
    autoCheckedRef.current = true;
    let active = true;

    fetch(`/api/business/points/orders/${encodeURIComponent(initialCheckOrderId)}/sync`, {
      method: "POST",
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          order?: ResellerPointOrderRow;
          availablePoints?: number;
          activatedReseller?: boolean;
        };
        if (!active) return;
        if (!res.ok) {
          setError(body.error ?? "Gagal memeriksa status pembayaran.");
          return;
        }
        if (body.order?.status === "paid" || body.activatedReseller) {
          setActivated(true);
          const ptsText =
            typeof body.availablePoints === "number"
              ? ` Saldo KalaPoin Anda: ${formatPoints(body.availablePoints)}.`
              : "";
          const msg = `Pembayaran terverifikasi. Akses reseller Anda sudah aktif.${ptsText}`;
          setInfo(msg);
          toast.success(msg);
          router.push("/business/dashboard");
          router.refresh();
          return;
        }
        await refreshSnapshot();
        if (!active) return;
        if (body.order?.status === "expired") {
          setInfo("Sesi pembayaran sudah kedaluwarsa. Silakan buat pesanan paket poin baru.");
        } else if (body.order?.status === "cancelled") {
          setInfo("Pesanan dibatalkan. Silakan pilih paket poin untuk melanjutkan.");
        } else {
          setInfo(
            "Pembayaran masih menunggu konfirmasi dari penyedia pembayaran. Akses reseller akan aktif otomatis setelah pembayaran terverifikasi."
          );
        }
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err, "Gagal memeriksa status pembayaran."));
        }
      });

    return () => {
      active = false;
    };
  }, [initialCheckOrderId, activated, snapshot.hasSuspendedReseller, refreshSnapshot, router, toast]);

  const payOrderWithMidtrans = useCallback(
    async (orderId: string, orderCode?: string) => {
      if (!midtransEnabled || !midtransConfig.clientKey) {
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
          throw new Error(body.error ?? "Gagal memulai sesi pembayaran Midtrans.");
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
            "Popup pembayaran tidak dapat dimuat. Gunakan tautan Lanjutkan di Halaman Pembayaran."
          );
          await refreshSnapshot();
          return;
        }

        window.snap.pay(body.snapToken, {
          onSuccess: () => {
            // Never activate from frontend callback alone — always verify server-side!
            setInfo("Memverifikasi pembayaran Anda dengan server...");
            void (async () => {
              await syncOrderStatus(orderId);
              window.setTimeout(() => {
                void syncOrderStatus(orderId, { silent: true });
              }, 2000);
            })();
          },
          onPending: () => {
            setInfo(
              `Pesanan ${orderCode ?? ""} menunggu pembayaran. Klik Cek Status Pembayaran setelah selesai membayar.`
            );
            void refreshSnapshot();
          },
          onError: () => {
            setError("Pembayaran belum berhasil. Silakan coba kembali.");
            void syncOrderStatus(orderId, { silent: true });
          },
          onClose: () => {
            void syncOrderStatus(orderId, { silent: true });
          },
        });
      } catch (err) {
        setError(getErrorMessage(err, "Gagal membuka pembayaran Midtrans."));
      } finally {
        setPayingOrderId(null);
      }
    },
    [midtransEnabled, midtransConfig, refreshSnapshot, syncOrderStatus, toast]
  );

  const handleSelectPackage = async (pkg: ResellerPointPackageRow) => {
    if (!canManage || orderingPkgId || snapshot.hasSuspendedReseller) return;
    setOrderingPkgId(pkg.id);
    setError(null);
    setInfo(null);
    try {
      const note = businessNote.trim()
        ? `Aktivasi Reseller · ${businessNote.trim()}`.slice(0, 480)
        : "Aktivasi Reseller";
      const res = await fetch("/api/business/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          packageId: pkg.id,
          clientRequestId: makeClientRequestId(),
          paymentNote: note,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        order?: ResellerPointOrderRow;
      };
      if (!res.ok || !body.order) {
        throw new Error(body.error ?? "Gagal membuat pesanan paket poin.");
      }

      await refreshSnapshot();

      if (pkg.priceIdr > 0 && midtransEnabled) {
        await payOrderWithMidtrans(body.order.id, body.order.orderCode);
      } else {
        const msg = `Pesanan ${body.order.orderCode} dibuat. Selesaikan pembayaran agar akses reseller dan saldo poin dapat diaktifkan.`;
        setInfo(msg);
        toast.success("Pesanan paket poin berhasil dibuat.");
      }
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal membuat pesanan paket poin.");
      setError(msg);
      toast.error(msg);
    } finally {
      setOrderingPkgId(null);
    }
  };

  const pendingOrders = snapshot.orders.filter((o) => o.status === "pending");

  return (
    <div className="kn-workspace min-h-screen bg-[var(--bg-primary)]">
      {/* Warm linen reseller activation masthead */}
      <section className="bg-[var(--surface-linen)] text-[var(--text-primary)] border-b border-[var(--border)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-11 space-y-5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Kembali ke Dashboard Personal
          </Link>

          <div className="space-y-2.5 max-w-2xl">
            <p className="font-body text-xs font-semibold tracking-[0.04em] text-[var(--accent-text)]">
              Aktivasi Reseller Mandiri
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.02em] text-[var(--text-primary)] leading-[1.1] text-balance">
              Aktifkan Akun Reseller dengan KalaPoin
            </h1>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Tanpa pengajuan maupun menunggu persetujuan manual. Pilih paket KalaPoin prabayar,
              selesaikan pembayaran, dan akun reseller Anda langsung aktif otomatis. Akun Personal
              Anda tetap terpisah dan dapat diakses kapan saja.
            </p>
          </div>
        </div>
      </section>

      {/* Warm linen 4-step flow indicator */}
      <section className="bg-[var(--surface-linen)] border-b border-[var(--border)]">
        <ol className="max-w-4xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-2 sm:grid-cols-4 gap-3 font-body text-xs">
          {[
            { num: "01", label: "Pilih Paket KalaPoin" },
            { num: "02", label: "Bayar via Midtrans" },
            { num: "03", label: "Aktif Otomatis" },
            { num: "04", label: "Dashboard Reseller" },
          ].map((step) => (
            <li
              key={step.num}
              className="flex items-center gap-2.5 text-[var(--text-primary)]"
            >
              <span className="font-mono text-xs text-[var(--accent)] shrink-0">
                {step.num}
              </span>
              <span className="truncate">{step.label}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">

      {error && <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />}
      {info && <InlineFeedback kind="info" message={info} onDismiss={() => setInfo(null)} />}

      {/* Already activated after server verification */}
      {activated && (
        <section className="ws-card !border-[var(--status-success-border)] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2
              size={22}
              className="text-[var(--status-success)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-body text-xs font-semibold text-[var(--status-success)]">
                Akses Reseller Aktif
              </p>
              <h2 className="font-body text-xl font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Akun reseller Anda sudah siap digunakan.
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                KalaPoin telah dikreditkan sesuai paket yang dibayar. Anda dapat mulai membuat
                dan menerbitkan undangan klien sekarang.
              </p>
            </div>
          </div>
          <Link
            href="/business/dashboard"
            className="ws-btn-primary inline-flex items-center gap-2 min-h-[44px] px-6"
          >
            Masuk Dashboard Reseller
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>
      )}

      {/* Suspended reseller account state */}
      {snapshot.hasSuspendedReseller && (
        <section className="ws-card !border-[var(--status-error-border)] p-6 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert
              size={20}
              className="text-[var(--status-error)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-body text-xs font-semibold text-[var(--status-error)]">
                Akun Reseller Ditangguhkan
              </p>
              <h2 className="font-body text-xl font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Akses reseller Anda sedang ditangguhkan oleh admin.
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Pembelian paket aktivasi baru sementara dinonaktifkan. Hubungi tim KalaNikah untuk
                informasi lebih lanjut. Akun Personal Anda tetap dapat digunakan seperti biasa.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link
                  href="/dashboard"
                  className="ws-btn-primary !min-h-[42px] !px-4 !text-sm"
                >
                  Buka Dashboard Personal
                </Link>
                <button
                  type="button"
                  onClick={() => router.refresh()}
                  className="ws-btn-secondary !min-h-[42px] !px-4 !text-sm"
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  Muat ulang status
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {!activated && !snapshot.hasSuspendedReseller && (
        <>
          {!snapshot.schemaReady && (
            <InlineFeedback
              kind="warning"
              message="Paket poin reseller belum tersedia saat ini. Silakan hubungi tim KalaNikah untuk bantuan."
            />
          )}

          {!canManage && (
            <InlineFeedback
              kind="warning"
              message="Hanya pemilik akun yang dapat mengaktifkan akses reseller melalui pembelian paket poin."
            />
          )}

          {/* Pending activation orders */}
          {pendingOrders.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-body text-lg font-semibold tracking-[-0.01em] text-[var(--text-primary)] flex items-center gap-2">
                <Clock size={16} className="text-amber-700" aria-hidden="true" />
                Menunggu Verifikasi Pembayaran
              </h2>
              <div className="ws-card overflow-hidden divide-y divide-[var(--border-subtle)]">
                {pendingOrders.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.status] ?? {
                    label: ord.status,
                    tone: "warning" as const,
                  };
                  const redirectUrl =
                    fallbackRedirects[ord.id] ||
                    (isSafeMidtransUrl(ord.snapRedirectUrl) ? ord.snapRedirectUrl : null);
                  return (
                    <div
                      key={ord.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-[var(--text-primary)]">
                            {ord.orderCode}
                          </span>
                          <StatusText tone={meta.tone} label={meta.label} />
                        </div>
                        <p className="font-body text-sm text-[var(--text-primary)]">
                          {ord.packageName} · {formatPoints(ord.pointsAmount)} ·{" "}
                          {ord.priceIdr > 0 ? formatIdr(ord.priceIdr) : "Hubungi Admin"}
                        </p>
                        <p className="font-body text-xs text-[var(--text-tertiary)]">
                          Akses reseller aktif otomatis setelah pembayaran terverifikasi oleh server.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ord.priceIdr > 0 && midtransEnabled && (
                          <button
                            type="button"
                            disabled={payingOrderId === ord.id}
                            onClick={() => void payOrderWithMidtrans(ord.id, ord.orderCode)}
                            className="ws-btn-primary min-h-[44px] sm:min-h-[40px] px-4 text-xs whitespace-nowrap"
                          >
                            {payingOrderId === ord.id ? "Membuka..." : "Lanjutkan Pembayaran"}
                          </button>
                        )}
                        {redirectUrl && (
                          <a
                            href={redirectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ws-btn-secondary min-h-[44px] sm:min-h-[40px] px-3.5 inline-flex items-center gap-1 text-xs"
                          >
                            Halaman Bayar
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={syncingOrderId === ord.id}
                          onClick={() => void syncOrderStatus(ord.id)}
                          className="ws-btn-secondary min-h-[44px] sm:min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs whitespace-nowrap"
                        >
                          <RefreshCw
                            size={12}
                            className={syncingOrderId === ord.id ? "animate-spin" : ""}
                            aria-hidden="true"
                          />
                          {syncingOrderId === ord.id ? "Memeriksa..." : "Cek Status"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Available top-up saldo packages */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-body text-xl font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                  Pilih Paket Top-up KalaPoin Reseller
                </h2>
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  Tarif normal {formatPoints(RESELLER_POINT_POLICY.pointsPerPublish)} / publikasi
                  dan {formatPoints(RESELLER_POINT_POLICY.pointsPerReactivation)} / perpanjangan
                  ({RESELLER_POINT_POLICY.publicationMonths} bulan masa aktif). Semua template
                  &amp; fitur standar terbuka tanpa pembedaan tier.
                </p>
              </div>
            </div>

            {!midtransEnabled && snapshot.packages.some((p) => p.priceIdr > 0) && (
              <InlineFeedback
                kind="info"
                message="Pembayaran otomatis Midtrans sedang belum dikonfigurasi pada lingkungan ini. Pesanan tetap dapat dibuat untuk verifikasi pembayaran oleh admin."
              />
            )}

            <div className="max-w-md space-y-1.5">
              <label
                htmlFor="reseller-activation-note"
                className="font-body text-xs font-medium text-[var(--text-secondary)] block"
              >
                Nama Usaha / Catatan (Opsional)
              </label>
              <input
                id="reseller-activation-note"
                type="text"
                maxLength={120}
                value={businessNote}
                onChange={(e) => setBusinessNote(e.target.value)}
                placeholder="Contoh: Studio Undangan Harmoni · 0812xxxx"
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              />
            </div>

            {snapshot.packages.length === 0 ? (
              <div className="ws-card-soft border-dashed p-6 text-center space-y-1">
                <p className="font-body text-base font-semibold text-[var(--text-primary)]">
                  Paket top-up saldo belum tersedia
                </p>
                <p className="font-body text-sm text-[var(--text-secondary)]">
                  Admin belum mengaktifkan paket top-up saldo reseller saat ini. Silakan periksa
                  kembali nanti atau hubungi dukungan KalaNikah.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {snapshot.packages.map((pkg) => {
                  const bonus = getResellerTopupBonus(pkg.priceIdr, pkg.points);
                  const savings = getCompareAtSavings(pkg.priceIdr, pkg.compareAtPriceIdr);
                  const isPopular = pkg.code === "kalapoin-500";
                  const busy = orderingPkgId === pkg.id;
                  return (
                    <article
                      key={pkg.id}
                      className={`ws-card p-6 flex flex-col justify-between gap-6 ${
                        isPopular ? "border-[var(--accent)]/60 shadow-sm" : ""
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-body text-xs font-semibold text-[var(--accent-text)] inline-flex items-center gap-1.5 tabular-nums">
                              <KalaPoinIcon size={15} variant="brand" aria-hidden />
                              {formatPoints(pkg.points)}
                            </p>
                            {isPopular && (
                              <span className="font-body text-xs font-semibold text-[var(--accent-text)]">
                                Favorit
                              </span>
                            )}
                          </div>
                          <h3 className="font-body text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                            {pkg.name}
                          </h3>
                        </div>

                        <div className="space-y-0.5">
                          {savings && (
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-body text-[var(--text-tertiary)] line-through tabular-nums">
                                {formatIdr(savings.compareAtIdr)}
                              </span>
                              <span className="font-body font-semibold text-[var(--status-success)] tabular-nums">
                                Hemat {savings.percentOff}%
                              </span>
                            </div>
                          )}
                          <p className="font-body text-2xl sm:text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                            {pkg.priceIdr > 0 ? formatIdr(pkg.priceIdr) : "Hubungi Admin"}
                          </p>
                          {bonus && (
                            <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                              {bonus.bonusKalaPoin > 0
                                ? `Bonus +${bonus.bonusKalaPoin.toLocaleString("id-ID")} KalaPoin · `
                                : ""}
                              ≈ {formatIdr(bonus.effectiveCostPerPublishIdr)} / undangan
                              {bonus.publishCount > 0 ? ` · hingga ${bonus.publishCount} publikasi` : ""}
                            </p>
                          )}
                        </div>

                        {pkg.description && (
                          <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                            {pkg.description}
                          </p>
                        )}

                        <ul className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)] font-body text-xs text-[var(--text-secondary)]">
                          <li className="flex items-start gap-2">
                            <Check
                              size={13}
                              className="text-[var(--accent)] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>Akses reseller aktif otomatis setelah bayar</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check
                              size={13}
                              className="text-[var(--accent)] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              Masa aktif {RESELLER_POINT_POLICY.publicationMonths} bulan per
                              undangan
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check
                              size={13}
                              className="text-[var(--accent)] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>KalaPoin tidak hangus &amp; draft gratis</span>
                          </li>
                        </ul>
                      </div>

                      <button
                        type="button"
                        disabled={!canManage || busy || orderingPkgId !== null}
                        onClick={() => void handleSelectPackage(pkg)}
                        className="ws-btn-primary min-h-[44px] px-5 inline-flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {busy
                          ? "Memproses…"
                          : pkg.priceIdr > 0 && midtransEnabled
                            ? "Top-up & Aktifkan"
                            : "Pesan Paket"}
                        {!busy && <ArrowRight size={14} aria-hidden="true" />}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
      </div>
    </div>
  );
}
