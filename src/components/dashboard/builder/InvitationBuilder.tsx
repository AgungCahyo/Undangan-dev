"use client";

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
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
import { useOverlayBehavior } from "@/src/hooks/useOverlayBehavior";
import {
  BACKDROP_VARIANTS,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REDUCED_TRANSITION,
} from "@/src/lib/motion";

export type AutosaveState = "idle" | "pending" | "saving" | "saved" | "error" | "conflict";
import { GuidedWeddingStudio } from "./GuidedWeddingStudio";
import {
  AtelierBotanicalSprig,
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
  AtelierSpecimenStamp,
  AtelierWaxSeal,
} from "@/src/components/atelier/AtelierOrnaments";
import { BuilderPhotosStep } from "./BuilderPhotosStep";
import { BuilderPersonalizationStep } from "./BuilderPersonalizationStep";
import type { PhotoEditorTarget } from "./PhotoEditorModal";
import {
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
const PersonalQuickFeaturesModal = dynamic(
  () =>
    import("./PersonalQuickFeaturesModal").then(
      (m) => m.PersonalQuickFeaturesModal
    ),
  { ssr: false }
);

const subscribeOriginNoop = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "";

interface InvitationBuilderProps {
  invitationId: string;
  invitationSlug: string;
  tenantType?: "personal" | "reseller" | "whitelabel";
  document: InvitationDocumentV1;
  canEdit: boolean;
  isPublished: boolean;
  isExpired?: boolean;
  isLegacyRoot?: boolean;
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
  onSlugUpdated?: (nextSlug: string) => void;
  onPublish: () => Promise<void> | void;
  onOpenOperations: () => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
  onNavigateInternal?: (href: string) => void;
  flushingNav?: boolean;
}

const RESELLER_BUILDER_STEPS: ReadonlyArray<{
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

const PERSONAL_BUILDER_STEPS: ReadonlyArray<{
  id: BuilderStepId;
  stepNum: number;
  label: string;
  shortLabel: string;
  Icon: typeof LayoutTemplate;
}> = [
  { id: "template", stepNum: 1, label: "Desain", shortLabel: "Desain", Icon: LayoutTemplate },
  { id: "content", stepNum: 2, label: "Isi", shortLabel: "Isi", Icon: FileText },
  { id: "photos", stepNum: 3, label: "Foto", shortLabel: "Foto", Icon: ImagePlus },
  { id: "preview", stepNum: 4, label: "Lihat", shortLabel: "Lihat", Icon: Eye },
  { id: "publish", stepNum: 5, label: "Terbitkan", shortLabel: "Terbitkan", Icon: Send },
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
      className={`group relative overflow-hidden rounded-[20px] bg-[#fffcf6] p-2.5 sm:p-3.5 flex flex-col border transition-all duration-200 ${
        isSelected
          ? "border-[#5c1f24] ring-2 ring-[#e8c67c]/65 shadow-[0_18px_36px_-22px_rgba(92,31,36,0.38)]"
          : "border-[#dccab0] shadow-[0_12px_28px_-22px_rgba(32,20,18,0.24)] hover:border-[#bfa27a] hover:-translate-y-0.5"
      }`}
    >
      {isSelected && (
        <AtelierCornerOrnament
          variant="deco"
          position="br"
          className="w-12 sm:w-14 opacity-[0.18] pointer-events-none"
        />
      )}
      <button
        type="button"
        onClick={() => onPreview(tpl.id)}
        aria-label={`Lihat contoh desain ${tpl.displayName}`}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-[13px] bg-[#f4ebdc] p-1.5 border border-[#dfd0b8] text-left cursor-pointer transition-colors"
      >
        <div className="relative h-full w-full overflow-hidden rounded-[9px] bg-[#ece0cc]">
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
            <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 inline-flex items-center gap-1 rounded-full bg-[#193229] text-[#f9f2e7] border border-[#e8c67c]/60 px-2 py-0.5 sm:px-2.5 sm:py-1 text-xs font-semibold shadow-sm">
              <Check size={12} aria-hidden="true" className="text-[#e8c67c]" />
              <span className="hidden sm:inline">Dipilih</span>
            </div>
          )}
        </div>
      </button>

      <div className="relative z-10 pt-2.5 sm:pt-3.5 px-0.5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3.5 min-w-0">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5 text-xs font-medium text-[var(--ws-text-muted)] min-w-0">
            <span className="truncate">{categoryLabel}</span>
            <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
              <span
                className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-[#c9b394]"
                style={{ backgroundColor: palette?.bgPrimary }}
              />
              <span
                className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-[#c9b394]"
                style={{ backgroundColor: palette?.accent }}
              />
            </span>
          </div>

          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-[21px] font-medium text-[var(--ws-text)] leading-snug truncate">
              {tpl.displayName}
            </h3>
            <p className="hidden sm:block text-xs text-[var(--ws-text-secondary)] mt-0.5 truncate">
              {tpl.tagline}
            </p>
          </div>

          <p className="text-xs text-[var(--ws-text-muted)] leading-snug line-clamp-1">
            {tpl.description}
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 pt-0.5">
          <button
            type="button"
            disabled={!canEdit}
            aria-pressed={isSelected}
            onClick={() => onSelect(tpl.id)}
            className={`flex-1 min-w-0 !min-h-[44px] !px-2.5 sm:!px-4 !text-xs ${
              isSelected ? "ws-btn-primary" : "ws-btn-secondary"
            }`}
          >
            {isSelected ? (
              <>
                <Check size={13} aria-hidden="true" className="shrink-0" />
                <span className="truncate">Aktif</span>
              </>
            ) : (
              <span className="truncate">Pakai</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onPreview(tpl.id)}
            aria-label={`Lihat contoh ${tpl.displayName}`}
            className="ws-btn-soft !min-h-[44px] !min-w-[44px] !px-0 sm:!px-3.5 !text-xs shrink-0"
          >
            <Eye size={14} aria-hidden="true" />
            <span className="hidden sm:inline">Contoh</span>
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
  isLegacyRoot = false,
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
  onSlugUpdated,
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
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");
  const [previewScreen, setPreviewScreen] = useState<"content" | "cover">("content");
  const [showContentSidePreview, setShowContentSidePreview] = useState(true);
  const [contentPreviewScreen, setContentPreviewScreen] = useState<"content" | "cover">("content");
  const [showQuickPreviewModal, setShowQuickPreviewModal] = useState(false);
  const [quickFeaturesOpen, setQuickFeaturesOpen] = useState(false);
  const [templatePreviewId, setTemplatePreviewId] = useState<TemplateId | null>(null);
  const [templateModalDevice, setTemplateModalDevice] = useState<"mobile" | "desktop">("mobile");
  const [templateModalScreen, setTemplateModalScreen] = useState<"content" | "cover">("content");
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [photoEditorTarget, setPhotoEditorTarget] = useState<PhotoEditorTarget | null>(null);
  const [contentLibraryOpen, setContentLibraryOpen] = useState(false);
  const [contentLibraryCategory, setContentLibraryCategory] = useState<ContentCategoryId | "all">("all");
  const [contentLibraryTab, setContentLibraryTab] = useState<"entries" | "packs">("entries");
  const [copiedLink, setCopiedLink] = useState(false);
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft] = useState(invitationSlug);
  const [savingSlug, setSavingSlug] = useState(false);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const canEditSlug = canEdit && !isLegacyRoot && !isResellerWorkspace;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const vv = window.visualViewport;
    let baselineHeight = vv?.height ?? window.innerHeight;
    const updateKeyboard = () => {
      const isNarrow = window.innerWidth < 640;
      if (!isNarrow) {
        setKeyboardOpen(false);
        return;
      }
      const active = document.activeElement;
      const isTextField =
        active instanceof HTMLInputElement
          ? !["checkbox", "radio", "range", "button", "submit", "file", "date"].includes(active.type)
          : active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement;
      const heightShrunk = vv ? baselineHeight - vv.height > 140 : false;
      setKeyboardOpen(isTextField || heightShrunk);
    };
    const handleResize = () => {
      if (vv && window.innerWidth < 640 && vv.height > baselineHeight) {
        baselineHeight = vv.height;
      }
      updateKeyboard();
    };
    document.addEventListener("focusin", updateKeyboard);
    document.addEventListener("focusout", updateKeyboard);
    vv?.addEventListener("resize", handleResize);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("focusin", updateKeyboard);
      document.removeEventListener("focusout", updateKeyboard);
      vv?.removeEventListener("resize", handleResize);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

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

  const prefersReduced = useReducedMotion();
  const templateModalPanelRef = useRef<HTMLDivElement>(null);
  const quickPreviewPanelRef = useRef<HTMLDivElement>(null);
  const handleCloseTemplatePreview = useCallback(() => setTemplatePreviewId(null), []);
  const handleCloseQuickPreview = useCallback(() => setShowQuickPreviewModal(false), []);

  useOverlayBehavior({
    open: Boolean(templatePreviewId),
    containerRef: templateModalPanelRef,
    onClose: handleCloseTemplatePreview,
    dismissible: true,
    lockScroll: true,
    trapFocus: true,
    autoFocus: true,
  });

  useOverlayBehavior({
    open: showQuickPreviewModal,
    containerRef: quickPreviewPanelRef,
    onClose: handleCloseQuickPreview,
    dismissible: true,
    lockScroll: true,
    trapFocus: true,
    autoFocus: true,
  });

  const clientOrigin = useSyncExternalStore(
    subscribeOriginNoop,
    getClientOrigin,
    getServerOrigin
  );
  const publicUrl = clientOrigin
    ? `${clientOrigin}/i/${invitationSlug}`
    : `/i/${invitationSlug}`;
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

  const activeSteps = isResellerWorkspace
    ? RESELLER_BUILDER_STEPS
    : PERSONAL_BUILDER_STEPS;
  const effectiveStep: BuilderStepId =
    !isResellerWorkspace && step === "personalization" ? "preview" : step;

  const stepIndex = Math.max(
    0,
    activeSteps.findIndex((s) => s.id === effectiveStep)
  );
  const currentStepMeta = activeSteps[stepIndex] ?? activeSteps[0]!;
  const progressPercent = Math.round(((stepIndex + 1) / activeSteps.length) * 100);
  const prevStep = stepIndex > 0 ? activeSteps[stepIndex - 1] : null;
  const nextStep =
    stepIndex >= 0 && stepIndex < activeSteps.length - 1
      ? activeSteps[stepIndex + 1]
      : null;

  const goToStep = (next: BuilderStepId) => {
    const resolvedNext: BuilderStepId =
      !isResellerWorkspace && next === "personalization" ? "preview" : next;
    stopAllActiveAudio({ resetTime: true });
    setStep(resolvedNext);
    setMobileStepMenuOpen(false);
    if (typeof window !== "undefined") {
      if (window.location.pathname.startsWith("/dashboard/")) {
        const url = new URL(window.location.href);
        url.searchParams.set("step", resolvedNext);
        if (resolvedNext !== "content") {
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

  const handleSaveSlug = async () => {
    const clean = slugDraft.trim().toLowerCase();
    if (!clean || savingSlug) return;
    if (clean === invitationSlug) {
      setEditingSlug(false);
      setSlugError(null);
      return;
    }
    setSavingSlug(true);
    setSlugError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}`, {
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
        throw new Error(json.error || "Belum bisa menyimpan link baru.");
      }
      onSlugUpdated?.(json.slug);
      setSlugDraft(json.slug);
      setEditingSlug(false);
      toast.success(
        isPublished && json.previousSlug && json.previousSlug !== json.slug
          ? `Link diubah ke /i/${json.slug}. Link lama otomatis dialihkan.`
          : `Link berhasil diubah ke /i/${json.slug}.`
      );
    } catch (err) {
      setSlugError(
        err instanceof Error ? err.message : "Belum bisa menyimpan link baru."
      );
    } finally {
      setSavingSlug(false);
    }
  };

  const handleJumpToReadiness = (key: string) => {
    const dest = mapReadinessKeyToTarget(key);
    if (dest.section) setOpenSection(dest.section);
    goToStep(dest.step);
  };

  return (
    <div className="kn-workspace relative min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)] flex flex-col">
      {/* Subtle Ambient Paper Wash across builder canvas */}
      <AtelierPaperWash variant="cotton" className="opacity-[0.14] mix-blend-multiply fixed inset-0 pointer-events-none" />

      {/* Atelier Studio Sticky Header + Progress Rail */}
      <header
        className={`sticky top-0 z-40 border-b border-[#e8c67c]/25 text-[#f9f2e7] kn-paper-grain-dark shadow-[0_12px_30px_-18px_rgba(20,14,12,0.58)] ${
          isResellerWorkspace ? "bg-[#1c1312]" : "bg-[#193229]"
        }`}
      >
        <div className="relative overflow-hidden">
          <AtelierCornerOrnament
            variant={isResellerWorkspace ? "ukiran" : "deco"}
            position="tr"
            className="w-24 sm:w-28 opacity-[0.18] pointer-events-none"
          />
          <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 h-15 flex items-center justify-between gap-3">
            {/* Left: Back + Project Title + Quiet Autosave Status */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <Link
                href={dashboardHomeHref}
                onClick={(e) => handleGuardedLinkClick(e, dashboardHomeHref)}
                aria-label="Kembali ke Dashboard"
                aria-disabled={flushingNav || undefined}
                className={`min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.08] border border-[#e8c67c]/20 text-[#f3eadc] hover:text-white hover:bg-white/[0.15] text-xs font-semibold transition-colors shrink-0 ${
                  flushingNav ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                {flushingNav ? <Loader2 size={15} className="animate-spin" /> : <ArrowLeft size={16} />}
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2.5 min-w-0">
                <h1 className="font-display italic text-lg sm:text-[23px] font-medium leading-tight truncate text-[#f9f2e7]">
                  {doc.meta.title || doc.couple.displayPair || "Undangan Baru"}
                </h1>
                <span
                  role="status"
                  aria-live="polite"
                  title={autosaveError ?? autosaveLabel}
                  className={`text-xs leading-tight whitespace-nowrap shrink-0 ${
                    autosaveState === "error" || autosaveState === "conflict"
                      ? "text-[#fca5a5] font-medium"
                      : "text-[#e8c67c]"
                  }`}
                >
                  <span className="hidden sm:inline">· </span>
                  {autosaveLabel}
                </span>
              </div>
            </div>

            {/* Right: Always-accessible Pratinjau & Tamu shortcut */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => goToStep("preview")}
                className="hidden sm:inline-flex min-h-[40px] px-4 rounded-full items-center gap-1.5 bg-white/[0.09] border border-[#e8c67c]/25 text-xs font-semibold text-[#f9f2e7] hover:bg-white/[0.16] transition-colors whitespace-nowrap"
              >
                <Eye size={14} aria-hidden="true" />
                Pratinjau
              </button>
              <button
                type="button"
                data-testid="builder-guests-btn"
                onClick={() => {
                  stopAllActiveAudio({ resetTime: true });
                  onOpenOperations();
                }}
                className="ws-btn-gold !min-h-[40px] !px-3.5 !text-xs shrink-0"
              >
                <Users size={14} aria-hidden="true" />
                <span className="hidden sm:inline">Tamu &amp; RSVP</span>
                <span className="sm:hidden">Tamu</span>
              </button>
            </div>
          </div>
        </div>

        {/* Responsive Progress Navigation */}
        <nav
          aria-label="Langkah pembuatan undangan"
          data-testid="builder-stepper-nav"
          className="relative border-t border-[#d8c5aa] bg-[#faf3e8]/95 backdrop-blur-sm text-[var(--ws-text)]"
        >
          {/* Desktop Horizontal Stepper */}
          <div
            className={`hidden sm:grid max-w-6xl mx-auto px-4 sm:px-6 gap-1.5 py-2 ${
              isResellerWorkspace ? "grid-cols-6" : "grid-cols-5"
            }`}
          >
            {activeSteps.map((item) => {
              const active = effectiveStep === item.id;
              const passed = item.stepNum < stepIndex + 1;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "step" : undefined}
                  data-testid={`builder-step-tab-${item.id}`}
                  onClick={() => goToStep(item.id)}
                  className={`min-h-[44px] px-3 rounded-full flex items-center justify-center gap-2 transition-all ${
                    active
                      ? "bg-[#fffcf6] text-[#5c1f24] font-semibold shadow-[0_6px_16px_-10px_rgba(32,20,18,0.28)] border border-[#d6c2a5]"
                      : passed
                        ? "text-[#193229] hover:bg-[#efe3d0]/80 font-medium"
                        : "text-[var(--ws-text-muted)] hover:bg-[#efe3d0]/60 hover:text-[var(--ws-text)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-6 w-6 shrink-0 inline-flex items-center justify-center rounded-full text-xs tabular-nums transition-colors ${
                      active
                        ? "bg-[#5c1f24] text-[#fdf8f1] font-semibold ring-2 ring-[#e8c67c]/60"
                        : passed
                          ? "bg-[#193229] text-[#f8f2e7]"
                          : "border border-[#d5c0a3] bg-[#fffdf9] text-[var(--ws-text-muted)]"
                    }`}
                  >
                    {passed && !active ? <Check size={12} strokeWidth={2.4} className="text-[#e8c67c]" /> : item.stepNum}
                  </span>
                  <span className="text-xs whitespace-nowrap truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile Compact Stepper with Progress Bar & Expandable Stage List */}
          <div className="sm:hidden">
            <div className="px-3 min-h-[48px] py-1 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="h-6 w-6 rounded-full shrink-0 inline-flex items-center justify-center bg-[#5c1f24] text-[#fdf8f1] ring-2 ring-[#e8c67c]/45 text-xs font-semibold tabular-nums">
                  {currentStepMeta.stepNum}
                </span>
                <p className="text-sm text-[var(--ws-text)] truncate">
                  <span className="text-[var(--ws-text-muted)] tabular-nums text-xs">
                    {currentStepMeta.stepNum}/{activeSteps.length}
                  </span>
                  {" · "}
                  <span className="font-display font-medium text-base">{currentStepMeta.label}</span>
                </p>
              </div>
              <button
                type="button"
                aria-expanded={mobileStepMenuOpen}
                aria-controls="builder-mobile-step-list"
                onClick={() => setMobileStepMenuOpen((open) => !open)}
                className="min-h-[44px] px-4 rounded-full inline-flex items-center gap-1.5 border border-[#d6c2a5] bg-[#fffcf6] text-xs font-semibold text-[var(--ws-text)] hover:bg-[#f2e8d7] shrink-0 shadow-[0_2px_8px_-4px_rgba(32,20,18,0.16)]"
              >
                <span>Daftar</span>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform ${mobileStepMenuOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>
            <div className="h-1 w-full bg-[#eadcc6]" aria-hidden="true">
              <div
                className="h-full rounded-r-full bg-[#5c1f24] transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <AnimatePresence initial={false}>
              {mobileStepMenuOpen ? (
                <motion.div
                  key="builder-mobile-step-list"
                  id="builder-mobile-step-list"
                  initial={{ opacity: 0, y: prefersReduced ? 0 : -6 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: prefersReduced
                      ? MOTION_REDUCED_TRANSITION
                      : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.emphasis },
                  }}
                  exit={{
                    opacity: 0,
                    y: prefersReduced ? 0 : -6,
                    transition: prefersReduced
                      ? MOTION_REDUCED_TRANSITION
                      : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
                  }}
                  className="border-t border-[#d8c5aa] bg-[#fbf5ea] px-3 py-2.5 grid grid-cols-2 gap-2"
                >
                  {activeSteps.map((item) => {
                    const active = effectiveStep === item.id;
                    const passed = item.stepNum < stepIndex + 1;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={active ? "step" : undefined}
                        onClick={() => goToStep(item.id)}
                        className={`min-h-[44px] px-3.5 rounded-full flex items-center gap-2 border text-left text-xs transition-all active:scale-[0.98] ${
                          active
                            ? "border-[#5c1f24] bg-[#5c1f24] text-[#fdf8f1] font-semibold"
                            : passed
                              ? "border-[#b8c6bb] bg-[#eef3ef] text-[#193229] font-medium"
                              : "border-[#dfd0b8] bg-[#fffcf6] text-[var(--ws-text-secondary)]"
                        }`}
                      >
                        <span className="tabular-nums text-xs opacity-80">{item.stepNum}.</span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </nav>
      </header>

      {/* Banners (recovery, conflict, feedback) */}
      <div className="relative z-10">{banners}</div>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-4 pb-24 sm:py-8 sm:pb-14">
        {/* STEP 1 — TEMPLATE (2-column mobile, 3-column desktop grid) */}
        {effectiveStep === "template" && (
          <div className="space-y-5 sm:space-y-7">
            <section className="ws-folio-panel relative overflow-hidden p-5 sm:p-7">
              <AtelierPaperWash variant="vellum" className="opacity-[0.22] mix-blend-multiply" />
              <AtelierBotanicalSprig
                variant={isResellerWorkspace ? "olive" : "berry"}
                className="hidden sm:block absolute -right-4 -bottom-5 w-44 opacity-[0.22] pointer-events-none"
              />
              <AtelierCornerOrnament
                variant="deco"
                position="tr"
                className="sm:hidden w-16 opacity-[0.18] pointer-events-none"
              />
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <p className="ws-kicker">Koleksi Desain KalaNikah</p>
                  <h2 className="font-display text-2xl sm:text-[34px] font-medium tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
                    Pilih <em className="italic text-[#5c1f24]">Desain</em> Undangan
                  </h2>
                  <p className="hidden sm:block text-sm text-[var(--ws-text-secondary)] max-w-xl">
                    Pilih tampilan yang paling sesuai dengan nuansa acara Anda. Data nama, acara,
                    dan foto tetap aman saat berganti desain.
                  </p>
                </div>
                <p className="text-xs sm:text-sm text-[var(--ws-text-muted)] shrink-0 tabular-nums">
                  {TEMPLATE_DESIGN_SYSTEM_LIST.length} desain · Aktif:{" "}
                  <span className="font-semibold text-[var(--ws-text)]">
                    {activeTemplate.displayName}
                  </span>
                </p>
              </div>
              <AtelierDivider variant="garland" className="relative z-10 mt-4 -mb-1 max-w-xs opacity-60" />
            </section>

            {templateNotice && (
              <div
                role="status"
                className="rounded-[16px] border border-[#b9c8bc] bg-[#f1f6f2] px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm text-[#193229]"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <CheckCircle2 size={15} className="text-[#193229] shrink-0" />
                  <span className="leading-snug">{templateNotice}</span>
                </span>
                <button
                  type="button"
                  aria-label="Tutup pemberitahuan"
                  onClick={() => setTemplateNotice(null)}
                  className="min-h-[44px] min-w-[44px] -my-2 -mr-2 rounded-full inline-flex items-center justify-center text-[#193229]/70 hover:text-[#193229] hover:bg-[#193229]/5 shrink-0"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            <div className="grid gap-3 sm:gap-5 lg:gap-6 grid-cols-2 lg:grid-cols-3">
              {TEMPLATE_DESIGN_SYSTEM_LIST.map((tpl, idx) => (
                <BuilderTemplateCard
                  key={tpl.id}
                  tpl={tpl}
                  isSelected={activeTemplate.id === tpl.id}
                  canEdit={canEdit}
                  priority={idx < 4}
                  onSelect={handleSelectTemplate}
                  onPreview={handleOpenTemplatePreview}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 2 — ISI UNDANGAN (Guided Wedding Studio + Live Preview) */}
        {effectiveStep === "content" && (
          <div
            className={
              showContentSidePreview
                ? "grid gap-8 xl:grid-cols-[minmax(0,1fr)_410px] items-start"
                : "max-w-3xl mx-auto"
            }
          >
            <div className="min-w-0 space-y-4 sm:space-y-5">
              <div className="flex items-end justify-between gap-3 pb-2 border-b border-[#dfd0b8]">
                <div className="min-w-0 space-y-0.5">
                  <p className="ws-kicker">Lembar Pengisian</p>
                  <h2 className="font-display text-2xl sm:text-[32px] font-medium tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
                    Isi <em className="italic text-[#5c1f24]">Undangan</em>
                  </h2>
                  <p className="hidden sm:block text-sm text-[var(--ws-text-secondary)]">
                    Dipandu satu per satu dengan pilihan kalimat siap pakai.
                  </p>
                </div>

                {/* Single responsive Preview button */}
                <button
                  type="button"
                  data-testid="content-preview-btn-desktop"
                  onClick={() => setShowContentSidePreview((prev) => !prev)}
                  className="hidden xl:inline-flex ws-btn-secondary !min-h-[44px] !px-4 !text-xs shrink-0"
                >
                  <Eye size={14} aria-hidden="true" />
                  {showContentSidePreview ? "Tutup Hasil" : "Lihat Hasil"}
                </button>
                <button
                  type="button"
                  data-testid="content-preview-btn-mobile"
                  onClick={() => setShowQuickPreviewModal(true)}
                  className="xl:hidden ws-btn-secondary !min-h-[44px] !px-3.5 !text-xs shrink-0"
                >
                  <Eye size={14} aria-hidden="true" />
                  Lihat Hasil
                </button>
              </div>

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
                hidePhotosCard={!isResellerWorkspace}
              />
            </div>

            {showContentSidePreview && (
              <aside
                aria-label="Pratinjau langsung undangan"
                className="hidden xl:flex flex-col gap-3 sticky top-[128px]"
              >
                <div className="ws-folio-strip px-3 py-2 flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-full bg-[#f1e6d5] p-1 border border-[#dfd0b8]">
                    <button
                      type="button"
                      aria-pressed={contentPreviewScreen === "content"}
                      onClick={() => setContentPreviewScreen("content")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                        contentPreviewScreen === "content"
                          ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                          : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                      }`}
                    >
                      Isi
                    </button>
                    <button
                      type="button"
                      aria-pressed={contentPreviewScreen === "cover"}
                      onClick={() => setContentPreviewScreen("cover")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                        contentPreviewScreen === "cover"
                          ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                          : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                      }`}
                    >
                      Sampul
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep("preview")}
                    className="text-xs font-semibold text-[var(--accent-text)] hover:underline inline-flex items-center gap-1 pr-1"
                  >
                    <Eye size={13} />
                    Buka penuh
                  </button>
                </div>

                <div className="ws-folio-panel p-2.5">
                  <div className="relative isolate h-[calc(100dvh-188px)] min-h-[500px] max-h-[750px] w-full overflow-y-auto overflow-x-clip rounded-[14px] border border-[#d6c2a5] bg-[var(--bg-primary)] shadow-[0_14px_30px_-18px_rgba(32,20,18,0.28)]">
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
                </div>
              </aside>
            )}
          </div>
        )}

        {/* STEP 3 — FOTO (Single centralized hub for all cover, couple, banner, and gallery photos) */}
        {effectiveStep === "photos" && (
          <BuilderPhotosStep
            doc={doc}
            canEdit={canEdit}
            hideLayoutPicker={!isResellerWorkspace}
            onUpdateDocument={onUpdateDocument}
            onOpenPhotoEditor={(target) => setPhotoEditorTarget(target)}
            onOpenMediaPicker={onOpenMediaPicker}
          />
        )}

        {/* STEP 4 — PERSONALISASI (Reseller / White-label only) */}
        {isResellerWorkspace && effectiveStep === "personalization" && (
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

        {/* PRATINJAU (Authentic interactive recipient preview) */}
        {effectiveStep === "preview" && (
          <div className="space-y-5">
            <section className="ws-folio-panel relative overflow-hidden p-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-3">
              <AtelierPaperWash variant="vellum" className="opacity-[0.2] mix-blend-multiply" />
              <div className="relative z-10 min-w-0">
                <p className="ws-kicker">Meja Pratinjau</p>
                <h2 className="font-display text-2xl sm:text-[30px] font-medium tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
                  Pratinjau <em className="italic text-[#5c1f24]">Undangan</em>
                </h2>
                <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)] mt-0.5">
                  {activeTemplate.displayName}
                  {!isResellerWorkspace && canEdit && (
                    <>
                      {" · "}
                      <button
                        type="button"
                        data-testid="open-quick-features-link"
                        onClick={() => setQuickFeaturesOpen(true)}
                        className="min-h-[44px] sm:min-h-0 inline-flex items-center font-semibold text-[var(--accent-text)] underline underline-offset-4 hover:opacity-80"
                      >
                        Ubah lagu &amp; fitur
                      </button>
                    </>
                  )}
                </p>
              </div>

              <div className="relative z-10 flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div
                  className="inline-flex rounded-full bg-[#efe3d0] border border-[#dcc8ad] p-1 flex-1 sm:flex-none"
                  role="group"
                  aria-label="Ukuran layar pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={previewDevice === "mobile"}
                    onClick={() => setPreviewDevice("mobile")}
                    className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                      previewDevice === "mobile"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    <Smartphone size={13} />
                    HP
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewDevice === "desktop"}
                    onClick={() => setPreviewDevice("desktop")}
                    className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                      previewDevice === "desktop"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    <Monitor size={13} />
                    Desktop
                  </button>
                </div>

                <div
                  className="inline-flex rounded-full bg-[#efe3d0] border border-[#dcc8ad] p-1 flex-1 sm:flex-none"
                  role="group"
                  aria-label="Mulai pratinjau dari"
                >
                  <button
                    type="button"
                    aria-pressed={previewScreen === "cover"}
                    onClick={() => setPreviewScreen("cover")}
                    className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full text-xs font-semibold transition-colors ${
                      previewScreen === "cover"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewScreen === "content"}
                    onClick={() => setPreviewScreen("content")}
                    className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full text-xs font-semibold transition-colors ${
                      previewScreen === "content"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    Isi Undangan
                  </button>
                </div>
              </div>
            </section>

            <div className="ws-folio-panel relative overflow-hidden p-3 sm:p-8 flex justify-center">
              <AtelierPaperWash variant="herbarium" className="opacity-[0.14] mix-blend-multiply" />
              <AtelierCornerOrnament
                variant="ukiran"
                position="tl"
                className="hidden sm:block w-24 opacity-[0.14] pointer-events-none"
              />
              <AtelierCornerOrnament
                variant="ukiran"
                position="br"
                className="hidden sm:block w-24 opacity-[0.14] pointer-events-none"
              />
              <div
                className={`relative z-10 isolate overflow-y-auto overflow-x-clip bg-[var(--bg-primary)] rounded-[16px] border-2 border-[#d6c2a5] shadow-[0_24px_48px_-26px_rgba(32,20,18,0.34)] transition-all duration-200 ${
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
        {effectiveStep === "publish" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="space-y-1">
              <p className="ws-kicker">Penerbitan Resmi</p>
              <h2 className="font-display text-2xl sm:text-[34px] font-medium tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
                {justPublished
                  ? <>Selamat! Undangan sudah <em className="italic text-[#5c1f24]">resmi diterbitkan.</em></>
                  : <>Siap <em className="italic text-[#5c1f24]">Membagikan</em> Undangan Anda?</>}
              </h2>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                {justPublished
                  ? "Link undangan kini aktif untuk tamu. Anda tetap bebas mengedit isi, foto, atau mengganti desain template selama masa aktif tanpa biaya tambahan."
                  : "Periksa kelengkapan informasi di bawah ini, terbitkan undangan, lalu bagikan tautannya ke keluarga dan sahabat melalui WhatsApp."}
              </p>
            </div>

            {justPublished && (
              <section className="ws-folio-panel relative overflow-hidden p-5 sm:p-6 space-y-4">
                <AtelierPaperWash variant="vellum" className="opacity-[0.28] mix-blend-multiply" />
                <AtelierSpecimenStamp
                  variant="sun"
                  className="hidden sm:block absolute -right-3 -bottom-3 w-20 opacity-25 pointer-events-none"
                />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <AtelierWaxSeal variant="gold" size="sm" className="kn-seal-float shrink-0">
                      <Check size={14} strokeWidth={2.6} className="text-[#3a1c12]" aria-hidden="true" />
                    </AtelierWaxSeal>
                    <p className="font-display text-xl font-medium text-[#193229]">
                      Publikasi Berhasil
                    </p>
                  </div>
                  <span className="text-xs text-[var(--ws-text-secondary)] tabular-nums">
                    {packageTierLabel}
                    {expiresAt
                      ? ` · Aktif s.d. ${formatIndonesianDate(expiresAt)}`
                      : isResellerWorkspace
                        ? " · Aktif 6 bulan"
                        : " · Aktif 12 bulan"}
                  </span>
                </div>
                <p className="relative z-10 text-sm text-[var(--ws-text)]">
                  Undangan sudah online! Salin link atau langsung bagikan ke WhatsApp dari kotak
                  berbagi di bawah ini.
                </p>
                <div className="relative z-10 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => goToStep("content")}
                    className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs"
                  >
                    Edit Undangan
                  </button>
                  <Link
                    href={`/dashboard/${invitationId}/publish`}
                    onClick={(e) =>
                      handleGuardedLinkClick(e, `/dashboard/${invitationId}/publish`)
                    }
                    className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs"
                  >
                    {isResellerWorkspace
                      ? "Kelola Publikasi & Layanan Tambahan"
                      : "Kelola Status & Layanan Tambahan"}
                  </Link>
                </div>
              </section>
            )}

            {billingBlockedError && (
              <section className="rounded-[10px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-5 space-y-3 text-xs text-[var(--status-warning)]">
                <p className="font-semibold text-sm">{billingBlockedError}</p>
                <p className="opacity-90 leading-relaxed">
                  {isResellerWorkspace
                    ? "Seluruh data dan foto di draft undangan tersimpan aman. Konfirmasikan penggunaan 1 poin reseller Anda agar undangan langsung tayang selama 6 bulan."
                    : "Seluruh data dan foto di draft undangan Anda tersimpan aman. Pilih paket Basic atau Premium khusus untuk undangan ini agar langsung dapat diterbitkan."}
                </p>
                <Link
                  href={`/dashboard/${invitationId}/publish`}
                  onClick={(e) =>
                    handleGuardedLinkClick(e, `/dashboard/${invitationId}/publish`)
                  }
                  className="ws-btn-primary !text-xs"
                >
                  {isResellerWorkspace
                    ? "Konfirmasi Poin & Terbitkan"
                    : "Lanjut ke Pembayaran & Terbit"}
                </Link>
              </section>
            )}

            {/* Readiness & Publish Certificate Card */}
            <section className="ws-folio-panel overflow-hidden p-5 sm:p-7 space-y-5">
              <AtelierPaperWash variant="vellum" className="opacity-30 mix-blend-multiply" />
              <AtelierCornerOrnament
                variant="deco"
                position="tr"
                className="w-16 sm:w-20 opacity-25 pointer-events-none"
              />
              <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <AtelierWaxSeal
                    variant={isPublished || readiness.ready ? "gold" : "bronze"}
                    size="md"
                    className={isPublished || readiness.ready ? "kn-seal-float" : "opacity-80"}
                  >
                    {isPublished || readiness.ready ? (
                      <Check size={18} strokeWidth={2.5} className="text-[#3a1c12]" aria-hidden="true" />
                    ) : (
                      <span className="font-display italic text-sm font-semibold text-[#fdf6e8]">
                        {readiness.missingCount}
                      </span>
                    )}
                  </AtelierWaxSeal>
                  <div className="min-w-0">
                    <p className="ws-kicker">
                      Status Undangan
                    </p>
                    <p className="font-display text-2xl sm:text-[28px] font-medium text-[var(--ws-text)] leading-tight mt-0.5">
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
                </div>
                <div className="text-left sm:text-right space-y-1">
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    <strong className="text-[var(--ws-text)]">{packageTierLabel}</strong> ·{" "}
                    {lifecycleLabel} · {activeTemplate.displayName}
                  </p>
                  <p className="text-xs text-[var(--ws-text-muted)] tabular-nums">
                    {expiresAt
                      ? isExpired
                        ? `Berakhir ${formatIndonesianDate(expiresAt)}`
                        : `Aktif s.d. ${formatIndonesianDate(expiresAt)}`
                      : isPublished && publishedAt
                        ? `Terbit ${formatIndonesianDate(publishedAt)}`
                        : isResellerWorkspace
                          ? "Masa aktif 6 bulan dimulai saat undangan diterbitkan"
                          : "Masa aktif 12 bulan dimulai saat undangan diterbitkan"}
                    <span className="hidden sm:inline">{" · "}</span>
                    <Link
                      href={`/dashboard/${invitationId}/publish`}
                      onClick={(e) =>
                        handleGuardedLinkClick(e, `/dashboard/${invitationId}/publish`)
                      }
                      className="text-[var(--accent-text)] underline underline-offset-4 hover:opacity-80 flex w-fit min-h-[44px] items-center sm:inline sm:min-h-0"
                    >
                      {isResellerWorkspace ? "Halaman Publikasi Reseller" : "Kelola Publikasi"}
                    </Link>
                  </p>
                </div>
              </div>

              <AtelierDivider variant="filigree" widthClass="w-28" className="relative z-10 -my-1" />

              <ul className="relative z-10 divide-y divide-[var(--ws-border-subtle)]">
                {readiness.checks.map((item) => (
                  <li
                    key={item.key}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {item.passed ? (
                        <CheckCircle2
                          size={16}
                          className="mt-0.5 text-[var(--accent-text)] shrink-0"
                        />
                      ) : (
                        <AlertCircle
                          size={16}
                          className="mt-0.5 text-[var(--status-warning)] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm text-[var(--ws-text)]">
                          {item.label}
                        </p>
                        {!item.passed && item.hint && (
                          <p className="text-xs text-[var(--ws-text-muted)] mt-0.5">
                            {item.hint}
                          </p>
                        )}
                      </div>
                    </div>
                    {!item.passed && (
                      <button
                        type="button"
                        onClick={() => handleJumpToReadiness(item.key)}
                        className="shrink-0 text-xs font-semibold text-[var(--accent-text)] hover:underline min-h-[44px] sm:min-h-[36px] px-2 inline-flex items-center"
                      >
                        Lengkapi
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              {doc.features?.photoBooth && !photoBoothEntitled && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-4 py-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-semibold text-[var(--ws-text)]">
                      PhotoBooth Tamu dipilih di draft undangan ini
                    </p>
                    <p className="text-xs text-[var(--ws-text-secondary)]">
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
                    className="text-xs font-semibold text-[var(--accent-text)] underline underline-offset-4 hover:opacity-80 whitespace-nowrap shrink-0"
                  >
                    Atur di Halaman Publikasi
                  </Link>
                </div>
              )}

              {canEdit && (
                <div className="hidden sm:flex pt-2 flex-row gap-3">
                  <button
                    type="button"
                    data-testid="builder-publish-btn"
                    disabled={publishing || !readiness.ready}
                    onClick={() => void onPublish()}
                    className="ws-btn-primary !min-h-[48px] flex-1 !px-6"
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
                    className="ws-btn-secondary !min-h-[48px] !px-5"
                  >
                    <Eye size={15} />
                    Lihat Hasil Akhir
                  </button>
                </div>
              )}
            </section>

            {/* Share Section */}
            <section className="ws-folio-panel relative overflow-hidden p-5 sm:p-7 space-y-4">
              <AtelierPaperWash variant="cotton" className="opacity-[0.18] mix-blend-multiply" />
              <AtelierSpecimenStamp
                variant="postage"
                className="hidden sm:block absolute right-4 top-4 w-16 opacity-[0.22] pointer-events-none"
              />
              <div className="relative z-10 pr-0 sm:pr-20">
                <p className="ws-kicker">Tautan Undangan</p>
                <h3 className="font-display text-2xl font-medium text-[var(--ws-text)] leading-tight mt-0.5">
                  Alamat &amp; Berbagi Undangan
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)] mt-1">
                  {isPublished
                    ? "Undangan Anda sudah aktif dan dapat dibuka oleh seluruh tamu."
                    : "Alamat undangan ini akan aktif segera setelah Anda menekan tombol Tayangkan."}
                </p>
              </div>
              <AtelierDivider variant="ribbon" className="relative z-10 max-w-xs opacity-55 -my-1" />

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  readOnly
                  aria-label="Alamat tautan publik undangan"
                  value={publicUrl}
                  className="ws-input font-mono !text-base sm:!text-xs flex-1 min-w-0"
                />
                <button
                  type="button"
                  onClick={() => void handleCopyPublicLink()}
                  className="ws-btn-secondary !min-h-[44px] !px-4 !text-xs whitespace-nowrap"
                >
                  {copiedLink ? (
                    <Check size={14} className="text-[var(--accent-text)]" />
                  ) : (
                    <Copy size={14} />
                  )}
                  {copiedLink ? "Tersalin" : "Salin Link"}
                </button>
              </div>

              {canEditSlug && !editingSlug && (
                <div>
                  <button
                    type="button"
                    data-testid="builder-edit-slug-btn"
                    onClick={() => {
                      setSlugDraft(invitationSlug);
                      setSlugError(null);
                      setEditingSlug(true);
                    }}
                    className="inline-flex items-center min-h-[44px] text-xs font-medium text-[var(--accent-text)] underline underline-offset-4 hover:opacity-80"
                  >
                    Ubah link
                  </button>
                </div>
              )}

              {canEditSlug && editingSlug && (
                <div className="rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-3.5 space-y-2.5">
                  <label
                    htmlFor="builder-slug-input"
                    className="block text-xs font-medium text-[var(--ws-text)]"
                  >
                    Ubah link undangan{" "}
                    <span className="font-normal text-[var(--ws-text-muted)]">(opsional)</span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex items-center flex-1 min-w-0 rounded-[11px] border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 focus-within:ring-2 focus-within:ring-[var(--accent)]/25">
                      <span className="text-xs font-mono text-[var(--ws-text-muted)] shrink-0 mr-0.5">
                        /i/
                      </span>
                      <input
                        id="builder-slug-input"
                        type="text"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        maxLength={81}
                        value={slugDraft}
                        onChange={(e) => {
                          setSlugDraft(e.target.value.toLowerCase().replace(/\s+/g, "-"));
                          if (slugError) setSlugError(null);
                        }}
                        disabled={savingSlug}
                        placeholder="nadia-dimas"
                        className="w-full min-h-[44px] bg-transparent font-mono text-base sm:text-xs text-[var(--ws-text)] outline-none"
                      />
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={savingSlug || !slugDraft.trim()}
                        onClick={() => void handleSaveSlug()}
                        className="ws-btn-primary !min-h-[44px] !px-4 !text-xs flex-1 sm:flex-none"
                      >
                        {savingSlug ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          "Simpan"
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={savingSlug}
                        onClick={() => {
                          setSlugDraft(invitationSlug);
                          setSlugError(null);
                          setEditingSlug(false);
                        }}
                        className="ws-btn-secondary !min-h-[44px] !px-3.5 !text-xs"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--ws-text-muted)] leading-relaxed">
                    {isPublished
                      ? "Jika diubah, link lama akan otomatis dialihkan ke link baru."
                      : "Gunakan huruf kecil, angka, dan tanda hubung. Link dibuat otomatis dan bisa dibiarkan seperti ini."}
                  </p>
                  {slugError && (
                    <p role="alert" className="text-xs text-rose-700 font-medium">
                      {slugError}
                    </p>
                  )}
                </div>
              )}

              <div className="relative z-10 flex flex-wrap gap-2.5 pt-1">
                <a
                  href={waShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-5 rounded-full inline-flex items-center justify-center gap-2 bg-[#1f6a44] text-[#fdf8f1] text-xs font-semibold hover:bg-[#195738] transition-colors"
                >
                  <MessageCircle size={15} />
                  Bagikan ke WhatsApp
                </a>
                {isPublished && (
                  <Link
                    href={`/i/${invitationSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ws-btn-secondary !px-4 !text-xs"
                  >
                    <ExternalLink size={14} />
                    Buka Undangan Publik
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onOpenOperations}
                  className="ws-btn-secondary !px-4 !text-xs"
                >
                  <Users size={14} />
                  Kelola Tamu &amp; RSVP
                </button>
              </div>
            </section>
          </div>
        )}

      </main>

      {/* Single Sticky Bottom Action Bar (safe-area aware, hides when mobile keyboard opens) */}
      <nav
        aria-label="Navigasi antar langkah"
        data-testid="builder-sticky-bar"
        className={`sticky bottom-0 z-30 border-t border-[#d8c6ae] bg-[#faf3e8]/95 backdrop-blur-md shadow-[0_-10px_28px_-18px_rgba(30,21,18,0.24)] transition-opacity ${
          keyboardOpen ? "max-sm:hidden" : ""
        }`}
      >
        <div
          className="w-full max-w-6xl mx-auto px-3 sm:px-6 pt-2.5 flex items-center justify-between gap-2.5"
          style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}
        >
          {prevStep ? (
            <button
              type="button"
              onClick={() => goToStep(prevStep.id)}
              className="ws-btn-secondary !min-h-[44px] !px-3.5 sm:!px-4 !text-xs sm:!text-sm whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Kembali ke {prevStep.label}</span>
              <span className="sm:hidden">Sebelumnya</span>
            </button>
          ) : (
            <span className="text-xs sm:text-sm text-[var(--ws-text-muted)] tabular-nums truncate">
              Tahap {stepIndex + 1}/{activeSteps.length}
            </span>
          )}

          {nextStep ? (
            <button
              type="button"
              data-testid="builder-next-step"
              onClick={() => goToStep(nextStep.id)}
              className="ws-btn-primary ml-auto !min-h-[44px] !px-4 sm:!px-5 !text-xs sm:!text-sm whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">Lanjut ke {nextStep.label}</span>
              <span className="sm:hidden">Lanjut: {nextStep.shortLabel}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : canEdit && effectiveStep === "publish" ? (
            <button
              type="button"
              data-testid="builder-publish-btn-mobile"
              disabled={publishing || !readiness.ready}
              onClick={() => void onPublish()}
              className="ws-btn-primary ml-auto sm:hidden !min-h-[44px] !px-4 !text-xs whitespace-nowrap flex-1 max-w-[220px]"
            >
              {publishing ? (
                <Loader2 size={14} className="animate-spin shrink-0" />
              ) : (
                <Send size={14} className="shrink-0" />
              )}
              <span className="truncate">
                {publishing
                  ? "Menayangkan..."
                  : isPublished
                    ? "Perbarui"
                    : "Tayangkan"}
              </span>
            </button>
          ) : null}
        </div>
      </nav>

      {/* Template On-Demand Larger Preview Modal */}
      <AnimatePresence>
        {templatePreviewId && templatePreviewDoc && templatePreviewMeta ? (
          <motion.div
            key="builder-template-preview-backdrop"
            variants={BACKDROP_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={prefersReduced ? MOTION_REDUCED_TRANSITION : undefined}
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau template ${templatePreviewMeta.sys.displayName}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setTemplatePreviewId(null);
            }}
            className="fixed inset-0 z-[65] bg-black/65 flex flex-col px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-6"
          >
            <motion.div
              ref={templateModalPanelRef}
              tabIndex={-1}
              initial={{ opacity: 0, scale: prefersReduced ? 1 : 0.975, y: prefersReduced ? 0 : 14 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                transition: prefersReduced
                  ? MOTION_REDUCED_TRANSITION
                  : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis },
              }}
              exit={{
                opacity: 0,
                scale: prefersReduced ? 1 : 0.985,
                y: prefersReduced ? 0 : 10,
                transition: prefersReduced
                  ? MOTION_REDUCED_TRANSITION
                  : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
              }}
              className="max-w-5xl w-full mx-auto flex-1 min-h-0 rounded-[20px] bg-[#fffdf9] border border-[var(--ws-border)] flex flex-col overflow-hidden shadow-2xl focus:outline-none"
            >
            <header className="relative overflow-hidden shrink-0 px-3.5 sm:px-5 py-3 bg-[#faf3e8] border-b border-[#d8c5aa] flex items-center justify-between gap-2.5">
              <AtelierPaperWash variant="vellum" className="opacity-[0.22] mix-blend-multiply" />
              <div className="relative z-10 min-w-0">
                <p className="font-display text-lg sm:text-xl font-medium text-[var(--ws-text)] truncate leading-tight">
                  {templatePreviewMeta.sys.displayName}
                </p>
                <p className="text-xs text-[var(--ws-text-muted)] truncate">
                  {TEMPLATE_CATEGORY_LABELS[templatePreviewMeta.sys.category]}
                </p>
              </div>

              <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div
                  className="hidden sm:inline-flex rounded-full bg-[#efe3d0] border border-[#dcc8ad] p-0.5"
                  role="group"
                  aria-label="Layar pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={templateModalDevice === "mobile"}
                    onClick={() => setTemplateModalDevice("mobile")}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-full inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
                      templateModalDevice === "mobile"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    <Smartphone size={12} />
                    HP
                  </button>
                  <button
                    type="button"
                    aria-pressed={templateModalDevice === "desktop"}
                    onClick={() => setTemplateModalDevice("desktop")}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-full inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
                      templateModalDevice === "desktop"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    <Monitor size={12} />
                    Desktop
                  </button>
                </div>

                <div
                  className="inline-flex rounded-full bg-[#efe3d0] border border-[#dcc8ad] p-0.5"
                  role="group"
                  aria-label="Bagian pembuka pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={templateModalScreen === "cover"}
                    onClick={() => setTemplateModalScreen("cover")}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-full text-xs font-semibold transition-colors ${
                      templateModalScreen === "cover"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={templateModalScreen === "content"}
                    onClick={() => setTemplateModalScreen("content")}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-full text-xs font-semibold transition-colors ${
                      templateModalScreen === "content"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    Isi
                  </button>
                </div>

                <button
                  ref={templateModalCloseRef}
                  type="button"
                  onClick={() => setTemplatePreviewId(null)}
                  aria-label="Tutup pratinjau template"
                  className="min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center border border-[#d6c2a5] bg-[#fffcf6] text-[var(--ws-text-secondary)] hover:bg-[#f2e8d7] hover:text-[var(--ws-text)] shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
            </header>

            <div className="flex-1 min-h-0 overflow-hidden bg-[var(--ws-soft)] p-2 sm:p-6 flex justify-center items-stretch">
              <div
                className={`relative isolate h-full overflow-y-auto overflow-x-clip bg-[var(--bg-primary)] rounded-[12px] border border-[var(--ws-border)] shadow-[var(--ws-shadow-card)] ${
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

            {canEdit && (
              <footer className="shrink-0 px-3.5 sm:px-5 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTemplatePreviewId(null)}
                  className="ws-btn-secondary !min-h-[44px] !px-4 !text-xs sm:!text-sm"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTemplate(templatePreviewId)}
                  className="ws-btn-primary !min-h-[44px] !px-5 !text-xs sm:!text-sm flex-1 sm:flex-none whitespace-nowrap"
                >
                  Pakai Desain Ini
                </button>
              </footer>
            )}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Quick Preview Modal for Tablet / Mobile during Isi Data */}
      <AnimatePresence>
        {showQuickPreviewModal ? (
          <motion.div
            key="builder-quick-preview-backdrop"
            variants={BACKDROP_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={prefersReduced ? MOTION_REDUCED_TRANSITION : undefined}
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau undangan sementara"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowQuickPreviewModal(false);
            }}
            className="fixed inset-0 z-[65] bg-black/60 flex flex-col px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-6"
          >
            <motion.div
              ref={quickPreviewPanelRef}
              tabIndex={-1}
              initial={{ opacity: 0, scale: prefersReduced ? 1 : 0.975, y: prefersReduced ? 0 : 14 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                transition: prefersReduced
                  ? MOTION_REDUCED_TRANSITION
                  : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis },
              }}
              exit={{
                opacity: 0,
                scale: prefersReduced ? 1 : 0.985,
                y: prefersReduced ? 0 : 10,
                transition: prefersReduced
                  ? MOTION_REDUCED_TRANSITION
                  : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
              }}
              className="max-w-md w-full mx-auto flex-1 min-h-0 rounded-[20px] bg-[#fffdf9] border border-[var(--ws-border)] flex flex-col overflow-hidden shadow-2xl focus:outline-none"
            >
            <header className="relative overflow-hidden shrink-0 px-4 py-3 bg-[#faf3e8] border-b border-[#d8c5aa] flex items-center justify-between gap-2">
              <AtelierPaperWash variant="vellum" className="opacity-[0.22] mix-blend-multiply" />
              <div className="relative z-10 min-w-0">
                <p className="font-display text-lg font-medium text-[var(--ws-text)] truncate leading-tight">
                  Hasil Undangan
                </p>
                <p className="text-xs text-[var(--ws-text-muted)] truncate">
                  {activeTemplate.displayName}
                </p>
              </div>
              <div className="relative z-10 flex items-center gap-2">
                <div className="inline-flex rounded-full bg-[#efe3d0] border border-[#dcc8ad] p-0.5">
                  <button
                    type="button"
                    aria-pressed={contentPreviewScreen === "cover"}
                    onClick={() => setContentPreviewScreen("cover")}
                    className={`min-h-[44px] sm:min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors ${
                      contentPreviewScreen === "cover"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={contentPreviewScreen === "content"}
                    onClick={() => setContentPreviewScreen("content")}
                    className={`min-h-[44px] sm:min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors ${
                      contentPreviewScreen === "content"
                        ? "bg-[#5c1f24] text-[#fdf8f1] shadow-sm"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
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
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-[#d6c2a5] bg-[#fffcf6] text-[var(--ws-text-secondary)] hover:bg-[#f2e8d7] hover:text-[var(--ws-text)]"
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
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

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

      {/* Personal Quick Music & Features Modal */}
      {!isResellerWorkspace && (
        <PersonalQuickFeaturesModal
          open={quickFeaturesOpen}
          onClose={() => setQuickFeaturesOpen(false)}
          invitationId={invitationId}
          doc={doc}
          canEdit={canEdit}
          syncedLyricsEntitled={syncedLyricsEntitled}
          photoBoothEntitled={photoBoothEntitled}
          onUpdateDocument={onUpdateDocument}
        />
      )}
    </div>
  );
}
