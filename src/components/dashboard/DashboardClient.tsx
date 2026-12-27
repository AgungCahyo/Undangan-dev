"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  Eye,
  Link2,
  MoreVertical,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import {
  STARTER_TEMPLATE_OPTIONS,
  type StarterTemplateKey,
} from "@/src/modules/invitations/template-options";
import { themes } from "@/src/data/theme";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import type {
  DashboardInvitationSummary,
  WorkspaceSummary,
} from "@/src/modules/invitations/supabase-repository";
import type { EntitlementsMap } from "@/src/modules/billing/packages-catalog";
import {
  deriveCustomerInvitationStatus,
  type CustomerStatusOrderInput,
} from "@/src/modules/billing/customer-status";
import { getErrorMessage } from "@/src/lib/errors";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { TemplateCatalogBrowser } from "@/src/components/templates/TemplateCatalogBrowser";
import { TemplatePreviewModal } from "@/src/components/templates/TemplatePreviewModal";
import type { PublicTemplateSummary } from "@/src/components/templates/TemplateCatalogCard";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  StatusText,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import type { DashboardInvitationPreview } from "@/app/dashboard/page";

export type DashboardView = "templates" | "invitations";

interface DashboardClientProps {
  userEmail: string;
  workspaces: WorkspaceSummary[];
  tenantType?: "personal" | "reseller" | "whitelabel";
  canSwitchWorkspace?: boolean;
  templates?: readonly PublicTemplateSummary[];
  initialInvitations: DashboardInvitationSummary[];
  entitlementsByInvitationId?: Record<string, EntitlementsMap>;
  previewByInvitationId?: Record<string, DashboardInvitationPreview>;
  orders?: CustomerStatusOrderInput[];
  schemaError?: string;
  initialTemplateKey?: StarterTemplateKey;
  initialView?: DashboardView;
}

