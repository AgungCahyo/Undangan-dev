"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  Pencil,
  RefreshCw,
  Send,
} from "lucide-react";
import { WorkspaceShell } from "@/src/components/dashboard/WorkspaceHeader";
import { isSafeMidtransUrl, loadMidtransSnapScript } from "@/src/components/dashboard/billing/midtrans-client";
import {
  formatIdr,
  getCompareAtSavings,
  type EntitlementsMap,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import {
  deriveCustomerInvitationStatus,
  formatIndonesianDate,
} from "@/src/modules/billing/customer-status";
import type { OrderRecord } from "@/src/modules/billing/supabase-billing";
import type { PublicationReadinessResult } from "@/src/modules/invitations/readiness";
import { getErrorMessage } from "@/src/lib/errors";
import {
  ConfirmDialog,
  FlowProgressStepper,
  InlineFeedback,
  ModalDialog,
  StatusText,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { buildBuilderTargetHref } from "@/src/components/dashboard/builder/builder-helpers";

interface MidtransClientConfig {
  clientKey: string;
  isProduction: boolean;
  configured: boolean;
}

export interface PublishConfirmationProps {
  workspaceId: string;
  workspaceName: string;
  userEmail?: string;
  tenantType?: "personal" | "reseller" | "whitelabel";
  invitation: {
    id: string;
    title: string;
    slug: string;
    status: "draft" | "published" | "archived" | "suspended";
    isLegacyRoot: boolean;
    publishedAt: string | null;
    expiresAt: string | null;
    graceEndsAt: string | null;
    hasUnpublishedChanges: boolean;
    renewalCount: number;
  };
  preview: {
    coverImage: string;
    coupleLabel: string;
    templateLabel: string;
  };
  readiness: PublicationReadinessResult;
  initialEntitlements: EntitlementsMap;
  initialOrders: OrderRecord[];
  plans: PackageCatalogItem[];
  photoAddons?: PackageCatalogItem[];
  midtransConfig: MidtransClientConfig;
  initialWantPhotoBooth?: boolean;
}

export function PublishConfirmationClient({
  workspaceId,
  workspaceName,
  userEmail,
  tenantType = "personal",
  invitation: initialInvitation,
  preview,
  readiness,
  initialEntitlements,
  initialOrders,
  plans,
  photoAddons = [],
  midtransConfig,
  initialWantPhotoBooth = false,
}: PublishConfirmationProps) {
  const router = useRouter();
  const toast = useToast();
  const [invitation, setInvitation] = useState(initialInvitation);
  const [entitlements, setEntitlements] = useState(initialEntitlements);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [wantPhotoBooth, setWantPhotoBooth] = useState(() => Boolean(initialWantPhotoBooth));
  const [wantPhotoWall, setWantPhotoWall] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [creatingPayment, setCreatingPayment] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [paymentProgress, setPaymentProgress] = useState<{
    phase: "creating" | "verifying" | "verified";
    orderCode?: string;
  } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [justPublished, setJustPublished] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [fallbackPayLink, setFallbackPayLink] = useState<{
    orderCode: string;
    url: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const autoSyncedRef = useRef<string | null>(null);

  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => ""
  );

  const returnPath = `/dashboard/${invitation.id}/publish`;

  const customerStatus = useMemo(
    () =>
      deriveCustomerInvitationStatus({
        invitation,
        entitlements,
        orders,
      }),
    [invitation, entitlements, orders]
  );

  const chosenPlan = plans.find((p) => p.code === "basic") ?? plans[0] ?? null;
  const photoBoothPkg = photoAddons.find((p) => p.code === "addon-photobooth") ?? null;
  const photoWallPkg = photoAddons.find((p) => p.code === "addon-photowall") ?? null;
  const photoBundlePkg = photoAddons.find((p) => p.code === "addon-photobooth-bundle") ?? null;

  const canBuyPhotoBooth = Boolean(photoBoothPkg && !customerStatus.hasPhotoBoothAddon);
  const canBuyPhotoWall = Boolean(photoWallPkg && !customerStatus.hasPhotoWallAddon);
  const canBuyPhotoBundle = Boolean(
    photoBundlePkg && !customerStatus.hasPhotoBoothAddon && !customerStatus.hasPhotoWallAddon
  );

  const selectedAddons = useMemo(() => {
    const activeBooth = canBuyPhotoBooth && wantPhotoBooth;
    const activeWall = canBuyPhotoWall && wantPhotoWall;
    if (activeBooth && activeWall && canBuyPhotoBundle && photoBundlePkg) {
      return [photoBundlePkg];
    }
    const items: PackageCatalogItem[] = [];
    if (activeBooth && photoBoothPkg) items.push(photoBoothPkg);
    if (activeWall && photoWallPkg) items.push(photoWallPkg);
    return items;
  }, [
    canBuyPhotoBooth,
    canBuyPhotoWall,
    canBuyPhotoBundle,
    wantPhotoBooth,
    wantPhotoWall,
    photoBoothPkg,
    photoWallPkg,
    photoBundlePkg,
  ]);

  const selectedAddonCodes = useMemo(
    () => selectedAddons.map((a) => a.code),
    [selectedAddons]
  );
  const addonsTotalIdr = selectedAddons.reduce((sum, item) => sum + item.priceIdr, 0);
  const selectedTotalIdr = (chosenPlan?.priceIdr ?? 0) + addonsTotalIdr;
  const getItemCompareAtIdr = (item: PackageCatalogItem | null): number =>
    item
      ? getCompareAtSavings(item.priceIdr, item.compareAtPriceIdr)?.compareAtIdr ?? item.priceIdr
      : 0;
  const selectedCompareAtTotalIdr =
    getItemCompareAtIdr(chosenPlan) +
    selectedAddons.reduce((sum, item) => sum + getItemCompareAtIdr(item), 0);
  const selectedTotalSavings = getCompareAtSavings(
    selectedTotalIdr,
    selectedCompareAtTotalIdr
  );

  const publicUrl = `${origin}/i/${invitation.slug}`;

  const waShareUrl = useMemo(() => {
    const text = [
      "Kepada Yth. Bapak/Ibu/Saudara/i,",
      "",
      "Tanpa mengurangi rasa hormat, perkenankan kami membagikan undangan digital kami:",
      "",
      `*${invitation.title}*`,
      publicUrl,
      "",
      "Merupakan kehormatan bagi kami apabila Anda berkenan hadir dan memberikan doa restu.",
    ].join("\n");
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [invitation.title, publicUrl]);

  const refreshState = async () => {
    const params = new URLSearchParams({
      workspaceId,
      invitationId: invitation.id,
    });
    const res = await fetch(`/api/dashboard/orders?${params.toString()}`, {
      cache: "no-store",
    }).catch(() => null);
    if (!res?.ok) return;
    const json = (await res.json().catch(() => ({}))) as {
      orders?: OrderRecord[];
      entitlements?: EntitlementsMap;
    };
    if (Array.isArray(json.orders)) setOrders(json.orders);
    if (json.entitlements) setEntitlements(json.entitlements);
  };

  const syncOrderStatus = async (
    order: OrderRecord,
    options?: { silent?: boolean; retryOnPending?: boolean }
  ) => {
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
      await refreshState();

      if (synced.status === "paid") {
        setFallbackPayLink(null);
        setPaymentProgress((curr) =>
          curr ? { phase: "verified", orderCode: synced.orderCode } : null
        );
        const okMsg = `Pembayaran ${synced.orderCode} berhasil dikonfirmasi.`;
        setFeedback({
          kind: "ok",
          text: `${okMsg} Tekan Terbitkan undangan untuk menayangkan undangan Anda.`,
        });
        toast.success(okMsg);
        router.refresh();
      } else if (synced.status === "expired" || synced.status === "failed") {
        setFallbackPayLink(null);
        setPaymentProgress(null);
        setFeedback({
          kind: "err",
          text: `Pembayaran ${synced.orderCode} belum berhasil atau telah kedaluwarsa. Anda bisa mengulang pemilihan paket kapan saja tanpa biaya tambahan.`,
        });
      } else if (!options?.silent) {
        setPaymentProgress(null);
        toast.info(`Pesanan ${synced.orderCode} masih menunggu penyelesaian pembayaran.`);
      } else {
        setPaymentProgress(null);
      }
    } catch (err) {
      setPaymentProgress(null);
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
    if (!midtransConfig.configured) return;
    const pending = initialOrders.find(
      (o) => o.invitationId === initialInvitation.id && o.status === "pending"
    );
    if (!pending || autoSyncedRef.current === pending.id) return;
    autoSyncedRef.current = pending.id;

    void syncOrderStatus(pending, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openSnapForOrder = async (order: OrderRecord) => {
    if (!midtransConfig.configured) {
      setFeedback({
        kind: "err",
        text: "Pembayaran otomatis belum aktif di server saat ini. Pesanan Anda tetap tercatat.",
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
        body: JSON.stringify({ returnPath }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: OrderRecord;
        snapToken?: string;
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.snapToken) {
        throw new Error(json.error || "Gagal membuka halaman pembayaran.");
      }

      if (json.order) {
        setOrders((prev) => prev.map((o) => (o.id === json.order!.id ? json.order! : o)));
      }

      const safeRedirect = isSafeMidtransUrl(json.redirectUrl) ? json.redirectUrl : null;
      const loaded = await loadMidtransSnapScript(
        midtransConfig.clientKey,
        midtransConfig.isProduction
      );

      if (!loaded || !window.snap) {
        setPaymentProgress(null);
        if (safeRedirect) {
          setFallbackPayLink({ orderCode: order.orderCode, url: safeRedirect });
        }
        setFeedback({
          kind: "ok",
          text: `Sesi pembayaran ${order.orderCode} siap. Buka tautan di bawah untuk menyelesaikan pembayaran.`,
        });
        return;
      }

      setPaymentProgress(null);
      window.snap.pay(json.snapToken, {
        onSuccess: () => {
          setPaymentProgress({ phase: "verifying", orderCode: order.orderCode });
          void syncOrderStatus(order, { silent: true, retryOnPending: true });
        },
        onPending: () => {
          toast.info(`Pesanan ${order.orderCode} menunggu penyelesaian pembayaran Anda.`);
          void syncOrderStatus(order, { silent: true });
        },
        onError: () => {
          setPaymentProgress(null);
          setFeedback({
            kind: "err",
            text: `Pembayaran untuk ${order.orderCode} belum berhasil. Anda dapat mencoba lagi tanpa biaya dobel.`,
          });
          void syncOrderStatus(order, { silent: true });
        },
        onClose: () => {
          if (safeRedirect) {
            setFallbackPayLink({ orderCode: order.orderCode, url: safeRedirect });
          }
          void syncOrderStatus(order, { silent: true });
        },
      });
    } catch (err) {
      setPaymentProgress(null);
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal membuka pembayaran."),
      });
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleConfirmCheckout = async () => {
    if (!chosenPlan || creatingPayment) return;
    setConfirmOpen(false);
    setCreatingPayment(true);
    setPaymentProgress({ phase: "creating" });
    setFeedback(null);

    try {
      const res = await fetch("/api/dashboard/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: invitation.id,
          packageCode: chosenPlan.code,
          addonPackageCodes: selectedAddonCodes,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: OrderRecord;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.order) {
        throw new Error(json.error || "Gagal membuat pesanan publikasi.");
      }

      const planOrder = json.order;
      setOrders((prev) => {
        const exists = prev.some((o) => o.id === planOrder.id);
        return exists ? prev.map((o) => (o.id === planOrder.id ? planOrder : o)) : [planOrder, ...prev];
      });

      await openSnapForOrder(planOrder);
    } catch (err) {
      setPaymentProgress(null);
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal memproses pesanan."),
      });
    } finally {
      setCreatingPayment(false);
    }
  };

  const handlePublishNow = async () => {
    if (publishing) return;
    setPublishing(true);
    setPublishError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/dashboard/invitations/${invitation.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        slug?: string;
        publishedAt?: string;
        expiresAt?: string | null;
        graceEndsAt?: string | null;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menerbitkan undangan.");
      }

      setInvitation((prev) => ({
        ...prev,
        status: "published",
        slug: json.slug ?? prev.slug,
        publishedAt: json.publishedAt ?? new Date().toISOString(),
        expiresAt: json.expiresAt ?? prev.expiresAt,
        graceEndsAt: json.graceEndsAt ?? prev.graceEndsAt,
        hasUnpublishedChanges: false,
      }));
      setJustPublished(true);
      setPaymentProgress(null);
      toast.success("Selamat! Undangan Anda sudah resmi diterbitkan.");
      setFeedback({
        kind: "ok",
        text: "Selamat! Undangan Anda sudah diterbitkan.",
      });
      router.refresh();
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menerbitkan undangan.");
      setPublishError(msg);
      setFeedback({
        kind: "err",
        text: `${msg} Pembayaran Anda aman, Anda tidak perlu membayar ulang.`,
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyPublicUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      toast.success("Tautan undangan berhasil disalin.");
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      toast.error(`Salin tautan secara manual: ${publicUrl}`);
    }
  };

  const pendingOrder = useMemo(
    () =>
      customerStatus.pendingOrder
        ? orders.find((o) => o.id === customerStatus.pendingOrder?.id) ?? null
        : null,
    [customerStatus.pendingOrder, orders]
  );
  const showPublishedCard =
    justPublished ||
    customerStatus.statusKey === "active" ||
    customerStatus.statusKey === "expiring_soon";

  const flowSteps = useMemo(() => {
    if (showPublishedCard) {
      return [
        { key: "summary", label: "Ringkasan", status: "done" as const },
        { key: "package", label: "Pilih Paket", status: "done" as const },
        { key: "payment", label: "Pembayaran", status: "done" as const },
        { key: "live", label: "Terbit", status: "done" as const },
      ];
    }
    if (customerStatus.statusKey === "paid_ready") {
      return [
        { key: "summary", label: "Ringkasan", status: "done" as const },
        { key: "package", label: "Pilih Paket", status: "done" as const },
        { key: "payment", label: "Pembayaran", status: "done" as const },
        { key: "live", label: "Siap Terbit", status: "current" as const },
      ];
    }
    if (pendingOrder) {
      return [
        { key: "summary", label: "Ringkasan", status: "done" as const },
        { key: "package", label: "Pilih Paket", status: "done" as const },
        { key: "payment", label: "Pembayaran", status: "current" as const },
        { key: "live", label: "Terbit", status: "upcoming" as const },
      ];
    }
    return [
      { key: "summary", label: "Ringkasan", status: "done" as const },
      { key: "package", label: "Pilih Paket", status: "current" as const },
      { key: "payment", label: "Pembayaran", status: "upcoming" as const },
      { key: "live", label: "Terbit", status: "upcoming" as const },
    ];
  }, [showPublishedCard, customerStatus.statusKey, pendingOrder]);

  return (
    <WorkspaceShell
      active="invitations"
      workspaceName={workspaceName}
      userEmail={userEmail}
      tenantType={tenantType}
    >
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 md:pt-10 pb-10 space-y-6 sm:space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/dashboard/${invitation.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] min-h-[44px] sm:min-h-[40px] transition-colors"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Kembali ke editor
          </Link>
          <StatusText
            tone={customerStatus.tone}
            label={
              customerStatus.statusKey === "free_draft"
                ? "Draft"
                : customerStatus.statusLabel
            }
          />
        </div>

        <FlowProgressStepper steps={flowSteps} ariaLabel="Tahapan publikasi undangan" />

        {/* Invitation mini summary */}
        <section className="ws-card p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 items-start sm:items-center">
          <div className="w-24 h-24 rounded-[12px] shrink-0 bg-[var(--ws-soft)] overflow-hidden">
            {preview.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.coverImage}
                alt={`Sampul ${invitation.title}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center p-2 text-center font-editorial-specimen text-sm text-[var(--ws-text-secondary)]">
                {preview.coupleLabel || invitation.title || "Draft Undangan"}
              </div>
            )}
          </div>
          <div className="space-y-1 flex-1 min-w-0">
            <p className="text-xs font-medium text-[var(--ws-accent)]">Konfirmasi publikasi undangan</p>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] break-words">
              {invitation.title || preview.coupleLabel || "Draft Undangan"}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)] break-words">
              Tautan:{" "}
              <span className="font-mono text-[var(--ws-text)] break-all">
                /i/{invitation.slug}
              </span>{" "}
              · Desain {preview.templateLabel}
            </p>
          </div>
        </section>

        {feedback ? (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {fallbackPayLink && isSafeMidtransUrl(fallbackPayLink.url) ? (
          <div className="ws-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[var(--ws-text-secondary)] min-w-0 break-words">
              Selesaikan pembayaran pesanan{" "}
              <span className="font-mono text-[var(--ws-text)] break-all">
                {fallbackPayLink.orderCode}
              </span>{" "}
              di halaman Midtrans:
            </p>
            <a
              href={fallbackPayLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ws-btn-secondary w-full sm:w-auto"
            >
              Buka halaman pembayaran
            </a>
          </div>
        ) : null}

        {/* Published Success State */}
        {showPublishedCard && (
          <section className="ws-card p-5 sm:p-6 space-y-5 border-[var(--ws-accent)]/40">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl min-w-0">
                <p className="text-xs font-medium text-[var(--status-success)] inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Publikasi aktif
                </p>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                  Selamat! Undangan Anda sudah diterbitkan.
                </h2>
                <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                  Undangan sudah online untuk semua tamu. Selama masa aktif berjalan, Anda bebas
                  mengubah teks, foto, musik, atau mengganti desain kapan saja tanpa biaya tambahan.
                </p>
              </div>
              <div className="rounded-[12px] bg-[var(--ws-soft)] px-4 py-3 text-left sm:text-right shrink-0">
                <p className="text-xs text-[var(--ws-text-muted)]">
                  Paket {customerStatus.packageLabel}
                </p>
                <p className="text-sm font-semibold text-[var(--ws-text)] tabular-nums">
                  {invitation.expiresAt
                    ? `Aktif s.d. ${formatIndonesianDate(invitation.expiresAt)}`
                    : "Aktif 12 bulan sejak terbit"}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                aria-label="Tautan undangan publik"
                value={publicUrl}
                className="ws-input font-mono !text-base sm:!text-xs flex-1 min-w-0"
              />
              <button
                type="button"
                onClick={() => void handleCopyPublicUrl()}
                className="ws-btn-secondary w-full sm:w-auto"
              >
                {copiedLink ? <Check size={14} className="text-[var(--ws-accent)]" /> : <Copy size={14} />}
                {copiedLink ? "Tautan tersalin" : "Salin tautan"}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5">
              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] w-full sm:w-auto px-5 rounded-[11px] inline-flex items-center justify-center gap-2 bg-[#1f7a4c] text-white text-sm font-medium hover:bg-[#19663f] transition-colors whitespace-nowrap"
              >
                <MessageCircle size={15} aria-hidden="true" className="shrink-0" />
                Bagikan ke WhatsApp
              </a>
              <Link
                href={`/i/${invitation.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ws-btn-secondary w-full sm:w-auto"
              >
                <ExternalLink size={14} aria-hidden="true" className="shrink-0" />
                Lihat undangan
              </Link>
              <Link
                href={`/dashboard/${invitation.id}`}
                className="ws-btn-secondary w-full sm:w-auto"
              >
                <Pencil size={14} aria-hidden="true" className="shrink-0" />
                Edit undangan
              </Link>
            </div>
          </section>
        )}

        {/* Readiness checklist summary */}
        {!readiness.ready && !showPublishedCard && (
          <section className="rounded-[10px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 sm:p-5 space-y-3 text-xs text-[var(--ws-text)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold inline-flex items-center gap-1.5 text-sm text-[var(--status-warning)] min-w-0">
                <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                Lengkapi {readiness.missingCount} data dasar sebelum menerbitkan
              </p>
              <Link
                href={`/dashboard/${invitation.id}`}
                className="inline-flex items-center min-h-[44px] sm:min-h-[38px] font-medium text-[var(--ws-text)] underline underline-offset-4 hover:text-[var(--ws-accent)]"
              >
                Lengkapi di editor
              </Link>
            </div>
            <ul className="rounded-[12px] divide-y divide-[var(--ws-border-subtle)] border border-[var(--status-warning-border)]/50 bg-[var(--ws-surface)]/85 overflow-hidden">
              {readiness.checks
                .filter((c) => !c.passed)
                .map((c) => (
                  <li
                    key={c.key}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--ws-text)]">{c.label}</p>
                      {c.hint ? (
                        <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                          {c.hint}
                        </p>
                      ) : null}
                    </div>
                    <Link
                      href={buildBuilderTargetHref(invitation.id, c.key)}
                      className="shrink-0 inline-flex items-center min-h-[44px] sm:min-h-[36px] font-medium text-[var(--ws-accent)] hover:underline"
                    >
                      Lengkapi
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        )}

        {/* Paid Ready State */}
        {customerStatus.statusKey === "paid_ready" && !showPublishedCard && (
          <section className="ws-card p-5 sm:p-6 space-y-5 border-[var(--ws-accent)]/40">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--status-success)] inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} aria-hidden="true" />
                Pembayaran lunas
              </p>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                Pembayaran berhasil! Undangan Anda siap diterbitkan.
              </h2>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                Paket <strong>{customerStatus.packageLabel}</strong> sudah aktif untuk undangan ini.
                Masa aktif 12 bulan baru akan dimulai saat Anda menekan tombol{" "}
                <strong>Terbitkan undangan</strong>.
              </p>
            </div>

            {publishError ? (
              <InlineFeedback
                kind="error"
                message={`${publishError} Pembayaran Anda sudah aman, tidak perlu membayar ulang.`}
                onDismiss={() => setPublishError(null)}
              />
            ) : null}

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                disabled={publishing || !readiness.ready}
                onClick={() => void handlePublishNow()}
                className="ws-btn-primary w-full sm:w-auto px-6 min-h-[46px]"
              >
                {publishing ? (
                  <Loader2 size={15} className="animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <Send size={15} className="shrink-0" aria-hidden="true" />
                )}
                {publishing ? "Menerbitkan undangan..." : "Terbitkan undangan"}
              </button>
              <Link
                href={`/dashboard/${invitation.id}`}
                className="ws-btn-secondary w-full sm:w-auto min-h-[46px]"
              >
                <Pencil size={14} aria-hidden="true" className="shrink-0" />
                Edit undangan
              </Link>
            </div>
          </section>
        )}

        {/* Pending Payment State */}
        {pendingOrder && !showPublishedCard && (
          <section className="rounded-[10px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1 max-w-xl min-w-0">
                <p className="text-xs font-medium text-[var(--status-warning)] inline-flex items-center gap-1.5">
                  <CalendarClock size={14} aria-hidden="true" className="shrink-0" />
                  Menunggu pembayaran
                </p>
                <h2 className="text-lg sm:text-xl font-semibold text-[var(--ws-text)] break-words">
                  {pendingOrder.packageName} ({pendingOrder.orderCode})
                </h2>
                <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)]">
                  Total{" "}
                  <strong className="tabular-nums text-[var(--ws-text)]">
                    {formatIdr(pendingOrder.finalAmountIdr)}
                  </strong>
                  . Jika sudah membayar via QRIS / Virtual Account, tekan Cek status pembayaran.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 shrink-0">
                {midtransConfig.configured ? (
                  <>
                    <button
                      type="button"
                      disabled={payingOrderId === pendingOrder.id || syncingOrderId === pendingOrder.id}
                      onClick={() => void openSnapForOrder(pendingOrder)}
                      className="ws-btn-primary w-full sm:w-auto"
                    >
                      {payingOrderId === pendingOrder.id ? "Membuka..." : "Lanjutkan pembayaran"}
                    </button>
                    <button
                      type="button"
                      disabled={syncingOrderId === pendingOrder.id || payingOrderId === pendingOrder.id}
                      onClick={() => void syncOrderStatus(pendingOrder)}
                      className="ws-btn-secondary w-full sm:w-auto"
                    >
                      <RefreshCw
                        size={13}
                        className={`shrink-0 ${syncingOrderId === pendingOrder.id ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      {syncingOrderId === pendingOrder.id ? "Memeriksa..." : "Cek status pembayaran"}
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          </section>
        )}

        {/* Single Personal Plan & Optional PhotoBooth/PhotoWall Checkout */}
        {!customerStatus.hasPaidPlan &&
          customerStatus.statusKey !== "active" &&
          customerStatus.statusKey !== "expiring_soon" &&
          customerStatus.statusKey !== "expired" &&
          !pendingOrder &&
          chosenPlan && (
            <section className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                  Aktifkan {chosenPlan.name} untuk menerbitkan undangan
                </h2>
                <p className="text-sm text-[var(--ws-text-secondary)]">
                  Satu paket Personal transparan untuk 12 bulan masa aktif. Bebas edit isi, foto,
                  musik &amp; ganti template kapan saja tanpa biaya ulang.
                </p>
              </div>

              {customerStatus.latestFailedOrExpiredOrder && (
                <InlineFeedback
                  kind="info"
                  message={`Pembayaran sebelumnya (${customerStatus.latestFailedOrExpiredOrder.orderCode}) tidak selesai dan tidak menagih biaya. Anda bisa mencoba lagi di bawah.`}
                />
              )}

              <div className="ws-card p-5 sm:p-6 space-y-5 border-[var(--ws-primary)]/30">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ws-border-subtle)] pb-4">
                  <div>
                    <p className="text-xs font-medium text-[var(--ws-accent)]">Paket utama Personal</p>
                    <h3 className="text-xl sm:text-2xl font-semibold text-[var(--ws-text)] mt-0.5">
                      {chosenPlan.name}
                    </h3>
                  </div>
                  <div className="sm:text-right">
                    {(() => {
                      const savings = getCompareAtSavings(
                        chosenPlan.priceIdr,
                        chosenPlan.compareAtPriceIdr
                      );
                      return savings ? (
                        <div className="flex flex-wrap items-center sm:justify-end gap-2 mb-0.5">
                          <span className="text-xs sm:text-sm text-[var(--ws-text-muted)] line-through tabular-nums">
                            {formatIdr(savings.compareAtIdr)}
                          </span>
                          <span className="text-xs font-semibold text-[var(--status-success)] tabular-nums">
                            Hemat {savings.percentOff}%
                          </span>
                        </div>
                      ) : null;
                    })()}
                    <p className="text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--ws-text)]">
                      {formatIdr(chosenPlan.priceIdr)}
                    </p>
                    <p className="text-xs text-[var(--ws-text-muted)] mt-0.5">
                      aktif 12 bulan sejak terbit · per undangan
                    </p>
                  </div>
                </div>

                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    "Aktif 12 bulan sejak undangan diterbitkan (+30 hari masa tenggang)",
                    "Semua template standar (termasuk Editorial Gold)",
                    "Musik latar, lirik tersinkronisasi & Mini Game Catch the Love",
                    "Tamu & tautan tamu tidak dibatasi + RSVP & Ucapan",
                    "Ruang media undangan 200 MB per undangan",
                    "Bebas edit teks, foto & ganti template kapan saja",
                  ].map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 text-xs sm:text-sm text-[var(--ws-text-secondary)]"
                    >
                      <Check size={14} className="mt-0.5 shrink-0 text-[var(--ws-accent)]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <p className="text-xs text-[var(--ws-text-muted)] border-t border-[var(--ws-border-subtle)] pt-3">
                  Undangan Personal menampilkan label halus &ldquo;Made with KalaNikah&rdquo; di
                  kaki undangan.
                </p>
              </div>

              {/* Optional PhotoBooth & PhotoWall Add-ons */}
              {(canBuyPhotoBooth || canBuyPhotoWall) && (
                <div className="ws-card p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--ws-accent)]">Layanan tambahan opsional</p>
                      <h3 className="text-lg sm:text-xl font-semibold text-[var(--ws-text)] mt-0.5">
                        Tambahkan PhotoBooth &amp; PhotoWall Venue
                      </h3>
                      <p className="text-xs text-[var(--ws-text-secondary)] mt-1 max-w-2xl">
                        Kuota penyimpanan PhotoBooth &amp; PhotoWall terpisah dari media undangan
                        (maks. 300 foto atau 250 MB, maks. 2 MB/foto). PhotoWall memakai foto
                        PhotoBooth yang sama tanpa kuota penyimpanan tambahan.
                      </p>
                    </div>
                    {canBuyPhotoBundle && photoBundlePkg && !(wantPhotoBooth && wantPhotoWall) && (
                      <button
                        type="button"
                        onClick={() => {
                          setWantPhotoBooth(true);
                          setWantPhotoWall(true);
                        }}
                        className="ws-btn-soft !min-h-[44px] sm:!min-h-[40px] !text-xs w-full sm:w-auto"
                      >
                        Pilih bundel hemat ({formatIdr(photoBundlePkg.priceIdr)})
                      </button>
                    )}
                  </div>

                  {initialWantPhotoBooth && canBuyPhotoBooth && wantPhotoBooth && (
                    <InlineFeedback
                      kind="info"
                      message="PhotoBooth otomatis dipilih sesuai pengaturan di Editor Undangan Anda. Tidak ada biaya yang ditagih sebelum Anda mengonfirmasi pembayaran."
                    />
                  )}

                  <div className="grid gap-3 md:grid-cols-2">
                    {canBuyPhotoBooth && photoBoothPkg && (
                      <button
                        type="button"
                        aria-pressed={wantPhotoBooth}
                        onClick={() => setWantPhotoBooth((v) => !v)}
                        className={`text-left rounded-[10px] border p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3 min-w-0 transition-colors ${
                          wantPhotoBooth
                            ? "border-[var(--ws-primary)] bg-[var(--ws-accent-soft)]/50"
                            : "border-[var(--ws-border)] bg-[var(--ws-canvas)] hover:border-[var(--ws-text-muted)]"
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-base font-semibold text-[var(--ws-text)]">
                            {photoBoothPkg.name}
                          </p>
                          <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                            Kamera PhotoBooth interaktif untuk tamu langsung dari undangan.
                          </p>
                        </div>
                        <div className="flex items-center justify-between w-full sm:w-auto sm:block sm:text-right shrink-0 sm:space-y-1">
                          <div>
                            {(() => {
                              const savings = getCompareAtSavings(
                                photoBoothPkg.priceIdr,
                                photoBoothPkg.compareAtPriceIdr
                              );
                              return savings ? (
                                <p className="text-xs text-[var(--ws-text-muted)] line-through tabular-nums">
                                  {formatIdr(savings.compareAtIdr)}
                                </p>
                              ) : null;
                            })()}
                            <p className="text-sm font-semibold tabular-nums text-[var(--ws-text)]">
                              +{formatIdr(photoBoothPkg.priceIdr)}
                            </p>
                          </div>
                          <span className="inline-block text-xs font-medium text-[var(--ws-accent)]">
                            {wantPhotoBooth ? "Dipilih" : "Tambah"}
                          </span>
                        </div>
                      </button>
                    )}

                    {canBuyPhotoWall && photoWallPkg && (
                      <button
                        type="button"
                        aria-pressed={wantPhotoWall}
                        onClick={() => setWantPhotoWall((v) => !v)}
                        className={`text-left rounded-[10px] border p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3 min-w-0 transition-colors ${
                          wantPhotoWall
                            ? "border-[var(--ws-primary)] bg-[var(--ws-accent-soft)]/50"
                            : "border-[var(--ws-border)] bg-[var(--ws-canvas)] hover:border-[var(--ws-text-muted)]"
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-base font-semibold text-[var(--ws-text)]">
                            {photoWallPkg.name}
                          </p>
                          <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                            Layar live galeri foto tamu untuk proyektor/TV di lokasi acara.
                          </p>
                        </div>
                        <div className="flex items-center justify-between w-full sm:w-auto sm:block sm:text-right shrink-0 sm:space-y-1">
                          <div>
                            {(() => {
                              const savings = getCompareAtSavings(
                                photoWallPkg.priceIdr,
                                photoWallPkg.compareAtPriceIdr
                              );
                              return savings ? (
                                <p className="text-xs text-[var(--ws-text-muted)] line-through tabular-nums">
                                  {formatIdr(savings.compareAtIdr)}
                                </p>
                              ) : null;
                            })()}
                            <p className="text-sm font-semibold tabular-nums text-[var(--ws-text)]">
                              +{formatIdr(photoWallPkg.priceIdr)}
                            </p>
                          </div>
                          <span className="inline-block text-xs font-medium text-[var(--ws-accent)]">
                            {wantPhotoWall ? "Dipilih" : "Tambah"}
                          </span>
                        </div>
                      </button>
                    )}
                  </div>

                  {wantPhotoBooth && wantPhotoWall && canBuyPhotoBundle && photoBundlePkg && (() => {
                    const separateTotal =
                      photoBoothPkg && photoWallPkg
                        ? photoBoothPkg.priceIdr + photoWallPkg.priceIdr
                        : 0;
                    const bundleSavingsIdr =
                      separateTotal > 0 ? separateTotal - photoBundlePkg.priceIdr : 0;
                    return (
                      <InlineFeedback
                        kind="success"
                        message={
                          bundleSavingsIdr > 0
                            ? `Harga bundel otomatis diterapkan (${photoBundlePkg.name} ${formatIdr(photoBundlePkg.priceIdr)}, hemat ${formatIdr(bundleSavingsIdr)} dibanding beli terpisah).`
                            : `Harga bundel otomatis diterapkan (${photoBundlePkg.name} ${formatIdr(photoBundlePkg.priceIdr)}).`
                        }
                      />
                    );
                  })()}
                </div>
              )}

              {/* Total & Submit Bar */}
              <div className="ws-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs text-[var(--ws-text-muted)] break-words">
                    Ringkasan pembayaran untuk &ldquo;{invitation.title}&rdquo;
                  </p>
                  {selectedTotalSavings && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="text-xs sm:text-sm text-[var(--ws-text-muted)] line-through tabular-nums">
                        {formatIdr(selectedTotalSavings.compareAtIdr)}
                      </span>
                      <span className="text-xs font-semibold text-[var(--status-success)] tabular-nums">
                        Hemat {formatIdr(selectedTotalSavings.savingsIdr)} ({selectedTotalSavings.percentOff}%)
                      </span>
                    </div>
                  )}
                  <p className="text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--ws-text)]">
                    {formatIdr(selectedTotalIdr)}
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    {chosenPlan.name} (12 bulan)
                    {selectedAddons.length > 0
                      ? ` + ${selectedAddons.map((a) => a.name).join(" + ")}`
                      : ""}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={creatingPayment}
                  onClick={() => setConfirmOpen(true)}
                  className="ws-btn-primary w-full sm:w-auto px-6 min-h-[46px] shrink-0"
                >
                  <span>{creatingPayment ? "Memproses..." : "Lanjut ke pembayaran"}</span>
                  <ArrowRight size={15} aria-hidden="true" className="shrink-0" />
                </button>
              </div>
            </section>
          )}
      </main>

      <ConfirmDialog
        open={confirmOpen && chosenPlan !== null}
        title="Konfirmasi Pembayaran Undangan"
        description="Periksa kembali detail paket dan layanan tambahan yang akan dibayar dalam satu transaksi."
        confirmLabel={midtransConfig.configured ? "Bayar Sekarang" : "Buat Pesanan"}
        cancelLabel="Kembali"
        busy={creatingPayment}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleConfirmCheckout()}
      >
        {chosenPlan && (
          <dl className="divide-y divide-[var(--border-subtle)] border border-[var(--border)] bg-[var(--bg-primary)] px-4 font-body text-xs">
            <div className="py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-tertiary)] min-w-0">Nama Undangan</dt>
              <dd className="text-[var(--text-primary)] font-medium sm:text-right min-w-0 break-words">
                {invitation.title}
              </dd>
            </div>
            <div className="py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-tertiary)] min-w-0 break-words">{chosenPlan.name}</dt>
              <dd className="text-[var(--text-primary)] tabular-nums sm:text-right shrink-0">
                {(() => {
                  const savings = getCompareAtSavings(
                    chosenPlan.priceIdr,
                    chosenPlan.compareAtPriceIdr
                  );
                  return savings ? (
                    <span className="mr-1.5 text-[var(--text-tertiary)] line-through">
                      {formatIdr(savings.compareAtIdr)}
                    </span>
                  ) : null;
                })()}
                {formatIdr(chosenPlan.priceIdr)} (12 bulan)
              </dd>
            </div>
            {selectedAddons.map((addon) => {
              const addonSavings = getCompareAtSavings(
                addon.priceIdr,
                addon.compareAtPriceIdr
              );
              return (
                <div
                  key={addon.code}
                  className="py-2.5 flex flex-wrap sm:flex-nowrap justify-between gap-x-4 gap-y-1"
                >
                  <dt className="text-[var(--text-tertiary)] min-w-0 break-words">{addon.name}</dt>
                  <dd className="text-[var(--text-primary)] tabular-nums sm:text-right shrink-0">
                    {addonSavings ? (
                      <span className="mr-1.5 text-[var(--text-tertiary)] line-through">
                        {formatIdr(addonSavings.compareAtIdr)}
                      </span>
                    ) : null}
                    {formatIdr(addon.priceIdr)}
                  </dd>
                </div>
              );
            })}
            <div className="py-2.5 flex flex-wrap sm:flex-nowrap items-baseline justify-between gap-x-4 gap-y-1">
              <dt className="text-[var(--text-tertiary)]">Total Pembayaran</dt>
              <dd className="sm:text-right">
                {selectedTotalSavings && (
                  <div className="flex flex-wrap items-center sm:justify-end gap-1.5 mb-0.5 tabular-nums">
                    <span className="text-xs text-[var(--text-tertiary)] line-through">
                      {formatIdr(selectedTotalSavings.compareAtIdr)}
                    </span>
                    <span className="text-xs font-semibold text-[var(--status-success)]">
                      Hemat {formatIdr(selectedTotalSavings.savingsIdr)}
                    </span>
                  </div>
                )}
                <span className="font-display text-xl tabular-nums text-[var(--text-primary)]">
                  {formatIdr(selectedTotalIdr)}
                </span>
              </dd>
            </div>
          </dl>
        )}
      </ConfirmDialog>

      {/* Interactive Payment Progress & Verification Dialog */}
      <ModalDialog
        open={paymentProgress !== null}
        size="sm"
        title={
          paymentProgress?.phase === "verified"
            ? "Pembayaran Terverifikasi"
            : paymentProgress?.phase === "verifying"
              ? "Memverifikasi Pembayaran"
              : "Menyiapkan Pembayaran"
        }
        description={
          paymentProgress?.orderCode
            ? `Pesanan ${paymentProgress.orderCode}`
            : undefined
        }
        busy={paymentProgress?.phase !== "verified"}
        onClose={() => {
          if (paymentProgress?.phase === "verified") {
            setPaymentProgress(null);
          }
        }}
        footer={
          paymentProgress?.phase === "verified" ? (
            <>
              <button
                type="button"
                onClick={() => setPaymentProgress(null)}
                className="ws-btn-secondary min-h-[44px] w-full sm:w-auto justify-center !text-xs"
              >
                Tutup
              </button>
              {readiness.ready && !showPublishedCard ? (
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => void handlePublishNow()}
                  className="ws-btn-primary w-full sm:!w-auto !px-5 min-h-[44px] inline-flex items-center justify-center gap-1.5 whitespace-normal text-center !text-xs"
                >
                  {publishing ? (
                    <Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Send size={14} className="shrink-0" aria-hidden="true" />
                  )}
                  {publishing ? "Menerbitkan..." : "Terbitkan Undangan Sekarang"}
                </button>
              ) : null}
            </>
          ) : undefined
        }
      >
        {paymentProgress?.phase === "verified" ? (
          <div className="space-y-3">
            <div className="border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4 flex items-start gap-3">
              <CheckCircle2
                size={18}
                className="shrink-0 mt-0.5 text-[var(--status-success)]"
                aria-hidden="true"
              />
              <p className="font-body text-sm text-[var(--text-primary)] leading-relaxed">
                Pembayaran sudah lunas dan hak akses paket aktif.
                {readiness.ready
                  ? " Klik Terbitkan Undangan Sekarang untuk menayangkan undangan ke tamu."
                  : " Lanjutkan ke halaman konfirmasi untuk meninjau kelengkapan sebelum terbit."}
              </p>
            </div>
          </div>
        ) : (
          <div className="py-4 flex flex-col items-center text-center gap-3">
            <Loader2
              size={28}
              className="animate-spin text-[var(--accent)]"
              aria-hidden="true"
            />
            <p className="font-body text-sm text-[var(--text-secondary)] max-w-xs">
              {paymentProgress?.phase === "verifying"
                ? "Kami sedang mengonfirmasi status pembayaran Anda dengan sistem Midtrans. Mohon tunggu sebentar..."
                : "Menyiapkan sesi pembayaran aman untuk undangan ini..."}
            </p>
          </div>
        )}
      </ModalDialog>
    </WorkspaceShell>
  );
}
