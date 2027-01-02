"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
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
import { useToast } from "@/src/components/ui/Toast";
import { MotionPopover } from "@/src/components/ui/motion-primitives";
import { MOTION_SPRING } from "@/src/lib/motion";
import {
  AtelierBotanicalSprig,
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
  AtelierWreathMedallion,
} from "@/src/components/atelier/AtelierOrnaments";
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

function InvitationActionMenu({
  inv,
  isCopied,
  tenantType,
  duplicatingId,
  onCopyLink,
  onEditSlug,
  onDuplicate,
  onArchive,
}: {
  inv: DashboardInvitationSummary;
  isCopied: boolean;
  tenantType: "personal" | "reseller" | "whitelabel";
  duplicatingId: string | null;
  onCopyLink: () => void;
  onEditSlug: () => void;
  onDuplicate: () => void;
  onArchive: () => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const close = () => setOpen(false);

  return (
    <div className="relative sm:ml-auto">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Aksi lainnya"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3 !text-xs"
      >
        <MoreVertical size={14} aria-hidden="true" />
        <span>Lainnya</span>
      </button>
      <MotionPopover
        open={open}
        onOpenChange={setOpen}
        triggerRef={triggerRef}
        preferredSide="bottom"
        align="end"
        width={232}
        role="menu"
        ariaLabel="Aksi lainnya"
        zIndexClassName="z-[60]"
      >
        <div className="p-1.5 flex flex-col">
          {inv.status === "published" ? (
            <button
              type="button"
              onClick={() => {
                close();
                onCopyLink();
              }}
              className="px-3.5 py-2.5 min-h-[44px] rounded-[6px] text-left inline-flex items-center gap-2 text-xs font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
            >
              {isCopied ? (
                <>
                  <Check size={13} className="text-[var(--status-success)]" aria-hidden="true" />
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
            onClick={close}
            className="px-3.5 py-2.5 min-h-[44px] rounded-[6px] inline-flex items-center gap-2 text-xs font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
          >
            {tenantType !== "personal"
              ? "Poin & Riwayat Reseller"
              : "Status Paket & Pembayaran"}
          </Link>

          {!inv.isLegacyRoot ? (
            <button
              type="button"
              onClick={() => {
                close();
                onEditSlug();
              }}
              className="px-3.5 py-2.5 min-h-[44px] rounded-[6px] text-left inline-flex items-center gap-2 text-xs font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
            >
              <Link2 size={13} aria-hidden="true" />
              Ubah Tautan
            </button>
          ) : null}

          <button
            type="button"
            disabled={duplicatingId === inv.id}
            onClick={() => {
              close();
              onDuplicate();
            }}
            className="px-3.5 py-2.5 min-h-[44px] rounded-[6px] text-left inline-flex items-center gap-2 text-xs font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors disabled:opacity-60"
          >
            <CopyPlus size={13} aria-hidden="true" />
            {duplicatingId === inv.id ? "Menyalin..." : "Salin sebagai Undangan Baru"}
          </button>

          {!inv.isLegacyRoot ? (
            <button
              type="button"
              onClick={() => {
                close();
                onArchive();
              }}
              className="px-3.5 py-2.5 min-h-[44px] rounded-[6px] text-left inline-flex items-center gap-2 text-xs font-medium text-[var(--status-error)] hover:bg-[var(--status-error-bg)] border-t border-[var(--ws-border-subtle)] mt-1 transition-colors"
            >
              <Archive size={13} aria-hidden="true" />
              Simpan ke Arsip
            </button>
          ) : null}
        </div>
      </MotionPopover>
    </div>
  );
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
            <header className="ws-folio-panel overflow-hidden p-5 sm:p-8 lg:p-9">
              <AtelierPaperWash variant="herbarium" className="opacity-30 mix-blend-multiply" />
              <AtelierBotanicalSprig
                variant="eucalyptus"
                className="hidden sm:block absolute -left-8 -bottom-10 w-36 lg:w-44 opacity-50 pointer-events-none"
              />
              <AtelierBotanicalSprig
                variant="berry"
                className="absolute -right-3 -top-5 w-20 sm:w-28 lg:w-32 opacity-65 pointer-events-none"
              />

              <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5 sm:pl-14 lg:pl-20">
                <div className="space-y-2.5 min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#285143]">
                    {activeView === "templates" ? "Galeri Koleksi · 15 Tema" : "Ruang Undangan Personal"}
                  </p>
                  <h1 className="font-display text-3xl sm:text-[42px] font-medium leading-[1.06] tracking-[-0.025em] text-[#1c1312]">
                    {activeView === "templates" ? (
                      <>
                        Pilih suasana untuk <em className="italic text-[#1e4336]">cerita kalian</em>
                      </>
                    ) : (
                      <>
                        Undangan <em className="italic text-[#1e4336]">Saya</em>
                      </>
                    )}
                  </h1>
                  <p className="text-sm text-[#564942] max-w-xl leading-relaxed">
                    {activeView === "templates"
                      ? `${templates.length} desain siap dicoba gratis sebagai draft sebelum diterbitkan.`
                      : invitations.length > 0
                        ? `${publishedCount} aktif · ${draftCount} draft${archivedCount > 0 ? ` · ${archivedCount} arsip` : ""}`
                        : "Buat draft undangan pertamamu dengan memilih desain favorit."}
                  </p>
                </div>

                <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
                  {activeView === "invitations" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView("templates");
                        setError(null);
                      }}
                      className="ws-btn-primary"
                    >
                      <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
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
              </div>
            </header>

            <AtelierDivider variant="garland" widthClass="w-32 sm:w-44" className="opacity-90" />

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
                    className="scroll-mt-24 ws-card-elevated overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-4 bg-[#faf3e8] border-b border-[var(--ws-border)] p-5 sm:p-6">
                      <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                        <div className="w-24 sm:w-32 aspect-[4/3] shrink-0 overflow-hidden rounded-[12px] bg-[#fffdf9] border-2 border-[#fffdf9] kn-print-shadow">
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
                          <p className="ws-kicker">
                            Lembar Draft Baru
                          </p>
                          <h2 className="font-display text-2xl sm:text-[28px] font-medium tracking-[-0.02em] text-[var(--ws-text)] leading-tight truncate">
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
                        className="min-h-[44px] min-w-[44px] rounded-full border border-[var(--ws-border)] bg-[#fffdf9] inline-flex items-center justify-center -mr-1 text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)] shrink-0 transition-colors"
                      >
                        <X size={17} aria-hidden="true" />
                      </button>
                    </div>

                    <form onSubmit={handleCreate} className="p-5 sm:p-7 space-y-5">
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
                {invitations.length > 0 ? (
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--ws-border-subtle)]">
                    <div
                      className="flex items-center gap-6 overflow-x-auto no-scrollbar max-w-full"
                      role="tablist"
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
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() => setStatusFilter(key)}
                            className={`relative whitespace-nowrap shrink-0 pb-3 pt-1 min-h-[44px] sm:min-h-[40px] inline-flex items-end text-sm transition-colors ${
                              isSelected
                                ? "text-[var(--ws-primary)] font-semibold"
                                : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] font-medium"
                            }`}
                          >
                            <span>{label}</span>
                            {isSelected ? (
                              <motion.span
                                layoutId="dashboard-status-underline"
                                transition={MOTION_SPRING.tab}
                                className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--ws-primary)]"
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    {invitations.length > 1 ? (
                      <div className="relative w-full sm:w-64 pb-2.5">
                        <Search
                          size={15}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-[calc(50%-5px)] -translate-y-1/2 text-[var(--ws-text-muted)]"
                        />
                        <input
                          type="search"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Cari undangan..."
                          aria-label="Cari undangan"
                          className="w-full min-h-[44px] sm:min-h-[38px] rounded-[8px] border border-[var(--ws-border)] bg-[var(--ws-surface)] pl-9 pr-3 !text-base sm:!text-sm text-[var(--ws-text)] placeholder:text-[var(--ws-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ws-accent)]/25"
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {invitations.length === 0 ? (
                  <EmptyState
                    eyebrow="Belum ada undangan"
                    title="Mulai dari memilih desain favorit"
                    description="Susun draft gratis sepuasnya. Isi data pasangan, acara, dan foto sebelum memutuskan untuk menerbitkan."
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
                          className="relative overflow-hidden ws-card-elevated p-4 sm:p-5 flex flex-col sm:flex-row gap-5 sm:gap-6 transition-transform duration-200 hover:-translate-y-0.5 group/card"
                        >
                          <AtelierPaperWash variant="vellum" className="opacity-20 mix-blend-multiply" />
                          <AtelierCornerOrnament
                            variant="deco"
                            position="br"
                            className="w-16 opacity-0 group-hover/card:opacity-30 transition-opacity duration-300"
                          />
                          {/* Framed stationery specimen plate */}
                          <div className="relative z-10 sm:w-52 md:w-60 shrink-0 rounded-[14px] bg-[#faf3e8] p-2 border border-[#d6c2a5] shadow-[0_8px_18px_-12px_rgba(32,20,18,0.28)] aspect-[16/10] sm:aspect-[4/3] overflow-hidden self-start w-full transition-transform duration-200 group-hover/card:-rotate-[0.6deg]">
                            <div className="h-full w-full overflow-hidden rounded-[9px] bg-[var(--ws-soft)]">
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
                                <div className="h-full w-full flex flex-col items-center justify-center p-3 text-center bg-[#f6efe3]">
                                  <AtelierWreathMedallion variant="crest" className="h-24 w-24">
                                    <span className="font-display italic text-sm text-[var(--ws-text)] line-clamp-2 px-1">
                                      {preview?.coupleLabel ?? inv.title}
                                    </span>
                                  </AtelierWreathMedallion>
                                </div>
                              )}
                            </div>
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
                                <h2 className="font-display text-2xl sm:text-[26px] font-medium tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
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

                                  <InvitationActionMenu
                                    inv={inv}
                                    isCopied={isCopied}
                                    tenantType={tenantType}
                                    duplicatingId={duplicatingId}
                                    onCopyLink={() => void handleCopyLink(inv)}
                                    onEditSlug={() => {
                                      setEditingSlugId(editingSlugId === inv.id ? null : inv.id);
                                      setSlugDraft(inv.slug);
                                    }}
                                    onDuplicate={() => void handleDuplicate(inv)}
                                    onArchive={() => setArchiveTarget(inv)}
                                  />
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
