"use client";

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  MessageCircle,
  Monitor,
  Send,
  Smartphone,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { themes } from "@/src/data/theme";
import {
  TEMPLATE_DESIGN_SYSTEM_LIST,
  applyTemplateToDocument,
  resolveTemplateDesignSystem,
} from "@/src/templates/registry";
import {
  TEMPLATE_CATEGORY_LABELS,
  getTemplateCatalogItem,
} from "@/src/modules/invitations/templates-catalog";
import type { TemplateId } from "@/src/templates/types";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import type { PublicationReadinessResult } from "@/src/modules/invitations/readiness";
import { formatIndonesianDate } from "@/src/modules/billing/customer-status";
import { stopAllActiveAudio } from "@/src/lib/audio-coordinator";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { LoadingRows } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { acquireBodyScrollLock } from "@/src/features/photobooth/utils/scroll-lock";

export type AutosaveState = "idle" | "pending" | "saving" | "saved" | "error" | "conflict";
import { BuilderStepForms } from "./BuilderStepForms";
import { GuidedWeddingStudio } from "./GuidedWeddingStudio";
import { BuilderPhotosStep } from "./BuilderPhotosStep";
import { BuilderPersonalizationStep } from "./BuilderPersonalizationStep";
import type { PhotoEditorTarget } from "./PhotoEditorModal";
import {
  buildPublicInvitationUrl,
  buildWhatsAppShareUrl,
  mapReadinessKeyToTarget,
  type BuilderStepId,
  type FormSectionKey,
} from "./builder-helpers";
import { ContentLibrarySheet } from "@/src/components/content-library/ContentLibrarySheet";
import {
  CONTENT_CATEGORIES,
  applyContentEntryToDocument,
  applyCopyPackToDocument,
  type ContentCategoryId,
  type ContentLibraryEntry,
  type CopyPack,
} from "@/src/modules/content-library/catalog";

const DocumentRenderer = dynamic(
  () => import("@/src/components/invitation/DocumentRenderer").then((m) => m.DocumentRenderer),
  { loading: () => <LoadingRows rows={6} /> }
);
const PhotoEditorModal = dynamic(
  () => import("./PhotoEditorModal").then((m) => m.PhotoEditorModal),
  { ssr: false }
);

interface InvitationBuilderProps {
  invitationId: string;
  invitationSlug: string;
  tenantType?: "personal" | "reseller" | "whitelabel";
  document: InvitationDocumentV1;
  canEdit: boolean;
  isPublished: boolean;
  isExpired?: boolean;
  hasUnpublishedChanges: boolean;
  lifecycleLabel: string;
  packageTierLabel?: string;
  publishedAt?: string | null;
  expiresAt?: string | null;
  justPublished?: boolean;
  billingBlockedError?: string | null;
  syncedLyricsEntitled: boolean;
  miniGameEntitled?: boolean;
  photoBoothEntitled?: boolean;
  readiness: PublicationReadinessResult;
  autosaveState: AutosaveState;
  autosaveError?: string | null;
  dirty: boolean;
  publishing: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  banners?: ReactNode;
  initialStep?: BuilderStepId;
  initialSection?: FormSectionKey;
  onUndo?: () => void;
  onRedo?: () => void;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onPublish: () => Promise<void> | void;
  onOpenOperations: () => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
  onNavigateInternal?: (href: string) => void;
  flushingNav?: boolean;
}

const BUILDER_STEPS: ReadonlyArray<{
  id: BuilderStepId;
  stepNum: number;
  label: string;
  shortLabel: string;
  Icon: typeof LayoutTemplate;
}> = [
  { id: "template", stepNum: 1, label: "Desain", shortLabel: "Desain", Icon: LayoutTemplate },
  { id: "content", stepNum: 2, label: "Isi Undangan", shortLabel: "Isi", Icon: FileText },
  { id: "photos", stepNum: 3, label: "Foto", shortLabel: "Foto", Icon: ImagePlus },
  { id: "personalization", stepNum: 4, label: "Atur Tampilan", shortLabel: "Tampilan", Icon: Sparkles },
  { id: "preview", stepNum: 5, label: "Lihat Hasil", shortLabel: "Hasil", Icon: Eye },
  { id: "publish", stepNum: 6, label: "Terbitkan", shortLabel: "Terbitkan", Icon: Send },
];

const BuilderTemplateCard = memo(function BuilderTemplateCard({
  tpl,
  isSelected,
  canEdit,
  priority,
  onSelect,
  onPreview,
}: {
  tpl: (typeof TEMPLATE_DESIGN_SYSTEM_LIST)[number];
  isSelected: boolean;
  canEdit: boolean;
  priority: boolean;
  onSelect: (id: TemplateId) => void;
  onPreview: (id: TemplateId) => void;
}) {
  const catalog = getTemplateCatalogItem(tpl.id);
  const palette = themes[tpl.appearance.defaultTheme];
  const categoryLabel = TEMPLATE_CATEGORY_LABELS[tpl.category];

  return (
    <article
      data-testid={`template-card-${tpl.id}`}
      className="group flex flex-col border-b border-[var(--border)] pb-5"
    >
      <button
        type="button"
        onClick={() => onPreview(tpl.id)}
        aria-label={`Lihat contoh desain ${tpl.displayName}`}
        className={`relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-secondary)] border text-left cursor-pointer transition-colors ${
          isSelected
            ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]/20"
            : "border-[var(--border-subtle)] group-hover:border-[var(--text-secondary)]"
        }`}
      >
        {catalog?.previewImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvePreviewImageUrl(catalog.previewImage, 640)}
            alt={`Pratinjau desain ${tpl.displayName}`}
            width={640}
            height={480}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-[50%_22%] transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : null}

        {isSelected && (
          <div className="absolute top-3 right-3 inline-flex items-center gap-1 bg-[var(--surface-ink)] text-[var(--surface-ink-fg)] px-2.5 py-1 font-body text-[11px] font-medium">
            <Check size={12} aria-hidden="true" />
            Dipilih
          </div>
        )}
      </button>

      <div className="pt-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
            <span>{categoryLabel}</span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 border border-[var(--border)]"
                style={{ backgroundColor: palette?.bgPrimary }}
              />
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 border border-[var(--border)]"
                style={{ backgroundColor: palette?.accent }}
              />
            </span>
          </div>

          <div>
            <h3 className="font-display text-2xl font-light text-[var(--text-primary)] leading-snug">
              {tpl.displayName}
            </h3>
            <p className="font-body text-xs text-[var(--text-secondary)] mt-0.5">
              {tpl.tagline}
            </p>
          </div>

          <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed line-clamp-2 pt-0.5">
            {tpl.description}
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            disabled={!canEdit}
            aria-pressed={isSelected}
            onClick={() => onSelect(tpl.id)}
            className={`min-h-[44px] flex-1 px-4 inline-flex items-center justify-center gap-1.5 font-body text-xs uppercase tracking-[0.12em] font-medium border transition-colors ${
              isSelected
                ? "border-[var(--surface-ink)] bg-[var(--surface-ink)] text-[var(--surface-ink-fg)]"
                : "border-[var(--text-primary)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-ink)] hover:text-[var(--surface-ink-fg)]"
            }`}
          >
            {isSelected ? (
              <>
                <Check size={13} aria-hidden="true" />
                Desain Aktif
              </>
            ) : (
              "Pakai Desain Ini"
            )}
          </button>
          <button
            type="button"
            onClick={() => onPreview(tpl.id)}
            className="min-h-[44px] px-2 inline-flex items-center gap-1.5 font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            <Eye size={13} aria-hidden="true" />
            Lihat Contoh
          </button>
        </div>
      </div>
    </article>
  );
});

