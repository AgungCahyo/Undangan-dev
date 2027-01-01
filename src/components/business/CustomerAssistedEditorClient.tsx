"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck2,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Lock,
  MessageCircle,
  MessageSquareHeart,
  MessageSquareText,
  RefreshCw,
  Upload,
  Users,
  X,
} from "lucide-react";
import { BRAND_NAME } from "@/src/config/brand";
import {
  canUseEditLinkScope,
  deriveShareLinkHandoffState,
  type EditLinkExpiryMode,
} from "@/src/modules/reseller/edit-link-scopes";
import {
  DEFAULT_INVITATION_MESSAGE_TEMPLATE,
  buildGuestInviteUrl,
  buildManualWhatsAppUrl,
} from "@/src/modules/guests/message-template";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import type {
  GuestWorkspaceCapabilities,
  InvitationGuestSettingsPayload,
  UnifiedRsvpRow,
  UnifiedRsvpStats,
} from "@/src/modules/guests/types";
import { useToast } from "@/src/components/ui/Toast";
import { LoadingRows } from "@/src/components/ui/primitives";
import {
  InteractiveGuidePanel,
  type GuideStepItem,
} from "@/src/components/ui/InteractiveGuidePanel";
import { UnifiedGuestWorkspace } from "@/src/components/guests/UnifiedGuestWorkspace";
import { GuestMessagePanel } from "@/src/components/guests/GuestMessagePanel";
import {
  SharePhotoWallModerationPanel,
  ShareWishesModerationPanel,
} from "@/src/components/business/ShareModerationPanels";
import { ContentLibrarySheet } from "@/src/components/content-library/ContentLibrarySheet";
import {
  CONTENT_LIBRARY_ENTRIES,
  COPY_PACKS,
  type ContentCategoryId,
  type ContentLibraryEntry,
  type CopyPack,
} from "@/src/modules/content-library/catalog";
import { formatIndonesianDisplayDate } from "@/src/components/dashboard/builder/builder-helpers";
import { TIME_SLOT_PRESETS } from "@/src/components/dashboard/builder/guided-helpers";

const DocumentRenderer = dynamic(
  () => import("@/src/components/invitation/DocumentRenderer").then((m) => m.DocumentRenderer),
  { ssr: false, loading: () => <div className="p-6"><LoadingRows rows={6} /></div> }
);

export interface AssistedEditorEventField {
  id: string;
  title: string;
  dateISO: string;
  timeText: string;
  venue: string;
  address: string;
}

export interface AssistedEditorFields {
  brideFullName: string;
  brideShortName: string;
  brideParents: string[];
  groomFullName: string;
  groomShortName: string;
  groomParents: string[];
  weddingDate: string;
  openingQuote: string;
  closingMessage: string;
  events: AssistedEditorEventField[];
}

export interface AssistedEditorBranding {
  displayName: string;
  logoUrl?: string;
  accentColor?: string;
  partnerWhatsapp?: string;
  hidePlatformBadge: boolean;
  tenantType: "personal" | "reseller" | "whitelabel";
}

export interface AssistedEditorGalleryItem {
  id: string;
  src: string;
  alt: string;
}

export interface AssistedEditorMediaState {
  coverUrl: string;
  bridePhotoUrl: string;
  groomPhotoUrl: string;
  hasGallery: boolean;
  galleryCount: number;
  galleryItems?: AssistedEditorGalleryItem[];
}

interface CustomerAssistedEditorClientProps {
  token: string;
  invitationSlug?: string;
  invitationStatus?: string;
  expiryMode?: EditLinkExpiryMode;
  scopes?: string[];
  title: string;
  expiresAt: string;
  initialSubmittedAt?: string | null;
  initialLastUsedAt?: string | null;
  initialRevisionNumber?: number;
  initialDocument?: InvitationDocumentV1 | null;
  branding?: AssistedEditorBranding | null;
  designLabel?: string;
  designPreviewImage?: string;
  allowMedia?: boolean;
  photoWallEntitled?: boolean;
  photoBoothEntitled?: boolean;
  initialMedia?: AssistedEditorMediaState;
  initialFields: AssistedEditorFields;
}

type WorkspaceArea = "prepare" | "manage";
type PrepareSubTab = "data" | "media" | "preview";
type ManageSubTab = "guests" | "message" | "rsvp" | "wishes" | "photowall";

const MAX_ASSISTED_GALLERY_COUNT = 12;

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function normalizeFields(raw: AssistedEditorFields): AssistedEditorFields {
  return {
    ...raw,
    brideParents: [raw.brideParents[0] ?? "", raw.brideParents[1] ?? ""],
    groomParents: [raw.groomParents[0] ?? "", raw.groomParents[1] ?? ""],
  };
}

function mergeAssistedFieldsIntoDocument(
  base: InvitationDocumentV1,
  fields: AssistedEditorFields,
  media: AssistedEditorMediaState
): InvitationDocumentV1 {
  const brideShort = fields.brideShortName.trim() || fields.brideFullName.trim();
  const groomShort = fields.groomShortName.trim() || fields.groomFullName.trim();
  const displayPair =
    [brideShort, groomShort].filter(Boolean).join(" & ") || base.couple.displayPair;

  return {
    ...base,
    cover: {
      ...base.cover,
      image: media.coverUrl || base.cover.image,
    },
    wedding: {
      ...base.wedding,
      date: fields.weddingDate || base.wedding.date,
    },
    couple: {
      ...base.couple,
      displayPair,
      bride: {
        ...base.couple.bride,
        fullName: fields.brideFullName,
        shortName: fields.brideShortName,
        parents: fields.brideParents.map((p) => p.trim()).filter(Boolean),
        photo: media.bridePhotoUrl || base.couple.bride.photo,
      },
      groom: {
        ...base.couple.groom,
        fullName: fields.groomFullName,
        shortName: fields.groomShortName,
        parents: fields.groomParents.map((p) => p.trim()).filter(Boolean),
        photo: media.groomPhotoUrl || base.couple.groom.photo,
      },
    },
    sections: base.sections.map((section) => {
      if (section.type === "quote") {
        return {
          ...section,
          props: {
            ...section.props,
            text: fields.openingQuote,
          },
        };
      }
      if (section.type === "closing") {
        return {
          ...section,
          props: {
            ...section.props,
            message: fields.closingMessage,
          },
        };
      }
      if (section.type === "events") {
        return {
          ...section,
          props: {
            ...section.props,
            items: fields.events.map((ev, idx) => {
              const existing = section.props.items[idx];
              const baseTimes = existing?.times ?? [];
              const nextTimes = ev.timeText.trim()
                ? [
                    {
                      label: baseTimes[0]?.label ?? "Waktu",
                      value: ev.timeText,
                    },
                    ...baseTimes.slice(1),
                  ]
                : baseTimes;
              return {
                ...(existing ?? {
                  id: ev.id,
                  title: ev.title,
                  dateISO: ev.dateISO,
                  dayLabel: "",
                  dateLabel: "",
                  times: [],
                  venue: ev.venue,
                  address: ev.address,
                  mapsUrl: "",
                  dressCode: "",
                  notes: "",
                }),
                id: ev.id,
                title: ev.title,
                dateISO: ev.dateISO,
                times: nextTimes,
                venue: ev.venue,
                address: ev.address,
              };
            }),
          },
        };
      }
      if (section.type === "gallery" && media.galleryItems) {
        return {
          ...section,
          props: {
            ...section.props,
            items: media.galleryItems.map((img, idx) => ({
              ...(section.props.items[idx] ?? {
                id: img.id,
                src: img.src,
                alt: img.alt,
                caption: "",
                layout: "auto" as const,
              }),
              id: img.id,
              src: img.src,
              alt: img.alt,
            })),
          },
        };
      }
      return section;
    }),
  };
}

/**
 * Restricted Customer-Assisted draft content form (Model 2).
 * Saves couple, parents, event details, and editorial texts to the bound invitation draft.
 * Intentionally excludes publish controls, billing, guest lists, and dashboard navigation.
 */
