"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogOut, RefreshCw } from "lucide-react";
import {
  formatIdr,
  getBillingCycleLabel,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import type {
  OrderRecord,
  PlatformAdminOverview,
} from "@/src/modules/billing/supabase-billing";
import { getErrorMessage } from "@/src/lib/errors";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  PaginationBar,
  StatusText,
  type StatusTone,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import {
  ATELIER_ASSETS,
  AtelierCornerOrnament,
} from "@/src/components/atelier/AtelierOrnaments";
import { ResellerAdminTab } from "./ResellerAdminTab";
import { ReconciliationAdminTab } from "./ReconciliationAdminTab";
import { MusicLibraryAdminTab } from "./MusicLibraryAdminTab";

const PAGE_SIZE = 15;

const ORDER_TONE: Record<OrderRecord["status"], StatusTone> = {
  pending: "warning",
  paid: "success",
  expired: "neutral",
  failed: "error",
  refunded: "info",
};

interface PendingConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  run: () => Promise<void>;
}

interface PlatformAdminClientProps {
  initialOverview: PlatformAdminOverview;
  adminEmail: string;
}

const ORDER_STATUS_LABELS: Record<OrderRecord["status"], string> = {
  pending: "Menunggu",
  paid: "Lunas",
  expired: "Kedaluwarsa",
  failed: "Gagal",
  refunded: "Refund",
};

const INVITATION_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Terbit",
  archived: "Diarsipkan",
  suspended: "Ditangguhkan",
};

const ADMIN_TABS = [
  { key: "orders", label: "Pesanan" },
  { key: "resellers", label: "Reseller & Poin" },
  { key: "packages", label: "Paket & Harga" },
  { key: "invitations", label: "Undangan" },
  { key: "workspaces", label: "Akun & Studio" },
  { key: "customers", label: "Pengguna" },
  { key: "entitlements", label: "Hak Akses" },
  { key: "music", label: "Koleksi Musik" },
  { key: "audit", label: "Log Audit" },
  { key: "reconciliation", label: "Rekonsiliasi" },
] as const;

