"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { getAllowedNextResellerOrderStatuses } from "@/src/modules/reseller/order-status";
import type {
  CustomerPaymentStatus,
  InvitationEditLinkSummary,
  ResellerCustomerRow,
  ResellerOrderRow,
  ResellerOrderStatus,
  ResellerOverviewData,
} from "@/src/modules/reseller/supabase-reseller";
import { StatusText } from "@/src/components/ui/primitives";
import { WhiteLabelSettingsPanel } from "./WhiteLabelSettingsPanel";
import { ResellerCreditsPanel } from "./ResellerCreditsPanel";

interface BusinessDashboardClientProps {
  initialData: ResellerOverviewData;
}

type DashboardTab = "customers" | "orders" | "invitations" | "credits" | "whitelabel" | "profile";

const ORDER_STATUS_LABELS: Record<ResellerOrderStatus, string> = {
  draft_order: "Pesanan Belum Lunas",
  waiting_data: "Menunggu Data",
  review: "Tinjauan",
  ready_to_publish: "Siap Publikasi",
  published: "Sudah Publik",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const PAYMENT_STATUS_LABELS: Record<CustomerPaymentStatus, string> = {
  unpaid: "Belum Lunas",
  paid: "Lunas",
  refunded: "Dikembalikan",
};

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function computeStats(data: ResellerOverviewData) {
  const paidOrders = data.orders.filter((o) => o.customerPaymentStatus === "paid");
  return {
    totalCustomers: data.customers.length,
    totalOrders: data.orders.length,
    pendingPaymentOrders: data.orders.filter(
      (o) => o.customerPaymentStatus === "unpaid" && o.orderStatus !== "cancelled"
    ).length,
    activeInvitations: data.invitations.filter((i) => i.status === "published").length,
    draftInvitations: data.invitations.filter((i) => i.status === "draft").length,
    totalRevenueIdr: paidOrders.reduce((s, o) => s + o.sellPriceIdr, 0),
    totalEstimatedMarginIdr: paidOrders.reduce((s, o) => s + o.marginIdr, 0),
  };
}

export function BusinessDashboardClient({ initialData }: BusinessDashboardClientProps) {
  const [data, setData] = useState<ResellerOverviewData>(initialData);
  const [activeTab, setActiveTab] = useState<DashboardTab>("customers");
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Customer form & search state
  const [custFullName, setCustFullName] = useState("");
  const [custPartnerName, setCustPartnerName] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custNotes, setCustNotes] = useState("");
  const [custSaving, setCustSaving] = useState(false);
  const [custSearch, setCustSearch] = useState("");
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [editCustFullName, setEditCustFullName] = useState("");
  const [editCustPartnerName, setEditCustPartnerName] = useState("");
  const [editCustEmail, setEditCustEmail] = useState("");
  const [editCustPhone, setEditCustPhone] = useState("");
  const [editCustNotes, setEditCustNotes] = useState("");
  const [editCustSaving, setEditCustSaving] = useState(false);
  const [confirmDeleteCustId, setConfirmDeleteCustId] = useState<string | null>(null);
  const [deletingCustId, setDeletingCustId] = useState<string | null>(null);

  // Order form & filter state
  const [ordCustomerId, setOrdCustomerId] = useState(initialData.customers[0]?.id ?? "");
  const [ordInvitationId, setOrdInvitationId] = useState("");
  const [ordSellPrice, setOrdSellPrice] = useState("49000");
  const [ordPlatformCost, setOrdPlatformCost] = useState("25000");
  const [ordNotes, setOrdNotes] = useState("");
  const [ordSaving, setOrdSaving] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [ordSearch, setOrdSearch] = useState("");
  const [ordStatusFilter, setOrdStatusFilter] = useState<ResellerOrderStatus | "all">("all");

  // Share edit link state
  const [linkInvitationId, setLinkInvitationId] = useState(initialData.invitations[0]?.id ?? "");
  const [linkLabel, setLinkLabel] = useState("Tautan Isi Data Pasangan");
  const [linkExpiresDays, setLinkExpiresDays] = useState("14");
  const [linkAllowMedia, setLinkAllowMedia] = useState(false);
  const [linkSaving, setLinkSaving] = useState(false);
  const [freshShareUrl, setFreshShareUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const stats = computeStats(data);
  const profile = data.workspace.businessProfile ?? {};
  const customerById = new Map(data.customers.map((c) => [c.id, c]));
  const invitationById = new Map(data.invitations.map((i) => [i.id, i]));

  const custQuery = custSearch.trim().toLowerCase();
  const filteredCustomers = custQuery
    ? data.customers.filter((c) =>
        [c.fullName, c.partnerName ?? "", c.phone ?? "", c.email ?? "", c.notes]
          .join(" ")
          .toLowerCase()
          .includes(custQuery)
      )
    : data.customers;

  const ordQuery = ordSearch.trim().toLowerCase();
  const filteredOrders = data.orders.filter((ord) => {
    if (ordStatusFilter !== "all" && ord.orderStatus !== ordStatusFilter) return false;
    if (!ordQuery) return true;
    const customer = customerById.get(ord.customerId);
    const inv = ord.invitationId ? invitationById.get(ord.invitationId) : null;
    return [
      customer?.fullName ?? "",
      customer?.partnerName ?? "",
      inv?.title ?? "",
      inv?.slug ?? "",
      ord.notes,
    ]
      .join(" ")
      .toLowerCase()
      .includes(ordQuery);
  });

  async function refreshOverview() {
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/business/overview?workspaceId=${encodeURIComponent(data.workspace.id)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const next = (await res.json()) as ResellerOverviewData;
        setData(next);
        if (!ordCustomerId && next.customers[0]) setOrdCustomerId(next.customers[0].id);
        if (!linkInvitationId && next.invitations[0]) setLinkInvitationId(next.invitations[0].id);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCreateCustomer(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (custFullName.trim().length < 2) {
      setNotice({ tone: "error", text: "Nama pelanggan minimal 2 karakter." });
      return;
    }

    setCustSaving(true);
    try {
      const res = await fetch("/api/business/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: data.workspace.id,
          fullName: custFullName.trim(),
          partnerName: custPartnerName.trim() || undefined,
          email: custEmail.trim() || "",
          phone: custPhone.trim() || undefined,
          notes: custNotes.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        customer?: ResellerCustomerRow;
      };
      if (!res.ok || !json.customer) {
        setNotice({ tone: "error", text: json.error ?? "Gagal menambahkan pelanggan." });
        return;
      }
      setData((prev) => ({ ...prev, customers: [json.customer!, ...prev.customers] }));
      if (!ordCustomerId) setOrdCustomerId(json.customer.id);
      setCustFullName("");
      setCustPartnerName("");
      setCustEmail("");
      setCustPhone("");
      setCustNotes("");
      setNotice({ tone: "ok", text: `Pelanggan "${json.customer.fullName}" berhasil ditambahkan.` });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setCustSaving(false);
    }
  }

  function startEditCustomer(c: ResellerCustomerRow) {
    setConfirmDeleteCustId(null);
    setEditingCustomerId(c.id);
    setEditCustFullName(c.fullName);
    setEditCustPartnerName(c.partnerName ?? "");
    setEditCustEmail(c.email ?? "");
    setEditCustPhone(c.phone ?? "");
    setEditCustNotes(c.notes);
  }

  async function handleUpdateCustomer(e: FormEvent, customerId: string) {
    e.preventDefault();
    setNotice(null);
    if (editCustFullName.trim().length < 2) {
      setNotice({ tone: "error", text: "Nama pelanggan minimal 2 karakter." });
      return;
    }

    setEditCustSaving(true);
    try {
      const res = await fetch("/api/business/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: data.workspace.id,
          customerId,
          fullName: editCustFullName.trim(),
          partnerName: editCustPartnerName.trim() || null,
          email: editCustEmail.trim() || null,
          phone: editCustPhone.trim() || null,
          notes: editCustNotes.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        customer?: ResellerCustomerRow;
      };
      if (!res.ok || !json.customer) {
        setNotice({ tone: "error", text: json.error ?? "Gagal memperbarui pelanggan." });
        return;
      }
      setData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === customerId ? json.customer! : c)),
      }));
      setEditingCustomerId(null);
      setNotice({ tone: "ok", text: `Data pelanggan "${json.customer.fullName}" diperbarui.` });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setEditCustSaving(false);
    }
  }

  async function handleDeleteCustomer(customerId: string) {
    setNotice(null);
    setDeletingCustId(customerId);
    try {
      const res = await fetch("/api/business/customers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: data.workspace.id, customerId }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setNotice({ tone: "error", text: json.error ?? "Gagal menghapus pelanggan." });
        return;
      }
      setData((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== customerId),
        invitations: prev.invitations.map((inv) =>
          inv.customerId === customerId ? { ...inv, customerId: null } : inv
        ),
      }));
      if (ordCustomerId === customerId) {
        const fallback = data.customers.find((c) => c.id !== customerId);
        setOrdCustomerId(fallback?.id ?? "");
      }
      setConfirmDeleteCustId(null);
      setNotice({ tone: "ok", text: "Pelanggan berhasil dihapus." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setDeletingCustId(null);
    }
  }

  async function handleCreateOrder(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (!ordCustomerId) {
      setNotice({ tone: "error", text: "Pilih pelanggan terlebih dahulu." });
      return;
    }

    const sellPriceIdr = Math.max(0, Math.round(Number(ordSellPrice) || 0));
    const platformCostIdr = Math.max(0, Math.round(Number(ordPlatformCost) || 0));
    setOrdSaving(true);
    try {
      const res = await fetch("/api/business/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: data.workspace.id,
          customerId: ordCustomerId,
          invitationId: ordInvitationId || null,
          sellPriceIdr,
          platformCostIdr,
          notes: ordNotes.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        order?: ResellerOrderRow;
      };
      if (!res.ok || !json.order) {
        setNotice({ tone: "error", text: json.error ?? "Gagal mencatat pesanan." });
        return;
      }
      const createdOrder = json.order;
      setData((prev) => ({
        ...prev,
        orders: [createdOrder, ...prev.orders],
        invitations: createdOrder.invitationId
          ? prev.invitations.map((inv) =>
              inv.id === createdOrder.invitationId
                ? { ...inv, customerId: createdOrder.customerId }
                : inv
            )
          : prev.invitations,
      }));
      setOrdNotes("");
      setOrdInvitationId("");
      setNotice({ tone: "ok", text: "Pesanan reseller berhasil dicatat." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setOrdSaving(false);
    }
  }

  async function handleUpdateOrder(
    orderId: string,
    patch: {
      orderStatus?: ResellerOrderStatus;
      customerPaymentStatus?: CustomerPaymentStatus;
      invitationId?: string | null;
    }
  ) {
    setNotice(null);
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch("/api/business/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: data.workspace.id,
          orderId,
          ...patch,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        order?: ResellerOrderRow;
      };
      if (!res.ok || !json.order) {
        setNotice({ tone: "error", text: json.error ?? "Gagal memperbarui pesanan." });
        return;
      }
      const nextOrder = json.order;
      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? nextOrder : o)),
        invitations: nextOrder.invitationId
          ? prev.invitations.map((inv) =>
              inv.id === nextOrder.invitationId
                ? { ...inv, customerId: nextOrder.customerId }
                : inv
            )
          : prev.invitations,
      }));
      setNotice({ tone: "ok", text: "Status pesanan diperbarui." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleCreateEditLink(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    setFreshShareUrl(null);
    if (!linkInvitationId) {
      setNotice({ tone: "error", text: "Pilih undangan tujuan terlebih dahulu." });
      return;
    }

    setLinkSaving(true);
    try {
      const res = await fetch("/api/business/edit-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: data.workspace.id,
          invitationId: linkInvitationId,
          label: linkLabel.trim() || "Tautan Isi Data Pasangan",
          expiresInDays: Math.min(90, Math.max(1, Math.round(Number(linkExpiresDays) || 14))),
          allowMedia: linkAllowMedia,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        link?: InvitationEditLinkSummary;
        sharePath?: string;
      };
      if (!res.ok || !json.link || !json.sharePath) {
        setNotice({ tone: "error", text: json.error ?? "Gagal membuat tautan isi data." });
        return;
      }
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setFreshShareUrl(`${origin}${json.sharePath}`);
      setData((prev) => ({ ...prev, editLinks: [json.link!, ...prev.editLinks] }));
      setNotice({
        tone: "ok",
        text: "Tautan isi data berhasil dibuat. Salin URL sekarang karena hanya ditampilkan sekali.",
      });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setLinkSaving(false);
    }
  }

  async function handleRevokeLink(linkId: string) {
    setNotice(null);
    setRevokingId(linkId);
    try {
      const res = await fetch("/api/business/edit-links", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: data.workspace.id,
          linkId,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setNotice({ tone: "error", text: json.error ?? "Gagal mencabut tautan." });
        return;
      }
      const nowIso = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        editLinks: prev.editLinks.map((l) =>
          l.id === linkId ? { ...l, active: false, revokedAt: nowIso } : l
        ),
      }));
      setConfirmRevokeId(null);
      setNotice({ tone: "ok", text: "Tautan isi data berhasil dicabut." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setRevokingId(null);
    }
  }

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 2000);
    } catch {
      setNotice({ tone: "error", text: "Gagal menyalin tautan otomatis. Silakan salin manual." });
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="space-y-1.5">
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            <span className="uppercase tracking-[0.16em] text-[var(--accent)]">
              Kelola Layanan Klien
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {data.workspace.tenantType === "whitelabel"
                ? "Merek & Domain Sendiri"
                : data.workspace.tenantType === "reseller"
                  ? "Mitra"
                  : "Akun Pribadi"}
            </span>
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
            {data.workspace.name || "Layanan Klien"}
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Kelola klien, pesanan undangan, perkiraan keuntungan, dan link isi data klien.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshOverview}
          disabled={refreshing}
          className="btn-editorial-sm inline-flex items-center gap-1.5 min-h-[40px] self-start md:self-auto"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
          Muat Ulang
        </button>
      </div>

      {/* Onboarding / Migration notices */}
      {!data.schemaReady ? (
        <div className="border border-amber-300 bg-amber-50 p-5 font-body text-sm text-amber-900 space-y-1.5">
          <p className="font-medium">Skema database reseller belum tersedia.</p>
          <p>
            Jalankan migrasi <code className="font-mono text-xs">027_reseller_system.sql</code> di
            Supabase untuk mengaktifkan tabel pelanggan, pesanan reseller, dan tautan pengisian
            data.
          </p>
        </div>
      ) : null}

      {data.workspace.tenantType === "personal" ? (
        <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-body text-xs uppercase tracking-[0.14em] text-[var(--accent)]">
              Belum Diaktifkan
            </p>
            <p className="font-body text-sm text-[var(--text-primary)]">
              Akun Anda saat ini masih untuk penggunaan pribadi. Lengkapi profil usaha untuk mulai
              mengelola undangan klien tanpa mengubah undangan yang sudah ada.
            </p>
          </div>
          <Link
            href="/business/onboarding"
            className="btn-editorial-filled inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 !w-auto !py-2.5 !px-5 min-h-[44px]"
          >
            Aktifkan Akun Mitra
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {/* Summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y lg:divide-y-0 divide-x divide-[var(--border-subtle)]">
        <div className="p-5 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
            Pelanggan
          </p>
          <p className="font-display text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {stats.totalCustomers}
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            {stats.pendingPaymentOrders} pesanan belum lunas
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
            Undangan
          </p>
          <p className="font-display text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {data.invitations.length}
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            {stats.activeInvitations} publik · {stats.draftInvitations} draft
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
            Pendapatan Tercatat
          </p>
          <p className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {formatRupiah(stats.totalRevenueIdr)}
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">Dari pesanan lunas</p>
        </div>
        <div className="p-5 space-y-1">
          <p className="font-body text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
            Estimasi Margin
          </p>
          <p className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {formatRupiah(stats.totalEstimatedMarginIdr)}
          </p>
          <p className="font-body text-xs text-[var(--text-secondary)]">Harga jual - biaya catat</p>
        </div>
      </div>

      {/* Inline feedback banner */}
      {notice ? (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`border px-4 py-3 font-body text-sm flex items-center justify-between gap-3 ${
            notice.tone === "error"
              ? "border-red-300 bg-red-50 text-red-800"
              : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-body text-xs uppercase tracking-[0.1em] underline shrink-0"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Menu Dashboard Reseller"
        className="flex flex-wrap border-b border-[var(--border)] gap-0"
      >
        {(
          [
            { key: "customers", label: `Pelanggan (${data.customers.length})` },
            { key: "orders", label: `Pesanan & Margin (${data.orders.length})` },
            { key: "invitations", label: `Undangan & Share Link (${data.invitations.length})` },
            { key: "credits", label: "Kredit Prabayar" },
            { key: "whitelabel", label: "Domain & Branding" },
            { key: "profile", label: "Profil Bisnis" },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 sm:px-5 py-3 font-body text-xs uppercase tracking-[0.14em] border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB: Pelanggan */}
      {activeTab === "customers" ? (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleCreateCustomer}
            className="lg:col-span-4 border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Tambah Pelanggan
            </h2>
            <div className="space-y-1">
              <label
                htmlFor="cust-name"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Nama Lengkap Klien *
              </label>
              <input
                id="cust-name"
                type="text"
                required
                maxLength={120}
                value={custFullName}
                onChange={(e) => setCustFullName(e.target.value)}
                placeholder="Contoh: Raka Pratama"
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="cust-partner"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Nama Pasangan
              </label>
              <input
                id="cust-partner"
                type="text"
                maxLength={120}
                value={custPartnerName}
                onChange={(e) => setCustPartnerName(e.target.value)}
                placeholder="Contoh: Sinta Ayu"
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="cust-phone"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  WhatsApp / Telepon
                </label>
                <input
                  id="cust-phone"
                  type="tel"
                  maxLength={40}
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="cust-email"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Email
                </label>
                <input
                  id="cust-email"
                  type="email"
                  maxLength={120}
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  placeholder="klien@email.com"
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label
                htmlFor="cust-notes"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Catatan Internal
              </label>
              <textarea
                id="cust-notes"
                rows={2}
                maxLength={1000}
                value={custNotes}
                onChange={(e) => setCustNotes(e.target.value)}
                placeholder="Preferensi warna, deadline, dll."
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={custSaving || !data.schemaReady}
              className="btn-editorial-filled w-full inline-flex items-center justify-center gap-2 !py-2.5 disabled:opacity-60"
            >
              <Plus size={14} aria-hidden="true" />
              {custSaving ? "Menyimpan..." : "Simpan Pelanggan"}
            </button>
          </form>

          <div className="lg:col-span-8 border border-[var(--border)] bg-[var(--bg-elevated)]">
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Daftar Pelanggan
              </h2>
              {data.customers.length > 0 ? (
                <div className="relative w-full sm:w-64">
                  <Search
                    size={14}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                  />
                  <input
                    type="search"
                    value={custSearch}
                    onChange={(e) => setCustSearch(e.target.value)}
                    placeholder="Cari nama, WA, atau email..."
                    aria-label="Cari pelanggan"
                    className="w-full min-h-[38px] border border-[var(--border)] bg-[var(--bg-primary)] pl-8 pr-3 py-1.5 font-body text-xs text-[var(--text-primary)]"
                  />
                </div>
              ) : null}
            </div>
            {data.customers.length === 0 ? (
              <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
                Belum ada pelanggan tercatat. Tambahkan klien pertama Anda melalui formulir di
                samping.
              </p>
            ) : filteredCustomers.length === 0 ? (
              <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
                Tidak ada pelanggan yang cocok dengan pencarian &ldquo;{custSearch}&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredCustomers.map((c) => {
                  const isEditing = editingCustomerId === c.id;
                  const confirmingDelete = confirmDeleteCustId === c.id;
                  if (isEditing) {
                    return (
                      <form
                        key={c.id}
                        onSubmit={(e) => handleUpdateCustomer(e, c.id)}
                        className="px-6 py-4 space-y-3 bg-[var(--bg-primary)]/60"
                      >
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block font-body text-[11px] text-[var(--text-secondary)]">
                              Nama Lengkap Klien *
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={120}
                              value={editCustFullName}
                              onChange={(e) => setEditCustFullName(e.target.value)}
                              className="w-full min-h-[38px] border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block font-body text-[11px] text-[var(--text-secondary)]">
                              Nama Pasangan
                            </label>
                            <input
                              type="text"
                              maxLength={120}
                              value={editCustPartnerName}
                              onChange={(e) => setEditCustPartnerName(e.target.value)}
                              className="w-full min-h-[38px] border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block font-body text-[11px] text-[var(--text-secondary)]">
                              WhatsApp / Telepon
                            </label>
                            <input
                              type="tel"
                              maxLength={40}
                              value={editCustPhone}
                              onChange={(e) => setEditCustPhone(e.target.value)}
                              className="w-full min-h-[38px] border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block font-body text-[11px] text-[var(--text-secondary)]">
                              Email
                            </label>
                            <input
                              type="email"
                              maxLength={120}
                              value={editCustEmail}
                              onChange={(e) => setEditCustEmail(e.target.value)}
                              className="w-full min-h-[38px] border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)]"
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="block font-body text-[11px] text-[var(--text-secondary)]">
                            Catatan Internal
                          </label>
                          <textarea
                            rows={2}
                            maxLength={1000}
                            value={editCustNotes}
                            onChange={(e) => setEditCustNotes(e.target.value)}
                            className="w-full border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)]"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            disabled={editCustSaving}
                            className="min-h-[36px] border border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] px-3.5 py-1.5 font-body text-xs disabled:opacity-60"
                          >
                            {editCustSaving ? "Menyimpan..." : "Simpan Perubahan"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCustomerId(null)}
                            className="min-h-[36px] border border-[var(--border)] px-3 py-1.5 font-body text-xs text-[var(--text-secondary)]"
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    );
                  }
                  return (
                    <div
                      key={c.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-body text-sm font-medium text-[var(--text-primary)]">
                          {c.fullName}
                          {c.partnerName ? (
                            <span className="font-normal text-[var(--text-secondary)]">
                              {" "}
                              &amp; {c.partnerName}
                            </span>
                          ) : null}
                        </p>
                        <p className="font-body text-xs text-[var(--text-secondary)] break-all">
                          {[c.phone, c.email].filter(Boolean).join(" · ") || "Kontak belum diisi"}
                        </p>
                        {c.notes ? (
                          <p className="font-body text-xs text-[var(--text-tertiary)] pt-0.5">
                            {c.notes}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <span className="font-body text-[11px] text-[var(--text-tertiary)]">
                          {formatDate(c.createdAt)}
                        </span>
                        {confirmingDelete ? (
                          <>
                            <span className="font-body text-xs text-red-700">Hapus klien?</span>
                            <button
                              type="button"
                              disabled={deletingCustId === c.id}
                              onClick={() => handleDeleteCustomer(c.id)}
                              className="min-h-[34px] border border-red-700 bg-red-700 text-white px-2.5 py-1 font-body text-xs"
                            >
                              {deletingCustId === c.id ? "Menghapus..." : "Ya"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCustId(null)}
                              className="min-h-[34px] border border-[var(--border)] px-2.5 py-1 font-body text-xs text-[var(--text-secondary)]"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditCustomer(c)}
                              aria-label={`Edit ${c.fullName}`}
                              className="min-h-[34px] px-2 inline-flex items-center gap-1 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              <Pencil size={12} aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCustomerId(null);
                                setConfirmDeleteCustId(c.id);
                              }}
                              aria-label={`Hapus ${c.fullName}`}
                              className="min-h-[34px] px-2 inline-flex items-center gap-1 font-body text-xs text-red-700 hover:underline"
                            >
                              <Trash2 size={12} aria-hidden="true" />
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* TAB: Pesanan & Margin */}
      {activeTab === "orders" ? (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleCreateOrder}
            className="lg:col-span-4 border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Catat Pesanan
            </h2>
            <div className="space-y-1">
              <label
                htmlFor="ord-customer"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Pelanggan *
              </label>
              <select
                id="ord-customer"
                required
                value={ordCustomerId}
                onChange={(e) => setOrdCustomerId(e.target.value)}
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
              >
                <option value="">-- Pilih pelanggan --</option>
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                    {c.partnerName ? ` & ${c.partnerName}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ord-invitation"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Tautkan ke Undangan (Opsional)
              </label>
              <select
                id="ord-invitation"
                value={ordInvitationId}
                onChange={(e) => setOrdInvitationId(e.target.value)}
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
              >
                <option value="">-- Belum ditautkan --</option>
                {data.invitations.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.title} ({inv.slug})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="ord-sell"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Harga Jual ke Klien (Rp)
                </label>
                <input
                  id="ord-sell"
                  type="number"
                  min={0}
                  step={1000}
                  value={ordSellPrice}
                  onChange={(e) => setOrdSellPrice(e.target.value)}
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="ord-cost"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Biaya Platform / Modal (Rp)
                </label>
                <input
                  id="ord-cost"
                  type="number"
                  min={0}
                  step={1000}
                  value={ordPlatformCost}
                  onChange={(e) => setOrdPlatformCost(e.target.value)}
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ord-notes"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Catatan Pesanan
              </label>
              <textarea
                id="ord-notes"
                rows={2}
                maxLength={1000}
                value={ordNotes}
                onChange={(e) => setOrdNotes(e.target.value)}
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
              />
            </div>

            <button
              type="submit"
              disabled={ordSaving || !data.schemaReady || data.customers.length === 0}
              className="btn-editorial-filled w-full inline-flex items-center justify-center gap-2 !py-2.5 disabled:opacity-60"
            >
              <Plus size={14} aria-hidden="true" />
              {ordSaving ? "Menyimpan..." : "Simpan Pesanan"}
            </button>
            <p className="font-body text-[11px] text-[var(--text-tertiary)] leading-relaxed">
              Pencatatan ini terpisah dari tagihan publikasi platform. Margin dihitung otomatis di
              server.
            </p>
          </form>

          <div className="lg:col-span-8 border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Riwayat Pesanan Klien
              </h2>
              {data.orders.length > 0 ? (
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-48">
                    <Search
                      size={14}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                    />
                    <input
                      type="search"
                      value={ordSearch}
                      onChange={(e) => setOrdSearch(e.target.value)}
                      placeholder="Cari klien / undangan..."
                      aria-label="Cari pesanan"
                      className="w-full min-h-[38px] border border-[var(--border)] bg-[var(--bg-primary)] pl-8 pr-2.5 py-1.5 font-body text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  <select
                    value={ordStatusFilter}
                    onChange={(e) =>
                      setOrdStatusFilter(e.target.value as ResellerOrderStatus | "all")
                    }
                    aria-label="Filter status pesanan"
                    className="min-h-[38px] border border-[var(--border)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)]"
                  >
                    <option value="all">Semua status</option>
                    {(Object.keys(ORDER_STATUS_LABELS) as ResellerOrderStatus[]).map((status) => (
                      <option key={status} value={status}>
                        {ORDER_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
            {data.orders.length === 0 ? (
              <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
                Belum ada pesanan reseller tercatat.
              </p>
            ) : filteredOrders.length === 0 ? (
              <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
                Tidak ada pesanan yang sesuai dengan filter saat ini.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredOrders.map((ord) => {
                  const customer = customerById.get(ord.customerId);
                  const inv = ord.invitationId ? invitationById.get(ord.invitationId) : null;
                  const busy = updatingOrderId === ord.id;
                  const availableStatuses: ResellerOrderStatus[] = [
                    ord.orderStatus,
                    ...getAllowedNextResellerOrderStatuses(ord.orderStatus),
                  ];
                  return (
                    <div key={ord.id} className="p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="font-body text-sm font-medium text-[var(--text-primary)]">
                            {customer ? customer.fullName : "Pelanggan"}
                            {inv ? (
                              <span className="font-normal text-[var(--text-secondary)]">
                                {" "}
                                · {inv.title}
                              </span>
                            ) : null}
                          </p>
                          <p className="font-body text-xs text-[var(--text-tertiary)]">
                            Dicatat {formatDate(ord.createdAt)}
                            {ord.notes ? ` · ${ord.notes}` : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 font-body text-xs">
                          <StatusText
                            tone={ord.orderStatus === "cancelled" ? "error" : ord.orderStatus === "completed" || ord.orderStatus === "published" ? "success" : "neutral"}
                            label={ORDER_STATUS_LABELS[ord.orderStatus]}
                            showIcon={false}
                          />
                          <span aria-hidden="true" className="text-[var(--border)]">
                            ·
                          </span>
                          <StatusText
                            tone={
                              ord.customerPaymentStatus === "paid"
                                ? "success"
                                : ord.customerPaymentStatus === "refunded"
                                  ? "info"
                                  : "warning"
                            }
                            label={PAYMENT_STATUS_LABELS[ord.customerPaymentStatus]}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 border-y border-[var(--border-subtle)] py-3 font-body text-xs">
                        <div>
                          <p className="text-[var(--text-tertiary)] uppercase tracking-[0.08em]">
                            Harga Jual
                          </p>
                          <p className="text-sm text-[var(--text-primary)] tabular-nums mt-0.5">
                            {formatRupiah(ord.sellPriceIdr)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--text-tertiary)] uppercase tracking-[0.08em]">
                            Biaya Platform
                          </p>
                          <p className="text-sm text-[var(--text-primary)] tabular-nums mt-0.5">
                            {formatRupiah(ord.platformCostIdr)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--text-tertiary)] uppercase tracking-[0.08em]">
                            Margin
                          </p>
                          <p
                            className={`text-sm font-medium tabular-nums mt-0.5 ${
                              ord.marginIdr < 0 ? "text-red-700" : "text-[var(--text-primary)]"
                            }`}
                          >
                            {formatRupiah(ord.marginIdr)}
                          </p>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label
                            htmlFor={`ord-status-${ord.id}`}
                            className="block font-body text-[11px] uppercase tracking-[0.1em] text-[var(--text-tertiary)]"
                          >
                            Status Pengerjaan
                          </label>
                          <select
                            id={`ord-status-${ord.id}`}
                            disabled={busy}
                            value={ord.orderStatus}
                            onChange={(e) =>
                              handleUpdateOrder(ord.id, {
                                orderStatus: e.target.value as ResellerOrderStatus,
                              })
                            }
                            className="w-full min-h-[38px] border border-[var(--border)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)] disabled:opacity-60"
                          >
                            {availableStatuses.map((status) => (
                              <option key={status} value={status}>
                                {ORDER_STATUS_LABELS[status]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor={`ord-pay-${ord.id}`}
                            className="block font-body text-[11px] uppercase tracking-[0.1em] text-[var(--text-tertiary)]"
                          >
                            Pembayaran Klien
                          </label>
                          <select
                            id={`ord-pay-${ord.id}`}
                            disabled={busy}
                            value={ord.customerPaymentStatus}
                            onChange={(e) =>
                              handleUpdateOrder(ord.id, {
                                customerPaymentStatus: e.target.value as CustomerPaymentStatus,
                              })
                            }
                            className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)] disabled:opacity-60"
                          >
                            {(Object.keys(PAYMENT_STATUS_LABELS) as CustomerPaymentStatus[]).map(
                              (pay) => (
                                <option key={pay} value={pay}>
                                  {PAYMENT_STATUS_LABELS[pay]}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* TAB: Undangan & Share Link */}
      {activeTab === "invitations" ? (
        <div className="space-y-8">
          {/* Model 1: Reseller-Managed Invitations */}
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)]">
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
                  Saya isikan untuk klien
                </p>
                <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                  Daftar Undangan Klien
                </h2>
              </div>
              <Link href="/dashboard" className="btn-editorial-sm inline-flex items-center gap-1.5">
                Kelola &amp; Buat Undangan
                <ExternalLink size={13} aria-hidden="true" />
              </Link>
            </div>
            {data.invitations.length === 0 ? (
              <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
                Belum ada undangan di workspace ini. Buat undangan baru melalui Studio Undangan.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {data.invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="font-body text-sm font-medium text-[var(--text-primary)]">
                        {inv.title}
                      </p>
                      <p className="font-body text-xs text-[var(--text-secondary)]">
                        /i/{inv.slug}
                        {inv.primaryEventDate ? ` · ${inv.primaryEventDate}` : ""}
                        {inv.customerId && customerById.get(inv.customerId)
                          ? ` · Klien: ${customerById.get(inv.customerId)!.fullName}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusText
                        tone={inv.status === "published" ? "success" : "neutral"}
                        label={inv.status === "published" ? "Terbit" : "Draft"}
                      />
                      <Link
                        href={`/dashboard/${inv.id}`}
                        className="btn-editorial-sm inline-flex items-center gap-1"
                      >
                        Buka Editor
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Model 2: Customer-Assisted Share Edit Links */}
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleCreateEditLink}
              className="lg:col-span-5 border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
            >
              <div>
                <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
                  Klien isi sendiri lewat link
                </p>
                <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                  Buat Link Isi Data Klien
                </h2>
              </div>
              <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                Klien dapat melengkapi nama mempelai, tanggal, kutipan, dan pesan penutup pada{" "}
                <strong>draft</strong> undangan yang dipilih tanpa mengakses daftar tamu, tagihan,
                maupun tombol publikasi.
              </p>

              <div className="space-y-1">
                <label
                  htmlFor="link-inv"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Undangan Tujuan *
                </label>
                <select
                  id="link-inv"
                  required
                  value={linkInvitationId}
                  onChange={(e) => setLinkInvitationId(e.target.value)}
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
                >
                  <option value="">-- Pilih undangan --</option>
                  {data.invitations.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.title} ({inv.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="link-label"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Label Tautan
                </label>
                <input
                  id="link-label"
                  type="text"
                  maxLength={120}
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="link-days"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Masa Berlaku (Hari)
                </label>
                <input
                  id="link-days"
                  type="number"
                  min={1}
                  max={90}
                  value={linkExpiresDays}
                  onChange={(e) => setLinkExpiresDays(e.target.value)}
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
                />
              </div>

              <label className="flex items-start gap-2.5 font-body text-xs text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={linkAllowMedia}
                  onChange={(e) => setLinkAllowMedia(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--text-primary)]"
                />
                <span>Izinkan pasangan unggah foto (sampul, mempelai &amp; galeri)</span>
              </label>

              <button
                type="submit"
                disabled={linkSaving || !data.schemaReady || data.invitations.length === 0}
                className="btn-editorial-filled w-full inline-flex items-center justify-center gap-2 !py-2.5 disabled:opacity-60"
              >
                <Link2 size={14} aria-hidden="true" />
                {linkSaving ? "Membuat Link..." : "Buat Link Isi Data Klien"}
              </button>

              {freshShareUrl ? (
                <div className="border border-emerald-300 bg-emerald-50 p-4 space-y-2">
                  <p className="font-body text-xs font-medium text-emerald-900">
                    Salin tautan ini sekarang — tidak akan ditampilkan ulang demi keamanan:
                  </p>
                  <div className="flex items-stretch gap-2">
                    <input
                      type="text"
                      readOnly
                      value={freshShareUrl}
                      aria-label="URL tautan isi data"
                      className="flex-1 min-w-0 border border-emerald-300 bg-white px-2.5 py-1.5 font-mono text-xs text-emerald-950"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopy(freshShareUrl, "fresh")}
                      className="border border-emerald-700 bg-emerald-700 text-white px-3 py-1.5 font-body text-xs inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedKey === "fresh" ? <Check size={13} /> : <Copy size={13} />}
                      {copiedKey === "fresh" ? "Disalin" : "Salin"}
                    </button>
                  </div>
                </div>
              ) : null}
            </form>

            <div className="lg:col-span-7 border border-[var(--border)] bg-[var(--bg-elevated)]">
              <div className="px-6 py-4 border-b border-[var(--border-subtle)]">
                <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                  Tautan Isi Data yang Pernah Dibuat
                </h2>
              </div>
              {data.editLinks.length === 0 ? (
                <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
                  Belum ada tautan isi data klien. Buat satu tautan agar pasangan dapat melengkapi
                  draft mereka sendiri.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {data.editLinks.map((link) => {
                    const inv = invitationById.get(link.invitationId);
                    const confirming = confirmRevokeId === link.id;
                    return (
                      <div key={link.id} className="px-6 py-4 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <p className="font-body text-sm font-medium text-[var(--text-primary)]">
                              {link.label}
                            </p>
                            <p className="font-body text-xs text-[var(--text-secondary)]">
                              {inv ? inv.title : "Undangan"} ·{" "}
                              {link.scopes.includes("media") ? "Data & Foto" : "Data Saja"} ·
                              Berlaku s/d {formatDate(link.expiresAt)}
                              {link.lastUsedAt ? ` · Terakhir diisi ${formatDate(link.lastUsedAt)}` : ""}
                            </p>
                          </div>
                          <StatusText
                            tone={link.active ? "success" : "neutral"}
                            label={link.revokedAt ? "Dicabut" : link.active ? "Aktif" : "Kedaluwarsa"}
                            className="self-start sm:self-center"
                          />
                        </div>

                        {link.active ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {confirming ? (
                              <>
                                <span className="font-body text-xs text-red-700">
                                  Yakin cabut tautan ini?
                                </span>
                                <button
                                  type="button"
                                  disabled={revokingId === link.id}
                                  onClick={() => handleRevokeLink(link.id)}
                                  className="border border-red-700 bg-red-700 text-white px-2.5 py-1 font-body text-xs"
                                >
                                  {revokingId === link.id ? "Mencabut..." : "Ya, Cabut"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRevokeId(null)}
                                  className="border border-[var(--border)] px-2.5 py-1 font-body text-xs text-[var(--text-secondary)]"
                                >
                                  Batal
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRevokeId(link.id)}
                                className="inline-flex items-center gap-1 font-body text-xs text-red-700 hover:underline"
                              >
                                <Trash2 size={12} aria-hidden="true" />
                                Cabut Akses
                              </button>
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB: Kredit Prabayar */}
      {activeTab === "credits" ? (
        <ResellerCreditsPanel
          workspaceId={data.workspace.id}
          invitations={data.invitations}
          onPublished={refreshOverview}
        />
      ) : null}

      {/* TAB: Domain & Branding */}
      {activeTab === "whitelabel" ? (
        <WhiteLabelSettingsPanel
          workspaceId={data.workspace.id}
          tenantType={data.workspace.tenantType}
        />
      ) : null}

      {/* TAB: Profil Bisnis */}
      {activeTab === "profile" ? (
        <div className="max-w-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Ringkasan Identitas Bisnis
              </h2>
              <p className="font-body text-xs text-[var(--text-secondary)] mt-1">
                Alamat Akun Bisnis: <code className="font-mono">{data.workspace.slug}</code>
              </p>
            </div>
            <Link href="/business/onboarding" className="btn-editorial-sm">
              Perbarui Profil
            </Link>
          </div>

          <dl className="space-y-3 font-body text-sm">
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-[var(--border-subtle)] pb-2.5">
              <dt className="text-[var(--text-tertiary)]">Nama Usaha</dt>
              <dd className="text-[var(--text-primary)]">
                {String(profile.displayName ?? data.workspace.name)}
              </dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-[var(--border-subtle)] pb-2.5">
              <dt className="text-[var(--text-tertiary)]">Kota</dt>
              <dd className="text-[var(--text-primary)]">
                {String(profile.city || "Belum diisi")}
              </dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-[var(--border-subtle)] pb-2.5">
              <dt className="text-[var(--text-tertiary)]">WhatsApp Bisnis</dt>
              <dd className="text-[var(--text-primary)]">
                {String(profile.whatsapp || "Belum diisi")}
              </dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-[var(--border-subtle)] pb-2.5">
              <dt className="text-[var(--text-tertiary)]">Email Bisnis</dt>
              <dd className="text-[var(--text-primary)]">
                {String(profile.email || "Belum diisi")}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-[var(--text-tertiary)]">Deskripsi</dt>
              <dd className="text-[var(--text-secondary)]">
                {String(profile.description || "Belum ada deskripsi singkat.")}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  );
}
