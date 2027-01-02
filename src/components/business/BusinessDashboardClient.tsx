"use client";

import { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  LayoutGrid,
  Link2,
  List,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Store,
} from "lucide-react";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import { getErrorMessage } from "@/src/lib/errors";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { RESELLER_POINT_POLICY } from "@/src/modules/billing/packages-catalog";
import { formatPoints } from "@/src/modules/reseller/point-helpers";
import type { ResellerPointSnapshot } from "@/src/modules/reseller/points";
import {
  formatIdDateShort,
  formatRelativeId,
} from "@/src/modules/reseller/format-id";
import {
  ALLOWED_EDIT_LINK_SCOPES,
  COMMITTEE_LINK_SCOPES,
  COUPLE_MAIN_LINK_SCOPES,
  EDIT_LINK_SCOPE_HINTS,
  EDIT_LINK_SCOPE_LABELS,
  deriveShareLinkHandoffState,
  sanitizeEditLinkScopes,
  type EditLinkExpiryMode,
  type EditLinkScope,
} from "@/src/modules/reseller/edit-link-scopes";
import { STARTER_TEMPLATE_OPTIONS } from "@/src/modules/invitations/template-options";
import type { InvitationEditLinkSummary } from "@/src/modules/reseller/supabase-reseller";
import type { ResellerWorkspaceStatus, WorkspaceTenantType } from "@/src/server/reseller-auth";
import {
  WorkspaceShell,
  type WorkspaceSection,
} from "@/src/components/dashboard/WorkspaceHeader";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  ModalDialog,
  StatusText,
  TableSkeleton,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { MOTION_SPRING } from "@/src/lib/motion";
import {
  AtelierBotanicalSprig,
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
  AtelierSpecimenStamp,
  AtelierWaxSeal,
} from "@/src/components/atelier/AtelierOrnaments";
import { ResellerPublishDialog, type ResellerPublishTarget } from "./ResellerPublishDialog";
import {
  InvitationThumbnail,
  ResellerInvitationCard,
  deriveResellerCardStatus,
  type ResellerInvitationItem,
} from "./ResellerInvitationCard";
import { ResellerInvitationDetail } from "./ResellerInvitationDetail";

const LazyResellerPointsPanel = dynamic(
  () => import("./ResellerPointsPanel").then((m) => m.ResellerPointsPanel),
  { loading: () => <TableSkeleton rows={4} cols={5} /> }
);

type WorkspaceView = "home" | "invitations" | "create" | "points" | "profile" | "detail";

interface SimpleResellerWorkspace {
  id: string;
  name: string;
  slug: string;
  tenantType: WorkspaceTenantType;
  status: ResellerWorkspaceStatus;
  businessProfile: Record<string, unknown>;
}

interface BusinessDashboardClientProps {
  initialTab?: string;
  initialInvitationId?: string;
  initialTemplateKey?: string;
  userEmail?: string;
  canSwitchWorkspace?: boolean;
  serverNowMs?: number;
  initialWorkspace: SimpleResellerWorkspace;
  initialInvitations: ResellerInvitationItem[];
  initialEditLinks: InvitationEditLinkSummary[];
  initialPointSnapshot?: ResellerPointSnapshot | null;
  midtransConfig?: {
    clientKey: string;
    isProduction: boolean;
    configured: boolean;
  };
}

function resolveInitialView(rawTab?: string, initialInvitationId?: string): WorkspaceView {
  if (initialInvitationId) return "detail";
  switch (rawTab) {
    case "invitations":
      return "invitations";
    case "create":
      return "create";
    case "points":
    case "policy":
      return "points";
    case "profile":
      return "profile";
    default:
      return "home";
  }
}

