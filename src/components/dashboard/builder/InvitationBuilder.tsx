"use client";

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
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
  HelpCircle,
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
import { GuidedWeddingStudio } from "./GuidedWeddingStudio";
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
  PERSONAL_EDITOR_COACHMARK_KEY,
  SpotlightCoachmark,
  resetCoachmark,
  type CoachmarkStep,
} from "./SpotlightCoachmark";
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

function buildPersonalCoachmarkSteps(options: {
  hasBannerSection: boolean;
  photoBoothEntitled: boolean;
  canEditSlug: boolean;
}): CoachmarkStep[] {
  const steps: CoachmarkStep[] = [
    {
      id: "intro",
      title: "Kenali Alur Pembuatan",
      selector: '[data-testid="builder-stepper-nav"]',
      message:
        "Semua tahap ada di sini: Desain, Isi, Foto, Lihat, lalu Terbitkan. Kamu bebas loncat atau mengulang panduan lewat tombol Bantuan.",
      category: "core",
      advanceOn: "manual",
    },
    {
      id: "template",
      title: "Pilih Desain Undangan",
      selector: '[data-testid^="template-card-"]',
      message:
        "Ketuk desain untuk melihat contohnya atau langsung pakai. Tenang, nama dan foto kamu tidak hilang saat ganti desain.",
      category: "optional",
      whenBuilderStep: "template",
      advanceOn: "manual",
    },
    {
      id: "couple",
      title: "Nama & Identitas Mempelai",
      selector: '[data-coachmark-target="couple-names"], #g-bride-short, #g-groom-short',
      message:
        "Isi nama panggilan dan nama lengkap kedua mempelai di sini. Setiap perubahan tersimpan otomatis.",
      category: "core",
      whenBuilderStep: "content",
      whenSection: "couple",
      advanceOn: "manual",
    },
    {
      id: "parents",
      title: "Nama Orang Tua",
      selector: '[data-coachmark-target="parents-intro"], [data-testid="guided-tab-parents"]',
      message:
        "Pilih keterangan anak lalu tulis nama ayah dan ibu kedua mempelai.",
      category: "core",
      whenBuilderStep: "content",
      whenSection: "parents",
      advanceOn: "manual",
    },
    {
      id: "events",
      title: "Jadwal & Lokasi Acara",
      selector: '[data-coachmark-target="events-presets"], [data-testid="guided-tab-events"]',
      message:
        "Ketuk kartu acara seperti Akad atau Resepsi untuk menambah jadwal, lalu isi jam, tempat, dan tautan peta.",
      category: "core",
      whenBuilderStep: "content",
      whenSection: "events",
      advanceOn: "manual",
    },
    {
      id: "words",
      title: "Kata-kata & Doa",
      selector: '[data-coachmark-target="words-tabs"], [data-testid="guided-tab-closing"]',
      message:
        "Pilih kutipan, doa, atau paket kalimat siap pakai. Kamu juga bisa menulis sendiri atau membuka semua koleksi.",
      category: "core",
      whenBuilderStep: "content",
      whenSection: "closing",
      advanceOn: "manual",
    },
    {
      id: "story",
      title: "Cerita Pasangan",
      selector: '[data-coachmark-target="story-presets"], [data-testid="guided-tab-story"]',
      message:
        "Tambahkan perjalanan cinta lewat pilihan momen siap pakai. Bagian ini boleh dilewati kalau belum ingin ditampilkan.",
      category: "optional",
      whenBuilderStep: "content",
      whenSection: "story",
      advanceOn: "manual",
    },
    {
      id: "rsvp-gift",
      title: "RSVP, Ucapan & Hadiah",
      selector: '[data-coachmark-target="gift-toggles"], [data-testid="guided-tab-gift"]',
      message:
        "Nyalakan konfirmasi hadir dan buku doa tamu. Di bawahnya kamu juga bisa menambah rekening hadiah jika perlu.",
      category: "optional",
      whenBuilderStep: "content",
      whenSection: "gift",
      advanceOn: "manual",
    },
    {
      id: "photos",
      title: "Foto Sampul & Mempelai",
      selector: '[data-coachmark-target="photos-cover-card"], [data-testid="adjust-cover-photo"]',
      message:
        "Ketuk Atur pada sampul atau foto mempelai untuk mengganti, memotong, atau menggeser posisi wajah. Bisa diisi nanti.",
      category: "core",
      whenBuilderStep: "photos",
      advanceOn: "manual",
    },
  ];

  if (options.hasBannerSection) {
    steps.push({
      id: "photos-banner",
      title: "Foto Jeda / Banner",
      selector: '[data-coachmark-target="photos-banner-header"]',
      message:
        "Template ini punya ruang foto lebar di tengah undangan. Kamu bisa mengisinya atau menyembunyikannya kapan saja.",
      category: "conditional",
      whenBuilderStep: "photos",
      advanceOn: "manual",
    });
  }

  steps.push(
    {
      id: "photos-gallery",
      title: "Galeri Foto",
      selector: '[data-testid="add-gallery-photo"], [data-coachmark-target="photos-gallery-activate"]',
      message:
        "Tambahkan koleksi foto pre-wedding di sini, urutkan sesuka hati, atau lewati jika belum siap.",
      category: "optional",
      whenBuilderStep: "photos",
      advanceOn: "manual",
    },
    {
      id: "preview",
      title: "Cek Pratinjau Undangan",
      selector: '[data-coachmark-target="preview-toolbar"]',
      message:
        "Ganti antara layar HP dan Desktop, atau cek bagian Sampul dan Isi agar kamu melihat hasil persis seperti tamu.",
      category: "core",
      whenBuilderStep: "preview",
      advanceOn: "manual",
    },
    {
      id: "music-features",
      title: "Ubah Lagu & Fitur",
      selector: '[data-testid="open-quick-features-link"]',
      message:
        "Dari tautan ini kamu bisa mengatur musik latar, RSVP, ucapan, dan permainan tamu dalam satu jendela.",
      category: "optional",
      whenBuilderStep: "preview",
      advanceOn: "manual",
    },
    {
      id: "modal-music",
      title: "Lagu Latar Undangan",
      selector: '[data-coachmark-target="quick-feature-music-header"], [data-testid="quick-feature-music"]',
      message:
        "Nyalakan lagu latar untuk memilih musik siap pakai atau unggah MP3/M4A sendiri. Boleh dimatikan kapan saja.",
      category: "optional",
      whenBuilderStep: "preview",
      whenModal: "quick-features",
      advanceOn: "manual",
    },
    {
      id: "modal-minigame",
      title: "Mini Game Tamu",
      selector: '[data-testid="quick-feature-minigame"]',
      message:
        "Permainan singkat untuk menghibur tamu sebelum penutup undangan. Sifatnya opsional dan bebas dimatikan.",
      category: "optional",
      whenBuilderStep: "preview",
      whenModal: "quick-features",
      advanceOn: "manual",
    }
  );

  if (options.photoBoothEntitled) {
    steps.push({
      id: "modal-photobooth",
      title: "PhotoBooth Tamu",
      selector: '[data-testid="quick-feature-photobooth"]',
      message:
        "Fitur bilik foto interaktif tersedia di paketmu. Nyalakan jika ingin tamu berfoto langsung dari undangan.",
      category: "conditional",
      whenBuilderStep: "preview",
      whenModal: "quick-features",
      advanceOn: "manual",
    });
  }

  steps.push({
    id: "guests",
    title: "Daftar Tamu & RSVP",
    selector: '[data-testid="builder-guests-btn"]',
    message:
      "Kelola daftar nama tamu, pantau konfirmasi hadir, dan baca doa yang masuk lewat tombol ini.",
    category: "optional",
    whenBuilderStep: "preview",
    advanceOn: "manual",
  });

  if (options.canEditSlug) {
    steps.push({
      id: "share-slug",
      title: "Ubah Alamat Link",
      selector: '[data-testid="builder-edit-slug-btn"]',
      message:
        "Ingin alamat undangan yang lebih mudah diingat? Kamu bisa mengubahnya di sini tanpa mengubah isi undangan.",
      category: "conditional",
      whenBuilderStep: "publish",
      advanceOn: "manual",
    });
  }

  steps.push({
    id: "publish",
    title: "Terbitkan Saat Sudah Siap",
    selector: '[data-testid="builder-publish-btn"], [data-testid="builder-publish-btn-mobile"]',
    message:
      "Bayar hanya saat mau disebar ke tamu. Setelah terbit, isi undangan tetap bisa diedit selama masa aktif.",
    category: "core",
    whenBuilderStep: "publish",
    advanceOn: "click",
  });

  return steps;
}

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
      className={`group ws-card p-2.5 sm:p-4 flex flex-col transition-all ${
        isSelected ? "ring-2 ring-[var(--ws-primary)] border-[var(--ws-primary)]" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => onPreview(tpl.id)}
        aria-label={`Lihat contoh desain ${tpl.displayName}`}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[var(--ws-soft)] border border-[var(--ws-border-subtle)] text-left cursor-pointer transition-colors"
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
          <div className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--ws-primary)] text-white px-2 py-0.5 sm:px-3 sm:py-1 text-xs font-semibold shadow-sm">
            <Check size={12} aria-hidden="true" />
            <span className="hidden sm:inline">Dipilih</span>
          </div>
        )}
      </button>

      <div className="pt-2.5 sm:pt-3.5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-4 min-w-0">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5 text-xs font-medium text-[var(--ws-text-muted)] min-w-0">
            <span className="truncate">{categoryLabel}</span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-[var(--ws-border)]"
                style={{ backgroundColor: palette?.bgPrimary }}
              />
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-[var(--ws-border)]"
                style={{ backgroundColor: palette?.accent }}
              />
            </span>
          </div>

          <div className="min-w-0">
            <h3 className="text-sm sm:text-lg font-semibold text-[var(--ws-text)] leading-snug truncate">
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

  const hasBannerSection = useMemo(
    () => doc.sections.some((s) => s.type === "image_break"),
    [doc.sections]
  );

  const personalCoachmarkSteps = useMemo(
    () =>
      buildPersonalCoachmarkSteps({
        hasBannerSection,
        photoBoothEntitled,
        canEditSlug,
      }),
    [canEditSlug, hasBannerSection, photoBoothEntitled]
  );

  const handleCoachmarkRequestStep = useCallback(
    (targetStep: CoachmarkStep) => {
      if (targetStep.whenSection) {
        setOpenSection(targetStep.whenSection);
      }
      if (targetStep.whenBuilderStep && targetStep.whenBuilderStep !== effectiveStep) {
        const nextBuilderStep = targetStep.whenBuilderStep as BuilderStepId;
        stopAllActiveAudio({ resetTime: true });
        setStep(nextBuilderStep);
        setMobileStepMenuOpen(false);
        if (typeof window !== "undefined") {
          if (window.location.pathname.startsWith("/dashboard/")) {
            const url = new URL(window.location.href);
            url.searchParams.set("step", nextBuilderStep);
            if (nextBuilderStep !== "content") {
              url.searchParams.delete("section");
            }
            window.history.replaceState(
              window.history.state,
              "",
              `${url.pathname}${url.search}${url.hash}`
            );
          }
          window.scrollTo({ top: 0, behavior: "auto" });
        }
      }
      setQuickFeaturesOpen(targetStep.whenModal === "quick-features");
    },
    [effectiveStep]
  );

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
              className={`min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-[11px] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] text-xs font-medium transition-colors shrink-0 ${
                flushingNav ? "opacity-60 pointer-events-none" : ""
              }`}
            >
              {flushingNav ? <Loader2 size={15} className="animate-spin" /> : <ArrowLeft size={16} />}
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
                className={`text-xs leading-tight whitespace-nowrap shrink-0 ${
                  autosaveState === "error" || autosaveState === "conflict"
                    ? "text-[var(--status-error)] font-medium"
                    : "text-[var(--ws-text-muted)]"
                }`}
              >
                <span className="hidden sm:inline">· </span>
                {autosaveLabel}
              </span>
            </div>
          </div>

          {/* Right: Always-accessible Pratinjau, Bantuan (personal), & Tamu shortcut */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isResellerWorkspace && canEdit && (
              <button
                type="button"
                data-testid="builder-coachmark-replay"
                onClick={() => {
                  setQuickFeaturesOpen(false);
                  setOpenSection("couple");
                  resetCoachmark(PERSONAL_EDITOR_COACHMARK_KEY);
                }}
                aria-label="Bantuan"
                title="Ulangi panduan sorot"
                className="ws-btn-secondary !min-h-[44px] !min-w-[44px] sm:!min-w-0 !px-2.5 sm:!px-3 !text-xs shrink-0"
              >
                <HelpCircle size={15} aria-hidden="true" />
                <span className="hidden sm:inline">Bantuan</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => goToStep("preview")}
              className="hidden sm:inline-flex ws-btn-secondary !min-h-[44px] !px-3.5 !text-xs"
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
              className="ws-btn-soft !min-h-[44px] !px-3 !text-xs shrink-0"
            >
              <Users size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Tamu &amp; RSVP</span>
              <span className="sm:hidden">Tamu</span>
            </button>
          </div>
        </div>

        {/* Responsive Progress Navigation */}
        <nav
          aria-label="Langkah pembuatan undangan"
          data-testid="builder-stepper-nav"
          className="border-t border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] text-[var(--ws-text)]"
        >
          {/* Desktop Horizontal Stepper */}
          <div
            className={`hidden sm:grid max-w-6xl mx-auto px-4 sm:px-6 gap-1 py-1.5 ${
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
                  className={`min-h-[44px] px-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors ${
                    active
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)] border border-[var(--ws-border-subtle)]"
                      : passed
                        ? "text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)]/70 hover:text-[var(--ws-text)] font-medium"
                        : "text-[var(--ws-text-muted)] hover:bg-[var(--ws-soft)]/70 hover:text-[var(--ws-text)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 inline-flex items-center justify-center rounded-full text-xs tabular-nums ${
                      active
                        ? "bg-[var(--ws-primary)] text-white font-semibold"
                        : passed
                          ? "bg-[var(--ws-accent)] text-white"
                          : "border border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text-muted)]"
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
            <div className="px-3 min-h-[48px] py-1 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="h-6 w-6 rounded-full shrink-0 inline-flex items-center justify-center bg-[var(--ws-primary)] text-white text-xs font-semibold tabular-nums">
                  {currentStepMeta.stepNum}
                </span>
                <p className="text-sm text-[var(--ws-text)] truncate">
                  <span className="text-[var(--ws-text-muted)] tabular-nums text-xs">
                    {currentStepMeta.stepNum}/{activeSteps.length}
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
                className="min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1 border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] shrink-0"
              >
                <span>Daftar</span>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform ${mobileStepMenuOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>
            <div className="h-1 w-full bg-[var(--ws-soft)]" aria-hidden="true">
              <div
                className="h-full rounded-r-full bg-[var(--ws-accent)] transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {mobileStepMenuOpen && (
              <div
                id="builder-mobile-step-list"
                className="border-t border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-3 py-2.5 grid grid-cols-2 gap-2"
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
                      className={`min-h-[44px] px-3 rounded-xl flex items-center gap-2 border text-left text-xs transition-colors ${
                        active
                          ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white font-semibold"
                          : passed
                            ? "border-[var(--ws-accent)]/40 bg-[var(--ws-accent-soft)] text-[var(--ws-text)] font-medium"
                            : "border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] text-[var(--ws-text-secondary)]"
                      }`}
                    >
                      <span className="tabular-nums text-xs opacity-80">{item.stepNum}.</span>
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
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-3 pb-24 sm:py-8 sm:pb-12">
        {/* STEP 1 — TEMPLATE (2-column mobile, 3-column desktop grid) */}
        {effectiveStep === "template" && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 sm:gap-3">
              <div className="space-y-0.5 sm:space-y-1 max-w-2xl">
                <h2 className="text-xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                  Pilih Desain Undangan
                </h2>
                <p className="hidden sm:block text-sm text-[var(--ws-text-secondary)]">
                  Pilih tampilan yang paling sesuai dengan nuansa acara Anda. Data nama, acara,
                  dan foto Anda tetap aman saat berganti desain.
                </p>
              </div>
              <p className="text-xs sm:text-sm text-[var(--ws-text-muted)] shrink-0">
                {TEMPLATE_DESIGN_SYSTEM_LIST.length} desain · Aktif:{" "}
                <span className="font-semibold text-[var(--ws-text)]">
                  {activeTemplate.displayName}
                </span>
              </p>
            </div>

            {templateNotice && (
              <div
                role="status"
                className="rounded-2xl border border-[var(--ws-accent)]/40 bg-[var(--ws-accent-soft)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm text-[var(--ws-text)]"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <CheckCircle2 size={15} className="text-[var(--accent-text)] shrink-0" />
                  <span className="leading-snug">{templateNotice}</span>
                </span>
                <button
                  type="button"
                  aria-label="Tutup pemberitahuan"
                  onClick={() => setTemplateNotice(null)}
                  className="min-h-[44px] min-w-[44px] -my-2 -mr-2 rounded-lg inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] shrink-0"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            <div className="grid gap-2.5 sm:gap-5 lg:gap-6 grid-cols-2 lg:grid-cols-3">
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
                ? "grid gap-8 xl:grid-cols-[minmax(0,1fr)_390px] items-start"
                : "max-w-3xl mx-auto"
            }
          >
            <div className="min-w-0 space-y-3 sm:space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
                    Isi Undangan
                  </h2>
                  <p className="hidden sm:block text-sm text-[var(--ws-text-secondary)] mt-0.5">
                    Dipandu satu per satu dengan pilihan siap pakai.
                  </p>
                </div>

                {/* Single responsive Preview button */}
                <button
                  type="button"
                  data-testid="content-preview-btn-desktop"
                  onClick={() => setShowContentSidePreview((prev) => !prev)}
                  className="hidden xl:inline-flex ws-btn-secondary !min-h-[44px] !px-3.5 !text-xs shrink-0"
                >
                  <Eye size={14} aria-hidden="true" />
                  {showContentSidePreview ? "Tutup Hasil" : "Lihat Hasil"}
                </button>
                <button
                  type="button"
                  data-testid="content-preview-btn-mobile"
                  onClick={() => setShowQuickPreviewModal(true)}
                  className="xl:hidden ws-btn-secondary !min-h-[44px] !px-3 !text-xs shrink-0"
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
            <div className="ws-card p-3 sm:px-5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="min-w-0">
                <h2 className="text-lg sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                  Pratinjau Undangan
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
                        className="min-h-[44px] sm:min-h-0 inline-flex items-center font-medium text-[var(--accent-text)] underline underline-offset-2 hover:opacity-80"
                      >
                        Ubah lagu &amp; fitur
                      </button>
                    </>
                  )}
                </p>
              </div>

              <div data-coachmark-target="preview-toolbar" className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div
                  className="inline-flex rounded-xl bg-[var(--ws-soft)] p-1 flex-1 sm:flex-none"
                  role="group"
                  aria-label="Ukuran layar pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={previewDevice === "mobile"}
                    onClick={() => setPreviewDevice("mobile")}
                    className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-3 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs transition-colors ${
                      previewDevice === "mobile"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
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
                    className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-3 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs transition-colors ${
                      previewDevice === "desktop"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    <Monitor size={13} />
                    Desktop
                  </button>
                </div>

                <div
                  className="inline-flex rounded-xl bg-[var(--ws-soft)] p-1 flex-1 sm:flex-none"
                  role="group"
                  aria-label="Mulai pratinjau dari"
                >
                  <button
                    type="button"
                    aria-pressed={previewScreen === "cover"}
                    onClick={() => setPreviewScreen("cover")}
                    className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-3 rounded-lg text-xs transition-colors ${
                      previewScreen === "cover"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewScreen === "content"}
                    onClick={() => setPreviewScreen("content")}
                    className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-3 rounded-lg text-xs transition-colors ${
                      previewScreen === "content"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    Isi Undangan
                  </button>
                </div>
              </div>
            </div>

            <div className="ws-card-soft p-2.5 sm:p-6 flex justify-center">
              <div
                className={`relative isolate overflow-y-auto overflow-x-clip bg-[var(--bg-primary)] rounded-2xl border border-[var(--ws-border)] shadow-[var(--ws-shadow-card)] transition-all duration-200 ${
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
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                {justPublished
                  ? "Selamat! Undangan Anda sudah resmi diterbitkan."
                  : "Siap Membagikan Undangan Anda?"}
              </h2>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                {justPublished
                  ? "Link undangan kini aktif untuk tamu. Anda tetap bebas mengedit isi, foto, atau mengganti desain template selama masa aktif tanpa biaya tambahan."
                  : "Periksa kelengkapan informasi di bawah ini, terbitkan undangan, lalu bagikan tautannya ke keluarga dan sahabat melalui WhatsApp."}
              </p>
            </div>

            {justPublished && (
              <section className="ws-card border-2 border-[var(--ws-accent)] p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--accent-text)] inline-flex items-center gap-1.5">
                    <CheckCircle2 size={14} />
                    Publikasi Berhasil
                  </p>
                  <span className="text-xs text-[var(--ws-text-secondary)] tabular-nums">
                    {packageTierLabel}
                    {expiresAt
                      ? ` · Aktif s.d. ${formatIndonesianDate(expiresAt)}`
                      : isResellerWorkspace
                        ? " · Aktif 6 bulan"
                        : " · Aktif 12 bulan"}
                  </span>
                </div>
                <p className="text-sm text-[var(--ws-text)]">
                  Undangan sudah online! Salin link atau langsung bagikan ke WhatsApp dari kotak
                  berbagi di bawah ini.
                </p>
                <div className="flex flex-wrap gap-2">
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
              <section className="rounded-2xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-5 space-y-3 text-xs text-[var(--status-warning)]">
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

            {/* Readiness & Publish Card */}
            <section className="ws-card p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ws-border-subtle)] pb-4">
                <div>
                  <p className="text-xs text-[var(--ws-text-muted)]">
                    Status Undangan
                  </p>
                  <p className="text-xl sm:text-2xl font-semibold text-[var(--ws-text)]">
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

              <ul className="divide-y divide-[var(--ws-border-subtle)]">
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
            <section className="ws-card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-[var(--ws-text)]">
                  Alamat &amp; Berbagi Undangan
                </h3>
                <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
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

              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={waShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-5 rounded-[11px] inline-flex items-center justify-center gap-2 bg-[#1f7a4c] text-white text-xs font-semibold hover:bg-[#19663f] transition-colors"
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
        className={`sticky bottom-0 z-30 border-t border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]/95 backdrop-blur-md transition-opacity ${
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
      {templatePreviewId && templatePreviewDoc && templatePreviewMeta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau template ${templatePreviewMeta.sys.displayName}`}
          className="fixed inset-0 z-[65] bg-black/65 backdrop-blur-[2px] flex flex-col px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-6"
        >
          <div className="max-w-5xl w-full mx-auto flex-1 min-h-0 rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] flex flex-col overflow-hidden shadow-2xl">
            <header className="shrink-0 px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-[var(--ws-border-subtle)] flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-base sm:text-lg font-semibold text-[var(--ws-text)] truncate leading-tight">
                  {templatePreviewMeta.sys.displayName}
                </p>
                <p className="text-xs text-[var(--ws-text-muted)] truncate">
                  {TEMPLATE_CATEGORY_LABELS[templatePreviewMeta.sys.category]}
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div
                  className="hidden sm:inline-flex rounded-xl bg-[var(--ws-soft)] p-0.5"
                  role="group"
                  aria-label="Layar pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={templateModalDevice === "mobile"}
                    onClick={() => setTemplateModalDevice("mobile")}
                    className={`min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs transition-colors ${
                      templateModalDevice === "mobile"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    <Smartphone size={12} />
                    HP
                  </button>
                  <button
                    type="button"
                    aria-pressed={templateModalDevice === "desktop"}
                    onClick={() => setTemplateModalDevice("desktop")}
                    className={`min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs transition-colors ${
                      templateModalDevice === "desktop"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    <Monitor size={12} />
                    Desktop
                  </button>
                </div>

                <div
                  className="inline-flex rounded-xl bg-[var(--ws-soft)] p-0.5"
                  role="group"
                  aria-label="Bagian pembuka pratinjau"
                >
                  <button
                    type="button"
                    aria-pressed={templateModalScreen === "cover"}
                    onClick={() => setTemplateModalScreen("cover")}
                    className={`min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg text-xs transition-colors ${
                      templateModalScreen === "cover"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    Sampul
                  </button>
                  <button
                    type="button"
                    aria-pressed={templateModalScreen === "content"}
                    onClick={() => setTemplateModalScreen("content")}
                    className={`min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg text-xs transition-colors ${
                      templateModalScreen === "content"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)]"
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
                  className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)] shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
            </header>

            <div className="flex-1 min-h-0 overflow-hidden bg-[var(--ws-soft)] p-2 sm:p-6 flex justify-center items-stretch">
              <div
                className={`relative isolate h-full overflow-y-auto overflow-x-clip bg-[var(--bg-primary)] rounded-2xl border border-[var(--ws-border)] shadow-[var(--ws-shadow-card)] ${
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
                <p className="text-xs text-[var(--ws-text-muted)] truncate">
                  {activeTemplate.displayName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl bg-[var(--ws-soft)] p-0.5">
                  <button
                    type="button"
                    aria-pressed={contentPreviewScreen === "cover"}
                    onClick={() => setContentPreviewScreen("cover")}
                    className={`min-h-[44px] sm:min-h-[34px] px-3 sm:px-2.5 rounded-lg text-xs font-medium ${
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
                    className={`min-h-[44px] sm:min-h-[34px] px-3 sm:px-2.5 rounded-lg text-xs font-medium ${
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
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)]"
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

      {/* Personal Quick Music & Features Modal */}
      {!isResellerWorkspace && quickFeaturesOpen && (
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

      {/* Personal Editor Spotlight Coachmark (reseller never touched) */}
      <SpotlightCoachmark
        storageKey={PERSONAL_EDITOR_COACHMARK_KEY}
        steps={personalCoachmarkSteps}
        currentBuilderStep={effectiveStep}
        activeModal={quickFeaturesOpen ? "quick-features" : null}
        onRequestStep={handleCoachmarkRequestStep}
        disabled={isResellerWorkspace || !canEdit}
      />
    </div>
  );
}
