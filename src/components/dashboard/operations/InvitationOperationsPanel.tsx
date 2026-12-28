"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  MessageSquareHeart,
  MonitorPlay,
  Pencil,
  Pin,
  Search,
  Trash2,
  UserPlus,
  Users,
  CalendarCheck2,
  BarChart3,
  ListOrdered,
} from "lucide-react";
import { parseGuestLines } from "@/src/lib/guest-input";
import { buildGuestSegment } from "@/src/lib/guest-token";
import type {
  GuestAttendanceSummary,
  GuestRsvpMatch,
  GuestRsvpStatus,
} from "@/src/lib/guest-management";
import { getErrorMessage } from "@/src/lib/errors";
import type { DashboardInvitationDetail } from "@/src/modules/invitations/supabase-repository";
import { ConfirmDialog, InlineFeedback, LoadingRows } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { InvitationRundownTab } from "./InvitationRundownTab";
import { InvitationAnalyticsTab } from "./InvitationAnalyticsTab";

type OpsTab = "guests" | "rsvp" | "wishes" | "photos" | "rundown" | "analytics";

type DeleteConfirmTarget =
  | { kind: "guest"; slug: string; label: string }
  | { kind: "rsvp"; id: string | number; label: string }
  | { kind: "wish"; id: string | number; label: string }
  | { kind: "photo"; id: string; label: string };