export function BusinessDashboardClient({
  initialTab,
  initialInvitationId,
  initialTemplateKey,
  userEmail,
  canSwitchWorkspace = false,
  serverNowMs,
  initialWorkspace,
  initialInvitations,
  initialEditLinks,
  initialPointSnapshot = null,
  midtransConfig,
}: BusinessDashboardClientProps) {
  const toast = useToast();
  const [view, setView] = useState<WorkspaceView>(() =>
    resolveInitialView(initialTab, initialInvitationId)
  );
  const [selectedInvitationId, setSelectedInvitationId] = useState<string | null>(
    initialInvitationId ?? null
  );
  const [workspace, setWorkspace] = useState<SimpleResellerWorkspace>(initialWorkspace);
  const [invitations, setInvitations] = useState<ResellerInvitationItem[]>(initialInvitations);
  const [editLinks, setEditLinks] = useState<InvitationEditLinkSummary[]>(initialEditLinks);
  const [pointSnapshot, setPointSnapshot] = useState<ResellerPointSnapshot | null>(
    initialPointSnapshot
  );

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "draft" | "expired">("all");
  const [search, setSearch] = useState("");
  const [layoutMode, setLayoutMode] = useState<"cards" | "table">("cards");
  const [copiedInvId, setCopiedInvId] = useState<string | null>(null);
  const [policyOpen, setPolicyOpen] = useState(initialTab === "policy");

  // Publish dialog state
  const [publishTarget, setPublishTarget] = useState<ResellerPublishTarget | null>(null);

  // Create draft state
  const [starterKey, setStarterKey] = useState(
    initialTemplateKey || STARTER_TEMPLATE_OPTIONS[0]?.key || "botanical-sage"
  );
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [creating, setCreating] = useState(false);

  // Client edit link dialog state
  const [linkTargetInv, setLinkTargetInv] = useState<ResellerInvitationItem | null>(null);
  const [linkLabel, setLinkLabel] = useState("Tautan Utama Pasangan");
  const [linkExpiryMode, setLinkExpiryMode] = useState<EditLinkExpiryMode>("event_plus_30");
  const [linkDays, setLinkDays] = useState("14");
  const [linkScopes, setLinkScopes] = useState<EditLinkScope[]>([
    ...COUPLE_MAIN_LINK_SCOPES,
  ]);
  const [creatingLink, setCreatingLink] = useState(false);
  const [generatedSharePath, setGeneratedSharePath] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);
  const [copiedShareLinkId, setCopiedShareLinkId] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<InvitationEditLinkSummary | null>(null);
  const [revokingLinkId, setRevokingLinkId] = useState<string | null>(null);

  // Business profile form state
  const bp = workspace.businessProfile ?? {};
  const [businessName, setBusinessName] = useState(String(bp.businessName ?? workspace.name ?? ""));
  const [city, setCity] = useState(String(bp.city ?? ""));
  const [whatsapp, setWhatsapp] = useState(String(bp.whatsapp ?? ""));
  const [email, setEmail] = useState(String(bp.email ?? ""));
  const [description, setDescription] = useState(String(bp.description ?? ""));
  const [savingProfile, setSavingProfile] = useState(false);

  const isSuspended = workspace.status === "suspended";
  const availablePoints = pointSnapshot?.availablePoints ?? 0;

  const refreshOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, ptRes] = await Promise.all([
        fetch(`/api/business/overview?workspaceId=${encodeURIComponent(workspace.id)}`, {
          cache: "no-store",
        }),
        fetch(`/api/business/points?workspaceId=${encodeURIComponent(workspace.id)}`, {
          cache: "no-store",
        }),
      ]);
      if (ovRes.ok) {
        const ov = (await ovRes.json()) as {
          workspace: SimpleResellerWorkspace;
          invitations: ResellerInvitationItem[];
          editLinks: InvitationEditLinkSummary[];
        };
        setWorkspace(ov.workspace);
        setInvitations((prev) => {
          const prevPreview = new Map(prev.map((item) => [item.id, item.preview]));
          return ov.invitations.map((item) => ({
            ...item,
            preview: item.preview ?? prevPreview.get(item.id),
          }));
        });
        setEditLinks(ov.editLinks);
      }
      if (ptRes.ok) {
        const pt = (await ptRes.json()) as ResellerPointSnapshot;
        setPointSnapshot(pt);
      }
    } catch {
      toast.error("Gagal menyegarkan data reseller.");
    } finally {
      setLoading(false);
    }
  }, [workspace.id, toast]);

  const handleShellNavigate = useCallback((section: WorkspaceSection) => {
    if (section === "home") {
      setView("home");
      setSelectedInvitationId(null);
      setFeedback(null);
      return true;
    }
    if (section === "invitations") {
      setView("invitations");
      setSelectedInvitationId(null);
      setFeedback(null);
      return true;
    }
    if (section === "points" || section === "billing") {
      setView("points");
      setSelectedInvitationId(null);
      setFeedback(null);
      return true;
    }
    if (section === "business") {
      setView("profile");
      setSelectedInvitationId(null);
      setFeedback(null);
      return true;
    }
    return false;
  }, []);

  const handleOpenDetail = useCallback((inv: ResellerInvitationItem) => {
    setSelectedInvitationId(inv.id);
    setView("detail");
    setFeedback(null);
  }, []);

  const handleCopyPublicLink = useCallback(
    async (inv: ResellerInvitationItem) => {
      const url = `${window.location.origin}/i/${inv.slug}`;
      try {
        await navigator.clipboard.writeText(url);
        setCopiedInvId(inv.id);
        toast.success("Tautan undangan berhasil disalin.");
        window.setTimeout(() => {
          setCopiedInvId((curr) => (curr === inv.id ? null : curr));
        }, 2000);
      } catch {
        toast.error(`Salin tautan secara manual: ${url}`);
      }
    },
    [toast]
  );

  const handleOpenPublish = useCallback(
    (inv: ResellerInvitationItem, mode: "publish" | "reactivate") => {
      setPublishTarget({
        id: inv.id,
        title: inv.title,
        slug: inv.slug,
        mode,
        expiresAt: inv.expiresAt,
      });
    },
    []
  );

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slug) {
      const auto = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);
      setSlug(auto);
    }
  };

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended || creating) return;
    setFeedback(null);
    setCreating(true);
    try {
      const res = await fetch("/api/dashboard/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspace.id,
          title: title.trim(),
          slug: slug.trim().toLowerCase(),
          starterKey,
          brideName: brideName.trim() || undefined,
          groomName: groomName.trim() || undefined,
          weddingDate: weddingDate || undefined,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        invitation?: { id?: string; slug?: string };
      };
      if (!res.ok) throw new Error(json.error || "Gagal membuat draft undangan.");
      setTitle("");
      setSlug("");
      setBrideName("");
      setGroomName("");
      setWeddingDate("");
      await refreshOverview();
      if (json.invitation?.id) {
        setSelectedInvitationId(json.invitation.id);
        setView("detail");
      } else {
        setView("invitations");
      }
      toast.success(
        `Draft undangan /i/${json.invitation?.slug ?? ""} berhasil dibuat tanpa memotong KalaPoin.`
      );
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal membuat draft undangan.") });
    } finally {
      setCreating(false);
    }
  };

  const handleCreateEditLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended || !linkTargetInv || creatingLink) return;
    setFeedback(null);
    setGeneratedSharePath(null);
    setCreatingLink(true);
    try {
      const res = await fetch("/api/business/edit-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspace.id,
          invitationId: linkTargetInv.id,
          label: linkLabel.trim() || "Tautan Pasangan",
          expiryMode: linkExpiryMode,
          ...(linkExpiryMode === "fixed"
            ? { expiresInDays: Math.min(90, Math.max(1, Number(linkDays) || 14)) }
            : {}),
          scopes: sanitizeEditLinkScopes(linkScopes),
          allowMedia: linkScopes.includes("media"),
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        sharePath?: string;
        link?: InvitationEditLinkSummary;
      };
      if (!res.ok) throw new Error(json.error || "Gagal membuat tautan isi data.");
      if (json.sharePath) {
        setGeneratedSharePath(json.sharePath);
      }
      if (json.link) {
        const createdLink: InvitationEditLinkSummary = {
          ...json.link,
          sharePath: json.sharePath ?? json.link.sharePath ?? null,
        };
        setEditLinks((prev) => [
          createdLink,
          ...prev.filter((item) => item.id !== createdLink.id),
        ]);
      }
      await refreshOverview();
      if (json.sharePath && json.link?.id) {
        setEditLinks((prev) =>
          prev.map((item) =>
            item.id === json.link!.id && !item.sharePath
              ? { ...item, sharePath: json.sharePath! }
              : item
          )
        );
      }
      toast.success("Tautan isi data client berhasil dibuat & tersimpan.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal membuat tautan isi data."));
    } finally {
      setCreatingLink(false);
    }
  };

  const handleConfirmRevokeLink = async (link: InvitationEditLinkSummary) => {
    setRevokingLinkId(link.id);
    try {
      const res = await fetch("/api/business/edit-links", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: workspace.id, linkId: link.id }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal mencabut tautan isi data.");
      setRevokeTarget(null);
      await refreshOverview();
      toast.success("Tautan isi data client berhasil dicabut.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mencabut tautan isi data."));
    } finally {
      setRevokingLinkId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended || savingProfile) return;
    setFeedback(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/business/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspace.id,
          businessName: businessName.trim(),
          city: city.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim(),
          description: description.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui profil usaha.");
      await refreshOverview();
      toast.success("Profil usaha berhasil diperbarui.");
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memperbarui profil usaha.") });
    } finally {
      setSavingProfile(false);
    }
  };

  const copyShareUrl = async (path: string, linkId?: string) => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    try {
      await navigator.clipboard.writeText(fullUrl);
      if (linkId) {
        setCopiedShareLinkId(linkId);
        window.setTimeout(() => {
          setCopiedShareLinkId((prev) => (prev === linkId ? null : prev));
        }, 2000);
      } else {
        setCopiedPath(true);
        window.setTimeout(() => setCopiedPath(false), 2000);
      }
      toast.success("Tautan isi data berhasil disalin.");
    } catch {
      toast.error(`Salin tautan secara manual: ${fullUrl}`);
    }
  };

  const handleCopySavedShareLink = (link: InvitationEditLinkSummary) => {
    if (!link.sharePath) return;
    void copyShareUrl(link.sharePath, link.id);
  };

  const activeClientLinkInvIds = useMemo(() => {
    const ids = new Set<string>();
    for (const link of editLinks) {
      if (link.active) ids.add(link.invitationId);
    }
    return ids;
  }, [editLinks]);

  const submittedClientLinkByInvId = useMemo(() => {
    const map = new Map<
      string,
      { submittedAt: string; lastUsedAt: string | null; updatedAfterSubmit: boolean }
    >();
    for (const link of editLinks) {
      if (!link.active || !link.submittedAt) continue;
      const handoffState = deriveShareLinkHandoffState(link.submittedAt, link.lastUsedAt);
      const existing = map.get(link.invitationId);
      if (!existing || Date.parse(link.submittedAt) > Date.parse(existing.submittedAt)) {
        map.set(link.invitationId, {
          submittedAt: link.submittedAt,
          lastUsedAt: link.lastUsedAt,
          updatedAfterSubmit: handoffState === "updated_after_submit",
        });
      }
    }
    return map;
  }, [editLinks]);

  const activeCount = useMemo(
    () => invitations.filter((i) => i.status === "published" && !i.isExpired).length,
    [invitations]
  );
  const expiredCount = useMemo(
    () => invitations.filter((i) => Boolean(i.isExpired)).length,
    [invitations]
  );
  const draftCount = useMemo(
    () => invitations.filter((i) => i.status === "draft").length,
    [invitations]
  );

  // Actionable attention queue (computed deterministically with serverNowMs)
  const attentionItems = useMemo(() => {
    const items: Array<{
      id: string;
      invitation: ResellerInvitationItem;
      title: string;
      detail: string;
      ctaLabel: string;
      tone: "warning" | "info";
      onAction: () => void;
    }> = [];

    for (const inv of invitations) {
      if (inv.isExpired) {
        items.push({
          id: `exp-${inv.id}`,
          invitation: inv,
          title: inv.title,
          detail: inv.expiresAt
            ? `Masa aktif berakhir ${formatIdDateShort(inv.expiresAt)}.`
            : "Masa aktif telah berakhir.",
          ctaLabel: "Aktifkan ulang",
          tone: "warning",
          onAction: () => handleOpenPublish(inv, "reactivate"),
        });
        continue;
      }

      if (inv.status === "published" && inv.expiresAt && serverNowMs) {
        const daysLeft = (Date.parse(inv.expiresAt) - serverNowMs) / (1000 * 60 * 60 * 24);
        if (daysLeft > 0 && daysLeft <= 14) {
          items.push({
            id: `soon-${inv.id}`,
            invitation: inv,
            title: inv.title,
            detail: `Berakhir ${Math.ceil(daysLeft)} hari lagi (${formatIdDateShort(inv.expiresAt)}).`,
            ctaLabel: "Lihat detail",
            tone: "warning",
            onAction: () => handleOpenDetail(inv),
          });
          continue;
        }
      }

      if (inv.hasUnpublishedChanges) {
        items.push({
          id: `dirty-${inv.id}`,
          invitation: inv,
          title: inv.title,
          detail: "Ada perubahan draft yang belum ditayangkan.",
          ctaLabel: "Tinjau",
          tone: "info",
          onAction: () => handleOpenDetail(inv),
        });
        continue;
      }

      const handoff = submittedClientLinkByInvId.get(inv.id);
      if (handoff) {
        items.push({
          id: `submitted-${inv.id}`,
          invitation: inv,
          title: inv.title,
          detail: handoff.updatedAfterSubmit
            ? `Diperbarui setelah diserahkan ${formatRelativeId(handoff.lastUsedAt ?? handoff.submittedAt, serverNowMs)}.`
            : `Klien selesai mengisi ${formatRelativeId(handoff.submittedAt, serverNowMs)}.`,
          ctaLabel: "Tinjau data",
          tone: handoff.updatedAfterSubmit ? "warning" : "info",
          onAction: () => handleOpenDetail(inv),
        });
        continue;
      }

      const usedLink = editLinks.find((l) => l.invitationId === inv.id && l.active && l.lastUsedAt);
      if (usedLink) {
        items.push({
          id: `link-${inv.id}`,
          invitation: inv,
          title: inv.title,
          detail: `Tautan client dibuka ${formatRelativeId(usedLink.lastUsedAt, serverNowMs)}.`,
          ctaLabel: "Cek data",
          tone: "info",
          onAction: () => handleOpenDetail(inv),
        });
      }
    }

    return items.slice(0, 5);
  }, [invitations, editLinks, submittedClientLinkByInvId, serverNowMs, handleOpenDetail, handleOpenPublish]);

  const filteredInvitations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invitations.filter((inv) => {
      if (statusFilter === "active" && !(inv.status === "published" && !inv.isExpired)) {
        return false;
      }
      if (statusFilter === "draft" && inv.status !== "draft") return false;
      if (statusFilter === "expired" && !inv.isExpired) return false;
      if (!q) return true;
      return (
        inv.title.toLowerCase().includes(q) ||
        inv.slug.toLowerCase().includes(q)
      );
    });
  }, [invitations, statusFilter, search]);

  const selectedInvitation = useMemo(
    () => invitations.find((i) => i.id === selectedInvitationId) ?? null,
    [invitations, selectedInvitationId]
  );

  const shellActive: WorkspaceSection =
    view === "points"
      ? "points"
      : view === "invitations" || view === "detail" || view === "create"
        ? "invitations"
        : view === "profile"
          ? "account"
          : "home";

  const recentInvitations = invitations.slice(0, 4);

  const toggleScope = (scope: EditLinkScope) => {
    setLinkScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  return (
    <WorkspaceShell
      active={shellActive}
      workspaceName={workspace.name}
      userEmail={userEmail}
      tenantType={workspace.tenantType}
      canSwitchWorkspace={canSwitchWorkspace}
      onNavigate={handleShellNavigate}
    >
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {isSuspended ? (
          <div className="ws-card border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[var(--status-error)]">
            <div className="flex items-start gap-3">
              <ShieldAlert size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Akun reseller ini sedang ditangguhkan sementara. Pembuatan undangan dan publikasi
                KalaPoin dinonaktifkan. Akun Personal Anda tetap dapat digunakan seperti biasa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pl-0 pl-7">
              <Link
                href="/dashboard"
                className="ws-btn-secondary !min-h-[38px] !px-3.5 !text-xs whitespace-nowrap"
              >
                Dashboard Personal
              </Link>
              <button
                type="button"
                onClick={() => void refreshOverview()}
                className="ws-btn-secondary !min-h-[38px] !px-3.5 !text-xs whitespace-nowrap"
              >
                <RefreshCw size={13} aria-hidden="true" />
                Muat ulang
              </button>
            </div>
          </div>
        ) : null}

        {feedback ? (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {/* ── VIEW: BERANDA (Atelier Folio Desk) ── */}
        {view === "home" ? (
          <div className="space-y-6 sm:space-y-8">
            {/* Asymmetric Editorial Folio Spread + Brass KalaPoin Keepsake Medallion */}
            <header className="ws-folio-panel overflow-hidden p-5 sm:p-8 lg:p-9">
              <AtelierPaperWash variant="vellum" className="opacity-35 mix-blend-multiply" />
              <AtelierCornerOrnament
                variant="ukiran"
                position="tl"
                className="w-16 sm:w-24 opacity-25 pointer-events-none"
              />
              <AtelierBotanicalSprig
                variant="olive"
                className="hidden sm:block absolute -right-4 -top-6 w-28 lg:w-36 opacity-65 pointer-events-none"
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-6 lg:gap-8 items-center">
                <div className="space-y-3 min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a4f1b]">
                    Atelier Mitra Reseller
                  </p>
                  <h1 className="font-display text-3xl sm:text-[42px] font-medium leading-[1.05] tracking-[-0.025em] text-[#1c1312]">
                    Beranda <em className="italic text-[#5c1f24]">Studio</em>
                  </h1>
                  <p className="text-sm text-[#574842] max-w-lg leading-relaxed">
                    Ringkasan undangan klien, saldo KalaPoin, dan berkas yang perlu ditindaklanjuti hari ini.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isSuspended}
                      onClick={() => {
                        setFeedback(null);
                        setView("create");
                      }}
                      className="ws-btn-primary"
                    >
                      <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                      Buat undangan
                    </button>
                    <button
                      type="button"
                      onClick={() => void refreshOverview()}
                      disabled={loading}
                      aria-label="Segarkan data"
                      title="Segarkan"
                      className="ws-btn-secondary !px-3.5"
                    >
                      <RefreshCw
                        size={15}
                        className={loading ? "animate-spin" : ""}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline text-xs font-semibold">Segarkan</span>
                    </button>
                  </div>
                </div>

                {/* Tactile Velvet Espresso KalaPoin Ledger Plate */}
                <button
                  type="button"
                  onClick={() => setView("points")}
                  className="ws-ledger-plate overflow-hidden p-5 sm:p-6 text-left flex items-center gap-4 group transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.99] w-full"
                >
                  <AtelierCornerOrnament
                    variant="deco"
                    position="br"
                    className="w-16 opacity-30 mix-blend-screen"
                  />
                  <AtelierWaxSeal variant="gold" size="lg" className="kn-seal-float shrink-0">
                    <KalaPoinIcon size={22} variant="brand" aria-hidden />
                  </AtelierWaxSeal>
                  <div className="relative z-10 min-w-0 flex-1 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#e8c67c]">
                      Saldo KalaPoin
                    </p>
                    <p className="font-display text-3xl sm:text-[34px] font-medium text-[#fdf6e8] tabular-nums leading-none whitespace-nowrap">
                      {formatPoints(availablePoints)}
                    </p>
                    <p className="text-xs text-[#d6cabe] group-hover:text-[#f2d28b] inline-flex items-center gap-1 transition-colors pt-0.5 whitespace-nowrap">
                      Kelola &amp; top up
                      <ArrowRight size={12} aria-hidden="true" />
                    </p>
                  </div>
                </button>
              </div>
            </header>

            {/* Unified Cotton-Paper Editorial Ledger Strip (replaces boxy KPI grid) */}
            <section
              aria-label="Ringkasan angka"
              className="ws-folio-strip overflow-hidden grid grid-cols-3 divide-x divide-[#e2d3bd]"
            >
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("active");
                  setView("invitations");
                }}
                className="p-4 sm:p-6 text-left group hover:bg-[#faf3e8]/70 transition-colors flex flex-col gap-1.5 min-w-0"
              >
                <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ws-text-muted)] group-hover:text-[var(--ws-forest)] transition-colors truncate">
                  Aktif
                </span>
                <span className="font-display text-3xl sm:text-4xl font-medium text-[var(--ws-forest)] tabular-nums leading-none">
                  {activeCount}
                </span>
                <span className="text-[11px] text-[var(--ws-text-muted)] hidden sm:inline">
                  Undangan tayang
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter("draft");
                  setView("invitations");
                }}
                className="p-4 sm:p-6 text-left group hover:bg-[#faf3e8]/70 transition-colors flex flex-col gap-1.5 min-w-0"
              >
                <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ws-text-muted)] group-hover:text-[var(--ws-primary)] transition-colors truncate">
                  Draft
                </span>
                <span className="font-display text-3xl sm:text-4xl font-medium text-[var(--ws-text)] tabular-nums leading-none">
                  {draftCount}
                </span>
                <span className="text-[11px] text-[var(--ws-text-muted)] hidden sm:inline">
                  Sedang disusun
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter(expiredCount > 0 ? "expired" : "all");
                  setView("invitations");
                }}
                className="p-4 sm:p-6 text-left group hover:bg-[#faf3e8]/70 transition-colors flex flex-col gap-1.5 min-w-0"
              >
                <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ws-text-muted)] group-hover:text-[var(--ws-primary)] transition-colors truncate">
                  Tinjau
                </span>
                <span
                  className={`font-display text-3xl sm:text-4xl font-medium tabular-nums leading-none ${
                    attentionItems.length > 0 ? "text-[var(--status-warning)]" : "text-[var(--ws-text)]"
                  }`}
                >
                  {attentionItems.length}
                </span>
                <span className="text-[11px] text-[var(--ws-text-muted)] hidden sm:inline">
                  Perlu tindakan
                </span>
              </button>
            </section>

            <AtelierDivider variant="kawung" widthClass="w-32 sm:w-44" className="opacity-90" />

            {/* Attention Memo Slip */}
            {attentionItems.length > 0 ? (
              <section className="relative rounded-[20px] bg-[#fdf6e7] border border-[#dec69b] overflow-hidden shadow-[0_12px_28px_-20px_rgba(92,52,20,0.28)]">
                <AtelierSpecimenStamp
                  variant="specimen"
                  className="hidden sm:block absolute right-5 top-3 w-16 opacity-18 -rotate-6 pointer-events-none"
                />
                <div className="relative z-10 px-5 py-4 border-b border-[#e5d2ad] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AlertCircle size={17} className="text-[#9e5d10] shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-lg font-medium text-[#3b2116] truncate">
                      Catatan Perlu Perhatian
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#7a4f1b] tabular-nums shrink-0">
                    {attentionItems.length} berkas
                  </span>
                </div>
                <ul className="relative z-10 divide-y divide-[#ebdcb9]">
                  {attentionItems.map((item) => (
                    <li
                      key={item.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-display text-[17px] font-medium text-[#1c1312] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs sm:text-[13px] text-[#5e4c41]">{item.detail}</p>
                      </div>
                      <button
                        type="button"
                        onClick={item.onAction}
                        className="ws-btn-primary !min-h-[44px] sm:!min-h-[38px] !px-4 !text-xs self-start sm:self-auto shrink-0"
                      >
                        {item.ctaLabel}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* Recent invitations */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[var(--ws-text)]">Undangan terbaru</h2>
                {invitations.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("all");
                      setView("invitations");
                    }}
                    className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 text-xs font-semibold text-[var(--ws-primary)] hover:underline"
                  >
                    Lihat semua ({invitations.length})
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {recentInvitations.length === 0 ? (
                <div className="ws-card p-6 sm:p-8">
                  <EmptyState
                    title="Belum ada undangan"
                    description="Buat draft undangan pertama untuk pasangan tanpa memotong KalaPoin."
                    action={
                      <button
                        type="button"
                        disabled={isSuspended}
                        onClick={() => setView("create")}
                        className="ws-btn-primary"
                      >
                        <Plus size={16} aria-hidden="true" />
                        Buat undangan
                      </button>
                    }
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {recentInvitations.map((inv) => (
                    <ResellerInvitationCard
                      key={inv.id}
                      invitation={inv}
                      copied={copiedInvId === inv.id}
                      hasActiveClientLink={activeClientLinkInvIds.has(inv.id)}
                      clientSubmittedAt={submittedClientLinkByInvId.get(inv.id)?.submittedAt ?? null}
                      clientUpdatedAfterSubmit={submittedClientLinkByInvId.get(inv.id)?.updatedAfterSubmit ?? false}
                      isSuspended={isSuspended}
                      serverNowMs={serverNowMs}
                      onOpenDetail={handleOpenDetail}
                      onCopyLink={handleCopyPublicLink}
                      onPublish={handleOpenPublish}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}

        {/* ── VIEW: UNDANGAN (List) ── */}
        {view === "invitations" ? (
          <div className="space-y-5">
            <header className="ws-folio-panel overflow-hidden p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <AtelierPaperWash variant="vellum" className="opacity-30 mix-blend-multiply" />
              <AtelierCornerOrnament
                variant="ukiran"
                position="tr"
                className="w-20 sm:w-24 opacity-20 pointer-events-none"
              />
              <div className="relative z-10 space-y-1.5 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-[#7a4f1b]">
                  Koleksi Proyek
                </p>
                <h1 className="font-display text-3xl sm:text-[38px] font-medium leading-tight tracking-[-0.025em] text-[#1c1312]">
                  Undangan <em className="italic text-[#5c1f24]">Klien</em>
                </h1>
                <p className="text-sm text-[#574842] tabular-nums">
                  {activeCount} aktif · {draftCount} draft
                  {expiredCount > 0 ? ` · ${expiredCount} kedaluwarsa` : ""}
                </p>
              </div>
              <div className="relative z-10 flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void refreshOverview()}
                  disabled={loading}
                  aria-label="Segarkan daftar undangan"
                  title="Segarkan"
                  className="ws-btn-secondary !px-3.5"
                >
                  <RefreshCw
                    size={15}
                    className={loading ? "animate-spin" : ""}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  disabled={isSuspended}
                  onClick={() => {
                    setFeedback(null);
                    setView("create");
                  }}
                  className="ws-btn-primary"
                >
                  <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                  Buat undangan
                </button>
              </div>
            </header>

            {/* Controls: Underline status tabs + search + desktop Kartu/Tabel toggle */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-[var(--ws-border-subtle)]">
              <div
                className="flex items-center gap-6 overflow-x-auto no-scrollbar max-w-full"
                role="tablist"
                aria-label="Filter status undangan"
              >
                {(
                  [
                    ["all", "Semua"],
                    ["active", "Aktif"],
                    ["draft", "Draft"],
                    ["expired", "Kedaluwarsa"],
                  ] as const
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
                          layoutId="biz-status-underline"
                          transition={MOTION_SPRING.tab}
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--ws-primary)]"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 pb-2.5">
                <div className="relative flex-1 sm:w-64">
                  <Search
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ws-text-muted)]"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama atau tautan..."
                    aria-label="Cari undangan"
                    className="w-full min-h-[44px] sm:min-h-[38px] rounded-[8px] border border-[var(--ws-border)] bg-[var(--ws-surface)] pl-9 pr-3 !text-base sm:!text-sm text-[var(--ws-text)] placeholder:text-[var(--ws-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ws-accent)]/25"
                  />
                </div>

                {/* Desktop-only Kartu / Tabel toggle (default: Kartu) */}
                <div
                  className="hidden lg:inline-flex items-center gap-0.5 rounded-[8px] bg-[var(--ws-soft)] p-0.5 shrink-0"
                  role="group"
                  aria-label="Mode tampilan"
                >
                  <button
                    type="button"
                    aria-pressed={layoutMode === "cards"}
                    onClick={() => setLayoutMode("cards")}
                    className={`min-h-[44px] sm:min-h-0 sm:h-[34px] px-2.5 rounded-[8px] inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                      layoutMode === "cards"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    <LayoutGrid size={14} aria-hidden="true" />
                    Kartu
                  </button>
                  <button
                    type="button"
                    aria-pressed={layoutMode === "table"}
                    onClick={() => setLayoutMode("table")}
                    className={`min-h-[44px] sm:min-h-0 sm:h-[34px] px-2.5 rounded-[8px] inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                      layoutMode === "table"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    <List size={14} aria-hidden="true" />
                    Tabel
                  </button>
                </div>
              </div>
            </div>

            {filteredInvitations.length === 0 ? (
              <div className="ws-card p-6 sm:p-8">
                <EmptyState
                  title={
                    invitations.length === 0
                      ? "Belum ada undangan"
                      : "Tidak ada undangan yang cocok"
                  }
                  description={
                    invitations.length === 0
                      ? "Mulai buat draft undangan gratis untuk klien Anda."
                      : "Coba ubah filter status atau kata kunci pencarian."
                  }
                  action={
                    invitations.length === 0 ? (
                      <button
                        type="button"
                        disabled={isSuspended}
                        onClick={() => setView("create")}
                        className="ws-btn-primary"
                      >
                        <Plus size={16} aria-hidden="true" />
                        Buat undangan
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter("all");
                          setSearch("");
                        }}
                        className="ws-btn-secondary"
                      >
                        Reset filter
                      </button>
                    )
                  }
                />
              </div>
            ) : (
              <>
                {/* Cards always shown on mobile/tablet, and on desktop when layoutMode === "cards" */}
                <div
                  className={`grid grid-cols-1 xl:grid-cols-2 gap-4 ${
                    layoutMode === "table" ? "lg:hidden" : ""
                  }`}
                >
                  {filteredInvitations.map((inv) => (
                    <ResellerInvitationCard
                      key={inv.id}
                      invitation={inv}
                      copied={copiedInvId === inv.id}
                      hasActiveClientLink={activeClientLinkInvIds.has(inv.id)}
                      clientSubmittedAt={submittedClientLinkByInvId.get(inv.id)?.submittedAt ?? null}
                      clientUpdatedAfterSubmit={submittedClientLinkByInvId.get(inv.id)?.updatedAfterSubmit ?? false}
                      isSuspended={isSuspended}
                      serverNowMs={serverNowMs}
                      onOpenDetail={handleOpenDetail}
                      onCopyLink={handleCopyPublicLink}
                      onPublish={handleOpenPublish}
                    />
                  ))}
                </div>

                {/* Desktop optional clean table */}
                {layoutMode === "table" ? (
                  <div className="hidden lg:block ws-card overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[var(--ws-canvas)] border-b border-[var(--ws-border-subtle)] text-xs font-medium text-[var(--ws-text-muted)]">
                        <tr>
                          <th className="px-5 py-3.5">Undangan</th>
                          <th className="px-4 py-3.5">Acara</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Masa aktif</th>
                          <th className="px-5 py-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ws-border-subtle)]">
                        {filteredInvitations.map((inv) => {
                          const st = deriveResellerCardStatus(inv, serverNowMs);
                          const isLive = st.key === "active" || st.key === "expiring";
                          return (
                            <tr key={inv.id} className="hover:bg-[var(--ws-canvas)]/70 transition-colors">
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <InvitationThumbnail
                                    title={inv.title}
                                    preview={inv.preview}
                                    size="compact"
                                  />
                                  <div className="min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenDetail(inv)}
                                      className="font-semibold text-[var(--ws-text)] hover:text-[var(--ws-primary)] text-left truncate block max-w-[260px]"
                                    >
                                      {inv.title}
                                    </button>
                                    <p className="font-mono text-xs text-[var(--ws-text-muted)] truncate">
                                      /i/{inv.slug}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-xs text-[var(--ws-text-secondary)] tabular-nums whitespace-nowrap">
                                {inv.primaryEventDate ? formatIdDateShort(inv.primaryEventDate) : "-"}
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <StatusText tone={st.tone} label={st.label} />
                              </td>
                              <td className="px-4 py-3.5 text-xs text-[var(--ws-text-secondary)] tabular-nums whitespace-nowrap">
                                {inv.expiresAt ? formatIdDateShort(inv.expiresAt) : "-"}
                              </td>
                              <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenDetail(inv)}
                                    className="ws-btn-secondary !min-h-[44px] sm:!min-h-[34px] !px-3 !text-xs"
                                  >
                                    Detail
                                  </button>
                                  <Link
                                    href={`/dashboard/${inv.id}`}
                                    className="ws-btn-soft !min-h-[44px] sm:!min-h-[34px] !px-3 !text-xs"
                                    aria-label={`Edit ${inv.title}`}
                                  >
                                    <Pencil size={13} aria-hidden="true" />
                                  </Link>
                                  {isLive ? (
                                    <button
                                      type="button"
                                      onClick={() => void handleCopyPublicLink(inv)}
                                      className="ws-btn-soft !min-h-[44px] sm:!min-h-[34px] !px-3 !text-xs"
                                      aria-label={`Salin tautan ${inv.title}`}
                                    >
                                      {copiedInvId === inv.id ? (
                                        <Check size={13} className="text-[var(--status-success)]" aria-hidden="true" />
                                      ) : (
                                        <Copy size={13} aria-hidden="true" />
                                      )}
                                    </button>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {/* ── VIEW: UNIFIED INVITATION DETAIL HUB ── */}
        {view === "detail" && selectedInvitation ? (
          <ResellerInvitationDetail
            invitation={selectedInvitation}
            editLinks={editLinks}
            copiedId={copiedInvId}
            copiedShareLinkId={copiedShareLinkId}
            isSuspended={isSuspended}
            revokingLinkId={revokingLinkId}
            serverNowMs={serverNowMs}
            onBack={() => {
              setSelectedInvitationId(null);
              setView("invitations");
            }}
            onCopyPublicLink={(inv) => void handleCopyPublicLink(inv)}
            onCopyShareLink={handleCopySavedShareLink}
            onOpenCreateLink={(inv) => {
              setLinkTargetInv(inv);
              setGeneratedSharePath(null);
            }}
            onRevokeLink={(link) => setRevokeTarget(link)}
            onPublish={handleOpenPublish}
          />
        ) : view === "detail" ? (
          <div className="ws-card p-6 sm:p-8">
            <EmptyState
              title="Undangan tidak ditemukan"
              description="Undangan yang dipilih mungkin sudah dihapus atau diarsipkan."
              action={
                <button
                  type="button"
                  onClick={() => setView("invitations")}
                  className="ws-btn-primary"
                >
                  Kembali ke daftar undangan
                </button>
              }
            />
          </div>
        ) : null}

        {/* ── VIEW: BUAT UNDANGAN (Action flow, not a nav tab) ── */}
        {view === "create" ? (
          <div className="space-y-6 max-w-4xl">
            <button
              type="button"
              onClick={() => setView("invitations")}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-2 -ml-2 rounded-[10px] text-sm font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Kembali
            </button>

            <header className="space-y-1">
              <p className="ws-kicker">Draft Gratis</p>
              <h1 className="font-display text-3xl sm:text-[34px] font-medium tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
                Buat undangan baru
              </h1>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                Membuat draft sepenuhnya gratis. {formatPoints(RESELLER_POINT_POLICY.pointsPerPublish)} baru dipotong saat Anda menerbitkan undangan.
              </p>
            </header>

            <form onSubmit={(e) => void handleCreateDraft(e)} className="space-y-6">
              <section className="ws-card p-5 sm:p-6 space-y-4">
                <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">
                  Informasi pasangan &amp; acara
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="reseller-title" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                      Judul undangan *
                    </label>
                    <input
                      id="reseller-title"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Mis. Rahma & Dimas"
                      className="input-box"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="reseller-slug" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                      Tautan undangan (/i/...) *
                    </label>
                    <input
                      id="reseller-slug"
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => setSlug(e.target.value.toLowerCase())}
                      placeholder="rahma-dimas"
                      className="input-box font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="reseller-bride" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                      Nama panggilan mempelai wanita
                    </label>
                    <input
                      id="reseller-bride"
                      type="text"
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                      placeholder="Rahma"
                      className="input-box"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="reseller-groom" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                      Nama panggilan mempelai pria
                    </label>
                    <input
                      id="reseller-groom"
                      type="text"
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                      placeholder="Dimas"
                      className="input-box"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2 sm:max-w-xs">
                    <label htmlFor="reseller-date" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                      Tanggal acara utama
                    </label>
                    <input
                      id="reseller-date"
                      type="date"
                      value={weddingDate}
                      onChange={(e) => setWeddingDate(e.target.value)}
                      className="input-box w-full max-w-full min-w-0"
                    />
                  </div>
                </div>
              </section>

              <section className="ws-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">
                    Pilih desain awal
                  </h2>
                  <span className="text-xs text-[var(--ws-text-muted)]">
                    Bisa diganti kapan saja di editor
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {STARTER_TEMPLATE_OPTIONS.map((tpl) => {
                    const selected = starterKey === tpl.key;
                    const imgSrc = resolvePreviewImageUrl(tpl.previewImage, 640);
                    return (
                      <button
                        key={tpl.key}
                        type="button"
                        onClick={() => setStarterKey(tpl.key)}
                        aria-pressed={selected}
                        className={`text-left rounded-[12px] overflow-hidden border transition-all ${
                          selected
                            ? "border-[var(--ws-primary)] ring-2 ring-[var(--ws-primary)]/20 bg-[var(--ws-soft)]/50"
                            : "border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] hover:border-[var(--ws-border)]"
                        }`}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--ws-soft)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imgSrc}
                            alt={tpl.label}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-[50%_22%]"
                          />
                        </div>
                        <div className="p-2.5">
                          <p className="text-xs font-semibold text-[var(--ws-text)] truncate">
                            {tpl.label}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setView("invitations")}
                  className="ws-btn-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating || isSuspended || !title.trim() || !slug.trim()}
                  className="ws-btn-primary px-6"
                >
                  {creating ? "Membuat draft..." : "Buat draft undangan"}
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {/* ── VIEW: KALAPOIN (Balance, top-up packages, history + collapsible Cara Kerja KalaPoin) ── */}
        {view === "points" ? (
          <div className="space-y-6">
            <header className="space-y-1">
              <p className="ws-kicker">Saldo &amp; Transaksi</p>
              <h1 className="font-display text-3xl sm:text-[34px] font-medium tracking-[-0.02em] text-[var(--ws-text)] inline-flex items-center gap-2.5 leading-tight">
                <KalaPoinIcon size={26} variant="brand" aria-hidden />
                KalaPoin
              </h1>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                Kelola saldo KalaPoin, paket top-up dengan bonus, dan riwayat pemakaian.
              </p>
            </header>

            <LazyResellerPointsPanel
              workspaceId={workspace.id}
              accountStatus={workspace.status}
              invitations={invitations}
              initialSnapshot={pointSnapshot}
              midtransConfig={midtransConfig}
              onUpdated={() => void refreshOverview()}
            />

            {/* Collapsible policy section (merged from separate tab) */}
            <section className="ws-card overflow-hidden">
              <button
                type="button"
                aria-expanded={policyOpen}
                onClick={() => setPolicyOpen((v) => !v)}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--ws-canvas)] transition-colors"
              >
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">
                    Cara kerja KalaPoin
                  </h2>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Aturan tarif KalaPoin, masa aktif, bonus top-up, dan layanan tambahan.
                  </p>
                </div>
                <ChevronDown
                  size={18}
                  className={`text-[var(--ws-text-muted)] shrink-0 transition-transform ${
                    policyOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {policyOpen ? (
                <div className="px-5 pb-5 pt-2 border-t border-[var(--ws-border-subtle)] grid sm:grid-cols-2 gap-4 text-sm text-[var(--ws-text-secondary)]">
                  <div className="rounded-[12px] bg-[var(--ws-canvas)] p-4 space-y-1">
                    <p className="font-semibold text-[var(--ws-text)]">
                      1 publikasi = {formatPoints(RESELLER_POINT_POLICY.pointsPerPublish)}
                    </p>
                    <p className="text-xs leading-relaxed">
                      Berlaku untuk masa aktif penuh {RESELLER_POINT_POLICY.publicationMonths} bulan dengan seluruh template dan fitur standar terbuka.
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-[var(--ws-canvas)] p-4 space-y-1">
                    <p className="font-semibold text-[var(--ws-text)]">
                      Draft &amp; revisi gratis
                    </p>
                    <p className="text-xs leading-relaxed">
                      Buat draft, kirim tautan isi data ke pasangan, ubah foto, teks, atau ganti template tanpa biaya tambahan selama masa aktif berjalan.
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-[var(--ws-canvas)] p-4 space-y-1">
                    <p className="font-semibold text-[var(--ws-text)]">
                      Perpanjangan = {formatPoints(RESELLER_POINT_POLICY.pointsPerReactivation)}
                    </p>
                    <p className="text-xs leading-relaxed">
                      Saat masa aktif habis, seluruh data tamu dan ucapan tetap tersimpan dan bisa diaktifkan kembali kapan saja untuk 6 bulan baru.
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-[var(--ws-canvas)] p-4 space-y-1">
                    <p className="font-semibold text-[var(--ws-text)]">
                      KalaPoin tidak pernah hangus
                    </p>
                    <p className="text-xs leading-relaxed">
                      KalaPoin hasil top-up beserta bonusnya tidak kedaluwarsa dan dapat dipakai kapan saja untuk publikasi, perpanjangan, maupun add-on PhotoBooth/PhotoWall.
                    </p>
                  </div>
                </div>
              ) : null}
            </section>
          </div>
        ) : null}

        {/* ── VIEW: PROFIL USAHA (Accessed via Akun / Account menu) ── */}
        {view === "profile" ? (
          <div className="space-y-6 max-w-2xl">
            <header className="space-y-1">
              <p className="ws-kicker">Identitas Mitra</p>
              <h1 className="font-display text-3xl sm:text-[34px] font-medium tracking-[-0.02em] text-[var(--ws-text)] inline-flex items-center gap-2.5 leading-tight">
                <Store size={24} className="text-[var(--ws-primary)]" aria-hidden="true" />
                Profil usaha
              </h1>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                Identitas studio atau vendor yang ditampilkan pada pengaturan akun reseller Anda.
              </p>
            </header>

            <form onSubmit={(e) => void handleSaveProfile(e)} className="ws-card p-5 sm:p-6 space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="bp-name" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                  Nama usaha / studio
                </label>
                <input
                  id="bp-name"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="input-box"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="bp-city" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                    Kota domisili
                  </label>
                  <input
                    id="bp-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mis. Bandung"
                    className="input-box"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bp-wa" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                    Nomor WhatsApp
                  </label>
                  <input
                    id="bp-wa"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="input-box"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bp-email" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                  Email usaha
                </label>
                <input
                  id="bp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="halo@namausaha.id"
                  className="input-box"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bp-desc" className="text-xs font-medium text-[var(--ws-text-secondary)]">
                  Deskripsi singkat
                </label>
                <textarea
                  id="bp-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan singkat layanan undangan digital Anda..."
                  className="input-box !min-h-[96px] py-2.5"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--ws-border-subtle)]">
                <Link
                  href="/dashboard/account?ctx=business"
                  className="text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] underline underline-offset-4"
                >
                  Pengaturan akun pribadi
                </Link>
                <button
                  type="submit"
                  disabled={savingProfile || isSuspended}
                  className="ws-btn-primary px-6"
                >
                  {savingProfile ? "Menyimpan..." : "Simpan profil"}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </main>

      {/* Create Client Edit Link Modal */}
      <ModalDialog
        open={linkTargetInv !== null}
        size="md"
        title="Buat tautan isi data client"
        description={
          linkTargetInv
            ? `Pasangan dapat mengisi bagian yang diizinkan untuk "${linkTargetInv.title}" tanpa membuat akun.`
            : undefined
        }
        onClose={() => {
          setLinkTargetInv(null);
          setGeneratedSharePath(null);
        }}
      >
        {generatedSharePath ? (
          <div className="space-y-4">
            <InlineFeedback
              kind="success"
              message="Tautan siap dibagikan ke pasangan dan tersimpan di detail undangan agar bisa disalin atau dikirim ulang kapan saja selama masih aktif."
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={
                  typeof window !== "undefined"
                    ? `${window.location.origin}${generatedSharePath}`
                    : generatedSharePath
                }
                className="input-box font-mono !text-base sm:!text-xs flex-1 min-w-0"
              />
              <button
                type="button"
                onClick={() => void copyShareUrl(generatedSharePath)}
                className="ws-btn-primary shrink-0"
              >
                {copiedPath ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                {copiedPath ? "Tersalin" : "Salin"}
              </button>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--ws-border-subtle)]">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  [
                    `Halo Kak, berikut tautan ${linkLabel.trim() || "isi data"} untuk undangan *${linkTargetInv?.title ?? "Pernikahan"}*:`,
                    "",
                    typeof window !== "undefined"
                      ? `${window.location.origin}${generatedSharePath}`
                      : generatedSharePath,
                    "",
                    "Silakan dibuka langsung dari HP tanpa perlu membuat akun. Jika sudah selesai mengisi, klik tombol *Selesai & Serahkan* di bagian atas ya.",
                  ].join("\n")
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ws-btn-soft"
              >
                <MessageCircle size={14} aria-hidden="true" />
                Kirim WhatsApp
              </a>
              <Link
                href={generatedSharePath}
                target="_blank"
                rel="noopener noreferrer"
                className="ws-btn-secondary"
              >
                <ExternalLink size={14} aria-hidden="true" />
                Buka tautan
              </Link>
              <button
                type="button"
                onClick={() => {
                  setLinkTargetInv(null);
                  setGeneratedSharePath(null);
                }}
                className="ws-btn-primary"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleCreateEditLink(e)} className="space-y-5">
            {!whatsapp.trim() ? (
              <div className="rounded-[16px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--status-warning)]">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="leading-relaxed">
                    Nomor WhatsApp usaha belum diisi. Lengkapi agar tombol &ldquo;Kabari lewat
                    WhatsApp&rdquo; tersedia untuk klien saat selesai mengisi atau tautan kedaluwarsa.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLinkTargetInv(null);
                    setGeneratedSharePath(null);
                    setView("profile");
                  }}
                  className="font-semibold underline underline-offset-4 whitespace-nowrap shrink-0 text-left sm:text-right min-h-[36px] inline-flex items-center"
                >
                  Isi di Profil Usaha
                </button>
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#4a3d35]">
                Pilih jenis tautan cepat
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setLinkLabel("Tautan Utama Pasangan");
                    setLinkExpiryMode("event_plus_30");
                    setLinkScopes([...COUPLE_MAIN_LINK_SCOPES]);
                  }}
                  className={`rounded-[16px] border p-3.5 text-left transition-all space-y-1 ${
                    linkLabel === "Tautan Utama Pasangan"
                      ? "border-[#5c1f24] bg-[#f9efe0] shadow-[0_6px_16px_-12px_rgba(92,31,36,0.35)]"
                      : "border-[#d8c6ae] bg-[#faf4ea] hover:border-[#5c1f24]"
                  }`}
                >
                  <span className="block text-xs font-semibold text-[#1e1512]">
                    Link Utama Pasangan
                  </span>
                  <span className="block text-xs text-[#6c5b50] leading-relaxed">
                    Siapkan data, kelola tamu, RSVP, ucapan, dan PhotoWall (acara + 30 hari).
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLinkLabel("Tautan Panitia Acara");
                    setLinkExpiryMode("fixed");
                    setLinkDays("14");
                    setLinkScopes([...COMMITTEE_LINK_SCOPES]);
                  }}
                  className={`rounded-[16px] border p-3.5 text-left transition-all space-y-1 ${
                    linkLabel === "Tautan Panitia Acara"
                      ? "border-[#5c1f24] bg-[#f9efe0] shadow-[0_6px_16px_-12px_rgba(92,31,36,0.35)]"
                      : "border-[#d8c6ae] bg-[#faf4ea] hover:border-[#5c1f24]"
                  }`}
                >
                  <span className="block text-xs font-semibold text-[#1e1512]">
                    Link Panitia
                  </span>
                  <span className="block text-xs text-[#6c5b50] leading-relaxed">
                    Akses terbatas: lihat tamu, bagikan, RSVP, ucapan, dan PhotoWall.
                  </span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="el-label" className="text-xs font-semibold text-[#4a3d35]">
                Label tautan
              </label>
              <input
                id="el-label"
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                className="input-box"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#4a3d35]">
                Masa berlaku tautan
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <label
                  className={`rounded-[16px] border p-3.5 flex items-start gap-3 cursor-pointer transition-all ${
                    linkExpiryMode === "event_plus_30"
                      ? "border-[#5c1f24] bg-[#f9efe0] shadow-[0_6px_16px_-12px_rgba(92,31,36,0.32)]"
                      : "border-[#d8c6ae] bg-[#fffdf9] hover:border-[#b99e7d]"
                  }`}
                >
                  <input
                    type="radio"
                    name="el-expiry-mode"
                    checked={linkExpiryMode === "event_plus_30"}
                    onChange={() => setLinkExpiryMode("event_plus_30")}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 h-5 w-5 rounded-full border-2 shrink-0 inline-flex items-center justify-center transition-colors ${
                      linkExpiryMode === "event_plus_30"
                        ? "border-[#5c1f24] bg-[#fffdf9]"
                        : "border-[#c7b49b] bg-[#fffdf9]"
                    }`}
                  >
                    {linkExpiryMode === "event_plus_30" ? (
                      <span className="h-2.5 w-2.5 rounded-full bg-[#5c1f24]" />
                    ) : null}
                  </span>
                  <span className="space-y-0.5 min-w-0">
                    <span className="block text-xs font-semibold text-[#1e1512]">
                      Ikuti tanggal acara (+30 hari)
                    </span>
                    <span className="block text-xs text-[#6c5b50] leading-relaxed">
                      Otomatis ikut berubah bila tanggal berubah. Tanpa tanggal: 14 hari.
                    </span>
                  </span>
                </label>
                <label
                  className={`rounded-[16px] border p-3.5 flex items-start gap-3 cursor-pointer transition-all ${
                    linkExpiryMode === "fixed"
                      ? "border-[#5c1f24] bg-[#f9efe0] shadow-[0_6px_16px_-12px_rgba(92,31,36,0.32)]"
                      : "border-[#d8c6ae] bg-[#fffdf9] hover:border-[#b99e7d]"
                  }`}
                >
                  <input
                    type="radio"
                    name="el-expiry-mode"
                    checked={linkExpiryMode === "fixed"}
                    onChange={() => setLinkExpiryMode("fixed")}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 h-5 w-5 rounded-full border-2 shrink-0 inline-flex items-center justify-center transition-colors ${
                      linkExpiryMode === "fixed"
                        ? "border-[#5c1f24] bg-[#fffdf9]"
                        : "border-[#c7b49b] bg-[#fffdf9]"
                    }`}
                  >
                    {linkExpiryMode === "fixed" ? (
                      <span className="h-2.5 w-2.5 rounded-full bg-[#5c1f24]" />
                    ) : null}
                  </span>
                  <span className="space-y-0.5 min-w-0">
                    <span className="block text-xs font-semibold text-[#1e1512]">
                      Jumlah hari tetap
                    </span>
                    <span className="block text-xs text-[#6c5b50] leading-relaxed">
                      Cocok untuk link panitia sementara (1–90 hari).
                    </span>
                  </span>
                </label>
              </div>
              {linkExpiryMode === "fixed" ? (
                <div className="space-y-1.5 sm:max-w-[180px] pt-1">
                  <label htmlFor="el-days" className="text-xs font-semibold text-[#4a3d35]">
                    Berlaku (hari)
                  </label>
                  <input
                    id="el-days"
                    type="number"
                    min={1}
                    max={90}
                    value={linkDays}
                    onChange={(e) => setLinkDays(e.target.value)}
                    className="input-box"
                  />
                </div>
              ) : null}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#4a3d35]">
                Izin yang diberikan pada tautan ini
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {ALLOWED_EDIT_LINK_SCOPES.map((scope) => {
                  const checked = linkScopes.includes(scope);
                  const photoWallOff =
                    scope === "photos_moderate" && !linkTargetInv?.addons?.photoWall;
                  return (
                    <label
                      key={scope}
                      className={`rounded-[16px] border p-3.5 flex items-start gap-3 cursor-pointer transition-all ${
                        checked
                          ? "border-[#5c1f24] bg-[#f9efe0] shadow-[0_6px_16px_-12px_rgba(92,31,36,0.28)]"
                          : "border-[#d8c6ae] bg-[#fffdf9] hover:border-[#b99e7d]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleScope(scope)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 h-5 w-5 rounded-[6px] border shrink-0 inline-flex items-center justify-center transition-colors ${
                          checked
                            ? "border-[#5c1f24] bg-[#5c1f24] text-[#fdf8f1]"
                            : "border-[#cbb495] bg-[#fffdf9] text-transparent"
                        }`}
                      >
                        <Check size={12} strokeWidth={2.7} />
                      </span>
                      <span className="space-y-0.5 min-w-0">
                        <span className="block text-xs font-semibold text-[#1e1512]">
                          {EDIT_LINK_SCOPE_LABELS[scope]}
                        </span>
                        <span className="block text-xs text-[#6c5b50] leading-relaxed">
                          {EDIT_LINK_SCOPE_HINTS[scope]}
                          {photoWallOff
                            ? " (Belum aktif pada undangan ini; otomatis tampil setelah PhotoWall aktif.)"
                            : ""}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap justify-end gap-2.5 pt-3 border-t border-[#e5d6c1]">
              <button
                type="button"
                onClick={() => setLinkTargetInv(null)}
                className="ws-btn-secondary w-full sm:w-auto"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creatingLink || linkScopes.length === 0 || isSuspended}
                className="ws-btn-primary w-full sm:w-auto"
              >
                <Link2 size={15} aria-hidden="true" />
                {creatingLink ? "Membuat..." : "Buat tautan"}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Confirm revoke edit link */}
      <ConfirmDialog
        open={revokeTarget !== null}
        title="Cabut tautan isi data?"
        description={
          revokeTarget
            ? `Tautan "${revokeTarget.label}" tidak dapat lagi digunakan oleh pasangan untuk memperbarui data.`
            : ""
        }
        confirmLabel="Cabut tautan"
        destructive
        busy={revokingLinkId !== null}
        onCancel={() => setRevokeTarget(null)}
        onConfirm={() => {
          if (revokeTarget) void handleConfirmRevokeLink(revokeTarget);
        }}
      />

      {/* Publish / Reactivate Dialog */}
      <ResellerPublishDialog
        open={publishTarget !== null}
        workspaceId={workspace.id}
        target={publishTarget}
        availablePoints={availablePoints}
        accountStatus={workspace.status}
        onClose={() => setPublishTarget(null)}
        onTopUpPoints={() => {
          setPublishTarget(null);
          setView("points");
        }}
        onPublished={() => {
          setPublishTarget(null);
          void refreshOverview();
        }}
      />
    </WorkspaceShell>
  );
}
