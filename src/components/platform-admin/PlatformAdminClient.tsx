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
import { SectionTabs } from "@/src/components/ui/SectionTabs";
import { useToast } from "@/src/components/ui/Toast";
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
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const refreshOverview = async () => {
    setBusyId("refresh");
    try {
      const res = await fetch("/api/platform-admin/overview", { cache: "no-store" });
      const json = (await res.json()) as PlatformAdminOverview & { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memuat ulang data.");
      setOverview(json);
      setPriceDrafts(Object.fromEntries(json.packages.map((p) => [p.code, String(p.priceIdr)])));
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
    setBusyId(pkg.code);
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: pkg.code, priceIdr: Math.round(parsedPrice) }),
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
      if (!res.ok) throw new Error(json.error || "Gagal menjalankan aksi tenant.");
      await refreshOverview();
      const msg =
        action === "grant_premium"
          ? "Override paket Premium diberikan ke workspace."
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
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Visually distinct dark ink header separating platform administration from customer workspaces */}
      <header className="border-b border-[var(--admin-bar-border)] bg-[var(--admin-bar-bg)] text-[var(--admin-bar-fg)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 font-body text-xs text-[var(--admin-bar-muted)] hover:text-white transition-colors min-h-[36px]"
            >
              <ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" />
              Workspace
            </Link>
            <span aria-hidden="true" className="text-white/20">
              /
            </span>
            <h1 className="font-display text-xl md:text-2xl truncate text-white">
              Konsol Platform Admin
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-body text-xs text-[var(--admin-bar-muted)] hidden md:inline">
              {adminEmail}
            </span>
            <button
              type="button"
              disabled={busyId === "refresh"}
              onClick={() => void refreshOverview()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-white/20 px-3 py-1.5 min-h-[36px] font-body text-xs text-white hover:border-white/50 disabled:opacity-50"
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
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-white/20 px-3 py-1.5 min-h-[36px] font-body text-xs text-white hover:border-white/50 disabled:opacity-50"
            >
              <LogOut size={12} aria-hidden="true" />
              {signingOut ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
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

        <section className="grid grid-cols-2 lg:grid-cols-5 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 space-y-1">
            <p className="font-body text-xs text-[var(--text-tertiary)]">Total Undangan</p>
            <p className="font-display text-3xl tabular-nums">{overview.stats.totalInvitations}</p>
          </div>
          <div className="p-5 space-y-1">
            <p className="font-body text-xs text-[var(--text-tertiary)]">Undangan Terbit</p>
            <p className="font-display text-3xl tabular-nums">
              {overview.stats.publishedInvitations}
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="font-body text-xs text-[var(--text-tertiary)]">Total Pesanan</p>
            <p className="font-display text-3xl tabular-nums">{overview.stats.totalOrders}</p>
          </div>
          <div className="p-5 space-y-1">
            <p className="font-body text-xs text-[var(--text-tertiary)]">Menunggu Verifikasi</p>
            <p className="font-display text-3xl tabular-nums">{overview.stats.pendingOrders}</p>
          </div>
          <div className="p-5 space-y-1 col-span-2 lg:col-span-1">
            <p className="font-body text-xs text-[var(--text-tertiary)]">Pendapatan Lunas</p>
            <p className="font-display text-2xl tabular-nums pt-1">
              {formatIdr(overview.stats.paidRevenueIdr)}
            </p>
          </div>
        </section>

        <div className="space-y-2">
          <SectionTabs
            ariaLabel="Navigasi Platform Admin"
            activeKey={tab}
            onChange={(key) => {
              setTab(key);
              setPage(1);
            }}
            items={[
              { key: "orders", label: "Pesanan", count: overview.orders.length },
              { key: "resellers", label: "Reseller & Poin" },
              { key: "packages", label: "Paket & Harga", count: overview.packages.length },
              { key: "invitations", label: "Undangan", count: overview.invitations.length },
              { key: "workspaces", label: "Workspace", count: overview.workspaces.length },
              { key: "customers", label: "Pengguna", count: overview.customers.length },
              { key: "entitlements", label: "Hak Akses", count: overview.entitlements.length },
              { key: "music", label: "Music Library" },
              { key: "audit", label: "Log Audit", count: overview.auditLogs.length },
              { key: "reconciliation", label: "Rekonsiliasi" },
            ]}
          />

          {(tab === "orders" || tab === "invitations") && (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {tab === "orders" && (
                <select
                  aria-label="Filter status pesanan"
                  value={orderStatusFilter}
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value as "all" | OrderRecord["status"]);
                    setPage(1);
                  }}
                  className="input-box !w-auto min-w-[140px]"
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
                placeholder="Cari kode pesanan, judul, atau slug..."
                className="input-box flex-1 sm:w-64"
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
                            {order.paymentNote || "—"}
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
                                      description: `Tindakan ini menandai pesanan ${order.packageName} sebesar ${formatIdr(order.finalAmountIdr)} sebagai Lunas dan langsung mengaktifkan hak akses ke workspace pelanggan.`,
                                      confirmLabel: "Verifikasi Lunas",
                                      run: () => handleOrderAction(order.id, "mark_paid"),
                                    })
                                  }
                                  className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5 text-[var(--status-success)] border-[var(--status-success-border)]"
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
                                  className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5"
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
                                className="btn-editorial-danger !min-h-[32px] !py-1 !px-2.5"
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
                      {pkg.kind === "addon" ? "Add-on" : "Paket Utama"}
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
                description="Coba ubah kata kunci pencarian untuk menampilkan daftar undangan tenant lain."
              />
            ) : (
              <>
                <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
                  <table className="w-full text-left font-body text-sm">
                    <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Undangan</th>
                        <th className="px-4 py-3 font-medium">Slug</th>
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
                              label={inv.status}
                              className="capitalize"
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
                                    "Override administratif ini membuka fitur Premium tanpa pesanan berbayar dan akan dicatat di log audit.",
                                  confirmLabel: "Beri Akses Premium",
                                  run: () => handleInvitationAction(inv.id, "grant_premium"),
                                })
                              }
                              className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5"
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
                                className="btn-editorial-danger !min-h-[32px] !py-1 !px-2.5"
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
                                      "Undangan dapat kembali disunting di workspace pemiliknya, namun belum otomatis tayang ke publik.",
                                    confirmLabel: "Pulihkan Draft",
                                    run: () => handleInvitationAction(inv.id, "restore_draft"),
                                  })
                                }
                                className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5"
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
                Belum ada workspace terdaftar.
              </p>
            ) : (
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-normal">Nama Workspace</th>
                    <th className="px-4 py-3 font-normal">Slug</th>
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
                        {c.fullName || "—"}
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
