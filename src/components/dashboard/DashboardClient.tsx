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
import {
  WorkspaceShell,
  type WorkspaceSection,
} from "@/src/components/dashboard/WorkspaceHeader";
import { TemplateCatalogBrowser } from "@/src/components/templates/TemplateCatalogBrowser";
import { TemplatePreviewModal } from "@/src/components/templates/TemplatePreviewModal";
import type { PublicTemplateSummary } from "@/src/components/templates/TemplateCatalogCard";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  StatusText,
} from "@/src/components/ui/primitives";
import {
  InteractiveGuidePanel,
  type GuideStepItem,
} from "@/src/components/ui/InteractiveGuidePanel";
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

  const handleShellNavigate = useCallback((section: WorkspaceSection) => {
    if (section === "templates" || section === "invitations") {
      setActiveView(section);
      setError(null);
      return true;
    }
    return false;
  }, []);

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
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] whitespace-nowrap transition-colors"
          >
            <Eye size={14} strokeWidth={1.7} aria-hidden="true" />
            Lihat contoh
          </button>
          <button
            type="button"
            onClick={() => handleSelectTemplate(item.key)}
            className={isSelected ? "ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs" : "ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs"}
          >
            {isSelected ? "Dipilih" : "Pilih desain"}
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

  const personalGuideSteps = useMemo<GuideStepItem[]>(() => {
    const activeInvitations = invitations.filter((inv) => inv.status !== "archived");
    const statusByInvId = new Map(
      activeInvitations.map((inv) => [
        inv.id,
        deriveCustomerInvitationStatus({
          invitation: inv,
          entitlements: entitlementsByInvitationId?.[inv.id],
          orders,
        }),
      ])
    );

    const hasAnyInvitation = activeInvitations.length > 0;
    const paidReadyInv = activeInvitations.find(
      (inv) => statusByInvId.get(inv.id)?.statusKey === "paid_ready"
    );
    const draftInv = activeInvitations.find((inv) => inv.status !== "published");
    const publishedInv = activeInvitations.find((inv) => inv.status === "published");
    const focusInv = paidReadyInv ?? draftInv ?? publishedInv ?? activeInvitations[0] ?? null;

    const hasPaidOrPublished = activeInvitations.some((inv) => {
      const st = statusByInvId.get(inv.id);
      return Boolean(st?.hasPaidPlan || inv.status === "published");
    });
    const hasPublished = activeInvitations.some((inv) => inv.status === "published");

    return [
      {
        id: "draft",
        title: "Pilih desain & buat draft",
        description:
          "Mulai dari koleksi desain gratis. Anda bebas menyusun data pasangan, acara, dan foto tanpa biaya sebelum menerbitkan.",
        done: hasAnyInvitation,
        actionLabel: hasAnyInvitation ? "Lihat desain lain" : "Pilih desain",
        onAction: () => setActiveView("templates"),
      },
      {
        id: "content-and-pay",
        title: "Lengkapi data & pilih paket",
        description:
          "Buka editor untuk melengkapi 6 hal kesiapan undangan, lalu pilih paket di halaman Terbitkan dan selesaikan pembayaran.",
        done: hasPaidOrPublished,
        actionLabel: focusInv ? "Buka editor" : "Pilih desain",
        actionHref: focusInv ? `/dashboard/${focusInv.id}` : undefined,
        onAction: focusInv ? undefined : () => setActiveView("templates"),
      },
      {
        id: "publish-and-share",
        title: "Terbitkan & kelola tamu",
        description: paidReadyInv
          ? "Pembayaran sudah terkonfirmasi. Buka halaman Terbitkan lalu tekan tombol Terbitkan agar tautan undangan aktif."
          : hasPublished
            ? "Undangan aktif! Kelola daftar tamu, pesan WhatsApp, dan pantau RSVP dari ruang kerja undangan atau cek Paket untuk perpanjangan."
            : "Setelah pembayaran lunas, tekan tombol Terbitkan di halaman Terbitkan agar tautan undangan bisa dibagikan ke tamu.",
        done: hasPublished,
        actionLabel: paidReadyInv
          ? "Terbitkan sekarang"
          : publishedInv
            ? "Kelola tamu & RSVP"
            : focusInv
              ? "Cek kesiapan & paket"
              : "Lihat paket",
        actionHref: paidReadyInv
          ? `/dashboard/${paidReadyInv.id}/publish`
          : publishedInv
            ? `/dashboard/${publishedInv.id}`
            : focusInv
              ? `/dashboard/${focusInv.id}/publish`
              : "/dashboard/billing",
      },
    ];
  }, [invitations, entitlementsByInvitationId, orders]);

  return (
    <WorkspaceShell
      active={activeView === "templates" ? "templates" : "invitations"}
      workspaceName={activeWorkspace?.name || "Undangan Saya"}
      userEmail={userEmail}
      tenantType={tenantType}
      canSwitchWorkspace={canSwitchWorkspace}
      onNavigate={handleShellNavigate}
    >
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {schemaError ? (
          <InlineFeedback
            kind="warning"
            message="Data undangan belum dapat dimuat saat ini. Silakan muat ulang beberapa saat lagi atau hubungi tim KalaNikah."
          />
        ) : (
          <>
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <h1 className="text-2xl sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                  {activeView === "templates" ? "Pilih desain" : "Undangan saya"}
                </h1>
                <p className="text-sm text-[var(--ws-text-secondary)]">
                  {activeView === "templates"
                    ? `${templates.length} desain siap dicoba gratis sebagai draft sebelum diterbitkan.`
                    : invitations.length > 0
                      ? `${publishedCount} aktif · ${draftCount} draft`
                      : "Buat draft undangan pertamamu dengan memilih desain favorit."}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {activeView === "invitations" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView("templates");
                      setError(null);
                    }}
                    className="ws-btn-primary"
                  >
                    <Plus size={16} strokeWidth={2} aria-hidden="true" />
                    Buat undangan
                  </button>
                ) : invitations.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView("invitations");
                      setError(null);
                    }}
                    className="ws-btn-secondary"
                  >
                    Lihat undangan ({invitations.length})
                  </button>
                ) : null}
              </div>
            </header>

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
                    className="scroll-mt-24 ws-card p-5 sm:p-7 space-y-6"
                  >
                    <div className="flex items-start justify-between gap-4 border-b border-[var(--ws-border-subtle)] pb-5">
                      <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                        <div className="w-24 sm:w-28 aspect-[4/3] shrink-0 overflow-hidden rounded-[12px] bg-[var(--ws-soft)]">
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
                          <p className="text-xs font-medium text-[var(--ws-accent)]">
                            Buat draft dari desain
                          </p>
                          <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] leading-tight truncate">
                            {selectedLabel}
                          </h2>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ws-text-secondary)]">
                            {selectedPalette ? (
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className="h-2.5 w-2.5 rounded-full border border-[var(--ws-border)] shrink-0"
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
                                className="inline-flex items-center gap-1 font-medium text-[var(--ws-accent)] hover:underline whitespace-nowrap min-h-[44px] sm:min-h-0"
                              >
                                Lihat pratinjau penuh
                                <Eye size={12} aria-hidden="true" />
                              </button>
                            ) : (
                              <Link
                                href={`/templates/${selectedSlug}?from=dashboard`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[var(--ws-accent)] hover:underline whitespace-nowrap min-h-[44px] sm:min-h-0"
                              >
                                Lihat pratinjau penuh
                                <ExternalLink size={12} aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCreate(false)}
                        aria-label="Tutup form pembuatan undangan"
                        className="min-h-[44px] min-w-[44px] rounded-[11px] inline-flex items-center justify-center -mr-2 text-[var(--ws-text-muted)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)] shrink-0 transition-colors"
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    </div>

                    <form onSubmit={handleCreate} className="space-y-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="create-title" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                            Judul undangan
                          </label>
                          <input
                            id="create-title"
                            type="text"
                            required
                            value={title}
                            onChange={(e) => handleTitleChange(e.target.value)}
                            placeholder="Mis. Rina & Bagas Wedding"
                            maxLength={120}
                            className="ws-input"
                          />
                        </div>
                        <div>
                          <label htmlFor="create-slug" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                            Tautan undangan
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
                            className="ws-input font-mono !text-base sm:!text-sm"
                          />
                          <p className="mt-1.5 font-mono text-xs text-[var(--ws-text-muted)] truncate">
                            Pratinjau tautan: /i/{previewSlug}
                          </p>
                        </div>
                        <div>
                          <label htmlFor="create-bride" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                            Nama panggilan mempelai wanita
                          </label>
                          <input
                            id="create-bride"
                            type="text"
                            value={brideName}
                            onChange={(e) => setBrideName(e.target.value)}
                            placeholder="Rina"
                            maxLength={40}
                            className="ws-input"
                          />
                        </div>
                        <div>
                          <label htmlFor="create-groom" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                            Nama panggilan mempelai pria
                          </label>
                          <input
                            id="create-groom"
                            type="text"
                            value={groomName}
                            onChange={(e) => setGroomName(e.target.value)}
                            placeholder="Bagas"
                            maxLength={40}
                            className="ws-input"
                          />
                        </div>
                        <div>
                          <label htmlFor="create-date" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                            Tanggal acara utama
                          </label>
                          <input
                            id="create-date"
                            type="date"
                            value={weddingDate}
                            onChange={(e) => setWeddingDate(e.target.value)}
                            className="ws-input w-full max-w-full min-w-0"
                          />
                        </div>
                      </div>

                      {error ? (
                        <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
                      ) : null}

                      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-[var(--ws-border-subtle)]">
                        <button
                          type="button"
                          onClick={() => setShowCreate(false)}
                          className="ws-btn-secondary"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={submitting || !title.trim() || !slug.trim()}
                          className="ws-btn-primary px-6"
                        >
                          {submitting ? "Membuat draft..." : "Buat draft undangan"}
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
              <div className="space-y-5">
                <InteractiveGuidePanel
                  storageKey="kalanikah:guide:personal:v1"
                  title="Panduan singkat"
                  subtitle="3 langkah dari draft hingga undangan siap dibagikan ke tamu."
                  reopenLabel="Panduan"
                  steps={personalGuideSteps}
                />

                {invitations.length > 0 ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div
                      className="inline-flex items-center gap-1 rounded-[12px] bg-[var(--ws-soft)] p-1 overflow-x-auto no-scrollbar max-w-full"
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
                            className={`whitespace-nowrap shrink-0 px-3.5 min-h-[44px] sm:min-h-[36px] rounded-[9px] text-sm sm:text-[13px] transition-colors ${
                              isSelected
                                ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                                : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] font-medium"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    {invitations.length > 1 ? (
                      <div className="relative w-full sm:w-64">
                        <Search
                          size={15}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ws-text-muted)]"
                        />
                        <input
                          type="search"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Cari undangan..."
                          aria-label="Cari undangan"
                          className="w-full min-h-[44px] sm:min-h-[42px] rounded-[11px] border border-[var(--ws-border)] bg-[var(--ws-surface)] pl-9 pr-3 !text-base sm:!text-sm text-[var(--ws-text)] placeholder:text-[var(--ws-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ws-accent)]/25"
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
                        className="ws-btn-primary px-6"
                      >
                        Lihat koleksi desain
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
                        className="ws-btn-secondary"
                      >
                        Reset filter
                      </button>
                    }
                  />
                ) : (
                  <div className="grid gap-4">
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
                          className="ws-card p-4 sm:p-5 overflow-visible flex flex-col sm:flex-row gap-5 sm:gap-6"
                        >
                          {/* Specimen artwork plate */}
                          <div className="sm:w-48 md:w-56 shrink-0 rounded-[12px] bg-[var(--ws-soft)] relative aspect-[16/10] sm:aspect-[4/3] overflow-hidden self-start w-full">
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
                              <div className="h-full w-full flex flex-col items-center justify-center p-5 text-center bg-[var(--ws-soft)]">
                                <span
                                  className="h-3 w-3 rounded-full mb-2.5 border border-[var(--ws-border)]"
                                  style={{ backgroundColor: preview?.accentColor ?? "var(--ws-accent)" }}
                                />
                                <span className="font-editorial-specimen text-xl text-[var(--ws-text)] line-clamp-2">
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
                                <span className="font-mono text-xs text-[var(--ws-text-muted)] truncate">
                                  {`/i/${inv.slug}`}
                                </span>
                              </div>

                              <div>
                                <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--ws-text)] leading-snug">
                                  {inv.title}
                                </h2>
                                <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)] mt-1">
                                  {customerStatus.hasPaidPlan ? (
                                    <>
                                      <span className="font-medium text-[var(--ws-text)]">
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
                                  <p className="text-xs text-[var(--ws-text-muted)] mt-1">
                                    Acara: {inv.primaryEventDate}
                                    {customerStatus.statusKey !== "free_draft"
                                      ? ` · ${customerStatus.nextActionHint}`
                                      : ""}
                                  </p>
                                ) : customerStatus.statusKey !== "free_draft" ? (
                                  <p className="text-xs text-[var(--ws-text-muted)] mt-1">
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
                                  className="pt-3 space-y-2 border-t border-[var(--ws-border-subtle)]"
                                >
                                  <label
                                    htmlFor={`slug-edit-${inv.id}`}
                                    className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                                  >
                                    Tautan undangan baru (/i/...)
                                  </label>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <input
                                      id={`slug-edit-${inv.id}`}
                                      type="text"
                                      value={slugDraft}
                                      onChange={(e) => setSlugDraft(e.target.value.toLowerCase())}
                                      maxLength={81}
                                      placeholder="nama-pasangan"
                                      className="ws-input font-mono !text-base sm:!text-sm w-full sm:w-auto sm:flex-1 sm:min-w-[180px]"
                                    />
                                    <button
                                      type="submit"
                                      disabled={savingSlugId === inv.id || !slugDraft.trim()}
                                      className="ws-btn-primary !min-h-[44px] sm:!min-h-[42px] !text-xs"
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
                                      className="ws-btn-secondary !min-h-[44px] sm:!min-h-[42px] !text-xs"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                  {inv.status === "published" ? (
                                    <p className="text-xs text-[var(--ws-text-muted)]">
                                      Tautan lama /i/{inv.slug} akan dialihkan otomatis ke tautan baru.
                                    </p>
                                  ) : null}
                                </form>
                              ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--ws-border-subtle)]">
                              {inv.status === "archived" ? (
                                <button
                                  type="button"
                                  disabled={restoringId === inv.id}
                                  onClick={() => void handleRestore(inv)}
                                  className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                >
                                  <RotateCcw size={14} strokeWidth={1.7} aria-hidden="true" />
                                  {restoringId === inv.id ? "Memulihkan..." : "Buka kembali"}
                                </button>
                              ) : (
                                <>
                                  {customerStatus.statusKey === "pending_payment" ? (
                                    <Link
                                      href={`/dashboard/${inv.id}/publish`}
                                      className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      Lanjutkan pembayaran
                                    </Link>
                                  ) : customerStatus.statusKey === "paid_ready" ? (
                                    <Link
                                      href={`/dashboard/${inv.id}/publish`}
                                      className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      <Send size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Terbitkan undangan
                                    </Link>
                                  ) : customerStatus.statusKey === "expiring_soon" ? (
                                    <Link
                                      href={
                                        tenantType !== "personal"
                                          ? `/dashboard/${inv.id}/publish`
                                          : `/dashboard/billing?invitation=${inv.id}`
                                      }
                                      className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      {tenantType !== "personal"
                                        ? "Kelola masa aktif"
                                        : "Perpanjang masa aktif"}
                                    </Link>
                                  ) : customerStatus.statusKey === "expired" ? (
                                    <Link
                                      href={
                                        tenantType !== "personal"
                                          ? `/dashboard/${inv.id}/publish`
                                          : `/dashboard/billing?invitation=${inv.id}`
                                      }
                                      className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      Aktifkan kembali
                                    </Link>
                                  ) : customerStatus.statusKey === "active" ? (
                                    <Link
                                      href={`/dashboard/${inv.id}`}
                                      className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      <Pencil size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Kelola undangan
                                    </Link>
                                  ) : (
                                    <Link
                                      href={`/dashboard/${inv.id}`}
                                      className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      <Pencil size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Lanjutkan edit
                                    </Link>
                                  )}

                                  {customerStatus.statusKey === "free_draft" && (
                                    <Link
                                      href={`/dashboard/${inv.id}/publish`}
                                      className="ws-btn-soft !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      <Send size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Terbitkan
                                    </Link>
                                  )}

                                  {(customerStatus.statusKey === "pending_payment" ||
                                    customerStatus.statusKey === "paid_ready" ||
                                    customerStatus.statusKey === "expiring_soon" ||
                                    customerStatus.statusKey === "expired") && (
                                    <Link
                                      href={`/dashboard/${inv.id}`}
                                      className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      <Pencil size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Edit undangan
                                    </Link>
                                  )}

                                  {inv.status === "published" && (
                                    <Link
                                      href={`/i/${inv.slug}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                    >
                                      <ExternalLink size={13} strokeWidth={1.7} aria-hidden="true" />
                                      Lihat undangan
                                    </Link>
                                  )}

                                  <Link
                                    href={`/dashboard/${inv.id}?tab=operations`}
                                    className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !text-xs"
                                  >
                                    <Users size={13} strokeWidth={1.7} aria-hidden="true" />
                                    Tamu &amp; RSVP
                                  </Link>

                                  <details className="relative sm:ml-auto">
                                    <summary
                                      aria-label="Aksi lainnya"
                                      className="list-none cursor-pointer ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3 !text-xs"
                                    >
                                      <MoreVertical size={14} aria-hidden="true" />
                                      <span>Lainnya</span>
                                    </summary>
                                    <div className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 z-20 w-56 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] shadow-[var(--ws-shadow-popover)] p-1.5 flex flex-col">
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
                                        className="px-3.5 py-2.5 min-h-[44px] text-left inline-flex items-center gap-2 font-body text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-60"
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
                                          className="px-3.5 py-2.5 min-h-[44px] text-left inline-flex items-center gap-2 font-body text-xs text-[var(--status-error)] hover:bg-[var(--status-error-bg)] border-t border-[var(--border-subtle)] mt-1"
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
    </WorkspaceShell>
  );
}
