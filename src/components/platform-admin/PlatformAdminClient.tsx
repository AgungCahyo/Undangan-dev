"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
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
  const [overview, setOverview] = useState<PlatformAdminOverview>(initialOverview);
  const [tab, setTab] = useState<
    "orders" | "packages" | "invitations" | "workspaces" | "customers" | "entitlements" | "audit"
  >("orders");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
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
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memuat ulang data.") });
    } finally {
      setBusyId(null);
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
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memperbarui pesanan.") });
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePackage = async (pkg: PackageCatalogItem) => {
    const parsedPrice = Number(priceDrafts[pkg.code] ?? pkg.priceIdr);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFeedback({ kind: "err", text: "Harga paket harus berupa angka >= 0." });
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
      setFeedback({ kind: "ok", text: `Harga paket ${pkg.name} berhasil diperbarui.` });
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memperbarui paket.") });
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
      setFeedback({
        kind: "ok",
        text:
          action === "grant_premium"
            ? "Override paket Premium diberikan ke workspace."
            : "Status undangan berhasil diperbarui.",
      });
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memperbarui undangan.") });
    } finally {
      setBusyId(null);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredOrders = overview.orders.filter(
    (o) =>
      !query ||
      o.orderCode.toLowerCase().includes(query) ||
      o.packageName.toLowerCase().includes(query)
  );
  const filteredInvitations = overview.invitations.filter(
    (i) => !query || i.slug.toLowerCase().includes(query) || i.title.toLowerCase().includes(query)
  );

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 font-body text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={14} strokeWidth={1.6} />
              Dashboard
            </Link>
            <h1 className="font-display text-xl md:text-2xl truncate text-[var(--text-primary)]">
              Konsol Platform Admin
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-body text-xs text-[var(--text-tertiary)] hidden md:inline">
              {adminEmail}
            </span>
            <button
              type="button"
              disabled={busyId === "refresh"}
              onClick={() => void refreshOverview()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[var(--border)] px-3 py-1.5 font-body text-xs text-[var(--text-primary)]"
            >
              <RefreshCw size={12} className={busyId === "refresh" ? "animate-spin" : ""} />
              Muat Ulang
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {!overview.schemaReady && (
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)] p-5">
            <p className="font-body text-sm text-[var(--text-secondary)]">
              Skema billing (migrasi 022) belum dijalankan pada database. Data paket menampilkan katalog bawaan.
            </p>
          </div>
        )}

        {feedback && (
          <div
            role={feedback.kind === "err" ? "alert" : "status"}
            className={`border px-4 py-3 font-body text-sm ${
              feedback.kind === "err"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--accent)]"
            }`}
          >
            {feedback.text}
          </div>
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

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <nav className="flex items-center gap-2 overflow-x-auto">
            {(
              [
                ["orders", `Pesanan (${overview.orders.length})`],
                ["packages", `Paket & Harga (${overview.packages.length})`],
                ["invitations", `Undangan (${overview.invitations.length})`],
                ["workspaces", `Workspace (${overview.workspaces.length})`],
                ["customers", `Pengguna (${overview.customers.length})`],
                ["entitlements", `Hak Akses (${overview.entitlements.length})`],
                ["audit", `Log Audit (${overview.auditLogs.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`whitespace-nowrap shrink-0 px-4 py-2 font-body text-xs uppercase tracking-[0.14em] border ${
                  tab === key
                    ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {(tab === "orders" || tab === "invitations") && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode pesanan, judul, atau slug..."
              className="input-editorial w-full sm:w-72"
            />
          )}
        </div>

        {tab === "orders" && (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            {filteredOrders.length === 0 ? (
              <p className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
                Belum ada pesanan yang cocok.
              </p>
            ) : (
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-normal">Kode</th>
                    <th className="px-4 py-3 font-normal">Paket</th>
                    <th className="px-4 py-3 font-normal text-right">Nominal</th>
                    <th className="px-4 py-3 font-normal">Status</th>
                    <th className="px-4 py-3 font-normal">Catatan</th>
                    <th className="px-4 py-3 font-normal text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[var(--bg-secondary)]/40">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                        {order.orderCode}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{order.packageName}</td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatIdr(order.finalAmountIdr)}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {ORDER_STATUS_LABELS[order.status]}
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
                              onClick={() => void handleOrderAction(order.id, "mark_paid")}
                              className="border border-emerald-700/40 px-2.5 py-1 text-xs text-emerald-800 hover:bg-emerald-50"
                            >
                              Verifikasi Lunas
                            </button>
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={() => void handleOrderAction(order.id, "mark_expired")}
                              className="border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                            >
                              Kedaluwarsa
                            </button>
                          </>
                        )}
                        {order.status === "paid" && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => void handleOrderAction(order.id, "mark_refunded")}
                            className="border border-red-200 px-2.5 py-1 text-xs text-red-700"
                          >
                            Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            {filteredInvitations.length === 0 ? (
              <p className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
                Tidak ada undangan ditemukan.
              </p>
            ) : (
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-normal">Undangan</th>
                    <th className="px-4 py-3 font-normal">Slug</th>
                    <th className="px-4 py-3 font-normal">Status</th>
                    <th className="px-4 py-3 font-normal text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredInvitations.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[var(--bg-secondary)]/40">
                      <td className="px-4 py-3 text-[var(--text-primary)]">
                        {inv.title}
                        {inv.isLegacyRoot && (
                          <span className="text-xs text-[var(--text-tertiary)]"> · Root Produksi</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        /i/{inv.slug}
                      </td>
                      <td className="px-4 py-3 text-xs capitalize whitespace-nowrap">{inv.status}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          disabled={busyId === inv.id}
                          onClick={() => void handleInvitationAction(inv.id, "grant_premium")}
                          className="border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                        >
                          Beri Akses Premium
                        </button>
                        {!inv.isLegacyRoot && inv.status !== "suspended" && (
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() => void handleInvitationAction(inv.id, "suspend")}
                            className="border border-red-200 px-2.5 py-1 text-xs text-red-700"
                          >
                            Tangguhkan
                          </button>
                        )}
                        {inv.status === "suspended" && (
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() => void handleInvitationAction(inv.id, "restore_draft")}
                            className="border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                          >
                            Pulihkan Draft
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
    </div>
  );
}
