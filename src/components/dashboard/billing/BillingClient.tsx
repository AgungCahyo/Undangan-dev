"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Eye,
  Globe,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { loadMidtransSnapScript } from "@/src/components/dashboard/billing/midtrans-client";
import {
  formatIdr,
  getBillingCycleLabel,
  type EntitlementsMap,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import {
  deriveCustomerInvitationStatus,
  formatIndonesianDate,
} from "@/src/modules/billing/customer-status";
import { normalizeAndValidateCustomDomain } from "@/src/modules/billing/custom-domain";
import type { OrderRecord } from "@/src/modules/billing/supabase-billing";
import { getErrorMessage } from "@/src/lib/errors";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  ModalDialog,
  StatusText,
  type StatusTone,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

interface MidtransClientConfig {
  clientKey: string;
  isProduction: boolean;
  configured: boolean;
}

export interface BillingInvitationItem {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "archived" | "suspended";
  isLegacyRoot?: boolean;
  publishedAt?: string | null;
  expiresAt?: string | null;
  graceEndsAt?: string | null;
  hasUnpublishedChanges?: boolean;
  renewalCount?: number;
}

interface BillingClientProps {
  workspaceId: string;
  workspaceName: string;
  userEmail?: string;
  tenantType?: "personal" | "reseller" | "whitelabel";
  invitations: BillingInvitationItem[];
  initialInvitationId?: string;
  schemaReady: boolean;
  packages: PackageCatalogItem[];
  entitlementsByInvitationId: Record<string, EntitlementsMap>;
  initialOrders: OrderRecord[];
  midtransConfig?: MidtransClientConfig;
}

const ORDER_STATUS_LABELS: Record<OrderRecord["status"], string> = {
  pending: "Menunggu Pembayaran",
  paid: "Berhasil",
  expired: "Kedaluwarsa",
  failed: "Gagal",
  refunded: "Dikembalikan",
};

const ORDER_STATUS_TONE: Record<OrderRecord["status"], StatusTone> = {
  pending: "warning",
  paid: "success",
  expired: "neutral",
  failed: "error",
  refunded: "info",
};

function isSafeMidtransUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === "midtrans.com" ||
      host.endsWith(".midtrans.com") ||
      host === "veritrans.co.id" ||
      host.endsWith(".veritrans.co.id")
    );
  } catch {
    return false;
  }
}

