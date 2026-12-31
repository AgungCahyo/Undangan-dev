"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  MessageSquareText,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { parseGuestLines } from "@/src/lib/guest-input";
import { getErrorMessage } from "@/src/lib/errors";
import { buildGuestsExportCsv } from "@/src/modules/guests/csv";
import {
  DEFAULT_INVITATION_MESSAGE_TEMPLATE,
  buildGuestInviteUrl,
  buildManualWhatsAppUrl,
  renderGuestInvitationMessage,
} from "@/src/modules/guests/message-template";
import { classifyGuestBatchDuplicates } from "@/src/modules/guests/slug";
import {
  DEFAULT_INVITATION_RSVP_SETTINGS,
  SHARE_STATE_LABELS,
  type GuestShareState,
  type GuestWorkspaceCapabilities,
  type InvitationGuestListMeta,
  type InvitationGuestListPayload,
  type InvitationGuestSettingsPayload,
  type InvitationRsvpSettings,
  type UnifiedGuestRow,
} from "@/src/modules/guests/types";
import type { GuestAttendanceSummary, GuestRsvpMatch, GuestRsvpStatus } from "@/src/lib/guest-management";
import { ConfirmDialog, LoadingRows } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { GuestImportModal } from "./GuestImportModal";
import { GuestMessagePanel } from "./GuestMessagePanel";
import { GuestDetailDrawer } from "./GuestDetailDrawer";

type InnerTab = "list" | "message";

interface UnifiedGuestWorkspaceProps {
  apiBasePath: string;
  invitationSlug: string;
  capabilities: GuestWorkspaceCapabilities;
  onGuestsChanged?: () => void;
  showMessageTab?: boolean;
}

function formatShortDate(iso: string | null): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function resolveOrigin(): string {
  return typeof window !== "undefined" ? window.location.origin : "";
}

