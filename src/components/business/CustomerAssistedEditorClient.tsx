"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CalendarCheck2, Check, FileText, Lock, MessageSquareText, Upload, Users } from "lucide-react";
import { BRAND_NAME } from "@/src/config/brand";
import { canUseEditLinkScope, hasAnyGuestScope } from "@/src/modules/reseller/edit-link-scopes";
import { DEFAULT_INVITATION_MESSAGE_TEMPLATE, buildGuestInviteUrl } from "@/src/modules/guests/message-template";
import type {
  GuestWorkspaceCapabilities,
  InvitationGuestSettingsPayload,
  UnifiedRsvpRow,
  UnifiedRsvpStats,
} from "@/src/modules/guests/types";
import { useToast } from "@/src/components/ui/Toast";
import { LoadingRows } from "@/src/components/ui/primitives";
import { UnifiedGuestWorkspace } from "@/src/components/guests/UnifiedGuestWorkspace";
import { GuestMessagePanel } from "@/src/components/guests/GuestMessagePanel";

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
  scopes?: string[];
  title: string;
  expiresAt: string;
  branding?: AssistedEditorBranding | null;
  designLabel?: string;
  designPreviewImage?: string;
  allowMedia?: boolean;
  initialMedia?: AssistedEditorMediaState;
  initialFields: AssistedEditorFields;
}

type ShareTab = "content" | "guests" | "message" | "rsvp";