interface GuestRow {
  id?: string;
  slug: string;
  name: string;
  views: number;
  first_viewed_at: string | null;
  last_viewed_at: string | null;
  created_at: string;
  relation: string | null;
  personal_note: string | null;
  is_featured: boolean;
  category: string | null;
  side: "groom" | "bride" | null;
  access_token: string | null;
  qr_token: string | null;
}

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
}: InvitationOperationsPanelProps) {
  const toast = useToast();
  const canEdit = role === "owner" || role === "editor";
  const canModerate = role === "owner" || role === "editor" || role === "moderator";

  const [tab, setTab] = useState<OpsTab>("guests");
  const [deleteTarget, setDeleteTarget] = useState<DeleteConfirmTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Guests state
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [guestRsvpBySlug, setGuestRsvpBySlug] = useState<Record<string, GuestRsvpMatch>>({});
  const [guestSummary, setGuestSummary] = useState<GuestAttendanceSummary>({
    totalGuests: 0,
    openedCount: 0,
    totalViews: 0,
    attending: 0,
    notAttending: 0,
    unconfirmed: 0,
    totalAttendingPeople: 0,
    walkInResponses: 0,
  });
  const [guestsLoading, setGuestsLoading] = useState(true);
  const [guestsError, setGuestsError] = useState<string | null>(null);
  const [guestSearch, setGuestSearch] = useState("");
  const [guestRsvpFilter, setGuestRsvpFilter] = useState<"all" | GuestRsvpStatus>("all");
  const [guestSideFilter, setGuestSideFilter] = useState<"all" | "groom" | "bride">("all");
  const [bulkInput, setBulkInput] = useState("");
  const [addingGuests, setAddingGuests] = useState(false);
  const [guestFeedback, setGuestFeedback] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [editingGuestSlug, setEditingGuestSlug] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRelation, setEditRelation] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editSide, setEditSide] = useState<"" | "groom" | "bride">("");
  const [editFeatured, setEditFeatured] = useState(false);
  const [savingGuestEdit, setSavingGuestEdit] = useState(false);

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

  const loadGuests = useCallback(async () => {
    setGuestsLoading(true);
    setGuestsError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/guests`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        links?: GuestRow[];
        rsvpBySlug?: Record<string, GuestRsvpMatch>;
        summary?: GuestAttendanceSummary;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memuat daftar tamu.");
      setGuests(json.links ?? []);
      setGuestRsvpBySlug(json.rsvpBySlug ?? {});
      if (json.summary) {
        setGuestSummary(json.summary);
      }
    } catch (err) {
      setGuestsError(getErrorMessage(err, "Gagal memuat daftar tamu."));
    } finally {
      setGuestsLoading(false);
    }
  }, [invitationId]);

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

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/guests`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as {
          links?: GuestRow[];
          rsvpBySlug?: Record<string, GuestRsvpMatch>;
          summary?: GuestAttendanceSummary;
          error?: string;
        };
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat daftar tamu.");
        setGuests(json.links ?? []);
        setGuestRsvpBySlug(json.rsvpBySlug ?? {});
        if (json.summary) {
          setGuestSummary(json.summary);
        }
      } catch (err) {
        if (!active) return;
        setGuestsError(getErrorMessage(err, "Gagal memuat daftar tamu."));
      } finally {
        if (active) setGuestsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [invitationId]);

  const handleSelectTab = (nextTab: OpsTab) => {
    setTab(nextTab);
    if (nextTab === "rsvp" && !rsvpLoaded && !rsvpLoading) void loadRsvp();
    if (nextTab === "wishes" && !wishesLoaded && !wishesLoading) void loadWishes();
    if (nextTab === "photos" && !photosLoaded && !photosLoading) void loadPhotos();
  };

  // Guest Actions
  const handleAddGuests = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || addingGuests) return;

    const { guests: parsed, invalid } = parseGuestLines(bulkInput);
    if (invalid.length > 0) {
      setGuestFeedback(`Format baris tidak valid: "${invalid[0]}"`);
      return;
    }
    if (parsed.length === 0) {
      setGuestFeedback("Masukkan minimal satu nama tamu.");
      return;
    }

    setAddingGuests(true);
    setGuestFeedback(null);
    try {
      const payload = {
        guests: parsed.map((g) => ({
          slug: encodeURIComponent(g.name),
          name: g.name,
        })),
      };
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/guests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        created?: number;
        updated?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menambahkan tamu.");
      }

      setBulkInput("");
      const msg = `${json.created ?? 0} tamu ditambahkan${
        json.updated ? ` · ${json.updated} nama diperbarui` : ""
      }.`;
      setGuestFeedback(msg);
      toast.success(msg);
      await loadGuests();
    } catch (err) {
      const errMsg = getErrorMessage(err, "Gagal menambahkan tamu.");
      setGuestFeedback(errMsg);
      toast.error(errMsg);
    } finally {
      setAddingGuests(false);
    }
  };

  const handleCopyInviteLink = async (guest: GuestRow) => {
    const segment = buildGuestSegment(guest.slug, guest.access_token);
    const path = `/i/${invitationSlug}/${segment}`;
    const base = typeof window !== "undefined" ? window.location.origin : "";
    const fullUrl = base ? `${base}${path}` : path;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedSlug(guest.slug);
      toast.success(`Tautan untuk ${guest.name} disalin.`);
      setTimeout(() => setCopiedSlug((curr) => (curr === guest.slug ? null : curr)), 2000);
    } catch {
      setGuestFeedback(`Salin tautan manual: ${fullUrl}`);
    }
  };

  const startEditGuest = (guest: GuestRow) => {
    setEditingGuestSlug(guest.slug);
    setEditName(guest.name);
    setEditRelation(guest.relation ?? "");
    setEditNote(guest.personal_note ?? "");
    setEditCategory(guest.category ?? "");
    setEditSide(guest.side ?? "");
    setEditFeatured(guest.is_featured);
  };

  const handleSaveGuestEdit = async (slug: string) => {
    if (!canEdit || savingGuestEdit) return;
    const trimmedName = editName.replace(/\s+/g, " ").trim();
    if (!trimmedName) {
      setGuestFeedback("Nama tamu tidak boleh kosong.");
      return;
    }
    setSavingGuestEdit(true);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/guests`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: trimmedName,
          relation: editRelation.trim() || null,
          personal_note: editNote.trim() || null,
          category: editCategory.trim() || null,
          side: editSide || null,
          is_featured: editFeatured,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menyimpan detail tamu.");

      setGuests((prev) =>
        prev.map((g) =>
          g.slug === slug
            ? {
                ...g,
                name: trimmedName,
                relation: editRelation.trim() || null,
                personal_note: editNote.trim() || null,
                category: editCategory.trim() || null,
                side: editSide || null,
                is_featured: editFeatured,
              }
            : g
        )
      );
      setEditingGuestSlug(null);
      toast.success(`Detail tamu ${trimmedName} diperbarui.`);
      await loadGuests();
    } catch (err) {
      const errMsg = getErrorMessage(err, "Gagal memperbarui tamu.");
      setGuestFeedback(errMsg);
      toast.error(errMsg);
    } finally {
      setSavingGuestEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === "guest") {
        if (!canEdit) return;
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/guests`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: deleteTarget.slug }),
        });
        const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menghapus tamu.");
        setGuests((prev) => prev.filter((g) => g.slug !== deleteTarget.slug));
        setDeleteTarget(null);
        toast.success(`Tamu ${deleteTarget.label} dihapus.`);
        await loadGuests();
      } else if (deleteTarget.kind === "rsvp") {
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
        await Promise.all([loadRsvp(), loadGuests()]);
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
      if (deleteTarget.kind === "guest") setGuestFeedback(errMsg);
      else if (deleteTarget.kind === "rsvp") setRsvpError(errMsg);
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
  const filteredGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase();
    return guests.filter((g) => {
      const matchStatus = guestRsvpBySlug[g.slug]?.status ?? "unconfirmed";
      if (guestRsvpFilter !== "all" && matchStatus !== guestRsvpFilter) return false;
      if (guestSideFilter !== "all" && g.side !== guestSideFilter) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        (g.relation ?? "").toLowerCase().includes(q) ||
        (g.category ?? "").toLowerCase().includes(q)
      );
    });
  }, [guests, guestRsvpBySlug, guestRsvpFilter, guestSideFilter, guestSearch]);

  const guestTotals = useMemo(() => {
    let opened = 0;
    let views = 0;
    for (const g of guests) {
      if (g.views > 0) opened++;
      views += g.views;
    }
    return {
      total: guests.length,
      opened,
      views,
      attending: guestSummary.attending,
      notAttending: guestSummary.notAttending,
      unconfirmed: guestSummary.unconfirmed,
      totalAttendingPeople: guestSummary.totalAttendingPeople,
      walkInResponses: guestSummary.walkInResponses,
    };
  }, [guests, guestSummary]);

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
    <div className="space-y-8">
      <nav
        aria-label="Operasional undangan"
        className="flex items-center gap-2 overflow-x-auto border-b border-[var(--border-subtle)] pb-4"
      >
        {(
          [
            ["guests", "Tamu Undangan", Users],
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
            className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 px-4 py-2 font-body text-xs uppercase tracking-[0.16em] border transition-colors ${
              tab === key
                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]"
            }`}
          >
            <Icon size={13} strokeWidth={1.6} />
            {label}
          </button>
        ))}
      </nav>

      {tab === "guests" && (
        <section className="space-y-6">
          <div className="space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border)] bg-[var(--bg-elevated)] divide-x divide-y sm:divide-y-0 divide-[var(--border-subtle)]">
              <div className="p-4 sm:p-5">
                <p className="eyebrow text-[var(--text-tertiary)]">Total Tamu</p>
                <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--text-primary)] mt-1">
                  {guestTotals.total}
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <p className="eyebrow text-[var(--text-tertiary)]">Konfirmasi Hadir</p>
                <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--status-success)] mt-1">
                  {guestTotals.attending}
                </p>
                {guestTotals.totalAttendingPeople > 0 && (
                  <p className="font-body text-[11px] tabular-nums text-[var(--text-tertiary)] mt-0.5">
                    {guestTotals.totalAttendingPeople} orang
                  </p>
                )}
              </div>
              <div className="p-4 sm:p-5">
                <p className="eyebrow text-[var(--text-tertiary)]">Tidak Hadir</p>
                <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--text-secondary)] mt-1">
                  {guestTotals.notAttending}
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <p className="eyebrow text-[var(--text-tertiary)]">Belum Konfirmasi</p>
                <p className="font-display text-2xl sm:text-3xl tabular-nums text-[var(--text-primary)] mt-1">
                  {guestTotals.unconfirmed}
                </p>
              </div>
            </div>
            <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
              {guestTotals.opened} undangan dibuka · {guestTotals.views} total kunjungan
              {guestTotals.walkInResponses > 0
                ? ` · ${guestTotals.walkInResponses} respons tanpa link khusus`
                : ""}
            </p>
          </div>

          {canEdit && (
            <form
              onSubmit={(e) => void handleAddGuests(e)}
              className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow text-[var(--accent)]">Tambah Tamu Undangan</p>
                <span className="font-body text-xs text-[var(--text-tertiary)]">
                  Satu nama per baris · tautan unik dibuat otomatis
                </span>
              </div>
              <textarea
                rows={3}
                value={bulkInput}
                onChange={(e) => {
                  setBulkInput(e.target.value);
                  setGuestFeedback(null);
                }}
                placeholder={"Budi Santoso\nSiti Rahma & Keluarga\nTim Kantor Divisi Produk"}
                className="input-editorial resize-y"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  {guestFeedback ?? ""}
                </p>
                <button
                  type="submit"
                  disabled={addingGuests || !bulkInput.trim()}
                  className="btn-editorial-filled inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
                >
                  <UserPlus size={13} />
                  {addingGuests ? "Menambahkan..." : "Buat Tautan Tamu"}
                </button>
              </div>
            </form>
          )}

          <div className="border border-[var(--border)] bg-[var(--bg-elevated)]">
            <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                  />
                  <input
                    type="search"
                    value={guestSearch}
                    onChange={(e) => setGuestSearch(e.target.value)}
                    placeholder="Cari nama tamu, relasi, atau kategori..."
                    className="w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 py-2 font-body text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--text-primary)]"
                  />
                </div>
                <select
                  aria-label="Filter pihak keluarga"
                  value={guestSideFilter}
                  onChange={(e) =>
                    setGuestSideFilter(e.target.value as "all" | "groom" | "bride")
                  }
                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-body text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
                >
                  <option value="all">Semua Pihak</option>
                  <option value="groom">Pihak Pria</option>
                  <option value="bride">Pihak Wanita</option>
                </select>
                <button
                  type="button"
                  onClick={() => void loadGuests()}
                  className="btn-editorial whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
                >
                  Muat Ulang
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(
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
                    onClick={() => setGuestRsvpFilter(key)}
                    className={`px-3 py-1.5 font-body text-xs border whitespace-nowrap shrink-0 ${
                      guestRsvpFilter === key
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {guestsError && (
              <p className="p-5 font-body text-sm text-[var(--status-error)] border-b border-[var(--border-subtle)]">
                {guestsError}
              </p>
            )}

            {guestsLoading ? (
              <div className="p-4 sm:p-5">
                <LoadingRows rows={4} />
              </div>
            ) : filteredGuests.length === 0 ? (
              <p className="p-10 text-center font-body text-sm text-[var(--text-secondary)]">
                {guests.length === 0
                  ? "Belum ada tamu terdaftar. Tambahkan satu atau banyak nama tamu pada formulir di atas."
                  : "Tidak ada tamu yang cocok dengan kata kunci pencarian."}
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {filteredGuests.map((guest) => {
                  const isEditing = editingGuestSlug === guest.slug;
                  const rsvpMatch = guestRsvpBySlug[guest.slug];
                  const rsvpStatus = rsvpMatch?.status ?? "unconfirmed";
                  const guestPath = `/i/${invitationSlug}/${buildGuestSegment(
                    guest.slug,
                    guest.access_token
                  )}`;
                  return (
                    <div key={guest.slug} className="p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <p className="font-display text-lg text-[var(--text-primary)]">
                              {guest.name}
                            </p>
                            {guest.is_featured && (
                              <span className="font-body text-xs text-[var(--accent)]">
                                · Tamu Khusus
                              </span>
                            )}
                          </div>
                          <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                            <span
                              className={
                                rsvpStatus === "attending"
                                  ? "text-[var(--status-success)] font-medium"
                                  : rsvpStatus === "not_attending"
                                    ? "text-[var(--text-secondary)] font-medium"
                                    : ""
                              }
                            >
                              {rsvpStatus === "attending"
                                ? `Hadir (${rsvpMatch?.guestCount ?? 1} orang)`
                                : rsvpStatus === "not_attending"
                                  ? "Tidak Hadir"
                                  : "Belum Konfirmasi"}
                            </span>
                            {" · "}
                            {guest.views > 0
                              ? `${guest.views} kali dilihat`
                              : "Belum dibuka"}
                            {guest.category ? ` · ${guest.category}` : ""}
                            {guest.side === "groom"
                              ? " · Pihak Pria"
                              : guest.side === "bride"
                                ? " · Pihak Wanita"
                                : ""}
                            {guest.relation ? ` · ${guest.relation}` : ""}
                            {guest.qr_token ? ` · QR ${guest.qr_token.slice(0, 6)}` : ""}
                            {guest.last_viewed_at
                              ? ` · Terakhir ${formatShortDate(guest.last_viewed_at)}`
                              : ""}
                          </p>
                          {guest.personal_note && !isEditing && (
                            <p className="font-body text-xs italic text-[var(--text-secondary)] pt-1">
                              &ldquo;{guest.personal_note}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyInviteLink(guest)}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[var(--border)] px-3 py-1.5 font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                          >
                            {copiedSlug === guest.slug ? (
                              <>
                                <Check size={12} className="text-[var(--status-success)]" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                Salin Link
                              </>
                            )}
                          </button>

                          <Link
                            href={guestPath}
                            target="_blank"
                            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-[var(--border-subtle)] px-2.5 py-1.5 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          >
                            Buka
                            <ExternalLink size={11} />
                          </Link>

                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  isEditing ? setEditingGuestSlug(null) : startEditGuest(guest)
                                }
                                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-[var(--border-subtle)] px-2.5 py-1.5 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                              >
                                <Pencil size={11} />
                                {isEditing ? "Tutup" : "Catatan"}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    kind: "guest",
                                    slug: guest.slug,
                                    label: guest.name,
                                  })
                                }
                                aria-label={`Hapus ${guest.name}`}
                                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-[var(--border-subtle)] px-2.5 py-1.5 font-body text-xs text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:border-[var(--status-error)]/40"
                              >
                                <Trash2 size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {isEditing && canEdit && (
                        <div className="border-t border-[var(--border-subtle)] pt-3 grid gap-3 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label className="eyebrow block mb-1">Nama Tamu</label>
                            <input
                              type="text"
                              maxLength={120}
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              placeholder="Nama lengkap tamu"
                              className="input-editorial"
                            />
                          </div>
                          <div>
                            <label className="eyebrow block mb-1">Kategori Tamu</label>
                            <input
                              type="text"
                              maxLength={60}
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              placeholder="Mis. VIP / Keluarga / Rekan Kerja"
                              className="input-editorial"
                            />
                          </div>
                          <div>
                            <label className="eyebrow block mb-1">Pihak Keluarga</label>
                            <select
                              value={editSide}
                              onChange={(e) =>
                                setEditSide(e.target.value as "" | "groom" | "bride")
                              }
                              className="input-editorial"
                            >
                              <option value="">Belum ditentukan</option>
                              <option value="groom">Pihak Pria</option>
                              <option value="bride">Pihak Wanita</option>
                            </select>
                          </div>
                          <div>
                            <label className="eyebrow block mb-1">Relasi / Sapaan</label>
                            <input
                              type="text"
                              value={editRelation}
                              onChange={(e) => setEditRelation(e.target.value)}
                              placeholder="Mis. Sahabat Kuliah / Keluarga Surabaya"
                              className="input-editorial"
                            />
                          </div>
                          <div className="flex items-end">
                            <label className="inline-flex items-center gap-2 font-body text-xs text-[var(--text-secondary)] cursor-pointer pb-2">
                              <input
                                type="checkbox"
                                checked={editFeatured}
                                onChange={(e) => setEditFeatured(e.target.checked)}
                                className="h-4 w-4 accent-[var(--accent)]"
                              />
                              Tandai sebagai tamu khusus
                            </label>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="eyebrow block mb-1">Catatan Personal di Sambutan</label>
                            <textarea
                              rows={2}
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                              placeholder="Pesan hangat khusus yang tampil saat tamu membuka link ini."
                              className="input-editorial resize-none"
                            />
                          </div>
                          <div className="sm:col-span-2 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingGuestSlug(null)}
                              className="btn-editorial !w-auto !py-1.5 !px-3.5"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={savingGuestEdit}
                              onClick={() => void handleSaveGuestEdit(guest.slug)}
                              className="btn-editorial-filled !w-auto !py-1.5 !px-4"
                            >
                              {savingGuestEdit ? "Menyimpan..." : "Simpan Detail"}
                            </button>
                          </div>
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

      {tab === "rsvp" && (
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
                    className={`px-3 py-1.5 font-body text-xs border whitespace-nowrap shrink-0 ${
                      rsvpFilter === key
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                />
                <input
                  type="search"
                  value={rsvpSearch}
                  onChange={(e) => setRsvpSearch(e.target.value)}
                  placeholder="Cari nama atau pesan..."
                  className="w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 py-1.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
                />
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
                        <p className="font-display text-lg text-[var(--text-primary)]">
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
                            className="whitespace-nowrap shrink-0 border border-[var(--border-subtle)] px-2.5 py-1.5 font-body text-xs text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:border-[var(--status-error)]/40"
                          >
                            <Trash2 size={12} />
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
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)]">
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
                    className={`px-3 py-1.5 font-body text-xs tabular-nums border whitespace-nowrap shrink-0 ${
                      wishFilter === key
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                />
                <input
                  type="search"
                  value={wishSearch}
                  onChange={(e) => setWishSearch(e.target.value)}
                  placeholder="Cari pengirim atau isi ucapan..."
                  className="w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 py-1.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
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
                        <p className="font-display text-lg text-[var(--text-primary)]">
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
                            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-[var(--border-subtle)] px-2.5 py-1.5 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          >
                            {isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
                            {isHidden ? "Tampilkan" : "Sembunyikan"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateWish(wish.id, { is_pinned: !wish.is_pinned })
                            }
                            className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 border px-2.5 py-1.5 font-body text-xs ${
                              wish.is_pinned
                                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                                : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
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
                            className="whitespace-nowrap shrink-0 border border-[var(--border-subtle)] px-2.5 py-1.5 font-body text-xs text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:border-[var(--status-error)]/40"
                          >
                            <Trash2 size={12} />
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
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="eyebrow text-[var(--accent)]">Layar Kiosk & PhotoWall Khusus Undangan Ini</p>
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
                <Link
                  href={`/i/${invitationSlug}/booth`}
                  target="_blank"
                  className="btn-editorial inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2 !px-3.5"
                >
                  <Camera size={13} />
                  Buka PhotoBooth
                  <ExternalLink size={11} />
                </Link>
              ) : null}
              {photoWallEntitled ? (
                <Link
                  href={`/i/${invitationSlug}/wall`}
                  target="_blank"
                  className="btn-editorial-filled inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
                >
                  <MonitorPlay size={13} />
                  Buka Live PhotoWall
                  <ExternalLink size={11} />
                </Link>
              ) : null}
              {(!photoBoothEntitled || !photoWallEntitled) && (
                <Link
                  href={`/dashboard/${encodeURIComponent(invitationId)}/publish?addon=photobooth`}
                  className="btn-editorial-sm whitespace-nowrap shrink-0"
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

          <div className="border border-[var(--border)] bg-[var(--bg-elevated)]">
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
                    className={`px-3 py-1.5 font-body text-xs border whitespace-nowrap shrink-0 ${
                      photoFilter === key
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void loadPhotos()}
                className="btn-editorial whitespace-nowrap shrink-0 !w-auto !py-1.5 !px-3.5"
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
              <div className="p-4 sm:p-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPhotos.map((photo) => {
                  const isApproved = photo.status === "approved";
                  return (
                    <article
                      key={photo.id}
                      className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] flex flex-col"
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
                          <p className="font-display text-base text-[var(--text-primary)] truncate">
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
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                            <button
                              type="button"
                              onClick={() =>
                                void handleUpdatePhotoStatus(
                                  photo.id,
                                  isApproved ? "hidden" : "approved"
                                )
                              }
                              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-[var(--border-subtle)] px-2.5 py-1 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              {isApproved ? <EyeOff size={12} /> : <Eye size={12} />}
                              {isApproved ? "Sembunyikan" : "Tampilkan"}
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
                              className="whitespace-nowrap shrink-0 border border-[var(--border-subtle)] px-2 py-1 font-body text-xs text-[var(--text-tertiary)] hover:text-[var(--status-error)]"
                            >
                              <Trash2 size={12} />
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
          deleteTarget?.kind === "guest"
            ? `Hapus tamu ${deleteTarget.label}?`
            : deleteTarget?.kind === "rsvp"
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
    </div>
  );
}
