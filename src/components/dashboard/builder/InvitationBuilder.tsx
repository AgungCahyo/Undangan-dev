"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Crop,
  ExternalLink,
  Eye,
  FileText,
  ImagePlus,
  LayoutTemplate,
  MessageCircle,
  Monitor,
  Palette,
  Send,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { themes } from "@/src/data/theme";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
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
import type { PremiumFeatureConflict } from "@/src/modules/billing/premium-features";
import { stopAllActiveAudio } from "@/src/lib/audio-coordinator";
import type { AutosaveState } from "@/src/components/dashboard/editor/VisualEditorStudio";
import { BuilderStepForms } from "./BuilderStepForms";
import { PhotoEditorModal, type PhotoEditorTarget } from "./PhotoEditorModal";
import {
  buildPublicInvitationUrl,
  buildWhatsAppShareUrl,
  getPhotoAdjustmentSummary,
  mapReadinessKeyToTarget,
  type BuilderStepId,
  type FormSectionKey,
} from "./builder-helpers";

interface InvitationBuilderProps {
  invitationId: string;
  invitationSlug: string;
  document: InvitationDocumentV1;
  canEdit: boolean;
  isPublished: boolean;
  hasUnpublishedChanges: boolean;
  lifecycleLabel: string;
  syncedLyricsEntitled: boolean;
  readiness: PublicationReadinessResult;
  premiumAllowed: boolean;
  premiumConflicts: PremiumFeatureConflict[];
  premiumMessage: string;
  autosaveState: AutosaveState;
  autosaveError?: string | null;
  dirty: boolean;
  publishing: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  banners?: ReactNode;
  initialStep?: BuilderStepId;
  onUndo?: () => void;
  onRedo?: () => void;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onDisablePremiumNonDestructive: () => void;
  onPublish: () => Promise<void> | void;
  onOpenVisualStudio: () => void;
  onOpenOperations: () => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

const BUILDER_STEPS: ReadonlyArray<{
  id: BuilderStepId;
  stepNum: number;
  label: string;
  shortLabel: string;
  Icon: typeof Palette;
}> = [
  { id: "template", stepNum: 1, label: "Template", shortLabel: "Tema", Icon: LayoutTemplate },
  { id: "content", stepNum: 2, label: "Isi Data", shortLabel: "Data", Icon: FileText },
  { id: "photos", stepNum: 3, label: "Foto", shortLabel: "Foto", Icon: ImagePlus },
  { id: "preview", stepNum: 4, label: "Pratinjau", shortLabel: "Lihat", Icon: Eye },
  { id: "publish", stepNum: 5, label: "Publikasikan", shortLabel: "Terbit", Icon: Send },
];

export function InvitationBuilder({
  invitationId,
  invitationSlug,
  document: doc,
  canEdit,
  isPublished,
  hasUnpublishedChanges,
  lifecycleLabel,
  syncedLyricsEntitled,
  readiness,
  premiumAllowed,
  premiumConflicts,
  premiumMessage,
  autosaveState,
  autosaveError,
  dirty,
  publishing,
  banners,
  initialStep = "template",
  onUpdateDocument,
  onDisablePremiumNonDestructive,
  onPublish,
  onOpenVisualStudio,
  onOpenOperations,
  onOpenMediaPicker,
}: InvitationBuilderProps) {
  const [step, setStep] = useState<BuilderStepId>(initialStep);
  const [openSection, setOpenSection] = useState<FormSectionKey>("couple");
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");
  const [previewScreen, setPreviewScreen] = useState<"content" | "cover">("content");
  const [showContentSidePreview, setShowContentSidePreview] = useState(false);
  const [contentPreviewScreen, setContentPreviewScreen] = useState<"content" | "cover">("content");
  const [showQuickPreviewModal, setShowQuickPreviewModal] = useState(false);
  const [templatePreviewId, setTemplatePreviewId] = useState<TemplateId | null>(null);
  const [templateModalDevice, setTemplateModalDevice] = useState<"mobile" | "desktop">("mobile");
  const [templateModalScreen, setTemplateModalScreen] = useState<"content" | "cover">("content");
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [photoEditorTarget, setPhotoEditorTarget] = useState<PhotoEditorTarget | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const activeTemplate = resolveTemplateDesignSystem(doc);
  const gallerySection = doc.sections.find((s) => s.type === "gallery");
  const imageBreakSections = doc.sections.filter((s) => s.type === "image_break");

  useEffect(() => {
    return () => {
      stopAllActiveAudio({ resetTime: true });
    };
  }, [step, templatePreviewId, showQuickPreviewModal]);

  useEffect(() => {
    if (!templatePreviewId && !showQuickPreviewModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTemplatePreviewId(null);
        setShowQuickPreviewModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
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
              : "Tersimpan";

  const stepIndex = BUILDER_STEPS.findIndex((s) => s.id === step);
  const prevStep = stepIndex > 0 ? BUILDER_STEPS[stepIndex - 1] : null;
  const nextStep =
    stepIndex >= 0 && stepIndex < BUILDER_STEPS.length - 1
      ? BUILDER_STEPS[stepIndex + 1]
      : null;

  const goToStep = (next: BuilderStepId) => {
    stopAllActiveAudio({ resetTime: true });
    setStep(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSelectTemplate = (targetId: TemplateId) => {
    if (!canEdit) return;
    const target = TEMPLATE_DESIGN_SYSTEM_LIST.find((t) => t.id === targetId);
    onUpdateDocument((d) =>
      applyTemplateToDocument(d, targetId, {
        syncThemePalette: true,
        resetGlobalFonts: true,
      })
    );
    setTemplateNotice(
      `Desain diubah ke ${target?.displayName ?? targetId}. Semua data dan foto Anda tetap aman.`
    );
    setTemplatePreviewId(null);
  };

  const handleCopyPublicLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleJumpToReadiness = (key: string) => {
    const dest = mapReadinessKeyToTarget(key);
    if (dest.section) setOpenSection(dest.section);
    goToStep(dest.step);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      {/* Simplified Sticky Header + 5-Step Progress Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-12 sm:h-14 flex items-center justify-between gap-3">
          {/* Left: Back + Project Title + Quiet Autosave Status */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href="/dashboard"
              aria-label="Kembali ke Dashboard"
              className="min-h-[40px] min-w-[40px] sm:min-w-0 sm:px-2.5 inline-flex items-center justify-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-body text-xs transition-colors shrink-0"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <span aria-hidden="true" className="hidden sm:inline text-[var(--border)]">
              /
            </span>
            <div className="flex items-baseline gap-2.5 min-w-0">
              <h1 className="font-display text-base sm:text-lg font-medium leading-tight truncate text-[var(--text-primary)]">
                {doc.meta.title}
              </h1>
              <span
                role="status"
                aria-live="polite"
                title={autosaveError ?? autosaveLabel}
                className={`font-body text-[11px] whitespace-nowrap shrink-0 ${
                  autosaveState === "error" || autosaveState === "conflict"
                    ? "text-red-700 font-medium"
                    : "text-[var(--text-tertiary)]"
                }`}
              >
                · {autosaveLabel}
              </span>
            </div>
          </div>

          {/* Right: Discreet Advanced Editor access */}
          <button
            type="button"
            data-testid="open-advanced-editor"
            onClick={() => {
              stopAllActiveAudio({ resetTime: true });
              onOpenVisualStudio();
            }}
            className="min-h-[38px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-body text-xs whitespace-nowrap transition-colors shrink-0"
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Editor Lanjutan</span>
            <span className="sm:hidden">Lanjutan</span>
          </button>
        </div>

        {/* Compact 5-Step Progress Navigation */}
        <nav
          aria-label="Langkah pembuatan undangan"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]"
        >
          <div className="max-w-6xl mx-auto px-1 sm:px-6 grid grid-cols-5">
            {BUILDER_STEPS.map((item) => {
              const Icon = item.Icon;
              const active = step === item.id;
              const passed = item.stepNum < stepIndex + 1;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`builder-step-tab-${item.id}`}
                  onClick={() => goToStep(item.id)}
                  className={`min-h-[44px] px-1 sm:px-2 flex items-center justify-center gap-1.5 border-b-2 font-body transition-colors ${
                    active
                      ? "border-[var(--text-primary)] text-[var(--text-primary)] bg-[var(--bg-elevated)] font-semibold"
                      : passed
                        ? "border-[var(--accent)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="hidden xs:inline-flex items-center justify-center shrink-0">
                    {passed && !active ? (
                      <Check size={12} className="text-[var(--accent)]" aria-hidden="true" />
                    ) : (
                      <Icon size={13} aria-hidden="true" />
                    )}
                  </span>
                  <span className="text-[11px] sm:text-xs whitespace-nowrap truncate max-w-full">
                    <span className="hidden sm:inline">
                      {item.stepNum}. {item.label}
                    </span>
                    <span className="sm:hidden">
                      {item.stepNum}. {item.shortLabel}
                    </span>
                  </span>
                </button>
              );
            })}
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
                  dan foto Anda tetap aman saat berganti template.
                </p>
              </div>
              <p className="font-body text-xs text-[var(--text-tertiary)] shrink-0">
                {TEMPLATE_DESIGN_SYSTEM_LIST.length} template siap pakai · Aktif:{" "}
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
              {TEMPLATE_DESIGN_SYSTEM_LIST.map((tpl) => {
                const isSelected = activeTemplate.id === tpl.id;
                const catalog = getTemplateCatalogItem(tpl.id);
                const palette = themes[tpl.appearance.defaultTheme];
                const categoryLabel = TEMPLATE_CATEGORY_LABELS[tpl.category];
                const tierLabel = catalog?.tier === "premium" ? "Premium" : "Gratis";

                return (
                  <article
                    key={tpl.id}
                    data-testid={`template-card-${tpl.id}`}
                    className={`border bg-[var(--bg-elevated)] flex flex-col transition-colors ${
                      isSelected
                        ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]/20"
                        : "border-[var(--border)] hover:border-[var(--text-secondary)]"
                    }`}
                  >
                    {/* Clean consistent 4:3 thumbnail — no overlaid text clipping portraits */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)]">
                      {catalog?.previewImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={catalog.previewImage}
                          alt={`Pratinjau template ${tpl.displayName}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-[50%_22%]"
                        />
                      ) : null}

                      {/* Subtle top-right active marker when selected */}
                      {isSelected && (
                        <div className="absolute top-3 right-3 inline-flex items-center gap-1 bg-[var(--text-primary)] text-[var(--bg-primary)] px-2.5 py-1 font-body text-[11px] font-medium shadow-xs">
                          <Check size={12} aria-hidden="true" />
                          Dipilih
                        </div>
                      )}
                    </div>

                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        {/* Unboxed metadata row: Category · Free/Premium + Color Swatch */}
                        <div className="flex items-center justify-between gap-2 font-body text-[11px] text-[var(--text-tertiary)]">
                          <span>
                            {categoryLabel}
                            <span aria-hidden="true"> · </span>
                            <span
                              className={
                                catalog?.tier === "premium"
                                  ? "font-medium text-[var(--accent)]"
                                  : "text-[var(--text-secondary)] font-medium"
                              }
                            >
                              {tierLabel}
                            </span>
                          </span>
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
                          <h3 className="font-display text-2xl text-[var(--text-primary)] leading-snug">
                            {tpl.displayName}
                          </h3>
                          <p className="font-body text-xs text-[var(--text-secondary)] font-medium mt-0.5">
                            {tpl.tagline}
                          </p>
                        </div>

                        <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                          {tpl.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-[var(--border-subtle)]">
                        <button
                          type="button"
                          disabled={!canEdit}
                          aria-pressed={isSelected}
                          onClick={() => handleSelectTemplate(tpl.id)}
                          className={`min-h-[42px] flex-1 px-3 inline-flex items-center justify-center gap-1.5 font-body text-xs font-medium border transition-colors ${
                            isSelected
                              ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                              : "border-[var(--text-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check size={13} aria-hidden="true" />
                              Template Aktif
                            </>
                          ) : (
                            "Gunakan Template"
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTemplateModalDevice("mobile");
                            setTemplateModalScreen("content");
                            setTemplatePreviewId(tpl.id);
                          }}
                          className="min-h-[42px] px-3.5 inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors whitespace-nowrap"
                        >
                          <Eye size={13} aria-hidden="true" />
                          Pratinjau
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2 — ISI DATA (Spacious centered form by default, with on-demand Live Preview) */}
        {step === "content" && (
          <div
            className={
              showContentSidePreview
                ? "grid gap-8 xl:grid-cols-[minmax(0,1fr)_390px] items-start"
                : "max-w-3xl mx-auto"
            }
          >
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                    Lengkapi Data Undangan
                  </h2>
                  <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                    Ketuk tiap bagian untuk mengisi informasi pasangan, acara, hingga buku tamu.
                  </p>
                </div>

                {/* Desktop xl: toggles clean split preview; Mobile/Tablet: opens quick preview modal */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowContentSidePreview((prev) => !prev)}
                    className="hidden xl:inline-flex min-h-[40px] px-3.5 items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                  >
                    <Eye size={14} aria-hidden="true" />
                    {showContentSidePreview ? "Tutup Pratinjau" : "Lihat Pratinjau"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuickPreviewModal(true)}
                    className="xl:hidden min-h-[40px] px-3.5 inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                  >
                    <Eye size={14} aria-hidden="true" />
                    Lihat Pratinjau
                  </button>
                </div>
              </div>

              <BuilderStepForms
                invitationId={invitationId}
                doc={doc}
                canEdit={canEdit}
                syncedLyricsEntitled={syncedLyricsEntitled}
                openSection={openSection}
                onToggleSection={(key) => setOpenSection(key)}
                onUpdateDocument={onUpdateDocument}
                onOpenPhotoEditor={(target) => setPhotoEditorTarget(target)}
                onOpenMediaPicker={onOpenMediaPicker}
              />
            </div>

            {showContentSidePreview && (
              <aside
                aria-label="Pratinjau langsung undangan"
                className="hidden xl:flex flex-col gap-2.5 sticky top-[116px]"
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="inline-flex border border-[var(--border)] bg-[var(--bg-elevated)]">
                    <button
                      type="button"
                      aria-pressed={contentPreviewScreen === "content"}
                      onClick={() => setContentPreviewScreen("content")}
                      className={`px-2.5 py-1.5 font-body text-[11px] ${
                        contentPreviewScreen === "content"
                          ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      Isi
                    </button>
                    <button
                      type="button"
                      aria-pressed={contentPreviewScreen === "cover"}
                      onClick={() => setContentPreviewScreen("cover")}
                      className={`px-2.5 py-1.5 border-l border-[var(--border)] font-body text-[11px] ${
                        contentPreviewScreen === "cover"
                          ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      Sampul
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep("preview")}
                    className="font-body text-xs text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                  >
                    <Eye size={12} />
                    Buka penuh
                  </button>
                </div>

                <div
                  className="relative isolate h-[calc(100dvh-160px)] min-h-[500px] max-h-[760px] w-[390px] overflow-y-auto overflow-x-clip border border-[var(--border)] bg-[var(--bg-primary)] shadow-sm"
                  style={{ transform: "translateZ(0)" }}
                >
                  <DocumentRenderer
                    key={`side-${contentPreviewScreen}`}
                    document={doc}
                    invitationSlug={invitationSlug}
                    invitationId={invitationId}
                    guestName="Tamu Undangan"
                    photoBoothPlacement="outside"
                    renderMode="editor"
                    previewViewport="mobile"
                    showHiddenSections={false}
                    skipOpening={contentPreviewScreen === "content"}
                    isPreview
                    applyDocumentTheme
                  />
                </div>
              </aside>
            )}
          </div>
        )}

        {/* STEP 3 — FOTO (Full clean photo workspace without permanent preview cramping) */}
        {step === "photos" && (
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                Unggah &amp; Atur Foto Undangan
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)] max-w-2xl">
                Pilih foto terbaik Anda. Ketuk &ldquo;Sesuaikan Foto&rdquo; pada foto mana pun
                untuk mengganti, memotong, memperbesar, atau memposisikan wajah agar tidak
                terpotong.
              </p>
            </div>

            {/* Primary Couple & Cover Photos */}
            <section className="space-y-3.5">
              <h3 className="font-body text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Foto Utama
              </h3>
              <div className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-3">
                <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
                  <div className="aspect-[4/5] overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={doc.cover.image}
                      alt="Foto sampul"
                      referrerPolicy="no-referrer"
                      style={{
                        objectFit: "cover",
                        objectPosition: doc.cover.mediaStyle?.objectPosition ?? "50% 50%",
                        transform: `scale(${doc.cover.mediaStyle?.scale ?? 1})${doc.cover.mediaStyle?.rotate ? ` rotate(${doc.cover.mediaStyle.rotate}deg)` : ""}`,
                      }}
                      className="h-full w-full"
                    />
                  </div>
                  <div>
                    <p className="font-body text-sm font-semibold text-[var(--text-primary)]">
                      Sampul Pembuka
                    </p>
                    <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                      {getPhotoAdjustmentSummary(doc.cover.mediaStyle)}
                    </p>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      data-testid="adjust-cover-photo"
                      onClick={() =>
                        setPhotoEditorTarget({
                          id: "cover",
                          label: "Foto Sampul Pembuka",
                          description: "Tampil pertama kali saat tamu membuka undangan",
                          url: doc.cover.image,
                          mediaStyle: doc.cover.mediaStyle,
                          recommendedAspect: "4/5",
                          onSave: (nextUrl, nextStyle) => {
                            onUpdateDocument((d) => ({
                              ...d,
                              cover: {
                                ...d.cover,
                                image: nextUrl,
                                mediaStyle: nextStyle,
                              },
                            }));
                            setPhotoEditorTarget(null);
                          },
                        })
                      }
                      className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--text-primary)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors"
                    >
                      <Crop size={14} />
                      Sesuaikan Foto
                    </button>
                  )}
                </div>

                {(["bride", "groom"] as const).map((side) => {
                  const person = doc.couple[side];
                  const title =
                    side === "bride"
                      ? `Potret ${person.shortName || "Wanita"}`
                      : `Potret ${person.shortName || "Pria"}`;
                  return (
                    <div
                      key={side}
                      className="border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3"
                    >
                      <div className="aspect-[4/5] overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={person.photo}
                          alt={title}
                          referrerPolicy="no-referrer"
                          style={{
                            objectFit: "cover",
                            objectPosition: person.mediaStyle?.objectPosition ?? "50% 25%",
                            transform: `scale(${person.mediaStyle?.scale ?? 1})${person.mediaStyle?.rotate ? ` rotate(${person.mediaStyle.rotate}deg)` : ""}`,
                          }}
                          className="h-full w-full"
                        />
                      </div>
                      <div>
                        <p className="font-body text-sm font-semibold text-[var(--text-primary)] truncate">
                          {title}
                        </p>
                        <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                          {getPhotoAdjustmentSummary(person.mediaStyle)}
                        </p>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoEditorTarget({
                              id: side,
                              label: title,
                              description: "Tampil pada bagian profil mempelai",
                              url: person.photo,
                              mediaStyle: person.mediaStyle,
                              recommendedAspect: "4/5",
                              onSave: (nextUrl, nextStyle) => {
                                onUpdateDocument((d) => ({
                                  ...d,
                                  couple: {
                                    ...d.couple,
                                    [side]: {
                                      ...d.couple[side],
                                      photo: nextUrl,
                                      mediaStyle: nextStyle,
                                    },
                                  },
                                }));
                                setPhotoEditorTarget(null);
                              },
                            })
                          }
                          className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--text-primary)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors"
                        >
                          <Crop size={14} />
                          Sesuaikan Foto
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Optional Image Break Photos */}
            {imageBreakSections.length > 0 && (
              <section className="space-y-3.5 border-t border-[var(--border-subtle)] pt-6">
                <h3 className="font-body text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Foto Jeda / Banner
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {imageBreakSections.map((sec, idx) => {
                    if (sec.type !== "image_break") return null;
                    return (
                      <div
                        key={sec.id}
                        className="border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3"
                      >
                        <div className="aspect-[16/9] overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={sec.props.image}
                            alt={sec.props.caption || `Banner #${idx + 1}`}
                            referrerPolicy="no-referrer"
                            style={{
                              objectFit: "cover",
                              objectPosition: sec.props.mediaStyle?.objectPosition ?? "50% 50%",
                              transform: `scale(${sec.props.mediaStyle?.scale ?? 1})${sec.props.mediaStyle?.rotate ? ` rotate(${sec.props.mediaStyle.rotate}deg)` : ""}`,
                            }}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-body text-sm font-semibold text-[var(--text-primary)] truncate">
                              Foto Banner #{idx + 1}
                            </p>
                            <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                              {getPhotoAdjustmentSummary(sec.props.mediaStyle)}
                            </p>
                          </div>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                setPhotoEditorTarget({
                                  id: sec.id,
                                  label: `Foto Banner #${idx + 1}`,
                                  description: "Foto lebar pemisah antar bagian",
                                  url: sec.props.image,
                                  mediaStyle: sec.props.mediaStyle,
                                  recommendedAspect: "16/9",
                                  onSave: (nextUrl, nextStyle) => {
                                    onUpdateDocument((d) => ({
                                      ...d,
                                      sections: d.sections.map((s) =>
                                        s.id === sec.id && s.type === "image_break"
                                          ? {
                                              ...s,
                                              props: {
                                                ...s.props,
                                                image: nextUrl,
                                                mediaStyle: nextStyle,
                                              },
                                            }
                                          : s
                                      ),
                                    }));
                                    setPhotoEditorTarget(null);
                                  },
                                })
                              }
                              className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
                            >
                              <Crop size={13} />
                              Sesuaikan
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Gallery Photos */}
            {gallerySection && gallerySection.type === "gallery" && (
              <section className="space-y-3.5 border-t border-[var(--border-subtle)] pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-body text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                      Galeri Foto ({gallerySection.props.items.length})
                    </h3>
                    <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
                      Urutkan atau sesuaikan bingkai foto agar terlihat rapi di{" "}
                      {activeTemplate.displayName}.
                    </p>
                  </div>
                  {canEdit && gallerySection.props.items.length < 24 && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMediaPicker("", (selectedUrl) => {
                          onUpdateDocument((d) => ({
                            ...d,
                            sections: d.sections.map((s) =>
                              s.id === gallerySection.id && s.type === "gallery"
                                ? {
                                    ...s,
                                    props: {
                                      ...s.props,
                                      items: [
                                        ...s.props.items,
                                        {
                                          id: `gal-${Date.now()}`,
                                          src: selectedUrl,
                                          alt: doc.couple.displayPair,
                                          aspect: "square",
                                        },
                                      ],
                                    },
                                  }
                                : s
                            ),
                          }));
                        })
                      }
                      className="min-h-[44px] px-4 inline-flex items-center gap-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 transition-opacity"
                    >
                      <ImagePlus size={14} />
                      Tambah Foto
                    </button>
                  )}
                </div>

                <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                  {gallerySection.props.items.map((item, idx) => (
                    <div
                      key={String(item.id)}
                      className="border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 space-y-2.5"
                    >
                      <div className="aspect-square overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.src}
                          alt={item.alt}
                          referrerPolicy="no-referrer"
                          style={{
                            objectFit: "cover",
                            objectPosition: item.mediaStyle?.objectPosition ?? "50% 50%",
                            transform: `scale(${item.mediaStyle?.scale ?? 1})${item.mediaStyle?.rotate ? ` rotate(${item.mediaStyle.rotate}deg)` : ""}`,
                          }}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-body text-xs font-medium text-[var(--text-secondary)] truncate">
                          #{idx + 1} · {getPhotoAdjustmentSummary(item.mediaStyle)}
                        </span>
                        {canEdit && (
                          <div className="inline-flex items-center shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              aria-label="Geser ke atas"
                              onClick={() => {
                                const next = [...gallerySection.props.items];
                                [next[idx - 1], next[idx]] = [next[idx]!, next[idx - 1]!];
                                onUpdateDocument((d) => ({
                                  ...d,
                                  sections: d.sections.map((s) =>
                                    s.id === gallerySection.id && s.type === "gallery"
                                      ? { ...s, props: { ...s.props, items: next } }
                                      : s
                                  ),
                                }));
                              }}
                              className="min-h-[34px] min-w-[28px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={idx === gallerySection.props.items.length - 1}
                              aria-label="Geser ke bawah"
                              onClick={() => {
                                const next = [...gallerySection.props.items];
                                [next[idx + 1], next[idx]] = [next[idx]!, next[idx + 1]!];
                                onUpdateDocument((d) => ({
                                  ...d,
                                  sections: d.sections.map((s) =>
                                    s.id === gallerySection.id && s.type === "gallery"
                                      ? { ...s, props: { ...s.props, items: next } }
                                      : s
                                  ),
                                }));
                              }}
                              className="min-h-[34px] min-w-[28px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                            >
                              <ArrowDown size={13} />
                            </button>
                            {gallerySection.props.items.length > 1 && (
                              <button
                                type="button"
                                aria-label="Hapus foto"
                                onClick={() =>
                                  onUpdateDocument((d) => ({
                                    ...d,
                                    sections: d.sections.map((s) =>
                                      s.id === gallerySection.id && s.type === "gallery"
                                        ? {
                                            ...s,
                                            props: {
                                              ...s.props,
                                              items: s.props.items.filter((_, i) => i !== idx),
                                            },
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="min-h-[34px] min-w-[28px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-red-700"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoEditorTarget({
                              id: `gallery-${item.id}`,
                              label: `Foto Galeri #${idx + 1}`,
                              url: item.src,
                              mediaStyle: item.mediaStyle,
                              recommendedAspect:
                                item.aspect === "tall"
                                  ? "4/5"
                                  : item.aspect === "wide"
                                    ? "16/10"
                                    : "1/1",
                              onSave: (nextUrl, nextStyle) => {
                                onUpdateDocument((d) => ({
                                  ...d,
                                  sections: d.sections.map((s) =>
                                    s.id === gallerySection.id && s.type === "gallery"
                                      ? {
                                          ...s,
                                          props: {
                                            ...s.props,
                                            items: s.props.items.map((g, i) =>
                                              i === idx
                                                ? {
                                                    ...g,
                                                    src: nextUrl,
                                                    mediaStyle: nextStyle,
                                                  }
                                                : g
                                            ),
                                          },
                                        }
                                      : s
                                  ),
                                }));
                                setPhotoEditorTarget(null);
                              },
                            })
                          }
                          className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                        >
                          <Crop size={12} />
                          Sesuaikan
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* STEP 4 — PRATINJAU (Authentic interactive recipient preview) */}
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
                className={`relative isolate overflow-x-clip bg-[var(--bg-primary)] border border-[var(--border)] shadow-sm transition-all duration-200 ${
                  previewDevice === "mobile"
                    ? "w-full max-w-[390px] h-[76dvh] min-h-[520px] overflow-y-auto"
                    : "w-full max-w-full"
                }`}
                style={{ transform: "translateZ(0)" }}
              >
                <DocumentRenderer
                  key={`step4-${previewDevice}-${previewScreen}`}
                  document={doc}
                  invitationSlug={invitationSlug}
                  invitationId={invitationId}
                  guestName="Tamu Undangan"
                  photoBoothPlacement="outside"
                  renderMode={previewDevice === "mobile" ? "editor" : "preview"}
                  previewViewport={previewDevice}
                  skipOpening={previewScreen === "content"}
                  isPreview
                  applyDocumentTheme
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 5 — PUBLIKASIKAN */}
        {step === "publish" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                Siap Membagikan Undangan Anda?
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Periksa kelengkapan informasi di bawah ini, terbitkan undangan, lalu bagikan
                tautannya ke keluarga dan sahabat melalui WhatsApp.
              </p>
            </div>

            {/* Readiness & Publish Card */}
            <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <p className="font-body text-xs text-[var(--text-tertiary)]">
                    Status Undangan
                  </p>
                  <p className="font-display text-2xl text-[var(--text-primary)]">
                    {isPublished
                      ? hasUnpublishedChanges || dirty
                        ? "Terbit · Ada Perubahan Baru"
                        : "Sudah Terbit"
                      : readiness.ready
                        ? "Siap Diterbitkan"
                        : `${readiness.missingCount} Hal Perlu Dilengkapi`}
                  </p>
                </div>
                <span className="font-body text-xs text-[var(--text-secondary)]">
                  {lifecycleLabel} · {activeTemplate.displayName}
                </span>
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
                          className="mt-0.5 text-amber-700 shrink-0"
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

              {!premiumAllowed && (
                <div className="border border-amber-300 bg-amber-50 p-4 space-y-3 font-body text-xs text-amber-950">
                  <p className="font-semibold inline-flex items-center gap-1.5">
                    <Sparkles size={14} className="text-amber-700 shrink-0" />
                    Fitur Premium aktif: {premiumConflicts.map((c) => c.label).join(" · ")}
                  </p>
                  <p className="leading-relaxed text-amber-900">{premiumMessage}</p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/dashboard/billing"
                      className="min-h-[40px] px-3.5 inline-flex items-center bg-amber-800 text-white font-medium hover:bg-amber-900"
                    >
                      Lihat Paket Premium
                    </Link>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={onDisablePremiumNonDestructive}
                        className="min-h-[40px] px-3.5 inline-flex items-center border border-amber-700 bg-white text-amber-950 font-medium hover:bg-amber-100"
                      >
                        Terbitkan Tanpa Fitur Premium
                      </button>
                    )}
                  </div>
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
                    <Send size={15} />
                    {publishing
                      ? "Sedang Menerbitkan..."
                      : isPublished
                        ? "Perbarui Undangan Publik"
                        : "Publikasikan Undangan Sekarang"}
                  </button>
                  <button
                    type="button"
                    onClick={() => goToStep("preview")}
                    className="min-h-[48px] px-5 inline-flex items-center justify-center gap-2 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-sm text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                  >
                    <Eye size={15} />
                    Pratinjau Akhir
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
                    : "Alamat undangan ini akan aktif segera setelah Anda menekan tombol Publikasikan."}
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
                : step === "publish"
                  ? "max-w-3xl mx-auto"
                  : ""
          }`}
        >
          {prevStep ? (
            <button
              type="button"
              onClick={() => goToStep(prevStep.id)}
              className="min-h-[44px] px-4 inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              <ArrowLeft size={14} />
              <span>Kembali ke {prevStep.label}</span>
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
              className="min-h-[44px] ml-auto px-5 inline-flex items-center gap-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <span>Lanjut ke {nextStep.label}</span>
              <ArrowRight size={14} />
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
          className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-xs flex flex-col p-2 sm:p-6"
        >
          <div className="max-w-5xl w-full mx-auto flex-1 min-h-0 bg-[var(--bg-elevated)] border border-[var(--border)] flex flex-col overflow-hidden">
            <header className="shrink-0 px-4 sm:px-5 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-xl text-[var(--text-primary)] truncate leading-tight">
                  {templatePreviewMeta.sys.displayName}
                </p>
                <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                  {TEMPLATE_CATEGORY_LABELS[templatePreviewMeta.sys.category]} ·{" "}
                  {templatePreviewMeta.cat?.tier === "premium" ? "Premium" : "Gratis"} · Dengan isi
                  undangan Anda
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
                    Gunakan Template Ini
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTemplatePreviewId(null)}
                  aria-label="Tutup pratinjau template"
                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X size={16} />
                </button>
              </div>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-clip bg-[var(--bg-secondary)] p-2 sm:p-6 flex justify-center items-start">
              <div
                className={`relative isolate overflow-x-clip bg-[var(--bg-primary)] border border-[var(--border)] shadow-sm ${
                  templateModalDevice === "mobile"
                    ? "w-full max-w-[390px] min-h-full"
                    : "w-full max-w-full"
                }`}
                style={{ transform: "translateZ(0)" }}
              >
                <DocumentRenderer
                  key={`tpl-${templatePreviewId}-${templateModalDevice}-${templateModalScreen}`}
                  document={templatePreviewDoc}
                  invitationSlug={invitationSlug}
                  invitationId={invitationId}
                  guestName="Tamu Undangan"
                  photoBoothPlacement="outside"
                  renderMode={templateModalDevice === "mobile" ? "editor" : "preview"}
                  previewViewport={templateModalDevice}
                  skipOpening={templateModalScreen === "content"}
                  isPreview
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
          className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-xs flex flex-col p-2 sm:p-6"
        >
          <div className="max-w-md w-full mx-auto flex-1 min-h-0 bg-[var(--bg-elevated)] border border-[var(--border)] flex flex-col overflow-hidden">
            <header className="shrink-0 px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-lg text-[var(--text-primary)] truncate">
                  Pratinjau Undangan
                </p>
                <p className="font-body text-[11px] text-[var(--text-tertiary)] truncate">
                  {activeTemplate.displayName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]">
                  <button
                    type="button"
                    aria-pressed={contentPreviewScreen === "cover"}
                    onClick={() => setContentPreviewScreen("cover")}
                    className={`min-h-[34px] px-2.5 font-body text-[11px] ${
                      contentPreviewScreen === "cover"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={contentPreviewScreen === "content"}
                    onClick={() => setContentPreviewScreen("content")}
                    className={`min-h-[34px] px-2.5 border-l border-[var(--border)] font-body text-[11px] ${
                      contentPreviewScreen === "content"
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    Isi
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuickPreviewModal(false)}
                  aria-label="Tutup pratinjau"
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X size={16} />
                </button>
              </div>
            </header>
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-clip bg-[var(--bg-primary)]">
              <DocumentRenderer
                key={`quick-${contentPreviewScreen}`}
                document={doc}
                invitationSlug={invitationSlug}
                invitationId={invitationId}
                guestName="Tamu Undangan"
                photoBoothPlacement="outside"
                renderMode="editor"
                previewViewport="mobile"
                skipOpening={contentPreviewScreen === "content"}
                isPreview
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
    </div>
  );
}
