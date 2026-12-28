"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { RESELLER_POINT_POLICY } from "@/src/modules/billing/packages-catalog";
import { formatPoints } from "@/src/modules/reseller/point-helpers";
import type { ResellerPointSnapshot } from "@/src/modules/reseller/points";
import {
  ALLOWED_EDIT_LINK_SCOPES,
  EDIT_LINK_SCOPE_HINTS,
  EDIT_LINK_SCOPE_LABELS,
  formatEditLinkScopeSummary,
  sanitizeEditLinkScopes,
  type EditLinkScope,
} from "@/src/modules/reseller/edit-link-scopes";
import { STARTER_TEMPLATE_OPTIONS } from "@/src/modules/invitations/template-options";
import type { InvitationEditLinkSummary } from "@/src/modules/reseller/supabase-reseller";
import type { ResellerWorkspaceStatus, WorkspaceTenantType } from "@/src/server/reseller-auth";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  ModalDialog,
  StatusText,
  TableSkeleton,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import type { SimpleResellerInvitation } from "./ResellerPointsPanel";
import { ResellerPublishDialog, type ResellerPublishTarget } from "./ResellerPublishDialog";

const LazyResellerPointsPanel = dynamic(
  () => import("./ResellerPointsPanel").then((m) => m.ResellerPointsPanel),
  { loading: () => <TableSkeleton rows={4} cols={5} /> }
);

type ResellerTab =
  | "summary"
  | "invitations"
  | "create"
  | "points"
  | "policy"
  | "profile";

interface SimpleResellerWorkspace {
  id: string;
  name: string;
  slug: string;
  tenantType: WorkspaceTenantType;
  status: ResellerWorkspaceStatus;
  businessProfile: Record<string, unknown>;
}

interface BusinessDashboardClientProps {
  initialTab?: string;
  initialTemplateKey?: string;
  initialWorkspace: SimpleResellerWorkspace;
  initialInvitations: SimpleResellerInvitation[];
  initialEditLinks: InvitationEditLinkSummary[];
  initialPointSnapshot?: ResellerPointSnapshot | null;
  midtransConfig?: {
    clientKey: string;
    isProduction: boolean;
    configured: boolean;
  };
}

const RESELLER_NAV: ReadonlyArray<{ key: ResellerTab; label: string }> = [
  { key: "summary", label: "Ringkasan" },
  { key: "invitations", label: "Undangan" },
  { key: "create", label: "Buat Undangan" },
  { key: "points", label: "Poin" },
  { key: "policy", label: "Sistem Poin" },
  { key: "profile", label: "Profil Reseller" },
];

function resolveInitialTab(rawTab?: string): ResellerTab {
  if (!rawTab) return "summary";
  const matched = RESELLER_NAV.find((item) => item.key === rawTab);
  return matched ? matched.key : "summary";
}

