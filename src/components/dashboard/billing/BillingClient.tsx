"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Globe } from "lucide-react";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import {
  formatIdr,
  getBillingCycleLabel,
  type EntitlementsMap,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import type { OrderRecord } from "@/src/modules/billing/supabase-billing";
import { getErrorMessage } from "@/src/lib/errors";
import {
  normalizeAndValidateCustomDomain,
} from "@/src/modules/billing/custom-domain";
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

interface BillingClientProps {
  workspaceId: string;
  workspaceName: string;
  userEmail?: string;
  invitations: Array<{ id: string; title: string; slug: string }>;
  initialInvitationId?: string;
  schemaReady: boolean;
  enforcementEnabled: boolean;
  packages: PackageCatalogItem[];
  entitlements: EntitlementsMap;
  entitlementsByInvitationId?: Record<string, EntitlementsMap>;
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

const ORDER_STATUS_TONE: Record<OrderRecord["status"], StatusTone> = {
  pending: "warning",
  paid: "success",
  expired: "neutral",
  failed: "error",
  refunded: "info",
};

function summarizeFeatures(pkg: PackageCatalogItem): string[] {
  const f = pkg.entitlements;
  const rows: string[] = [];
  if (f.canPublish) rows.push("Masa aktif 12 bulan sejak publikasi berhasil");
  if (typeof f.maxGuests === "number") rows.push(`Kuota ${f.maxGuests.toLocaleString("id-ID")} tamu`);
  if (typeof f.maxStorageMb === "number") rows.push(`Penyimpanan ${f.maxStorageMb} MB`);
  if (f.canPublish) rows.push("Terbitkan undangan dengan tautan pribadi");
  if (f.backgroundMusic) rows.push("Musik latar (koleksi KalaNikah & unggah lagu sendiri)");
  if (f.syncedLyrics) rows.push("Lirik lagu berjalan");
  if (f.miniGame) rows.push("Mini Game interaktif Catch the Love");
  if (f.photoBooth) rows.push("PhotoBooth untuk tamu");
  if (f.photoWall) rows.push("Layar foto langsung di lokasi acara");
  if (f.whatsappBlast) rows.push("Kirim undangan WhatsApp terjadwal");
  if (f.removeBranding) rows.push("Tanpa label KalaNikah");
  if (f.premiumTemplates) rows.push("Akses semua desain pilihan");
  if (f.customDomain) rows.push("Alamat website sendiri");
  return rows;
}

export function BillingClient({
  workspaceId,
  workspaceName,
  userEmail,
  invitations,
  initialInvitationId,
  schemaReady,
  enforcementEnabled,
  packages,
  entitlements,
  entitlementsByInvitationId,
  initialOrders,
  midtransConfig,
}: BillingClientProps) {
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [entitlementMap, setEntitlementMap] = useState<Record<string, EntitlementsMap>>(
    entitlementsByInvitationId ?? {}
  );
  const [selectedInvitationId, setSelectedInvitationId] = useState<string>(
    initialInvitationId ?? invitations[0]?.id ?? ""
  );
  const selectedInvitation = invitations.find((i) => i.id === selectedInvitationId) ?? null;
  const activeEntitlements =
    (selectedInvitationId && entitlementMap[selectedInvitationId]) || entitlements;
  const [creatingCode, setCreatingCode] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [fallbackPayLink, setFallbackPayLink] = useState<{
    orderCode: string;
    url: string;
  } | null>(null);
  const [confirmPkg, setConfirmPkg] = useState<PackageCatalogItem | null>(null);
  const [note, setNote] = useState("");
  const [domainDraft, setDomainDraft] = useState("");
  const [domainCheck, setDomainCheck] = useState<{ ok: boolean; text: string } | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const autoSyncedOrderRef = useRef<string | null>(null);

  const plans = packages.filter((p) => p.kind === "plan");
  const addons = packages.filter((p) => p.kind === "addon");
  const pendingOrders = orders.filter((o) => o.status === "pending");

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
      // Keep current list on transient network failure.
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
      await refreshOrdersAndEntitlements(syncedOrder.invitationId ?? order.invitationId ?? undefined);

      if (syncedOrder.status === "paid") {
        setFallbackPayLink(null);
        setFeedback({
          kind: "ok",
          text: `Pembayaran ${syncedOrder.orderCode} berhasil diverifikasi (Lunas). Fitur paket kini aktif.`,
        });
      } else if (syncedOrder.status === "expired" || syncedOrder.status === "failed") {
        setFallbackPayLink(null);
        setFeedback({
          kind: "err",
          text: `Pembayaran ${syncedOrder.orderCode} berstatus ${ORDER_STATUS_LABELS[syncedOrder.status]}. Silakan buat pesanan baru jika ingin melanjutkan.`,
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
        }
      } catch {
        // Ignore background sync failure on mount; user can still click Cek Status.
      }
    })();