const MAX_ASSISTED_GALLERY_COUNT = 12;

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("id-ID", {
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

/**
 * Restricted Customer-Assisted draft content form (Model 2).
 * Saves couple, parents, event details, and editorial texts to the bound invitation draft.
 * Intentionally excludes publish controls, billing, guest lists, and dashboard navigation.
 */
export function CustomerAssistedEditorClient({
  token,
  invitationSlug = "",
  scopes,
  title,
  expiresAt,
  branding,
  designLabel,
  designPreviewImage,
  allowMedia = false,
  initialMedia,
  initialFields,
}: CustomerAssistedEditorClientProps) {
  const toast = useToast();
  const effectiveScopes = useMemo(() => {
    if (scopes && scopes.length > 0) return scopes;
    return allowMedia ? ["content", "media"] : ["content"];
  }, [scopes, allowMedia]);
  const canEditContent = canUseEditLinkScope(effectiveScopes, "content");
  const canGuestsRead = canUseEditLinkScope(effectiveScopes, "guests_read");
  const canGuestsWrite = canUseEditLinkScope(effectiveScopes, "guests_write");
  const canGuestsDelete = canUseEditLinkScope(effectiveScopes, "guests_delete");
  const canImportExport = canUseEditLinkScope(effectiveScopes, "guests_import_export");
  const canGuestsShare = canUseEditLinkScope(effectiveScopes, "guests_share");
  const canRsvpRead = canUseEditLinkScope(effectiveScopes, "rsvp_read");
  const canMessageEdit = canUseEditLinkScope(effectiveScopes, "message_edit");
  const showTabs = hasAnyGuestScope(effectiveScopes);
  const showStandaloneMessageTab = canMessageEdit && !canGuestsRead;

  const availableTabs = useMemo<Array<{ key: ShareTab; label: string; Icon: typeof FileText }>>(() => {
    const items: Array<{ key: ShareTab; label: string; Icon: typeof FileText }> = [];
    if (canEditContent || allowMedia) {
      items.push({ key: "content", label: "Data Undangan", Icon: FileText });
    }
    if (canGuestsRead) {
      items.push({ key: "guests", label: "Tamu & Undangan", Icon: Users });
    }
    if (showStandaloneMessageTab) {
      items.push({ key: "message", label: "Pesan Undangan", Icon: MessageSquareText });
    }
    if (canRsvpRead) {
      items.push({ key: "rsvp", label: "Kehadiran (RSVP)", Icon: CalendarCheck2 });
    }
    return items;
  }, [canEditContent, allowMedia, canGuestsRead, showStandaloneMessageTab, canRsvpRead]);

  const [activeTab, setActiveTab] = useState<ShareTab>(() => availableTabs[0]?.key ?? "content");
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
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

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
    if (!showStandaloneMessageTab || activeTab !== "message" || standaloneMessageLoaded) return;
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
  }, [showStandaloneMessageTab, activeTab, standaloneMessageLoaded, token]);

  useEffect(() => {
    if (!canRsvpRead || activeTab !== "rsvp" || rsvpLoaded) return;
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
  }, [canRsvpRead, activeTab, rsvpLoaded, token]);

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedAt(null);
    setSaving(true);

    try {
      const brideParents = fields.brideParents.map((s) => s.trim()).filter(Boolean);
      const groomParents = fields.groomParents.map((s) => s.trim()).filter(Boolean);
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brideFullName: fields.brideFullName.trim() || undefined,
          brideShortName: fields.brideShortName.trim() || undefined,
          brideParents: brideParents.length > 0 ? brideParents : undefined,
          groomFullName: fields.groomFullName.trim() || undefined,
          groomShortName: fields.groomShortName.trim() || undefined,
          groomParents: groomParents.length > 0 ? groomParents : undefined,
          weddingDate: /^\d{4}-\d{2}-\d{2}$/.test(fields.weddingDate)
            ? fields.weddingDate
            : undefined,
          openingQuote: fields.openingQuote.trim() || undefined,
          closingMessage: fields.closingMessage.trim() || undefined,
          events:
            fields.events.length > 0
              ? fields.events.map((ev) => ({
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
      const json = (await res.json().catch(() => ({}))) as { error?: string; updatedAt?: string };
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan perubahan data undangan.");
        return;
      }
      setLastSavedSnapshot(JSON.stringify(fields));
      setSavedAt(json.updatedAt ?? new Date().toISOString());
      toast.success("Data undangan berhasil disimpan.");
    } catch {
      setError("Koneksi terputus saat menyimpan. Silakan coba kembali.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="min-h-screen bg-[var(--bg-primary)] py-8 sm:py-12 px-4 sm:px-6 flex flex-col"
      style={partnerName ? { borderTop: `3px solid ${accentColor}` } : undefined}
    >
      <div className={`${activeTab === "guests" ? "max-w-5xl" : "max-w-3xl"} w-full mx-auto space-y-6 flex-1`}>
        <header className="border-b border-[var(--border)] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-3 min-w-0">
            {partnerName ? (
              <div className="flex items-center gap-2.5">
                {branding?.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={branding.logoUrl}
                    alt={`Logo ${partnerName}`}
                    referrerPolicy="no-referrer"
                    className="h-7 w-auto max-w-[120px] object-contain"
                  />
                ) : null}
                <span className="font-display text-xl font-light text-[var(--text-primary)]">
                  {partnerName}
                </span>
              </div>
            ) : null}
            <div
              className="inline-flex items-center gap-2 font-body text-xs tracking-[0.12em]"
              style={{ color: accentColor }}
            >
              <Lock size={13} aria-hidden="true" />
              <span>Ruang Persiapan Undangan</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[58ch]">
              Lengkapi cerita dan detail acara pernikahan Anda di bawah ini. Data akan ditinjau oleh{" "}
              {partnerLabel} sebelum undangan ditayangkan. Tautan berlaku hingga{" "}
              <strong className="font-medium text-[var(--text-primary)]">
                {formatExpiry(expiresAt)}
              </strong>
              .
            </p>
          </div>

          {designPreviewImage ? (
            <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-3">
              <div className="w-20 sm:w-24 aspect-[3/4] overflow-hidden rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={designPreviewImage}
                  alt={designLabel ? `Desain ${designLabel}` : "Desain undangan pilihan"}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              {designLabel ? (
                <div className="sm:text-right">
                  <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                    Desain Pilihan
                  </p>
                  <p className="font-display text-base text-[var(--text-primary)] leading-tight">
                    {designLabel}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </header>

        {showTabs && availableTabs.length > 1 && (
          <nav
            aria-label="Ruang kerja tautan klien"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar border-b border-[var(--border)]"
          >
            {availableTabs.map(({ key, label, Icon }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 pb-3.5 min-h-[44px] font-body text-sm border-b-2 transition-colors ${
                    isActive
                      ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                      : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon size={15} strokeWidth={1.6} aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </nav>
        )}

        {activeTab === "guests" && canGuestsRead && (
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

        {activeTab === "message" && showStandaloneMessageTab && (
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

        {activeTab === "rsvp" && canRsvpRead && (
          <section className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border)] bg-[var(--bg-elevated)] divide-x divide-y sm:divide-y-0 divide-[var(--border-subtle)]">
              <div className="p-4 sm:p-5">
                <p className="eyebrow text-[var(--text-tertiary)]">Total Respons</p>
                <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--text-primary)] mt-1">
                  {rsvpStats.total}
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <p className="eyebrow text-[var(--text-tertiary)]">Akan Hadir</p>
                <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--status-success)] mt-1">
                  {rsvpStats.attending}
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <p className="eyebrow text-[var(--text-tertiary)]">Berhalangan</p>
                <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--text-secondary)] mt-1">
                  {rsvpStats.notAttending}
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <p className="eyebrow text-[var(--text-tertiary)]">Estimasi Tamu</p>
                <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--text-primary)] mt-1">
                  {rsvpStats.totalGuests}
                </p>
              </div>
            </div>

            <div className="border border-[var(--border)] bg-[var(--bg-elevated)]">
              <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  Ringkasan konfirmasi kehadiran (hanya baca)
                </p>
              </div>
              {rsvpError && (
                <p className="p-5 font-body text-sm text-[var(--status-error)] border-b border-[var(--border-subtle)]">
                  {rsvpError}
                </p>
              )}
              {rsvpLoading ? (
                <div className="p-5">
                  <LoadingRows rows={3} />
                </div>
              ) : rsvps.length === 0 ? (
                <p className="p-10 text-center font-body text-sm text-[var(--text-secondary)]">
                  Belum ada konfirmasi RSVP yang masuk.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {rsvps.map((row) => {
                    const attending = row.attendance === "attending";
                    return (
                      <div key={row.id} className="p-4 sm:p-5 space-y-1">
                        <p className="font-display text-lg text-[var(--text-primary)]">{row.name}</p>
                        <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
                          <span className={attending ? "text-[var(--status-success)] font-medium" : ""}>
                            {attending ? "Hadir" : "Berhalangan"}
                          </span>
                          {attending ? ` · ${row.guest_count ?? 1} tamu` : ""}
                        </p>
                        {row.message && (
                          <p className="font-body text-sm text-[var(--text-secondary)] pt-1">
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

        {activeTab === "content" && canEditContent && (
        <form
          onSubmit={handleSubmit}
          className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-8 space-y-8"
        >
          {error ? (
            <div
              role="alert"
              className="border border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-4 py-3 font-body text-sm text-[var(--status-error)]"
            >
              {error}
            </div>
          ) : null}

          {savedAt && !isDirty ? (
            <div
              role="status"
              className="border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-3 font-body text-sm text-[var(--status-success)] flex items-start gap-2.5"
            >
              <Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Data undangan berhasil disimpan. Anda dapat menutup halaman ini atau memperbaruinya
                kembali selama tautan masih aktif.
              </span>
            </div>
          ) : null}

          <fieldset className="space-y-4">
            <legend className="font-display text-xl font-light text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
              Data Mempelai Wanita
            </legend>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="edit-bride-full"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="edit-bride-full"
                  type="text"
                  maxLength={80}
                  value={fields.brideFullName}
                  onChange={(e) => setFields((p) => ({ ...p, brideFullName: e.target.value }))}
                  className="input-box min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-short"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Panggilan
                </label>
                <input
                  id="edit-bride-short"
                  type="text"
                  maxLength={40}
                  value={fields.brideShortName}
                  onChange={(e) => setFields((p) => ({ ...p, brideShortName: e.target.value }))}
                  className="input-box min-h-[44px]"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-father"
                  className="block font-body text-xs text-[var(--text-secondary)]"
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
                  className="input-box min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-mother"
                  className="block font-body text-xs text-[var(--text-secondary)]"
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
                  className="input-box min-h-[44px]"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-xl font-light text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
              Data Mempelai Pria
            </legend>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="edit-groom-full"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="edit-groom-full"
                  type="text"
                  maxLength={80}
                  value={fields.groomFullName}
                  onChange={(e) => setFields((p) => ({ ...p, groomFullName: e.target.value }))}
                  className="input-box min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-short"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Panggilan
                </label>
                <input
                  id="edit-groom-short"
                  type="text"
                  maxLength={40}
                  value={fields.groomShortName}
                  onChange={(e) => setFields((p) => ({ ...p, groomShortName: e.target.value }))}
                  className="input-box min-h-[44px]"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-father"
                  className="block font-body text-xs text-[var(--text-secondary)]"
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
                  className="input-box min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-mother"
                  className="block font-body text-xs text-[var(--text-secondary)]"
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
                  className="input-box min-h-[44px]"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-xl font-light text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
              Jadwal &amp; Lokasi Acara
            </legend>
            <div className="space-y-1.5">
              <label
                htmlFor="edit-wedding-date"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Tanggal Pernikahan Utama
              </label>
              <input
                id="edit-wedding-date"
                type="date"
                value={fields.weddingDate}
                onChange={(e) => setFields((p) => ({ ...p, weddingDate: e.target.value }))}
                className="input-box sm:w-64 min-h-[44px]"
              />
            </div>

            {fields.events.length > 0 ? (
              <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {fields.events.map((ev, idx) => (
                  <div key={ev.id} className="py-5 space-y-3 first:pt-4 last:pb-1">
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-title-${ev.id}`}
                          className="block font-body text-xs text-[var(--text-secondary)]"
                        >
                          Nama Acara
                        </label>
                        <input
                          id={`edit-ev-title-${ev.id}`}
                          type="text"
                          maxLength={120}
                          value={ev.title}
                          onChange={(e) => updateEventField(idx, { title: e.target.value })}
                          className="input-box min-h-[44px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-date-${ev.id}`}
                          className="block font-body text-xs text-[var(--text-secondary)]"
                        >
                          Tanggal
                        </label>
                        <input
                          id={`edit-ev-date-${ev.id}`}
                          type="date"
                          value={ev.dateISO}
                          onChange={(e) => updateEventField(idx, { dateISO: e.target.value })}
                          className="input-box min-h-[44px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-time-${ev.id}`}
                          className="block font-body text-xs text-[var(--text-secondary)]"
                        >
                          Waktu (contoh: 08.00 - 10.00 WIB)
                        </label>
                        <input
                          id={`edit-ev-time-${ev.id}`}
                          type="text"
                          maxLength={60}
                          value={ev.timeText}
                          onChange={(e) => updateEventField(idx, { timeText: e.target.value })}
                          className="input-box min-h-[44px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-venue-${ev.id}`}
                          className="block font-body text-xs text-[var(--text-secondary)]"
                        >
                          Nama Tempat / Gedung
                        </label>
                        <input
                          id={`edit-ev-venue-${ev.id}`}
                          type="text"
                          maxLength={160}
                          value={ev.venue}
                          onChange={(e) => updateEventField(idx, { venue: e.target.value })}
                          className="input-box min-h-[44px]"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-ev-address-${ev.id}`}
                        className="block font-body text-xs text-[var(--text-secondary)]"
                      >
                        Alamat Lengkap
                      </label>
                      <textarea
                        id={`edit-ev-address-${ev.id}`}
                        rows={2}
                        maxLength={400}
                        value={ev.address}
                        onChange={(e) => updateEventField(idx, { address: e.target.value })}
                        className="input-box py-2.5"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-xl font-light text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
              Pesan &amp; Kutipan
            </legend>
            <div className="space-y-1.5">
              <label
                htmlFor="edit-quote"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Kutipan Pembuka (Opsional)
              </label>
              <textarea
                id="edit-quote"
                rows={3}
                maxLength={500}
                value={fields.openingQuote}
                onChange={(e) => setFields((p) => ({ ...p, openingQuote: e.target.value }))}
                className="input-box py-2.5"
              />
              <p className="font-body text-xs text-[var(--text-tertiary)] text-right tabular-nums">
                {fields.openingQuote.length} / 500
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-closing"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Pesan Penutup (Opsional)
              </label>
              <textarea
                id="edit-closing"
                rows={3}
                maxLength={400}
                value={fields.closingMessage}
                onChange={(e) => setFields((p) => ({ ...p, closingMessage: e.target.value }))}
                className="input-box py-2.5"
              />
              <p className="font-body text-xs text-[var(--text-tertiary)] text-right tabular-nums">
                {fields.closingMessage.length} / 400
              </p>
            </div>
          </fieldset>

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="font-body text-xs text-[var(--text-secondary)]">
                {isDirty
                  ? "Ada perubahan yang belum disimpan."
                  : `Perubahan akan ditinjau oleh ${partnerLabel} sebelum tayang.`}
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-editorial-filled !w-auto !py-3 !px-6 min-h-[48px] whitespace-nowrap disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Data Undangan"}
            </button>
          </div>
        </form>
        )}

        {activeTab === "content" && allowMedia ? (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-8 space-y-6">
            <div className="space-y-1.5 border-b border-[var(--border-subtle)] pb-3">
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Foto Undangan
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Gunakan format JPG, PNG, atau WebP dengan ukuran maksimal 5 MB per foto. Foto akan
                langsung ditinjau oleh {partnerLabel}.
              </p>
            </div>

            {mediaNotice ? (
              <div
                role={mediaNotice.tone === "error" ? "alert" : "status"}
                className={`border px-4 py-3 font-body text-sm ${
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
                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 p-3.5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                      {item.label}
                    </p>
                    {item.url ? (
                      <div className="aspect-[4/3] overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] border border-dashed border-[var(--border)] bg-[var(--bg-primary)] flex items-center justify-center font-body text-xs text-[var(--text-tertiary)]">
                        Belum ada foto
                      </div>
                    )}
                  </div>
                  <label
                    htmlFor={`share-photo-${item.slot}`}
                    className={`min-h-[44px] border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 font-body text-xs text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--text-primary)] transition-colors ${
                      uploadingSlot === item.slot ? "opacity-60 pointer-events-none" : ""
                    }`}
                  >
                    <Upload size={13} aria-hidden="true" />
                    {uploadingSlot === item.slot
                      ? "Mengunggah..."
                      : item.url
                        ? "Ganti Foto"
                        : "Pilih Foto"}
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
              <div className="pt-5 border-t border-[var(--border-subtle)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="font-body text-sm font-medium text-[var(--text-primary)]">
                      Galeri Foto ({media.galleryCount} / {MAX_ASSISTED_GALLERY_COUNT})
                    </p>
                    <p className="font-body text-xs text-[var(--text-secondary)]">
                      Tautan ini mendukung hingga {MAX_ASSISTED_GALLERY_COUNT} foto galeri. Untuk
                      menghapus atau menyusun ulang foto, hubungi {partnerLabel}.
                    </p>
                  </div>
                  <label
                    htmlFor="share-photo-gallery"
                    className={`min-h-[44px] border border-[var(--border)] bg-[var(--bg-primary)] px-4 py-2 font-body text-xs font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors ${
                      uploadingSlot === "gallery" ||
                      media.galleryCount >= MAX_ASSISTED_GALLERY_COUNT
                        ? "opacity-60 pointer-events-none"
                        : ""
                    }`}
                  >
                    <Upload size={13} aria-hidden="true" />
                    {uploadingSlot === "gallery" ? "Mengunggah..." : "Tambah ke Galeri"}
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
                        className="aspect-square overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-primary)]"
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
                  <p className="font-body text-xs text-[var(--text-tertiary)]">
                    Belum ada foto di galeri. Tambahkan foto kenangan favorit Anda di atas.
                  </p>
                )}
              </div>
            ) : null}
          </section>
        ) : null}

        {!hidePlatformCredit ? (
          <footer className="text-center font-body text-xs text-[var(--text-tertiary)] pt-2">
            Didukung oleh {BRAND_NAME}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
