"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  MessageSquareHeart,
  MonitorPlay,
  Pin,
  Search,
  Trash2,
  Users,
  CalendarCheck2,
  BarChart3,
  ListOrdered,
  QrCode,
} from "lucide-react";
import { getErrorMessage } from "@/src/lib/errors";
import { escapeCsvField } from "@/src/modules/guests/csv";
import {
  DEFAULT_INVITATION_RSVP_SETTINGS,
  type GuestWorkspaceCapabilities,
  type InvitationGuestSettingsPayload,
  type InvitationRsvpSettings,
} from "@/src/modules/guests/types";
import type { DashboardInvitationDetail } from "@/src/modules/invitations/supabase-repository";
import { ConfirmDialog, InlineFeedback, LoadingRows } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { UnifiedGuestWorkspace } from "@/src/components/guests/UnifiedGuestWorkspace";
import { GuestRsvpSettingsCard } from "@/src/components/guests/GuestRsvpSettingsCard";
import { InvitationRundownTab } from "./InvitationRundownTab";
import { InvitationAnalyticsTab } from "./InvitationAnalyticsTab";
import { PhotoboothQrModal } from "@/src/components/photobooth/PhotoboothQrModal";

type OpsTab = "guests" | "rsvp" | "wishes" | "photos" | "rundown" | "analytics";

type DeleteConfirmTarget =
  | { kind: "rsvp"; id: string | number; label: string }
  | { kind: "wish"; id: string | number; label: string }
  | { kind: "photo"; id: string; label: string };

interface RsvpRow {
  id: number | string;
  name: string;
  attendance: "attending" | "not_attending" | string;
  guest_count: number | null;
  message: string | null;
  created_at: string;
}

interface RsvpStats {
  total: number;
  attending: number;
  notAttending: number;
  totalGuests: number;
}

interface WishRow {
  id: number | string;
  name: string;
  message: string;
  created_at: string;
  status: string;
  is_pinned: boolean;
}

interface PhotoRow {
  id: string;
  guest_name: string | null;
  storage_path: string;
  publicUrl?: string;
  status: string;
  created_at: string;
}

interface InvitationOperationsPanelProps {
  invitationId: string;
  invitationSlug: string;
  role: DashboardInvitationDetail["role"];
  photoBoothEntitled?: boolean;
  photoWallEntitled?: boolean;
  isResellerWorkspace?: boolean;
  coupleNames?: string;
  displayDate?: string;
  templateId?: string;
  templateVersion?: string;
  invitationStatus?: string;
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

export function InvitationOperationsPanel({
  invitationId,
  invitationSlug,
  role,
  photoBoothEntitled = true,
  photoWallEntitled = true,
  isResellerWorkspace = false,
  coupleNames,
  displayDate,
  templateId,
  templateVersion,
  invitationStatus,
}: InvitationOperationsPanelProps) {
  const toast = useToast();
  const canEdit = role === "owner" || role === "editor";
  const canModerate = role === "owner" || role === "editor" || role === "moderator";

  const [tab, setTab] = useState<OpsTab>("guests");
  const [deleteTarget, setDeleteTarget] = useState<DeleteConfirmTarget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  // RSVP state
  const [rsvpStats, setRsvpStats] = useState<RsvpStats>({
    total: 0,
    attending: 0,
    notAttending: 0,
    totalGuests: 0,
  });
  const [rsvps, setRsvps] = useState<RsvpRow[]>([]);
  const [rsvpLoading, setRsvpLoading] = useState(false);
  const [rsvpLoaded, setRsvpLoaded] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvpFilter, setRsvpFilter] = useState<"all" | "attending" | "not_attending">("all");
  const [rsvpSearch, setRsvpSearch] = useState("");
  const [rsvpSettings, setRsvpSettings] = useState<InvitationRsvpSettings>(
    DEFAULT_INVITATION_RSVP_SETTINGS
  );
  const [rsvpSettingsSchemaExtended, setRsvpSettingsSchemaExtended] = useState(true);
  const [rsvpSettingsLoaded, setRsvpSettingsLoaded] = useState(false);

