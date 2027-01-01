"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { formatIdr } from "@/src/modules/billing/packages-catalog";
import {
  RESELLER_POINT_ENTRY_LABELS,
  formatPoints,
  isPointAdditionEntry,
  type ResellerAddonConfigRow,
} from "@/src/modules/reseller/point-helpers";
import type {
  ResellerPointLedgerEntry,
  ResellerPointOrderRow,
  ResellerPointPackageRow,
} from "@/src/modules/reseller/points";
import { getErrorMessage } from "@/src/lib/errors";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  StatusText,
  type StatusTone,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

interface AdminApplicationRow {
  id: string;
  workspaceId: string;
  workspaceName: string;
  workspaceSlug: string;
  businessName: string;
  city: string;
  whatsapp: string;
  email: string;
  description: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  accountStatus: "active" | "suspended";
}

interface AdminResellerRow {
  workspaceId: string;
  name: string;
  slug: string;
  tenantType: "reseller" | "whitelabel";
  status: "active" | "suspended";
  city: string;
  whatsapp: string;
  email: string;
  balancePoints: number;
  reservedPoints: number;
  availablePoints: number;
  balanceIdr: number;
  reservedIdr: number;
  availableIdr: number;
  invitationCount: number;
  publishedCount: number;
  draftCount: number;
  createdAt: string;
}

type AdminRecentLedgerRow = ResellerPointLedgerEntry & {
  workspaceId: string;
  workspaceName?: string;
};

const APP_STATUS_META: Record<
  AdminApplicationRow["status"],
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Menunggu Review", tone: "warning" },
  approved: { label: "Disetujui", tone: "success" },
  rejected: { label: "Ditolak", tone: "error" },
};

const ACCOUNT_STATUS_META: Record<
  AdminResellerRow["status"],
  { label: string; tone: StatusTone }
> = {
  active: { label: "Aktif", tone: "success" },
  suspended: { label: "Ditangguhkan", tone: "error" },
};

const ORDER_STATUS_META: Record<
  ResellerPointOrderRow["status"],
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Menunggu Verifikasi", tone: "warning" },
  paid: { label: "Lunas (Saldo Masuk)", tone: "success" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
  expired: { label: "Kedaluwarsa", tone: "neutral" },
  refunded: { label: "Dikembalikan", tone: "info" },
};