    return () => {
      active = false;
    };
  }, [initialOrders, midtransConfig?.configured, selectedInvitationId, workspaceId]);

  const handlePayWithMidtrans = async (order: OrderRecord) => {
    if (!midtransConfig?.configured) {
      setFeedback({
        kind: "err",
        text: "Pembayaran otomatis Midtrans belum dikonfigurasi. Pesanan Anda tetap tersimpan dan menunggu aktivasi pembayaran.",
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
        environment?: "sandbox" | "production";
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
            text: `Pembayaran untuk ${order.orderCode} tidak berhasil. Anda dapat mencoba membayar ulang dari Riwayat Pesanan.`,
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
          paymentNote: note.trim() || undefined,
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
      setOrders((prev) => [json.order!, ...prev]);
      setNote("");
      setFeedback({
        kind: "ok",
        text: `Pesanan ${json.order.orderCode} berhasil dibuat (${formatIdr(json.order.finalAmountIdr)}).`,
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

  const handleValidateDomain = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = normalizeAndValidateCustomDomain(domainDraft);
    if (!res.ok) {
      setDomainCheck({ ok: false, text: res.error });
      return;
    }
    setDomainCheck({
      ok: true,
      text: `Alamat domain siap dipakai: ${res.domain}. Tim kami akan membantu langkah verifikasi saat aktivasi.`,
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <WorkspaceHeader active="billing" workspaceName={workspaceName} userEmail={userEmail} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-12">
        {!schemaReady && (
          <InlineFeedback
            kind="info"
            message="Pemesanan paket sedang dalam mode pratinjau. Anda tetap dapat melihat pilihan paket yang tersedia."
          />
        )}

        {pendingOrders.length > 0 && (
          <InlineFeedback
            kind="warning"
            message={`Anda memiliki ${pendingOrders.length} pesanan yang menunggu konfirmasi pembayaran (${pendingOrders[0]!.orderCode}). Fitur paket akan langsung aktif setelah pembayaran terverifikasi.`}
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
              Lanjutkan pembayaran untuk pesanan{" "}
              <span className="font-mono text-[var(--text-primary)]">{fallbackPayLink.orderCode}</span>{" "}
              melalui halaman Midtrans:
            </p>
            <a
              href={fallbackPayLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-editorial-sm whitespace-nowrap"
            >
              Buka Halaman Pembayaran
            </a>
          </div>
        )}

        <section className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-1">
              <p className="eyebrow text-[var(--accent)]">
                {selectedInvitation ? `Pembayaran untuk: ${selectedInvitation.title}` : "Pembayaran"}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
                Pembayaran &amp; Status Undangan
              </h1>
              <p className="font-body text-xs text-[var(--text-tertiary)]">
                {enforcementEnabled
                  ? "Paket yang Anda pilih berlaku khusus untuk undangan di samping."
                  : "Masa pengenalan — fitur utama tersedia untuk diuji."}
              </p>
            </div>
            <div className="w-full md:w-72 shrink-0">
              <label htmlFor="billing-target-invitation" className="eyebrow block mb-1">
                Pilih Undangan
              </label>
              {invitations.length > 0 ? (
                <select
                  id="billing-target-invitation"
                  value={selectedInvitationId}
                  onChange={(e) => setSelectedInvitationId(e.target.value)}
                  className="input-editorial"
                >
                  {invitations.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.title} (/i/{inv.slug})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="font-body text-xs text-[var(--text-tertiary)] pt-1">
                  Belum ada undangan.{" "}
                  <Link href="/dashboard" className="underline text-[var(--accent)]">
                    Buat undangan dulu
                  </Link>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 border-b border-[var(--border-subtle)] pb-5">
            <div className="space-y-0.5">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Status Tayang</p>
              <p className="font-display text-2xl text-[var(--text-primary)] pt-1">
                {activeEntitlements.canPublish ? "Siap Tayang" : "Belum Tayang"}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Maks. Tamu</p>
              <p className="font-display text-3xl tabular-nums text-[var(--text-primary)]">
                {activeEntitlements.maxGuests.toLocaleString("id-ID")}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Ruang Foto &amp; Audio</p>
              <p className="font-display text-3xl tabular-nums text-[var(--text-primary)]">
                {activeEntitlements.maxStorageMb} MB
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Lirik &amp; Mini Game</p>
              <p className="font-display text-xl text-[var(--text-primary)] pt-1">
                {activeEntitlements.syncedLyrics || activeEntitlements.miniGame ? "Aktif" : "Belum Aktif"}
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">Pilih Paket</h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Seluruh fitur paket terbuka otomatis setelah pembayaran Anda terkonfirmasi.
              </p>
            </div>
            <details className="w-full sm:w-auto">
              <summary className="cursor-pointer font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] py-2">
                Tambah catatan transfer (opsional)
              </summary>
              <div className="mt-2 sm:w-72">
                <input
                  id="billing-payment-note"
                  type="text"
                  aria-label="Catatan pembayaran"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Nama pengirim / referensi transfer"
                  className="input-editorial"
                />
              </div>
            </details>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {plans.map((pkg) => (
              <article
                key={pkg.code}
                className={`border p-6 flex flex-col justify-between gap-6 ${
                  pkg.isFeatured
                    ? "border-[var(--text-primary)] bg-[var(--bg-elevated)]"
                    : "border-[var(--border)] bg-[var(--bg-primary)]"
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl text-[var(--text-primary)]">
                        {pkg.name}
                      </h3>
                      {pkg.isFeatured && (
                        <span className="font-body text-xs text-[var(--accent)]">Populer</span>
                      )}
                    </div>
                    <p className="font-body text-sm text-[var(--text-secondary)]">{pkg.tagline}</p>
                  </div>

                  <div className="border-y border-[var(--border-subtle)] py-4">
                    <p className="font-display text-3xl tabular-nums text-[var(--text-primary)]">
                      {formatIdr(pkg.priceIdr)}
                    </p>
                    <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
                      {pkg.priceIdr > 0 ? getBillingCycleLabel(pkg.billingCycle) : "Tanpa biaya"}
                    </p>
                  </div>

                  <ul className="space-y-2">
                    {summarizeFeatures(pkg).map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 font-body text-sm text-[var(--text-secondary)]"
                      >
                        <Check size={14} className="mt-1 shrink-0 text-[var(--accent)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {pkg.priceIdr > 0 ? (
                  <button
                    type="button"
                    disabled={creatingCode !== null || !schemaReady}
                    onClick={() => setConfirmPkg(pkg)}
                    className={
                      pkg.isFeatured
                        ? "btn-editorial-filled whitespace-nowrap"
                        : "btn-editorial whitespace-nowrap"
                    }
                  >
                    {creatingCode === pkg.code ? "Membuat Pesanan..." : `Pesan ${pkg.name}`}
                  </button>
                ) : (
                  <p className="font-body text-xs text-[var(--text-tertiary)] py-2">
                    Paket bawaan saat akun dibuat
                  </p>
                )}
              </article>
            ))}
          </div>

          {addons.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 pt-2">
              {addons.map((addon) => (
                <div
                  key={addon.code}
                  className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-md">
                    <h3 className="font-display text-xl text-[var(--text-primary)]">
                      {addon.name}
                    </h3>
                    <p className="font-body text-sm text-[var(--text-secondary)]">{addon.tagline}</p>
                    <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
                      {formatIdr(addon.priceIdr)} · {getBillingCycleLabel(addon.billingCycle)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={creatingCode !== null || !schemaReady}
                    onClick={() => setConfirmPkg(addon)}
                    className="btn-editorial-sm shrink-0"
                  >
                    {creatingCode === addon.code ? "Memproses..." : "Tambah Add-on"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <h2 className="font-display text-2xl text-[var(--text-primary)]">Riwayat Pesanan</h2>
            {orders.length === 0 ? (
              <EmptyState
                eyebrow="Riwayat Kosong"
                title="Belum ada pesanan"
                description="Pilih paket atau add-on di atas untuk membuat pesanan. Pesanan baru akan berstatus Menunggu Verifikasi hingga pembayaran terkonfirmasi."
              />
            ) : (
              <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
                <table className="w-full text-left font-body text-sm">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Kode Pesanan</th>
                      <th className="px-4 py-3 font-medium">Paket</th>
                      <th className="px-4 py-3 font-medium text-right">Total</th>
                      <th className="px-4 py-3 font-medium">Status Pembayaran</th>
                      <th className="px-4 py-3 font-medium text-right">Tanggal</th>
                      {midtransConfig?.configured && (
                        <th className="px-4 py-3 font-medium text-right">Aksi</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-[var(--bg-secondary)]/50">
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {order.orderCode}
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
                        <td className="px-4 py-3 text-right text-xs tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString("id-ID")}
                        </td>
                        {midtransConfig?.configured && (
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {order.status === "pending" ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={syncingOrderId === order.id || payingOrderId === order.id}
                                  onClick={() => void handleSyncOrderStatus(order)}
                                  className="btn-editorial-sm whitespace-nowrap"
                                >
                                  {syncingOrderId === order.id ? "Memeriksa..." : "Cek Status"}
                                </button>
                                <button
                                  type="button"
                                  disabled={payingOrderId === order.id || syncingOrderId === order.id}
                                  onClick={() => void handlePayWithMidtrans(order)}
                                  className="btn-editorial-sm whitespace-nowrap"
                                >
                                  {payingOrderId === order.id ? "Membuka..." : "Bayar Sekarang"}
                                </button>
                              </div>
                            ) : (
                              <span className="font-body text-xs text-[var(--text-tertiary)]">—</span>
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
            <summary className="cursor-pointer list-none flex items-center gap-2 font-display text-lg text-[var(--text-primary)]">
              <Globe size={15} className="text-[var(--accent)]" />
              <span>Pakai Alamat Website Sendiri?</span>
            </summary>
            <div className="pt-4 space-y-3">
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Cek format alamat website pribadi yang ingin Anda gunakan.
              </p>
              <form onSubmit={handleValidateDomain} className="space-y-3">
                <input
                  type="text"
                  value={domainDraft}
                  onChange={(e) => setDomainDraft(e.target.value)}
                  placeholder="mis. nadia-dimas.id"
                  className="input-editorial"
                />
                <button type="submit" className="btn-editorial whitespace-nowrap">
                  Periksa Format Alamat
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

      <ConfirmDialog
        open={confirmPkg !== null}
        title={confirmPkg ? `Buat pesanan ${confirmPkg.name}?` : "Buat pesanan?"}
        description={
          confirmPkg
            ? `Untuk undangan: ${selectedInvitation?.title ?? "—"}. Total: ${formatIdr(
                confirmPkg.priceIdr
              )} (${getBillingCycleLabel(
                confirmPkg.billingCycle
              )}). Fitur paket akan langsung terbuka setelah pembayaran Anda dikonfirmasi.`
            : ""
        }
        confirmLabel="Ya, Buat Pesanan"
        cancelLabel="Batal"
        busy={confirmPkg !== null && creatingCode === confirmPkg.code}
        onCancel={() => setConfirmPkg(null)}
        onConfirm={() => {
          const target = confirmPkg;
          setConfirmPkg(null);
          if (target) void handleOrder(target);
        }}
      />
    </div>
  );
}