function slugifySuggestion(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function DashboardClient({
  userEmail,
  workspaces,
  tenantType = "personal",
  canSwitchWorkspace = false,
  templates = [],
  initialInvitations,
  entitlementsByInvitationId,
  previewByInvitationId,
  orders = [],
  schemaError,
  initialTemplateKey,
  initialView,
}: DashboardClientProps) {
  const router = useRouter();
  const toast = useToast();
  const createPanelRef = useRef<HTMLElement | null>(null);

  const defaultView: DashboardView =
    initialView ??
    (initialTemplateKey || initialInvitations.length === 0 ? "templates" : "invitations");

  const [activeView, setActiveView] = useState<DashboardView>(defaultView);
  const [invitations, setInvitations] = useState<DashboardInvitationSummary[]>(initialInvitations);
  const [showCreate, setShowCreate] = useState(Boolean(initialTemplateKey) && !schemaError);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft" | "archived">("all");
  const [archiveTarget, setArchiveTarget] = useState<DashboardInvitationSummary | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [editingSlugId, setEditingSlugId] = useState<string | null>(null);
  const [slugDraft, setSlugDraft] = useState("");
  const [savingSlugId, setSavingSlugId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [starterKey, setStarterKey] = useState<StarterTemplateKey>(
    initialTemplateKey ?? templates[0]?.key ?? "botanical-sage"
  );
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [weddingDate, setWeddingDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<PublicTemplateSummary | null>(null);

  const activeWorkspace = workspaces[0];

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.key === starterKey) ?? templates[0] ?? null,
    [templates, starterKey]
  );

  const selectedFallbackOption = useMemo(
    () =>
      STARTER_TEMPLATE_OPTIONS.find((t) => t.key === starterKey) ?? STARTER_TEMPLATE_OPTIONS[0]!,
    [starterKey]
  );

  const archivedCount = useMemo(
    () => invitations.filter((i) => i.status === "archived").length,
    [invitations]
  );

  const publishedCount = useMemo(
    () => invitations.filter((i) => i.status === "published").length,
    [invitations]
  );

  const draftCount = useMemo(
    () => invitations.filter((i) => i.status === "draft").length,
    [invitations]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invitations.filter((inv) => {
      if (statusFilter === "all" && inv.status === "archived") return false;
      if (statusFilter === "published" && inv.status !== "published") return false;
      if (statusFilter === "draft" && inv.status !== "draft") return false;
      if (statusFilter === "archived" && inv.status !== "archived") return false;
      if (!q) return true;
      return (
        inv.title.toLowerCase().includes(q) ||
        inv.slug.toLowerCase().includes(q)
      );
    });
  }, [invitations, search, statusFilter]);

  const dashboardTabs = useMemo(
    () =>
      [
        { key: "templates" as const, label: "Pilih Desain", count: templates.length },
        { key: "invitations" as const, label: "Undangan Saya", count: invitations.length },
      ] as const,
    [templates.length, invitations.length]
  );

  const handleSelectTemplate = useCallback((key: StarterTemplateKey) => {
    setStarterKey(key);
    setActiveView("templates");
    setShowCreate(true);
    setError(null);
    requestAnimationFrame(() => {
      createPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  const renderTemplateActions = useCallback(
    (item: PublicTemplateSummary) => {
      const isSelected = showCreate && starterKey === item.key;
      return (
        <>
          <button
            type="button"
            onClick={() => setPreviewTemplate(item)}
            className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
          >
            <Eye size={13} strokeWidth={1.7} aria-hidden="true" />
            Lihat Contoh
          </button>
          <button
            type="button"
            onClick={() => handleSelectTemplate(item.key)}
            className={`${
              isSelected
                ? "btn-editorial-sm border-[var(--text-primary)] text-[var(--text-primary)]"
                : "btn-editorial-filled !w-auto !py-2.5 !px-4"
            } inline-flex items-center justify-center min-h-[44px] whitespace-nowrap`}
          >
            {isSelected ? "Dipilih" : "Pilih Desain"}
          </button>
        </>
      );
    },
    [handleSelectTemplate, showCreate, starterKey]
  );

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifySuggestion(val));
    }
  };

  const handleCopyLink = async (inv: DashboardInvitationSummary) => {
    const url = `${window.location.origin}/i/${inv.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(inv.id);
      toast.success("Tautan undangan publik berhasil disalin.");
      setTimeout(() => setCopiedId((prev) => (prev === inv.id ? null : prev)), 2200);
    } catch {
      toast.error(`Tidak dapat menyalin otomatis. Tautan publik Anda: ${url}`);
    }
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace?.id,
          slug: slug.trim().toLowerCase(),
          title: title.trim(),
          starterKey,
          brideName: brideName.trim() || undefined,
          groomName: groomName.trim() || undefined,
          weddingDate: weddingDate || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        invitation?: DashboardInvitationSummary;
        error?: string;
      };
      if (!res.ok || !json.invitation) {
        throw new Error(json.error || "Gagal membuat undangan.");
      }

      setInvitations((prev) => [json.invitation!, ...prev]);
      router.push(`/dashboard/${json.invitation.id}`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal membuat undangan baru."));
      setSubmitting(false);
    }
  };

  const handleArchive = async (inv: DashboardInvitationSummary) => {
    if (archivingId || inv.isLegacyRoot) return;
    setArchivingId(inv.id);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${inv.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive" }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengarsipkan undangan.");
      }
      setInvitations((prev) =>
        prev.map((item) => (item.id === inv.id ? { ...item, status: "archived" } : item))
      );
      setArchiveTarget(null);
      toast.success(
        `Undangan "${inv.title}" diarsipkan. Anda dapat memulihkannya kapan saja dari tab Diarsipkan.`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengarsipkan undangan."));
    } finally {
      setArchivingId(null);
    }
  };

  const handleRestore = async (inv: DashboardInvitationSummary) => {
    if (restoringId) return;
    setRestoringId(inv.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${inv.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore" }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Gagal memulihkan undangan.");
      }
      setInvitations((prev) =>
        prev.map((item) => (item.id === inv.id ? { ...item, status: "draft" } : item))
      );
      toast.success(`Undangan "${inv.title}" dipulihkan sebagai Draft.`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memulihkan undangan."));
    } finally {
      setRestoringId(null);
    }
  };

  const handleDuplicate = async (inv: DashboardInvitationSummary) => {
    if (duplicatingId) return;
    setDuplicatingId(inv.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${inv.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        invitation?: DashboardInvitationSummary;
        error?: string;
      };
      if (!res.ok || !json.invitation) {
        throw new Error(json.error || "Gagal menduplikasi undangan.");
      }
      setInvitations((prev) => [json.invitation!, ...prev]);
      setStatusFilter("all");
      toast.success(
        `Salinan draft "${json.invitation.title}" berhasil dibuat (/i/${json.invitation.slug}).`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menduplikasi undangan."));
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleSaveSlug = async (inv: DashboardInvitationSummary) => {
    const clean = slugDraft.trim().toLowerCase();
    if (!clean || savingSlugId) return;
    setSavingSlugId(inv.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${inv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: clean }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        slug?: string;
        previousSlug?: string;
        error?: string;
      };
      if (!res.ok || !json.slug) {
        throw new Error(json.error || "Gagal memperbarui alamat tautan.");
      }
      setInvitations((prev) =>
        prev.map((item) => (item.id === inv.id ? { ...item, slug: json.slug! } : item))
      );
      setEditingSlugId(null);
      setSlugDraft("");
      toast.success(
        inv.status === "published" && json.previousSlug && json.previousSlug !== json.slug
          ? `Alamat tautan diubah ke /i/${json.slug}. Tautan lama otomatis dialihkan.`
          : `Alamat tautan berhasil diubah ke /i/${json.slug}.`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memperbarui alamat tautan."));
    } finally {
      setSavingSlugId(null);
    }
  };

  const previewSlug = slug.trim().toLowerCase() || "nama-pasangan";
  const selectedLabel = selectedTemplate?.label ?? selectedFallbackOption.label;
  const selectedSlug = selectedTemplate?.slug ?? selectedFallbackOption.key;
  const selectedRawImage = selectedTemplate?.previewImage ?? selectedFallbackOption.previewImage;
  const selectedImgSrc = resolvePreviewImageUrl(selectedRawImage, 640);
  const selectedPalette = selectedTemplate ? themes[selectedTemplate.theme] : null;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <WorkspaceHeader
        active="invitations"
        workspaceName={activeWorkspace?.name || "Undangan Saya"}
        userEmail={userEmail}
        tenantType={tenantType}
        canSwitchWorkspace={canSwitchWorkspace}
      />

      {!schemaError ? (
        <section
          aria-label="Ringkasan studio undangan"
          className="bg-[var(--surface-ink)] text-[var(--surface-ink-fg)] border-b border-[var(--surface-ink-border)]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-11 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="font-body text-[11px] uppercase tracking-[0.22em] text-[var(--surface-ink-muted)]">
                {tenantType === "personal"
                  ? "Studio Pasangan"
                  : activeWorkspace?.name || "Studio Undangan"}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-light tracking-[-0.01em] text-[var(--surface-ink-fg)] leading-[1.08]">
                {activeView === "templates" ? "Pilih Desain" : "Undangan Saya"}
              </h1>
              <p className="font-body text-sm text-[var(--surface-ink-muted)] leading-relaxed">
                {activeView === "templates"
                  ? "Coba semua desain gratis di draft — pilih paket dan bayar hanya saat undangan siap diterbitkan."
                  : "Kelola undangan aktif, lanjutkan draft, atau pantau konfirmasi tamu Anda."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 shrink-0">
              {invitations.length > 0 ? (
                <div className="flex items-center gap-5 font-body text-xs text-[var(--surface-ink-muted)] tabular-nums border-r border-[var(--surface-ink-border)] pr-5">
                  <span>
                    <strong className="font-display text-2xl font-light text-[var(--surface-ink-fg)] mr-1.5 align-middle">
                      {publishedCount}
                    </strong>
                    Aktif
                  </span>
                  <span>
                    <strong className="font-display text-2xl font-light text-[var(--surface-ink-fg)] mr-1.5 align-middle">
                      {draftCount}
                    </strong>
                    Draft
                  </span>
                </div>
              ) : (
                <span className="font-body text-xs text-[var(--surface-ink-muted)] tabular-nums">
                  {templates.length} desain tersedia
                </span>
              )}

              {activeView === "invitations" ? (
                <button
                  type="button"
                  onClick={() => setActiveView("templates")}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[44px] px-5 py-2.5 bg-[var(--surface-ink-fg)] text-[var(--surface-ink)] font-body text-xs uppercase tracking-[0.14em] font-medium hover:opacity-90 transition-opacity"
                >
                  <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
                  Pilih Desain
                </button>
              ) : invitations.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setActiveView("invitations")}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[44px] px-5 py-2.5 border border-[var(--surface-ink-border)] text-[var(--surface-ink-fg)] font-body text-xs uppercase tracking-[0.14em] hover:border-[var(--surface-ink-muted)] transition-colors"
                >
                  Lihat Undangan Saya
                </button>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
        {schemaError ? (
          <InlineFeedback kind="warning" message={`Konfigurasi database diperlukan: ${schemaError}`} />
        ) : (
          <>
            {/* Editorial underline navigation rail matching catalog */}
            <nav
              aria-label="Navigasi studio undangan"
              className="flex items-center gap-6 sm:gap-8 border-b border-[var(--border)] overflow-x-auto no-scrollbar"
            >
              {dashboardTabs.map((tab) => {
                const isActive = activeView === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      setActiveView(tab.key);
                      setError(null);
                    }}
                    className={`whitespace-nowrap shrink-0 pb-3.5 min-h-[44px] inline-flex items-end gap-2 font-body text-sm border-b-2 transition-colors ${
                      isActive
                        ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </nav>

            {notice && !showCreate ? (
              <InlineFeedback kind="success" message={notice} onDismiss={() => setNotice(null)} />
            ) : null}

            {error && !showCreate ? (
              <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
            ) : null}

            {activeView === "templates" ? (
              <div className="space-y-10">
                {showCreate ? (
                  <section
                    ref={createPanelRef}
                    aria-label="Buat draft undangan dari desain"
                    className="scroll-mt-24 border border-[var(--border)] bg-[var(--surface-linen)] p-5 sm:p-8 space-y-6"
                  >
                    <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
                      <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                        <div className="w-24 sm:w-28 aspect-[4/3] shrink-0 overflow-hidden border border-[var(--border)] bg-[var(--bg-secondary)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={selectedImgSrc}
                            alt={`Pratinjau ${selectedLabel}`}
                            width={320}
                            height={240}
                            decoding="async"
                            className="h-full w-full object-cover object-[50%_22%]"
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <p className="font-body text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">
                            Buat Draft dari Desain
                          </p>
                          <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)] leading-tight truncate">
                            {selectedLabel}
                          </h2>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-body text-xs text-[var(--text-secondary)]">
                            {selectedPalette ? (
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className="h-2.5 w-2.5 border border-[var(--border)] shrink-0"
                                  style={{ backgroundColor: selectedPalette.accent }}
                                />
                                {selectedPalette.label}
                              </span>
                            ) : null}
                            <span aria-hidden="true">·</span>
                            {selectedTemplate ? (
                              <button
                                type="button"
                                onClick={() => setPreviewTemplate(selectedTemplate)}
                                className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
                              >
                                Lihat pratinjau penuh
                                <Eye size={11} aria-hidden="true" />
                              </button>
                            ) : (
                              <Link
                                href={`/templates/${selectedSlug}?from=dashboard`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
                              >
                                Lihat pratinjau penuh
                                <ExternalLink size={11} aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                        <button
                          type="button"
                          onClick={() => setShowCreate(false)}
                          aria-label="Tutup form pembuatan undangan"
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center -mr-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] shrink-0"
                        >
                          <X size={18} aria-hidden="true" />
                        </button>
                      </div>

                      <form onSubmit={handleCreate} className="space-y-5">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label htmlFor="create-title" className="eyebrow block mb-1.5">
                              Judul Undangan
                            </label>
                            <input
                              id="create-title"
                              type="text"
                              required
                              value={title}
                              onChange={(e) => handleTitleChange(e.target.value)}
                              placeholder="Mis. Rina & Bagas Wedding"
                              maxLength={120}
                              className="input-box bg-[var(--bg-elevated)]"
                            />
                          </div>
                          <div>
                            <label htmlFor="create-slug" className="eyebrow block mb-1.5">
                              Tautan Undangan
                            </label>
                            <input
                              id="create-slug"
                              type="text"
                              required
                              value={slug}
                              onChange={(e) => {
                                setSlugTouched(true);
                                setSlug(e.target.value.toLowerCase());
                              }}
                              placeholder="rina-bagas"
                              maxLength={81}
                              className="input-box bg-[var(--bg-elevated)] font-mono"
                            />
                            <p className="mt-1.5 font-mono text-[11px] text-[var(--text-tertiary)] truncate">
                              Pratinjau tautan: /i/{previewSlug}
                            </p>
                          </div>
                          <div>
                            <label htmlFor="create-bride" className="eyebrow block mb-1.5">
                              Nama Panggilan Mempelai Wanita
                            </label>
                            <input
                              id="create-bride"
                              type="text"
                              value={brideName}
                              onChange={(e) => setBrideName(e.target.value)}
                              placeholder="Rina"
                              maxLength={40}
                              className="input-box bg-[var(--bg-elevated)]"
                            />
                          </div>
                          <div>
                            <label htmlFor="create-groom" className="eyebrow block mb-1.5">
                              Nama Panggilan Mempelai Pria
                            </label>
                            <input
                              id="create-groom"
                              type="text"
                              value={groomName}
                              onChange={(e) => setGroomName(e.target.value)}
                              placeholder="Bagas"
                              maxLength={40}
                              className="input-box bg-[var(--bg-elevated)]"
                            />
                          </div>
                          <div>
                            <label htmlFor="create-date" className="eyebrow block mb-1.5">
                              Tanggal Acara Utama
                            </label>
                            <input
                              id="create-date"
                              type="date"
                              value={weddingDate}
                              onChange={(e) => setWeddingDate(e.target.value)}
                              className="input-box bg-[var(--bg-elevated)]"
                            />
                          </div>
                        </div>

                        {error ? (
                          <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
                        ) : null}

                        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
                          <button
                            type="button"
                            onClick={() => setShowCreate(false)}
                            className="btn-editorial-sm min-h-[44px] whitespace-nowrap"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            disabled={submitting || !title.trim() || !slug.trim()}
                            className="btn-editorial-filled !w-auto !py-2.5 !px-6 min-h-[44px] whitespace-nowrap"
                          >
                            {submitting ? "Membuat Draft..." : "Buat Draft Undangan"}
                          </button>
                        </div>
                      </form>
                    </section>
                  ) : null}

                {templates.length > 0 ? (
                  <TemplateCatalogBrowser
                    items={templates}
                    selectedKey={showCreate ? starterKey : null}
                    showTierControls={false}
                    onPreview={setPreviewTemplate}
                    renderActions={renderTemplateActions}
                  />
                ) : (
                  <EmptyState
                    title="Koleksi desain belum tersedia"
                    description="Muat ulang halaman beberapa saat lagi untuk melihat koleksi desain KalaNikah."
                  />
                )}
              </div>
            ) : (
              <div className="space-y-8">
                {/* Editorial underline filter rail & search */}
                {invitations.length > 0 ? (
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border)]">
                    <div
                      className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
                      role="group"
                      aria-label="Filter status undangan"
                    >
                      {(
                        [
                          ["all", "Semua"],
                          ["published", "Aktif"],
                          ["draft", "Draft"],
                          ...(archivedCount > 0
                            ? ([["archived", `Diarsipkan (${archivedCount})`]] as const)
                            : []),
                        ] as ReadonlyArray<readonly ["all" | "published" | "draft" | "archived", string]>
                      ).map(([key, label]) => {
                        const isSelected = statusFilter === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setStatusFilter(key)}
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

                    {invitations.length > 1 ? (
                      <div className="relative w-full sm:w-64 pb-3">
                        <Search
                          size={15}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-[calc(50%-6px)] -translate-y-1/2 text-[var(--text-tertiary)]"
                        />
                        <input
                          type="search"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Cari nama pasangan atau tautan..."
                          aria-label="Cari undangan"
                          className="input-box pl-9 min-h-[44px]"
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {invitations.length === 0 ? (
                  <EmptyState
                    eyebrow="Belum ada undangan"
                    title="Mulai dari memilih desain favorit"
                    description="Susun draft gratis sepuasnya — isi data pasangan, acara, dan foto sebelum memutuskan untuk menerbitkan."
                    action={
                      <button
                        type="button"
                        onClick={() => setActiveView("templates")}
                        className="btn-editorial-filled !w-auto !py-2.5 !px-6 min-h-[44px]"
                      >
                        Lihat Koleksi Desain
                      </button>
                    }
                  />
                ) : filtered.length === 0 ? (
                  <EmptyState
                    title="Tidak ada undangan yang cocok"
                    description="Ubah filter status atau kata kunci pencarian untuk melihat undangan lainnya."
                    action={
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("all");
                        }}
                        className="btn-editorial-sm min-h-[44px]"
                      >
                        Reset Filter
                      </button>
                    }
                  />
                ) : (
                  <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
                    {filtered.map((inv) => {
                      const customerStatus = deriveCustomerInvitationStatus({
                        invitation: inv,
                        entitlements: entitlementsByInvitationId?.[inv.id],
                        orders,
                      });
                      const preview = previewByInvitationId?.[inv.id];
                      const statusLabel =
                        customerStatus.statusKey === "free_draft"
                          ? "Draft"
                          : customerStatus.statusKey === "paid_ready"
                            ? "Siap Diterbitkan"
                            : customerStatus.statusKey === "active" && inv.hasUnpublishedChanges
                              ? "Aktif · Perubahan Belum Tayang"
                              : customerStatus.statusLabel;
                      const statusTone =
                        customerStatus.statusKey === "active" && inv.hasUnpublishedChanges
                          ? "warning"
                          : customerStatus.tone;
                      const isCopied = copiedId === inv.id;

                      return (
                        <article
                          key={inv.id}
                          className="py-7 sm:py-8 first:pt-2 overflow-visible flex flex-col sm:flex-row gap-6 sm:gap-8"
                        >
                          {/* Specimen artwork plate */}
                          <div className="sm:w-56 md:w-64 shrink-0 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] relative aspect-[16/10] sm:aspect-[4/3] overflow-hidden self-start w-full">
                            {preview?.coverImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={preview.coverImage}
                                alt={`Sampul ${inv.title}`}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-[50%_22%]"
                              />
                            ) : (
                              <div className="h-full w-full flex flex-col items-center justify-center p-5 text-center bg-[var(--surface-linen)]">
                                <span
                                  className="h-3 w-3 mb-2.5 border border-[var(--border)]"
                                  style={{ backgroundColor: preview?.accentColor ?? "var(--accent)" }}
                                />
                                <span className="font-display text-xl font-light text-[var(--text-primary)] line-clamp-2">
                                  {preview?.coupleLabel ?? inv.title}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Studio details & action hierarchy */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between gap-5">
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                                <StatusText tone={statusTone} label={statusLabel} />
                                <span className="font-mono text-xs text-[var(--text-tertiary)] truncate">
                                  {`/i/${inv.slug}`}
                                </span>
                              </div>

                              <div>
                                <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)] leading-snug">
                                  {inv.title}
                                </h2>
                                <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5">
                                  {customerStatus.hasPaidPlan ? (
                                    <>
                                      <span className="font-medium text-[var(--text-primary)]">
                                        Paket {customerStatus.packageLabel}
                                      </span>
                                      {customerStatus.hasCustomDomainAddon ? " + Domain Pribadi" : ""}
                                      {" · "}
                                      {customerStatus.validitySummary}
                                    </>
                                  ) : (
                                    <>
                                      {preview?.templateLabel ? `${preview.templateLabel} · ` : ""}
                                      {customerStatus.validitySummary}
                                    </>
                                  )}
                                </p>
                                {inv.primaryEventDate ? (
                                  <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
                                    Acara: {inv.primaryEventDate}
                                    {customerStatus.statusKey !== "free_draft"
                                      ? ` · ${customerStatus.nextActionHint}`
                                      : ""}
                                  </p>
                                ) : customerStatus.statusKey !== "free_draft" ? (
                                  <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
                                    {customerStatus.nextActionHint}
                                  </p>
                                ) : null}
                              </div>

                              {editingSlugId === inv.id && !inv.isLegacyRoot ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    void handleSaveSlug(inv);
                                  }}
                                  className="pt-3 space-y-2 border-t border-[var(--border-subtle)]"
                                >
                                  <label
                                    htmlFor={`slug-edit-${inv.id}`}
                                    className="eyebrow block text-[10px]"
                                  >
                                    Tautan Undangan Baru (/i/...)
                                  </label>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <input
                                      id={`slug-edit-${inv.id}`}
                                      type="text"
                                      value={slugDraft}
                                      onChange={(e) => setSlugDraft(e.target.value.toLowerCase())}
                                      maxLength={81}
                                      placeholder="nama-pasangan"
                                      className="input-box font-mono w-full sm:w-auto sm:flex-1 sm:min-w-[180px]"
                                    />
                                    <button
                                      type="submit"
                                      disabled={savingSlugId === inv.id || !slugDraft.trim()}
                                      className="btn-editorial-filled !w-auto !py-2 !px-4 min-h-[44px] text-xs whitespace-nowrap"
                                    >
                                      {savingSlugId === inv.id ? "Menyimpan..." : "Simpan"}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={savingSlugId === inv.id}
                                      onClick={() => {
                                        setEditingSlugId(null);
                                        setSlugDraft("");
                                      }}
                                      className="btn-editorial-sm min-h-[44px] !px-4 text-xs whitespace-nowrap"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                  {inv.status === "published" ? (
                                    <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                                      Tautan lama /i/{inv.slug} akan dialihkan otomatis ke tautan baru.
                                    </p>
                                  ) : null}
                                </form>
                              ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                              {inv.status === "archived" ? (
                                <button
                                  type="button"
                                  disabled={restoringId === inv.id}
                                  onClick={() => void handleRestore(inv)}
                                  className="btn-editorial-filled !w-auto !py-2.5 !px-5 inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
                                >
                                  <RotateCcw size={13} strokeWidth={1.7} aria-hidden="true" />
                                  {restoringId === inv.id ? "Memulihkan..." : "Buka Kembali"}
                                </button>
                              ) : (
                                <>
                                  {/* Primary CTA per exact status rule */}
                                  {customerStatus.statusKey === "pending_payment" ? (
                                    <Link
                                      href={`/dashboard/${inv.id}/publish`}
                                      className="btn-editorial-filled !w-auto !py-2.5 !px-5 inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
                                    >
                                      Lanjutkan Pembayaran
                                    </Link>
                                  ) : customerStatus.statusKey === "paid_ready" ? (
                                    <Link
                                      href={`/dashboard/${inv.id}/publish`}
                                      className="btn-editorial-filled !w-auto !py-2.5 !px-5 inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
                                    >
                                      <Send size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Terbitkan Undangan
                                    </Link>
                                  ) : customerStatus.statusKey === "expiring_soon" ? (
                                    <Link
                                      href={
                                        tenantType !== "personal"
                                          ? `/dashboard/${inv.id}/publish`
                                          : `/dashboard/billing?invitation=${inv.id}`
                                      }
                                      className="btn-editorial-filled !w-auto !py-2.5 !px-5 inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
                                    >
                                      {tenantType !== "personal"
                                        ? "Kelola Masa Aktif"
                                        : "Perpanjang Masa Aktif"}
                                    </Link>
                                  ) : customerStatus.statusKey === "expired" ? (
                                    <Link
                                      href={
                                        tenantType !== "personal"
                                          ? `/dashboard/${inv.id}/publish`
                                          : `/dashboard/billing?invitation=${inv.id}`
                                      }
                                      className="btn-editorial-filled !w-auto !py-2.5 !px-5 inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
                                    >
                                      Aktifkan Kembali
                                    </Link>
                                  ) : customerStatus.statusKey === "active" ? (
                                    <Link
                                      href={`/dashboard/${inv.id}`}
                                      className="btn-editorial-filled !w-auto !py-2.5 !px-5 inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
                                    >
                                      <Pencil size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Kelola Undangan
                                    </Link>
                                  ) : (
                                    <Link
                                      href={`/dashboard/${inv.id}`}
                                      className="btn-editorial-filled !w-auto !py-2.5 !px-5 inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
                                    >
                                      <Pencil size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Lanjutkan Edit
                                    </Link>
                                  )}

                                  {/* Contextual secondary CTAs */}
                                  {customerStatus.statusKey === "free_draft" && (
                                    <Link
                                      href={`/dashboard/${inv.id}/publish`}
                                      className="btn-editorial-sm min-h-[44px] text-[var(--accent)] border-[var(--accent)]/50 whitespace-nowrap"
                                    >
                                      <Send size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Terbitkan Undangan
                                    </Link>
                                  )}

                                  {(customerStatus.statusKey === "pending_payment" ||
                                    customerStatus.statusKey === "paid_ready" ||
                                    customerStatus.statusKey === "expiring_soon" ||
                                    customerStatus.statusKey === "expired") && (
                                    <Link
                                      href={`/dashboard/${inv.id}`}
                                      className="btn-editorial-sm min-h-[44px] whitespace-nowrap"
                                    >
                                      <Pencil size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Edit Undangan
                                    </Link>
                                  )}

                                  {inv.status === "published" && (
                                    <Link
                                      href={`/i/${inv.slug}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn-editorial-sm min-h-[44px] whitespace-nowrap"
                                    >
                                      <ExternalLink size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Lihat Undangan
                                    </Link>
                                  )}

                                  <Link
                                    href={`/dashboard/${inv.id}?tab=operations`}
                                    className="btn-editorial-sm min-h-[44px] whitespace-nowrap"
                                  >
                                    <Users size={13} strokeWidth={1.7} aria-hidden="true" />
                                    Tamu &amp; RSVP
                                  </Link>

                                  <details className="relative sm:ml-auto">
                                    <summary
                                      aria-label="Aksi lainnya"
                                      className="list-none cursor-pointer btn-editorial-sm min-h-[44px] !px-3.5 inline-flex items-center gap-1 whitespace-nowrap"
                                    >
                                      <MoreVertical size={14} aria-hidden="true" />
                                      <span>Lainnya</span>
                                    </summary>
                                    <div className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 z-20 w-56 max-w-[calc(100vw-2rem)] border border-[var(--border)] bg-[var(--bg-elevated)] shadow-md py-1.5 flex flex-col">
                                      {inv.status === "published" ? (
                                        <button
                                          type="button"
                                          onClick={() => void handleCopyLink(inv)}
                                          className="px-3.5 py-2.5 min-h-[44px] text-left inline-flex items-center gap-2 font-body text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                                        >
                                          {isCopied ? (
                                            <>
                                              <Check
                                                size={13}
                                                className="text-[var(--status-success)]"
                                                aria-hidden="true"
                                              />
                                              Tautan Tersalin
                                            </>
                                          ) : (
                                            <>
                                              <Copy size={13} aria-hidden="true" />
                                              Salin Tautan
                                            </>
                                          )}
                                        </button>
                                      ) : null}

                                      <Link
                                        href={
                                          tenantType !== "personal"
                                            ? "/business/dashboard?tab=points"
                                            : `/dashboard/billing?invitation=${inv.id}`
                                        }
                                        className="px-3.5 py-2.5 min-h-[44px] inline-flex items-center gap-2 font-body text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                                      >
                                        {tenantType !== "personal"
                                          ? "Poin & Riwayat Reseller"
                                          : "Status Paket & Pembayaran"}
                                      </Link>

                                      {!inv.isLegacyRoot ? (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingSlugId(
                                              editingSlugId === inv.id ? null : inv.id
                                            );
                                            setSlugDraft(inv.slug);
                                          }}
                                          className="px-3.5 py-2.5 min-h-[44px] text-left inline-flex items-center gap-2 font-body text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                                        >
                                          <Link2 size={13} aria-hidden="true" />
                                          Ubah Tautan
                                        </button>
                                      ) : null}

                                      <button
                                        type="button"
                                        disabled={duplicatingId === inv.id}
                                        onClick={() => void handleDuplicate(inv)}
                                        className="px-3.5 py-2.5 text-left inline-flex items-center gap-2 font-body text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-60"
                                      >
                                        <CopyPlus size={13} aria-hidden="true" />
                                        {duplicatingId === inv.id
                                          ? "Menyalin..."
                                          : "Salin sebagai Undangan Baru"}
                                      </button>

                                      {!inv.isLegacyRoot ? (
                                        <button
                                          type="button"
                                          onClick={() => setArchiveTarget(inv)}
                                          className="px-3.5 py-2.5 text-left inline-flex items-center gap-2 font-body text-xs text-[var(--status-error)] hover:bg-[var(--status-error-bg)] border-t border-[var(--border-subtle)] mt-1"
                                        >
                                          <Archive size={13} aria-hidden="true" />
                                          Simpan ke Arsip
                                        </button>
                                      ) : null}
                                    </div>
                                  </details>
                                </>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <ConfirmDialog
        open={archiveTarget !== null}
        title="Simpan undangan ke arsip?"
        description={
          archiveTarget
            ? `Undangan "${archiveTarget.title}" akan dipindahkan ke tab Diarsipkan dan tidak tampil sementara. Anda bisa memulihkannya kapan saja.`
            : ""
        }
        confirmLabel="Ya, Arsipkan"
        destructive
        busy={archivingId !== null}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) void handleArchive(archiveTarget);
        }}
      />

      <TemplatePreviewModal
        template={previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        onUseTemplate={(tpl) => {
          setPreviewTemplate(null);
          handleSelectTemplate(tpl.key);
        }}
      />
    </div>
  );
}
