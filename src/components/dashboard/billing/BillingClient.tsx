"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  MessageCircle,
  Pencil,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import {
  formatIdr,
  getBillingCycleLabel,
  type EntitlementsMap,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import {
  deriveCustomerInvitationStatus,
  formatIndonesianDate,
  type CustomerInvitationSummary,
} from "@/src/modules/billing/customer-status";
import type { OrderRecord } from "@/src/modules/billing/supabase-billing";
import { getErrorMessage } from "@/src/lib/errors";
import { normalizeAndValidateCustomDomain } from "@/src/modules/billing/custom-domain";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  StatusText,
  type StatusTone,
} from "@/src/components/ui/primitives";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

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

export interface BillingInvitationReadinessSummary {
  ready: boolean;
  missingCount: number;
  missingLabels: string[];
  premiumConflictLabels: string[];
  hasPremiumTemplateConflict: boolean;
}

interface BillingClientProps {
  workspaceId: string;
  workspaceName: string;
  userEmail?: string;
  invitations: BillingInvitationItem[];
  initialInvitationId?: string;
  schemaReady: boolean;
  enforcementEnabled: boolean;
  packages: PackageCatalogItem[];
  entitlements: EntitlementsMap;
  entitlementsByInvitationId?: Record<string, EntitlementsMap>;
  readinessByInvitationId?: Record<string, BillingInvitationReadinessSummary>;
  initialOrders: OrderRecord[];
  midtransConfig?: MidtransClientConfig;
}

