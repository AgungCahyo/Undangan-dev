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
import { WorkspaceShell } from "@/src/components/dashboard/WorkspaceHeader";
import { isSafeMidtransUrl, loadMidtransSnapScript } from "@/src/components/dashboard/billing/midtrans-client";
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
  canSwitchWorkspace?: boolean;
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

export function BillingClient({
  workspaceId,
  workspaceName,
  userEmail,
  tenantType = "personal",
  canSwitchWorkspace = false,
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
            text: `Pembayaran ${order.orderCode} belum berhasil. Anda dapat mencoba lagi kapan saja.`,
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
    <WorkspaceShell
      active="billing"
      workspaceName={workspaceName}
      userEmail={userEmail}
      tenantType={tenantType}
      canSwitchWorkspace={canSwitchWorkspace}
    >
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
        {/* Header */}
        <section className="space-y-1 max-w-2xl">
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
            {isReseller ? "Poin & Riwayat Transaksi" : "Ringkasan pembayaran"}
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)]">
            {isReseller
              ? "Akun reseller menerbitkan dan mengaktifkan ulang undangan menggunakan saldo poin prabayar. Pelanggan Anda membayar langsung kepada Anda."
              : "Kelola masa aktif, perpanjangan, add-on terpasang, dan seluruh riwayat transaksi per undangan Anda."}
          </p>
        </section>

        {isReseller ? (
          <section className="ws-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-[var(--ws-accent)] inline-flex items-center gap-1.5">
                <Wallet size={14} aria-hidden="true" />
                Sistem poin prabayar reseller aktif
              </p>
              <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--ws-text)]">
                Kelola saldo poin &amp; publikasi undangan klien
              </h2>
              <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                1 poin berlaku untuk 1 kali publikasi atau aktivasi ulang masa aktif 6 bulan dengan
                seluruh template dan fitur standar terbuka. Pembuatan draft dan pengeditan selama
                masa aktif gratis. Pembayaran pribadi melalui Midtrans dinonaktifkan untuk akun
                reseller.
              </p>
            </div>
            <Link
              href="/business/dashboard?tab=points"
              className="ws-btn-primary w-full sm:w-auto px-5 text-center shrink-0"
            >
              <span>Kelola poin</span>
              <ArrowRight size={15} aria-hidden="true" className="shrink-0" />
            </Link>
          </section>
        ) : null}

        {!schemaReady ? (
          <InlineFeedback
            kind="info"
            message="Ringkasan pembayaran sedang belum dapat dimuat saat ini. Silakan muat ulang halaman beberapa saat lagi."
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
          <div className="ws-card p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--ws-text-secondary)]">
              Lanjutkan pembayaran transaksi{" "}
              <span className="font-mono text-[var(--ws-text)]">
                {fallbackPayLink.orderCode}
              </span>
              :
            </p>
            <a
              href={fallbackPayLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ws-btn-secondary !min-h-[40px] !text-xs"
            >
              Buka halaman pembayaran
            </a>
          </div>
        ) : null}

        {!isReseller && showEmptyBillingState ? (
          <section className="ws-card p-6 sm:p-10">
            <EmptyState
              eyebrow="Belum ada transaksi"
              title="Anda belum memiliki pembayaran"
              description="Menyusun draft undangan di KalaNikah sepenuhnya gratis. Saat salah satu undangan Anda siap dibagikan ke tamu, pilih paket langsung dari undangan tersebut."
              action={
                <Link
                  href="/dashboard?view=templates"
                  className="ws-btn-primary px-6"
                >
                  Pilih desain undangan
                </Link>
              }
            />
          </section>
        ) : !isReseller ? (
          <>
            {/* 1. Ringkasan Pembayaran */}
            <section
              aria-label="Ringkasan pembayaran"
              className="grid grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <div className="ws-card p-4 sm:p-5 space-y-1">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">Undangan aktif berbayar</p>
                <p className="text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-[var(--ws-text)] tabular-nums">
                  {summaryStats.activePaid}
                </p>
                <p className="text-xs text-[var(--ws-text-muted)]">
                  Dari {invitations.length} undangan
                </p>
              </div>
              <div className="ws-card p-4 sm:p-5 space-y-1">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">Menunggu bayar</p>
                <p
                  className={`text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] tabular-nums ${
                    summaryStats.pendingCount > 0
                      ? "text-[var(--status-warning)]"
                      : "text-[var(--ws-text)]"
                  }`}
                >
                  {summaryStats.pendingCount}
                </p>
                <p className="text-xs text-[var(--ws-text-muted)]">
                  {summaryStats.pendingCount > 0 ? "Perlu diselesaikan" : "Tidak ada tertunda"}
                </p>
              </div>
              <div className="ws-card p-4 sm:p-5 space-y-1">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">Total transaksi lunas</p>
                <p className="text-xl sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ws-text)] tabular-nums">
                  {summaryStats.totalPaidIdr > 0
                    ? formatIdr(summaryStats.totalPaidIdr)
                    : "Rp0"}
                </p>
                <p className="text-xs text-[var(--ws-text-muted)]">
                  Akumulasi pembayaran
                </p>
              </div>
              <div className="ws-card p-4 sm:p-5 space-y-1">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">Perlu perpanjangan</p>
                <p
                  className={`text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] tabular-nums ${
                    summaryStats.attentionCount > 0
                      ? "text-[var(--status-warning)]"
                      : "text-[var(--ws-text)]"
                  }`}
                >
                  {summaryStats.attentionCount}
                </p>
                <p className="text-xs text-[var(--ws-text-muted)]">
                  Akan berakhir / lewat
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
                      className="rounded-2xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-5 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1 max-w-2xl">
                        <p className="text-xs font-medium text-[var(--status-warning)] inline-flex items-center gap-1.5">
                          <CalendarClock size={14} aria-hidden="true" />
                          Menunggu pembayaran · {pending.orderCode}
                        </p>
                        <p className="text-base sm:text-lg font-semibold text-[var(--ws-text)]">
                          {pending.packageName} untuk &ldquo;{invTitle}&rdquo; —{" "}
                          <span className="tabular-nums">{formatIdr(pending.finalAmountIdr)}</span>
                        </p>
                        <p className="text-xs text-[var(--ws-text-secondary)]">
                          Selesaikan pembayaran atau periksa status apabila sudah melakukan transfer.
                        </p>
                      </div>
                      {midtransConfig?.configured ? (
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={
                              payingOrderId === pending.id || syncingOrderId === pending.id
                            }
                            onClick={() => void handlePayWithMidtrans(pending)}
                            className="ws-btn-primary !min-h-[42px] !text-xs"
                          >
                            {payingOrderId === pending.id
                              ? "Membuka..."
                              : "Lanjutkan pembayaran"}
                          </button>
                          <button
                            type="button"
                            disabled={
                              syncingOrderId === pending.id || payingOrderId === pending.id
                            }
                            onClick={() => void handleSyncOrderStatus(pending)}
                            className="ws-btn-secondary !min-h-[42px] !text-xs"
                          >
                            <RefreshCw
                              size={13}
                              className={syncingOrderId === pending.id ? "animate-spin" : ""}
                              aria-hidden="true"
                            />
                            {syncingOrderId === pending.id ? "Memeriksa..." : "Cek status"}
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
            <div>
              <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--ws-text)]">
                Paket &amp; masa aktif per undangan
              </h2>
              <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)] mt-0.5">
                Setiap undangan dikelola terpisah. Perpanjangan tersedia untuk undangan yang sudah diterbitkan.
              </p>
            </div>

            <div className="grid gap-3">
              {invitationRows.map(({ invitation: inv, summary }) => {
                const isPublishedLifecycle =
                  summary.statusKey === "active" ||
                  summary.statusKey === "expiring_soon" ||
                  summary.statusKey === "expired";

                return (
                  <article
                    key={inv.id}
                    className="ws-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <StatusText
                          tone={summary.tone}
                          label={
                            summary.statusKey === "free_draft"
                              ? "Draft"
                              : summary.statusLabel
                          }
                        />
                        <span aria-hidden="true" className="text-xs text-[var(--ws-text-muted)]">·</span>
                        <span className="font-mono text-xs text-[var(--ws-text-muted)]">
                          /i/{inv.slug}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-[var(--ws-text)]">
                        {inv.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)]">
                        {summary.hasPaidPlan ? (
                          <>
                            <span className="font-medium text-[var(--ws-text)]">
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
              <div className="rounded-2xl border border-dashed border-[var(--ws-border)] bg-[var(--ws-surface)] p-5 space-y-1">
                <p className="text-sm font-medium text-[var(--ws-text)]">
                  Add-on PhotoBooth &amp; PhotoWall
                </p>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Katalog add-on PhotoBooth dan PhotoWall saat ini belum dimuat dari server.
                  Pelanggan lama yang sudah memiliki akses tetap dapat menggunakannya tanpa biaya
                  tambahan.
                </p>
              </div>
            )}
          </section>
        )}

        {/* 4. Riwayat Transaksi */}
        {orders.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--ws-text)]">
                Riwayat transaksi
              </h2>
              <div className="flex flex-wrap items-center gap-2.5">
                {invitations.length > 1 && (
                  <select
                    aria-label="Filter riwayat berdasarkan undangan"
                    value={filterInvId}
                    onChange={(e) => setFilterInvId(e.target.value)}
                    className="ws-input !w-auto !min-h-[40px] !py-1.5 text-xs"
                  >
                    <option value="all">Semua undangan</option>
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
                    className="ws-btn-secondary !min-h-[40px] !text-xs"
                  >
                    <Globe size={13} aria-hidden="true" />
                    Cek format domain
                  </button>
                )}
              </div>
            </div>

            {/* Mobile card list */}
            <div className="md:hidden space-y-3">
              {filteredOrders.map((order) => (
                <article key={order.id} className="ws-card p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--ws-text)] truncate">
                        {order.packageName}
                      </p>
                      <p className="text-xs text-[var(--ws-text-secondary)] truncate">
                        {(order.invitationId && invitationTitleById.get(order.invitationId)) || "—"}
                      </p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums text-[var(--ws-text)] shrink-0">
                      {formatIdr(order.finalAmountIdr)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <StatusText
                      tone={ORDER_STATUS_TONE[order.status]}
                      label={ORDER_STATUS_LABELS[order.status]}
                    />
                    <span className="tabular-nums text-[var(--ws-text-muted)]">
                      {new Date(order.createdAt).toLocaleDateString("id-ID")}
                    </span>
                  </div>
                  <div className="pt-2.5 border-t border-[var(--ws-border-subtle)] flex items-center gap-2">
                    {!isReseller && order.status === "pending" && midtransConfig?.configured ? (
                      <button
                        type="button"
                        disabled={payingOrderId === order.id || syncingOrderId === order.id}
                        onClick={() => void handlePayWithMidtrans(order)}
                        className="ws-btn-primary flex-1 !min-h-[40px] !text-xs"
                      >
                        {payingOrderId === order.id ? "Membuka..." : "Bayar"}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setDetailOrder(order)}
                      className="ws-btn-secondary flex-1 !min-h-[40px] !text-xs"
                    >
                      <Eye size={13} aria-hidden="true" />
                      Detail
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block ws-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--ws-border-subtle)] bg-[var(--ws-soft)]/50 text-xs text-[var(--ws-text-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tanggal</th>
                    <th className="px-4 py-3 font-medium">Undangan</th>
                    <th className="px-4 py-3 font-medium">Produk / Paket</th>
                    <th className="px-4 py-3 font-medium text-right">Nominal</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ws-border-subtle)]">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[var(--ws-soft)]/30 transition-colors">
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--ws-text-secondary)] whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-[var(--ws-text)] whitespace-nowrap">
                        {(order.invitationId && invitationTitleById.get(order.invitationId)) || "—"}
                      </td>
                      <td className="px-4 py-3 text-[var(--ws-text)] whitespace-nowrap">
                        {order.packageName}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-[var(--ws-text)] whitespace-nowrap">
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
                              disabled={payingOrderId === order.id || syncingOrderId === order.id}
                              onClick={() => void handlePayWithMidtrans(order)}
                              className="ws-btn-primary !min-h-[34px] !px-3 !text-xs"
                            >
                              {payingOrderId === order.id ? "Membuka..." : "Bayar"}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setDetailOrder(order)}
                            className="inline-flex items-center gap-1 min-h-[34px] px-2.5 text-xs font-medium text-[var(--ws-accent)] hover:underline whitespace-nowrap"
                          >
                            <Eye size={13} aria-hidden="true" />
                            Detail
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
    </WorkspaceShell>
  );
}