  // Wishes state
  const [wishes, setWishes] = useState<WishRow[]>([]);
  const [wishesLoading, setWishesLoading] = useState(false);
  const [wishesLoaded, setWishesLoaded] = useState(false);
  const [wishesError, setWishesError] = useState<string | null>(null);
  const [wishFilter, setWishFilter] = useState<"all" | "approved" | "pinned" | "hidden">("all");
  const [wishSearch, setWishSearch] = useState("");

  // Photos state
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [photosLoaded, setPhotosLoaded] = useState(false);
  const [photosError, setPhotosError] = useState<string | null>(null);
  const [photoFilter, setPhotoFilter] = useState<"all" | "approved" | "hidden">("all");

  const guestCapabilities = useMemo<GuestWorkspaceCapabilities>(
    () => ({
      canViewGuests: true,
      canWriteGuests: canEdit,
      canDeleteGuests: canEdit,
      canImportExport: canEdit,
      canShareInvitations: true,
      canViewRsvp: true,
      canDeleteRsvp: canEdit,
      canEditMessage: canEdit,
      canEditRsvpSettings: canEdit,
      canManageAttendance: canEdit,
    }),
    [canEdit]
  );

  const loadRsvpSettings = useCallback(async () => {
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/guest-settings`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json().catch(() => ({}))) as Partial<InvitationGuestSettingsPayload>;
      if (json.rsvpSettings) setRsvpSettings(json.rsvpSettings);
      if (typeof json.schemaSupportsExtended === "boolean") {
        setRsvpSettingsSchemaExtended(json.schemaSupportsExtended);
      }
      setRsvpSettingsLoaded(true);
    } catch {
      // Non-blocking: RSVP list remains accessible even if settings fetch fails.
    }
  }, [invitationId]);

  const handleSaveRsvpSettings = useCallback(
    async (next: Partial<InvitationRsvpSettings>) => {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/guest-settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rsvpSettings: next }),
      });
      const json = (await res.json().catch(() => ({}))) as Partial<InvitationGuestSettingsPayload> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan pengaturan RSVP.");
      }
      if (json.rsvpSettings) setRsvpSettings(json.rsvpSettings);
      toast.success("Pengaturan RSVP berhasil disimpan.");
    },
    [invitationId, toast]
  );

  const loadRsvp = useCallback(async () => {
    setRsvpLoading(true);
    setRsvpError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/rsvp`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        stats?: RsvpStats;
        responses?: RsvpRow[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memuat data RSVP.");
      setRsvpStats(
        json.stats ?? { total: 0, attending: 0, notAttending: 0, totalGuests: 0 }
      );
      setRsvps(json.responses ?? []);
      setRsvpLoaded(true);
    } catch (err) {
      setRsvpError(getErrorMessage(err, "Gagal memuat data RSVP."));
    } finally {
      setRsvpLoading(false);
    }
  }, [invitationId]);

  const loadWishes = useCallback(async () => {
    setWishesLoading(true);
    setWishesError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/wishes`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        wishes?: WishRow[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memuat ucapan.");
      setWishes(json.wishes ?? []);
      setWishesLoaded(true);
    } catch (err) {
      setWishesError(getErrorMessage(err, "Gagal memuat ucapan."));
    } finally {
      setWishesLoading(false);
    }
  }, [invitationId]);

  const loadPhotos = useCallback(async () => {
    setPhotosLoading(true);
    setPhotosError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/photos`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        photos?: PhotoRow[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memuat galeri PhotoBooth.");
      setPhotos(json.photos ?? []);
      setPhotosLoaded(true);
    } catch (err) {
      setPhotosError(getErrorMessage(err, "Gagal memuat galeri PhotoBooth."));
    } finally {
      setPhotosLoading(false);
    }
  }, [invitationId]);