export function BillingClient({
  workspaceId,
  workspaceName,
  userEmail,
  tenantType = "personal",
  invitations,
  initialInvitationId,
  schemaReady,
  packages,
  entitlementsByInvitationId,
  initialOrders,
  midtransConfig,
}: BillingClientProps) {
  const router = useRouter();
  const toast = useToast();
  const isReseller = tenantType !== "personal";
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [entitlementMap, setEntitlementMap] = useState<Record<string, EntitlementsMap>>(
    entitlementsByInvitationId
  );
  const [filterInvId, setFilterInvId] = useState<string>(initialInvitationId ?? "all");
  const [creatingActionKey, setCreatingActionKey] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [detailOrder, setDetailOrder] = useState<OrderRecord | null>(null);
  const [domainModalOpen, setDomainModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    invitation: BillingInvitationItem;
    pkg: PackageCatalogItem;
    label: string;
  } | null>(null);
  const [fallbackPayLink, setFallbackPayLink] = useState<{
    orderCode: string;
    url: string;
  } | null>(null);
  const [domainDraft, setDomainDraft] = useState("");
  const [domainCheck, setDomainCheck] = useState<{ ok: boolean; text: string } | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const autoSyncedOrderRef = useRef<string | null>(null);

  const packageByCode = useMemo(
    () => new Map(packages.map((p) => [p.code, p])),
    [packages]
  );

  const invitationTitleById = useMemo(
    () => new Map(invitations.map((i) => [i.id, i.title])),
    [invitations]
  );

  const invitationRows = useMemo(
    () =>
      invitations.map((inv) => ({
        invitation: inv,
        summary: deriveCustomerInvitationStatus({
          invitation: inv,
          entitlements: entitlementMap[inv.id],
          orders,
        }),
      })),
    [invitations, entitlementMap, orders]
  );

  const summaryStats = useMemo(() => {
    const activePaid = invitationRows.filter((r) => r.summary.hasPaidPlan).length;
    const pendingCount = orders.filter((o) => o.status === "pending").length;
    const totalPaidIdr = orders
      .filter((o) => o.status === "paid")
      .reduce((acc, o) => acc + o.finalAmountIdr, 0);
    const attentionCount = invitationRows.filter(
      (r) =>
        r.summary.statusKey === "expiring_soon" || r.summary.statusKey === "expired"
    ).length;
    return { activePaid, pendingCount, totalPaidIdr, attentionCount };
  }, [invitationRows, orders]);

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === "pending"),
    [orders]
  );

  const filteredOrders = useMemo(
    () =>
      filterInvId === "all"
        ? orders
        : orders.filter((o) => o.invitationId === filterInvId),
    [orders, filterInvId]
  );

  const refreshOrdersAndEntitlements = async (invitationId?: string) => {
    const params = new URLSearchParams({ workspaceId });
    if (invitationId) params.set("invitationId", invitationId);
    try {
      const res = await fetch(`/api/dashboard/orders?${params.toString()}`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        orders?: OrderRecord[];
        entitlements?: EntitlementsMap;
      };
      if (res.ok && Array.isArray(json.orders)) {
        setOrders(json.orders);
      }
      if (res.ok && json.entitlements && invitationId) {
        setEntitlementMap((prev) => ({ ...prev, [invitationId]: json.entitlements! }));
      }
    } catch {
      // Keep current state cleanly on transient failure.
    }
  };

  const handleSyncOrderStatus = async (
    order: OrderRecord,
    options?: { silent?: boolean; retryOnPending?: boolean }
  ) => {
    if (!midtransConfig?.configured) return;
    setSyncingOrderId(order.id);

    const requestSync = async () => {
      const res = await fetch(`/api/dashboard/orders/${order.id}/sync`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: OrderRecord;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.order) {
        throw new Error(json.error || "Gagal memeriksa status pembayaran.");
      }
      return json.order;
    };

    try {
      let synced = await requestSync();
      if (synced.status === "pending" && options?.retryOnPending) {
        await new Promise((r) => setTimeout(r, 1800));
        synced = await requestSync();
      }

      setOrders((prev) => prev.map((o) => (o.id === synced.id ? synced : o)));
      setDetailOrder((prev) => (prev?.id === synced.id ? synced : prev));
      await refreshOrdersAndEntitlements(
        synced.invitationId ?? order.invitationId ?? undefined
      );

      if (synced.status === "paid") {
        setFallbackPayLink(null);
        const msg = `Pembayaran ${synced.orderCode} berhasil dikonfirmasi.`;
        setFeedback({ kind: "ok", text: msg });
        toast.success(msg);
        router.refresh();
      } else if (synced.status === "expired" || synced.status === "failed") {
        setFallbackPayLink(null);
        setFeedback({
          kind: "err",
          text: `Transaksi ${synced.orderCode} berstatus ${ORDER_STATUS_LABELS[synced.status]} dan tidak menagih biaya.`,
        });
      } else if (!options?.silent) {
        toast.info(`Transaksi ${synced.orderCode} masih berstatus Menunggu Pembayaran.`);
      }
    } catch (err) {
      if (!options?.silent) {
        setFeedback({
          kind: "err",
          text: getErrorMessage(err, "Gagal memeriksa status pembayaran."),
        });
      }
    } finally {
      setSyncingOrderId(null);
    }
  };

  useEffect(() => {
    if (!midtransConfig?.configured) return;
    const candidate = initialOrders.find(
      (o) =>
        o.status === "pending" &&
        (o.paymentProvider === "midtrans" || Boolean(o.snapToken))
    );
    if (!candidate || autoSyncedOrderRef.current === candidate.id) return;
    autoSyncedOrderRef.current = candidate.id;
    void handleSyncOrderStatus(candidate, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePayWithMidtrans = async (order: OrderRecord) => {
    if (!midtransConfig?.configured) {
      setFeedback({
        kind: "err",
        text: "Pembayaran otomatis belum aktif di server. Transaksi Anda tetap tercatat.",
      });
      return;
    }

    setPayingOrderId(order.id);
    setFallbackPayLink(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/dashboard/orders/${order.id}/snap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnPath: "/dashboard/billing" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: OrderRecord;
        snapToken?: string;
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.snapToken) {
        throw new Error(json.error || "Gagal membuka sesi pembayaran.");
      }

      if (json.order) {
        setOrders((prev) => prev.map((o) => (o.id === json.order!.id ? json.order! : o)));
      }

      const safeRedirect = isSafeMidtransUrl(json.redirectUrl) ? json.redirectUrl : null;
      const snapReady = await loadMidtransSnapScript(
        midtransConfig.clientKey,
        midtransConfig.isProduction
      );

      if (!snapReady || !window.snap) {
        if (safeRedirect) {
          setFallbackPayLink({ orderCode: order.orderCode, url: safeRedirect });
        }
        setFeedback({
          kind: "ok",
          text: `Sesi pembayaran ${order.orderCode} siap. Buka tautan di bawah untuk melanjutkan.`,
        });
        return;
      }

      window.snap.pay(json.snapToken, {
        onSuccess: () => {
          setFeedback({
            kind: "ok",
            text: `Pembayaran ${order.orderCode} dikirim. Memeriksa status...`,
          });
          void handleSyncOrderStatus(order, { silent: true, retryOnPending: true });
        },
        onPending: () => {
          setFeedback({
            kind: "ok",
            text: `Pesanan ${order.orderCode} menunggu penyelesaian pembayaran Anda.`,
          });
          void handleSyncOrderStatus(order, { silent: true });
        },
        onError: () => {
          setFeedback({
            kind: "err",
            text: `Pembayaran ${order.orderCode} belum berhasil. Kamu dapat mencoba lagi kapan saja.`,
          });
          void handleSyncOrderStatus(order, { silent: true });
        },
        onClose: () => {
          if (safeRedirect) {
            setFallbackPayLink({ orderCode: order.orderCode, url: safeRedirect });
          }
          void handleSyncOrderStatus(order, { silent: true });
        },
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal membuka sesi pembayaran."),
      });
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleConfirmOrder = async (
    invitation: BillingInvitationItem,
    pkg: PackageCatalogItem
  ) => {
    const actionKey = `${invitation.id}:${pkg.code}`;
    setCreatingActionKey(actionKey);
    setFeedback(null);

    try {
      const res = await fetch("/api/dashboard/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: invitation.id,
          packageCode: pkg.code,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: OrderRecord;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.order) {
        throw new Error(json.error || "Gagal membuat pesanan.");
      }

      const created = json.order;
      setOrders((prev) => {
        const exists = prev.some((o) => o.id === created.id);
        return exists ? prev.map((o) => (o.id === created.id ? created : o)) : [created, ...prev];
      });

      if (midtransConfig?.configured) {
        await handlePayWithMidtrans(created);
      } else {
        setFeedback({
          kind: "ok",
          text: `Pesanan ${created.orderCode} (${pkg.name}) tercatat.`,
        });
      }
    } catch (err) {
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal memproses pesanan."),
      });
    } finally {
      setCreatingActionKey(null);
    }
  };

  const handleValidateDomain = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = normalizeAndValidateCustomDomain(domainDraft);
    if (!res.ok) {
      setDomainCheck({ ok: false, text: res.error });
      return;
    }
    setDomainCheck({
      ok: true,
      text: `Format domain valid: ${res.domain}. Setelah memesan add-on Custom Domain, tim kami membantu aktivasi DNS domain Anda.`,
    });
  };

  const renewalPkg = packageByCode.get("renewal-12m") ?? null;
  const premiumPkg = packageByCode.get("premium") ?? null;
  const customDomainPkg = packageByCode.get("addon-custom-domain") ?? null;
  const photoBoothPkg = (() => {
    const p = packageByCode.get("addon-photobooth");
    return p && p.isActive && p.priceIdr > 0 ? p : null;
  })();
  const photoWallPkg = (() => {
    const p = packageByCode.get("addon-photowall");
    return p && p.isActive && p.priceIdr > 0 ? p : null;
  })();
  const photoBundlePkg = (() => {
    const p = packageByCode.get("addon-photobooth-bundle");
    return p && p.isActive && p.priceIdr > 0 ? p : null;
  })();
  const hasAnyActivePhotoAddon = Boolean(photoBoothPkg || photoWallPkg || photoBundlePkg);
  const showEmptyBillingState = orders.length === 0 && summaryStats.activePaid === 0;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <WorkspaceHeader
        active="billing"
        workspaceName={workspaceName}
        userEmail={userEmail}
        tenantType={tenantType}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-10">
        {/* Header */}
        <section className="space-y-1.5 border-b border-[var(--border-subtle)] pb-5 max-w-2xl">
          <p className="eyebrow text-[var(--accent)]">
            {isReseller ? "Poin & Riwayat Akun" : "Riwayat & Masa Aktif"}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
            {isReseller ? "Poin & Riwayat Transaksi" : "Paket & Pembayaran"}
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            {isReseller
              ? "Akun reseller menerbitkan dan mengaktifkan ulang undangan menggunakan saldo poin prabayar. Pelanggan Anda membayar langsung kepada Anda."
              : "Kelola masa aktif, perpanjangan, add-on terpasang, dan seluruh riwayat transaksi per undangan Anda."}
          </p>
        </section>

        {isReseller ? (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <p className="eyebrow text-[var(--accent)] inline-flex items-center gap-1.5">
                <Wallet size={13} aria-hidden="true" />
                Sistem Poin Prabayar Reseller Aktif
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                Kelola Saldo Poin &amp; Publikasi Undangan Klien
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                1 poin berlaku untuk 1 kali publikasi atau aktivasi ulang masa aktif 6 bulan dengan
                seluruh template dan fitur standar terbuka. Pembuatan draft dan pengeditan selama
                masa aktif gratis. Pembayaran pribadi melalui Midtrans dinonaktifkan untuk akun
                reseller.
              </p>
            </div>
            <Link
              href="/business/dashboard?tab=points"
              className="btn-editorial-filled !w-auto !py-3 !px-6 min-h-[44px] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Kelola Poin di Dashboard</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </section>
        ) : null}

        {!schemaReady ? (
          <InlineFeedback
            kind="info"
            message="Ringkasan pembayaran membutuhkan koneksi database yang aktif untuk memuat data transaksi."
          />
        ) : null}

        {feedback ? (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {fallbackPayLink && isSafeMidtransUrl(fallbackPayLink.url) ? (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Lanjutkan pembayaran transaksi{" "}
              <span className="font-mono text-[var(--text-primary)]">
                {fallbackPayLink.orderCode}
              </span>
              :
            </p>
            <a
              href={fallbackPayLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-editorial-sm whitespace-nowrap min-h-[40px]"
            >
              Buka Halaman Pembayaran
            </a>
          </div>
        ) : null}

        {!isReseller && showEmptyBillingState ? (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-10">
            <EmptyState
              eyebrow="Belum Ada Transaksi"
              title="Kamu belum memiliki pembayaran"
              description="Menyusun draft undangan di KalaNikah sepenuhnya gratis. Saat salah satu undanganmu siap dibagikan ke tamu, pilih paket langsung dari undangan tersebut."
              action={
                <Link
                  href="/dashboard?view=templates"
                  className="btn-editorial-filled !w-auto !py-2.5 !px-6 min-h-[44px] inline-flex items-center gap-2"
                >
                  Pilih Template Undangan
                </Link>
              }
            />
          </section>
        ) : !isReseller ? (
          <>
            {/* 1. Ringkasan Pembayaran */}
            <section
              aria-label="Ringkasan pembayaran"
              className="grid grid-cols-2 lg:grid-cols-4 gap-5 border-b border-[var(--border-subtle)] pb-7"
            >
              <div className="space-y-1">
                <p className="eyebrow text-[10px]">Undangan Berbayar</p>
                <p className="font-display text-3xl text-[var(--text-primary)] tabular-nums">
                  {summaryStats.activePaid}
                </p>
                <p className="font-body text-xs text-[var(--text-tertiary)]">
                  Dari {invitations.length} undangan aktif
                </p>
              </div>
              <div className="space-y-1">
                <p className="eyebrow text-[10px]">Menunggu Pembayaran</p>
                <p
                  className={`font-display text-3xl tabular-nums ${
                    summaryStats.pendingCount > 0
                      ? "text-[var(--status-warning)]"
                      : "text-[var(--text-primary)]"
                  }`}
                >
                  {summaryStats.pendingCount}
                </p>
                <p className="font-body text-xs text-[var(--text-tertiary)]">
                  {summaryStats.pendingCount > 0 ? "Perlu diselesaikan" : "Tidak ada tertunda"}
                </p>
              </div>
              <div className="space-y-1">
                <p className="eyebrow text-[10px]">Total Pembayaran Berhasil</p>
                <p className="font-display text-3xl text-[var(--text-primary)] tabular-nums">
                  {summaryStats.totalPaidIdr > 0
                    ? formatIdr(summaryStats.totalPaidIdr)
                    : "Rp0"}
                </p>
                <p className="font-body text-xs text-[var(--text-tertiary)]">
                  Akumulasi transaksi lunas
                </p>
              </div>
              <div className="space-y-1">
                <p className="eyebrow text-[10px]">Perlu Perpanjangan</p>
                <p
                  className={`font-display text-3xl tabular-nums ${
                    summaryStats.attentionCount > 0
                      ? "text-[var(--status-warning)]"
                      : "text-[var(--text-primary)]"
                  }`}
                >
                  {summaryStats.attentionCount}
                </p>
                <p className="font-body text-xs text-[var(--text-tertiary)]">
                  Akan berakhir atau kedaluwarsa
                </p>
              </div>
            </section>

            {/* 2. Pending Payments Banner */}
            {pendingOrders.length > 0 && (
              <section aria-label="Pembayaran menunggu penyelesaian" className="space-y-3">
                {pendingOrders.map((pending) => {
                  const invTitle =
                    (pending.invitationId && invitationTitleById.get(pending.invitationId)) ||
                    "Undangan";
                  return (
                    <div
                      key={pending.id}
                      className="border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-5 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1 max-w-2xl">
                        <p className="eyebrow text-[var(--status-warning)] inline-flex items-center gap-1.5">
                          <CalendarClock size={13} aria-hidden="true" />
                          Menunggu Pembayaran · {pending.orderCode}
                        </p>
                        <p className="font-display text-xl text-[var(--text-primary)]">
                          {pending.packageName} untuk &ldquo;{invTitle}&rdquo; —{" "}
                          <span className="tabular-nums">{formatIdr(pending.finalAmountIdr)}</span>
                        </p>
                        <p className="font-body text-xs text-[var(--text-secondary)]">
                          Selesaikan pembayaran atau periksa status apabila sudah melakukan transfer.
                        </p>
                      </div>
                      {midtransConfig?.configured ? (
                        <div className="flex flex-wrap gap-2.5 shrink-0">
                          <button
                            type="button"
                            disabled={
                              payingOrderId === pending.id || syncingOrderId === pending.id
                            }
                            onClick={() => void handlePayWithMidtrans(pending)}
                            className="btn-editorial-filled !w-auto !py-2.5 !px-4 min-h-[42px]"
                          >
                            {payingOrderId === pending.id
                              ? "Membuka..."
                              : "Lanjutkan Pembayaran"}
                          </button>
                          <button
                            type="button"
                            disabled={
                              syncingOrderId === pending.id || payingOrderId === pending.id
                            }
                            onClick={() => void handleSyncOrderStatus(pending)}
                            className="btn-editorial-sm min-h-[42px] !px-3.5 inline-flex items-center gap-1.5"
                          >
                            <RefreshCw
                              size={13}
                              className={syncingOrderId === pending.id ? "animate-spin" : ""}
                              aria-hidden="true"
                            />
                            {syncingOrderId === pending.id ? "Memeriksa..." : "Cek Status"}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </section>
            )}
          </>
        ) : null}

        {/* 3. Paket & Masa Aktif per Undangan */}
        {!isReseller && invitations.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl text-[var(--text-primary)]">
                  Paket &amp; Masa Aktif per Undangan
                </h2>
                <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)]">
                  Setiap undangan dikelola terpisah. Perpanjangan hanya tersedia untuk undangan
                  yang sudah diterbitkan.
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              {invitationRows.map(({ invitation: inv, summary }) => {
                const isPublishedLifecycle =
                  summary.statusKey === "active" ||
                  summary.statusKey === "expiring_soon" ||
                  summary.statusKey === "expired";

                return (
                  <article
                    key={inv.id}
                    className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <StatusText
                          tone={summary.tone}
                          label={
                            summary.statusKey === "free_draft"
                              ? "Draft"
                              : summary.statusLabel
                          }
                        />
                        <span className="font-mono text-xs text-[var(--text-tertiary)]">
                          /i/{inv.slug}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl text-[var(--text-primary)]">
                        {inv.title}
                      </h3>
                      <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)]">
                        {summary.hasPaidPlan ? (
                          <>
                            <span className="font-medium text-[var(--text-primary)]">
                              Paket {summary.packageLabel}
                            </span>
                            {summary.hasCustomDomainAddon ? " · Domain Pribadi Aktif" : ""}
                            {summary.hasPhotoBoothAddon ? " · PhotoBooth Aktif" : ""}
                            {summary.hasPhotoWallAddon ? " · PhotoWall Aktif" : ""}
                            {" · "}
                            {summary.validitySummary}
                          </>
                        ) : (
                          summary.validitySummary
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {!isPublishedLifecycle && (
                        <Link
                          href={`/dashboard/${inv.id}/publish`}
                          className="btn-editorial-sm min-h-[42px] !px-4"
                        >
                          {summary.statusKey === "pending_payment"
                            ? "Lanjutkan Pembayaran"
                            : summary.statusKey === "paid_ready"
                              ? "Terbitkan Undangan"
                              : "Pilih Paket & Terbitkan"}
                        </Link>
                      )}

                      {isPublishedLifecycle && renewalPkg && (
                        <button
                          type="button"
                          disabled={creatingActionKey !== null || !schemaReady}
                          onClick={() =>
                            setConfirmAction({
                              invitation: inv,
                              pkg: renewalPkg,
                              label:
                                summary.statusKey === "expired"
                                  ? "Aktifkan Kembali 12 Bulan"
                                  : "Perpanjang 12 Bulan",
                            })
                          }
                          className={`${
                            summary.statusKey === "expiring_soon" ||
                            summary.statusKey === "expired"
                              ? "btn-editorial-filled !w-auto !py-2 !px-4"
                              : "btn-editorial-sm !px-4"
                          } min-h-[42px] whitespace-nowrap disabled:opacity-50`}
                        >
                          {summary.statusKey === "expired"
                            ? `Aktifkan Kembali (${formatIdr(renewalPkg.priceIdr)})`
                            : `Perpanjang 12 Bulan (${formatIdr(renewalPkg.priceIdr)})`}
                        </button>
                      )}

                      {summary.packageTier === "basic" && premiumPkg && (
                        <button
                          type="button"
                          disabled={creatingActionKey !== null || !schemaReady}
                          onClick={() =>
                            setConfirmAction({
                              invitation: inv,
                              pkg: premiumPkg,
                              label: "Upgrade ke Paket Premium",
                            })
                          }
                          className="btn-editorial-sm min-h-[42px] !px-4 whitespace-nowrap disabled:opacity-50"
                        >
                          Upgrade ke Premium ({formatIdr(premiumPkg.priceIdr)})
                        </button>
                      )}

                      {summary.hasPaidPlan &&
                        !summary.hasCustomDomainAddon &&
                        customDomainPkg && (
                          <button
                            type="button"
                            disabled={creatingActionKey !== null || !schemaReady}
                            onClick={() =>
                              setConfirmAction({
                                invitation: inv,
                                pkg: customDomainPkg,
                                label: "Tambah Domain Pribadi (1 Tahun)",
                              })
                            }
                            className="btn-editorial-sm min-h-[42px] !px-4 whitespace-nowrap disabled:opacity-50"
                          >
                            Tambah Domain Pribadi ({formatIdr(customDomainPkg.priceIdr)})
                          </button>
                        )}

                      {summary.hasPaidPlan &&
                        !summary.hasPhotoBoothAddon &&
                        !summary.hasPhotoWallAddon &&
                        photoBundlePkg && (
                          <button
                            type="button"
                            disabled={creatingActionKey !== null || !schemaReady}
                            onClick={() =>
                              setConfirmAction({
                                invitation: inv,
                                pkg: photoBundlePkg,
                                label: "Tambah Bundel PhotoBooth & PhotoWall",
                              })
                            }
                            className="btn-editorial-sm min-h-[42px] !px-4 whitespace-nowrap disabled:opacity-50"
                          >
                            Bundel Booth &amp; Wall ({formatIdr(photoBundlePkg.priceIdr)})
                          </button>
                        )}

                      {summary.hasPaidPlan &&
                        !summary.hasPhotoBoothAddon &&
                        photoBoothPkg && (
                          <button
                            type="button"
                            disabled={creatingActionKey !== null || !schemaReady}
                            onClick={() =>
                              setConfirmAction({
                                invitation: inv,
                                pkg: photoBoothPkg,
                                label: "Tambah Add-on PhotoBooth",
                              })
                            }
                            className="btn-editorial-sm min-h-[42px] !px-4 whitespace-nowrap disabled:opacity-50"
                          >
                            Tambah PhotoBooth ({formatIdr(photoBoothPkg.priceIdr)})
                          </button>
                        )}

                      {summary.hasPaidPlan &&
                        !summary.hasPhotoWallAddon &&
                        photoWallPkg && (
                          <button
                            type="button"
                            disabled={creatingActionKey !== null || !schemaReady}
                            onClick={() =>
                              setConfirmAction({
                                invitation: inv,
                                pkg: photoWallPkg,
                                label: "Tambah Add-on PhotoWall",
                              })
                            }
                            className="btn-editorial-sm min-h-[42px] !px-4 whitespace-nowrap disabled:opacity-50"
                          >
                            Tambah PhotoWall ({formatIdr(photoWallPkg.priceIdr)})
                          </button>
                        )}
                    </div>
                  </article>
                );
              })}
            </div>

            {!hasAnyActivePhotoAddon && (
              <div className="border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-1">
                <p className="font-body text-sm font-medium text-[var(--text-primary)]">
                  Add-on PhotoBooth &amp; PhotoWall
                </p>
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  PhotoBooth dan PhotoWall untuk pembelian baru mengikuti masa aktif publikasi
                  undangan dan akan tersedia setelah tarif resmi diaktifkan. Undangan lama yang
                  sudah memiliki akses tetap dapat menggunakannya tanpa biaya tambahan.
                </p>
              </div>
            )}
          </section>
        )}

        {/* 4. Riwayat Transaksi */}
        {orders.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Riwayat Transaksi
              </h2>
              <div className="flex flex-wrap items-center gap-2.5">
                {invitations.length > 1 && (
                  <select
                    aria-label="Filter riwayat berdasarkan undangan"
                    value={filterInvId}
                    onChange={(e) => setFilterInvId(e.target.value)}
                    className="input-editorial !w-auto min-h-[38px] text-xs"
                  >
                    <option value="all">Semua Undangan</option>
                    {invitations.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.title}
                      </option>
                    ))}
                  </select>
                )}
                {!isReseller && (
                  <button
                    type="button"
                    onClick={() => setDomainModalOpen(true)}
                    className="btn-editorial-sm min-h-[38px] inline-flex items-center gap-1.5"
                  >
                    <Globe size={13} aria-hidden="true" />
                    Cek Format Domain
                  </button>
                )}
              </div>
            </div>

            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tanggal</th>
                    <th className="px-4 py-3 font-medium">Nama Undangan</th>
                    <th className="px-4 py-3 font-medium">Produk / Paket</th>
                    <th className="px-4 py-3 font-medium text-right">Nominal</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[var(--bg-secondary)]/40">
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-primary)] whitespace-nowrap">
                        {(order.invitationId && invitationTitleById.get(order.invitationId)) ||
                          "—"}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-primary)] whitespace-nowrap">
                        {order.packageName}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                        {formatIdr(order.finalAmountIdr)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText
                          tone={ORDER_STATUS_TONE[order.status]}
                          label={ORDER_STATUS_LABELS[order.status]}
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {!isReseller && order.status === "pending" && midtransConfig?.configured ? (
                            <button
                              type="button"
                              disabled={
                                payingOrderId === order.id || syncingOrderId === order.id
                              }
                              onClick={() => void handlePayWithMidtrans(order)}
                              className="btn-editorial-sm min-h-[36px] !px-3 text-xs whitespace-nowrap"
                            >
                              {payingOrderId === order.id ? "Membuka..." : "Bayar"}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setDetailOrder(order)}
                            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 font-body text-xs text-[var(--accent)] hover:underline whitespace-nowrap"
                          >
                            <Eye size={13} aria-hidden="true" />
                            Detail Transaksi
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* Domain Validator Modal */}
      <ModalDialog
        open={domainModalOpen}
        size="sm"
        title="Cek Format Domain Pribadi"
        description="Periksa apakah nama domain valid sebelum memesan add-on Custom Domain untuk undangan aktif Anda."
        onClose={() => setDomainModalOpen(false)}
      >
        <form onSubmit={handleValidateDomain} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="billing-domain-check" className="font-body text-xs text-[var(--text-secondary)]">
              Nama Domain
            </label>
            <input
              id="billing-domain-check"
              type="text"
              value={domainDraft}
              onChange={(e) => setDomainDraft(e.target.value)}
              placeholder="mis. nadia-dimas.id"
              className="input-box"
            />
          </div>
          {domainCheck ? (
            <InlineFeedback
              kind={domainCheck.ok ? "success" : "error"}
              message={domainCheck.text}
            />
          ) : null}
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setDomainModalOpen(false)}
              className="btn-editorial-sm"
            >
              Tutup
            </button>
            <button type="submit" className="btn-editorial-filled !w-auto !px-5">
              Periksa Domain
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Transaction Detail Modal */}
      <ModalDialog
        open={detailOrder !== null}
        size="sm"
        title="Detail Transaksi"
        description={detailOrder ? `Kode Pesanan ${detailOrder.orderCode}` : undefined}
        onClose={() => setDetailOrder(null)}
        footer={
          <>
            <button type="button" onClick={() => setDetailOrder(null)} className="btn-editorial-sm">
              Tutup
            </button>
            {!isReseller && detailOrder?.status === "pending" && midtransConfig?.configured ? (
              <button
                type="button"
                onClick={() => {
                  const target = detailOrder;
                  setDetailOrder(null);
                  if (target) void handlePayWithMidtrans(target);
                }}
                className="btn-editorial-filled !w-auto !px-5"
              >
                Lanjutkan Pembayaran
              </button>
            ) : null}
          </>
        }
      >
        {detailOrder && (
          <dl className="divide-y divide-[var(--border-subtle)] border border-[var(--border)] bg-[var(--bg-primary)] px-4 font-body text-xs">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Kode Pesanan</dt>
              <dd className="font-mono text-[var(--text-primary)]">{detailOrder.orderCode}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Undangan</dt>
              <dd className="text-[var(--text-primary)] font-medium text-right">
                {(detailOrder.invitationId &&
                  invitationTitleById.get(detailOrder.invitationId)) ||
                  "—"}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Produk / Paket</dt>
              <dd className="text-[var(--text-primary)] text-right">{detailOrder.packageName}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Nominal</dt>
              <dd className="font-medium tabular-nums text-[var(--text-primary)]">
                {formatIdr(detailOrder.finalAmountIdr)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Status</dt>
              <dd>
                <StatusText
                  tone={ORDER_STATUS_TONE[detailOrder.status]}
                  label={ORDER_STATUS_LABELS[detailOrder.status]}
                />
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Tanggal Dibuat</dt>
              <dd className="tabular-nums text-[var(--text-secondary)]">
                {formatIndonesianDate(detailOrder.createdAt)}
              </dd>
            </div>
            {detailOrder.paidAt && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[var(--text-tertiary)]">Waktu Lunas</dt>
                <dd className="tabular-nums text-[var(--text-secondary)]">
                  {formatIndonesianDate(detailOrder.paidAt)}
                </dd>
              </div>
            )}
          </dl>
        )}
      </ModalDialog>

      {/* Pre-Checkout Modal for Contextual Renewal / Upgrade / Custom Domain */}
      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction?.label ?? "Konfirmasi Pesanan"}
        description="Periksa detail layanan untuk undangan di bawah sebelum melanjutkan pembayaran."
        confirmLabel={midtransConfig?.configured ? "Lanjutkan Pembayaran" : "Buat Pesanan"}
        cancelLabel="Batal"
        busy={creatingActionKey !== null}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          const target = confirmAction;
          setConfirmAction(null);
          if (target) void handleConfirmOrder(target.invitation, target.pkg);
        }}
      >
        {confirmAction && (
          <dl className="divide-y divide-[var(--border-subtle)] border border-[var(--border)] bg-[var(--bg-primary)] px-4 font-body text-xs">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Undangan</dt>
              <dd className="text-[var(--text-primary)] font-medium text-right">
                {confirmAction.invitation.title}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Layanan</dt>
              <dd className="text-[var(--text-primary)] text-right">
                {confirmAction.pkg.name} ({getBillingCycleLabel(confirmAction.pkg.billingCycle, confirmAction.pkg.kind, confirmAction.pkg.code)})
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Total Pembayaran</dt>
              <dd className="font-display text-xl tabular-nums text-[var(--text-primary)]">
                {formatIdr(confirmAction.pkg.priceIdr)}
              </dd>
            </div>
          </dl>
        )}
      </ConfirmDialog>
    </div>
  );
}
