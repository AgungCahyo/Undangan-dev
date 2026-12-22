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
  Sparkles,
} from "lucide-react";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { loadMidtransSnapScript } from "@/src/components/dashboard/billing/midtrans-client";
import {
  formatIdr,
  type EntitlementsMap,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import {
  deriveCustomerInvitationStatus,
  formatIndonesianDate,
} from "@/src/modules/billing/customer-status";
import type { OrderRecord } from "@/src/modules/billing/supabase-billing";
import type { PublicationReadinessResult } from "@/src/modules/invitations/readiness";
import type { PremiumFeatureConflict } from "@/src/modules/billing/premium-features";
import { getErrorMessage } from "@/src/lib/errors";
import {
  ConfirmDialog,
  FlowProgressStepper,
  InlineFeedback,
  ModalDialog,
  StatusText,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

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
  premiumConflicts: PremiumFeatureConflict[];
  initialEntitlements: EntitlementsMap;
  initialOrders: OrderRecord[];
  plans: PackageCatalogItem[];
  customDomainAddon: PackageCatalogItem | null;
  midtransConfig: MidtransClientConfig;
}

export function PublishConfirmationClient({
  workspaceId,
  workspaceName,
  userEmail,
  tenantType = "personal",
  invitation: initialInvitation,
  preview,
  readiness,
  premiumConflicts,
  initialEntitlements,
  initialOrders,
  plans,
  customDomainAddon,
  midtransConfig,
}: PublishConfirmationProps) {
  const router = useRouter();
  const toast = useToast();
  const [invitation, setInvitation] = useState(initialInvitation);
  const [entitlements, setEntitlements] = useState(initialEntitlements);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [selectedPlanCode, setSelectedPlanCode] = useState<"basic" | "premium">(
    premiumConflicts.length > 0 ? "premium" : "basic"
  );
  const [includeCustomDomain, setIncludeCustomDomain] = useState(false);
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

  const effectivePremiumConflicts = useMemo(() => {
    if (customerStatus.packageTier === "premium" || entitlements.premiumTemplates) {
      return [];
    }
    return premiumConflicts;
  }, [customerStatus.packageTier, entitlements.premiumTemplates, premiumConflicts]);

  const basicPlan = plans.find((p) => p.code === "basic") ?? null;
  const premiumPlan = plans.find((p) => p.code === "premium") ?? null;
  const chosenPlan =
    (selectedPlanCode === "premium" ? premiumPlan : basicPlan) ?? plans[0] ?? null;

  const domainAlreadyOwned = customerStatus.hasCustomDomainAddon;
  const selectedTotalIdr =
    (chosenPlan?.priceIdr ?? 0) +
    (includeCustomDomain && !domainAlreadyOwned && customDomainAddon
      ? customDomainAddon.priceIdr
      : 0);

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
          text: `${okMsg} Tekan Terbitkan Undangan untuk menayangkan undanganmu.`,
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

      if (includeCustomDomain && !domainAlreadyOwned && customDomainAddon) {
        const addonRes = await fetch("/api/dashboard/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceId,
            invitationId: invitation.id,
            packageCode: customDomainAddon.code,
          }),
        });
        const addonJson = (await addonRes.json().catch(() => ({}))) as {
          ok?: boolean;
          order?: OrderRecord;
        };
        if (addonRes.ok && addonJson.ok && addonJson.order) {
          const addonOrder = addonJson.order;
          setOrders((prev) => {
            const exists = prev.some((o) => o.id === addonOrder.id);
            return exists
              ? prev.map((o) => (o.id === addonOrder.id ? addonOrder : o))
              : [addonOrder, ...prev];
          });
        }
      }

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
      toast.success("Selamat! Undanganmu sudah resmi diterbitkan.");
      setFeedback({
        kind: "ok",
        text: "Selamat! Undanganmu sudah diterbitkan.",
      });
      router.refresh();
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menerbitkan undangan.");
      setPublishError(msg);
      setFeedback({
        kind: "err",
        text: `${msg} Pembayaranmu aman — kamu tidak perlu membayar ulang.`,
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
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <WorkspaceHeader
        active="invitations"
        workspaceName={workspaceName}
        userEmail={userEmail}
        tenantType={tenantType}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/dashboard/${invitation.id}`}
            className="inline-flex items-center gap-1.5 font-body text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[36px]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Kembali ke Editor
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
        <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
          <div className="w-24 h-24 shrink-0 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] overflow-hidden">
            {preview.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.coverImage}
                alt={`Sampul ${invitation.title}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center p-2 text-center font-display text-sm text-[var(--text-secondary)]">
                {preview.coupleLabel}
              </div>
            )}
          </div>
          <div className="space-y-1 flex-1 min-w-0">
            <p className="eyebrow text-[var(--accent)]">Konfirmasi Publikasi Undangan</p>
            <h1 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
              {invitation.title}
            </h1>
            <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)]">
              Tautan: <span className="font-mono text-[var(--text-primary)]">/i/{invitation.slug}</span>{" "}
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
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Selesaikan pembayaran pesanan{" "}
              <span className="font-mono text-[var(--text-primary)]">{fallbackPayLink.orderCode}</span>{" "}
              di halaman Midtrans:
            </p>
            <a
              href={fallbackPayLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-editorial-sm min-h-[40px] whitespace-nowrap"
            >
              Buka Halaman Pembayaran
            </a>
          </div>
        ) : null}

        {/* Published Success State */}
        {showPublishedCard && (
          <section className="border-2 border-[var(--accent)] bg-[var(--bg-elevated)] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="eyebrow text-[var(--accent)] inline-flex items-center gap-1.5">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  Publikasi Aktif
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                  Selamat! Undanganmu sudah diterbitkan.
                </h2>
                <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                  Undangan sudah online untuk semua tamu. Selama masa aktif berjalan, kamu bebas
                  mengubah teks, foto, musik, atau mengganti desain kapan saja tanpa biaya tambahan.
                </p>
              </div>
              <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-left sm:text-right shrink-0">
                <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                  Paket {customerStatus.packageLabel}
                </p>
                <p className="font-body text-sm font-medium text-[var(--text-primary)] tabular-nums">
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
                className="input-box !min-h-[44px] font-mono text-xs flex-1"
              />
              <button
                type="button"
                onClick={() => void handleCopyPublicUrl()}
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
              >
                {copiedLink ? <Check size={14} className="text-[var(--accent)]" /> : <Copy size={14} />}
                {copiedLink ? "Link Tersalin" : "Salin Link"}
              </button>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 bg-[#1f7a4c] text-white font-body text-xs font-medium hover:bg-[#19663f] transition-colors whitespace-nowrap"
              >
                <MessageCircle size={15} aria-hidden="true" />
                Bagikan ke WhatsApp
              </a>
              <Link
                href={`/i/${invitation.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
              >
                <ExternalLink size={14} aria-hidden="true" />
                Lihat Undangan
              </Link>
              <Link
                href={`/dashboard/${invitation.id}`}
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
              >
                <Pencil size={14} aria-hidden="true" />
                Edit Undangan
              </Link>
            </div>
          </section>
        )}

        {/* Readiness checklist summary */}
        {!readiness.ready && !showPublishedCard && (
          <section className="border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-5 space-y-3 font-body text-xs text-[var(--text-primary)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold inline-flex items-center gap-1.5 text-sm text-[var(--status-warning)]">
                <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                Lengkapi {readiness.missingCount} data dasar sebelum menerbitkan
              </p>
              <Link
                href={`/dashboard/${invitation.id}`}
                className="underline font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
              >
                Lengkapi di Editor
              </Link>
            </div>
            <ul className="grid gap-1.5 sm:grid-cols-2 list-disc pl-5 text-[var(--text-secondary)]">
              {readiness.checks
                .filter((c) => !c.passed)
                .map((c) => (
                  <li key={c.key}>{c.label}</li>
                ))}
            </ul>
          </section>
        )}

        {/* Paid Ready State */}
        {customerStatus.statusKey === "paid_ready" && !showPublishedCard && (
          <section className="border-2 border-[var(--accent)] bg-[var(--bg-elevated)] p-6 space-y-5">
            <div className="space-y-1.5">
              <p className="eyebrow text-[var(--accent)] inline-flex items-center gap-1.5">
                <CheckCircle2 size={13} aria-hidden="true" />
                Pembayaran Lunas
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                Pembayaran berhasil! Undanganmu siap diterbitkan.
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Paket <strong>{customerStatus.packageLabel}</strong> sudah aktif untuk undangan ini.
                Masa aktif 12 bulan baru akan dimulai saat Anda menekan tombol{" "}
                <strong>Terbitkan Undangan</strong>.
              </p>
            </div>

            {effectivePremiumConflicts.length > 0 && (
              <div className="border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 space-y-1.5 font-body text-xs text-[var(--text-primary)]">
                <p className="font-semibold inline-flex items-center gap-1.5 text-[var(--status-warning)]">
                  <Sparkles size={14} className="shrink-0" />
                  Draft undangan memakai fitur Premium: {effectivePremiumConflicts.map((c) => c.label).join(" · ")}
                </p>
                <p className="text-[var(--text-secondary)]">
                  Anda dapat menyesuaikan item tersebut di editor agar langsung terbit dengan paket
                  Basic, atau pilih Upgrade ke Premium di bawah.
                </p>
              </div>
            )}

            {publishError ? (
              <InlineFeedback
                kind="error"
                message={`${publishError} Pembayaranmu sudah aman — tidak perlu membayar ulang.`}
                onDismiss={() => setPublishError(null)}
              />
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={
                  publishing || !readiness.ready || effectivePremiumConflicts.length > 0
                }
                onClick={() => void handlePublishNow()}
                className="btn-editorial-filled !w-auto !py-3 !px-6 min-h-[46px] inline-flex items-center gap-2 disabled:opacity-50"
              >
                {publishing ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Send size={15} aria-hidden="true" />
                )}
                {publishing ? "Menerbitkan Undangan..." : "Terbitkan Undangan"}
              </button>
              <Link
                href={`/dashboard/${invitation.id}`}
                className="btn-editorial-sm min-h-[46px] !px-4 inline-flex items-center gap-1.5"
              >
                <Pencil size={14} aria-hidden="true" />
                Edit Undangan
              </Link>
            </div>
          </section>
        )}

        {/* Pending Payment State */}
        {pendingOrder && !showPublishedCard && (
          <section className="border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <p className="eyebrow text-[var(--status-warning)] inline-flex items-center gap-1.5">
                  <CalendarClock size={13} aria-hidden="true" />
                  Menunggu Pembayaran
                </p>
                <h2 className="font-display text-2xl text-[var(--text-primary)]">
                  {pendingOrder.packageName} ({pendingOrder.orderCode})
                </h2>
                <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)]">
                  Total{" "}
                  <strong className="tabular-nums text-[var(--text-primary)]">
                    {formatIdr(pendingOrder.finalAmountIdr)}
                  </strong>
                  . Jika sudah membayar via QRIS / Virtual Account, tekan Cek Status Pembayaran.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {midtransConfig.configured ? (
                  <>
                    <button
                      type="button"
                      disabled={payingOrderId === pendingOrder.id || syncingOrderId === pendingOrder.id}
                      onClick={() => void openSnapForOrder(pendingOrder)}
                      className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[44px]"
                    >
                      {payingOrderId === pendingOrder.id ? "Membuka..." : "Lanjutkan Pembayaran"}
                    </button>
                    <button
                      type="button"
                      disabled={syncingOrderId === pendingOrder.id || payingOrderId === pendingOrder.id}
                      onClick={() => void syncOrderStatus(pendingOrder)}
                      className="btn-editorial-sm min-h-[44px] !px-4 inline-flex items-center gap-1.5"
                    >
                      <RefreshCw
                        size={13}
                        className={syncingOrderId === pendingOrder.id ? "animate-spin" : ""}
                        aria-hidden="true"
                      />
                      {syncingOrderId === pendingOrder.id ? "Memeriksa..." : "Cek Status Pembayaran"}
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          </section>
        )}

        {/* Package Selection for Free Draft (or Basic upgrade) */}
        {customerStatus.statusKey !== "active" &&
          customerStatus.statusKey !== "expiring_soon" &&
          customerStatus.statusKey !== "expired" &&
          customerStatus.packageTier !== "premium" &&
          !pendingOrder && (
            <section className="space-y-6">
              <div className="space-y-1">
                <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                  {customerStatus.packageTier === "basic"
                    ? "Opsional: Upgrade ke Paket Premium"
                    : "Pilih Paket untuk Menerbitkan Undangan"}
                </h2>
                <p className="font-body text-sm text-[var(--text-secondary)]">
                  Sekali bayar untuk 12 bulan masa aktif. Bebas edit isi, foto &amp; ganti template
                  kapan saja tanpa biaya ulang.
                </p>
              </div>

              {customerStatus.latestFailedOrExpiredOrder && (
                <InlineFeedback
                  kind="info"
                  message={`Pembayaran sebelumnya (${customerStatus.latestFailedOrExpiredOrder.orderCode}) tidak selesai dan tidak menagih biaya. Kamu bisa memilih paket lagi di bawah.`}
                />
              )}

              <div className="grid gap-5 md:grid-cols-2">
                {plans
                  .filter((p) => !(customerStatus.packageTier === "basic" && p.code === "basic"))
                  .map((pkg) => {
                    const isSelected = chosenPlan?.code === pkg.code;
                    const isPremium = pkg.code === "premium";
                    const features = isPremium
                      ? [
                          "Semua fitur paket Basic",
                          "Semua template desain Premium",
                          "Lirik musik tersinkron & Mini Game",
                          "Live PhotoWall venue & 1.000 MB media",
                          "Tanpa label KalaNikah di kaki undangan",
                        ]
                      : [
                          "Aktif 12 bulan sejak undangan diterbitkan",
                          "Tamu & tautan tamu tidak dibatasi",
                          "Musik latar, galeri, RSVP & PhotoBooth",
                          "Ruang foto & audio 200 MB",
                          "Bebas edit konten & foto selama masa aktif",
                        ];

                    return (
                      <button
                        key={pkg.code}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedPlanCode(isPremium ? "premium" : "basic")}
                        className={`text-left border p-6 flex flex-col justify-between gap-5 transition-colors ${
                          isSelected
                            ? "border-2 border-[var(--text-primary)] bg-[var(--bg-elevated)]"
                            : "border-[var(--border)] bg-[var(--bg-primary)] hover:border-[var(--text-primary)]/60"
                        }`}
                      >
                        <div className="space-y-4 w-full">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-display text-2xl text-[var(--text-primary)]">
                                {pkg.name}
                              </h3>
                              <p className="font-body text-xs text-[var(--accent)] mt-0.5">
                                {isPremium ? "Paling Lengkap" : "Paket Utama"}
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-1 font-body text-[11px] border ${
                                isSelected
                                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                                  : "border-[var(--border)] text-[var(--text-secondary)]"
                              }`}
                            >
                              {isSelected ? "Dipilih" : "Pilih"}
                            </span>
                          </div>

                          <div className="border-y border-[var(--border-subtle)] py-3.5">
                            <p className="font-display text-3xl tabular-nums text-[var(--text-primary)]">
                              {formatIdr(pkg.priceIdr)}
                            </p>
                            <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
                              aktif 12 bulan sejak terbit · per undangan
                            </p>
                          </div>

                          <ul className="space-y-2">
                            {features.map((feat) => (
                              <li
                                key={feat}
                                className="flex items-start gap-2 font-body text-xs sm:text-sm text-[var(--text-secondary)]"
                              >
                                <Check size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </button>
                    );
                  })}
              </div>

              {/* Contextual Custom Domain Option */}
              {chosenPlan && customDomainAddon && !domainAlreadyOwned && (
                <label className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 flex items-start gap-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCustomDomain}
                    onChange={(e) => setIncludeCustomDomain(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--accent)] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-display text-xl text-[var(--text-primary)]">
                        Tambah Domain Pribadi (Custom Domain) — Opsional
                      </span>
                      <span className="font-body text-sm font-medium tabular-nums text-[var(--text-primary)]">
                        +{formatIdr(customDomainAddon.priceIdr)} / tahun
                      </span>
                    </div>
                    <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                      Tautan <span className="font-mono">/i/{invitation.slug}</span> sudah termasuk
                      di paket Basic &amp; Premium. Centang opsi ini hanya jika Anda ingin memakai
                      domain pribadi sendiri (masa aktif 1 tahun terpisah).
                    </p>
                  </div>
                </label>
              )}

              {/* Total & Submit Bar */}
              {chosenPlan && (
                <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="font-body text-xs text-[var(--text-tertiary)]">
                      Ringkasan Pilihan untuk &ldquo;{invitation.title}&rdquo;
                    </p>
                    <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--text-primary)]">
                      {formatIdr(selectedTotalIdr)}
                    </p>
                    <p className="font-body text-xs text-[var(--text-secondary)]">
                      Paket {chosenPlan.name} (12 bulan)
                      {includeCustomDomain && !domainAlreadyOwned ? " + Domain Pribadi (1 tahun)" : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={creatingPayment}
                    onClick={() => setConfirmOpen(true)}
                    className="btn-editorial-filled !w-auto !py-3 !px-6 min-h-[48px] inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <span>{creatingPayment ? "Memproses..." : "Lanjut ke Pembayaran"}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}
      </main>

      <ConfirmDialog
        open={confirmOpen && chosenPlan !== null}
        title="Konfirmasi Pembayaran Undangan"
        description="Periksa kembali detail paket yang akan dibeli untuk undangan ini."
        confirmLabel={midtransConfig.configured ? "Bayar Sekarang" : "Buat Pesanan"}
        cancelLabel="Kembali"
        busy={creatingPayment}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleConfirmCheckout()}
      >
        {chosenPlan && (
          <dl className="divide-y divide-[var(--border-subtle)] border border-[var(--border)] bg-[var(--bg-primary)] px-4 font-body text-xs">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Nama Undangan</dt>
              <dd className="text-[var(--text-primary)] font-medium text-right">
                {invitation.title}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Paket Publikasi</dt>
              <dd className="text-[var(--text-primary)] font-medium text-right">
                {chosenPlan.name} (12 bulan sejak terbit)
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Tambahan Opsional</dt>
              <dd className="text-[var(--text-primary)] text-right">
                {includeCustomDomain && !domainAlreadyOwned
                  ? "Custom Domain (+Rp129.000 / tahun)"
                  : "Tidak ada"}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Total Pembayaran</dt>
              <dd className="font-display text-xl tabular-nums text-[var(--text-primary)] text-right">
                {formatIdr(selectedTotalIdr)}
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
                className="btn-editorial-sm min-h-[40px]"
              >
                Tutup
              </button>
              {readiness.ready && effectivePremiumConflicts.length === 0 && !showPublishedCard ? (
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => void handlePublishNow()}
                  className="btn-editorial-filled !w-auto !px-5 min-h-[40px] inline-flex items-center gap-1.5"
                >
                  {publishing ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Send size={14} aria-hidden="true" />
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
                {readiness.ready && effectivePremiumConflicts.length === 0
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
    </div>
  );
}