export function InvitationBuilder({
  invitationId,
  invitationSlug,
  tenantType = "personal",
  document: doc,
  canEdit,
  isPublished,
  isExpired = false,
  hasUnpublishedChanges,
  lifecycleLabel,
  packageTierLabel = "Draft Undangan",
  publishedAt,
  expiresAt,
  justPublished = false,
  billingBlockedError = null,
  syncedLyricsEntitled,
  miniGameEntitled = false,
  photoBoothEntitled = false,
  readiness,
  autosaveState,
  autosaveError,
  dirty,
  publishing,
  banners,
  initialStep = "content",
  initialSection = "couple",
  onUpdateDocument,
  onPublish,
  onOpenOperations,
  onOpenMediaPicker,
  onNavigateInternal,
  flushingNav = false,
}: InvitationBuilderProps) {
  const toast = useToast();
  const isResellerWorkspace = tenantType === "reseller" || tenantType === "whitelabel";
  const dashboardHomeHref = isResellerWorkspace ? "/business/dashboard" : "/dashboard";
  const [step, setStep] = useState<BuilderStepId>(initialStep);
  const [mobileStepMenuOpen, setMobileStepMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState<FormSectionKey>(initialSection);
  const [contentMode, setContentMode] = useState<"guided" | "direct">("guided");
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");
  const [previewScreen, setPreviewScreen] = useState<"content" | "cover">("content");
  const [showContentSidePreview, setShowContentSidePreview] = useState(true);
  const [contentPreviewScreen, setContentPreviewScreen] = useState<"content" | "cover">("content");
  const [showQuickPreviewModal, setShowQuickPreviewModal] = useState(false);
  const [templatePreviewId, setTemplatePreviewId] = useState<TemplateId | null>(null);
  const [templateModalDevice, setTemplateModalDevice] = useState<"mobile" | "desktop">("mobile");
  const [templateModalScreen, setTemplateModalScreen] = useState<"content" | "cover">("content");
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [photoEditorTarget, setPhotoEditorTarget] = useState<PhotoEditorTarget | null>(null);
  const [contentLibraryOpen, setContentLibraryOpen] = useState(false);
  const [contentLibraryCategory, setContentLibraryCategory] = useState<ContentCategoryId | "all">("all");
  const [contentLibraryTab, setContentLibraryTab] = useState<"entries" | "packs">("entries");
  const [copiedLink, setCopiedLink] = useState(false);

  const hasExistingCopy = useMemo(() => {
    const quoteSec = doc.sections.find((s) => s.type === "quote");
    const closingSec = doc.sections.find((s) => s.type === "closing");
    const hasQuote = quoteSec?.type === "quote" && String(quoteSec.props.text ?? "").trim().length > 0;
    const hasClosing = closingSec?.type === "closing" && String(closingSec.props.message ?? "").trim().length > 0;
    return hasQuote || hasClosing;
  }, [doc.sections]);

  const handleApplyLibraryEntry = useCallback(
    (entry: ContentLibraryEntry) => {
      if (!canEdit) return;
      const categoryMeta = CONTENT_CATEGORIES.find((c) => c.id === entry.category);
      const target = categoryMeta?.targetField ?? "openingQuote";
      onUpdateDocument((prev) =>
        applyContentEntryToDocument(prev, target, {
          text: entry.text,
          source: entry.source,
        })
      );
      toast.success(`"${entry.title}" diterapkan. Anda tetap bisa mengubahnya kapan saja.`);
    },
    [canEdit, onUpdateDocument, toast]
  );

  const handleApplyCopyPack = useCallback(
    (pack: CopyPack) => {
      if (!canEdit) return;
      onUpdateDocument((prev) => applyCopyPackToDocument(prev, pack));
      toast.success(`Paket tulisan "${pack.name}" diterapkan ke undangan Anda.`);
    },
    [canEdit, onUpdateDocument, toast]
  );

  const deferredPreviewDoc = useDeferredValue(doc);
  const activeTemplate = resolveTemplateDesignSystem(doc);
  const templateModalCloseRef = useRef<HTMLButtonElement>(null);
  const quickPreviewCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    return () => {
      stopAllActiveAudio({ resetTime: true });
    };
  }, [step, templatePreviewId, showQuickPreviewModal]);

  useEffect(() => {
    if (!templatePreviewId && !showQuickPreviewModal) return;
    const releaseScrollLock = acquireBodyScrollLock();
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const rafId = requestAnimationFrame(() => {
      if (templatePreviewId) {
        templateModalCloseRef.current?.focus();
      } else if (showQuickPreviewModal) {
        quickPreviewCloseRef.current?.focus();
      }
    });
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTemplatePreviewId(null);
        setShowQuickPreviewModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      releaseScrollLock();
      previouslyFocused?.focus();
    };
  }, [templatePreviewId, showQuickPreviewModal]);

  const publicUrl = buildPublicInvitationUrl(invitationSlug);
  const waShareUrl = useMemo(() => buildWhatsAppShareUrl(doc, publicUrl), [doc, publicUrl]);

  const templatePreviewDoc = useMemo(() => {
    if (!templatePreviewId) return null;
    return applyTemplateToDocument(doc, templatePreviewId, {
      syncThemePalette: true,
      resetGlobalFonts: true,
    });
  }, [doc, templatePreviewId]);

  const templatePreviewMeta = useMemo(() => {
    if (!templatePreviewId) return null;
    const sys = TEMPLATE_DESIGN_SYSTEM_LIST.find((t) => t.id === templatePreviewId) ?? null;
    const cat = getTemplateCatalogItem(templatePreviewId);
    return sys ? { sys, cat } : null;
  }, [templatePreviewId]);

  const autosaveLabel =
    autosaveState === "saving"
      ? "Menyimpan..."
      : autosaveState === "pending"
        ? "Belum tersimpan"
        : autosaveState === "error"
          ? "Gagal menyimpan"
          : autosaveState === "conflict"
            ? "Perlu muat ulang"
            : dirty
              ? "Menunggu simpan"
              : "Tersimpan otomatis";

  const stepIndex = Math.max(
    0,
    BUILDER_STEPS.findIndex((s) => s.id === step)
  );
  const currentStepMeta = BUILDER_STEPS[stepIndex] ?? BUILDER_STEPS[0]!;
  const progressPercent = Math.round(((stepIndex + 1) / BUILDER_STEPS.length) * 100);
  const prevStep = stepIndex > 0 ? BUILDER_STEPS[stepIndex - 1] : null;
  const nextStep =
    stepIndex >= 0 && stepIndex < BUILDER_STEPS.length - 1
      ? BUILDER_STEPS[stepIndex + 1]
      : null;

  const goToStep = (next: BuilderStepId) => {
    stopAllActiveAudio({ resetTime: true });
    setStep(next);
    setMobileStepMenuOpen(false);
    if (typeof window !== "undefined") {
      if (window.location.pathname.startsWith("/dashboard/")) {
        const url = new URL(window.location.href);
        url.searchParams.set("step", next);
        if (next !== "content") {
          url.searchParams.delete("section");
        }
        window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleGuardedLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (!onNavigateInternal) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateInternal(href);
  };

  const handleSelectTemplate = useCallback(
    (targetId: TemplateId) => {
      if (!canEdit) return;
      const target = TEMPLATE_DESIGN_SYSTEM_LIST.find((t) => t.id === targetId);
      onUpdateDocument((d) =>
        applyTemplateToDocument(d, targetId, {
          syncThemePalette: true,
          resetGlobalFonts: true,
        })
      );
      const notice = `Desain diubah ke ${target?.displayName ?? targetId}. Semua data dan foto Anda tetap aman.`;
      setTemplateNotice(notice);
      toast.success(notice);
      setTemplatePreviewId(null);
    },
    [canEdit, onUpdateDocument, toast]
  );

  const handleOpenTemplatePreview = useCallback((targetId: TemplateId) => {
    setTemplateModalDevice("mobile");
    setTemplateModalScreen("content");
    setTemplatePreviewId(targetId);
  }, []);

  const handleCopyPublicLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      toast.success("Tautan undangan disalin.");
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
      toast.error("Gagal menyalin tautan undangan.");
    }
  };

  const handleJumpToReadiness = (key: string) => {
    const dest = mapReadinessKeyToTarget(key);
    if (dest.section) setOpenSection(dest.section);
    goToStep(dest.step);
  };

  return (
    <div className="kn-workspace min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)] flex flex-col">
      {/* Calm Workspace Studio Sticky Header + Progress Rail */}
      <header className="sticky top-0 z-40 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]/95 backdrop-blur-md text-[var(--ws-text)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          {/* Left: Back + Project Title + Quiet Autosave Status */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href={dashboardHomeHref}
              onClick={(e) => handleGuardedLinkClick(e, dashboardHomeHref)}
              aria-label="Kembali ke Dashboard"
              aria-disabled={flushingNav || undefined}
              className={`min-h-[40px] min-w-[40px] sm:min-w-0 sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-[11px] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] text-xs font-medium transition-colors shrink-0 ${
                flushingNav ? "opacity-60 pointer-events-none" : ""
              }`}
            >
              {flushingNav ? <Loader2 size={14} className="animate-spin" /> : <ArrowLeft size={15} />}
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <span aria-hidden="true" className="hidden sm:inline text-[var(--ws-border)]">
              /
            </span>
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2.5 min-w-0">
              <h1 className="text-base sm:text-lg font-semibold leading-tight truncate text-[var(--ws-text)]">
                {doc.meta.title || doc.couple.displayPair || "Undangan Baru"}
              </h1>
              <span
                role="status"
                aria-live="polite"
                title={autosaveError ?? autosaveLabel}
                className={`font-body text-xs leading-tight whitespace-nowrap shrink-0 ${
                  autosaveState === "error" || autosaveState === "conflict"
                    ? "text-[var(--status-error)] font-medium"
                    : "text-[var(--text-tertiary)]"
                }`}
              >
                <span className="hidden sm:inline">· </span>
                {autosaveLabel}
              </span>
            </div>
          </div>

          {/* Right: Always-accessible Pratinjau & Tamu shortcut */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => goToStep("preview")}
              className="hidden sm:inline-flex min-h-[38px] px-3.5 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--text-secondary)] font-body text-xs font-medium whitespace-nowrap transition-colors"
            >
              <Eye size={13} aria-hidden="true" />
              Pratinjau
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllActiveAudio({ resetTime: true });
                onOpenOperations();
              }}
              className="min-h-[38px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-[var(--radius-control)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] font-body text-xs font-medium whitespace-nowrap transition-colors shrink-0"
            >
              <Users size={13} aria-hidden="true" />
              <span className="hidden sm:inline">Tamu &amp; RSVP</span>
              <span className="sm:hidden">Tamu</span>
            </button>
          </div>
        </div>

        {/* Responsive Progress Navigation */}
        <nav
          aria-label="Langkah pembuatan undangan"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-linen)] text-[var(--text-primary)]"
        >
          {/* Desktop Horizontal Stepper */}
          <div className="hidden sm:grid max-w-6xl mx-auto px-4 sm:px-6 grid-cols-6">
            {BUILDER_STEPS.map((item) => {
              const active = step === item.id;
              const passed = item.stepNum < stepIndex + 1;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "step" : undefined}
                  data-testid={`builder-step-tab-${item.id}`}
                  onClick={() => goToStep(item.id)}
                  className={`min-h-[46px] px-2 flex items-center justify-center gap-2 border-b-2 font-body transition-colors ${
                    active
                      ? "border-[var(--text-primary)] text-[var(--text-primary)] bg-[var(--bg-primary)] font-medium"
                      : passed
                        ? "border-[var(--accent)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 inline-flex items-center justify-center rounded-full border text-[11px] tabular-nums ${
                      active
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : passed
                          ? "border-[var(--accent-text)] bg-[var(--accent-text)] text-white"
                          : "border-[var(--border)] text-[var(--text-tertiary)]"
                    }`}
                  >
                    {passed && !active ? <Check size={11} strokeWidth={2.4} /> : item.stepNum}
                  </span>
                  <span className="text-xs whitespace-nowrap truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile Compact Stepper with Progress Bar & Expandable Stage List */}
          <div className="sm:hidden">
            <div className="px-3 h-11 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-5 w-5 shrink-0 inline-flex items-center justify-center bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-[11px] font-medium tabular-nums">
                  {currentStepMeta.stepNum}
                </span>
                <p className="font-body text-xs text-[var(--text-primary)] truncate">
                  <span className="text-[var(--text-tertiary)] tabular-nums">
                    Tahap {currentStepMeta.stepNum}/{BUILDER_STEPS.length}
                  </span>
                  {" · "}
                  <span className="font-semibold">{currentStepMeta.label}</span>
                </p>
              </div>
              <button
                type="button"
                aria-expanded={mobileStepMenuOpen}
                aria-controls="builder-mobile-step-list"
                onClick={() => setMobileStepMenuOpen((open) => !open)}
                className="min-h-[34px] px-2.5 inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-[11px] font-medium text-[var(--text-primary)] shrink-0"
              >
                <span>Daftar</span>
                <ChevronDown
                  size={13}
                  aria-hidden="true"
                  className={`transition-transform ${mobileStepMenuOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>
            <div className="h-0.5 w-full bg-[var(--border-subtle)]" aria-hidden="true">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {mobileStepMenuOpen && (
              <div
                id="builder-mobile-step-list"
                className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 grid grid-cols-2 gap-1.5"
              >
                {BUILDER_STEPS.map((item) => {
                  const active = step === item.id;
                  const passed = item.stepNum < stepIndex + 1;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? "step" : undefined}
                      onClick={() => goToStep(item.id)}
                      className={`min-h-[40px] px-2.5 flex items-center gap-2 border text-left font-body text-xs transition-colors ${
                        active
                          ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                          : passed
                            ? "border-[var(--accent)]/45 bg-[var(--bg-primary)] text-[var(--text-primary)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <span className="tabular-nums text-[11px] opacity-80">{item.stepNum}.</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>
      </header>

      {/* Banners (recovery, conflict, feedback) */}
      {banners}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
        {/* STEP 1 — TEMPLATE (Primary visual experience, 3-column desktop grid, zero fixed preview stealing width) */}
        {step === "template" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1.5 max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                  Pilih Desain Undangan Anda
                </h2>
                <p className="font-body text-sm text-[var(--text-secondary)]">
                  Pilih tampilan yang paling sesuai dengan nuansa acara Anda. Data nama, acara,
                  dan foto Anda tetap aman saat berganti desain.
                </p>
              </div>
              <p className="font-body text-xs text-[var(--text-tertiary)] shrink-0">
                {TEMPLATE_DESIGN_SYSTEM_LIST.length} desain siap pakai · Aktif:{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {activeTemplate.displayName}
                </span>
              </p>
            </div>

            {templateNotice && (
              <div
                role="status"
                className="border border-[var(--accent)]/50 bg-[var(--bg-secondary)] px-4 py-3 flex items-center justify-between gap-3 font-body text-xs text-[var(--text-primary)]"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[var(--accent)] shrink-0" />
                  {templateNotice}
                </span>
                <button
                  type="button"
                  aria-label="Tutup pemberitahuan"
                  onClick={() => setTemplateNotice(null)}
                  className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {TEMPLATE_DESIGN_SYSTEM_LIST.map((tpl, idx) => (
                <BuilderTemplateCard
                  key={tpl.id}
                  tpl={tpl}
                  isSelected={activeTemplate.id === tpl.id}
                  canEdit={canEdit}
                  priority={idx < 3}
                  onSelect={handleSelectTemplate}
                  onPreview={handleOpenTemplatePreview}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 2 — ISI UNDANGAN (Guided Wedding Creation + optional Edit Cepat + Live Preview) */}
        {step === "content" && (
          <div
            className={
              showContentSidePreview
                ? "grid gap-8 xl:grid-cols-[minmax(0,1fr)_390px] items-start"
                : "max-w-3xl mx-auto"
            }
          >
            <div className="min-w-0 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                    Isi Undangan
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)] mt-0.5">
                    {contentMode === "guided"
                      ? "Dipandu satu per satu dengan pilihan siap pakai, atau beralih ke Edit Cepat."
                      : "Tampilan ringkas untuk langsung mengubah bagian tertentu."}
                  </p>
                </div>

                {/* Mode switcher + Single responsive Preview button */}
                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <div
                    role="group"
                    aria-label="Mode pengisian undangan"
                    className="inline-flex rounded-xl bg-[var(--ws-soft)] p-1"
                  >
                    <button
                      type="button"
                      data-testid="content-mode-guided"
                      aria-pressed={contentMode === "guided"}
                      onClick={() => setContentMode("guided")}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        contentMode === "guided"
                          ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                          : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                      }`}
                    >
                      Dipandu
                    </button>
                    <button
                      type="button"
                      data-testid="content-mode-direct"
                      aria-pressed={contentMode === "direct"}
                      onClick={() => setContentMode("direct")}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        contentMode === "direct"
                          ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                          : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                      }`}
                    >
                      Edit Cepat
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="content-preview-btn-desktop"
                    onClick={() => setShowContentSidePreview((prev) => !prev)}
                    className="hidden xl:inline-flex ws-btn-secondary !min-h-[42px] !px-3.5 !text-xs"
                  >
                    <Eye size={14} aria-hidden="true" />
                    {showContentSidePreview ? "Tutup Hasil" : "Lihat Hasil"}
                  </button>
                  <button
                    type="button"
                    data-testid="content-preview-btn-mobile"
                    onClick={() => setShowQuickPreviewModal(true)}
                    className="xl:hidden ws-btn-secondary !min-h-[42px] !px-3.5 !text-xs"
                  >
                    <Eye size={14} aria-hidden="true" />
                    Lihat Hasil
                  </button>
                </div>
              </div>

              {contentMode === "guided" ? (
                <GuidedWeddingStudio
                  doc={doc}
                  canEdit={canEdit}
                  activeSection={openSection}
                  onChangeSection={(key) => setOpenSection(key)}
                  onUpdateDocument={onUpdateDocument}
                  onOpenContentLibrary={(cat, tab = "entries") => {
                    setContentLibraryCategory(cat);
                    setContentLibraryTab(tab);
                    setContentLibraryOpen(true);
                  }}
                  onOpenPhotoEditor={(target) => setPhotoEditorTarget(target)}
                  onOpenPhotosStep={() => goToStep("photos")}
                  onOpenPreview={() => setShowQuickPreviewModal(true)}
                />
              ) : (
                <div className="space-y-3">
                  {canEdit && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setContentLibraryCategory("all");
                          setContentLibraryTab("entries");
                          setContentLibraryOpen(true);
                        }}
                        className="ws-btn-soft !min-h-[40px] !px-3.5 !text-xs font-semibold"
                      >
                        <BookOpen size={14} aria-hidden="true" />
                        Pilih Kata-kata
                      </button>
                    </div>
                  )}
                  <BuilderStepForms
                    doc={doc}
                    canEdit={canEdit}
                    openSection={openSection}
                    onToggleSection={(key) => setOpenSection(key)}
                    onUpdateDocument={onUpdateDocument}
                    onOpenContentLibrary={(cat) => {
                      setContentLibraryCategory(cat);
                      setContentLibraryTab("entries");
                      setContentLibraryOpen(true);
                    }}
                  />
                </div>
              )}
            </div>

            {showContentSidePreview && (
              <aside
                aria-label="Pratinjau langsung undangan"
                className="hidden xl:flex flex-col gap-2.5 sticky top-[116px]"
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="inline-flex rounded-xl bg-[var(--ws-soft)] p-1">
                    <button
                      type="button"
                      aria-pressed={contentPreviewScreen === "content"}
                      onClick={() => setContentPreviewScreen("content")}
                      className={`px-3 py-1.5 rounded-lg font-body text-xs font-medium ${
                        contentPreviewScreen === "content"
                          ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                          : "text-[var(--ws-text-secondary)]"
                      }`}
                    >
                      Isi
                    </button>
                    <button
                      type="button"
                      aria-pressed={contentPreviewScreen === "cover"}
                      onClick={() => setContentPreviewScreen("cover")}
                      className={`px-3 py-1.5 rounded-lg font-body text-xs font-medium ${
                        contentPreviewScreen === "cover"
                          ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                          : "text-[var(--ws-text-secondary)]"
                      }`}
                    >
                      Sampul
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep("preview")}
                    className="font-body text-xs font-medium text-[var(--accent-text)] hover:underline inline-flex items-center gap-1"
                  >
                    <Eye size={13} />
                    Buka penuh
                  </button>
                </div>

                <div className="relative isolate h-[calc(100dvh-160px)] min-h-[500px] max-h-[760px] w-[390px] overflow-y-auto overflow-x-clip rounded-2xl border border-[var(--ws-border)] bg-[var(--bg-primary)] shadow-[var(--ws-shadow-card)]">
                  <DocumentRenderer
                    key={`side-${contentPreviewScreen}`}
                    document={deferredPreviewDoc}
                    invitationSlug={invitationSlug}
                    invitationId={invitationId}
                    guestName="Tamu Undangan"
                    photoBoothPlacement="outside"
                    renderMode="preview"
                    previewViewport="mobile"
                    showHiddenSections={false}
                    skipOpening={contentPreviewScreen === "content"}
                    isPreview
                    containedInFrame
                    applyDocumentTheme
                  />
                </div>
              </aside>
            )}
          </div>
        )}

        {/* STEP 3 — FOTO (Single centralized hub for all cover, couple, banner, and gallery photos) */}
        {step === "photos" && (
          <BuilderPhotosStep
            doc={doc}
            canEdit={canEdit}
            onUpdateDocument={onUpdateDocument}
            onOpenPhotoEditor={(target) => setPhotoEditorTarget(target)}
            onOpenMediaPicker={onOpenMediaPicker}
          />
        )}

        {/* STEP 4 — PERSONALISASI */}
        {step === "personalization" && (
          <BuilderPersonalizationStep
            invitationId={invitationId}
            doc={doc}
            canEdit={canEdit}
            isResellerWorkspace={isResellerWorkspace}
            syncedLyricsEntitled={syncedLyricsEntitled}
            miniGameEntitled={miniGameEntitled}
            photoBoothEntitled={photoBoothEntitled}
            onUpdateDocument={onUpdateDocument}
            onOpenTemplateGallery={() => goToStep("template")}
            onNavigateInternal={onNavigateInternal}
          />
        )}

        {/* STEP 5 — PRATINJAU (Authentic interactive recipient preview) */}
        {step === "preview" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl text-[var(--text-primary)]">
                  Pratinjau Tampilan Penerima
                </h2>
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  Desain {activeTemplate.displayName} · Coba buka sampul dan gulir seperti tamu
                  undangan Anda.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
                  role="group"
                  aria-label="Ukuran layar pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={previewDevice === "mobile"}
                    onClick={() => setPreviewDevice("mobile")}
                    className={`min-h-[40px] px-3 inline-flex items-center gap-1.5 font-body text-xs ${
                      previewDevice === "mobile"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Smartphone size={13} />
                    HP
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewDevice === "desktop"}
                    onClick={() => setPreviewDevice("desktop")}
                    className={`min-h-[40px] px-3 border-l border-[var(--border)] inline-flex items-center gap-1.5 font-body text-xs ${
                      previewDevice === "desktop"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Monitor size={13} />
                    Desktop
                  </button>
                </div>

                <div
                  className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
                  role="group"
                  aria-label="Mulai pratinjau dari"
                >
                  <button
                    type="button"
                    aria-pressed={previewScreen === "cover"}
                    onClick={() => setPreviewScreen("cover")}
                    className={`min-h-[40px] px-3 font-body text-xs ${
                      previewScreen === "cover"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewScreen === "content"}
                    onClick={() => setPreviewScreen("content")}
                    className={`min-h-[40px] px-3 border-l border-[var(--border)] font-body text-xs ${
                      previewScreen === "content"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Isi Undangan
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[var(--bg-secondary)] border border-[var(--border)] p-2 sm:p-6 flex justify-center">
              <div
                className={`relative isolate overflow-y-auto overflow-x-clip bg-[var(--bg-primary)] border border-[var(--border)] shadow-sm transition-all duration-200 ${
                  previewDevice === "mobile"
                    ? "w-full max-w-[390px] h-[76dvh] min-h-[520px]"
                    : "w-full max-w-full h-[78dvh] min-h-[540px]"
                }`}
              >
                <DocumentRenderer
                  key={`step4-${previewDevice}-${previewScreen}`}
                  document={doc}
                  invitationSlug={invitationSlug}
                  invitationId={invitationId}
                  guestName="Tamu Undangan"
                  photoBoothPlacement="outside"
                  renderMode="preview"
                  previewViewport={previewDevice}
                  skipOpening={previewScreen === "content"}
                  isPreview
                  containedInFrame
                  applyDocumentTheme
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 6 — PUBLIKASIKAN */}
        {step === "publish" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                {justPublished
                  ? "Selamat! Undanganmu sudah resmi diterbitkan."
                  : "Siap Membagikan Undangan Anda?"}
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                {justPublished
                  ? "Link undangan kini aktif untuk tamu. Anda tetap bebas mengedit isi, foto, atau mengganti desain template selama masa aktif tanpa biaya tambahan."
                  : "Periksa kelengkapan informasi di bawah ini, terbitkan undangan, lalu bagikan tautannya ke keluarga dan sahabat melalui WhatsApp."}
              </p>
            </div>

            {justPublished && (
              <section className="border-2 border-[var(--accent)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="eyebrow text-[var(--accent)] inline-flex items-center gap-1.5">
                    <CheckCircle2 size={14} />
                    Publikasi Berhasil
                  </p>
                  <span className="font-body text-xs text-[var(--text-secondary)] tabular-nums">
                    {packageTierLabel}
                    {expiresAt
                      ? ` · Aktif s.d. ${formatIndonesianDate(expiresAt)}`
                      : isResellerWorkspace
                        ? " · Aktif 6 bulan"
                        : " · Aktif 12 bulan"}
                  </span>
                </div>
                <p className="font-body text-sm text-[var(--text-primary)]">
                  Undangan sudah online! Salin link atau langsung bagikan ke WhatsApp dari kotak
                  berbagi di bawah ini.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => goToStep("content")}
                    className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                  >
                    Edit Undangan
                  </button>
                  <Link
                    href={`/dashboard/${invitationId}/publish`}
                    onClick={(e) =>
                      handleGuardedLinkClick(e, `/dashboard/${invitationId}/publish`)
                    }
                    className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                  >
                    {isResellerWorkspace
                      ? "Kelola Publikasi & Layanan Tambahan"
                      : "Kelola Status & Layanan Tambahan"}
                  </Link>
                </div>
              </section>
            )}

            {billingBlockedError && (
              <section className="border border-[var(--status-warning)]/35 bg-[var(--status-warning-bg)] p-5 space-y-3 font-body text-xs text-[var(--status-warning)]">
                <p className="font-semibold text-sm">{billingBlockedError}</p>
                <p className="opacity-90 leading-relaxed">
                  {isResellerWorkspace
                    ? "Seluruh data dan foto di draft undangan tersimpan aman. Konfirmasikan penggunaan 1 poin reseller Anda agar undangan langsung tayang selama 6 bulan."
                    : "Seluruh data dan foto di draft undanganmu tersimpan aman. Pilih paket Basic atau Premium khusus untuk undangan ini agar langsung dapat diterbitkan."}
                </p>
                <Link
                  href={`/dashboard/${invitationId}/publish`}
                  onClick={(e) =>
                    handleGuardedLinkClick(e, `/dashboard/${invitationId}/publish`)
                  }
                  className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[42px] inline-flex items-center gap-1.5"
                >
                  {isResellerWorkspace
                    ? "Konfirmasi Poin & Terbitkan"
                    : "Lanjut ke Pembayaran & Terbit"}
                </Link>
              </section>
            )}

            {/* Readiness & Publish Card */}
            <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <p className="font-body text-xs text-[var(--text-tertiary)]">
                    Status Undangan
                  </p>
                  <p className="font-display text-2xl text-[var(--text-primary)]">
                    {isExpired
                      ? isResellerWorkspace
                        ? "Kedaluwarsa · Perlu Aktivasi Ulang (1 Poin)"
                        : "Kedaluwarsa · Perlu Aktivasi Ulang"
                      : isPublished
                        ? hasUnpublishedChanges || dirty
                          ? "Terbit · Ada Perubahan Baru"
                          : "Aktif (Sudah Terbit)"
                        : readiness.ready
                          ? "Siap Diterbitkan"
                          : `${readiness.missingCount} Hal Perlu Dilengkapi`}
                  </p>
                </div>
                <div className="text-left sm:text-right space-y-1">
                  <p className="font-body text-xs text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">{packageTierLabel}</strong> ·{" "}
                    {lifecycleLabel} · {activeTemplate.displayName}
                  </p>
                  <p className="font-body text-[11px] text-[var(--text-tertiary)] tabular-nums">
                    {expiresAt
                      ? isExpired
                        ? `Berakhir ${formatIndonesianDate(expiresAt)}`
                        : `Aktif s.d. ${formatIndonesianDate(expiresAt)}`
                      : isPublished && publishedAt
                        ? `Terbit ${formatIndonesianDate(publishedAt)}`
                        : isResellerWorkspace
                          ? "Masa aktif 6 bulan dimulai saat undangan diterbitkan"
                          : "Masa aktif 12 bulan dimulai saat undangan diterbitkan"}
                    {" · "}
                    <Link
                      href={`/dashboard/${invitationId}/publish`}
                      onClick={(e) =>
                        handleGuardedLinkClick(e, `/dashboard/${invitationId}/publish`)
                      }
                      className="text-[var(--accent)] underline underline-offset-4 hover:opacity-80"
                    >
                      {isResellerWorkspace ? "Halaman Publikasi Reseller" : "Kelola Publikasi"}
                    </Link>
                  </p>
                </div>
              </div>

              <ul className="divide-y divide-[var(--border-subtle)]">
                {readiness.checks.map((item) => (
                  <li
                    key={item.key}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {item.passed ? (
                        <CheckCircle2
                          size={16}
                          className="mt-0.5 text-[var(--accent)] shrink-0"
                        />
                      ) : (
                        <AlertCircle
                          size={16}
                          className="mt-0.5 text-[var(--status-warning)] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-body text-sm text-[var(--text-primary)]">
                          {item.label}
                        </p>
                        {!item.passed && item.hint && (
                          <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
                            {item.hint}
                          </p>
                        )}
                      </div>
                    </div>
                    {!item.passed && (
                      <button
                        type="button"
                        onClick={() => handleJumpToReadiness(item.key)}
                        className="shrink-0 font-body text-xs font-medium text-[var(--accent)] underline underline-offset-4 hover:opacity-80 min-h-[36px] px-1"
                      >
                        Lengkapi
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              {doc.features?.photoBooth && !photoBoothEntitled && (
                <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 px-4 py-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                      PhotoBooth Tamu dipilih di draft undangan ini
                    </p>
                    <p className="font-body text-[11px] text-[var(--text-secondary)]">
                      {isResellerWorkspace
                        ? "Aktifkan layanan tambahan PhotoBooth menggunakan saldo poin reseller Anda langsung di halaman publikasi."
                        : "Pilihan PhotoBooth akan otomatis terbawa saat Anda melanjutkan ke halaman publikasi & pembayaran."}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/${invitationId}/publish?addon=photobooth`}
                    onClick={(e) =>
                      handleGuardedLinkClick(
                        e,
                        `/dashboard/${invitationId}/publish?addon=photobooth`
                      )
                    }
                    className="font-body text-xs font-medium text-[var(--accent)] underline underline-offset-4 hover:opacity-80 whitespace-nowrap shrink-0"
                  >
                    Atur di Halaman Publikasi
                  </Link>
                </div>
              )}

              {canEdit && (
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    data-testid="builder-publish-btn"
                    disabled={publishing || !readiness.ready}
                    onClick={() => void onPublish()}
                    className="min-h-[48px] flex-1 px-6 inline-flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-sm font-medium hover:opacity-90 disabled:opacity-45 transition-opacity"
                  >
                    {publishing ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Send size={15} />
                    )}
                    {publishing
                      ? "Sedang Menayangkan..."
                      : isPublished
                        ? "Perbarui Undangan Online"
                        : isResellerWorkspace
                          ? isExpired
                            ? "Aktifkan Ulang (1 Poin)"
                            : "Konfirmasi 1 Poin & Tayangkan"
                          : "Tayangkan Undangan Sekarang"}
                  </button>
                  <button
                    type="button"
                    onClick={() => goToStep("preview")}
                    className="min-h-[48px] px-5 inline-flex items-center justify-center gap-2 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-sm text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                  >
                    <Eye size={15} />
                    Lihat Hasil Akhir
                  </button>
                </div>
              )}
            </section>

            {/* Share Section */}
            <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="font-display text-xl text-[var(--text-primary)]">
                  Alamat &amp; Berbagi Undangan
                </h3>
                <p className="font-body text-xs text-[var(--text-secondary)] mt-0.5">
                  {isPublished
                    ? "Undangan Anda sudah aktif dan dapat dibuka oleh seluruh tamu."
                    : "Alamat undangan ini akan aktif segera setelah Anda menekan tombol Tayangkan."}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  readOnly
                  aria-label="Alamat tautan publik undangan"
                  value={publicUrl}
                  className="input-box !min-h-[44px] font-mono text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={() => void handleCopyPublicLink()}
                  className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
                >
                  {copiedLink ? (
                    <Check size={14} className="text-[var(--accent)]" />
                  ) : (
                    <Copy size={14} />
                  )}
                  {copiedLink ? "Tersalin" : "Salin Link"}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={waShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 bg-[#1f7a4c] text-white font-body text-xs font-medium hover:bg-[#19663f] transition-colors"
                >
                  <MessageCircle size={15} />
                  Bagikan ke WhatsApp
                </a>
                {isPublished && (
                  <Link
                    href={`/i/${invitationSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                  >
                    <ExternalLink size={14} />
                    Buka Undangan Publik
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onOpenOperations}
                  className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                >
                  <Users size={14} />
                  Kelola Tamu &amp; RSVP
                </button>
              </div>
            </section>
          </div>
        )}

        {/* In-Flow Bottom Step Navigation (Never overlaps or slices content) */}
        <nav
          aria-label="Navigasi antar langkah"
          className={`mt-10 pt-6 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 ${
            step === "content" && !showContentSidePreview
              ? "max-w-3xl mx-auto"
              : step === "photos"
                ? "max-w-5xl mx-auto"
                : step === "personalization"
                  ? "max-w-4xl mx-auto"
                  : step === "publish"
                    ? "max-w-3xl mx-auto"
                    : ""
          }`}
        >
          {prevStep ? (
            <button
              type="button"
              onClick={() => goToStep(prevStep.id)}
              className="min-h-[44px] px-3 sm:px-4 inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Kembali ke {prevStep.label}</span>
              <span className="sm:hidden">Kembali</span>
            </button>
          ) : (
            <span className="font-body text-xs text-[var(--text-tertiary)]">
              Langkah {stepIndex + 1} dari {BUILDER_STEPS.length}
            </span>
          )}

          {nextStep ? (
            <button
              type="button"
              data-testid="builder-next-step"
              onClick={() => goToStep(nextStep.id)}
              className="min-h-[44px] ml-auto px-3.5 sm:px-5 inline-flex items-center gap-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">Lanjut ke {nextStep.label}</span>
              <span className="sm:hidden">{nextStep.label}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : null}
        </nav>
      </main>

      {/* Template On-Demand Larger Preview Modal */}
      {templatePreviewId && templatePreviewDoc && templatePreviewMeta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau template ${templatePreviewMeta.sys.displayName}`}
          className="fixed inset-0 z-[65] bg-black/70 flex flex-col px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-6"
        >
          <div className="max-w-5xl w-full mx-auto flex-1 min-h-0 bg-[var(--bg-elevated)] border border-[var(--border)] flex flex-col overflow-hidden">
            <header className="shrink-0 px-4 sm:px-5 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-xl text-[var(--text-primary)] truncate leading-tight">
                  {templatePreviewMeta.sys.displayName}
                </p>
                <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                  {TEMPLATE_CATEGORY_LABELS[templatePreviewMeta.sys.category]} · Dengan isi undangan
                  Anda
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div
                  className="hidden sm:inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
                  role="group"
                  aria-label="Layar pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={templateModalDevice === "mobile"}
                    onClick={() => setTemplateModalDevice("mobile")}
                    className={`min-h-[38px] px-2.5 inline-flex items-center gap-1 font-body text-xs ${
                      templateModalDevice === "mobile"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Smartphone size={12} />
                    HP
                  </button>
                  <button
                    type="button"
                    aria-pressed={templateModalDevice === "desktop"}
                    onClick={() => setTemplateModalDevice("desktop")}
                    className={`min-h-[38px] px-2.5 border-l border-[var(--border)] inline-flex items-center gap-1 font-body text-xs ${
                      templateModalDevice === "desktop"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Monitor size={12} />
                    Desktop
                  </button>
                </div>

                <div
                  className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
                  role="group"
                  aria-label="Bagian pembuka pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={templateModalScreen === "cover"}
                    onClick={() => setTemplateModalScreen("cover")}
                    className={`min-h-[38px] px-2.5 font-body text-xs ${
                      templateModalScreen === "cover"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={templateModalScreen === "content"}
                    onClick={() => setTemplateModalScreen("content")}
                    className={`min-h-[38px] px-2.5 border-l border-[var(--border)] font-body text-xs ${
                      templateModalScreen === "content"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    Isi
                  </button>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(templatePreviewId)}
                    className="min-h-[38px] px-3.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 whitespace-nowrap"
                  >
                    Pakai Desain Ini
                  </button>
                )}
                <button
                  ref={templateModalCloseRef}
                  type="button"
                  onClick={() => setTemplatePreviewId(null)}
                  aria-label="Tutup pratinjau template"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X size={16} />
                </button>
              </div>
            </header>

            <div className="flex-1 min-h-0 overflow-hidden bg-[var(--bg-secondary)] p-2 sm:p-6 flex justify-center items-stretch">
              <div
                className={`relative isolate h-full overflow-y-auto overflow-x-clip bg-[var(--bg-primary)] border border-[var(--border)] shadow-sm ${
                  templateModalDevice === "mobile"
                    ? "w-full max-w-[390px]"
                    : "w-full max-w-full"
                }`}
              >
                <DocumentRenderer
                  key={`tpl-${templatePreviewId}-${templateModalDevice}-${templateModalScreen}`}
                  document={templatePreviewDoc}
                  invitationSlug={invitationSlug}
                  invitationId={invitationId}
                  guestName="Tamu Undangan"
                  photoBoothPlacement="outside"
                  renderMode="preview"
                  previewViewport={templateModalDevice}
                  skipOpening={templateModalScreen === "content"}
                  isPreview
                  containedInFrame
                  applyDocumentTheme
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Preview Modal for Tablet / Mobile during Isi Data */}
      {showQuickPreviewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau undangan sementara"
          className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-[2px] flex flex-col px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-6"
        >
          <div className="max-w-md w-full mx-auto flex-1 min-h-0 rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] flex flex-col overflow-hidden shadow-2xl">
            <header className="shrink-0 px-4 py-3 border-b border-[var(--ws-border-subtle)] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--ws-text)] truncate">
                  Hasil Undangan
                </p>
                <p className="text-[11px] text-[var(--ws-text-muted)] truncate">
                  {activeTemplate.displayName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl bg-[var(--ws-soft)] p-0.5">
                  <button
                    type="button"
                    aria-pressed={contentPreviewScreen === "cover"}
                    onClick={() => setContentPreviewScreen("cover")}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium ${
                      contentPreviewScreen === "cover"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={contentPreviewScreen === "content"}
                    onClick={() => setContentPreviewScreen("content")}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium ${
                      contentPreviewScreen === "content"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    Isi
                  </button>
                </div>
                <button
                  ref={quickPreviewCloseRef}
                  type="button"
                  onClick={() => setShowQuickPreviewModal(false)}
                  aria-label="Tutup pratinjau"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)]"
                >
                  <X size={16} />
                </button>
              </div>
            </header>
            <div className="relative flex-1 min-h-0 overflow-y-auto overflow-x-clip bg-[var(--bg-primary)]">
              <DocumentRenderer
                key={`quick-${contentPreviewScreen}`}
                document={doc}
                invitationSlug={invitationSlug}
                invitationId={invitationId}
                guestName="Tamu Undangan"
                photoBoothPlacement="outside"
                renderMode="preview"
                previewViewport="mobile"
                skipOpening={contentPreviewScreen === "content"}
                isPreview
                containedInFrame
                applyDocumentTheme
              />
            </div>
          </div>
        </div>
      )}

      {/* Photo Editor Modal */}
      {photoEditorTarget && (
        <PhotoEditorModal
          target={photoEditorTarget}
          invitationId={invitationId}
          canEdit={canEdit}
          onOpenLibrary={onOpenMediaPicker}
          onClose={() => setPhotoEditorTarget(null)}
        />
      )}

      {/* Shared Content Library & Copy Packs Sheet */}
      <ContentLibrarySheet
        key={`${contentLibraryCategory}-${contentLibraryTab}-${contentLibraryOpen ? "open" : "closed"}`}
        open={contentLibraryOpen}
        onClose={() => setContentLibraryOpen(false)}
        initialCategory={contentLibraryCategory}
        initialTab={contentLibraryTab}
        hasExistingText={hasExistingCopy}
        onSelectEntry={handleApplyLibraryEntry}
        onSelectCopyPack={handleApplyCopyPack}
      />
    </div>
  );
}