export function PlatformAdminClient({
  initialOverview,
  adminEmail,
}: PlatformAdminClientProps) {
  const router = useRouter();
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);
  const [overview, setOverview] = useState<PlatformAdminOverview>(initialOverview);
  const [tab, setTab] = useState<
    | "orders"
    | "resellers"
    | "packages"
    | "invitations"
    | "workspaces"
    | "customers"
    | "entitlements"
    | "music"
    | "audit"
    | "reconciliation"
  >("orders");
  const [search, setSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"all" | OrderRecord["status"]>("all");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingConfirmAction | null>(null);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialOverview.packages.map((p) => [p.code, String(p.priceIdr)]))
  );
  const [compareDrafts, setCompareDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      initialOverview.packages.map((p) => [
        p.code,
        typeof p.compareAtPriceIdr === "number" && p.compareAtPriceIdr > 0
          ? String(p.compareAtPriceIdr)
          : "",
      ])
    )
  );
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const refreshOverview = async () => {
    setBusyId("refresh");
    try {
      const res = await fetch("/api/platform-admin/overview", { cache: "no-store" });
      const json = (await res.json()) as PlatformAdminOverview & { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memuat ulang data.");
      setOverview(json);
      setPriceDrafts(Object.fromEntries(json.packages.map((p) => [p.code, String(p.priceIdr)])));
      setCompareDrafts(
        Object.fromEntries(
          json.packages.map((p) => [
            p.code,
            typeof p.compareAtPriceIdr === "number" && p.compareAtPriceIdr > 0
              ? String(p.compareAtPriceIdr)
              : "",
          ])
        )
      );
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal memuat ulang data.");
      setFeedback({ kind: "err", text: msg });
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error("Gagal mengakhiri sesi.");
      toast.success("Anda telah keluar dari Konsol Platform Admin.");
      router.replace("/login");
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal keluar dari sesi."));
      setSigningOut(false);
    }
  };

  const handleOrderAction = async (
    orderId: string,
    action: "mark_paid" | "mark_refunded" | "mark_expired"
  ) => {
    setBusyId(orderId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/platform-admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui pesanan.");
      await refreshOverview();
      setFeedback({ kind: "ok", text: "Status pesanan dan hak akses diperbarui." });
      toast.success("Status pesanan berhasil diperbarui.");
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal memperbarui pesanan.");
      setFeedback({ kind: "err", text: msg });
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePackage = async (pkg: PackageCatalogItem) => {
    const parsedPrice = Number(priceDrafts[pkg.code] ?? pkg.priceIdr);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      const msg = "Harga paket harus berupa angka >= 0.";
      setFeedback({ kind: "err", text: msg });
      toast.error(msg);
      return;
    }
    const rawCompare = (compareDrafts[pkg.code] ?? "").trim();
    const parsedCompare = rawCompare === "" ? null : Number(rawCompare);
    if (parsedCompare !== null && (!Number.isFinite(parsedCompare) || parsedCompare < 0)) {
      const msg = "Harga coret harus kosong atau angka >= 0.";
      setFeedback({ kind: "err", text: msg });
      toast.error(msg);
      return;
    }
    setBusyId(pkg.code);
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: pkg.code,
          priceIdr: Math.round(parsedPrice),
          compareAtPriceIdr: parsedCompare === null ? null : Math.round(parsedCompare),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui paket.");
      await refreshOverview();
      const msg = `Harga paket ${pkg.name} berhasil diperbarui.`;
      setFeedback({ kind: "ok", text: msg });
      toast.success(msg);
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal memperbarui paket.");
      setFeedback({ kind: "err", text: msg });
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleInvitationAction = async (
    invId: string,
    action: "suspend" | "restore_draft" | "grant_premium"
  ) => {
    setBusyId(invId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/platform-admin/invitations/${invId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal menjalankan aksi pada undangan.");
      await refreshOverview();
      const msg =
        action === "grant_premium"
          ? "Akses manual paket Premium diberikan."
          : "Status undangan berhasil diperbarui.";
      setFeedback({
        kind: "ok",
        text: msg,
      });
      toast.success(msg);
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal memperbarui undangan.");
      setFeedback({ kind: "err", text: msg });
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredOrders = overview.orders.filter((o) => {
    if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) return false;
    return (
      !query ||
      o.orderCode.toLowerCase().includes(query) ||
      o.packageName.toLowerCase().includes(query)
    );
  });
  const filteredInvitations = overview.invitations.filter(
    (i) => !query || i.slug.toLowerCase().includes(query) || i.title.toLowerCase().includes(query)
  );

  const ordersTotalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safeOrderPage = Math.min(page, ordersTotalPages);
  const pagedOrders = filteredOrders.slice(
    (safeOrderPage - 1) * PAGE_SIZE,
    safeOrderPage * PAGE_SIZE
  );

  const invTotalPages = Math.max(1, Math.ceil(filteredInvitations.length / PAGE_SIZE));
  const safeInvPage = Math.min(page, invTotalPages);
  const pagedInvitations = filteredInvitations.slice(
    (safeInvPage - 1) * PAGE_SIZE,
    safeInvPage * PAGE_SIZE
  );

  return (
    <div className="kn-workspace min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)]">
      {/* Espresso-ink heritage platform admin header */}
      <header className="relative overflow-hidden border-b border-[#e8c67c]/25 bg-[#1c1312] text-[#f9f2e7] kn-paper-grain-dark">
        <AtelierCornerOrnament
          variant="ukiran"
          position="tr"
          className="hidden sm:block w-28 opacity-20 mix-blend-screen"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-white/[0.08] border border-white/15 px-3.5 min-h-[44px] sm:min-h-[38px] font-body text-xs font-semibold text-[#e3dacb] hover:text-white hover:bg-white/[0.16] transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />
              Dashboard
            </Link>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ATELIER_ASSETS.gununganCrest}
              alt=""
              aria-hidden="true"
              className="hidden sm:block h-10 w-auto object-contain opacity-90 drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)] shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-[#e8c67c] leading-none mb-0.5">
                Operasional · Arsip KalaNikah
              </p>
              <h1 className="font-display text-2xl font-medium truncate text-[#f9f2e7] leading-tight">
                Konsol Platform Admin
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-body text-xs text-[#c7b6a4] hidden md:inline">
              {adminEmail}
            </span>
            <button
              type="button"
              disabled={busyId === "refresh"}
              onClick={() => void refreshOverview()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-white/20 bg-white/10 px-4 py-2 min-h-[44px] sm:min-h-[38px] font-body text-xs font-semibold text-[#f9f2e7] hover:bg-white/20 disabled:opacity-50 transition-colors"
            >
              <RefreshCw
                size={12}
                aria-hidden="true"
                className={busyId === "refresh" ? "animate-spin" : ""}
              />
              Muat Ulang
            </button>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[var(--surface-ink-border)] px-3.5 py-2 min-h-[44px] sm:min-h-[40px] font-body text-xs text-[var(--surface-ink-fg)] hover:border-[var(--surface-ink-muted)] disabled:opacity-50 transition-colors"
            >
              <LogOut size={12} aria-hidden="true" />
              {signingOut ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {!overview.schemaReady && (
          <InlineFeedback
            kind="info"
            message="Skema billing (migrasi 022) belum dijalankan pada database. Data paket menampilkan katalog bawaan."
          />
        )}

        {feedback && (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        )}

        <section className="grid grid-cols-2 lg:grid-cols-5 border-y border-[var(--border)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          <div className="py-5 lg:px-5 first:lg:pl-0 space-y-1">
            <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Total Undangan</p>
            <p className="font-display text-3xl sm:text-4xl font-normal tabular-nums">
              {overview.stats.totalInvitations}
            </p>
          </div>
          <div className="py-5 lg:px-5 space-y-1">
            <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Undangan Terbit</p>
            <p className="font-display text-3xl sm:text-4xl font-normal tabular-nums">
              {overview.stats.publishedInvitations}
            </p>
          </div>
          <div className="py-5 lg:px-5 space-y-1">
            <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Total Pesanan</p>
            <p className="font-display text-3xl sm:text-4xl font-normal tabular-nums">
              {overview.stats.totalOrders}
            </p>
          </div>
          <div className="py-5 lg:px-5 space-y-1">
            <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Menunggu Verifikasi</p>
            <p className="font-display text-3xl sm:text-4xl font-normal tabular-nums">
              {overview.stats.pendingOrders}
            </p>
          </div>
          <div className="py-5 lg:px-5 last:lg:pr-0 space-y-1 col-span-2 lg:col-span-1">
            <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Pendapatan Lunas</p>
            <p className="font-display text-2xl sm:text-3xl font-normal tabular-nums pt-0.5">
              {formatIdr(overview.stats.paidRevenueIdr)}
            </p>
          </div>
        </section>

        <div className="space-y-4">
          <nav
            aria-label="Navigasi Platform Admin"
            className="flex items-center gap-5 sm:gap-6 border-b border-[var(--border)] overflow-x-auto no-scrollbar"
          >
            {ADMIN_TABS.map((item) => {
              const count =
                item.key === "orders"
                  ? overview.orders.length
                  : item.key === "packages"
                    ? overview.packages.length
                    : item.key === "invitations"
                      ? overview.invitations.length
                      : item.key === "workspaces"
                        ? overview.workspaces.length
                        : item.key === "customers"
                          ? overview.customers.length
                          : item.key === "entitlements"
                            ? overview.entitlements.length
                            : item.key === "audit"
                              ? overview.auditLogs.length
                              : undefined;
              const isActive = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    setTab(item.key);
                    setPage(1);
                  }}
                  className={`whitespace-nowrap shrink-0 pb-3.5 min-h-[44px] inline-flex items-end gap-1.5 font-body text-sm border-b-2 transition-colors ${
                    isActive
                      ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                      : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof count === "number" ? (
                    <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {(tab === "orders" || tab === "invitations") && (
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              {tab === "orders" && (
                <select
                  aria-label="Filter status pesanan"
                  value={orderStatusFilter}
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value as "all" | OrderRecord["status"]);
                    setPage(1);
                  }}
                  className="input-box !w-auto min-w-[150px] min-h-[44px]"
                >
                  <option value="all">Semua Status</option>
                  <option value="pending">Menunggu</option>
                  <option value="paid">Lunas</option>
                  <option value="expired">Kedaluwarsa</option>
                  <option value="refunded">Refund</option>
                  <option value="failed">Gagal</option>
                </select>
              )}
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari kode pesanan, judul, atau tautan..."
                className="input-box flex-1 sm:w-72 min-h-[44px]"
              />
            </div>
          )}
        </div>

        {tab === "resellers" && <ResellerAdminTab />}
        {tab === "music" && <MusicLibraryAdminTab />}
        {tab === "reconciliation" && <ReconciliationAdminTab />}

        {tab === "orders" && (
          <section className="space-y-4">
            {filteredOrders.length === 0 ? (
              <EmptyState
                eyebrow="Pesanan"
                title="Belum ada pesanan yang cocok"
                description="Ubah filter status atau kata kunci pencarian untuk melihat pesanan lain."
              />
            ) : (
              <>
                <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
                  <table className="w-full text-left font-body text-sm">
                    <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Kode</th>
                        <th className="px-4 py-3 font-medium">Paket</th>
                        <th className="px-4 py-3 font-medium text-right">Nominal</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Catatan</th>
                        <th className="px-4 py-3 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {pagedOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-[var(--bg-secondary)]/40">
                          <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                            {order.orderCode}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">{order.packageName}</td>
                          <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                            {formatIdr(order.finalAmountIdr)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusText
                              tone={ORDER_TONE[order.status]}
                              label={ORDER_STATUS_LABELS[order.status]}
                            />
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--text-tertiary)] max-w-[200px] truncate">
                            {order.paymentNote || "-"}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            {order.status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyId === order.id}
                                  onClick={() =>
                                    setConfirmAction({
                                      title: `Verifikasi lunas ${order.orderCode}?`,
                                      description: `Tindakan ini menandai pesanan ${order.packageName} sebesar ${formatIdr(order.finalAmountIdr)} sebagai Lunas dan langsung mengaktifkan hak akses ke akun pelanggan.`,
                                      confirmLabel: "Verifikasi Lunas",
                                      run: () => handleOrderAction(order.id, "mark_paid"),
                                    })
                                  }
                                  className="btn-editorial-sm !min-h-[44px] sm:!min-h-[32px] !py-1 !px-2.5 text-[var(--status-success)] border-[var(--status-success-border)]"
                                >
                                  Verifikasi Lunas
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === order.id}
                                  onClick={() =>
                                    setConfirmAction({
                                      title: `Tandai kedaluwarsa ${order.orderCode}?`,
                                      description:
                                        "Pesanan akan ditutup sebagai kedaluwarsa tanpa mengaktifkan hak akses apa pun.",
                                      confirmLabel: "Tandai Kedaluwarsa",
                                      destructive: true,
                                      run: () => handleOrderAction(order.id, "mark_expired"),
                                    })
                                  }
                                  className="btn-editorial-sm !min-h-[44px] sm:!min-h-[32px] !py-1 !px-2.5"
                                >
                                  Kedaluwarsa
                                </button>
                              </>
                            )}
                            {order.status === "paid" && (
                              <button
                                type="button"
                                disabled={busyId === order.id}
                                onClick={() =>
                                  setConfirmAction({
                                    title: `Refund pesanan ${order.orderCode}?`,
                                    description: `Pesanan ${order.packageName} (${formatIdr(order.finalAmountIdr)}) akan ditandai Refund dan dicatat pada log audit.`,
                                    confirmLabel: "Ya, Tandai Refund",
                                    destructive: true,
                                    run: () => handleOrderAction(order.id, "mark_refunded"),
                                  })
                                }
                                className="btn-editorial-danger !min-h-[44px] sm:!min-h-[32px] !py-1 !px-2.5"
                              >
                                Refund
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={safeOrderPage}
                  totalPages={ordersTotalPages}
                  totalItems={filteredOrders.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  itemLabel="pesanan"
                />
              </>
            )}
          </section>
        )}

        {tab === "packages" && (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            <table className="w-full text-left font-body text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-normal">Kode</th>
                  <th className="px-4 py-3 font-normal">Nama Paket</th>
                  <th className="px-4 py-3 font-normal">Jenis</th>
                  <th className="px-4 py-3 font-normal text-right">Harga Coret (IDR)</th>
                  <th className="px-4 py-3 font-normal text-right">Harga (IDR)</th>
                  <th className="px-4 py-3 font-normal text-right">Simpan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {overview.packages.map((pkg) => (
                  <tr key={pkg.code}>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{pkg.code}</td>
                    <td className="px-4 py-3">
                      <p className="text-[var(--text-primary)]">{pkg.name}</p>
                      <p className="text-xs text-[var(--text-tertiary)]">
                        {getBillingCycleLabel(pkg.billingCycle)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {pkg.kind === "addon" ? "Layanan Tambahan" : "Paket Utama"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min={0}
                        placeholder="Opsional"
                        value={compareDrafts[pkg.code] ?? ""}
                        onChange={(e) =>
                          setCompareDrafts((prev) => ({ ...prev, [pkg.code]: e.target.value }))
                        }
                        className="input-editorial !w-36 ml-auto text-right tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min={0}
                        value={priceDrafts[pkg.code] ?? String(pkg.priceIdr)}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({ ...prev, [pkg.code]: e.target.value }))
                        }
                        className="input-editorial !w-36 ml-auto text-right tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyId === pkg.code || !overview.schemaReady}
                        onClick={() => void handleSavePackage(pkg)}
                        className="border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:opacity-40"
                      >
                        {busyId === pkg.code ? "Menyimpan..." : "Simpan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === "invitations" && (
          <section className="space-y-4">
            {filteredInvitations.length === 0 ? (
              <EmptyState
                eyebrow="Undangan"
                title="Tidak ada undangan ditemukan"
                description="Coba ubah kata kunci pencarian untuk menampilkan daftar undangan pelanggan lain."
              />
            ) : (
              <>
                <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
                  <table className="w-full text-left font-body text-sm">
                    <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Undangan</th>
                        <th className="px-4 py-3 font-medium">Tautan</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {pagedInvitations.map((inv) => (
                        <tr key={inv.id} className="hover:bg-[var(--bg-secondary)]/40">
                          <td className="px-4 py-3 text-[var(--text-primary)]">
                            {inv.title}
                            {inv.isLegacyRoot && (
                              <span className="text-xs text-[var(--text-tertiary)]">
                                {" "}
                                · Root Produksi
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                            /i/{inv.slug}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusText
                              tone={
                                inv.status === "published"
                                  ? "success"
                                  : inv.status === "suspended"
                                    ? "error"
                                    : "neutral"
                              }
                              label={INVITATION_STATUS_LABELS[inv.status] ?? inv.status}
                            />
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              disabled={busyId === inv.id}
                              onClick={() =>
                                setConfirmAction({
                                  title: `Beri akses Premium ke "${inv.title}"?`,
                                  description:
                                    "Akses manual ini membuka fitur Premium tanpa pesanan berbayar dan akan dicatat di log audit.",
                                  confirmLabel: "Beri Akses Premium",
                                  run: () => handleInvitationAction(inv.id, "grant_premium"),
                                })
                              }
                              className="btn-editorial-sm !min-h-[44px] sm:!min-h-[32px] !py-1 !px-2.5"
                            >
                              Beri Akses Premium
                            </button>
                            {!inv.isLegacyRoot && inv.status !== "suspended" && (
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                onClick={() =>
                                  setConfirmAction({
                                    title: `Tangguhkan "${inv.title}"?`,
                                    description: `Tautan publik /i/${inv.slug} tidak lagi dapat diakses tamu hingga dipulihkan kembali ke Draft.`,
                                    confirmLabel: "Tangguhkan Undangan",
                                    destructive: true,
                                    run: () => handleInvitationAction(inv.id, "suspend"),
                                  })
                                }
                                className="btn-editorial-danger !min-h-[44px] sm:!min-h-[32px] !py-1 !px-2.5"
                              >
                                Tangguhkan
                              </button>
                            )}
                            {inv.status === "suspended" && (
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                onClick={() =>
                                  setConfirmAction({
                                    title: `Pulihkan "${inv.title}" ke Draft?`,
                                    description:
                                      "Undangan dapat kembali disunting di akun pemiliknya, namun belum otomatis tayang ke publik.",
                                    confirmLabel: "Pulihkan Draft",
                                    run: () => handleInvitationAction(inv.id, "restore_draft"),
                                  })
                                }
                                className="btn-editorial-sm !min-h-[44px] sm:!min-h-[32px] !py-1 !px-2.5"
                              >
                                Pulihkan Draft
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={safeInvPage}
                  totalPages={invTotalPages}
                  totalItems={filteredInvitations.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  itemLabel="undangan"
                />
              </>
            )}
          </section>
        )}

        {tab === "workspaces" && (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            {overview.workspaces.length === 0 ? (
              <p className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
                Belum ada akun terdaftar.
              </p>
            ) : (
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-normal">Nama Akun / Studio</th>
                    <th className="px-4 py-3 font-normal">Tautan</th>
                    <th className="px-4 py-3 font-normal">Undangan</th>
                    <th className="px-4 py-3 font-normal">Dibuat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {overview.workspaces.map((ws) => (
                    <tr key={ws.id}>
                      <td className="px-4 py-3 text-[var(--text-primary)]">{ws.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                        {ws.slug}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                        {ws.invitationCount}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                        {new Date(ws.createdAt).toLocaleDateString("id-ID")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}

        {tab === "customers" && (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            {overview.customers.length === 0 ? (
              <p className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
                Belum ada profil pengguna terdaftar.
              </p>
            ) : (
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-normal">Nama</th>
                    <th className="px-4 py-3 font-normal">Peran Platform</th>
                    <th className="px-4 py-3 font-normal">ID</th>
                    <th className="px-4 py-3 font-normal">Bergabung</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {overview.customers.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 text-[var(--text-primary)]">
                        {c.fullName || "-"}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {c.role}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-tertiary)]">
                        {c.id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                        {new Date(c.createdAt).toLocaleDateString("id-ID")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}

        {tab === "entitlements" && (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            {overview.entitlements.length === 0 ? (
              <p className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
                Belum ada entitlement aktif tercatat.
              </p>
            ) : (
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-normal">Paket</th>
                    <th className="px-4 py-3 font-normal">Sumber</th>
                    <th className="px-4 py-3 font-normal">Status</th>
                    <th className="px-4 py-3 font-normal">Berlaku Hingga</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {overview.entitlements.map((ent) => (
                    <tr key={ent.id}>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-primary)]">
                        {ent.packageCode}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {ent.sourceType}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {ent.isActive ? "Aktif" : "Nonaktif"}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                        {ent.expiresAt
                          ? new Date(ent.expiresAt).toLocaleDateString("id-ID")
                          : "Selamanya"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}

        {tab === "audit" && (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            {overview.auditLogs.length === 0 ? (
              <p className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
                Belum ada catatan audit.
              </p>
            ) : (
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-normal">Waktu</th>
                    <th className="px-4 py-3 font-normal">Aksi</th>
                    <th className="px-4 py-3 font-normal">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {overview.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-primary)] whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {log.targetType}:{log.targetId.slice(0, 12)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}
      </main>

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel ?? "Konfirmasi"}
        destructive={confirmAction?.destructive}
        busy={busyId !== null}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          const action = confirmAction;
          setConfirmAction(null);
          if (action) void action.run();
        }}
      />
    </div>
  );
}