export function CustomerAssistedEditorClient({
  token,
  invitationSlug = "",
  invitationStatus = "draft",
  expiryMode = "fixed",
  scopes,
  title,
  expiresAt,
  initialSubmittedAt = null,
  initialLastUsedAt = null,
  initialRevisionNumber,
  initialDocument = null,
  branding,
  designLabel,
  designPreviewImage,
  allowMedia = false,
  photoWallEntitled = false,
  photoBoothEntitled = false,
  initialMedia,
  initialFields,
}: CustomerAssistedEditorClientProps) {
  void photoBoothEntitled;
  const toast = useToast();
  const isPublished = invitationStatus === "published";
  const effectiveScopes = useMemo(() => {
    if (scopes && scopes.length > 0) return scopes;
    return allowMedia ? ["content", "media"] : ["content"];
  }, [scopes, allowMedia]);
  const canEditContent = canUseEditLinkScope(effectiveScopes, "content");
  const canUploadMedia = allowMedia || canUseEditLinkScope(effectiveScopes, "media");
  const canGuestsRead = canUseEditLinkScope(effectiveScopes, "guests_read");
  const canGuestsWrite = canUseEditLinkScope(effectiveScopes, "guests_write");
  const canGuestsDelete = canUseEditLinkScope(effectiveScopes, "guests_delete");
  const canImportExport = canUseEditLinkScope(effectiveScopes, "guests_import_export");
  const canGuestsShare = canUseEditLinkScope(effectiveScopes, "guests_share");
  const canRsvpRead = canUseEditLinkScope(effectiveScopes, "rsvp_read");
  const canMessageEdit = canUseEditLinkScope(effectiveScopes, "message_edit");
  const canWishesModerate = canUseEditLinkScope(effectiveScopes, "wishes_moderate");
  const canPhotosModerate = canUseEditLinkScope(effectiveScopes, "photos_moderate");
  const canShowPhotoWall = canPhotosModerate && Boolean(photoWallEntitled);
  const showStandaloneMessageTab = canMessageEdit && !canGuestsRead;

  const prepareTabs = useMemo<Array<{ key: PrepareSubTab; label: string; Icon: typeof FileText }>>(() => {
    const items: Array<{ key: PrepareSubTab; label: string; Icon: typeof FileText }> = [];
    if (canEditContent) {
      items.push({ key: "data", label: "Data", Icon: FileText });
    }
    if (canUploadMedia) {
      items.push({ key: "media", label: "Foto", Icon: ImageIcon });
    }
    if (initialDocument && (canEditContent || canUploadMedia)) {
      items.push({ key: "preview", label: "Pratinjau", Icon: Eye });
    }
    return items;
  }, [canEditContent, canUploadMedia, initialDocument]);

  const manageTabs = useMemo<Array<{ key: ManageSubTab; label: string; Icon: typeof Users }>>(() => {
    const items: Array<{ key: ManageSubTab; label: string; Icon: typeof Users }> = [];
    if (canGuestsRead) {
      items.push({ key: "guests", label: "Tamu", Icon: Users });
    }
    if (showStandaloneMessageTab) {
      items.push({ key: "message", label: "Pesan", Icon: MessageSquareText });
    }
    if (canRsvpRead) {
      items.push({ key: "rsvp", label: "RSVP", Icon: CalendarCheck2 });
    }
    if (canWishesModerate) {
      items.push({ key: "wishes", label: "Ucapan", Icon: MessageSquareHeart });
    }
    if (canShowPhotoWall) {
      items.push({ key: "photowall", label: "PhotoWall", Icon: Camera });
    }
    return items;
  }, [canGuestsRead, showStandaloneMessageTab, canRsvpRead, canWishesModerate, canShowPhotoWall]);

  const hasPrepareArea = prepareTabs.length > 0;
  const hasManageArea = manageTabs.length > 0;
  const showAreaSwitcher = hasPrepareArea && hasManageArea;

  const [activeArea, setActiveArea] = useState<WorkspaceArea>(() => {
    if (isPublished && hasManageArea) return "manage";
    if (hasPrepareArea) return "prepare";
    return "manage";
  });
  const [prepareSubTab, setPrepareSubTab] = useState<PrepareSubTab>(
    () => prepareTabs[0]?.key ?? "data"
  );
  const [manageSubTab, setManageSubTab] = useState<ManageSubTab>(
    () => manageTabs[0]?.key ?? "guests"
  );
  const [currentExpiresAt, setCurrentExpiresAt] = useState<string>(expiresAt);
  const [fields, setFields] = useState<AssistedEditorFields>(() => normalizeFields(initialFields));
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string>(() =>
    JSON.stringify(normalizeFields(initialFields))
  );
  const [media, setMedia] = useState<AssistedEditorMediaState>(
    initialMedia ?? {
      coverUrl: "",
      bridePhotoUrl: "",
      groomPhotoUrl: "",
      hasGallery: false,
      galleryCount: 0,
      galleryItems: [],
    }
  );
  const [uploadingSlot, setUploadingSlot] = useState<"cover" | "bride" | "groom" | "gallery" | null>(
    null
  );
  const [mediaNotice, setMediaNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [autosaving, setAutosaving] = useState(false);
  const [conflictDetected, setConflictDetected] = useState(false);
  const [revisionNumber, setRevisionNumber] = useState<number | undefined>(initialRevisionNumber);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryCategory, setLibraryCategory] = useState<ContentCategoryId | "all">("all");
  const [libraryTarget, setLibraryTarget] = useState<"openingQuote" | "closingMessage">("openingQuote");
  const [submittedAt, setSubmittedAt] = useState<string | null>(initialSubmittedAt);
  const [updatedAfterSubmit, setUpdatedAfterSubmit] = useState<boolean>(
    () => deriveShareLinkHandoffState(initialSubmittedAt, initialLastUsedAt) === "updated_after_submit"
  );
  const [submittingHandoff, setSubmittingHandoff] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewScreen, setPreviewScreen] = useState<"cover" | "content">("content");
  const mountedRef = useRef(true);
  const saveInFlightRef = useRef(false);

  const showInlinePreview = activeArea === "prepare" && prepareSubTab === "preview";
  const previewDocument = useMemo<InvitationDocumentV1 | null>(() => {
    if (!initialDocument || (!previewOpen && !showInlinePreview)) return null;
    return mergeAssistedFieldsIntoDocument(initialDocument, fields, media);
  }, [initialDocument, previewOpen, showInlinePreview, fields, media]);

  useEffect(() => {
    if (!previewOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [previewOpen]);

  // Standalone message template state (when client has message_edit without guests_read)
  const [standaloneTemplate, setStandaloneTemplate] = useState(DEFAULT_INVITATION_MESSAGE_TEMPLATE);
  const [standaloneSchemaExtended, setStandaloneSchemaExtended] = useState(true);
  const [standaloneMessageLoaded, setStandaloneMessageLoaded] = useState(false);

  // Read-only RSVP state (when client has rsvp_read)
  const [rsvpStats, setRsvpStats] = useState<UnifiedRsvpStats>({
    total: 0,
    attending: 0,
    notAttending: 0,
    totalGuests: 0,
  });
  const [rsvps, setRsvps] = useState<UnifiedRsvpRow[]>([]);
  const [rsvpLoading, setRsvpLoading] = useState(false);
  const [rsvpLoaded, setRsvpLoaded] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);

  const guestCapabilities = useMemo<GuestWorkspaceCapabilities>(
    () => ({
      canViewGuests: canGuestsRead,
      canWriteGuests: canGuestsWrite,
      canDeleteGuests: canGuestsDelete,
      canImportExport,
      canShareInvitations: canGuestsShare,
      canViewRsvp: canRsvpRead,
      canDeleteRsvp: false,
      canEditMessage: canMessageEdit,
      canEditRsvpSettings: false,
      canManageAttendance: false,
    }),
    [canGuestsRead, canGuestsWrite, canGuestsDelete, canImportExport, canGuestsShare, canRsvpRead, canMessageEdit]
  );

  const isDirty = JSON.stringify(fields) !== lastSavedSnapshot;
  const partnerName = branding?.displayName?.trim() || "";
  const partnerLabel = partnerName || "tim undangan Anda";
  const accentColor = branding?.accentColor ?? "var(--accent)";
  const hidePlatformCredit =
    branding?.tenantType === "whitelabel" && branding.hidePlatformBadge;
  const galleryItems = media.galleryItems ?? [];
  const coupleDisplay = [fields.brideShortName || fields.brideFullName, fields.groomShortName || fields.groomFullName]
    .filter(Boolean)
    .join(" & ") || title;

  useEffect(() => {
    if (!showStandaloneMessageTab || activeArea !== "manage" || manageSubTab !== "message" || standaloneMessageLoaded) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/guest-settings`, {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const json = (await res.json().catch(() => ({}))) as Partial<InvitationGuestSettingsPayload>;
        if (!active) return;
        if (typeof json.messageTemplate === "string") {
          setStandaloneTemplate(json.messageTemplate);
        }
        if (typeof json.schemaSupportsExtended === "boolean") {
          setStandaloneSchemaExtended(json.schemaSupportsExtended);
        }
        setStandaloneMessageLoaded(true);
      } catch {
        // Leave default template visible.
      }
    })();
    return () => {
      active = false;
    };
  }, [showStandaloneMessageTab, activeArea, manageSubTab, standaloneMessageLoaded, token]);

  useEffect(() => {
    if (!canRsvpRead || activeArea !== "manage" || manageSubTab !== "rsvp" || rsvpLoaded) return;
    let active = true;
    (async () => {
      setRsvpLoading(true);
      setRsvpError(null);
      try {
        const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/rsvp`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as {
          stats?: UnifiedRsvpStats;
          responses?: UnifiedRsvpRow[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat data RSVP.");
        if (json.stats) setRsvpStats(json.stats);
        setRsvps(json.responses ?? []);
        setRsvpLoaded(true);
      } catch (err) {
        if (!active) return;
        setRsvpError(err instanceof Error ? err.message : "Gagal memuat data RSVP.");
      } finally {
        if (active) setRsvpLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [canRsvpRead, activeArea, manageSubTab, rsvpLoaded, token]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function updateEventField(index: number, patch: Partial<AssistedEditorEventField>) {
    setFields((prev) => ({
      ...prev,
      events: prev.events.map((ev, idx) => (idx === index ? { ...ev, ...patch } : ev)),
    }));
  }

  async function handlePhotoUpload(
    slot: "cover" | "bride" | "groom" | "gallery",
    file: File | null
  ) {
    if (!file) return;
    setMediaNotice(null);
    if (file.size > 5 * 1024 * 1024) {
      setMediaNotice({ tone: "error", text: "Ukuran foto maksimal 5 MB." });
      return;
    }

    setUploadingSlot(slot);
    try {
      const formData = new FormData();
      formData.append("slot", slot);
      formData.append("file", file);
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/media`, {
        method: "POST",
        body: formData,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; publicUrl?: string };
      if (!res.ok || !json.publicUrl) {
        setMediaNotice({ tone: "error", text: json.error ?? "Gagal mengunggah foto." });
        return;
      }
      const nextUrl = json.publicUrl;
      setMedia((prev) => ({
        ...prev,
        ...(slot === "cover" ? { coverUrl: nextUrl } : {}),
        ...(slot === "bride" ? { bridePhotoUrl: nextUrl } : {}),
        ...(slot === "groom" ? { groomPhotoUrl: nextUrl } : {}),
        ...(slot === "gallery"
          ? {
              galleryCount: prev.galleryCount + 1,
              galleryItems: [
                ...(prev.galleryItems ?? []),
                {
                  id: `uploaded-${Date.now()}`,
                  src: nextUrl,
                  alt: "Foto galeri undangan",
                },
              ],
            }
          : {}),
      }));
      setSubmittedAt((prev) => {
        if (prev) setUpdatedAfterSubmit(true);
        return prev;
      });
      const msg =
        slot === "gallery"
          ? "Foto berhasil ditambahkan ke galeri undangan."
          : "Foto berhasil diperbarui pada undangan.";
      setMediaNotice({ tone: "ok", text: msg });
      toast.success(msg);
    } catch {
      setMediaNotice({ tone: "error", text: "Koneksi terputus saat mengunggah foto." });
    } finally {
      setUploadingSlot(null);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const persistDraft = useCallback(
    async (snapshotFields: AssistedEditorFields, mode: "manual" | "auto"): Promise<boolean> => {
      if (saveInFlightRef.current || conflictDetected) return false;
      saveInFlightRef.current = true;
      if (mode === "manual") {
        setSaving(true);
        setError(null);
      } else {
        setAutosaving(true);
      }

      try {
        const brideParents = snapshotFields.brideParents.map((s) => s.trim()).filter(Boolean);
        const groomParents = snapshotFields.groomParents.map((s) => s.trim()).filter(Boolean);
        const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expectedRevisionNumber: revisionNumber,
            brideFullName: snapshotFields.brideFullName.trim() || undefined,
            brideShortName: snapshotFields.brideShortName.trim() || undefined,
            brideParents: brideParents.length > 0 ? brideParents : undefined,
            groomFullName: snapshotFields.groomFullName.trim() || undefined,
            groomShortName: snapshotFields.groomShortName.trim() || undefined,
            groomParents: groomParents.length > 0 ? groomParents : undefined,
            weddingDate: /^\d{4}-\d{2}-\d{2}$/.test(snapshotFields.weddingDate)
              ? snapshotFields.weddingDate
              : undefined,
            openingQuote: snapshotFields.openingQuote.trim() || undefined,
            closingMessage: snapshotFields.closingMessage.trim() || undefined,
            events:
              snapshotFields.events.length > 0
                ? snapshotFields.events.map((ev) => ({
                    id: ev.id,
                    title: ev.title.trim() || undefined,
                    dateISO: /^\d{4}-\d{2}-\d{2}$/.test(ev.dateISO) ? ev.dateISO : undefined,
                    timeText: ev.timeText.trim() || undefined,
                    venue: ev.venue.trim(),
                    address: ev.address.trim(),
                  }))
                : undefined,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          updatedAt?: string;
          revisionNumber?: number;
          expiresAt?: string;
        };
        if (!mountedRef.current) return false;
        if (res.status === 409) {
          setConflictDetected(true);
          setError(
            json.error ??
              "Data undangan baru saja diperbarui dari perangkat lain. Muat ulang halaman agar tidak menimpa perubahan terbaru."
          );
          return false;
        }
        if (!res.ok) {
          setError(json.error ?? "Gagal menyimpan perubahan data undangan.");
          return false;
        }
        if (typeof json.revisionNumber === "number") {
          setRevisionNumber(json.revisionNumber);
        }
        if (typeof json.expiresAt === "string" && json.expiresAt) {
          setCurrentExpiresAt(json.expiresAt);
        }
        setLastSavedSnapshot(JSON.stringify(snapshotFields));
        setSavedAt(json.updatedAt ?? new Date().toISOString());
        setSubmittedAt((prev) => {
          if (prev) setUpdatedAfterSubmit(true);
          return prev;
        });
        setError(null);
        if (mode === "manual") {
          toast.success("Data undangan berhasil disimpan.");
        }
        return true;
      } catch {
        if (mountedRef.current && mode === "manual") {
          setError("Koneksi terputus saat menyimpan. Silakan coba kembali.");
        }
        return false;
      } finally {
        saveInFlightRef.current = false;
        if (mountedRef.current) {
          setSaving(false);
          setAutosaving(false);
        }
      }
    },
    [conflictDetected, revisionNumber, toast, token]
  );

  // Debounced autosave while client edits content
  useEffect(() => {
    if (!canEditContent || !isDirty || saving || autosaving || conflictDetected) return;
    const timer = window.setTimeout(() => {
      void persistDraft(fields, "auto");
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [autosaving, canEditContent, conflictDetected, fields, isDirty, persistDraft, saving]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await persistDraft(fields, "manual");
  }

  async function handleCompleteHandoff() {
    if (submittingHandoff) return;
    if (isDirty) {
      const ok = await persistDraft(fields, "manual");
      if (!ok) return;
    }
    setSubmittingHandoff(true);
    setError(null);
    try {
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/submit`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => ({}))) as {
        submittedAt?: string;
        error?: string;
      };
      if (!mountedRef.current) return;
      if (!res.ok || !json.submittedAt) {
        const msg = json.error ?? "Gagal mencatat status serah terima data.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setSubmittedAt(json.submittedAt);
      setUpdatedAfterSubmit(false);
      toast.success(`Data siap ditinjau oleh ${partnerLabel}.`);
    } catch {
      if (mountedRef.current) {
        const msg = "Koneksi terputus saat menyerahkan data. Silakan coba kembali.";
        setError(msg);
        toast.error(msg);
      }
    } finally {
      if (mountedRef.current) {
        setSubmittingHandoff(false);
      }
    }
  }

  function handleSelectLibraryEntry(entry: ContentLibraryEntry) {
    if (libraryTarget === "closingMessage" || entry.category === "closing" || entry.category === "thanks") {
      setFields((prev) => ({
        ...prev,
        closingMessage: entry.text.slice(0, 400),
      }));
    } else {
      setFields((prev) => ({
        ...prev,
        openingQuote: entry.text.slice(0, 500),
      }));
    }
    toast.success(`"${entry.title}" diterapkan. Anda tetap bisa mengeditnya.`);
  }

  function handleSelectCopyPack(pack: CopyPack) {
    setFields((prev) => ({
      ...prev,
      openingQuote: pack.entries.openingQuote.text.slice(0, 500),
      closingMessage: pack.entries.closingMessage.text.slice(0, 400),
    }));
    toast.success(`Paket tulisan "${pack.name}" diterapkan.`);
  }

  const hasAnyPrepareAccess = canEditContent || canUploadMedia;
  const clientGuideSteps: GuideStepItem[] = hasAnyPrepareAccess
    ? [
        {
          id: "fill-data",
          title: "Lengkapi bagian yang diminta",
          description: canUploadMedia && canEditContent
            ? "Isi data mempelai, acara, dan unggah foto sesuai tab yang tersedia di tautan ini. Anda hanya dapat mengubah bagian yang diizinkan oleh pengelola."
            : canUploadMedia
              ? "Unggah foto undangan sesuai slot yang tersedia di tautan ini."
              : "Isi data mempelai, acara, dan ucapan sesuai kolom yang tersedia di tautan ini.",
          done: Boolean(savedAt || submittedAt),
          actionLabel: "Mulai isi",
          onAction: () => {
            setActiveArea("prepare");
            setPrepareSubTab(canEditContent ? "data" : "media");
            document
              .getElementById("client-workarea")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          },
        },
        {
          id: "autosave-preview",
          title: "Tersimpan otomatis & cek pratinjau",
          description:
            "Perubahan data tersimpan otomatis saat Anda mengetik. Gunakan tombol Pratinjau untuk memastikan nama, tanggal, dan foto sudah sesuai.",
          done: Boolean((savedAt && !isDirty) || submittedAt),
          actionLabel: initialDocument ? "Lihat pratinjau" : undefined,
          onAction: initialDocument ? () => setPreviewOpen(true) : undefined,
        },
        {
          id: "handoff",
          title: `Serahkan ke ${partnerLabel}`,
          description: updatedAfterSubmit
            ? `Ada perubahan baru setelah serah terima. Klik Selesai & Serahkan lagi agar ${partnerLabel} meninjau pembaruan terbaru Anda.`
            : `Setelah selesai, klik Selesai & Serahkan agar ${partnerLabel} tahu data siap ditinjau. Penerbitan ke publik tetap dilakukan oleh ${partnerLabel}.`,
          done: Boolean(submittedAt && !updatedAfterSubmit),
          actionLabel: canEditContent ? "Ke tombol serah terima" : undefined,
          onAction: canEditContent
            ? () => {
                setActiveArea("prepare");
                setPrepareSubTab("data");
                setTimeout(() => {
                  document
                    .getElementById("client-handoff-bar")
                    ?.scrollIntoView({ behavior: "smooth", block: "center" });
                }, 60);
              }
            : undefined,
        },
      ]
    : [
        {
          id: "manage-tabs",
          title: "Pilih menu acara",
          description:
            "Gunakan tab yang tampil di bawah untuk mengelola daftar tamu, RSVP, ucapan, atau foto acara sesuai izin tautan ini.",
          done: false,
          actionLabel: "Mulai kelola",
          onAction: () => {
            setActiveArea("manage");
            document
              .getElementById("client-workarea")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          },
        },
        {
          id: "check-expiry",
          title: "Perhatikan masa berlaku tautan",
          description: `Tautan ini aktif hingga ${formatExpiry(currentExpiresAt)} tanpa perlu membuat akun. Simpan tautan ini di perangkat Anda untuk akses kembali.`,
          done: true,
        },
        {
          id: "partner-help",
          title: "Perubahan desain & terbit",
          description: `Pengaturan desain utama dan penerbitan ulang undangan tetap dilakukan oleh ${partnerLabel}.`,
          done: isPublished,
        },
      ];

  return (
    <div
      className="kn-workspace min-h-screen py-4 sm:py-10 px-3 sm:px-6 flex flex-col"
      style={partnerName ? { borderTop: `3px solid ${accentColor}` } : undefined}
    >
      <div className={`${activeArea === "manage" && manageSubTab === "guests" ? "max-w-5xl" : "max-w-3xl"} w-full mx-auto space-y-3.5 sm:space-y-5 flex-1 min-w-0`}>
        <header className="ws-card p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-5">
          <div className="space-y-2 min-w-0 flex-1">
            {partnerName ? (
              <div className="flex items-center gap-2.5 min-w-0">
                {branding?.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={branding.logoUrl}
                    alt={`Logo ${partnerName}`}
                    referrerPolicy="no-referrer"
                    className="h-7 w-auto max-w-[120px] object-contain shrink-0"
                  />
                ) : null}
                <span className="text-sm font-semibold text-[var(--ws-text)] min-w-0 break-words">
                  {partnerName}
                </span>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center gap-1.5 text-xs font-medium"
                style={{ color: accentColor }}
              >
                <Lock size={13} aria-hidden="true" />
                <span>{isPublished ? "Pengelolaan acara" : "Persiapan undangan"}</span>
              </div>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  isPublished
                    ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                    : "bg-[var(--ws-soft)] text-[var(--ws-text-secondary)]"
                }`}
              >
                {isPublished ? "Sudah terbit" : "Draft"}
              </span>
            </div>
            <h1 className="text-xl sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ws-text)] leading-tight break-words">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)] leading-relaxed max-w-[58ch]">
              {isPublished
                ? `Kelola tamu, pesan, RSVP, dan ucapan acara Anda dari satu tautan.`
                : `Lengkapi data dan foto pernikahan Anda. Data akan ditinjau oleh ${partnerLabel} sebelum ditayangkan.`}{" "}
              Tautan aktif hingga{" "}
              <strong className="font-semibold text-[var(--ws-text)]">
                {formatExpiry(currentExpiresAt)}
              </strong>
              {expiryMode === "event_plus_30" ? " (mengikuti tanggal acara + 30 hari)" : ""}.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {isPublished && invitationSlug ? (
                <Link
                  href={`/i/${invitationSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ws-btn-primary !min-h-[44px] sm:!min-h-[42px] px-4 inline-flex items-center gap-2 text-xs font-semibold"
                >
                  Lihat Undangan
                  <ExternalLink size={13} aria-hidden="true" />
                </Link>
              ) : null}
              {initialDocument ? (
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="ws-btn-secondary !min-h-[44px] sm:!min-h-[42px] px-4 inline-flex items-center gap-2 text-xs font-medium"
                >
                  <Eye size={14} aria-hidden="true" />
                  Pratinjau
                </button>
              ) : null}
            </div>
          </div>

          {designPreviewImage ? (
            <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-2.5 sm:gap-3 rounded-[12px] bg-[var(--ws-canvas)] border border-[var(--ws-border-subtle)] px-3 py-2 sm:rounded-none sm:bg-transparent sm:border-0 sm:p-0 min-w-0">
              <div className="w-10 sm:w-24 aspect-[3/4] shrink-0 overflow-hidden rounded-[8px] sm:rounded-[12px] bg-[var(--ws-soft)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={designPreviewImage}
                  alt={designLabel ? `Desain ${designLabel}` : "Desain undangan pilihan"}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              {designLabel ? (
                <div className="min-w-0 sm:text-right">
                  <p className="text-xs text-[var(--ws-text-muted)]">
                    Desain pilihan
                  </p>
                  <p className="text-sm font-semibold text-[var(--ws-text)] leading-tight truncate">
                    {designLabel}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </header>

        <InteractiveGuidePanel
          storageKey="kalanikah:guide:client:v1"
          title="Panduan pengisian"
          subtitle={`3 langkah singkat sebelum ditinjau oleh ${partnerLabel}.`}
          reopenLabel="Panduan"
          accentColor={partnerName ? accentColor : undefined}
          defaultCollapsed={Boolean(submittedAt && !updatedAfterSubmit)}
          steps={clientGuideSteps}
        />

        <div id="client-workarea" className="scroll-mt-4 space-y-3.5 sm:space-y-5">
        {showAreaSwitcher ? (
          <div
            role="tablist"
            aria-label="Area kerja tautan"
            className="grid grid-cols-2 gap-1 rounded-[14px] bg-[var(--ws-soft)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeArea === "prepare"}
              onClick={() => setActiveArea("prepare")}
              className={`min-h-[44px] rounded-[10px] text-sm transition-colors ${
                activeArea === "prepare"
                  ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                  : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] font-medium"
              }`}
            >
              Siapkan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeArea === "manage"}
              onClick={() => setActiveArea("manage")}
              className={`min-h-[44px] rounded-[10px] text-sm transition-colors ${
                activeArea === "manage"
                  ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                  : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] font-medium"
              }`}
            >
              Kelola Acara
            </button>
          </div>
        ) : null}

        {activeArea === "prepare" && prepareTabs.length > 1 ? (
          <nav
            aria-label="Menu persiapan undangan"
            className="flex items-center gap-1 rounded-[12px] bg-[var(--ws-soft)] p-1 overflow-x-auto no-scrollbar max-w-full"
          >
            {prepareTabs.map(({ key, label, Icon }) => {
              const isActive = prepareSubTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setPrepareSubTab(key)}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 flex-1 sm:flex-none px-3.5 min-h-[44px] sm:min-h-[38px] rounded-[9px] text-sm sm:text-[13px] transition-colors ${
                    isActive
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                      : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] font-medium"
                  }`}
                >
                  <Icon size={14} strokeWidth={1.7} aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </nav>
        ) : null}

        {activeArea === "manage" && manageTabs.length > 1 ? (
          <nav
            aria-label="Menu kelola acara"
            className="flex items-center gap-1 rounded-[12px] bg-[var(--ws-soft)] p-1 overflow-x-auto no-scrollbar max-w-full"
          >
            {manageTabs.map(({ key, label, Icon }) => {
              const isActive = manageSubTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setManageSubTab(key)}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 px-3.5 min-h-[44px] sm:min-h-[38px] rounded-[9px] text-sm sm:text-[13px] transition-colors ${
                    isActive
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                      : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] font-medium"
                  }`}
                >
                  <Icon size={14} strokeWidth={1.7} aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </nav>
        ) : null}

        {activeArea === "prepare" && isPublished && (canEditContent || canUploadMedia) ? (
          <div className="rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-4 py-3 text-xs text-[var(--ws-text-secondary)] leading-relaxed">
            Undangan Anda sudah tayang. Perubahan data atau foto di bagian <strong>Siapkan</strong>{" "}
            disimpan sebagai draft dan akan ditinjau oleh {partnerLabel} sebelum tampil ke tamu.
          </div>
        ) : null}

        {activeArea === "manage" && manageSubTab === "guests" && canGuestsRead && (
          <UnifiedGuestWorkspace
            apiBasePath={`/api/share/edit/${encodeURIComponent(token)}`}
            invitationSlug={invitationSlug}
            capabilities={guestCapabilities}
            showMessageTab={canMessageEdit}
            onGuestsChanged={() => {
              if (rsvpLoaded) setRsvpLoaded(false);
            }}
          />
        )}

        {activeArea === "manage" && manageSubTab === "message" && showStandaloneMessageTab && (
          <GuestMessagePanel
            template={standaloneTemplate}
            canEdit={canMessageEdit}
            schemaSupportsExtended={standaloneSchemaExtended}
            coupleDisplay={coupleDisplay}
            eventDateDisplay={fields.weddingDate || ""}
            sampleGuestName="Budi Santoso"
            sampleInviteUrl={buildGuestInviteUrl({
              baseUrl: typeof window !== "undefined" ? window.location.origin : "",
              invitationSlug: invitationSlug || "undangan",
              guestSlug: "Budi%20Santoso",
            })}
            onSaveTemplate={async (nextTemplate) => {
              const res = await fetch(
                `/api/share/edit/${encodeURIComponent(token)}/guest-settings`,
                {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ messageTemplate: nextTemplate }),
                }
              );
              const json = (await res.json().catch(() => ({}))) as Partial<InvitationGuestSettingsPayload> & {
                error?: string;
              };
              if (!res.ok) {
                throw new Error(json.error || "Gagal menyimpan template pesan.");
              }
              if (typeof json.messageTemplate === "string") {
                setStandaloneTemplate(json.messageTemplate);
              }
              toast.success("Template pesan undangan berhasil disimpan.");
            }}
          />
        )}

        {activeArea === "manage" && manageSubTab === "rsvp" && canRsvpRead && (
          <section className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="ws-card p-4 sm:p-5">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">Total respons</p>
                <p className="text-2xl sm:text-[28px] font-semibold tabular-nums text-[var(--ws-text)] mt-1">
                  {rsvpStats.total}
                </p>
              </div>
              <div className="ws-card p-4 sm:p-5">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">Akan hadir</p>
                <p className="text-2xl sm:text-[28px] font-semibold tabular-nums text-[var(--status-success)] mt-1">
                  {rsvpStats.attending}
                </p>
              </div>
              <div className="ws-card p-4 sm:p-5">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">Berhalangan</p>
                <p className="text-2xl sm:text-[28px] font-semibold tabular-nums text-[var(--ws-text-secondary)] mt-1">
                  {rsvpStats.notAttending}
                </p>
              </div>
              <div className="ws-card p-4 sm:p-5">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">Estimasi tamu</p>
                <p className="text-2xl sm:text-[28px] font-semibold tabular-nums text-[var(--ws-text)] mt-1">
                  {rsvpStats.totalGuests}
                </p>
              </div>
            </div>

            <div className="ws-card overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[var(--ws-border-subtle)] flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-[var(--ws-text-secondary)]">
                  Ringkasan konfirmasi kehadiran (hanya baca)
                </p>
              </div>
              {rsvpError && (
                <p className="p-5 text-sm text-[var(--status-error)] border-b border-[var(--ws-border-subtle)]">
                  {rsvpError}
                </p>
              )}
              {rsvpLoading ? (
                <div className="p-5">
                  <LoadingRows rows={3} />
                </div>
              ) : rsvps.length === 0 ? (
                <p className="p-10 text-center text-sm text-[var(--ws-text-secondary)]">
                  Belum ada konfirmasi RSVP yang masuk.
                </p>
              ) : (
                <div className="divide-y divide-[var(--ws-border-subtle)]">
                  {rsvps.map((row) => {
                    const attending = row.attendance === "attending";
                    return (
                      <div key={row.id} className="p-4 sm:p-5 space-y-1">
                        <p className="text-base font-semibold text-[var(--ws-text)]">{row.name}</p>
                        <p className="text-xs tabular-nums text-[var(--ws-text-muted)]">
                          <span className={attending ? "text-[var(--status-success)] font-medium" : ""}>
                            {attending ? "Hadir" : "Berhalangan"}
                          </span>
                          {attending ? ` · ${row.guest_count ?? 1} tamu` : ""}
                        </p>
                        {row.message && (
                          <p className="text-sm text-[var(--ws-text-secondary)] pt-1">
                            {row.message}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {activeArea === "manage" && manageSubTab === "wishes" && canWishesModerate && (
          <ShareWishesModerationPanel token={token} />
        )}

        {activeArea === "manage" && manageSubTab === "photowall" && canShowPhotoWall && (
          <SharePhotoWallModerationPanel token={token} invitationSlug={invitationSlug} />
        )}

        {activeArea === "prepare" && prepareSubTab === "data" && canEditContent && (
        <form
          onSubmit={handleSubmit}
          className="ws-card p-4 sm:p-7 space-y-6 sm:space-y-7 min-w-0"
        >
          {/* Miniature live cover summary so clients see immediate context */}
          <div className="rounded-2xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-medium text-[var(--ws-text-muted)]">
                Ringkasan undangan Anda
              </p>
              <p className="font-editorial-specimen text-2xl text-[var(--ws-text)] leading-tight truncate">
                {coupleDisplay || "Nama Kedua Mempelai"}
              </p>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                {fields.weddingDate
                  ? formatIndonesianDisplayDate(fields.weddingDate)
                  : "Tanggal pernikahan belum dipilih"}
              </p>
            </div>
            {initialDocument ? (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="ws-btn-soft !min-h-[44px] sm:!min-h-[42px] !px-4 !text-xs font-semibold shrink-0"
              >
                <Eye size={14} aria-hidden="true" />
                Lihat Hasil
              </button>
            ) : null}
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-[12px] border border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--status-error)]"
            >
              {error}
            </div>
          ) : null}

          {savedAt && !isDirty ? (
            <div
              role="status"
              className="rounded-[12px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-3 text-sm text-[var(--status-success)] flex items-start gap-2.5"
            >
              <Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Data undangan berhasil disimpan. Anda dapat menutup halaman ini atau memperbaruinya
                kembali selama tautan masih aktif.
              </span>
            </div>
          ) : null}

          <fieldset className="space-y-4 min-w-0 w-full">
            <legend className="text-base font-semibold text-[var(--ws-text)] border-b border-[var(--ws-border-subtle)] pb-2 w-full">
              Data mempelai wanita
            </legend>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="edit-bride-full"
                  className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="edit-bride-full"
                  type="text"
                  maxLength={80}
                  value={fields.brideFullName}
                  placeholder="Contoh: Rina Wulandari, S.Ds."
                  onChange={(e) => setFields((p) => ({ ...p, brideFullName: e.target.value }))}
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-short"
                  className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                >
                  Nama Panggilan
                </label>
                <input
                  id="edit-bride-short"
                  type="text"
                  maxLength={40}
                  value={fields.brideShortName}
                  placeholder="Rina"
                  onChange={(e) => setFields((p) => ({ ...p, brideShortName: e.target.value }))}
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-father"
                  className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                >
                  Nama Ayah (Opsional)
                </label>
                <input
                  id="edit-bride-father"
                  type="text"
                  maxLength={120}
                  value={fields.brideParents[0] ?? ""}
                  onChange={(e) =>
                    setFields((p) => ({
                      ...p,
                      brideParents: [e.target.value, p.brideParents[1] ?? ""],
                    }))
                  }
                  placeholder="Bapak ..."
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-mother"
                  className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                >
                  Nama Ibu (Opsional)
                </label>
                <input
                  id="edit-bride-mother"
                  type="text"
                  maxLength={120}
                  value={fields.brideParents[1] ?? ""}
                  onChange={(e) =>
                    setFields((p) => ({
                      ...p,
                      brideParents: [p.brideParents[0] ?? "", e.target.value],
                    }))
                  }
                  placeholder="Ibu ..."
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4 min-w-0 w-full">
            <legend className="text-base font-semibold text-[var(--ws-text)] border-b border-[var(--ws-border-subtle)] pb-2 w-full">
              Data mempelai pria
            </legend>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="edit-groom-full"
                  className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="edit-groom-full"
                  type="text"
                  maxLength={80}
                  value={fields.groomFullName}
                  placeholder="Contoh: Bagas Pratama, S.T."
                  onChange={(e) => setFields((p) => ({ ...p, groomFullName: e.target.value }))}
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-short"
                  className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                >
                  Nama Panggilan
                </label>
                <input
                  id="edit-groom-short"
                  type="text"
                  maxLength={40}
                  value={fields.groomShortName}
                  placeholder="Bagas"
                  onChange={(e) => setFields((p) => ({ ...p, groomShortName: e.target.value }))}
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-father"
                  className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                >
                  Nama Ayah (Opsional)
                </label>
                <input
                  id="edit-groom-father"
                  type="text"
                  maxLength={120}
                  value={fields.groomParents[0] ?? ""}
                  onChange={(e) =>
                    setFields((p) => ({
                      ...p,
                      groomParents: [e.target.value, p.groomParents[1] ?? ""],
                    }))
                  }
                  placeholder="Bapak ..."
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-mother"
                  className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                >
                  Nama Ibu (Opsional)
                </label>
                <input
                  id="edit-groom-mother"
                  type="text"
                  maxLength={120}
                  value={fields.groomParents[1] ?? ""}
                  onChange={(e) =>
                    setFields((p) => ({
                      ...p,
                      groomParents: [p.groomParents[0] ?? "", e.target.value],
                    }))
                  }
                  placeholder="Ibu ..."
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4 min-w-0 w-full">
            <legend className="text-base font-semibold text-[var(--ws-text)] border-b border-[var(--ws-border-subtle)] pb-2 w-full">
              Jadwal &amp; lokasi acara
            </legend>
            <div className="space-y-1.5 min-w-0">
              <label
                htmlFor="edit-wedding-date"
                className="block text-xs font-medium text-[var(--ws-text-secondary)]"
              >
                Tanggal Pernikahan Utama
              </label>
              <input
                id="edit-wedding-date"
                type="date"
                value={fields.weddingDate}
                onChange={(e) => setFields((p) => ({ ...p, weddingDate: e.target.value }))}
                className="ws-input !text-base sm:!text-sm w-full max-w-full min-w-0 sm:w-64"
              />
            </div>

            {fields.events.length > 0 ? (
              <div className="space-y-4">
                {fields.events.map((ev, idx) => (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-4 space-y-3.5"
                  >
                    <p className="text-xs font-semibold text-[var(--accent-text)]">
                      Acara {idx + 1}: {ev.title || "Detail Acara"}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-title-${ev.id}`}
                          className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                        >
                          Nama Acara
                        </label>
                        <input
                          id={`edit-ev-title-${ev.id}`}
                          type="text"
                          maxLength={120}
                          value={ev.title}
                          onChange={(e) => updateEventField(idx, { title: e.target.value })}
                          className="ws-input !text-base sm:!text-sm"
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <label
                          htmlFor={`edit-ev-date-${ev.id}`}
                          className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                        >
                          Tanggal
                        </label>
                        <input
                          id={`edit-ev-date-${ev.id}`}
                          type="date"
                          value={ev.dateISO}
                          onChange={(e) => updateEventField(idx, { dateISO: e.target.value })}
                          className="ws-input !text-base sm:!text-sm w-full max-w-full min-w-0"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[var(--ws-text-secondary)]">
                        Pilih jam cepat atau ketik sendiri
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {TIME_SLOT_PRESETS.map((slot) => {
                          const selected = ev.timeText.trim() === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => updateEventField(idx, { timeText: slot })}
                              className={`min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                                selected
                                  ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                                  : "border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)]"
                              }`}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        id={`edit-ev-time-${ev.id}`}
                        type="text"
                        aria-label={`Waktu acara ${ev.title || idx + 1}`}
                        maxLength={60}
                        value={ev.timeText}
                        placeholder="08:00 – 10:00 WIB"
                        onChange={(e) => updateEventField(idx, { timeText: e.target.value })}
                        className="ws-input !text-base sm:!text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-ev-venue-${ev.id}`}
                        className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                      >
                        Nama Tempat / Gedung
                      </label>
                      <input
                        id={`edit-ev-venue-${ev.id}`}
                        type="text"
                        maxLength={160}
                        value={ev.venue}
                        placeholder="Contoh: Pendopo Taman Sari"
                        onChange={(e) => updateEventField(idx, { venue: e.target.value })}
                        className="ws-input !text-base sm:!text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-ev-address-${ev.id}`}
                        className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                      >
                        Alamat Lengkap
                      </label>
                      <textarea
                        id={`edit-ev-address-${ev.id}`}
                        rows={2}
                        maxLength={400}
                        value={ev.address}
                        placeholder="Jl. ..."
                        onChange={(e) => updateEventField(idx, { address: e.target.value })}
                        className="ws-input !text-base sm:!text-sm py-2.5 resize-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </fieldset>

          <fieldset className="space-y-5 min-w-0 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ws-border-subtle)] pb-2 w-full">
              <div className="min-w-0">
                <legend className="text-base font-semibold text-[var(--ws-text)]">
                  Kata-kata &amp; doa (Opsional)
                </legend>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Ketuk kartu siap pakai di bawah atau ubah sesuai selera Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLibraryTarget("openingQuote");
                  setLibraryCategory("all");
                  setLibraryOpen(true);
                }}
                className="ws-btn-soft !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-xs font-semibold"
              >
                <BookOpen size={13} aria-hidden="true" />
                Semua Pilihan Kata
              </button>
            </div>

            {/* Contextual 1-click theme copy packs */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--ws-text-secondary)]">
                Terapkan pasangan pembuka &amp; penutup sekaligus:
              </p>
              <div className="flex flex-wrap gap-2">
                {COPY_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleSelectCopyPack(pack)}
                    className="min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-canvas)] hover:bg-[var(--ws-soft)] hover:border-[var(--ws-primary)] text-xs font-medium text-[var(--ws-text)] transition-colors text-left"
                  >
                    {pack.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <label
                  htmlFor="edit-quote"
                  className="block text-xs font-semibold text-[var(--ws-text)]"
                >
                  Kutipan Pembuka / Doa
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setLibraryTarget("openingQuote");
                    setLibraryCategory("scripture");
                    setLibraryOpen(true);
                  }}
                  className="inline-flex items-center min-h-[44px] sm:min-h-0 text-xs font-medium text-[var(--accent-text)] hover:underline"
                >
                  Lihat koleksi ayat &amp; doa
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {CONTENT_LIBRARY_ENTRIES.filter(
                  (e) =>
                    e.recommended &&
                    (e.category === "scripture" || e.category === "prayer" || e.category === "quote")
                )
                  .slice(0, 4)
                  .map((entry) => {
                    const selected = fields.openingQuote.trim() === entry.text.trim();
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() =>
                          setFields((p) => ({ ...p, openingQuote: entry.text.slice(0, 500) }))
                        }
                        className={`min-w-0 w-full rounded-xl border p-3 text-left transition-colors ${
                          selected
                            ? "border-[var(--ws-primary)] bg-[var(--ws-soft)]"
                            : "border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] hover:bg-[var(--ws-soft)]"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-1.5 text-xs font-semibold text-[var(--ws-text)] min-w-0">
                          <span className="truncate">{entry.title}</span>
                          {selected && <Check size={13} className="text-[var(--accent-text)] shrink-0" />}
                        </span>
                        <span className="mt-1 block text-xs text-[var(--ws-text-secondary)] line-clamp-2 leading-relaxed break-words">
                          &ldquo;{entry.text}&rdquo;
                        </span>
                      </button>
                    );
                  })}
              </div>
              <textarea
                id="edit-quote"
                rows={3}
                maxLength={500}
                value={fields.openingQuote}
                placeholder="Ketuk pilihan di atas atau ketik kutipan sendiri..."
                onChange={(e) => setFields((p) => ({ ...p, openingQuote: e.target.value }))}
                className="ws-input !text-base sm:!text-sm py-2.5"
              />
              <p className="text-xs text-[var(--ws-text-muted)] text-right tabular-nums">
                {fields.openingQuote.length} / 500
              </p>
            </div>

            <div className="space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <label
                  htmlFor="edit-closing"
                  className="block text-xs font-semibold text-[var(--ws-text)]"
                >
                  Pesan Penutup / Terima Kasih
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setLibraryTarget("closingMessage");
                    setLibraryCategory("closing");
                    setLibraryOpen(true);
                  }}
                  className="inline-flex items-center min-h-[44px] sm:min-h-0 text-xs font-medium text-[var(--accent-text)] hover:underline"
                >
                  Lihat pilihan penutup
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {CONTENT_LIBRARY_ENTRIES.filter(
                  (e) => e.category === "closing" || e.category === "thanks"
                )
                  .slice(0, 2)
                  .map((entry) => {
                    const selected = fields.closingMessage.trim() === entry.text.trim();
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() =>
                          setFields((p) => ({ ...p, closingMessage: entry.text.slice(0, 400) }))
                        }
                        className={`min-w-0 w-full rounded-xl border p-3 text-left transition-colors ${
                          selected
                            ? "border-[var(--ws-primary)] bg-[var(--ws-soft)]"
                            : "border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] hover:bg-[var(--ws-soft)]"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-1.5 text-xs font-semibold text-[var(--ws-text)] min-w-0">
                          <span className="truncate">{entry.title}</span>
                          {selected && <Check size={13} className="text-[var(--accent-text)] shrink-0" />}
                        </span>
                        <span className="mt-1 block text-xs text-[var(--ws-text-secondary)] line-clamp-2 leading-relaxed break-words">
                          &ldquo;{entry.text}&rdquo;
                        </span>
                      </button>
                    );
                  })}
              </div>
              <textarea
                id="edit-closing"
                rows={3}
                maxLength={400}
                value={fields.closingMessage}
                placeholder="Ketuk pilihan di atas atau ketik pesan penutup sendiri..."
                onChange={(e) => setFields((p) => ({ ...p, closingMessage: e.target.value }))}
                className="ws-input !text-base sm:!text-sm py-2.5"
              />
              <p className="text-xs text-[var(--ws-text-muted)] text-right tabular-nums">
                {fields.closingMessage.length} / 400
              </p>
            </div>
          </fieldset>

          {conflictDetected && (
            <div
              role="alert"
              className="rounded-2xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-sm text-[var(--ws-text)]">
                <AlertTriangle size={18} className="shrink-0 mt-0.5 text-[var(--status-warning)]" aria-hidden="true" />
                <p className="leading-relaxed">
                  Data undangan baru saja diperbarui dari perangkat lain. Muat ulang halaman agar tidak menimpa perubahan terbaru.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs shrink-0"
              >
                <RefreshCw size={14} aria-hidden="true" />
                Muat ulang
              </button>
            </div>
          )}

          {submittedAt && !isDirty && (
            <div
              role="status"
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                updatedAfterSubmit
                  ? "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]"
                  : "border-[var(--status-success-border)] bg-[var(--status-success-bg)]"
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {updatedAfterSubmit ? (
                  <AlertTriangle size={18} className="shrink-0 mt-0.5 text-[var(--status-warning)]" aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-[var(--status-success)]" aria-hidden="true" />
                )}
                <div className="text-sm text-[var(--ws-text)] space-y-0.5">
                  <p className="font-semibold">
                    {updatedAfterSubmit
                      ? "Diperbarui setelah diserahkan"
                      : "Data Anda sudah tersimpan dan siap ditinjau"}
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Diserahkan{" "}
                    {new Date(submittedAt).toLocaleString("id-ID", {
                      timeZone: "Asia/Jakarta",
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    .{" "}
                    {updatedAfterSubmit
                      ? `Ada perubahan baru setelah serah terima. Klik Selesai & Serahkan lagi jika sudah siap ditinjau ulang oleh ${partnerLabel}.`
                      : `${partnerLabel} akan memeriksa kelengkapan undangan Anda. Jika Anda mengubah data lagi, status akan berubah menjadi Diperbarui setelah diserahkan.`}
                  </p>
                </div>
              </div>
              {branding?.partnerWhatsapp ? (
                <a
                  href={buildManualWhatsAppUrl({
                    phone: branding.partnerWhatsapp,
                    message: `Halo ${partnerLabel}, saya sudah ${
                      updatedAfterSubmit ? "memperbarui" : "selesai mengisi"
                    } data undangan ${coupleDisplay}. Mohon dicek ya. Terima kasih.`,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ws-btn-secondary w-full sm:w-auto !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs shrink-0 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <MessageCircle size={14} aria-hidden="true" />
                  Kabari lewat WhatsApp
                </a>
              ) : null}
            </div>
          )}

          <div
            id="client-handoff-bar"
            className="pt-4 border-t border-[var(--ws-border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 scroll-mt-24"
          >
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs text-[var(--ws-text-secondary)]" role="status" aria-live="polite">
                {conflictDetected
                  ? "Menunggu muat ulang agar data tetap aman."
                  : autosaving || saving
                    ? "Menyimpan otomatis..."
                    : isDirty
                      ? "Ada perubahan yang belum tersimpan."
                      : savedAt
                        ? `Tersimpan · Akan ditinjau oleh ${partnerLabel}`
                        : `Perubahan tersimpan otomatis dan ditinjau oleh ${partnerLabel}.`}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto shrink-0">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {initialDocument ? (
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="ws-btn-secondary flex-1 sm:flex-none !px-3.5 sm:!px-4 min-h-[46px] inline-flex items-center justify-center gap-1.5"
                  >
                    <Eye size={15} aria-hidden="true" />
                    Pratinjau
                  </button>
                ) : null}
                <button
                  type="submit"
                  disabled={saving || conflictDetected}
                  className="ws-btn-secondary flex-1 sm:flex-none !px-4 sm:!px-5 min-h-[46px]"
                >
                  {saving ? "Menyimpan..." : "Simpan sekarang"}
                </button>
              </div>
              <button
                type="button"
                disabled={saving || submittingHandoff || conflictDetected}
                onClick={() => void handleCompleteHandoff()}
                className="ws-btn-primary w-full sm:w-auto !px-5 min-h-[46px] justify-center"
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                {submittingHandoff ? "Menyerahkan..." : "Selesai & Serahkan"}
              </button>
            </div>
          </div>
        </form>
        )}

        {activeArea === "prepare" && prepareSubTab === "media" && canUploadMedia ? (
          <section className="ws-card p-4 sm:p-7 space-y-6">
            <div className="space-y-1 border-b border-[var(--ws-border-subtle)] pb-3">
              <h2 className="text-lg font-semibold text-[var(--ws-text)]">
                Foto undangan
              </h2>
              <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                Gunakan format JPG, PNG, atau WebP dengan ukuran maksimal 5 MB per foto. Foto akan
                langsung ditinjau oleh {partnerLabel}.
              </p>
            </div>

            {mediaNotice ? (
              <div
                role={mediaNotice.tone === "error" ? "alert" : "status"}
                className={`rounded-[12px] border px-4 py-3 text-sm ${
                  mediaNotice.tone === "error"
                    ? "border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]"
                    : "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]"
                }`}
              >
                {mediaNotice.text}
              </div>
            ) : null}

            <div className="grid sm:grid-cols-3 gap-4">
              {(
                [
                  { slot: "cover" as const, label: "Foto Sampul", url: media.coverUrl },
                  { slot: "bride" as const, label: "Mempelai Wanita", url: media.bridePhotoUrl },
                  { slot: "groom" as const, label: "Mempelai Pria", url: media.groomPhotoUrl },
                ]
              ).map((item) => (
                <div
                  key={item.slot}
                  className="rounded-[14px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-3.5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[var(--ws-text)]">
                      {item.label}
                    </p>
                    {item.url ? (
                      <div className="aspect-[4/3] overflow-hidden rounded-[10px] bg-[var(--ws-soft)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] rounded-[10px] border border-dashed border-[var(--ws-border)] bg-[var(--ws-surface)] flex items-center justify-center text-xs text-[var(--ws-text-muted)]">
                        Belum ada foto
                      </div>
                    )}
                  </div>
                  <label
                    htmlFor={`share-photo-${item.slot}`}
                    className={`ws-btn-secondary w-full !min-h-[44px] sm:!min-h-[42px] !text-xs cursor-pointer ${
                      uploadingSlot === item.slot ? "opacity-60 pointer-events-none" : ""
                    }`}
                  >
                    <Upload size={13} aria-hidden="true" />
                    {uploadingSlot === item.slot
                      ? "Mengunggah..."
                      : item.url
                        ? "Ganti foto"
                        : "Pilih foto"}
                  </label>
                  <input
                    id={`share-photo-${item.slot}`}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploadingSlot !== null}
                    onChange={(e) => {
                      const chosen = e.target.files?.[0] ?? null;
                      e.target.value = "";
                      void handlePhotoUpload(item.slot, chosen);
                    }}
                  />
                </div>
              ))}
            </div>

            {media.hasGallery ? (
              <div className="pt-5 border-t border-[var(--ws-border-subtle)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[var(--ws-text)]">
                      Galeri foto ({media.galleryCount} / {MAX_ASSISTED_GALLERY_COUNT})
                    </p>
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      Tautan ini mendukung hingga {MAX_ASSISTED_GALLERY_COUNT} foto galeri. Untuk
                      menghapus atau menyusun ulang foto, hubungi {partnerLabel}.
                    </p>
                  </div>
                  <label
                    htmlFor="share-photo-gallery"
                    className={`ws-btn-secondary !min-h-[44px] sm:!min-h-[42px] !text-xs cursor-pointer shrink-0 ${
                      uploadingSlot === "gallery" ||
                      media.galleryCount >= MAX_ASSISTED_GALLERY_COUNT
                        ? "opacity-60 pointer-events-none"
                        : ""
                    }`}
                  >
                    <Upload size={13} aria-hidden="true" />
                    {uploadingSlot === "gallery" ? "Mengunggah..." : "Tambah ke galeri"}
                  </label>
                  <input
                    id="share-photo-gallery"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={
                      uploadingSlot !== null || media.galleryCount >= MAX_ASSISTED_GALLERY_COUNT
                    }
                    onChange={(e) => {
                      const chosen = e.target.files?.[0] ?? null;
                      e.target.value = "";
                      void handlePhotoUpload("gallery", chosen);
                    }}
                  />
                </div>

                {galleryItems.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                    {galleryItems.map((photo, idx) => (
                      <div
                        key={`${photo.id}-${idx}`}
                        className="aspect-square overflow-hidden rounded-[10px] border border-[var(--ws-border-subtle)] bg-[var(--ws-soft)]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.src}
                          alt={photo.alt || `Foto galeri ${idx + 1}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--ws-text-muted)]">
                    Belum ada foto di galeri. Tambahkan foto kenangan favorit Anda di atas.
                  </p>
                )}
              </div>
            ) : null}
          </section>
        ) : null}

        {activeArea === "prepare" && prepareSubTab === "preview" && previewDocument ? (
          <section className="ws-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]">
              <div className="inline-flex rounded-[10px] bg-[var(--ws-soft)] p-0.5">
                <button
                  type="button"
                  aria-pressed={previewScreen === "cover"}
                  onClick={() => setPreviewScreen("cover")}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors inline-flex items-center ${
                    previewScreen === "cover"
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-sm"
                      : "text-[var(--ws-text-secondary)]"
                  }`}
                >
                  Sampul
                </button>
                <button
                  type="button"
                  aria-pressed={previewScreen === "content"}
                  onClick={() => setPreviewScreen("content")}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors inline-flex items-center ${
                    previewScreen === "content"
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-sm"
                      : "text-[var(--ws-text-secondary)]"
                  }`}
                >
                  Isi Undangan
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="ws-btn-secondary !min-h-[44px] sm:!min-h-[36px] !px-3 !text-xs"
              >
                Layar penuh
              </button>
            </div>
            <div className="max-w-md mx-auto h-[70dvh] min-h-[460px] max-h-[680px] overflow-y-auto bg-[var(--bg-primary)]">
              <DocumentRenderer
                key={`inline-preview-${previewScreen}`}
                document={previewDocument}
                invitationSlug={invitationSlug || "pratinjau"}
                guestName="Tamu Undangan"
                photoBoothPlacement="outside"
                renderMode="preview"
                previewViewport="mobile"
                showHiddenSections={false}
                skipOpening={previewScreen === "content"}
                isPreview
                containedInFrame
              />
            </div>
          </section>
        ) : null}
        </div>

        {!hidePlatformCredit ? (
          <footer className="text-center text-xs text-[var(--ws-text-muted)] pt-2">
            Didukung oleh {BRAND_NAME}
          </footer>
        ) : null}
      </div>

      <ContentLibrarySheet
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        initialCategory={libraryCategory}
        allowedCategories={["scripture", "prayer", "opening", "quote", "thanks", "closing"]}
        hasExistingText={Boolean(fields.openingQuote.trim() || fields.closingMessage.trim())}
        onSelectEntry={handleSelectLibraryEntry}
        onSelectCopyPack={handleSelectCopyPack}
      />

      {previewOpen && previewDocument ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau langsung undangan"
          className="fixed inset-0 z-50 flex flex-col bg-black/65 backdrop-blur-[2px] p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOpen(false);
          }}
        >
          <div className="mx-auto w-full max-w-md flex-1 min-h-0 flex flex-col rounded-2xl bg-[var(--ws-surface)] overflow-hidden shadow-2xl">
            <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]">
              <div className="inline-flex rounded-[10px] bg-[var(--ws-soft)] p-0.5">
                <button
                  type="button"
                  aria-pressed={previewScreen === "cover"}
                  onClick={() => setPreviewScreen("cover")}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors ${
                    previewScreen === "cover"
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-sm"
                      : "text-[var(--ws-text-secondary)]"
                  }`}
                >
                  Sampul
                </button>
                <button
                  type="button"
                  aria-pressed={previewScreen === "content"}
                  onClick={() => setPreviewScreen("content")}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors ${
                    previewScreen === "content"
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-sm"
                      : "text-[var(--ws-text-secondary)]"
                  }`}
                >
                  Isi Undangan
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Tutup pratinjau"
                className="inline-flex items-center justify-center h-11 w-11 rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto bg-[var(--bg-primary)]">
              <DocumentRenderer
                key={`client-preview-${previewScreen}`}
                document={previewDocument}
                invitationSlug={invitationSlug || "pratinjau"}
                guestName="Tamu Undangan"
                photoBoothPlacement="outside"
                renderMode="preview"
                previewViewport="mobile"
                showHiddenSections={false}
                skipOpening={previewScreen === "content"}
                isPreview
                containedInFrame
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