  const handleSelectTab = (nextTab: OpsTab) => {
    setTab(nextTab);
    if (nextTab === "rsvp") {
      if (!rsvpLoaded && !rsvpLoading) void loadRsvp();
      if (!rsvpSettingsLoaded) void loadRsvpSettings();
    }
    if (nextTab === "wishes" && !wishesLoaded && !wishesLoading) void loadWishes();
    if (nextTab === "photos" && !photosLoaded && !photosLoading) void loadPhotos();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === "rsvp") {
        if (!canEdit) return;
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/rsvp`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rsvpId: deleteTarget.id }),
        });
        const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menghapus RSVP.");
        setDeleteTarget(null);
        toast.success(`RSVP ${deleteTarget.label} dihapus.`);
        await loadRsvp();
      } else if (deleteTarget.kind === "wish") {
        if (!canModerate) return;
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/wishes`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wishId: deleteTarget.id }),
        });
        const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menghapus ucapan.");
        setWishes((prev) => prev.filter((w) => w.id !== deleteTarget.id));
        setDeleteTarget(null);
        toast.success(`Ucapan dari ${deleteTarget.label} dihapus.`);
      } else {
        if (!canModerate) return;
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/photos`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoId: deleteTarget.id }),
        });
        const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menghapus foto.");
        setPhotos((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        setDeleteTarget(null);
        toast.success("Foto PhotoBooth dihapus.");
      }
    } catch (err) {
      const errMsg = getErrorMessage(err, "Gagal menghapus data.");
      if (deleteTarget.kind === "rsvp") setRsvpError(errMsg);
      else if (deleteTarget.kind === "wish") setWishesError(errMsg);
      else setPhotosError(errMsg);
      toast.error(errMsg);
    } finally {
      setDeleting(false);
    }
  };

  // Wish Actions
  const handleUpdateWish = async (
    wishId: string | number,
    patch: { status?: "approved" | "hidden"; is_pinned?: boolean }
  ) => {
    if (!canModerate) return;
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/wishes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId, ...patch }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal memperbarui ucapan.");
      setWishes((prev) =>
        prev.map((w) =>
          w.id === wishId
            ? {
                ...w,
                status: patch.status ?? w.status,
                is_pinned: patch.is_pinned ?? w.is_pinned,
              }
            : w
        )
      );
      toast.success(
        patch.status === "hidden"
          ? "Ucapan disembunyikan."
          : patch.status === "approved"
            ? "Ucapan ditampilkan."
            : patch.is_pinned
              ? "Ucapan disematkan."
              : "Sematan ucapan dilepas."
      );
    } catch (err) {
      const errMsg = getErrorMessage(err, "Gagal memperbarui ucapan.");
      setWishesError(errMsg);
      toast.error(errMsg);
    }
  };

  // Photo Actions
  const handleUpdatePhotoStatus = async (photoId: string, status: "approved" | "hidden") => {
    if (!canModerate) return;
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/photos`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId, status }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal memperbarui foto.");
      setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, status } : p)));
      toast.success(status === "approved" ? "Foto ditampilkan di wall." : "Foto disembunyikan.");
    } catch (err) {
      const errMsg = getErrorMessage(err, "Gagal memperbarui status foto.");
      setPhotosError(errMsg);
      toast.error(errMsg);
    }
  };

  // Derived filters
  const filteredRsvps = useMemo(() => {
    const q = rsvpSearch.trim().toLowerCase();
    return rsvps.filter((r) => {
      if (rsvpFilter === "attending" && r.attendance !== "attending") return false;
      if (rsvpFilter === "not_attending" && r.attendance === "attending") return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.message ?? "").toLowerCase().includes(q)
      );
    });
  }, [rsvps, rsvpFilter, rsvpSearch]);

  const filteredWishes = useMemo(() => {
    const q = wishSearch.trim().toLowerCase();
    return wishes.filter((w) => {
      if (wishFilter === "approved" && w.status !== "approved") return false;
      if (wishFilter === "hidden" && w.status !== "hidden") return false;
      if (wishFilter === "pinned" && !w.is_pinned) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.message.toLowerCase().includes(q)
      );
    });
  }, [wishes, wishFilter, wishSearch]);

  const filteredPhotos = useMemo(() => {
    return photos.filter((p) => {
      if (photoFilter === "approved" && p.status !== "approved") return false;
      if (photoFilter === "hidden" && p.status === "approved") return false;
      return true;
    });
  }, [photos, photoFilter]);

  const photoCounts = useMemo(() => {
    const approved = photos.filter((p) => p.status === "approved").length;
    return { total: photos.length, approved, hidden: photos.length - approved };
  }, [photos]);

  return (
    <div className="kn-workspace space-y-4 sm:space-y-6">
      <nav
        aria-label="Operasional undangan"
        className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] pb-2.5 sm:pb-3.5"
      >
        {(
          [
            ["guests", "Tamu & Undangan", Users],
            ["rsvp", "Kehadiran (RSVP)", CalendarCheck2],
            ["wishes", "Ucapan & Doa", MessageSquareHeart],
            ["photos", "PhotoBooth & Wall", Camera],
            ["rundown", "Rundown", ListOrdered],
            ["analytics", "Analitik", BarChart3],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => handleSelectTab(key)}
            className={`inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 min-h-[40px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-[10px] font-body text-xs font-medium border transition-colors ${
              tab === key
                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border)]"
            }`}
          >
            <Icon size={14} strokeWidth={1.7} />
            {label}
          </button>
        ))}
      </nav>

      {tab === "guests" && (
        <UnifiedGuestWorkspace
          apiBasePath={`/api/dashboard/invitations/${invitationId}`}
          invitationSlug={invitationSlug}
          capabilities={guestCapabilities}
          onGuestsChanged={() => {
            if (rsvpLoaded) void loadRsvp();
          }}
        />
      )}

      {tab === "rsvp" && (
        <section className="space-y-6">
          <GuestRsvpSettingsCard
            key={`${rsvpSettings.isOpen}-${rsvpSettings.allowChanges}-${rsvpSettings.deadlineDate ?? ""}-${rsvpSettings.maxGuestsPerResponse}-${rsvpSettings.deadlineNote}`}
            settings={rsvpSettings}
            canEdit={canEdit}
            schemaSupportsExtended={rsvpSettingsSchemaExtended}
            onSave={handleSaveRsvpSettings}
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 ws-card overflow-hidden divide-x divide-y sm:divide-y-0 divide-[var(--border-subtle)]">
            <div className="p-4 sm:p-5">
              <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Total Respons</p>
              <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                {rsvpStats.total}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Akan Hadir</p>
              <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--status-success)] mt-1">
                {rsvpStats.attending}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Berhalangan</p>
              <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-secondary)] mt-1">
                {rsvpStats.notAttending}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Estimasi Tamu</p>
              <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                {rsvpStats.totalGuests}
              </p>
            </div>
          </div>

          <div className="ws-card overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ["all", "Semua"],
                    ["attending", "Hadir"],
                    ["not_attending", "Berhalangan"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRsvpFilter(key)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg font-body text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                      rsvpFilter === key
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px] sm:max-w-xs">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                  />
                  <input
                    type="search"
                    value={rsvpSearch}
                    onChange={(e) => setRsvpSearch(e.target.value)}
                    placeholder="Cari nama atau pesan..."
                    className="w-full min-h-[44px] rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 py-2 font-body !text-base sm:!text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
                  />
                </div>
                {canEdit && rsvps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const headers = ["Nama", "Status", "Jumlah Tamu", "Pesan", "Waktu"];
                      const rows = rsvps.map((r) => [
                        escapeCsvField(r.name),
                        escapeCsvField(r.attendance === "attending" ? "Hadir" : "Berhalangan"),
                        escapeCsvField(r.attendance === "attending" ? (r.guest_count ?? 1) : 0),
                        escapeCsvField(r.message ?? ""),
                        escapeCsvField(r.created_at),
                      ]);
                      const csv = `\uFEFF${[headers.map(escapeCsvField).join(","), ...rows.map((row) => row.join(","))].join("\r\n")}`;
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `rsvp-${invitationSlug}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success("Rekap RSVP berhasil diunduh sebagai CSV.");
                    }}
                    className="ws-btn-secondary min-h-[44px] sm:min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0"
                  >
                    <Download size={13} />
                    Ekspor CSV
                  </button>
                )}
              </div>
            </div>

            {rsvpError && (
              <p className="p-5 font-body text-sm text-[var(--status-error)] border-b border-[var(--border-subtle)]">
                {rsvpError}
              </p>
            )}

            {rsvpLoading ? (
              <div className="p-4 sm:p-5">
                <LoadingRows rows={4} />
              </div>
            ) : filteredRsvps.length === 0 ? (
              <p className="p-10 text-center font-body text-sm text-[var(--text-secondary)]">
                {rsvps.length === 0
                  ? "Belum ada konfirmasi RSVP yang masuk untuk undangan ini."
                  : "Tidak ada data RSVP sesuai filter."}
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredRsvps.map((row) => {
                  const attending = row.attendance === "attending";
                  return (
                    <div
                      key={row.id}
                      className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="font-body text-base font-semibold text-[var(--text-primary)]">
                          {row.name}
                        </p>
                        <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
                          <span className={attending ? "text-[var(--status-success)] font-medium" : ""}>
                            {attending ? "Hadir" : "Berhalangan"}
                          </span>
                          {attending ? ` · ${row.guest_count ?? 1} tamu` : ""}
                          {` · ${formatShortDate(row.created_at)}`}
                        </p>
                        {row.message && (
                          <p className="font-body text-sm text-[var(--text-secondary)] pt-1">
                            {row.message}
                          </p>
                        )}
                      </div>

                      {canEdit && (
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: "rsvp",
                                id: row.id,
                                label: row.name,
                              })
                            }
                            aria-label={`Hapus RSVP ${row.name}`}
                            className="whitespace-nowrap shrink-0 rounded-lg border border-[var(--border-subtle)] min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center font-body text-xs text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:border-[var(--status-error)]/40"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "wishes" && (
        <section className="space-y-6">
          <div className="ws-card overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ["all", `Semua (${wishes.length})`],
                    ["approved", "Tampil"],
                    ["pinned", "Disematkan"],
                    ["hidden", "Tersembunyi"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setWishFilter(key)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg font-body text-xs font-medium tabular-nums border whitespace-nowrap shrink-0 transition-colors ${
                      wishFilter === key
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px] sm:max-w-xs">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                />
                <input
                  type="search"
                  value={wishSearch}
                  onChange={(e) => setWishSearch(e.target.value)}
                  placeholder="Cari pengirim atau isi ucapan..."
                  className="w-full min-h-[44px] rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 py-2 font-body !text-base sm:!text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
                />
              </div>
            </div>

            {wishesError && (
              <p className="p-5 font-body text-sm text-[var(--status-error)] border-b border-[var(--border-subtle)]">
                {wishesError}
              </p>
            )}

            {wishesLoading ? (
              <div className="p-4 sm:p-5">
                <LoadingRows rows={4} />
              </div>
            ) : filteredWishes.length === 0 ? (
              <p className="p-10 text-center font-body text-sm text-[var(--text-secondary)]">
                {wishes.length === 0
                  ? "Belum ada ucapan yang masuk untuk undangan ini."
                  : "Tidak ada ucapan yang sesuai dengan filter."}
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredWishes.map((wish) => {
                  const isHidden = wish.status === "hidden";
                  return (
                    <div
                      key={wish.id}
                      className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <p className="font-body text-base font-semibold text-[var(--text-primary)]">
                          {wish.name}
                        </p>
                        <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
                          <span
                            className={
                              isHidden
                                ? "text-[var(--status-warning)]"
                                : "text-[var(--status-success)]"
                            }
                          >
                            {isHidden ? "Tersembunyi" : "Tampil"}
                          </span>
                          {wish.is_pinned ? " · Disematkan" : ""}
                          {` · ${formatShortDate(wish.created_at)}`}
                        </p>
                        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                          {wish.message}
                        </p>
                      </div>

                      {canModerate && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateWish(wish.id, {
                                status: isHidden ? "approved" : "hidden",
                              })
                            }
                            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-[var(--border-subtle)] min-h-[44px] sm:min-h-[36px] px-3 py-1.5 font-body text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border)]"
                          >
                            {isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
                            {isHidden ? "Tampilkan" : "Sembunyikan"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateWish(wish.id, { is_pinned: !wish.is_pinned })
                            }
                            className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border min-h-[44px] sm:min-h-[36px] px-3 py-1.5 font-body text-xs font-medium transition-colors ${
                              wish.is_pinned
                                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                                : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                            }`}
                          >
                            <Pin size={12} />
                            {wish.is_pinned ? "Lepas Sematan" : "Sematkan"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: "wish",
                                id: wish.id,
                                label: wish.name,
                              })
                            }
                            aria-label={`Hapus ucapan ${wish.name}`}
                            className="whitespace-nowrap shrink-0 rounded-lg border border-[var(--border-subtle)] min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center font-body text-xs text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:border-[var(--status-error)]/40"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "photos" && (
        <section className="space-y-6">
          <div className="ws-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-body text-xs font-semibold text-[var(--accent-text)]">Layar Kiosk &amp; PhotoWall Khusus Undangan Ini</p>
              <p className="font-body text-xs text-[var(--text-secondary)] tabular-nums">
                {photoCounts.total} foto · {photoCounts.approved} tampil · {photoCounts.hidden} tersembunyi
              </p>
              <p className="font-body text-xs text-[var(--text-tertiary)]">
                PhotoBooth: {photoBoothEntitled ? "Aktif" : "Belum aktif"} · PhotoWall:{" "}
                {photoWallEntitled ? "Aktif" : "Belum aktif"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {photoBoothEntitled ? (
                <>
                  <button
                    type="button"
                    onClick={() => setQrModalOpen(true)}
                    className="ws-btn-secondary min-h-[44px] sm:min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0"
                  >
                    <QrCode size={13} />
                    QR PhotoBooth
                  </button>
                  <Link
                    href={`/i/${invitationSlug}/booth`}
                    target="_blank"
                    className="ws-btn-secondary min-h-[44px] sm:min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0"
                  >
                    <Camera size={13} />
                    Buka PhotoBooth
                    <ExternalLink size={11} />
                  </Link>
                </>
              ) : null}
              {photoWallEntitled ? (
                <Link
                  href={`/i/${invitationSlug}/wall`}
                  target="_blank"
                  className="ws-btn-primary min-h-[44px] sm:min-h-[40px] px-4 inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0"
                >
                  <MonitorPlay size={13} />
                  Buka Live PhotoWall
                  <ExternalLink size={11} />
                </Link>
              ) : null}
              {(!photoBoothEntitled || !photoWallEntitled) && (
                <Link
                  href={`/dashboard/${encodeURIComponent(invitationId)}/publish?addon=photobooth`}
                  className="ws-btn-secondary min-h-[44px] sm:min-h-[40px] px-3.5 inline-flex items-center text-xs whitespace-nowrap shrink-0"
                >
                  {isResellerWorkspace
                    ? "Aktifkan dengan Poin"
                    : "Atur Layanan Tambahan"}
                </Link>
              )}
            </div>
          </div>

          {(!photoBoothEntitled || !photoWallEntitled) && (
            <InlineFeedback
              kind="info"
              message={
                isResellerWorkspace
                  ? "PhotoBooth dan PhotoWall merupakan layanan tambahan terpisah yang dapat diaktifkan langsung di halaman publikasi undangan ini menggunakan saldo poin reseller yang sama. Undangan lama yang sudah memiliki akses tetap aktif tanpa pengurangan poin."
                  : "PhotoBooth dan PhotoWall tersedia sebagai layanan tambahan opsional di halaman publikasi undangan ini dan mengikuti masa aktif undangan. Pelanggan lama yang sudah memiliki akses tetap dapat menggunakannya."
              }
            />
          )}

          <div className="ws-card overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ["all", "Semua Foto"],
                    ["approved", "Tampil di Wall"],
                    ["hidden", "Tersembunyi"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPhotoFilter(key)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg font-body text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                      photoFilter === key
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void loadPhotos()}
                className="ws-btn-secondary min-h-[44px] sm:min-h-[36px] px-3.5 text-xs whitespace-nowrap shrink-0"
              >
                Muat Ulang
              </button>
            </div>

            {photosError && (
              <p className="p-5 font-body text-sm text-[var(--status-error)] border-b border-[var(--border-subtle)]">
                {photosError}
              </p>
            )}

            {photosLoading ? (
              <div className="p-4 sm:p-5">
                <LoadingRows rows={4} />
              </div>
            ) : filteredPhotos.length === 0 ? (
              <p className="p-10 text-center font-body text-sm text-[var(--text-secondary)]">
                {photos.length === 0
                  ? "Belum ada foto dari tamu. Bagikan tautan PhotoBooth saat acara berlangsung."
                  : "Tidak ada foto pada filter ini."}
              </p>
            ) : (
              <div className="p-3 sm:p-5 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {filteredPhotos.map((photo) => {
                  const isApproved = photo.status === "approved";
                  return (
                    <article
                      key={photo.id}
                      className="ws-card-soft overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[3/4] bg-[var(--bg-secondary)] overflow-hidden flex items-center justify-center">
                        {photo.publicUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={photo.publicUrl}
                            alt={`Foto oleh ${photo.guest_name || "Tamu"}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="font-body text-xs text-[var(--text-tertiary)] px-4 text-center">
                            Pratinjau tidak tersedia
                          </span>
                        )}
                      </div>
                      <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="font-body text-sm font-semibold text-[var(--text-primary)] truncate">
                            {photo.guest_name || "Tamu Undangan"}
                          </p>
                          <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
                            <span
                              className={
                                isApproved
                                  ? "text-[var(--status-success)]"
                                  : "text-[var(--status-warning)]"
                              }
                            >
                              {isApproved ? "Tampil" : "Tersembunyi"}
                            </span>
                            {` · ${formatShortDate(photo.created_at)}`}
                          </p>
                        </div>

                        {canModerate && (
                          <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                            <button
                              type="button"
                              onClick={() =>
                                void handleUpdatePhotoStatus(
                                  photo.id,
                                  isApproved ? "hidden" : "approved"
                                )
                              }
                              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-[var(--border-subtle)] min-h-[44px] sm:min-h-[34px] px-2.5 py-1 font-body text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              {isApproved ? <EyeOff size={12} /> : <Eye size={12} />}
                              <span className="hidden sm:inline">{isApproved ? "Sembunyikan" : "Tampilkan"}</span>
                              <span className="sm:hidden">{isApproved ? "Tutup" : "Tampil"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  kind: "photo",
                                  id: photo.id,
                                  label: photo.guest_name || "foto PhotoBooth",
                                })
                              }
                              aria-label="Hapus foto"
                              className="whitespace-nowrap shrink-0 rounded-lg border border-[var(--border-subtle)] min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center font-body text-xs text-[var(--text-tertiary)] hover:text-[var(--status-error)]"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "rundown" && (
        <InvitationRundownTab invitationId={invitationId} canEdit={canEdit} />
      )}

      {tab === "analytics" && (
        <InvitationAnalyticsTab invitationId={invitationId} />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === "rsvp"
            ? `Hapus konfirmasi RSVP ${deleteTarget.label}?`
            : deleteTarget?.kind === "wish"
              ? `Hapus ucapan dari ${deleteTarget.label}?`
              : "Hapus foto PhotoBooth ini?"
        }
        description="Data yang dihapus tidak dapat dikembalikan."
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        destructive
        busy={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />

      <PhotoboothQrModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        invitationSlug={invitationSlug}
        coupleNames={coupleNames}
        displayDate={displayDate}
        templateId={templateId}
        templateVersion={templateVersion}
        invitationStatus={invitationStatus}
      />
    </div>
  );
}