const ORDER_STATUS_LABELS: Record<OrderRecord["status"], string> = {
  pending: "Menunggu Pembayaran",
  paid: "Lunas",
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

function loadMidtransSnapScript(config: MidtransClientConfig): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.snap) return Promise.resolve(true);

  const scriptId = "kalanikah-midtrans-snap-js";
  const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (existing) {
    return new Promise((resolve) => {
      if (window.snap) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(Boolean(window.snap)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
    });
  }

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.id = scriptId;
    script.src = config.isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute("data-client-key", config.clientKey);
    script.async = true;
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function summarizePlanFeatures(pkg: PackageCatalogItem): string[] {
  const f = pkg.entitlements;
  const rows: string[] = [
    "Masa aktif 12 bulan penuh sejak undangan diterbitkan",
    "Jumlah tamu & link tamu tidak dibatasi",
  ];
  if (typeof f.maxStorageMb === "number") {
    rows.push(`Penyimpanan foto & audio ${f.maxStorageMb.toLocaleString("id-ID")} MB`);
  }
  if (f.canPublish) rows.push("Terbitkan undangan dengan link KalaNikah");
  if (f.backgroundMusic) rows.push("Musik latar (koleksi KalaNikah & unggah MP3)");
  if (f.photoBooth) rows.push("PhotoBooth untuk tamu");
  if (f.premiumTemplates) rows.push("Semua desain template pilihan & eksklusif");
  if (f.syncedLyrics) rows.push("Lirik lagu berjalan tersinkron");
  if (f.miniGame) rows.push("Mini Game interaktif Catch the Love");
  if (f.photoWall) rows.push("Layar foto langsung (Live PhotoWall)");
  rows.push("Bebas edit isi, foto & ganti template selama masa aktif");
  return rows;
}

function getValidityHeadlineForPackage(pkg: PackageCatalogItem): string {
  if (pkg.code === "addon-custom-domain") {
    return "1 tahun sejak aktivasi (terpisah dari masa aktif undangan)";
  }
  if (pkg.code === "renewal-12m") {
    return "+12 bulan tambahan dari masa aktif undangan";
  }
  return "12 bulan penuh dimulai saat undangan diterbitkan";
}

export function BillingClient({
  workspaceId,
  workspaceName,
  userEmail,
  invitations: initialInvitations,
  initialInvitationId,
  schemaReady,
  enforcementEnabled,
  packages,
  entitlements,
  entitlementsByInvitationId,
  readinessByInvitationId,
  initialOrders,
  midtransConfig,
}: BillingClientProps) {
  const router = useRouter();
  const [invitations, setInvitations] = useState<BillingInvitationItem[]>(initialInvitations);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [entitlementMap, setEntitlementMap] = useState<Record<string, EntitlementsMap>>(
    entitlementsByInvitationId ?? {}
  );
  const [selectedInvitationId, setSelectedInvitationId] = useState<string>(
    initialInvitationId ?? initialInvitations[0]?.id ?? ""
  );
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => ""
  );
  const [creatingCode, setCreatingCode] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [publishingInvId, setPublishingInvId] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [justPublishedInfo, setJustPublishedInfo] = useState<{
    invitationId: string;
    slug: string;
    title: string;
    publishedAt: string;
    expiresAt: string | null;
  } | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [fallbackPayLink, setFallbackPayLink] = useState<{
    orderCode: string;
    url: string;
  } | null>(null);
  const [confirmPkg, setConfirmPkg] = useState<PackageCatalogItem | null>(null);
  const [showAllInvitationOrders, setShowAllInvitationOrders] = useState(false);
  const [domainDraft, setDomainDraft] = useState("");
  const [domainCheck, setDomainCheck] = useState<{ ok: boolean; text: string } | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const autoSyncedOrderRef = useRef<string | null>(null);

  const selectedInvitation = useMemo(
    () => invitations.find((i) => i.id === selectedInvitationId) ?? null,
    [invitations, selectedInvitationId]
  );

  const activeEntitlements =
    (selectedInvitationId && entitlementMap[selectedInvitationId]) || entitlements;

  const customerSummary: CustomerInvitationSummary | null = useMemo(() => {
    if (!selectedInvitation) return null;
    return deriveCustomerInvitationStatus({
      invitation: selectedInvitation,
      entitlements: activeEntitlements,
      orders,
    });
  }, [selectedInvitation, activeEntitlements, orders]);

  const rawReadiness = selectedInvitationId
    ? readinessByInvitationId?.[selectedInvitationId]
    : undefined;

  const effectivePremiumConflicts = useMemo(() => {
    if (!rawReadiness) return [];
    if (
      customerSummary?.packageTier === "premium" ||
      activeEntitlements.premiumTemplates
    ) {
      return [];
    }
    return rawReadiness.premiumConflictLabels;
  }, [rawReadiness, customerSummary?.packageTier, activeEntitlements.premiumTemplates]);

  const paidPlans = useMemo(
    () => packages.filter((p) => p.kind === "plan" && p.priceIdr > 0),
    [packages]
  );
  const addons = useMemo(() => packages.filter((p) => p.kind === "addon"), [packages]);

  const invitationOrders = useMemo(
    () =>
      selectedInvitationId
        ? orders.filter((o) => o.invitationId === selectedInvitationId)
        : orders,
    [orders, selectedInvitationId]
  );

  const displayedOrders = showAllInvitationOrders ? orders : invitationOrders;

  const invitationTitleById = useMemo(
    () => new Map(invitations.map((inv) => [inv.id, inv.title])),
    [invitations]
  );

  const publicUrlForSelected = selectedInvitation
    ? `${origin}/i/${selectedInvitation.slug}`
    : "";

  const waShareUrlForSelected = useMemo(() => {
    if (!selectedInvitation) return "";
    const text = [
      "Kepada Yth. Bapak/Ibu/Saudara/i,",
      "",
      "Tanpa mengurangi rasa hormat, perkenankan kami membagikan undangan digital kami:",
      "",
      `*${selectedInvitation.title}*`,
      publicUrlForSelected,
      "",
      "Merupakan kehormatan bagi kami apabila Anda berkenan hadir dan memberikan doa restu.",
    ].join("\n");
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [selectedInvitation, publicUrlForSelected]);

  const refreshOrdersAndEntitlements = async (invitationId?: string) => {
    const targetInv = invitationId ?? selectedInvitationId;
    const params = new URLSearchParams({ workspaceId });
    if (targetInv) params.set("invitationId", targetInv);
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
      if (res.ok && json.entitlements && targetInv) {
        setEntitlementMap((prev) => ({ ...prev, [targetInv]: json.entitlements! }));
      }
    } catch {
      // Keep current state on transient network failure.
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
        throw new Error(json.error || "Gagal memeriksa status pembayaran ke Midtrans.");
      }
      return json.order;
    };

    try {
      let syncedOrder = await requestSync();
      if (syncedOrder.status === "pending" && options?.retryOnPending) {
        await new Promise((resolve) => setTimeout(resolve, 1800));
        syncedOrder = await requestSync();
      }

      setOrders((prev) => prev.map((o) => (o.id === syncedOrder.id ? syncedOrder : o)));
      await refreshOrdersAndEntitlements(
        syncedOrder.invitationId ?? order.invitationId ?? undefined
      );

      if (syncedOrder.status === "paid") {
        setFallbackPayLink(null);
        setPublishError(null);
        setFeedback({
          kind: "ok",
          text: `Pembayaran ${syncedOrder.orderCode} berhasil diverifikasi (Lunas). Paket undanganmu kini siap digunakan.`,
        });
        router.refresh();
      } else if (syncedOrder.status === "expired" || syncedOrder.status === "failed") {
        setFallbackPayLink(null);
        setFeedback({
          kind: "err",
          text: `Pembayaran ${syncedOrder.orderCode} berstatus ${ORDER_STATUS_LABELS[syncedOrder.status]} dan tidak menagih biaya. Kamu bisa memilih paket ulang kapan saja.`,
        });
      } else if (!options?.silent) {
        setFeedback({
          kind: "ok",
          text: `Pesanan ${syncedOrder.orderCode} masih berstatus Menunggu Pembayaran di Midtrans.`,
        });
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

    let active = true;
    void (async () => {
      try {
        const res = await fetch(`/api/dashboard/orders/${candidate.id}/sync`, {
          method: "POST",
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          order?: OrderRecord;
        };
        if (!active || !res.ok || !json.ok || !json.order) return;
        const nextOrder = json.order;
        setOrders((prev) => prev.map((o) => (o.id === nextOrder.id ? nextOrder : o)));
        if (nextOrder.status !== "pending") {
          const targetInv = nextOrder.invitationId ?? selectedInvitationId;
          const params = new URLSearchParams({ workspaceId });
          if (targetInv) params.set("invitationId", targetInv);
          const listRes = await fetch(`/api/dashboard/orders?${params.toString()}`, {
            cache: "no-store",
          });
          const listJson = (await listRes.json().catch(() => ({}))) as {
            orders?: OrderRecord[];
            entitlements?: EntitlementsMap;
          };
          if (!active) return;
          if (listRes.ok && Array.isArray(listJson.orders)) {
            setOrders(listJson.orders);
          }
          if (listRes.ok && listJson.entitlements && targetInv) {
            setEntitlementMap((prev) => ({ ...prev, [targetInv]: listJson.entitlements! }));
          }
          if (nextOrder.status === "paid") {
            router.refresh();
          }
        }
      } catch {
        // Ignore background sync failure on mount; user can click Cek Status Pembayaran.
      }
    })();

    return () => {
      active = false;
    };
  }, [initialOrders, midtransConfig?.configured, router, selectedInvitationId, workspaceId]);

  const handlePayWithMidtrans = async (order: OrderRecord) => {
    if (!midtransConfig?.configured) {
      setFeedback({
        kind: "err",
        text: "Pembayaran otomatis Midtrans belum dikonfigurasi di server. Pesanan Anda tetap tersimpan.",
      });
      return;
    }

    setPayingOrderId(order.id);
    setFallbackPayLink(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/dashboard/orders/${order.id}/snap`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: OrderRecord;
        snapToken?: string;
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.snapToken) {
        throw new Error(json.error || "Gagal membuka sesi pembayaran Midtrans.");
      }

      if (json.order) {
        setOrders((prev) => prev.map((o) => (o.id === json.order!.id ? json.order! : o)));
      }

      const safeRedirect = isSafeMidtransUrl(json.redirectUrl) ? json.redirectUrl : null;
      const snapReady = await loadMidtransSnapScript(midtransConfig);

      if (!snapReady || !window.snap) {
        if (safeRedirect) {
          setFallbackPayLink({ orderCode: order.orderCode, url: safeRedirect });
        }
        setFeedback({
          kind: "ok",
          text: `Sesi pembayaran Midtrans untuk ${order.orderCode} siap. Jika jendela pembayaran tidak muncul, gunakan tautan pembayaran langsung.`,
        });
        return;
      }

      window.snap.pay(json.snapToken, {
        onSuccess: () => {
          setFeedback({
            kind: "ok",
            text: `Pembayaran ${order.orderCode} dikirim. Memverifikasi status ke server Midtrans...`,
          });
          void handleSyncOrderStatus(order, { silent: true, retryOnPending: true });
        },
        onPending: () => {
          setFeedback({
            kind: "ok",
            text: `Pesanan ${order.orderCode} sedang menunggu penyelesaian pembayaran Anda di Midtrans.`,
          });
          void handleSyncOrderStatus(order, { silent: true });
        },
        onError: () => {
          setFeedback({
            kind: "err",
            text: `Pembayaran untuk ${order.orderCode} belum berhasil. Kamu dapat melanjutkan pembayaran atau membuat pesanan baru tanpa biaya dobel.`,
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
        text: getErrorMessage(err, "Gagal membuka sesi pembayaran Midtrans."),
      });
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleOrder = async (pkg: PackageCatalogItem) => {
    if (pkg.priceIdr <= 0 || creatingCode) return;
    if (!selectedInvitationId) {
      setFeedback({
        kind: "err",
        text: "Buat draft undangan terlebih dahulu di Dashboard sebelum memilih paket berbayar.",
      });
      return;
    }

    setCreatingCode(pkg.code);
    setFeedback(null);

    try {
      const res = await fetch("/api/dashboard/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: selectedInvitationId,
          packageCode: pkg.code,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: OrderRecord;
        reused?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.order) {
        throw new Error(json.error || "Gagal membuat pesanan.");
      }

      setOrders((prev) => {
        const exists = prev.some((o) => o.id === json.order!.id);
        return exists
          ? prev.map((o) => (o.id === json.order!.id ? json.order! : o))
          : [json.order!, ...prev];
      });
      setFeedback({
        kind: "ok",
        text: json.reused
          ? `Melanjutkan pesanan ${json.order.orderCode} (${formatIdr(json.order.finalAmountIdr)}) yang masih menunggu pembayaran.`
          : `Pesanan ${json.order.orderCode} dibuat (${formatIdr(json.order.finalAmountIdr)}).`,
      });
      if (midtransConfig?.configured) {
        await handlePayWithMidtrans(json.order);
      }
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal membuat pesanan.") });
    } finally {
      setCreatingCode(null);
    }
  };

  const handlePublishSelectedInvitation = async () => {
    if (!selectedInvitation || publishingInvId) return;
    setPublishingInvId(selectedInvitation.id);
    setPublishError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/dashboard/invitations/${selectedInvitation.id}`, {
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
        throw new Error(json.error || "Undangan belum dapat diterbitkan saat ini.");
      }

      const publishedAt = json.publishedAt ?? new Date().toISOString();
      const expiresAt = json.expiresAt ?? selectedInvitation.expiresAt ?? null;
      const slug = json.slug ?? selectedInvitation.slug;

      setInvitations((prev) =>
        prev.map((inv) =>
          inv.id === selectedInvitation.id
            ? {
                ...inv,
                status: "published",
                slug,
                publishedAt,
                expiresAt,
                graceEndsAt: json.graceEndsAt ?? inv.graceEndsAt ?? null,
                hasUnpublishedChanges: false,
              }
            : inv
        )
      );

      setJustPublishedInfo({
        invitationId: selectedInvitation.id,
        slug,
        title: selectedInvitation.title,
        publishedAt,
        expiresAt,
      });
      setFeedback({
        kind: "ok",
        text: "Selamat! Undanganmu sudah resmi diterbitkan dan siap dibagikan kepada tamu.",
      });
      router.refresh();
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menerbitkan undangan.");
      setPublishError(msg);
      setFeedback({
        kind: "err",
        text: `${msg} Pembayaranmu sudah lunas dan tersimpan aman — kamu tidak perlu membayar ulang.`,
      });
    } finally {
      setPublishingInvId(null);
    }
  };

  const handleCopyPublicUrl = async (slugToCopy: string) => {
    const url = `${origin || window.location.origin}/i/${slugToCopy}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slugToCopy);
      window.setTimeout(() => setCopiedSlug((prev) => (prev === slugToCopy ? null : prev)), 2200);
    } catch {
      setFeedback({
        kind: "err",
        text: `Tidak dapat menyalin otomatis. Salin tautan undangan ini secara manual: ${url}`,
      });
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

  const showingJustPublished =
    justPublishedInfo && justPublishedInfo.invitationId === selectedInvitationId;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <WorkspaceHeader active="billing" workspaceName={workspaceName} userEmail={userEmail} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-10">
        {!schemaReady && (
          <InlineFeedback
            kind="info"
            message="Katalog paket ditampilkan dalam mode pratinjau. Hubungkan database billing untuk menyimpan transaksi."
          />
        )}

        {feedback && (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        )}

        {fallbackPayLink && isSafeMidtransUrl(fallbackPayLink.url) && (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Lanjutkan pembayaran pesanan{" "}
              <span className="font-mono text-[var(--text-primary)]">{fallbackPayLink.orderCode}</span>{" "}
              melalui halaman Midtrans:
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
        )}

        {/* 1. INVITATION IDENTITY & SWITCHER */}
        <section className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
            <div className="space-y-1.5 min-w-0">
              <p className="eyebrow text-[var(--accent)]">
                {selectedInvitation
                  ? `Pembayaran untuk undangan: ${selectedInvitation.title}`
                  : "Pembayaran per Undangan"}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
                Paket &amp; Publikasi Undangan
              </h1>
              <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
                Setiap undangan memiliki paket, pembayaran, dan masa aktif 12 bulan sendiri — tidak
                memengaruhi undangan lain di akun Anda.{" "}
                {!enforcementEnabled && "Saat ini mode uji aktif tanpa batasan keras."}
              </p>
            </div>

            <div className="w-full md:w-80 shrink-0 space-y-1.5">
              <label htmlFor="billing-target-invitation" className="eyebrow block">
                Undangan yang Dipilih
              </label>
              {invitations.length > 0 ? (
                <div className="space-y-1.5">
                  <select
                    id="billing-target-invitation"
                    value={selectedInvitationId}
                    onChange={(e) => {
                      setSelectedInvitationId(e.target.value);
                      setPublishError(null);
                      setFeedback(null);
                    }}
                    className="input-editorial min-h-[44px]"
                  >
                    {invitations.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.title} (/i/{inv.slug})
                      </option>
                    ))}
                  </select>
                  {selectedInvitation && (
                    <div className="flex items-center justify-between gap-2 font-body text-xs text-[var(--text-tertiary)]">
                      <span className="font-mono truncate">/i/{selectedInvitation.slug}</span>
                      <Link
                        href={`/dashboard/${selectedInvitation.id}`}
                        className="text-[var(--accent)] underline underline-offset-4 whitespace-nowrap shrink-0 hover:opacity-80"
                      >
                        Buka Editor
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <p className="font-body text-xs text-[var(--text-tertiary)] pt-1">
                  Belum ada undangan.{" "}
                  <Link href="/dashboard" className="underline text-[var(--accent)]">
                    Buat draft undangan dulu
                  </Link>
                </p>
              )}
            </div>
          </div>

          {/* 2. CURRENT STATUS, PACKAGE, VALIDITY & MEDIA SUMMARY */}
          {selectedInvitation && customerSummary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 border-b border-[var(--border-subtle)] pb-6">
              <div className="space-y-1">
                <p className="font-body text-xs text-[var(--text-tertiary)]">Status Undangan</p>
                <div className="pt-0.5">
                  <StatusText
                    tone={customerSummary.tone}
                    label={customerSummary.statusLabel}
                  />
                </div>
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  {customerSummary.nextActionHint}
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-body text-xs text-[var(--text-tertiary)]">Paket Undangan</p>
                <p className="font-display text-2xl text-[var(--text-primary)]">
                  {customerSummary.packageLabel}
                </p>
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  {customerSummary.hasCustomDomainAddon
                    ? "+ Add-on Custom Domain aktif"
                    : "Tamu tidak dibatasi"}
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-body text-xs text-[var(--text-tertiary)]">Masa Aktif</p>
                <p className="font-body text-sm font-medium text-[var(--text-primary)] pt-0.5 tabular-nums">
                  {customerSummary.validitySummary}
                </p>
                <p className="font-body text-xs text-[var(--text-tertiary)]">
                  Bebas edit isi, foto &amp; template
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-body text-xs text-[var(--text-tertiary)]">
                  Ruang Foto &amp; Audio
                </p>
                <p className="font-display text-2xl tabular-nums text-[var(--text-primary)]">
                  {activeEntitlements.maxStorageMb.toLocaleString("id-ID")} MB
                </p>
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  {customerSummary.packageTier === "premium"
                    ? "Lirik, Mini Game, PhotoBooth & PhotoWall"
                    : customerSummary.packageTier === "basic"
                      ? "Musik latar & PhotoBooth aktif"
                      : "Draft gratis siap disusun"}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 3. CONTEXTUAL STAGE: POST-PUBLISH SUCCESS / POST-PAYMENT PUBLISH / PENDING PAYMENT / FAILED NOTICE */}
        {selectedInvitation && customerSummary && (
          <section className="space-y-4">
            {/* A. Just Published or Published Share Bar */}
            {(showingJustPublished ||
              customerSummary.statusKey === "active" ||
              customerSummary.statusKey === "expiring_soon" ||
              customerSummary.statusKey === "expired") && (
              <div
                className={`border p-6 space-y-5 ${
                  showingJustPublished
                    ? "border-[var(--accent)] bg-[var(--bg-elevated)]"
                    : "border-[var(--border)] bg-[var(--bg-elevated)]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="eyebrow text-[var(--accent)] inline-flex items-center gap-1.5">
                      <CheckCircle2 size={13} />
                      {showingJustPublished
                        ? "Undangan Resmi Diterbitkan"
                        : customerSummary.statusKey === "expired"
                          ? "Masa Aktif Berakhir"
                          : customerSummary.statusKey === "expiring_soon"
                            ? "Masa Aktif Akan Berakhir"
                            : "Undangan Aktif & Online"}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                      {showingJustPublished
                        ? "Selamat! Undanganmu sudah resmi diterbitkan."
                        : selectedInvitation.title}
                    </h2>
                    <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                      {customerSummary.statusKey === "expired"
                        ? "Masa aktif 12 bulan undangan ini telah berakhir. Perpanjang 12 bulan (Rp29.000) agar undangan tetap dapat diakses tamu."
                        : "Bagikan link undangan di bawah kepada keluarga dan tamu. Anda tetap bebas mengedit konten, foto, atau mengganti template selama masa aktif tanpa biaya tambahan."}
                    </p>
                  </div>

                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-left sm:text-right shrink-0 space-y-0.5">
                    <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                      Masa Aktif (12 Bulan Sejak Terbit)
                    </p>
                    <p className="font-body text-sm font-medium text-[var(--text-primary)] tabular-nums">
                      {selectedInvitation.expiresAt
                        ? `Aktif s.d. ${formatIndonesianDate(selectedInvitation.expiresAt)}`
                        : "Aktif 12 bulan sejak terbit"}
                    </p>
                    {selectedInvitation.publishedAt && (
                      <p className="font-body text-[11px] text-[var(--text-tertiary)] tabular-nums">
                        Terbit: {formatIndonesianDate(selectedInvitation.publishedAt)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Full URL + Copy + Share + View + Edit */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    aria-label="Link publik undangan"
                    value={publicUrlForSelected}
                    className="input-box !min-h-[44px] font-mono text-xs flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyPublicUrl(selectedInvitation.slug)}
                    className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
                  >
                    {copiedSlug === selectedInvitation.slug ? (
                      <>
                        <Check size={14} className="text-[var(--accent)]" />
                        Link Tersalin
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        Salin Link
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={waShareUrlForSelected}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 bg-[#1f7a4c] text-white font-body text-xs font-medium hover:bg-[#19663f] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle size={15} />
                    Bagikan ke WhatsApp
                  </a>
                  <Link
                    href={`/i/${selectedInvitation.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
                  >
                    <ExternalLink size={14} />
                    Lihat Undangan
                  </Link>
                  <Link
                    href={`/dashboard/${selectedInvitation.id}`}
                    className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
                  >
                    <Pencil size={14} />
                    Edit Undangan
                  </Link>
                </div>
              </div>
            )}

            {/* B. Post-Payment Ready to Publish Card */}
            {customerSummary.statusKey === "paid_ready" && (
              <div className="border-2 border-[var(--accent)] bg-[var(--bg-elevated)] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="eyebrow text-[var(--accent)] inline-flex items-center gap-1.5">
                      <CheckCircle2 size={13} />
                      Pembayaran Berhasil
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                      Pembayaran berhasil! Undanganmu siap diterbitkan.
                    </h2>
                    <p className="font-body text-sm text-[var(--text-secondary)]">
                      Masa aktif 12 bulan penuh baru akan mulai dihitung saat Anda menekan tombol{" "}
                      <strong>Terbitkan Undangan</strong> di bawah ini.
                    </p>
                  </div>
                </div>

                {/* Purchase & Readiness Recap */}
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-y border-[var(--border-subtle)] py-4 font-body text-xs">
                  <div>
                    <dt className="text-[var(--text-tertiary)]">Undangan</dt>
                    <dd className="text-[var(--text-primary)] font-medium mt-0.5">
                      {selectedInvitation.title}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-tertiary)]">Paket Aktif</dt>
                    <dd className="text-[var(--text-primary)] font-medium mt-0.5">
                      {customerSummary.packageLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-tertiary)]">Masa Aktif</dt>
                    <dd className="text-[var(--text-primary)] font-medium mt-0.5">
                      12 bulan sejak terbit
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-tertiary)]">Status Publikasi</dt>
                    <dd className="text-[var(--text-primary)] font-medium mt-0.5">
                      Belum diterbitkan (Draft)
                    </dd>
                  </div>
                </dl>

                {/* Readiness Incomplete Warning without asking for repayment */}
                {rawReadiness && !rawReadiness.ready && (
                  <div className="border border-amber-300 bg-amber-50 p-4 space-y-2 font-body text-xs text-amber-950">
                    <p className="font-semibold inline-flex items-center gap-1.5">
                      <AlertCircle size={14} className="text-amber-700 shrink-0" />
                      Lengkapi {rawReadiness.missingCount} data dasar terlebih dahulu sebelum
                      diterbitkan:
                    </p>
                    <ul className="list-disc pl-5 space-y-0.5 text-amber-900">
                      {rawReadiness.missingLabels.map((lbl) => (
                        <li key={lbl}>{lbl}</li>
                      ))}
                    </ul>
                    <p className="text-amber-900 pt-1">
                      Pembayaran Anda sudah lunas — cukup lengkapi data di editor lalu kembali
                      tekan Terbitkan Undangan tanpa membayar ulang.
                    </p>
                  </div>
                )}

                {/* Basic plan vs Premium draft items conflict */}
                {effectivePremiumConflicts.length > 0 && (
                  <div className="border border-amber-300 bg-amber-50 p-4 space-y-2 font-body text-xs text-amber-950">
                    <p className="font-semibold inline-flex items-center gap-1.5">
                      <Sparkles size={14} className="text-amber-700 shrink-0" />
                      Draft undangan ini sedang memakai fitur Premium:{" "}
                      {effectivePremiumConflicts.join(" · ")}
                    </p>
                    <p className="text-amber-900">
                      Paket aktif saat ini adalah Basic. Anda dapat menyesuaikan desain/fitur di
                      editor agar langsung bisa diterbitkan, atau Upgrade ke Premium.
                    </p>
                  </div>
                )}

                {publishError && (
                  <div className="border border-red-200 bg-red-50 p-4 space-y-1 font-body text-xs text-red-900">
                    <p className="font-semibold">{publishError}</p>
                    <p>
                      Pembayaranmu sudah lunas dan tersimpan aman. Anda tidak perlu membayar ulang.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={
                      publishingInvId === selectedInvitation.id ||
                      Boolean(rawReadiness && !rawReadiness.ready) ||
                      effectivePremiumConflicts.length > 0
                    }
                    onClick={() => void handlePublishSelectedInvitation()}
                    className="btn-editorial-filled !w-auto !py-3 !px-6 min-h-[46px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Send size={15} />
                    {publishingInvId === selectedInvitation.id
                      ? "Menerbitkan Undangan..."
                      : "Terbitkan Undangan"}
                  </button>

                  <Link
                    href={`/dashboard/${selectedInvitation.id}${
                      rawReadiness && !rawReadiness.ready ? "?tab=content" : ""
                    }`}
                    className="btn-editorial-sm min-h-[46px] !px-4 inline-flex items-center gap-1.5"
                  >
                    <Pencil size={14} />
                    Lengkapi / Edit Undangan
                  </Link>
                </div>
              </div>
            )}

            {/* C. Pending Payment Panel */}
            {customerSummary.pendingOrder && (
              <div className="border border-amber-300 bg-amber-50/70 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <p className="eyebrow text-amber-800 inline-flex items-center gap-1.5">
                      <CalendarClock size={13} />
                      Menunggu Pembayaran
                    </p>
                    <h2 className="font-display text-2xl text-[var(--text-primary)]">
                      Pesanan {customerSummary.pendingOrder.packageName} ({customerSummary.pendingOrder.orderCode})
                    </h2>
                    <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)]">
                      Total{" "}
                      <strong className="tabular-nums text-[var(--text-primary)]">
                        {formatIdr(customerSummary.pendingOrder.finalAmountIdr)}
                      </strong>{" "}
                      untuk undangan <strong>{selectedInvitation.title}</strong>. Jika sudah
                      menyelesaikan pembayaran via QRIS / Virtual Account, tekan{" "}
                      <strong>Cek Status Pembayaran</strong>.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {midtransConfig?.configured && (
                      <>
                        <button
                          type="button"
                          disabled={
                            payingOrderId === customerSummary.pendingOrder.id ||
                            syncingOrderId === customerSummary.pendingOrder.id
                          }
                          onClick={() =>
                            void handlePayWithMidtrans(customerSummary.pendingOrder as OrderRecord)
                          }
                          className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[44px] whitespace-nowrap"
                        >
                          {payingOrderId === customerSummary.pendingOrder.id
                            ? "Membuka..."
                            : "Lanjutkan Pembayaran"}
                        </button>
                        <button
                          type="button"
                          disabled={
                            syncingOrderId === customerSummary.pendingOrder.id ||
                            payingOrderId === customerSummary.pendingOrder.id
                          }
                          onClick={() =>
                            void handleSyncOrderStatus(customerSummary.pendingOrder as OrderRecord)
                          }
                          className="btn-editorial-sm min-h-[44px] !px-4 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <RefreshCw size={13} />
                          {syncingOrderId === customerSummary.pendingOrder.id
                            ? "Memeriksa..."
                            : "Cek Status Pembayaran"}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* D. Failed / Expired Previous Order Notice */}
            {customerSummary.latestFailedOrExpiredOrder &&
              !customerSummary.pendingOrder &&
              !customerSummary.hasPaidPlan && (
                <InlineFeedback
                  kind="info"
                  message={`Pesanan sebelumnya (${customerSummary.latestFailedOrExpiredOrder.orderCode} · ${customerSummary.latestFailedOrExpiredOrder.packageName}) berstatus ${ORDER_STATUS_LABELS[customerSummary.latestFailedOrExpiredOrder.status]} dan tidak menagih biaya. Pilih paket di bawah kapan pun Anda siap membayar.`}
                />
              )}
          </section>
        )}

        {/* 4. PACKAGE SELECTION (PER INVITATION) */}
        <section className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
              Pilih Paket Publikasi
            </h2>
            <p className="font-body text-sm text-[var(--text-secondary)]">
              {selectedInvitation
                ? `Berlaku khusus untuk undangan "${selectedInvitation.title}". Draft gratis bebas disusun dan pratinjau kapan saja; pembayaran per undangan dilakukan saat ingin menerbitkan.`
                : "Pembayaran dilakukan per undangan — bebas menyusun banyak draft gratis terlebih dahulu."}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {paidPlans.map((pkg) => {
              const isBasicPkg = pkg.code === "basic";
              const isPremiumPkg = pkg.code === "premium";
              const currentTier = customerSummary?.packageTier ?? "free";
              const isActiveBasic = isBasicPkg && currentTier === "basic";
              const isActivePremium = isPremiumPkg && currentTier === "premium";
              const isUpgradeFromBasic = isPremiumPkg && currentTier === "basic";
              const isCoveredByPremium = isBasicPkg && currentTier === "premium";
              const matchingPendingOrder =
                selectedInvitationId
                  ? orders.find(
                      (o) =>
                        o.invitationId === selectedInvitationId &&
                        o.packageCode === pkg.code &&
                        o.status === "pending"
                    ) ?? null
                  : null;

              let buttonLabel = `Pilih ${pkg.name} — ${formatIdr(pkg.priceIdr)}`;
              let buttonDisabled = creatingCode !== null || !schemaReady || !selectedInvitation;

              if (creatingCode === pkg.code) {
                buttonLabel = "Memproses...";
              } else if (isActiveBasic) {
                buttonLabel = "Paket Basic Aktif";
                buttonDisabled = true;
              } else if (isActivePremium) {
                buttonLabel = "Paket Premium Aktif";
                buttonDisabled = true;
              } else if (isCoveredByPremium) {
                buttonLabel = "Sudah Menggunakan Premium";
                buttonDisabled = true;
              } else if (matchingPendingOrder) {
                buttonLabel = `Lanjutkan Pembayaran ${pkg.name}`;
              } else if (isUpgradeFromBasic) {
                buttonLabel = `Upgrade ke Premium — ${formatIdr(pkg.priceIdr)}`;
              }

              return (
                <article
                  key={pkg.code}
                  className={`border p-6 sm:p-7 flex flex-col justify-between gap-6 ${
                    pkg.isFeatured
                      ? "border-[var(--text-primary)] bg-[var(--bg-elevated)]"
                      : "border-[var(--border)] bg-[var(--bg-primary)]"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
                          {pkg.name}
                        </h3>
                        <span className="font-body text-xs text-[var(--accent)]">
                          {isActiveBasic || isActivePremium
                            ? "Paket Aktif"
                            : pkg.isFeatured
                              ? "Paling Lengkap"
                              : "Sekali Bayar"}
                        </span>
                      </div>
                      <p className="font-body text-sm text-[var(--text-secondary)]">{pkg.tagline}</p>
                    </div>

                    <div className="border-y border-[var(--border-subtle)] py-4">
                      <p className="font-display text-3xl sm:text-4xl tabular-nums text-[var(--text-primary)]">
                        {formatIdr(pkg.priceIdr)}
                      </p>
                      <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
                        {getBillingCycleLabel(pkg.billingCycle, "plan")} · per undangan
                      </p>
                    </div>

                    <ul className="space-y-2.5">
                      {summarizePlanFeatures(pkg).map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 font-body text-sm text-[var(--text-secondary)]"
                        >
                          <Check size={14} className="mt-1 shrink-0 text-[var(--accent)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={buttonDisabled}
                      onClick={() => {
                        if (matchingPendingOrder && midtransConfig?.configured) {
                          void handlePayWithMidtrans(matchingPendingOrder);
                          return;
                        }
                        setConfirmPkg(pkg);
                      }}
                      className={`min-h-[46px] inline-flex items-center justify-center gap-2 ${
                        pkg.isFeatured ? "btn-editorial-filled" : "btn-editorial"
                      } whitespace-nowrap disabled:opacity-50`}
                    >
                      <span>{buttonLabel}</span>
                      {!buttonDisabled && <ArrowRight size={14} />}
                    </button>

                    {isUpgradeFromBasic && (
                      <p className="font-body text-xs text-[var(--text-tertiary)] text-center">
                        Data acara, foto, dan daftar tamu undangan tetap aman tanpa perubahan.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* 5. OPTIONAL ADD-ONS (CUSTOM DOMAIN & RENEWAL) */}
          {addons.length > 0 && (
            <div className="space-y-4 pt-2">
              <div className="space-y-1">
                <h3 className="font-display text-xl sm:text-2xl text-[var(--text-primary)]">
                  Layanan Tambahan Opsional
                </h3>
                <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)]">
                  Link undangan KalaNikah sudah termasuk di Paket Basic &amp; Premium. Add-on berikut
                  bersifat opsional.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {addons.map((addon) => {
                  const isDomainAddon = addon.code === "addon-custom-domain";
                  const isRenewalAddon = addon.code === "renewal-12m";
                  const domainAlreadyActive =
                    isDomainAddon && Boolean(customerSummary?.hasCustomDomainAddon);
                  const renewalUnavailable =
                    isRenewalAddon &&
                    selectedInvitation !== null &&
                    selectedInvitation.status !== "published" &&
                    !customerSummary?.hasPaidPlan;

                  const matchingPendingAddon =
                    selectedInvitationId
                      ? orders.find(
                          (o) =>
                            o.invitationId === selectedInvitationId &&
                            o.packageCode === addon.code &&
                            o.status === "pending"
                        ) ?? null
                      : null;

                  let addonBtnLabel = "Tambah Add-on";
                  if (creatingCode === addon.code) {
                    addonBtnLabel = "Memproses...";
                  } else if (domainAlreadyActive) {
                    addonBtnLabel = "Sudah Aktif";
                  } else if (renewalUnavailable) {
                    addonBtnLabel = "Terbitkan Undangan Dulu";
                  } else if (matchingPendingAddon) {
                    addonBtnLabel = "Lanjutkan Pembayaran";
                  } else if (isRenewalAddon) {
                    addonBtnLabel = "Perpanjang 12 Bulan";
                  }

                  return (
                    <div
                      key={addon.code}
                      className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="font-display text-xl text-[var(--text-primary)]">
                            {addon.name}
                          </h4>
                          <span className="font-body text-xs font-medium tabular-nums text-[var(--text-primary)]">
                            {formatIdr(addon.priceIdr)} · {getBillingCycleLabel(addon.billingCycle, "addon")}
                          </span>
                        </div>
                        <p className="font-body text-sm text-[var(--text-secondary)]">
                          {addon.tagline}
                        </p>
                        {isDomainAddon && (
                          <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
                            Opsional — link resmi <span className="font-mono">/i/{selectedInvitation?.slug || "nama-pasangan"}</span> sudah tersedia gratis di paket Basic &amp; Premium. Custom domain tidak menggantikan paket publikasi dan berlaku 1 tahun terpisah.
                          </p>
                        )}
                        {isRenewalAddon && (
                          <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
                            Menambah 12 bulan masa aktif tanpa mengubah isi, foto, atau link undangan.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
                        <button
                          type="button"
                          disabled={
                            creatingCode !== null ||
                            !schemaReady ||
                            !selectedInvitation ||
                            domainAlreadyActive ||
                            renewalUnavailable
                          }
                          onClick={() => {
                            if (matchingPendingAddon && midtransConfig?.configured) {
                              void handlePayWithMidtrans(matchingPendingAddon);
                              return;
                            }
                            setConfirmPkg(addon);
                          }}
                          className="btn-editorial-sm min-h-[44px] !px-4 whitespace-nowrap disabled:opacity-50"
                        >
                          {addonBtnLabel}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 6. ORDER HISTORY & CUSTOM DOMAIN CHECKER */}
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Riwayat Pesanan
              </h2>
              {orders.length > invitationOrders.length && selectedInvitation && (
                <button
                  type="button"
                  onClick={() => setShowAllInvitationOrders((prev) => !prev)}
                  className="font-body text-xs text-[var(--accent)] underline underline-offset-4 hover:opacity-80 min-h-[36px]"
                >
                  {showAllInvitationOrders
                    ? `Tampilkan khusus "${selectedInvitation.title}"`
                    : `Lihat semua undangan (${orders.length})`}
                </button>
              )}
            </div>

            {displayedOrders.length === 0 ? (
              <EmptyState
                eyebrow="Riwayat Kosong"
                title="Belum ada pesanan"
                description="Pilih paket publikasi di atas saat undanganmu siap diterbitkan. Semua transaksi diverifikasi otomatis melalui Midtrans."
              />
            ) : (
              <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
                <table className="w-full text-left font-body text-sm">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Kode Pesanan</th>
                      <th className="px-4 py-3 font-medium">Paket</th>
                      {showAllInvitationOrders && (
                        <th className="px-4 py-3 font-medium">Undangan</th>
                      )}
                      <th className="px-4 py-3 font-medium text-right">Total</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Tanggal</th>
                      {midtransConfig?.configured && (
                        <th className="px-4 py-3 font-medium text-right">Aksi</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {displayedOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[var(--bg-secondary)]/50">
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {order.orderCode}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-primary)] whitespace-nowrap">
                          {order.packageName}
                        </td>
                        {showAllInvitationOrders && (
                          <td className="px-4 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                            {(order.invitationId && invitationTitleById.get(order.invitationId)) ||
                              "—"}
                          </td>
                        )}
                        <td className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {formatIdr(order.finalAmountIdr)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusText
                            tone={ORDER_STATUS_TONE[order.status]}
                            label={ORDER_STATUS_LABELS[order.status]}
                          />
                        </td>
                        <td className="px-4 py-3 text-right text-xs tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString("id-ID")}
                        </td>
                        {midtransConfig?.configured && (
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {order.status === "pending" ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={
                                    syncingOrderId === order.id || payingOrderId === order.id
                                  }
                                  onClick={() => void handleSyncOrderStatus(order)}
                                  className="btn-editorial-sm min-h-[38px] whitespace-nowrap"
                                >
                                  {syncingOrderId === order.id ? "Memeriksa..." : "Cek Status"}
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    payingOrderId === order.id || syncingOrderId === order.id
                                  }
                                  onClick={() => void handlePayWithMidtrans(order)}
                                  className="btn-editorial-sm min-h-[38px] whitespace-nowrap"
                                >
                                  {payingOrderId === order.id ? "Membuka..." : "Bayar Sekarang"}
                                </button>
                              </div>
                            ) : (
                              <span className="font-body text-xs text-[var(--text-tertiary)]">
                                —
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <details className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 h-fit">
            <summary className="cursor-pointer list-none flex items-center gap-2 font-display text-lg text-[var(--text-primary)] min-h-[40px]">
              <Globe size={15} className="text-[var(--accent)] shrink-0" />
              <span>Cek Alamat Domain Sendiri</span>
            </summary>
            <div className="pt-4 space-y-3">
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Opsional: periksa apakah format domain pribadi Anda valid sebelum memesan add-on
                Custom Domain.
              </p>
              <form onSubmit={handleValidateDomain} className="space-y-3">
                <input
                  type="text"
                  value={domainDraft}
                  onChange={(e) => setDomainDraft(e.target.value)}
                  placeholder="mis. nadia-dimas.id"
                  className="input-editorial"
                />
                <button type="submit" className="btn-editorial min-h-[44px] whitespace-nowrap">
                  Periksa Format Domain
                </button>
              </form>
              {domainCheck && (
                <p
                  className={`font-body text-xs ${
                    domainCheck.ok ? "text-emerald-800" : "text-red-700"
                  }`}
                >
                  {domainCheck.text}
                </p>
              )}
            </div>
          </details>
        </section>
      </main>

      {/* 7. PRE-CHECKOUT CONFIRMATION MODAL */}
      <ConfirmDialog
        open={confirmPkg !== null}
        title={confirmPkg ? `Konfirmasi Pesanan ${confirmPkg.name}` : "Konfirmasi Pesanan"}
        description="Periksa kembali detail pesanan undangan di bawah sebelum melanjutkan pembayaran."
        confirmLabel={
          midtransConfig?.configured ? "Lanjutkan ke Pembayaran" : "Buat Pesanan"
        }
        cancelLabel="Batal"
        busy={confirmPkg !== null && creatingCode === confirmPkg.code}
        onCancel={() => setConfirmPkg(null)}
        onConfirm={() => {
          const target = confirmPkg;
          setConfirmPkg(null);
          if (target) void handleOrder(target);
        }}
      >
        {confirmPkg && (
          <div className="space-y-4">
            <dl className="divide-y divide-[var(--border-subtle)] border border-[var(--border)] bg-[var(--bg-primary)] px-4 font-body text-xs">
              <div className="py-2.5 flex items-start justify-between gap-4">
                <dt className="text-[var(--text-tertiary)] shrink-0">Nama Undangan</dt>
                <dd className="text-[var(--text-primary)] font-medium text-right">
                  {selectedInvitation ? `${selectedInvitation.title} (/i/${selectedInvitation.slug})` : "—"}
                </dd>
              </div>
              <div className="py-2.5 flex items-start justify-between gap-4">
                <dt className="text-[var(--text-tertiary)] shrink-0">Paket / Layanan</dt>
                <dd className="text-[var(--text-primary)] font-medium text-right">
                  {confirmPkg.name}
                  {confirmPkg.code === "premium" && customerSummary?.packageTier === "basic"
                    ? " (Upgrade dari Basic)"
                    : ""}
                </dd>
              </div>
              <div className="py-2.5 flex items-start justify-between gap-4">
                <dt className="text-[var(--text-tertiary)] shrink-0">Masa Aktif</dt>
                <dd className="text-[var(--text-primary)] text-right">
                  {getValidityHeadlineForPackage(confirmPkg)}
                </dd>
              </div>
              <div className="py-2.5 flex items-start justify-between gap-4">
                <dt className="text-[var(--text-tertiary)] shrink-0">Add-on Opsional</dt>
                <dd className="text-[var(--text-primary)] text-right">
                  {confirmPkg.code === "addon-custom-domain"
                    ? "Custom Domain (1 tahun)"
                    : customerSummary?.hasCustomDomainAddon
                      ? "Custom Domain sudah aktif"
                      : "Tidak ada"}
                </dd>
              </div>
              <div className="py-2.5 flex items-start justify-between gap-4">
                <dt className="text-[var(--text-tertiary)] shrink-0">Total Pembayaran</dt>
                <dd className="font-display text-xl tabular-nums text-[var(--text-primary)] text-right">
                  {formatIdr(confirmPkg.priceIdr)}
                </dd>
              </div>
              <div className="py-2.5 flex items-start justify-between gap-4">
                <dt className="text-[var(--text-tertiary)] shrink-0">Metode Pembayaran</dt>
                <dd className="text-[var(--text-primary)] text-right">
                  {midtransConfig?.configured
                    ? "Midtrans (QRIS, Virtual Account, Kartu, E-Wallet)"
                    : "Pesanan tercatat di akun"}
                </dd>
              </div>
            </dl>
            <p className="font-body text-[11px] text-[var(--text-tertiary)] leading-relaxed">
              Setelah pembayaran terkonfirmasi, undangan tetap bebas diedit dan diganti desainnya
              selama masa aktif tanpa biaya tambahan.
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