export function UnifiedGuestWorkspace({
  apiBasePath,
  invitationSlug,
  capabilities,
  onGuestsChanged,
  showMessageTab = true,
}: UnifiedGuestWorkspaceProps) {
  const toast = useToast();
  const [innerTab, setInnerTab] = useState<InnerTab>("list");

  const [guests, setGuests] = useState<UnifiedGuestRow[]>([]);
  const [rsvpBySlug, setRsvpBySlug] = useState<Record<string, GuestRsvpMatch>>({});
  const [summary, setSummary] = useState<GuestAttendanceSummary>({
    totalGuests: 0,
    openedCount: 0,
    totalViews: 0,
    attending: 0,
    notAttending: 0,
    unconfirmed: 0,
    totalAttendingPeople: 0,
    walkInResponses: 0,
  });
  const [shareSummary, setShareSummary] = useState({
    notShared: 0,
    copied: 0,
    markedShared: 0,
    attended: 0,
  });
  const [meta, setMeta] = useState<InvitationGuestListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [messageTemplate, setMessageTemplate] = useState(DEFAULT_INVITATION_MESSAGE_TEMPLATE);
  const [settingsSchemaExtended, setSettingsSchemaExtended] = useState(true);
  const [rsvpSettings, setRsvpSettings] = useState<InvitationRsvpSettings>(
    DEFAULT_INVITATION_RSVP_SETTINGS
  );

  // Filters
  const [search, setSearch] = useState("");
  const [rsvpFilter, setRsvpFilter] = useState<"all" | GuestRsvpStatus>("all");
  const [shareFilter, setShareFilter] = useState<"all" | GuestShareState>("all");
  const [sideFilter, setSideFilter] = useState<"all" | "groom" | "bride">("all");
  const [groupFilter, setGroupFilter] = useState<string>("all");

  // Quick & Bulk add state
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [showQuickExtras, setShowQuickExtras] = useState(false);
  const [quickName, setQuickName] = useState("");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickCategory, setQuickCategory] = useState("");
  const [quickSide, setQuickSide] = useState<"" | "groom" | "bride">("");
  const [quickAllowance, setQuickAllowance] = useState("");
  const [bulkInput, setBulkInput] = useState("");
  const [bulkDuplicateMode, setBulkDuplicateMode] = useState<"skip" | "allow_duplicate_name">("skip");
  const [adding, setAdding] = useState(false);

  // Modals / Drawer / Selection
  const [importOpen, setImportOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<UnifiedGuestRow | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteConfirm, setDeleteConfirm] = useState<
    | { kind: "single"; guest: UnifiedGuestRow }
    | { kind: "bulk"; count: number }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const schemaExtended = meta?.schemaSupportsExtended ?? true;
  const effectiveSlug = meta?.invitationSlug || invitationSlug;
  const coupleDisplay = meta?.coupleDisplay || "Kedua Mempelai";
  const eventDateDisplay = meta?.eventDateDisplay || "";
  const linkAvailability = meta?.linkAvailability ?? "published";

  const loadGuests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBasePath}/guests`, { cache: "no-store" });
      const json = (await res.json().catch(() => ({}))) as Partial<InvitationGuestListPayload> & {
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memuat daftar tamu.");
      setGuests(json.links ?? []);
      setRsvpBySlug(json.rsvpBySlug ?? {});
      if (json.summary) setSummary(json.summary);
      if (json.shareSummary) setShareSummary(json.shareSummary);
      if (json.meta) setMeta(json.meta);
      setSelectedIds(new Set());
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat daftar tamu."));
    } finally {
      setLoading(false);
    }
  }, [apiBasePath]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${apiBasePath}/guests`, { cache: "no-store" });
        const json = (await res.json().catch(() => ({}))) as Partial<InvitationGuestListPayload> & {
          error?: string;
        };
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat daftar tamu.");
        setGuests(json.links ?? []);
        setRsvpBySlug(json.rsvpBySlug ?? {});
        if (json.summary) setSummary(json.summary);
        if (json.shareSummary) setShareSummary(json.shareSummary);
        if (json.meta) setMeta(json.meta);
        setSelectedIds(new Set());
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, "Gagal memuat daftar tamu."));
      } finally {
        if (active) setLoading(false);
      }
    })();

    if (showMessageTab || capabilities.canShareInvitations || capabilities.canEditMessage) {
      (async () => {
        try {
          const res = await fetch(`${apiBasePath}/guest-settings`, { cache: "no-store" });
          if (!res.ok || !active) return;
          const json = (await res.json().catch(() => null)) as InvitationGuestSettingsPayload | null;
          if (!json || !active) return;
          setMessageTemplate(json.messageTemplate || DEFAULT_INVITATION_MESSAGE_TEMPLATE);
          setSettingsSchemaExtended(json.schemaSupportsExtended);
          setRsvpSettings(json.rsvpSettings ?? DEFAULT_INVITATION_RSVP_SETTINGS);
        } catch {
          // Non-fatal; default message template still works client-side.
        }
      })();
    }

    return () => {
      active = false;
    };
  }, [apiBasePath, showMessageTab, capabilities.canShareInvitations, capabilities.canEditMessage]);

  const availableGroups = useMemo(() => {
    const set = new Set<string>();
    for (const g of guests) {
      if (g.category?.trim()) set.add(g.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [guests]);

  const bulkDuplicateInfo = useMemo(() => {
    if (!bulkInput.trim()) return { count: 0, existingMatches: [] as string[], batchDuplicates: [] as string[] };
    const parsed = parseGuestLines(bulkInput);
    const dup = classifyGuestBatchDuplicates(
      parsed.guests.map((g) => g.name),
      guests.map((g) => g.name)
    );
    return { count: parsed.guests.length, ...dup };
  }, [bulkInput, guests]);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      const rsvpStatus = rsvpBySlug[g.slug]?.status ?? "unconfirmed";
      if (rsvpFilter !== "all" && rsvpStatus !== rsvpFilter) return false;
      if (shareFilter !== "all" && g.share_state !== shareFilter) return false;
      if (sideFilter !== "all" && g.side !== sideFilter) return false;
      if (groupFilter !== "all" && (g.category ?? "") !== groupFilter) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        (g.phone ?? "").toLowerCase().includes(q) ||
        (g.category ?? "").toLowerCase().includes(q) ||
        (g.relation ?? "").toLowerCase().includes(q)
      );
    });
  }, [guests, rsvpBySlug, rsvpFilter, shareFilter, sideFilter, groupFilter, search]);

  const allVisibleSelected =
    filteredGuests.length > 0 && filteredGuests.every((g) => selectedIds.has(String(g.id)));

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const g of filteredGuests) next.delete(String(g.id));
      } else {
        for (const g of filteredGuests) next.add(String(g.id));
      }
      return next;
    });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const createGuestsRequest = async (
    payloadGuests: Array<{
      name: string;
      phone?: string | null;
      category?: string | null;
      side?: "groom" | "bride" | null;
      relation?: string | null;
      personal_note?: string | null;
      companion_allowance?: number | null;
    }>,
    duplicateMode: "skip" | "allow_duplicate_name"
  ) => {
    const res = await fetch(`${apiBasePath}/guests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guests: payloadGuests, duplicateMode }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      created?: number;
      skipped?: number;
      error?: string;
    };
    if (!res.ok || !json.ok) {
      throw new Error(json.error || "Gagal menambahkan tamu.");
    }
    return { created: json.created ?? 0, skipped: json.skipped ?? 0 };
  };

  const handleQuickAdd = async (e: React.FormEvent, resetAfter = true) => {
    e.preventDefault();
    if (!capabilities.canWriteGuests || adding) return;
    const cleanName = quickName.replace(/\s+/g, " ").trim();
    if (!cleanName) {
      toast.error("Nama tamu wajib diisi.");
      return;
    }
    let allowance: number | null = null;
    if (quickAllowance.trim()) {
      const n = Number(quickAllowance.trim());
      if (!Number.isInteger(n) || n < 1 || n > 20) {
        toast.error("Kuota tamu harus angka 1–20.");
        return;
      }
      allowance = n;
    }

    setAdding(true);
    try {
      const { created, skipped } = await createGuestsRequest(
        [
          {
            name: cleanName,
            phone: quickPhone.trim() || null,
            category: quickCategory.trim() || null,
            side: quickSide || null,
            companion_allowance: allowance,
          },
        ],
        "allow_duplicate_name"
      );
      if (resetAfter) {
        setQuickName("");
        setQuickPhone("");
        setQuickAllowance("");
      }
      toast.success(
        created > 0
          ? `${cleanName} ditambahkan ke daftar tamu.`
          : `${skipped} tamu dilewati.`
      );
      await loadGuests();
      onGuestsChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menambahkan tamu."));
    } finally {
      setAdding(false);
    }
  };

  const handleBulkAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capabilities.canWriteGuests || adding) return;
    const { guests: parsed, invalid } = parseGuestLines(bulkInput);
    if (invalid.length > 0) {
      toast.error(`Format baris tidak valid: "${invalid[0]}"`);
      return;
    }
    if (parsed.length === 0) {
      toast.error("Masukkan minimal satu nama tamu.");
      return;
    }
    setAdding(true);
    try {
      const { created, skipped } = await createGuestsRequest(
        parsed.map((g) => ({ name: g.name })),
        bulkDuplicateMode
      );
      setBulkInput("");
      toast.success(
        `${created} tamu ditambahkan${skipped > 0 ? ` · ${skipped} duplikat dilewati` : ""}.`
      );
      await loadGuests();
      onGuestsChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menambahkan daftar tamu."));
    } finally {
      setAdding(false);
    }
  };

  const patchGuest = async (patch: {
    id: string | number;
    slug: string;
    name?: string;
    phone?: string | null;
    category?: string | null;
    side?: "groom" | "bride" | null;
    relation?: string | null;
    personal_note?: string | null;
    companion_allowance?: number | null;
    is_featured?: boolean;
    share_state?: GuestShareState;
    attended?: boolean;
  }) => {
    const res = await fetch(`${apiBasePath}/guests`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      throw new Error(json.error || "Gagal menyimpan perubahan tamu.");
    }
    await loadGuests();
    onGuestsChanged?.();
  };

  const handleCopyInvite = async (guest: UnifiedGuestRow) => {
    const url = buildGuestInviteUrl({
      baseUrl: resolveOrigin(),
      invitationSlug: effectiveSlug,
      guestSlug: guest.slug,
      accessToken: guest.access_token,
    });
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(String(guest.id));
      setTimeout(() => setCopiedId((curr) => (curr === String(guest.id) ? null : curr)), 2000);
      toast.success(`Tautan untuk ${guest.name} disalin.`);
      if (capabilities.canShareInvitations && schemaExtended && guest.share_state === "not_shared") {
        void patchGuest({ id: guest.id, slug: guest.slug, share_state: "copied" }).catch(() => undefined);
      }
    } catch {
      toast.error("Tidak dapat menyalin otomatis. Salin tautan dari tombol Buka.");
    }
  };

  const handleOpenWhatsApp = (guest: UnifiedGuestRow) => {
    const inviteUrl = buildGuestInviteUrl({
      baseUrl: resolveOrigin(),
      invitationSlug: effectiveSlug,
      guestSlug: guest.slug,
      accessToken: guest.access_token,
    });
    const message = renderGuestInvitationMessage({
      template: messageTemplate,
      guestName: guest.name,
      coupleDisplay,
      eventDateDisplay,
      inviteUrl,
      relation: guest.relation,
      personalNote: guest.personal_note,
    });
    const waUrl = buildManualWhatsAppUrl({ phone: guest.phone, message });
    const anchor = document.createElement("a");
    anchor.href = waUrl;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.click();
    toast.info("Membuka WhatsApp untuk Anda kirim secara manual.");
  };

  const handleToggleShareState = async (guest: UnifiedGuestRow) => {
    if (!capabilities.canShareInvitations || !schemaExtended) return;
    const nextState: GuestShareState =
      guest.share_state === "marked_shared" ? "not_shared" : "marked_shared";
    try {
      await patchGuest({ id: guest.id, slug: guest.slug, share_state: nextState });
      toast.success(
        nextState === "marked_shared"
          ? `${guest.name} ditandai sudah dibagikan.`
          : `Status berbagi ${guest.name} direset.`
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memperbarui status berbagi."));
    }
  };

  const handleExportCsv = () => {
    if (guests.length === 0) return;
    const csv = buildGuestsExportCsv({
      guests: filteredGuests.length > 0 ? filteredGuests : guests,
      rsvpBySlug,
      invitationSlug: effectiveSlug,
      baseUrl: resolveOrigin(),
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tamu-${effectiveSlug || "undangan"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Daftar tamu berhasil diekspor ke CSV.");
  };

  const handleSaveMessageTemplate = async (nextTemplate: string) => {
    const res = await fetch(`${apiBasePath}/guest-settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageTemplate: nextTemplate }),
    });
    const json = (await res.json().catch(() => ({}))) as Partial<InvitationGuestSettingsPayload> & {
      error?: string;
    };
    if (!res.ok) throw new Error(json.error || "Gagal menyimpan template pesan.");
    if (typeof json.messageTemplate === "string") setMessageTemplate(json.messageTemplate);
    toast.success("Template pesan undangan disimpan.");
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm || deleting || !capabilities.canDeleteGuests) return;
    setDeleting(true);
    try {
      const payload =
        deleteConfirm.kind === "single"
          ? { id: deleteConfirm.guest.id, slug: deleteConfirm.guest.slug }
          : { ids: Array.from(selectedIds) };

      const res = await fetch(`${apiBasePath}/guests`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        deleted?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menghapus tamu.");
      setDeleteConfirm(null);
      toast.success(
        deleteConfirm.kind === "single"
          ? `${deleteConfirm.guest.name} dihapus.`
          : `${json.deleted ?? deleteConfirm.count} tamu dihapus.`
      );
      await loadGuests();
      onGuestsChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal menghapus tamu."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="kn-workspace space-y-6">
      {linkAvailability !== "published" && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 flex items-start gap-2.5 text-xs text-[var(--ws-text-secondary)]"
        >
          <AlertCircle size={15} className="shrink-0 mt-0.5 text-[var(--status-warning)]" aria-hidden="true" />
          <p className="leading-relaxed">
            {linkAvailability === "draft"
              ? "Undangan masih berstatus Draft. Tautan tamu sudah dapat disiapkan sekarang, namun baru dapat dibuka oleh tamu setelah undangan diterbitkan."
              : linkAvailability === "expired"
                ? "Masa aktif undangan telah berakhir. Tautan tamu tetap tersimpan aman dan akan kembali aktif setelah undangan diperpanjang."
                : "Undangan sedang ditangguhkan sementara. Hubungi tim pengelola untuk memulihkan akses tautan tamu."}
          </p>
        </div>
      )}

      {showMessageTab && (capabilities.canEditMessage || capabilities.canShareInvitations) && (
        <div className="flex w-full sm:w-auto sm:inline-flex items-center gap-1 rounded-[12px] bg-[var(--ws-soft)] p-1">
          <button
            type="button"
            onClick={() => setInnerTab("list")}
            className={`flex-1 sm:flex-none justify-center inline-flex items-center gap-2 px-3 sm:px-4 min-h-[44px] sm:min-h-[40px] rounded-[9px] text-sm transition-colors ${
              innerTab === "list"
                ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-medium shadow-[var(--ws-shadow-sm)]"
                : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
            }`}
          >
            <Users size={14} aria-hidden="true" />
            Daftar Tamu ({guests.length})
          </button>
          <button
            type="button"
            onClick={() => setInnerTab("message")}
            className={`flex-1 sm:flex-none justify-center inline-flex items-center gap-2 px-3 sm:px-4 min-h-[44px] sm:min-h-[40px] rounded-[9px] text-sm transition-colors ${
              innerTab === "message"
                ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-medium shadow-[var(--ws-shadow-sm)]"
                : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
            }`}
          >
            <MessageSquareText size={14} aria-hidden="true" />
            Pesan Undangan
          </button>
        </div>
      )}

      {innerTab === "message" ? (
        <GuestMessagePanel
          template={messageTemplate}
          canEdit={capabilities.canEditMessage}
          schemaSupportsExtended={settingsSchemaExtended}
          coupleDisplay={coupleDisplay}
          eventDateDisplay={eventDateDisplay}
          sampleGuestName={guests[0]?.name || "Budi Santoso"}
          sampleInviteUrl={buildGuestInviteUrl({
            baseUrl: resolveOrigin(),
            invitationSlug: effectiveSlug || "undangan",
            guestSlug: guests[0]?.slug || "budi-santoso",
            accessToken: guests[0]?.access_token,
          })}
          onSaveTemplate={handleSaveMessageTemplate}
        />
      ) : (
        <>
          <div className="space-y-2">
            <div className="grid grid-cols-2 lg:grid-cols-5 ws-card overflow-hidden divide-x divide-y lg:divide-y-0 divide-[var(--border-subtle)]">
              <div className="p-4">
                <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Total Tamu</p>
                <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                  {summary.totalGuests}
                </p>
                <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)] mt-0.5">
                  {shareSummary.markedShared} ditandai dibagikan
                </p>
              </div>
              <div className="p-4">
                <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Tautan Dibuka</p>
                <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                  {summary.openedCount}
                </p>
                <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)] mt-0.5">
                  {summary.totalViews} kunjungan terverifikasi
                </p>
              </div>
              <div className="p-4">
                <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">RSVP Hadir</p>
                <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--status-success)] mt-1">
                  {capabilities.canViewRsvp ? summary.attending : "—"}
                </p>
                {capabilities.canViewRsvp && (
                  <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)] mt-0.5">
                    {summary.totalAttendingPeople} estimasi orang
                  </p>
                )}
              </div>
              <div className="p-4">
                <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Belum Konfirmasi</p>
                <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                  {capabilities.canViewRsvp ? summary.unconfirmed : "—"}
                </p>
                {capabilities.canViewRsvp && summary.notAttending > 0 && (
                  <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)] mt-0.5">
                    {summary.notAttending} berhalangan
                  </p>
                )}
              </div>
              <div className="p-4 col-span-2 lg:col-span-1">
                <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Check-in Aktual</p>
                <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                  {shareSummary.attended}
                </p>
                <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)] mt-0.5">
                  {capabilities.canViewRsvp && summary.walkInResponses > 0
                    ? `${summary.walkInResponses} RSVP tanpa tautan`
                    : rsvpSettings.isOpen
                      ? "RSVP dibuka"
                      : "RSVP ditutup"}
                </p>
              </div>
            </div>
          </div>

          {capabilities.canWriteGuests && (
            <div className="ws-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Tambah Tamu</p>
                <div className="flex flex-wrap items-center gap-3 text-xs font-body">
                  <button
                    type="button"
                    onClick={() => setShowBulkAdd((v) => !v)}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
                  >
                    {showBulkAdd ? "Kembali ke Tambah Cepat" : "Tambah Banyak Baris"}
                  </button>
                  {capabilities.canImportExport && (
                    <button
                      type="button"
                      onClick={() => setImportOpen(true)}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
                    >
                      <Upload size={12} aria-hidden="true" />
                      Impor CSV
                    </button>
                  )}
                </div>
              </div>

              {!showBulkAdd ? (
                <form onSubmit={(e) => void handleQuickAdd(e, true)} className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      maxLength={120}
                      value={quickName}
                      onChange={(e) => setQuickName(e.target.value)}
                      placeholder="Nama tamu (mis. Budi Santoso)"
                      className="ws-input !text-base sm:!text-sm flex-1 min-h-[44px]"
                    />
                    <button
                      type="submit"
                      disabled={adding || !quickName.trim()}
                      className="ws-btn-primary px-5 min-h-[44px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                    >
                      <UserPlus size={14} aria-hidden="true" />
                      {adding ? "Menambah..." : "Simpan & Tambah Lagi"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowQuickExtras((v) => !v)}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 font-body text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  >
                    {showQuickExtras ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    Detail opsional (WhatsApp, grup, pihak, kuota)
                  </button>

                  {showQuickExtras && (
                    <div className="grid gap-3 sm:grid-cols-4 pt-1">
                      <input
                        type="tel"
                        maxLength={32}
                        disabled={!schemaExtended}
                        value={quickPhone}
                        onChange={(e) => setQuickPhone(e.target.value)}
                        placeholder="No. WA (0812...)"
                        className="input-editorial min-h-[44px] !text-base sm:!text-sm"
                      />
                      <input
                        type="text"
                        maxLength={60}
                        value={quickCategory}
                        onChange={(e) => setQuickCategory(e.target.value)}
                        placeholder="Grup (VIP / Keluarga)"
                        className="input-editorial min-h-[44px] !text-base sm:!text-sm"
                      />
                      <select
                        value={quickSide}
                        onChange={(e) => setQuickSide(e.target.value as "" | "groom" | "bride")}
                        className="input-editorial min-h-[44px] !text-base sm:!text-sm"
                      >
                        <option value="">Pihak Keluarga</option>
                        <option value="groom">Pihak Pria</option>
                        <option value="bride">Pihak Wanita</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        disabled={!schemaExtended}
                        value={quickAllowance}
                        onChange={(e) => setQuickAllowance(e.target.value)}
                        placeholder="Kuota (1–20)"
                        className="input-editorial min-h-[44px] !text-base sm:!text-sm tabular-nums"
                      />
                    </div>
                  )}
                </form>
              ) : (
                <form onSubmit={(e) => void handleBulkAdd(e)} className="space-y-3">
                  <textarea
                    rows={4}
                    value={bulkInput}
                    onChange={(e) => setBulkInput(e.target.value)}
                    placeholder={"Budi Santoso\nSiti Rahma & Pasangan\nTim Divisi Produk"}
                    className="input-editorial resize-y !text-base sm:!text-sm"
                  />
                  {bulkDuplicateInfo.count > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 font-body text-xs text-[var(--text-secondary)]">
                      <span>
                        {bulkDuplicateInfo.count} baris terbaca
                        {bulkDuplicateInfo.existingMatches.length > 0 ||
                        bulkDuplicateInfo.batchDuplicates.length > 0
                          ? ` · ${
                              bulkDuplicateInfo.existingMatches.length +
                              bulkDuplicateInfo.batchDuplicates.length
                            } nama duplikat terdeteksi`
                          : ""}
                      </span>
                      <select
                        aria-label="Penanganan duplikat"
                        value={bulkDuplicateMode}
                        onChange={(e) =>
                          setBulkDuplicateMode(e.target.value as "skip" | "allow_duplicate_name")
                        }
                        className="w-full sm:w-auto max-w-full min-w-0 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 min-h-[44px] sm:min-h-0 !text-base sm:!text-xs"
                      >
                        <option value="skip">Lewati nama duplikat</option>
                        <option value="allow_duplicate_name">Buat tautan terpisah</option>
                      </select>
                    </div>
                  )}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={adding || !bulkInput.trim()}
                      className="ws-btn-primary px-5 min-h-[44px] inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <UserPlus size={14} aria-hidden="true" />
                      {adding ? "Menambah..." : "Buat Tautan Tamu"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          <div className="ws-card overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-0 w-full sm:w-auto sm:min-w-[200px]">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, nomor WA, grup, atau relasi..."
                    className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 py-2 min-h-[44px] sm:min-h-[42px] font-body !text-base sm:!text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--text-primary)]"
                  />
                </div>
                {availableGroups.length > 0 && (
                  <select
                    aria-label="Filter grup tamu"
                    value={groupFilter}
                    onChange={(e) => setGroupFilter(e.target.value)}
                    className="flex-1 min-w-[140px] max-w-full sm:flex-none sm:w-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 min-h-[44px] sm:min-h-[42px] font-body !text-base sm:!text-xs"
                  >
                    <option value="all">Semua Grup</option>
                    {availableGroups.map((grp) => (
                      <option key={grp} value={grp}>
                        {grp}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Filter pihak keluarga"
                  value={sideFilter}
                  onChange={(e) => setSideFilter(e.target.value as "all" | "groom" | "bride")}
                  className="flex-1 min-w-[140px] max-w-full sm:flex-none sm:w-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 min-h-[44px] sm:min-h-[42px] font-body !text-base sm:!text-xs"
                >
                  <option value="all">Semua Pihak</option>
                  <option value="groom">Pihak Pria</option>
                  <option value="bride">Pihak Wanita</option>
                </select>
                <select
                  aria-label="Filter status berbagi"
                  value={shareFilter}
                  onChange={(e) => setShareFilter(e.target.value as "all" | GuestShareState)}
                  className="flex-1 min-w-[140px] max-w-full sm:flex-none sm:w-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 min-h-[44px] sm:min-h-[42px] font-body !text-base sm:!text-xs"
                >
                  <option value="all">Semua Berbagi</option>
                  <option value="not_shared">Belum dibagikan</option>
                  <option value="copied">Tautan disalin</option>
                  <option value="marked_shared">Ditandai dibagikan</option>
                </select>
                {capabilities.canImportExport && (
                  <button
                    type="button"
                    disabled={guests.length === 0}
                    onClick={handleExportCsv}
                    className="ws-btn-secondary min-h-[44px] sm:min-h-[42px] px-3.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Download size={13} aria-hidden="true" />
                    Ekspor CSV
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void loadGuests()}
                  className="ws-btn-secondary min-h-[44px] sm:min-h-[42px] px-3.5 text-xs inline-flex items-center gap-1.5"
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  Muat Ulang
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {capabilities.canViewRsvp &&
                    (
                      [
                        ["all", "Semua"],
                        ["attending", "Hadir"],
                        ["not_attending", "Tidak Hadir"],
                        ["unconfirmed", "Belum Konfirmasi"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setRsvpFilter(key)}
                        className={`px-3 py-1.5 min-h-[44px] sm:min-h-[36px] font-body text-xs border whitespace-nowrap shrink-0 ${
                          rsvpFilter === key
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                            : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                </div>

                {capabilities.canDeleteGuests && selectedIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm({ kind: "bulk", count: selectedIds.size })}
                    className="inline-flex items-center gap-1.5 border border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-3 py-1.5 min-h-[44px] sm:min-h-[36px] font-body text-xs text-[var(--status-error)]"
                  >
                    <Trash2 size={12} aria-hidden="true" />
                    Hapus {selectedIds.size} Terpilih
                  </button>
                )}
              </div>
            </div>

            {error && (
              <p className="p-5 font-body text-sm text-[var(--status-error)] border-b border-[var(--border-subtle)]">
                {error}
              </p>
            )}

            {loading ? (
              <div className="p-5">
                <LoadingRows rows={4} />
              </div>
            ) : filteredGuests.length === 0 ? (
              <p className="p-10 text-center font-body text-sm text-[var(--text-secondary)]">
                {guests.length === 0
                  ? "Belum ada tamu terdaftar. Tambahkan satu tamu atau impor file CSV di atas."
                  : "Tidak ada tamu yang cocok dengan filter pencarian."}
              </p>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left font-body text-xs">
                    <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                      <tr>
                        {capabilities.canDeleteGuests && (
                          <th className="w-10 px-4 py-3">
                            <input
                              type="checkbox"
                              aria-label="Pilih semua tamu yang tampil"
                              checked={allVisibleSelected}
                              onChange={toggleSelectAll}
                              className="h-4 w-4 accent-[var(--accent)]"
                            />
                          </th>
                        )}
                        <th className="px-4 py-3 font-medium">Tamu</th>
                        <th className="px-4 py-3 font-medium">Berbagi</th>
                        <th className="px-4 py-3 font-medium">Dibuka</th>
                        <th className="px-4 py-3 font-medium">RSVP</th>
                        <th className="px-4 py-3 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredGuests.map((guest) => {
                        const rsvp = rsvpBySlug[guest.slug];
                        const invitePath = buildGuestInviteUrl({
                          baseUrl: "",
                          invitationSlug: effectiveSlug,
                          guestSlug: guest.slug,
                          accessToken: guest.access_token,
                        });
                        const idKey = String(guest.id);
                        return (
                          <tr key={idKey} className="hover:bg-[var(--bg-secondary)]/30">
                            {capabilities.canDeleteGuests && (
                              <td className="px-4 py-3 align-top">
                                <input
                                  type="checkbox"
                                  aria-label={`Pilih ${guest.name}`}
                                  checked={selectedIds.has(idKey)}
                                  onChange={() => toggleSelectOne(idKey)}
                                  className="mt-1 h-4 w-4 accent-[var(--accent)]"
                                />
                              </td>
                            )}
                            <td className="px-4 py-3 align-top">
                              <p className="font-body text-sm font-semibold text-[var(--text-primary)] leading-snug">
                                {guest.name}
                                {guest.is_featured && (
                                  <span className="font-body text-xs font-medium text-[var(--accent-text)] ml-1.5">
                                    · Khusus
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-[var(--text-tertiary)] tabular-nums mt-0.5">
                                {[
                                  guest.phone,
                                  guest.category,
                                  guest.side === "groom"
                                    ? "Pihak Pria"
                                    : guest.side === "bride"
                                      ? "Pihak Wanita"
                                      : null,
                                  guest.relation,
                                  guest.companion_allowance
                                    ? `Kuota ${guest.companion_allowance}`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ") || "Belum ada detail tambahan"}
                              </p>
                            </td>
                            <td className="px-4 py-3 align-top whitespace-nowrap">
                              <button
                                type="button"
                                disabled={!capabilities.canShareInvitations || !schemaExtended}
                                onClick={() => void handleToggleShareState(guest)}
                                className={`inline-flex items-center gap-1 border px-2 py-1 text-xs ${
                                  guest.share_state === "marked_shared"
                                    ? "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]"
                                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                                } disabled:opacity-70`}
                              >
                                {guest.share_state === "marked_shared" && <CheckCircle2 size={11} />}
                                {SHARE_STATE_LABELS[guest.share_state]}
                              </button>
                            </td>
                            <td className="px-4 py-3 align-top tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                              {guest.views > 0 ? `${guest.views}× dibuka` : "Belum dibuka"}
                              {guest.last_viewed_at && (
                                <p className="text-xs text-[var(--text-tertiary)]">
                                  {formatShortDate(guest.last_viewed_at)}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 align-top whitespace-nowrap">
                              {!capabilities.canViewRsvp ? (
                                <span className="text-[var(--text-tertiary)]">—</span>
                              ) : rsvp?.status === "attending" ? (
                                <span className="text-[var(--status-success)] font-medium tabular-nums">
                                  Hadir ({rsvp.guestCount})
                                </span>
                              ) : rsvp?.status === "not_attending" ? (
                                <span className="text-[var(--text-secondary)]">Berhalangan</span>
                              ) : (
                                <span className="text-[var(--text-tertiary)]">Belum Konfirmasi</span>
                              )}
                              {guest.attended_at && (
                                <p className="text-xs text-[var(--status-success)]">Check-in ✓</p>
                              )}
                            </td>
                            <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {capabilities.canShareInvitations && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleCopyInvite(guest)}
                                      className="inline-flex items-center gap-1 border border-[var(--border)] px-2.5 py-1.5 text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                                    >
                                      {copiedId === idKey ? (
                                        <Check size={12} className="text-[var(--status-success)]" />
                                      ) : (
                                        <Copy size={12} />
                                      )}
                                      {copiedId === idKey ? "Disalin" : "Salin"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenWhatsApp(guest)}
                                      title="Kirim manual via WhatsApp"
                                      className="inline-flex items-center gap-1 border border-[var(--border-subtle)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                    >
                                      <MessageCircle size={12} aria-hidden="true" />
                                      WA
                                    </button>
                                  </>
                                )}
                                <Link
                                  href={invitePath}
                                  target="_blank"
                                  aria-label={`Buka undangan ${guest.name}`}
                                  className="inline-flex items-center border border-[var(--border-subtle)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                >
                                  <ExternalLink size={12} aria-hidden="true" />
                                </Link>
                                {(capabilities.canWriteGuests ||
                                  capabilities.canShareInvitations ||
                                  capabilities.canManageAttendance) && (
                                  <button
                                    type="button"
                                    onClick={() => setEditingGuest(guest)}
                                    aria-label={`Edit profil ${guest.name}`}
                                    className="inline-flex items-center border border-[var(--border-subtle)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                  >
                                    <Pencil size={12} aria-hidden="true" />
                                  </button>
                                )}
                                {capabilities.canDeleteGuests && (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirm({ kind: "single", guest })}
                                    aria-label={`Hapus ${guest.name}`}
                                    className="inline-flex items-center border border-[var(--border-subtle)] px-2 py-1.5 text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:border-[var(--status-error)]/40"
                                  >
                                    <Trash2 size={12} aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="md:hidden divide-y divide-[var(--border-subtle)]">
                  {filteredGuests.map((guest) => {
                    const rsvp = rsvpBySlug[guest.slug];
                    const idKey = String(guest.id);
                    const invitePath = buildGuestInviteUrl({
                      baseUrl: "",
                      invitationSlug: effectiveSlug,
                      guestSlug: guest.slug,
                      accessToken: guest.access_token,
                    });
                    return (
                      <article key={idKey} className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-body text-base font-semibold text-[var(--text-primary)] leading-snug break-words">
                              {guest.name}
                            </p>
                            <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums mt-0.5 break-words">
                              {SHARE_STATE_LABELS[guest.share_state]} ·{" "}
                              {guest.views > 0 ? `${guest.views}× dibuka` : "Belum dibuka"}
                              {capabilities.canViewRsvp && (
                                <>
                                  {" · "}
                                  <span
                                    className={
                                      rsvp?.status === "attending"
                                        ? "text-[var(--status-success)] font-medium"
                                        : ""
                                    }
                                  >
                                    {rsvp?.status === "attending"
                                      ? `Hadir (${rsvp.guestCount})`
                                      : rsvp?.status === "not_attending"
                                        ? "Berhalangan"
                                        : "Belum RSVP"}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                          {capabilities.canDeleteGuests && (
                            <input
                              type="checkbox"
                              aria-label={`Pilih ${guest.name}`}
                              checked={selectedIds.has(idKey)}
                              onChange={() => toggleSelectOne(idKey)}
                              className="h-5 w-5 accent-[var(--accent)] mt-1 shrink-0"
                            />
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {capabilities.canShareInvitations && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleCopyInvite(guest)}
                                className="flex-1 min-w-[110px] min-h-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] font-body text-xs text-[var(--text-primary)] whitespace-nowrap"
                              >
                                <Copy size={13} aria-hidden="true" />
                                {copiedId === idKey ? "Disalin" : "Salin Link"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenWhatsApp(guest)}
                                className="flex-1 min-w-[110px] min-h-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 border border-[var(--border-subtle)] font-body text-xs text-[var(--text-secondary)] whitespace-nowrap"
                              >
                                <MessageCircle size={13} aria-hidden="true" />
                                WhatsApp
                              </button>
                            </>
                          )}
                          <Link
                            href={invitePath}
                            target="_blank"
                            className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                            aria-label={`Buka undangan ${guest.name}`}
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                          </Link>
                          {(capabilities.canWriteGuests ||
                            capabilities.canShareInvitations ||
                            capabilities.canManageAttendance) && (
                            <button
                              type="button"
                              onClick={() => setEditingGuest(guest)}
                              className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                              aria-label={`Edit profil ${guest.name}`}
                            >
                              <Pencil size={14} aria-hidden="true" />
                            </button>
                          )}
                          {capabilities.canDeleteGuests && (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm({ kind: "single", guest })}
                              className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center border border-[var(--border-subtle)] text-[var(--text-tertiary)]"
                              aria-label={`Hapus ${guest.name}`}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </>
      )}

      <GuestImportModal
        open={importOpen}
        existingNames={guests.map((g) => g.name)}
        onClose={() => setImportOpen(false)}
        onImport={async (rows, mode) => {
          const { created, skipped } = await createGuestsRequest(rows, mode);
          toast.success(
            `${created} tamu berhasil diimpor${skipped > 0 ? ` · ${skipped} duplikat dilewati` : ""}.`
          );
          await loadGuests();
          onGuestsChanged?.();
        }}
      />

      <GuestDetailDrawer
        key={editingGuest ? `${editingGuest.id}-${editingGuest.updated_at ?? ""}` : "closed"}
        guest={editingGuest}
        canWrite={capabilities.canWriteGuests}
        canShare={capabilities.canShareInvitations}
        canManageAttendance={capabilities.canManageAttendance}
        schemaSupportsExtended={schemaExtended}
        onClose={() => setEditingGuest(null)}
        onSave={async (patch) => {
          await patchGuest(patch);
          toast.success("Detail tamu diperbarui.");
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title={
          deleteConfirm?.kind === "single"
            ? `Hapus tamu ${deleteConfirm.guest.name}?`
            : `Hapus ${deleteConfirm?.count ?? 0} tamu terpilih?`
        }
        description="Tautan undangan tamu yang dihapus tidak akan lagi dikenali sebagai tamu khusus."
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        destructive
        busy={deleting}
        onCancel={() => {
          if (!deleting) setDeleteConfirm(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </section>
  );
}