function formatShortDate(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function BusinessDashboardClient({
  initialTab,
  initialTemplateKey,
  initialWorkspace,
  initialInvitations,
  initialEditLinks,
  initialPointSnapshot = null,
  midtransConfig,
}: BusinessDashboardClientProps) {
  const toast = useToast();
  const [tab, setTab] = useState<ResellerTab>(() => resolveInitialTab(initialTab));
  const [workspace, setWorkspace] = useState<SimpleResellerWorkspace>(initialWorkspace);
  const [invitations, setInvitations] = useState<SimpleResellerInvitation[]>(initialInvitations);
  const [invSearch, setInvSearch] = useState("");
  const [invFilter, setInvFilter] = useState<"all" | "active" | "draft" | "expired">("all");
  const [editLinks, setEditLinks] = useState<InvitationEditLinkSummary[]>(initialEditLinks);
  const [pointSnapshot, setPointSnapshot] = useState<ResellerPointSnapshot | null>(
    initialPointSnapshot
  );
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Create draft form state
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [starterKey, setStarterKey] = useState<string>(
    initialTemplateKey && STARTER_TEMPLATE_OPTIONS.some((t) => t.key === initialTemplateKey)
      ? initialTemplateKey
      : (STARTER_TEMPLATE_OPTIONS[0]?.key ?? "botanical-sage")
  );
  const [creating, setCreating] = useState(false);

  // Publish / reactivation modal target
  const [publishTarget, setPublishTarget] = useState<ResellerPublishTarget | null>(null);

  // Free customer-assisted edit link modal state
  const [linkTargetInv, setLinkTargetInv] = useState<SimpleResellerInvitation | null>(null);
  const [linkLabel, setLinkLabel] = useState("Tautan Isi Data Pasangan");
  const [linkScopes, setLinkScopes] = useState<EditLinkScope[]>(["content"]);
  const [linkDays, setLinkDays] = useState("14");
  const [creatingLink, setCreatingLink] = useState(false);
  const [generatedSharePath, setGeneratedSharePath] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<InvitationEditLinkSummary | null>(null);

  // Profile form state
  const [businessName, setBusinessName] = useState(
    String(workspace.businessProfile.displayName ?? workspace.name ?? "")
  );
  const [city, setCity] = useState(String(workspace.businessProfile.city ?? ""));
  const [whatsapp, setWhatsapp] = useState(String(workspace.businessProfile.whatsapp ?? ""));
  const [email, setEmail] = useState(String(workspace.businessProfile.email ?? ""));
  const [description, setDescription] = useState(
    String(workspace.businessProfile.description ?? "")
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const isSuspended = workspace.status === "suspended";
  const availablePoints = pointSnapshot?.availablePoints ?? 0;

  const refreshOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, ptRes] = await Promise.all([
        fetch(`/api/business/overview?workspaceId=${encodeURIComponent(workspace.id)}`, {
          cache: "no-store",
        }),
        fetch(`/api/business/points?workspaceId=${encodeURIComponent(workspace.id)}`, {
          cache: "no-store",
        }),
      ]);
      if (ovRes.ok) {
        const ov = (await ovRes.json()) as {
          workspace: SimpleResellerWorkspace;
          invitations: SimpleResellerInvitation[];
          editLinks: InvitationEditLinkSummary[];
        };
        setWorkspace(ov.workspace);
        setInvitations(ov.invitations);
        setEditLinks(ov.editLinks);
      }
      if (ptRes.ok) {
        const pt = (await ptRes.json()) as ResellerPointSnapshot;
        setPointSnapshot(pt);
      }
    } catch {
      toast.error("Gagal menyegarkan data reseller.");
    } finally {
      setLoading(false);
    }
  }, [workspace.id, toast]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slug) {
      const auto = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);
      setSlug(auto);
    }
  };

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended || creating) return;
    setFeedback(null);
    setCreating(true);
    try {
      const res = await fetch("/api/dashboard/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspace.id,
          title: title.trim(),
          slug: slug.trim().toLowerCase(),
          starterKey,
          brideName: brideName.trim() || undefined,
          groomName: groomName.trim() || undefined,
          weddingDate: weddingDate || undefined,
        }),
      });
      const json = (await res.json()) as { error?: string; invitation?: { slug?: string } };
      if (!res.ok) throw new Error(json.error || "Gagal membuat draft undangan.");
      setTitle("");
      setSlug("");
      setBrideName("");
      setGroomName("");
      setWeddingDate("");
      await refreshOverview();
      setTab("invitations");
      toast.success(
        `Draft undangan /i/${json.invitation?.slug ?? ""} berhasil dibuat tanpa memotong poin.`
      );
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal membuat draft undangan.") });
    } finally {
      setCreating(false);
    }
  };

  const handleCreateEditLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended || !linkTargetInv || creatingLink) return;
    setFeedback(null);
    setGeneratedSharePath(null);
    setCreatingLink(true);
    try {
      const res = await fetch("/api/business/edit-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspace.id,
          invitationId: linkTargetInv.id,
          label: linkLabel.trim() || "Tautan Isi Data Pasangan",
          expiresInDays: Math.min(90, Math.max(1, Number(linkDays) || 14)),
          scopes: sanitizeEditLinkScopes(linkScopes),
          allowMedia: linkScopes.includes("media"),
        }),
      });
      const json = (await res.json()) as { error?: string; sharePath?: string };
      if (!res.ok) throw new Error(json.error || "Gagal membuat tautan isi data.");
      if (json.sharePath) {
        setGeneratedSharePath(json.sharePath);
      }
      await refreshOverview();
      toast.success("Tautan isi data gratis berhasil dibuat.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal membuat tautan isi data."));
    } finally {
      setCreatingLink(false);
    }
  };

  const handleRevokeLink = async (link: InvitationEditLinkSummary) => {
    setFeedback(null);
    try {
      const res = await fetch("/api/business/edit-links", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: workspace.id, linkId: link.id }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal mencabut tautan isi data.");
      await refreshOverview();
      toast.success("Tautan isi data berhasil dicabut.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mencabut tautan isi data."));
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended || savingProfile) return;
    setFeedback(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/business/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspace.id,
          businessName: businessName.trim(),
          city: city.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim(),
          description: description.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui profil reseller.");
      await refreshOverview();
      toast.success("Profil reseller berhasil diperbarui.");
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memperbarui profil reseller.") });
    } finally {
      setSavingProfile(false);
    }
  };

  const copyShareUrl = async (path: string) => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    await navigator.clipboard.writeText(fullUrl).catch(() => undefined);
    setCopiedPath(true);
    toast.success("Tautan isi data berhasil disalin.");
    setTimeout(() => setCopiedPath(false), 2000);
  };

  const activeCount = invitations.filter((i) => i.status === "published" && !i.isExpired).length;
  const expiredCount = invitations.filter((i) => Boolean(i.isExpired)).length;
  const draftCount = invitations.filter((i) => i.status === "draft").length;
  const pointsUsed = (pointSnapshot?.ledger ?? [])
    .filter((entry) => entry.entryType === "consume")
    .reduce((sum, entry) => sum + entry.points, 0);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      {/* Espresso-ink reseller studio masthead */}
      <section
        aria-label="Ringkasan dashboard reseller"
        className="bg-[var(--surface-ink)] text-[var(--surface-ink-fg)] border-b border-[var(--surface-ink-border)]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="font-body text-[11px] uppercase tracking-[0.22em] text-[var(--surface-ink-muted)]">
              Dashboard Reseller
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-light tracking-[-0.01em] text-[var(--surface-ink-fg)] leading-[1.08]">
              {workspace.name}
            </h1>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="inline-flex items-center gap-2 font-body text-xs text-[var(--surface-ink-muted)]">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    isSuspended ? "bg-[var(--status-error)]" : "bg-[var(--status-success)]"
                  }`}
                />
                {isSuspended ? "Akun Ditangguhkan" : "Akun Aktif"}
              </span>
              <span aria-hidden="true" className="text-[var(--surface-ink-border)]">·</span>
              <span className="font-body text-xs text-[var(--surface-ink-muted)] tabular-nums">
                Saldo: <strong className="text-[var(--surface-ink-fg)] font-medium">{formatPoints(availablePoints)} poin</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => void refreshOverview()}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 border border-[var(--surface-ink-border)] text-[var(--surface-ink-fg)] font-body text-xs uppercase tracking-[0.12em] hover:border-[var(--surface-ink-muted)] transition-colors whitespace-nowrap"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Muat Ulang
            </button>
            <button
              type="button"
              onClick={() => setTab("create")}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2 bg-[var(--surface-ink-fg)] text-[var(--surface-ink)] font-body text-xs uppercase tracking-[0.12em] font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Plus size={14} aria-hidden="true" />
              Buat Undangan
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {isSuspended && (
        <div className="border border-[var(--status-error-border)] bg-[var(--bg-elevated)] px-4 py-3 flex items-start gap-2.5 font-body text-sm text-[var(--status-error)]">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Akun reseller Anda sedang ditangguhkan oleh admin platform. Pembuatan undangan baru dan
            aktivasi poin sementara dinonaktifkan.
          </span>
        </div>
      )}

      {feedback && (
        <InlineFeedback
          kind={feedback.kind === "err" ? "error" : "success"}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Editorial underline reseller navigation rail */}
      <nav
        aria-label="Navigasi Reseller"
        className="flex items-center gap-5 sm:gap-7 border-b border-[var(--border)] overflow-x-auto no-scrollbar"
      >
        {RESELLER_NAV.map((item) => {
          const isActive = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => setTab(item.key)}
              className={`whitespace-nowrap shrink-0 pb-3.5 min-h-[44px] inline-flex items-end font-body text-sm border-b-2 transition-colors ${
                isActive
                  ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* 1. Ringkasan */}
      {tab === "summary" && (
        <section className="space-y-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
            <div className="py-6 sm:px-5 first:sm:pl-0 space-y-1">
              <p className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-tertiary)]">Poin Tersedia</p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {formatPoints(availablePoints)}
              </p>
            </div>
            <div className="py-6 sm:px-5 space-y-1">
              <p className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-tertiary)]">Poin Terpakai</p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {formatPoints(pointsUsed)}
              </p>
            </div>
            <div className="py-6 sm:px-5 space-y-1">
              <p className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-tertiary)]">Undangan Aktif</p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {activeCount}
              </p>
            </div>
            <div className="py-6 sm:px-5 space-y-1">
              <p className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-tertiary)]">Aktivasi Ulang</p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {expiredCount}
              </p>
            </div>
            <div className="py-6 sm:px-5 last:sm:pr-0 space-y-1">
              <p className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-tertiary)]">Draft Tersimpan</p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {draftCount}
              </p>
            </div>
          </div>

          <div className="bg-[var(--surface-linen)] border border-[var(--border)] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-xl">
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Langkah Cepat
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Membuat draft, mengganti desain, dan mengedit konten gratis. 1 poin hanya digunakan
                saat publikasi atau aktivasi ulang selama {RESELLER_POINT_POLICY.publicationMonths}{" "}
                bulan.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setTab("create")}
                className="btn-editorial-filled !w-auto min-h-[44px] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus size={14} aria-hidden="true" />
                Buat Undangan
              </button>
              <button
                type="button"
                onClick={() => setTab("points")}
                className="btn-editorial-sm min-h-[44px] whitespace-nowrap"
              >
                Kelola &amp; Beli Poin
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 2. Undangan */}
      {tab === "invitations" && (
        <section className="space-y-6">
          {invitations.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border)]">
              <div
                className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
                role="group"
                aria-label="Filter status undangan reseller"
              >
                {(
                  [
                    ["all", "Semua"],
                    ["active", "Aktif"],
                    ["draft", "Draft"],
                    ["expired", "Kedaluwarsa"],
                  ] as const
                ).map(([key, label]) => {
                  const isSelected = invFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setInvFilter(key)}
                      className={`whitespace-nowrap shrink-0 pb-3 min-h-[44px] inline-flex items-end font-body text-sm border-b-2 transition-colors ${
                        isSelected
                          ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                          : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {invitations.length > 1 && (
                <div className="relative w-full sm:w-64 pb-3">
                  <Search
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-[calc(50%-6px)] -translate-y-1/2 text-[var(--text-tertiary)]"
                  />
                  <input
                    type="search"
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder="Cari nama klien atau tautan..."
                    aria-label="Cari undangan klien"
                    className="input-box pl-9 min-h-[44px]"
                  />
                </div>
              )}
            </div>
          )}

          {loading && invitations.length === 0 ? (
            <TableSkeleton rows={4} cols={4} />
          ) : invitations.length === 0 ? (
            <EmptyState
              eyebrow="Undangan"
              title="Belum ada undangan"
              description="Buat draft undangan pertama Anda secara gratis melalui menu Buat Undangan."
              action={
                <button
                  type="button"
                  onClick={() => setTab("create")}
                  className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[42px]"
                >
                  Buat Undangan Pertama
                </button>
              }
            />
          ) : (() => {
            const q = invSearch.trim().toLowerCase();
            const visibleInvitations = invitations.filter((inv) => {
              const isActive = inv.status === "published" && !inv.isExpired;
              if (invFilter === "active" && !isActive) return false;
              if (invFilter === "draft" && inv.status !== "draft") return false;
              if (invFilter === "expired" && !inv.isExpired) return false;
              if (!q) return true;
              return inv.title.toLowerCase().includes(q) || inv.slug.toLowerCase().includes(q);
            });
            if (visibleInvitations.length === 0) {
              return (
                <EmptyState
                  title="Tidak ada undangan yang cocok"
                  description="Ubah filter status atau kata kunci pencarian untuk melihat undangan klien lainnya."
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        setInvSearch("");
                        setInvFilter("all");
                      }}
                      className="btn-editorial-sm"
                    >
                      Reset Filter
                    </button>
                  }
                />
              );
            }
            return (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
              <table className="w-full text-left font-body text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Undangan</th>
                    <th className="px-4 py-3 font-medium">Tautan Undangan</th>
                    <th className="px-4 py-3 font-medium">Status &amp; Masa Aktif</th>
                    <th className="px-4 py-3 font-medium">Tambahan</th>
                    <th className="px-4 py-3 font-medium text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {visibleInvitations.map((inv) => {
                    const expiresLabel = formatShortDate(inv.expiresAt);
                    const isActivePublished = inv.status === "published" && !inv.isExpired;
                    return (
                      <tr key={inv.id} className="hover:bg-[var(--bg-secondary)]/40">
                        <td className="px-4 py-3">
                          <p className="text-[var(--text-primary)]">{inv.title}</p>
                          {inv.primaryEventDate && (
                            <p className="text-xs text-[var(--text-tertiary)] tabular-nums">
                              {inv.primaryEventDate}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          /i/{inv.slug}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="space-y-0.5">
                            <StatusText
                              tone={
                                inv.status === "suspended"
                                  ? "error"
                                  : inv.isExpired
                                    ? "warning"
                                    : isActivePublished
                                      ? "success"
                                      : "neutral"
                              }
                              label={
                                inv.status === "suspended"
                                  ? "Ditangguhkan"
                                  : inv.isExpired
                                    ? "Kedaluwarsa"
                                    : isActivePublished
                                      ? "Aktif"
                                      : "Draft"
                              }
                            />
                            {isActivePublished && expiresLabel && (
                              <p className="text-[11px] text-[var(--text-tertiary)] tabular-nums">
                                Aktif s.d. {expiresLabel}
                              </p>
                            )}
                            {inv.isExpired && (
                              <p className="text-[11px] text-[var(--text-tertiary)]">
                                {expiresLabel ? `Berakhir ${expiresLabel} · ` : ""}
                                Perlu aktivasi ulang
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {(() => {
                            const hasBooth = Boolean(inv.addons?.photoBooth);
                            const hasWall = Boolean(inv.addons?.photoWall);
                            if (hasBooth && hasWall) {
                              return <StatusText tone="success" label="Booth & Wall aktif" />;
                            }
                            if (hasBooth) {
                              return <StatusText tone="success" label="PhotoBooth aktif" />;
                            }
                            if (hasWall) {
                              return <StatusText tone="success" label="PhotoWall aktif" />;
                            }
                            return (
                              <button
                                type="button"
                                onClick={() => setTab("points")}
                                className="font-body text-xs text-[var(--text-tertiary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
                              >
                                Layanan tambahan belum aktif
                              </button>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Link
                              href={`/dashboard/${inv.id}`}
                              className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5 inline-flex items-center"
                            >
                              Edit
                            </Link>
                            <Link
                              href={`/dashboard/${inv.id}?tab=operations`}
                              className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5 inline-flex items-center gap-1"
                            >
                              <Users size={12} aria-hidden="true" />
                              Tamu
                            </Link>
                            {(inv.status === "draft" || isActivePublished || inv.isExpired) &&
                              !isSuspended && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLinkTargetInv(inv);
                                    setLinkScopes(["content"]);
                                    setGeneratedSharePath(null);
                                  }}
                                  className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5 inline-flex items-center gap-1"
                                >
                                  <Link2 size={12} aria-hidden="true" />
                                  Tautan Klien
                                </button>
                              )}
                            {inv.status === "draft" && !isSuspended && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPublishTarget({
                                    id: inv.id,
                                    title: inv.title,
                                    slug: inv.slug,
                                    mode: "publish",
                                    expiresAt: null,
                                  })
                                }
                                className="btn-editorial-filled !w-auto !min-h-[32px] !py-1 !px-3 inline-flex items-center gap-1 text-xs"
                              >
                                <Send size={12} aria-hidden="true" />
                                Terbitkan (1 Poin)
                              </button>
                            )}
                            {inv.isExpired && !isSuspended && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPublishTarget({
                                    id: inv.id,
                                    title: inv.title,
                                    slug: inv.slug,
                                    mode: "reactivate",
                                    expiresAt: inv.expiresAt ?? null,
                                  })
                                }
                                className="btn-editorial-filled !w-auto !min-h-[32px] !py-1 !px-3 inline-flex items-center gap-1 text-xs"
                              >
                                <RotateCw size={12} aria-hidden="true" />
                                Aktifkan Ulang (1 Poin)
                              </button>
                            )}
                            {isActivePublished && (
                              <Link
                                href={`/i/${inv.slug}`}
                                target="_blank"
                                className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5 inline-flex items-center gap-1"
                              >
                                <ExternalLink size={12} aria-hidden="true" />
                                Lihat
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            );
          })()}

          {/* Active Edit Links list */}
          {editLinks.length > 0 && (
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)]">
              <div className="border-b border-[var(--border-subtle)] px-6 py-3.5">
                <h3 className="font-display text-lg font-light text-[var(--text-primary)]">
                  Riwayat Tautan Isi Data Klien
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-body text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Label</th>
                      <th className="px-4 py-2.5 font-medium">Izin</th>
                      <th className="px-4 py-2.5 font-medium">Berakhir</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {editLinks.map((link) => (
                      <tr key={link.id}>
                        <td className="px-4 py-2.5 text-[var(--text-primary)]">{link.label}</td>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          {formatEditLinkScopeSummary(link.scopes)}
                        </td>
                        <td className="px-4 py-2.5 tabular-nums text-[var(--text-tertiary)]">
                          {new Date(link.expiresAt).toLocaleDateString("id-ID")}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusText
                            tone={link.active ? "success" : "neutral"}
                            label={link.active ? "Aktif" : "Dicabut / Kedaluwarsa"}
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {link.active && (
                            <button
                              type="button"
                              onClick={() => setRevokeTarget(link)}
                              className="inline-flex items-center gap-1 text-[var(--status-error)] hover:underline"
                            >
                              <Trash2 size={12} aria-hidden="true" />
                              Cabut
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Buat Undangan */}
      {tab === "create" && (
        <section className="max-w-2xl">
          <form
            onSubmit={handleCreateDraft}
            className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5"
          >
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Buat Draft Undangan Baru
              </h2>
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Pembuatan draft tidak memotong poin. Seluruh template dan fitur standar terbuka
                penuh; 1 poin hanya digunakan saat publikasi.
              </p>
            </div>

            <label className="block space-y-1.5">
              <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Judul Undangan *
              </span>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Contoh: Pernikahan Rina & Dimas"
                className="input-box"
                disabled={isSuspended}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Alamat Tautan Undangan *
              </span>
              <input
                type="text"
                required
                maxLength={81}
                value={slug}
                onChange={(e) =>
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                }
                placeholder="rina-dimas"
                className="input-box font-mono text-xs"
                disabled={isSuspended}
              />
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Alamat publik setelah terbit: /i/{slug || "nama-pasangan"}
              </p>
            </label>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Nama Mempelai Wanita
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                  placeholder="Rina"
                  className="input-box"
                  disabled={isSuspended}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Nama Mempelai Pria
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                  placeholder="Dimas"
                  className="input-box"
                  disabled={isSuspended}
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Tanggal Acara
                </span>
                <input
                  type="date"
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                  className="input-box"
                  disabled={isSuspended}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Template Awal (Semua Tersedia)
                </span>
                <select
                  value={starterKey}
                  onChange={(e) => setStarterKey(e.target.value)}
                  className="input-box"
                  disabled={isSuspended}
                >
                  {STARTER_TEMPLATE_OPTIONS.map((tpl) => (
                    <option key={tpl.key} value={tpl.key}>
                      {tpl.label} — {tpl.categoryLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {(() => {
              const selectedTpl =
                STARTER_TEMPLATE_OPTIONS.find((tpl) => tpl.key === starterKey) ??
                STARTER_TEMPLATE_OPTIONS[0]!;
              return (
                <div className="flex items-center gap-4 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                  <div className="w-20 aspect-[4/3] shrink-0 overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvePreviewImageUrl(selectedTpl.previewImage, 384)}
                      alt={`Pratinjau ${selectedTpl.label}`}
                      width={320}
                      height={240}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_22%]"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-display text-lg text-[var(--text-primary)] leading-tight truncate">
                      {selectedTpl.label}
                    </p>
                    <p className="font-body text-xs text-[var(--text-secondary)]">
                      <span className="text-[var(--accent)] font-medium">Termasuk Reseller</span>
                      {" · "}
                      {selectedTpl.categoryLabel}
                    </p>
                    <Link
                      href={`/templates/${selectedTpl.key}?from=business`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
                    >
                      Lihat pratinjau
                      <ExternalLink size={11} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })()}

            <button
              type="submit"
              disabled={isSuspended || creating}
              className="btn-editorial-filled !w-auto !px-7 !py-3 disabled:opacity-50"
            >
              {creating ? "Menyimpan Draft…" : "Simpan Draft Gratis"}
            </button>
          </form>
        </section>
      )}

      {/* 4. Poin */}
      {tab === "points" && (
        <LazyResellerPointsPanel
          workspaceId={workspace.id}
          accountStatus={workspace.status}
          invitations={invitations}
          initialSnapshot={pointSnapshot}
          midtransConfig={midtransConfig}
          onUpdated={refreshOverview}
        />
      )}

      {/* 5. Sistem Poin */}
      {tab === "policy" && (
        <section className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Sistem Poin Prabayar Reseller
            </h2>
            <p className="font-body text-sm text-[var(--text-secondary)] max-w-[65ch]">
              Anda bebas menentukan harga jual kepada pelanggan Anda sendiri. Pelanggan membayar
              langsung kepada Anda tanpa komisi, bagi hasil, maupun payout dari KalaNikah.
            </p>
          </div>

          <div className="grid md:grid-cols-2 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
            <article className="p-8 space-y-4">
              <p className="font-body text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
                Publikasi &amp; Aktivasi Ulang
              </p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {RESELLER_POINT_POLICY.pointsPerPublish} Poin
                <span className="font-body text-sm text-[var(--text-tertiary)]">
                  {" "}
                  / {RESELLER_POINT_POLICY.publicationMonths} bulan aktif
                </span>
              </p>
              <ul className="space-y-2 font-body text-sm text-[var(--text-secondary)]">
                <li>Berlaku sama untuk publikasi pertama dan aktivasi ulang</li>
                <li>Seluruh template dan fitur standar terbuka (musik, lirik, mini game)</li>
                <li>PhotoBooth &amp; PhotoWall tersedia sebagai layanan tambahan opsional dengan saldo poin yang sama</li>
                <li>Jumlah tamu tidak dibatasi</li>
                <li>Tidak ada pemotongan poin otomatis saat masa aktif berakhir</li>
              </ul>
            </article>

            <article className="p-8 space-y-4">
              <p className="font-body text-xs uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                Gratis Tanpa Potongan Poin
              </p>
              <p className="font-display text-4xl font-light text-[var(--text-primary)]">
                0 Poin
                <span className="font-body text-sm text-[var(--text-tertiary)]">
                  {" "}
                  / draft &amp; edit aktif
                </span>
              </p>
              <ul className="space-y-2 font-body text-sm text-[var(--text-secondary)]">
                <li>Pembuatan draft, ganti template, dan pratinjau undangan gratis</li>
                <li>Edit seluruh konten undangan selama masa aktif 6 bulan gratis</li>
                <li>Tautan isi data sementara untuk klien (/share/edit) gratis</li>
                <li>Jika kedaluwarsa, data tetap tersimpan aman untuk diaktifkan ulang kapan saja</li>
              </ul>
            </article>
          </div>
        </section>
      )}

      {/* 6. Profil Reseller */}
      {tab === "profile" && (
        <section className="max-w-2xl">
          <form
            onSubmit={handleSaveProfile}
            className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5"
          >
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Profil Reseller
              </h2>
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Status akun reseller: {isSuspended ? "Ditangguhkan" : "Aktif"}.
              </p>
            </div>

            <label className="block space-y-1.5">
              <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Nama Usaha *
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                disabled={isSuspended}
                className="input-box"
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Kota
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  disabled={isSuspended}
                  className="input-box"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  WhatsApp
                </span>
                <input
                  type="text"
                  maxLength={30}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  disabled={isSuspended}
                  className="input-box"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Email Usaha
              </span>
              <input
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSuspended}
                className="input-box"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Keterangan Usaha
              </span>
              <textarea
                rows={3}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSuspended}
                className="input-box"
              />
            </label>

            <button
              type="submit"
              disabled={isSuspended || savingProfile}
              className="btn-editorial-filled !w-auto !px-7 !py-3 disabled:opacity-50"
            >
              {savingProfile ? "Menyimpan…" : "Simpan Profil"}
            </button>
          </form>
        </section>
      )}

      {/* Modal: Create free customer-assisted edit link */}
      <ModalDialog
        open={linkTargetInv !== null}
        size="md"
        title="Buat Tautan Isi Data Klien (Gratis)"
        description={
          linkTargetInv
            ? `${linkTargetInv.title} (/i/${linkTargetInv.slug}) — Pasangan hanya dapat mengisi data teks/foto tanpa melihat informasi poin maupun akun reseller.`
            : undefined
        }
        busy={creatingLink}
        onClose={() => {
          setLinkTargetInv(null);
          setGeneratedSharePath(null);
        }}
      >
        <form onSubmit={handleCreateEditLink} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">Label</span>
              <input
                type="text"
                maxLength={120}
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                className="input-box"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">
                Masa Berlaku (hari)
              </span>
              <input
                type="number"
                min={1}
                max={90}
                value={linkDays}
                onChange={(e) => setLinkDays(e.target.value)}
                className="input-box tabular-nums"
              />
            </label>
          </div>
          <div className="space-y-2.5">
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Izin Akses Klien (tanpa menampilkan saldo poin atau akun reseller)
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {ALLOWED_EDIT_LINK_SCOPES.map((scope) => {
                const impliedByOther =
                  scope === "guests_read" &&
                  linkScopes.some((s) =>
                    [
                      "guests_write",
                      "guests_delete",
                      "guests_import_export",
                      "guests_share",
                    ].includes(s)
                  );
                const checked = linkScopes.includes(scope) || impliedByOther;
                return (
                  <label
                    key={scope}
                    className="flex items-start gap-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)]/40 p-2.5 cursor-pointer hover:border-[var(--border)]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={impliedByOther}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...linkScopes, scope]
                          : linkScopes.filter((s) => s !== scope);
                        setLinkScopes(sanitizeEditLinkScopes(next));
                      }}
                      className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                    />
                    <span className="min-w-0 space-y-0.5">
                      <span className="block font-body text-xs font-medium text-[var(--text-primary)]">
                        {EDIT_LINK_SCOPE_LABELS[scope]}
                      </span>
                      <span className="block font-body text-[11px] text-[var(--text-tertiary)] leading-snug">
                        {EDIT_LINK_SCOPE_HINTS[scope]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {generatedSharePath && (
            <div className="border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4 flex flex-wrap items-center justify-between gap-3">
              <code className="font-mono text-xs text-[var(--text-primary)] break-all">
                {generatedSharePath}
              </code>
              <button
                type="button"
                onClick={() => void copyShareUrl(generatedSharePath)}
                className="btn-editorial-sm inline-flex items-center gap-1.5"
              >
                {copiedPath ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                {copiedPath ? "Tersalin" : "Salin Tautan"}
              </button>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={creatingLink}
              onClick={() => {
                setLinkTargetInv(null);
                setGeneratedSharePath(null);
              }}
              className="btn-editorial-sm"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={creatingLink}
              className="btn-editorial-filled !w-auto !px-6"
            >
              {creatingLink ? "Membuat…" : "Buat Tautan"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Publish or Reactivate with 1 reseller point */}
      <ResellerPublishDialog
        open={publishTarget !== null}
        workspaceId={workspace.id}
        target={publishTarget}
        availablePoints={availablePoints}
        accountStatus={workspace.status}
        onClose={() => setPublishTarget(null)}
        onPublished={refreshOverview}
      />

      <ConfirmDialog
        open={revokeTarget !== null}
        title="Cabut tautan isi data?"
        description="Pasangan tidak akan lagi dapat membuka tautan sementara ini setelah dicabut."
        confirmLabel="Cabut Tautan"
        destructive
        onCancel={() => setRevokeTarget(null)}
        onConfirm={() => {
          const target = revokeTarget;
          setRevokeTarget(null);
          if (target) void handleRevokeLink(target);
        }}
      />
      </div>
    </div>
  );
}