export function ResellerAdminTab() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [schemaReady, setSchemaReady] = useState(true);
  const [pointSchemaReady, setPointSchemaReady] = useState(true);
  const [addonSchemaReady, setAddonSchemaReady] = useState(true);
  const [applications, setApplications] = useState<AdminApplicationRow[]>([]);
  const [resellers, setResellers] = useState<AdminResellerRow[]>([]);
  const [packages, setPackages] = useState<ResellerPointPackageRow[]>([]);
  const [addonConfigs, setAddonConfigs] = useState<ResellerAddonConfigRow[]>([]);
  const [addonDrafts, setAddonDrafts] = useState<
    Record<string, { pointCost: string; isActive: boolean }>
  >({});
  const [pointOrders, setPointOrders] = useState<ResellerPointOrderRow[]>([]);
  const [recentLedger, setRecentLedger] = useState<AdminRecentLedgerRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Point package create/edit form state
  const [showPkgForm, setShowPkgForm] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<string | undefined>(undefined);
  const [pkgCode, setPkgCode] = useState("");
  const [pkgName, setPkgName] = useState("");
  const [pkgDescription, setPkgDescription] = useState("");
  const [pkgPoints, setPkgPoints] = useState("100000");
  const [pkgPriceIdr, setPkgPriceIdr] = useState("100000");
  const [pkgComparePriceIdr, setPkgComparePriceIdr] = useState("");
  const [pkgSortOrder, setPkgSortOrder] = useState("10");
  const [pkgIsActive, setPkgIsActive] = useState(true);

  // Wallet balance adjustment / grant form state
  const [adjustTarget, setAdjustTarget] = useState<AdminResellerRow | null>(null);
  const [adjustMode, setAdjustMode] = useState<"grant" | "deduct" | "legacy_migration">("grant");
  const [adjustPoints, setAdjustPoints] = useState("25000");
  const [adjustRef, setAdjustRef] = useState("");
  const [adjustNote, setAdjustNote] = useState("");

  // Confirm dialog state
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    run: () => Promise<void>;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [resResellers, resPoints] = await Promise.all([
        fetch("/api/platform-admin/resellers", { cache: "no-store" }),
        fetch("/api/platform-admin/points", { cache: "no-store" }),
      ]);
      const jsonResellers = (await resResellers.json()) as {
        schemaReady?: boolean;
        applications?: AdminApplicationRow[];
        resellers?: AdminResellerRow[];
        error?: string;
      };
      if (!resResellers.ok) {
        throw new Error(jsonResellers.error || "Gagal memuat data reseller.");
      }

      const jsonPoints = (await resPoints.json().catch(() => ({}))) as {
        schemaReady?: boolean;
        addonSchemaReady?: boolean;
        packages?: ResellerPointPackageRow[];
        addonConfigs?: ResellerAddonConfigRow[];
        orders?: ResellerPointOrderRow[];
        recentLedger?: AdminRecentLedgerRow[];
      };

      setSchemaReady(Boolean(jsonResellers.schemaReady ?? true));
      setApplications(jsonResellers.applications ?? []);
      setResellers(jsonResellers.resellers ?? []);
      if (resPoints.ok) {
        setPointSchemaReady(Boolean(jsonPoints.schemaReady ?? true));
        setAddonSchemaReady(Boolean(jsonPoints.addonSchemaReady ?? true));
        setPackages(jsonPoints.packages ?? []);
        const cfgs = jsonPoints.addonConfigs ?? [];
        setAddonConfigs(cfgs);
        setAddonDrafts(
          Object.fromEntries(
            cfgs.map((c) => [c.code, { pointCost: String(c.pointCost), isActive: c.isActive }])
          )
        );
        setPointOrders(jsonPoints.orders ?? []);
        setRecentLedger(jsonPoints.recentLedger ?? []);
      }
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memuat data reseller.") });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/platform-admin/resellers", { cache: "no-store" }).then(async (res) => ({
        ok: res.ok,
        json: (await res.json()) as {
          schemaReady?: boolean;
          applications?: AdminApplicationRow[];
          resellers?: AdminResellerRow[];
          error?: string;
        },
      })),
      fetch("/api/platform-admin/points", { cache: "no-store" }).then(async (res) => ({
        ok: res.ok,
        json: (await res.json().catch(() => ({}))) as {
          schemaReady?: boolean;
          addonSchemaReady?: boolean;
          packages?: ResellerPointPackageRow[];
          addonConfigs?: ResellerAddonConfigRow[];
          orders?: ResellerPointOrderRow[];
          recentLedger?: AdminRecentLedgerRow[];
        },
      })),
    ])
      .then(([resResellers, resPoints]) => {
        if (!active) return;
        if (!resResellers.ok) {
          throw new Error(resResellers.json.error || "Gagal memuat data reseller.");
        }
        setSchemaReady(Boolean(resResellers.json.schemaReady ?? true));
        setApplications(resResellers.json.applications ?? []);
        setResellers(resResellers.json.resellers ?? []);
        if (resPoints.ok) {
          setPointSchemaReady(Boolean(resPoints.json.schemaReady ?? true));
          setAddonSchemaReady(Boolean(resPoints.json.addonSchemaReady ?? true));
          setPackages(resPoints.json.packages ?? []);
          const cfgs = resPoints.json.addonConfigs ?? [];
          setAddonConfigs(cfgs);
          setAddonDrafts(
            Object.fromEntries(
              cfgs.map((c) => [c.code, { pointCost: String(c.pointCost), isActive: c.isActive }])
            )
          );
          setPointOrders(resPoints.json.orders ?? []);
          setRecentLedger(resPoints.json.recentLedger ?? []);
        }
      })
      .catch((err) => {
        if (!active) return;
        setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memuat data reseller.") });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const callResellerAction = async (
    busyKey: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    setBusyId(busyKey);
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/resellers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memproses aksi reseller.");
      await loadData();
      setFeedback({ kind: "ok", text: successMsg });
      toast.success(successMsg);
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memproses aksi reseller.") });
    } finally {
      setBusyId(null);
    }
  };

  const callPointOrderDecision = async (
    order: ResellerPointOrderRow,
    decision: "approve_paid" | "cancel"
  ) => {
    setBusyId(`order:${order.id}`);
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "process_order",
          orderId: order.id,
          decision,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        duplicate?: boolean;
        availablePoints?: number;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memproses pesanan poin.");
      await loadData();
      const msg =
        decision === "approve_paid"
          ? json.duplicate
            ? `Pesanan ${order.orderCode} sudah pernah diverifikasi sebelumnya.`
            : `Pesanan ${order.orderCode} lunas. ${formatPoints(order.pointsAmount)} ditambahkan (saldo tersedia: ${formatPoints(json.availablePoints ?? 0)}).`
          : `Pesanan ${order.orderCode} dibatalkan.`;
      setFeedback({ kind: "ok", text: msg });
      toast.success(msg);
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memproses pesanan poin.") });
    } finally {
      setBusyId(null);
    }
  };

  const openNewPackageForm = () => {
    setEditingPkgId(undefined);
    setPkgCode("");
    setPkgName("");
    setPkgDescription("");
    setPkgPoints("100000");
    setPkgPriceIdr("100000");
    setPkgComparePriceIdr("");
    setPkgSortOrder(String((packages.length + 1) * 10));
    setPkgIsActive(true);
    setShowPkgForm(true);
  };

  const openEditPackageForm = (pkg: ResellerPointPackageRow) => {
    setEditingPkgId(pkg.id);
    setPkgCode(pkg.code);
    setPkgName(pkg.name);
    setPkgDescription(pkg.description);
    setPkgPoints(String(pkg.points));
    setPkgPriceIdr(String(pkg.priceIdr));
    setPkgComparePriceIdr(
      typeof pkg.compareAtPriceIdr === "number" && pkg.compareAtPriceIdr > 0
        ? String(pkg.compareAtPriceIdr)
        : ""
    );
    setPkgSortOrder(String(pkg.sortOrder));
    setPkgIsActive(pkg.isActive);
    setShowPkgForm(true);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPoints = Math.trunc(Number(pkgPoints));
    const parsedPrice = Math.trunc(Number(pkgPriceIdr));
    const rawCompare = pkgComparePriceIdr.trim();
    const parsedCompare = rawCompare === "" ? null : Math.trunc(Number(rawCompare));
    const parsedSort = Math.trunc(Number(pkgSortOrder) || 10);

    setBusyId("save-package");
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_package",
          ...(editingPkgId ? { id: editingPkgId } : {}),
          code: pkgCode.trim().toLowerCase(),
          name: pkgName.trim(),
          description: pkgDescription.trim() || undefined,
          points: parsedPoints,
          priceIdr: parsedPrice,
          compareAtPriceIdr:
            parsedCompare !== null && Number.isFinite(parsedCompare) && parsedCompare >= 0
              ? parsedCompare
              : null,
          isActive: pkgIsActive,
          sortOrder: parsedSort,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan paket poin.");
      setShowPkgForm(false);
      await loadData();
      const msg = `Paket saldo "${pkgName.trim()}" berhasil disimpan.`;
      setFeedback({ kind: "ok", text: msg });
      toast.success(msg);
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal menyimpan paket saldo.") });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveAddonConfig = async (cfg: ResellerAddonConfigRow) => {
    const draft = addonDrafts[cfg.code] ?? {
      pointCost: String(cfg.pointCost),
      isActive: cfg.isActive,
    };
    const parsedCost = Math.trunc(Number(draft.pointCost));
    if (!Number.isInteger(parsedCost) || parsedCost < 0 || parsedCost > 50_000_000) {
      setFeedback({
        kind: "err",
        text: "Tarif saldo add-on harus bilangan bulat 0–50.000.000.",
      });
      return;
    }
    setBusyId(`addon:${cfg.code}`);
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_addon_config",
          code: cfg.code,
          pointCost: parsedCost,
          isActive: draft.isActive,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan konfigurasi add-on.");
      await loadData();
      const msg = `Konfigurasi add-on "${cfg.name}" berhasil disimpan.`;
      setFeedback({ kind: "ok", text: msg });
      toast.success(msg);
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal menyimpan konfigurasi add-on.") });
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustPointsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const pts = Math.trunc(Number(adjustPoints));
    if (!Number.isInteger(pts) || pts < 1 || pts > 100_000_000) {
      setFeedback({
        kind: "err",
        text: "Nominal saldo harus bilangan bulat Rp1–Rp100.000.000.",
      });
      return;
    }
    if (adjustRef.trim().length < 4) {
      setFeedback({ kind: "err", text: "Kode referensi unik minimal 4 karakter." });
      return;
    }
    if (adjustNote.trim().length < 3) {
      setFeedback({ kind: "err", text: "Catatan mutasi poin wajib diisi." });
      return;
    }

    setBusyId(`adjust:${adjustTarget.workspaceId}`);
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "adjust_points",
          workspaceId: adjustTarget.workspaceId,
          mode: adjustMode,
          points: pts,
          referenceId: adjustRef.trim(),
          note: adjustNote.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        duplicate?: boolean;
        availablePoints?: number;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui saldo poin.");
      const targetName = adjustTarget.name;
      setAdjustTarget(null);
      setAdjustRef("");
      setAdjustNote("");
      await loadData();
      const msg = json.duplicate
        ? "Referensi ini sudah pernah diproses sebelumnya (tidak ada mutasi ganda)."
        : `Mutasi ${formatPoints(pts)} (${adjustMode}) untuk ${targetName} berhasil. Saldo tersedia: ${formatPoints(json.availablePoints ?? 0)}.`;
      setFeedback({ kind: "ok", text: msg });
      toast.success(msg);
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memperbarui saldo poin.") });
    } finally {
      setBusyId(null);
    }
  };

  const activeResellerCount = resellers.filter((r) => r.status === "active").length;
  const suspendedResellerCount = resellers.filter((r) => r.status === "suspended").length;
  const pendingOrderCount = pointOrders.filter((o) => o.status === "pending").length;
  const activePackageCount = packages.filter((p) => p.isActive).length;

  return (
    <div className="space-y-8">
      {!schemaReady && (
        <InlineFeedback
          kind="info"
          message="Tabel pengajuan reseller (migrasi 033) belum dijalankan pada database. Jalankan migrasi 033 di Supabase SQL Editor."
        />
      )}

      {!pointSchemaReady && (
        <InlineFeedback
          kind="info"
          message="Skema sistem poin reseller (migrasi 035) belum dijalankan di database. Jalankan migrasi 035 pada Supabase SQL Editor."
        />
      )}

      {!addonSchemaReady && (
        <InlineFeedback
          kind="info"
          message="Konfigurasi add-on PhotoBooth & PhotoWall (migrasi 036) belum dijalankan di database. Jalankan migrasi 036 pada Supabase SQL Editor."
        />
      )}

      {feedback && (
        <InlineFeedback
          kind={feedback.kind === "err" ? "error" : "success"}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-10">
          <div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">Reseller Aktif</p>
            <p className="font-display text-2xl tabular-nums">{activeResellerCount}</p>
          </div>
          <div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">Reseller Ditangguhkan</p>
            <p className="font-display text-2xl tabular-nums">{suspendedResellerCount}</p>
          </div>
          <div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">Pesanan Poin Pending</p>
            <p className="font-display text-2xl tabular-nums">{pendingOrderCount}</p>
          </div>
          <div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">Paket Poin Aktif</p>
            <p className="font-display text-2xl tabular-nums">{activePackageCount}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadData()}
          className="btn-editorial-sm inline-flex items-center gap-1.5"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          Muat Ulang Data
        </button>
      </div>

      <InlineFeedback
        kind="info"
        message="Aktivasi reseller berjalan mandiri setelah pembayaran paket poin terverifikasi. Tidak ada antrean persetujuan manual baru."
      />

      {/* Section 2: Configurable Reseller Point Packages */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl text-[var(--text-primary)]">
              Paket Top-up Saldo Reseller
            </h2>
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Atur daftar paket top-up saldo Rupiah yang tampil pada dashboard reseller (termasuk bonus saldo &amp; harga coret).
            </p>
          </div>
          <button
            type="button"
            disabled={!pointSchemaReady}
            onClick={openNewPackageForm}
            className="btn-editorial-sm inline-flex items-center gap-1.5 disabled:opacity-45"
          >
            <Plus size={13} aria-hidden="true" />
            Tambah Paket Saldo
          </button>
        </div>

        {showPkgForm && (
          <form
            onSubmit={handleSavePackage}
            className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-4"
          >
            <h3 className="font-display text-lg text-[var(--text-primary)]">
              {editingPkgId ? `Edit Paket Saldo (${pkgCode})` : "Tambah Paket Saldo Baru"}
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="block space-y-1">
                <span className="font-body text-xs text-[var(--text-secondary)]">Kode Paket *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={49}
                  value={pkgCode}
                  onChange={(e) =>
                    setPkgCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))
                  }
                  placeholder="saldo-250"
                  className="input-box font-mono !text-base sm:!text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-body text-xs text-[var(--text-secondary)]">Nama Paket *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="Saldo Berkembang"
                  className="input-box"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-body text-xs text-[var(--text-secondary)]">Saldo Diterima (Rp) *</span>
                <input
                  type="number"
                  required
                  min={1}
                  max={100000000}
                  step={1000}
                  value={pkgPoints}
                  onChange={(e) => setPkgPoints(e.target.value)}
                  className="input-box tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-body text-xs text-[var(--text-secondary)]">Nominal (IDR)</span>
                <input
                  type="number"
                  required
                  min={0}
                  step={1000}
                  value={pkgPriceIdr}
                  onChange={(e) => setPkgPriceIdr(e.target.value)}
                  className="input-box tabular-nums"
                />
              </label>
            </div>
            <div className="grid sm:grid-cols-4 gap-4 items-end">
              <label className="block space-y-1 sm:col-span-2">
                <span className="font-body text-xs text-[var(--text-secondary)]">
                  Keterangan (Opsional)
                </span>
                <input
                  type="text"
                  maxLength={300}
                  value={pkgDescription}
                  onChange={(e) => setPkgDescription(e.target.value)}
                  placeholder="Keterangan singkat paket poin"
                  className="input-box"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-body text-xs text-[var(--text-secondary)]">
                  Harga Coret (Opsional)
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={pkgComparePriceIdr}
                  onChange={(e) => setPkgComparePriceIdr(e.target.value)}
                  placeholder="Kosongkan jika tidak ada"
                  className="input-box tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-body text-xs text-[var(--text-secondary)]">Urutan</span>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={pkgSortOrder}
                  onChange={(e) => setPkgSortOrder(e.target.value)}
                  className="input-box tabular-nums"
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-2 font-body text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={pkgIsActive}
                onChange={(e) => setPkgIsActive(e.target.checked)}
              />
              Tampilkan paket ini kepada reseller (Aktif)
            </label>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={busyId === "save-package"}
                className="btn-editorial-filled !w-auto !px-6"
              >
                {busyId === "save-package" ? "Menyimpan..." : "Simpan Paket Poin"}
              </button>
              <button
                type="button"
                onClick={() => setShowPkgForm(false)}
                className="btn-editorial-sm"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {packages.length === 0 ? (
          <div className="border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <p className="font-body text-sm text-[var(--text-secondary)]">
              Belum ada paket poin dikonfigurasi. Klik <strong>Tambah Paket Poin</strong> saat daftar
              harga resmi sudah ditetapkan, atau gunakan pemberian poin manual pada tabel akun di
              bawah.
            </p>
          </div>
        ) : (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            <table className="w-full text-left font-body text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Paket</th>
                  <th className="px-4 py-3 font-medium text-right">Saldo Diterima</th>
                  <th className="px-4 py-3 font-medium text-right">Harga Bayar</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {packages.map((pkg) => (
                  <tr key={pkg.id}>
                    <td className="px-4 py-3 font-mono text-xs">{pkg.code}</td>
                    <td className="px-4 py-3">
                      <p className="text-[var(--text-primary)]">{pkg.name}</p>
                      {pkg.description && (
                        <p className="text-xs text-[var(--text-tertiary)]">{pkg.description}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                      {formatPoints(pkg.points)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                      {typeof pkg.compareAtPriceIdr === "number" &&
                        pkg.compareAtPriceIdr > pkg.priceIdr &&
                        pkg.priceIdr > 0 && (
                          <span className="block text-xs text-[var(--text-tertiary)] line-through">
                            {formatIdr(pkg.compareAtPriceIdr)}
                          </span>
                        )}
                      {pkg.priceIdr > 0 ? formatIdr(pkg.priceIdr) : "Hubungi Admin"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusText
                        tone={pkg.isActive ? "success" : "neutral"}
                        label={pkg.isActive ? "Aktif" : "Nonaktif"}
                      />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditPackageForm(pkg)}
                        className="btn-editorial-sm !min-h-[44px] sm:!min-h-[34px] !py-1 !px-3"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 2B: Reseller PhotoBooth & PhotoWall Add-on Configuration */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl text-[var(--text-primary)]">
            Add-on PhotoBooth &amp; PhotoWall (Reseller)
          </h2>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Tetapkan tarif saldo (Rp) dan status aktif add-on reseller. Semua add-on memotong saldo
            Rupiah reseller yang sama.
          </p>
        </div>

        {addonConfigs.length === 0 ? (
          <div className="border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <p className="font-body text-sm text-[var(--text-secondary)]">
              Belum ada baris konfigurasi add-on. Jalankan migrasi 036 dan 055 untuk mengisi tarif add-on.
            </p>
          </div>
        ) : (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            <table className="w-full text-left font-body text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Add-on</th>
                  <th className="px-4 py-3 font-medium text-right">Tarif Saldo (Rp)</th>
                  <th className="px-4 py-3 font-medium">Aktif</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {addonConfigs.map((cfg) => {
                  const draft = addonDrafts[cfg.code] ?? {
                    pointCost: String(cfg.pointCost),
                    isActive: cfg.isActive,
                  };
                  return (
                    <tr key={cfg.code}>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{cfg.code}</td>
                      <td className="px-4 py-3">
                        <p className="text-[var(--text-primary)]">{cfg.name}</p>
                        {cfg.description && (
                          <p className="text-xs text-[var(--text-tertiary)]">{cfg.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <input
                          type="number"
                          min={0}
                          max={50000000}
                          step={1000}
                          aria-label={`Tarif saldo ${cfg.name}`}
                          value={draft.pointCost}
                          onChange={(e) =>
                            setAddonDrafts((prev) => ({
                              ...prev,
                              [cfg.code]: { ...draft, pointCost: e.target.value },
                            }))
                          }
                          className="input-box !w-32 text-right tabular-nums inline-block"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.isActive}
                            onChange={(e) =>
                              setAddonDrafts((prev) => ({
                                ...prev,
                                [cfg.code]: { ...draft, isActive: e.target.checked },
                              }))
                            }
                          />
                          {draft.isActive ? "Aktif" : "Nonaktif"}
                        </label>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busyId === `addon:${cfg.code}` || !addonSchemaReady}
                          onClick={() => void handleSaveAddonConfig(cfg)}
                          className="btn-editorial-sm !min-h-[44px] sm:!min-h-[34px] !py-1 !px-3 disabled:opacity-50"
                        >
                          {busyId === `addon:${cfg.code}` ? "Menyimpan..." : "Simpan"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 3: Pending & Recent Point Orders */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl text-[var(--text-primary)]">
            Pesanan Pembelian Poin
          </h2>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Pembayaran Midtrans yang terverifikasi otomatis menambahkan saldo poin secara idempoten.
            Gunakan aksi verifikasi manual hanya sebagai fallback jika pembayaran diselesaikan di
            luar Midtrans atau perlu rekonsiliasi.
          </p>
        </div>

        {pointOrders.length === 0 ? (
          <EmptyState
            eyebrow="Pesanan Poin"
            title="Belum ada pesanan paket poin"
            description="Pesanan poin yang dibuat reseller akan tampil di sini untuk verifikasi pembayaran."
          />
        ) : (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            <table className="w-full text-left font-body text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Reseller &amp; Paket</th>
                  <th className="px-4 py-3 font-medium text-right">Poin</th>
                  <th className="px-4 py-3 font-medium text-right">Nominal</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {pointOrders.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.status] ?? {
                    label: ord.status,
                    tone: "neutral" as const,
                  };
                  return (
                    <tr key={ord.id}>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                        {ord.orderCode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--text-primary)]">
                          {ord.workspaceName || ord.workspaceId.slice(0, 8)}
                        </p>
                        <p className="text-xs text-[var(--text-tertiary)]">
                          {ord.packageName}
                          {ord.paymentNote ? ` · ${ord.paymentNote}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatPoints(ord.pointsAmount)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {ord.priceIdr > 0 ? formatIdr(ord.priceIdr) : "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText tone={meta.tone} label={meta.label} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        {ord.status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === `order:${ord.id}`}
                              onClick={() =>
                                setConfirmState({
                                  title: `Verifikasi lunas ${ord.orderCode}?`,
                                  description: `Menambahkan ${formatPoints(ord.pointsAmount)} ke saldo reseller "${ord.workspaceName || ord.workspaceId}". Proses bersifat idempoten.`,
                                  confirmLabel: "Verifikasi & Tambah Poin",
                                  run: () => callPointOrderDecision(ord, "approve_paid"),
                                })
                              }
                              className="btn-editorial-sm !min-h-[44px] sm:!min-h-[34px] !py-1 !px-3 text-[var(--status-success)] border-[var(--status-success-border)]"
                            >
                              Verifikasi Lunas
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `order:${ord.id}`}
                              onClick={() =>
                                setConfirmState({
                                  title: `Batalkan pesanan ${ord.orderCode}?`,
                                  description: "Pesanan akan dibatalkan tanpa menambah poin.",
                                  confirmLabel: "Batalkan Pesanan",
                                  destructive: true,
                                  run: () => callPointOrderDecision(ord, "cancel"),
                                })
                              }
                              className="btn-editorial-danger !min-h-[44px] sm:!min-h-[34px] !py-1 !px-3"
                            >
                              Batalkan
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 4: Approved Reseller Accounts & Point Balances */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl text-[var(--text-primary)]">
            Akun Reseller &amp; Saldo Poin
          </h2>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Kelola status operasional akun reseller serta pemberian, penyesuaian, atau konversi
            saldo poin secara idempoten.
          </p>
        </div>

        {resellers.length === 0 ? (
          <EmptyState
            eyebrow="Akun Reseller"
            title="Belum ada akun reseller aktif"
            description="Akun reseller akan muncul otomatis di sini setelah pengguna menyelesaikan pembayaran paket poin reseller."
          />
        ) : (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            <table className="w-full text-left font-body text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Usaha</th>
                  <th className="px-4 py-3 font-medium">Status Akun</th>
                  <th className="px-4 py-3 font-medium text-right">Sisa Poin</th>
                  <th className="px-4 py-3 font-medium text-right">Tertahan</th>
                  <th className="px-4 py-3 font-medium text-right">Kredit Lama</th>
                  <th className="px-4 py-3 font-medium text-right">Undangan</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {resellers.map((r) => {
                  const statusMeta = ACCOUNT_STATUS_META[r.status];
                  return (
                    <tr key={r.workspaceId} className="hover:bg-[var(--bg-secondary)]/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--text-primary)]">{r.name}</p>
                        <p className="text-xs text-[var(--text-tertiary)]">
                          {r.city || r.slug} {r.whatsapp ? `· ${r.whatsapp}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText tone={statusMeta.tone} label={statusMeta.label} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-medium">
                        {formatPoints(r.availablePoints)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap text-xs text-[var(--text-tertiary)]">
                        {formatPoints(r.reservedPoints)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap text-xs text-[var(--text-tertiary)]">
                        {r.availableIdr > 0 ? formatIdr(r.availableIdr) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap text-xs text-[var(--text-secondary)]">
                        {r.publishedCount} aktif / {r.draftCount} draft
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          disabled={!pointSchemaReady}
                          onClick={() => {
                            setAdjustTarget(r);
                            setAdjustMode("grant");
                            setAdjustPoints("25000");
                            setAdjustRef(
                              `SLD-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-`
                            );
                            setAdjustNote("");
                          }}
                          className="btn-editorial-sm !min-h-[44px] sm:!min-h-[34px] !py-1 !px-3 disabled:opacity-45"
                        >
                          Kelola Saldo
                        </button>
                        {r.status === "active" ? (
                          <button
                            type="button"
                            disabled={busyId === r.workspaceId}
                            onClick={() =>
                              setConfirmState({
                                title: `Tangguhkan akun reseller "${r.name}"?`,
                                description:
                                  "Reseller tidak akan dapat menerbitkan atau mengaktifkan ulang undangan menggunakan poin hingga akun diaktifkan kembali.",
                                confirmLabel: "Tangguhkan Akun",
                                destructive: true,
                                run: () =>
                                  callResellerAction(
                                    r.workspaceId,
                                    { action: "suspend", workspaceId: r.workspaceId },
                                    `Akun reseller "${r.name}" ditangguhkan.`
                                  ),
                              })
                            }
                            className="btn-editorial-danger !min-h-[44px] sm:!min-h-[34px] !py-1 !px-3"
                          >
                            Tangguhkan
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === r.workspaceId}
                            onClick={() =>
                              setConfirmState({
                                title: `Aktifkan kembali "${r.name}"?`,
                                description:
                                  "Reseller dapat kembali menerbitkan dan mengaktifkan ulang undangan menggunakan poin yang tersedia.",
                                confirmLabel: "Aktifkan Kembali",
                                run: () =>
                                  callResellerAction(
                                    r.workspaceId,
                                    { action: "reactivate", workspaceId: r.workspaceId },
                                    `Akun reseller "${r.name}" kembali aktif.`
                                  ),
                              })
                            }
                            className="btn-editorial-sm !min-h-[44px] sm:!min-h-[34px] !py-1 !px-3 text-[var(--status-success)] border-[var(--status-success-border)]"
                          >
                            Aktifkan
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Manual Point Grant / Adjust / Legacy Conversion Form */}
      {adjustTarget && (
        <form
          onSubmit={handleAdjustPointsSubmit}
          className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="font-display text-lg text-[var(--text-primary)]">
              Kelola Saldo Manual — {adjustTarget.name}
            </h3>
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Saldo tersedia: {formatPoints(adjustTarget.availablePoints)}
              {adjustTarget.availableIdr > 0
                ? ` · Sisa kredit lama: ${formatIdr(adjustTarget.availableIdr)}`
                : ""}
            </p>
          </div>
          <div className="grid sm:grid-cols-4 gap-4">
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">Jenis Mutasi</span>
              <select
                value={adjustMode}
                onChange={(e) =>
                  setAdjustMode(e.target.value as "grant" | "deduct" | "legacy_migration")
                }
                className="input-box"
              >
                <option value="grant">Tambah Saldo (Admin Grant)</option>
                <option value="legacy_migration">Konversi Saldo/Poin Lama</option>
                <option value="deduct">Kurangi Saldo (Koreksi)</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">
                Nominal Saldo (Rp)
              </span>
              <input
                type="number"
                min={1}
                max={100000000}
                step={1000}
                required
                value={adjustPoints}
                onChange={(e) => setAdjustPoints(e.target.value)}
                className="input-box tabular-nums"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">
                Kode Referensi (Unik)
              </span>
              <input
                type="text"
                required
                minLength={4}
                maxLength={100}
                value={adjustRef}
                onChange={(e) => setAdjustRef(e.target.value)}
                placeholder="Mis. SLD-20261222-001"
                className="input-box font-mono !text-base sm:!text-xs"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">
                Catatan Verifikasi
              </span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={400}
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                placeholder="Verifikasi transfer / konversi"
                className="input-box"
              />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busyId === `adjust:${adjustTarget.workspaceId}`}
              className="btn-editorial-filled !w-auto !px-6"
            >
              {busyId === `adjust:${adjustTarget.workspaceId}`
                ? "Memproses..."
                : "Simpan Mutasi Saldo"}
            </button>
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="btn-editorial-sm"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Section 5: Recent Point Ledger */}
      {recentLedger.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl text-[var(--text-primary)]">
            Log Mutasi Poin Terbaru
          </h2>
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            <table className="w-full text-left font-body text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Waktu</th>
                  <th className="px-4 py-2.5 font-medium">Reseller</th>
                  <th className="px-4 py-2.5 font-medium">Jenis</th>
                  <th className="px-4 py-2.5 font-medium">Catatan</th>
                  <th className="px-4 py-2.5 font-medium text-right">Poin</th>
                  <th className="px-4 py-2.5 font-medium text-right">Saldo Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {recentLedger.map((row) => {
                  const isAdd = isPointAdditionEntry(row.entryType) || row.entryType === "release";
                  return (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                        {new Date(row.createdAt).toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)] whitespace-nowrap">
                        {row.workspaceName || row.workspaceId.slice(0, 8)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {RESELLER_POINT_ENTRY_LABELS[row.entryType] ?? row.entryType}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                        {row.note || row.referenceType}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right tabular-nums whitespace-nowrap ${
                          isAdd ? "text-[var(--status-success)]" : "text-[var(--text-primary)]"
                        }`}
                      >
                        {isAdd ? "+" : "−"}
                        {formatPoints(row.points)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">
                        {formatPoints(row.balanceAfterPoints)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Legacy Historical Reseller Applications (Read-Only Archive) */}
      {applications.length > 0 && (
        <details className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
          <summary className="cursor-pointer font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            Arsip Pengajuan Reseller Lama ({applications.length} riwayat historis)
          </summary>
          <div className="mt-4 space-y-2">
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Data historis dari sistem persetujuan manual lama (hanya-baca). Aktivasi reseller baru
              kini otomatis melalui pembayaran paket poin.
            </p>
            <div className="border border-[var(--border-subtle)] overflow-x-auto">
              <table className="w-full text-left font-body text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Nama Usaha</th>
                    <th className="px-4 py-2.5 font-medium">Kontak &amp; Kota</th>
                    <th className="px-4 py-2.5 font-medium">Status Lama</th>
                    <th className="px-4 py-2.5 font-medium">Tanggal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {applications.map((app) => {
                    const meta = APP_STATUS_META[app.status];
                    return (
                      <tr key={app.id}>
                        <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                          {app.businessName}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          {app.city || "—"} · {app.whatsapp || app.email || "—"}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <StatusText tone={meta.tone} label={meta.label} />
                        </td>
                        <td className="px-4 py-2.5 tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                          {new Date(app.submittedAt).toLocaleDateString("id-ID")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      )}

      <ConfirmDialog
        open={confirmState !== null}
        title={confirmState?.title ?? ""}
        description={confirmState?.description ?? ""}
        confirmLabel={confirmState?.confirmLabel ?? "Konfirmasi"}
        destructive={confirmState?.destructive}
        busy={busyId !== null}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const action = confirmState;
          setConfirmState(null);
          if (action) void action.run();
        }}
      />
    </div>
  );
}
