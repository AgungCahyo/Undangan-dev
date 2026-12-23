"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  Pencil,
  Save,
  Send,
  RotateCcw,
  ExternalLink,
  Users,
  ImagePlus,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { themeNames, type ThemeName } from "@/src/data/theme";
import {
  validateInvitationDocument,
  type InvitationDocumentV1,
} from "@/src/modules/invitations/schema";
import {
  canRedo,
  canUndo,
  commitEditorHistory,
  createEditorHistory,
  redoEditorHistory,
  resetEditorHistory,
  undoEditorHistory,
} from "@/src/modules/editor/history";
import type { DashboardInvitationDetail } from "@/src/modules/invitations/supabase-repository";
import {
  derivePublicationLifecycleStatus,
  evaluatePublicationReadiness,
  getPublicationStatusLabel,
} from "@/src/modules/invitations/readiness";
import { getErrorMessage } from "@/src/lib/errors";
import { stopAllActiveAudio } from "@/src/lib/audio-coordinator";
import { InvitationContentEditors } from "./editor/InvitationContentEditors";
import { SectionTabs } from "@/src/components/ui/SectionTabs";
import { MusicStudioPanel } from "./editor/MusicStudioPanel";
import type { AutosaveState } from "./editor/VisualEditorStudio";
import { InvitationBuilder } from "./builder/InvitationBuilder";
import { LoadingRows, WorkspacePageSkeleton } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import {
  disablePremiumFeaturesNonDestructively,
  evaluatePremiumPublishConflicts,
  type PremiumFeatureConflict,
} from "@/src/modules/billing/premium-features";

const DocumentRenderer = dynamic(
  () => import("@/src/components/invitation/DocumentRenderer").then((m) => m.DocumentRenderer),
  { loading: () => <WorkspacePageSkeleton variant="flow" /> }
);
const InvitationOperationsPanel = dynamic(
  () =>
    import("./operations/InvitationOperationsPanel").then((m) => m.InvitationOperationsPanel),
  { loading: () => <LoadingRows rows={5} /> }
);
const MediaLibraryPanel = dynamic(
  () => import("./media/MediaLibraryPanel").then((m) => m.MediaLibraryPanel),
  { loading: () => <LoadingRows rows={4} /> }
);
const VisualEditorStudio = dynamic(
  () => import("./editor/VisualEditorStudio").then((m) => m.VisualEditorStudio),
  { loading: () => <WorkspacePageSkeleton variant="flow" />, ssr: false }
);

interface InvitationWorkspaceClientProps {
  initialDetail: DashboardInvitationDetail;
  initialTab?: string;
  tenantType?: "personal" | "reseller" | "whitelabel";
}

const SECTION_LABELS: Record<string, string> = {
  couple: "Profil Mempelai",
  quote: "Kutipan Pembuka",
  events: "Detail Acara",
  countdown: "Hitung Mundur",
  image_break: "Jeda Foto",
  story: "Kisah Kami",
  gallery: "Galeri Foto",
  rsvp: "Formulir RSVP",
  wishes: "Ucapan & Doa",
  catch_the_love: "Mini Game Catch the Love",
  digital_gift: "Tanda Kasih",
  closing: "Penutup",
  custom: "Bagian Kustom",
};

export function InvitationWorkspaceClient({
  initialDetail,
  initialTab,
  tenantType = "personal",
}: InvitationWorkspaceClientProps) {
  const router = useRouter();
  const toast = useToast();
  const isResellerWorkspace = tenantType === "reseller" || tenantType === "whitelabel";
  const dashboardHomeHref = isResellerWorkspace ? "/business/dashboard" : "/dashboard";
  const [detail, setDetail] = useState<DashboardInvitationDetail>(initialDetail);
  const [history, setHistory] = useState(() => createEditorHistory(initialDetail.draftDocument));
  const draftDoc = history.present;
  const [viewMode, setViewMode] = useState<
    "builder" | "visual" | "edit" | "operations" | "preview"
  >(
    initialTab === "operations"
      ? "operations"
      : initialTab === "edit"
        ? "edit"
        : initialTab === "preview"
          ? "preview"
          : initialTab === "visual"
            ? "visual"
            : "builder"
  );
  const [activeTab, setActiveTab] = useState<
    "general" | "music" | "couple" | "sections" | "media" | "revisions"
  >("general");
  const [pickerState, setPickerState] = useState<{
    currentUrl: string;
    onSelect: (url: string) => void;
  } | null>(null);

  useEffect(() => {
    stopAllActiveAudio({ resetTime: true });
    return () => {
      stopAllActiveAudio({ resetTime: true });
    };
  }, [viewMode]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [revertingRev, setRevertingRev] = useState<number | null>(null);
  const [autosaveState, setAutosaveState] = useState<AutosaveState>("idle");
  const [autosaveError, setAutosaveError] = useState<string | null>(null);
  const [recoveredDraft, setRecoveredDraft] = useState<{
    document: InvitationDocumentV1;
    savedAt: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [showReadiness, setShowReadiness] = useState(initialTab === "publish");
  const [premiumPublishConflicts, setPremiumPublishConflicts] = useState<
    PremiumFeatureConflict[] | null
  >(null);
  const [justPublished, setJustPublished] = useState(false);
  const [billingBlockedError, setBillingBlockedError] = useState<string | null>(null);

  const canEdit = detail.role === "owner" || detail.role === "editor";
  const { invitation } = detail;
  const readiness = useMemo(
    () => evaluatePublicationReadiness(draftDoc, invitation.slug),
    [draftDoc, invitation.slug]
  );
  const premiumEval = useMemo(
    () => evaluatePremiumPublishConflicts(draftDoc, detail.entitlements),
    [draftDoc, detail.entitlements]
  );
  const effectiveSyncedLyricsEntitled = isResellerWorkspace || detail.entitlements.syncedLyrics;
  const effectiveMiniGameEntitled = isResellerWorkspace || detail.entitlements.miniGame;
  const effectivePhotoBoothEntitled = detail.entitlements.photoBooth;
  const effectivePhotoWallEntitled = detail.entitlements.photoWall;
  const effectivePremiumAllowed = isResellerWorkspace || premiumEval.allowed;
  const lifecycleStatus = derivePublicationLifecycleStatus({
    dbStatus: invitation.status,
    expiresAt: invitation.expiresAt,
    ready: readiness.ready,
  });
  const packageTierLabel = isResellerWorkspace
    ? lifecycleStatus === "expired"
      ? "Kedaluwarsa (Aktivasi 1 Poin)"
      : lifecycleStatus === "published"
        ? "Reseller Poin (6 Bulan)"
        : "Draft Gratis (1 Poin saat terbit)"
    : detail.entitlements.premiumTemplates
      ? "Premium"
      : detail.entitlements.canPublish || invitation.isLegacyRoot
        ? "Basic"
        : "Draft Gratis";
  const lifecycleLabel = getPublicationStatusLabel(lifecycleStatus);

  const recoveryStorageKey = `kalanikah:draft-recovery:${invitation.id}`;
  const draftRevisionRef = useRef<string | null>(initialDetail.invitation.draftRevisionId ?? null);
  const latestDocRef = useRef<InvitationDocumentV1>(initialDetail.draftDocument);
  const dirtyVersionRef = useRef<number>(0);
  const savedVersionRef = useRef<number>(0);
  const inFlightSaveRef = useRef<boolean>(false);
  const pendingSaveAfterFlightRef = useRef<boolean>(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recoveryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRecoveryDocRef = useRef<InvitationDocumentV1 | null>(null);
  const isConflictRef = useRef<boolean>(false);

  useEffect(() => {
    isConflictRef.current = autosaveState === "conflict";
  }, [autosaveState]);

  useEffect(() => {
    latestDocRef.current = draftDoc;
  }, [draftDoc]);

  // Offer local unsaved draft recovery if newer than server updatedAt
  useEffect(() => {
    if (!canEdit) return;
    let active = true;
    try {
      const raw = localStorage.getItem(recoveryStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { document?: unknown; savedAt?: string };
      if (!parsed.document || !parsed.savedAt) return;
      const serverTime = Date.parse(initialDetail.invitation.updatedAt || "");
      const localTime = Date.parse(parsed.savedAt);
      if (Number.isFinite(serverTime) && Number.isFinite(localTime) && localTime <= serverTime) {
        localStorage.removeItem(recoveryStorageKey);
        return;
      }
      const validated = validateInvitationDocument(parsed.document);
      if (!validated.ok) {
        localStorage.removeItem(recoveryStorageKey);
        return;
      }
      if (JSON.stringify(validated.document) !== JSON.stringify(initialDetail.draftDocument)) {
        const nextRecovered = { document: validated.document, savedAt: parsed.savedAt };
        queueMicrotask(() => {
          if (active) setRecoveredDraft(nextRecovered);
        });
      }
    } catch {
      // Ignore storage access errors
    }
    return () => {
      active = false;
    };
    // Only check once per invitation mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitation.id, canEdit]);

  // Warn before closing tab with unsaved changes and flush pending local recovery
  useEffect(() => {
    if (!dirty || !canEdit) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (pendingRecoveryDocRef.current) {
        try {
          localStorage.setItem(
            recoveryStorageKey,
            JSON.stringify({
              document: pendingRecoveryDocRef.current,
              savedAt: new Date().toISOString(),
            })
          );
          pendingRecoveryDocRef.current = null;
        } catch {
          // ignore
        }
      }
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty, canEdit, recoveryStorageKey]);

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
      if (recoveryTimerRef.current) {
        clearTimeout(recoveryTimerRef.current);
        recoveryTimerRef.current = null;
      }
      if (pendingRecoveryDocRef.current) {
        try {
          localStorage.setItem(
            recoveryStorageKey,
            JSON.stringify({
              document: pendingRecoveryDocRef.current,
              savedAt: new Date().toISOString(),
            })
          );
          pendingRecoveryDocRef.current = null;
        } catch {
          // ignore
        }
      }
    };
  }, [recoveryStorageKey]);

  const clearLocalRecovery = () => {
    if (recoveryTimerRef.current) {
      clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
    pendingRecoveryDocRef.current = null;
    try {
      localStorage.removeItem(recoveryStorageKey);
    } catch {
      // ignore
    }
    setRecoveredDraft(null);
  };

  const persistLocalRecovery = (docToStore: InvitationDocumentV1) => {
    pendingRecoveryDocRef.current = docToStore;
    if (recoveryTimerRef.current) {
      clearTimeout(recoveryTimerRef.current);
    }
    recoveryTimerRef.current = setTimeout(() => {
      recoveryTimerRef.current = null;
      const snapshot = pendingRecoveryDocRef.current;
      pendingRecoveryDocRef.current = null;
      if (!snapshot) return;
      try {
        localStorage.setItem(
          recoveryStorageKey,
          JSON.stringify({ document: snapshot, savedAt: new Date().toISOString() })
        );
      } catch {
        // ignore quota / privacy mode errors
      }
    }, 300);
  };

  const clearAutosaveTimer = () => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
  };

  const runAutosave = async () => {
    if (!canEdit) return;
    if (inFlightSaveRef.current) {
      pendingSaveAfterFlightRef.current = true;
      return;
    }

    const versionToSave = dirtyVersionRef.current;
    const docSnapshot = latestDocRef.current;
    const validated = validateInvitationDocument(docSnapshot);
    if (!validated.ok) {
      setAutosaveState("error");
      setAutosaveError(validated.errors[0] ?? "Data dokumen belum valid.");
      return;
    }

    inFlightSaveRef.current = true;
    pendingSaveAfterFlightRef.current = false;
    setAutosaveState("saving");
    setAutosaveError(null);

    try {
      const res = await fetch(`/api/dashboard/invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document: validated.document,
          expectedDraftRevisionId: draftRevisionRef.current ?? undefined,
          kind: "autosave",
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        draftRevisionId?: string;
        updatedAt?: string;
        error?: string;
      };

      if (res.status === 409) {
        setAutosaveState("conflict");
        setAutosaveError(
          json.error || "Draft telah diubah di sesi lain. Muat ulang atau timpa untuk menyimpan."
        );
        return;
      }

      if (!res.ok || !json.ok || !json.draftRevisionId) {
        throw new Error(json.error || "Gagal menyimpan otomatis.");
      }

      draftRevisionRef.current = json.draftRevisionId;
      savedVersionRef.current = Math.max(savedVersionRef.current, versionToSave);

      setDetail((prev) => ({
        ...prev,
        invitation: {
          ...prev.invitation,
          title: validated.document.meta.title,
          draftRevisionId: json.draftRevisionId!,
          updatedAt: json.updatedAt ?? prev.invitation.updatedAt,
          hasUnpublishedChanges:
            prev.invitation.publishedRevisionId !== null &&
            prev.invitation.publishedRevisionId !== json.draftRevisionId,
        },
        draftDocument: validated.document,
      }));

      // Only clear dirty state if no newer edit happened while request was in flight
      if (versionToSave >= dirtyVersionRef.current) {
        setDirty(false);
        setAutosaveState("saved");
        setAutosaveError(null);
        clearLocalRecovery();
      } else {
        setAutosaveState("pending");
        pendingSaveAfterFlightRef.current = true;
      }
    } catch (err) {
      setAutosaveState("error");
      setAutosaveError(getErrorMessage(err, "Gagal menyimpan otomatis."));
    } finally {
      inFlightSaveRef.current = false;
      if (pendingSaveAfterFlightRef.current) {
        pendingSaveAfterFlightRef.current = false;
        scheduleAutosave(latestDocRef.current, 600);
      }
    }
  };

  const scheduleAutosave = (docToSave: InvitationDocumentV1, delayMs = 2000) => {
    clearAutosaveTimer();
    if (!canEdit) return;
    persistLocalRecovery(docToSave);

    setAutosaveState((prev) => (prev === "conflict" ? "conflict" : "pending"));
    setAutosaveError((prev) => (isConflictRef.current ? prev : null));

    autosaveTimerRef.current = setTimeout(() => {
      autosaveTimerRef.current = null;
      void runAutosave();
    }, delayMs);
  };

  const commitDraft = (
    nextDoc: InvitationDocumentV1,
    coalesceKey?: string,
    skipClone = false
  ) => {
    latestDocRef.current = nextDoc;
    dirtyVersionRef.current += 1;
    setHistory((prev) =>
      commitEditorHistory(prev, nextDoc, { coalesceKey, skipClone })
    );
    setDirty(true);
    setFeedback(null);
    scheduleAutosave(nextDoc);
  };

  const updateDraft = (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => {
    const nextDoc = updater(structuredClone(latestDocRef.current));
    commitDraft(nextDoc, coalesceKey, true);
  };

  const handleUndo = () => {
    if (!canEdit || !canUndo(history)) return;
    const nextHistory = undoEditorHistory(history);
    latestDocRef.current = nextHistory.present;
    dirtyVersionRef.current += 1;
    setHistory(nextHistory);
    setDirty(true);
    setFeedback(null);
    scheduleAutosave(nextHistory.present);
  };

  const handleRedo = () => {
    if (!canEdit || !canRedo(history)) return;
    const nextHistory = redoEditorHistory(history);
    latestDocRef.current = nextHistory.present;
    dirtyVersionRef.current += 1;
    setHistory(nextHistory);
    setDirty(true);
    setFeedback(null);
    scheduleAutosave(nextHistory.present);
  };

  const handleReloadLatest = async () => {
    clearAutosaveTimer();
    setSaving(true);
    try {
      const detailRes = await fetch(`/api/dashboard/invitations/${invitation.id}`, {
        cache: "no-store",
      });
      if (!detailRes.ok) throw new Error("Gagal memuat ulang draft terbaru.");
      const refreshed = (await detailRes.json()) as DashboardInvitationDetail;
      draftRevisionRef.current = refreshed.invitation.draftRevisionId ?? null;
      latestDocRef.current = refreshed.draftDocument;
      savedVersionRef.current = dirtyVersionRef.current;
      setDetail(refreshed);
      setHistory(resetEditorHistory(refreshed.draftDocument));
      setDirty(false);
      setAutosaveState("idle");
      setAutosaveError(null);
      clearLocalRecovery();
      const okMsg = "Draft terbaru berhasil dimuat ulang.";
      setFeedback({ kind: "ok", text: okMsg });
      toast.success(okMsg);
    } catch (err) {
      const errMsg = getErrorMessage(err, "Gagal memuat ulang.");
      setFeedback({ kind: "err", text: errMsg });
      toast.error(errMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async (forceOverwrite = false): Promise<boolean> => {
    if (!canEdit || saving) return false;
    clearAutosaveTimer();

    const docSnapshot = latestDocRef.current;
    const versionToSave = dirtyVersionRef.current;
    const validated = validateInvitationDocument(docSnapshot);
    if (!validated.ok) {
      setAutosaveState("error");
      const msg = validated.errors[0] ?? "Data dokumen belum valid.";
      setAutosaveError(msg);
      setFeedback({ kind: "err", text: msg });
      return false;
    }

    setSaving(true);
    inFlightSaveRef.current = true;
    setAutosaveState("saving");
    setAutosaveError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/dashboard/invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document: validated.document,
          expectedDraftRevisionId: forceOverwrite
            ? undefined
            : (draftRevisionRef.current ?? undefined),
          kind: "checkpoint",
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        draftRevisionId?: string;
        revisionNumber?: number;
        updatedAt?: string;
        error?: string;
      };

      if (res.status === 409 && !forceOverwrite) {
        setAutosaveState("conflict");
        const msg =
          json.error || "Draft telah diubah di sesi lain. Pilih muat ulang atau simpan paksa.";
        setAutosaveError(msg);
        setFeedback({ kind: "err", text: msg });
        return false;
      }

      if (!res.ok || !json.ok || !json.draftRevisionId) {
        throw new Error(json.error || "Gagal menyimpan draft.");
      }

      draftRevisionRef.current = json.draftRevisionId;
      savedVersionRef.current = Math.max(savedVersionRef.current, versionToSave);

      setDetail((prev) => ({
        ...prev,
        invitation: {
          ...prev.invitation,
          title: validated.document.meta.title,
          draftRevisionId: json.draftRevisionId!,
          updatedAt: json.updatedAt ?? prev.invitation.updatedAt,
          hasUnpublishedChanges:
            prev.invitation.publishedRevisionId !== null &&
            prev.invitation.publishedRevisionId !== json.draftRevisionId,
        },
        draftDocument: validated.document,
        revisions: [
          {
            id: json.draftRevisionId!,
            revisionNumber: json.revisionNumber ?? prev.revisions.length + 1,
            kind: "checkpoint",
            createdAt: json.updatedAt ?? new Date().toISOString(),
          },
          ...prev.revisions,
        ],
      }));
      if (versionToSave >= dirtyVersionRef.current) {
        setHistory((prev) => ({ ...prev, present: validated.document }));
        setDirty(false);
        setAutosaveState("saved");
        clearLocalRecovery();
      } else {
        setAutosaveState("pending");
      }
      const savedMsg = `Draft v${json.revisionNumber ?? ""} tersimpan. Versi publik belum berubah.`;
      setFeedback({
        kind: "ok",
        text: savedMsg,
      });
      toast.success(savedMsg);
      return true;
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menyimpan draft.");
      setAutosaveState("error");
      setAutosaveError(msg);
      setFeedback({ kind: "err", text: msg });
      toast.error(msg);
      return false;
    } finally {
      inFlightSaveRef.current = false;
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!canEdit || publishing) return;
    clearAutosaveTimer();
    setFeedback(null);

    if (!readiness.ready) {
      setShowReadiness(true);
      const msg = `Lengkapi ${readiness.missingCount} item pada Checklist Kesiapan Publikasi sebelum menerbitkan undangan.`;
      setFeedback({
        kind: "err",
        text: msg,
      });
      toast.warning(msg);
      return;
    }

    if (!effectivePremiumAllowed) {
      setPremiumPublishConflicts(premiumEval.conflicts);
      setFeedback({
        kind: "err",
        text: premiumEval.message,
      });
      toast.warning(premiumEval.message);
      return;
    }

    if (dirty || autosaveState === "pending") {
      const savedOk = await handleSaveDraft();
      if (!savedOk) return;
    }

    if (
      (isResellerWorkspace &&
        (invitation.status === "draft" || lifecycleStatus === "expired") &&
        !invitation.isLegacyRoot) ||
      (!isResellerWorkspace &&
        invitation.status === "draft" &&
        !detail.entitlements.canPublish &&
        !invitation.isLegacyRoot)
    ) {
      router.push(`/dashboard/${invitation.id}/publish`);
      return;
    }

    setPublishing(true);
    setBillingBlockedError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitation.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        conflicts?: PremiumFeatureConflict[];
        publishedRevisionId?: string;
        publishedAt?: string;
        expiresAt?: string | null;
        graceEndsAt?: string | null;
        error?: string;
      };
      if (res.status === 402) {
        router.push(`/dashboard/${invitation.id}/publish`);
        return;
      }
      if (res.status === 403 && json.code === "PREMIUM_ENTITLEMENT_REQUIRED") {
        setPremiumPublishConflicts(json.conflicts ?? premiumEval.conflicts);
        setFeedback({
          kind: "err",
          text: json.error || premiumEval.message,
        });
        return;
      }
      if (!res.ok || !json.ok || !json.publishedRevisionId) {
        throw new Error(json.error || "Gagal mempublikasikan undangan.");
      }

      setPremiumPublishConflicts(null);
      setBillingBlockedError(null);
      setJustPublished(true);
      draftRevisionRef.current = json.publishedRevisionId;
      setDetail((prev) => ({
        ...prev,
        invitation: {
          ...prev.invitation,
          status: "published",
          draftRevisionId: json.publishedRevisionId!,
          publishedRevisionId: json.publishedRevisionId!,
          publishedAt: json.publishedAt ?? new Date().toISOString(),
          expiresAt: json.expiresAt ?? prev.invitation.expiresAt ?? null,
          graceEndsAt: json.graceEndsAt ?? prev.invitation.graceEndsAt ?? null,
          hasUnpublishedChanges: false,
        },
        publishedDocument: structuredClone(draftDoc),
      }));
      const pubOkMsg =
        "Selamat! Undanganmu sudah resmi diterbitkan dan siap dibagikan kepada tamu.";
      setFeedback({
        kind: "ok",
        text: pubOkMsg,
      });
      toast.success(pubOkMsg);
      router.refresh();
    } catch (err) {
      const errMsg = getErrorMessage(err, "Gagal mempublikasikan undangan.");
      setFeedback({ kind: "err", text: errMsg });
      toast.error(errMsg);
    } finally {
      setPublishing(false);
    }
  };

  const handleRevert = async (revisionNumber: number) => {
    if (!canEdit || revertingRev !== null) return;
    clearAutosaveTimer();
    setRevertingRev(revisionNumber);
    setFeedback(null);

    try {
      const res = await fetch(`/api/dashboard/invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revertToRevisionNumber: revisionNumber }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal memulihkan revisi.");
      }

      const detailRes = await fetch(`/api/dashboard/invitations/${invitation.id}`, {
        cache: "no-store",
      });
      if (detailRes.ok) {
        const refreshed = (await detailRes.json()) as DashboardInvitationDetail;
        draftRevisionRef.current = refreshed.invitation.draftRevisionId ?? null;
        setDetail(refreshed);
        setHistory(resetEditorHistory(refreshed.draftDocument));
        setDirty(false);
        setAutosaveState("idle");
        setAutosaveError(null);
      }
      const okMsg = `Draft dipulihkan dari revisi v${revisionNumber}.`;
      setFeedback({
        kind: "ok",
        text: okMsg,
      });
      toast.success(okMsg);
    } catch (err) {
      const errMsg = getErrorMessage(err, "Gagal memulihkan revisi.");
      setFeedback({ kind: "err", text: errMsg });
      toast.error(errMsg);
    } finally {
      setRevertingRev(null);
    }
  };

  const quoteSection = draftDoc.sections.find((s) => s.type === "quote");
  const closingSection = draftDoc.sections.find((s) => s.type === "closing");

  const workspaceBanners = (
    <>
      {showReadiness && (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-5 py-4">
          <div className="max-w-6xl mx-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-[var(--accent)]">Checklist Kesiapan Publikasi</p>
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  Status publikasi ({lifecycleLabel}) dikelola terpisah dari status paket & tagihan.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href={`/dashboard/${invitation.id}/publish`}
                  className="font-body text-xs text-[var(--accent)] underline underline-offset-4 whitespace-nowrap"
                >
                  Halaman Publikasi
                </Link>
                <button
                  type="button"
                  onClick={() => setShowReadiness(false)}
                  aria-label="Tutup checklist kesiapan"
                  className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {readiness.checks.map((item) => (
                <li
                  key={item.key}
                  className="flex items-start gap-2 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
                >
                  {item.passed ? (
                    <CheckCircle2
                      size={14}
                      className="mt-0.5 shrink-0 text-[var(--accent)]"
                    />
                  ) : (
                    <AlertCircle size={14} className="mt-0.5 shrink-0 text-[var(--status-warning)]" />
                  )}
                  <div className="min-w-0">
                    <p className="font-body text-xs text-[var(--text-primary)]">{item.label}</p>
                    {!item.passed && item.hint && (
                      <p className="font-body text-[11px] text-[var(--text-tertiary)] mt-0.5">
                        {item.hint}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {recoveredDraft && canEdit && (
        <div className="border-b border-[var(--status-warning)]/35 bg-[var(--status-warning-bg)] px-5 py-2 flex flex-wrap items-center justify-center gap-3 font-body text-xs text-[var(--status-warning)]">
          <span>
            Ditemukan perubahan lokal belum tersimpan dari{" "}
            {new Date(recoveredDraft.savedAt).toLocaleString("id-ID")}.
          </span>
          <button
            type="button"
            onClick={() => {
              commitDraft(recoveredDraft.document);
              setRecoveredDraft(null);
              toast.info("Perubahan lokal dipulihkan.");
            }}
            className="underline font-medium hover:opacity-80"
          >
            Pulihkan
          </button>
          <button
            type="button"
            onClick={() => clearLocalRecovery()}
            className="hover:underline"
          >
            Buang
          </button>
        </div>
      )}

      {autosaveState === "conflict" && canEdit && (
        <div className="border-b border-[var(--status-error)]/35 bg-[var(--status-error-bg)] px-5 py-2 flex flex-wrap items-center justify-center gap-3 font-body text-xs text-[var(--status-error)]">
          <span>
            Perubahan belum berhasil disimpan karena undangan sedang diperbarui dari perangkat atau tab lain.
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleReloadLatest()}
            className="underline font-medium"
          >
            Muat Versi Terbaru
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveDraft(true)}
            className="border border-[var(--status-error)] bg-[var(--status-error)] text-white px-2.5 py-1 text-[11px]"
          >
            Tetap Simpan Versi Ini
          </button>
        </div>
      )}

      {!isResellerWorkspace &&
        ((premiumPublishConflicts && premiumPublishConflicts.length > 0 && !premiumEval.allowed) ||
          (showReadiness && !premiumEval.allowed)) && (() => {
        const activeConflicts = premiumPublishConflicts ?? premiumEval.conflicts;
        const hasTemplateConflict = activeConflicts.some((c) => c.featureKey === "premiumTemplate");
        const hasToggleableFeatureConflict = activeConflicts.some(
          (c) => c.featureKey === "syncedLyrics" || c.featureKey === "miniGame"
        );
        return (
          <div className="border-b border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-3">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 font-body text-xs text-[var(--text-primary)]">
              <div className="space-y-1 max-w-3xl">
                <p className="font-medium">
                  Draft menggunakan fitur Premium: {activeConflicts.map((c) => c.label).join(" · ")}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {hasTemplateConflict
                    ? "Anda bebas mendesain template ini di editor. Paket Premium diperlukan saat akan diterbitkan, atau gunakan template Gratis."
                    : "Musik latar tetap gratis. Anda bisa menonaktifkan Lirik Tersinkron & Mini Game sementara tanpa menghapus pengaturannya."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/dashboard/${invitation.id}/publish`}
                  className="btn-editorial-sm min-h-[34px] text-[11px] whitespace-nowrap"
                >
                  Lanjut ke Publikasi
                </Link>
                {canEdit && hasToggleableFeatureConflict && (
                  <button
                    type="button"
                    onClick={() => {
                      updateDraft(disablePremiumFeaturesNonDestructively);
                      setPremiumPublishConflicts(null);
                      const msg =
                        "Fitur Premium dinonaktifkan sementara (musik latar & seluruh pengaturan tetap tersimpan).";
                      setFeedback({
                        kind: "ok",
                        text: msg,
                      });
                      toast.success(msg);
                    }}
                    className="btn-editorial-sm min-h-[34px] text-[11px] whitespace-nowrap"
                  >
                    Nonaktifkan Sementara
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {feedback && (
        <div
          role={feedback.kind === "err" ? "alert" : "status"}
          className={`border-b px-5 py-2 text-center font-body text-xs ${
            feedback.kind === "err"
              ? "border-[var(--status-error)]/30 bg-[var(--status-error-bg)] text-[var(--status-error)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--accent)]"
          }`}
        >
          {feedback.text}
        </div>
      )}
    </>
  );

  return (
    <div
      className={
        viewMode === "visual"
          ? "h-[100dvh] overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col"
          : "min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col"
      }
    >
      {viewMode !== "visual" && viewMode !== "builder" && (
        <header
          className={`sticky top-0 ${
            viewMode === "preview" ? "z-[60]" : "z-30"
          } border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]`}
        >
          <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <Link
                href={dashboardHomeHref}
                className="inline-flex items-center gap-1.5 font-body text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <ArrowLeft size={14} strokeWidth={1.6} />
                Dashboard
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl md:text-2xl truncate text-[var(--text-primary)]">
                    {draftDoc.meta.title}
                  </h1>
                  <span className="border border-[var(--border)] px-2 py-0.5 font-body text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)] whitespace-nowrap shrink-0">
                    {lifecycleStatus === "published" && (dirty || invitation.hasUnpublishedChanges)
                      ? `${lifecycleLabel} · Ada perubahan belum ditayangkan`
                      : lifecycleLabel}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                    /i/{invitation.slug}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowReadiness((prev) => !prev)}
                    className={`inline-flex items-center gap-1 min-h-[32px] font-body text-xs whitespace-nowrap shrink-0 hover:underline ${
                      readiness.ready ? "text-[var(--accent)]" : "text-[var(--status-warning)]"
                    }`}
                  >
                    {readiness.ready ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                    <span className="tabular-nums">
                      {readiness.ready
                        ? "Kesiapan lengkap"
                        : `${readiness.missingCount} hal belum lengkap`}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex border border-[var(--border)] overflow-x-auto max-w-full">
                <button
                  type="button"
                  onClick={() => setViewMode("builder")}
                  className="inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0 px-3.5 py-2 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Pencil size={13} />
                  Edit Undangan
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("operations")}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0 px-3.5 py-2 font-body text-xs border-l border-[var(--border)] ${
                    viewMode === "operations"
                      ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Users size={13} />
                  Tamu &amp; RSVP
                </button>
              </div>

              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={`inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0 px-3.5 py-2 font-body text-xs border ${
                  viewMode === "preview"
                    ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                    : "border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                }`}
              >
                <Eye size={13} />
                Lihat Hasil
              </button>

              {canEdit && (
                <>
                  {(dirty || saving) && (
                    <button
                      type="button"
                      onClick={() => void handleSaveDraft()}
                      disabled={saving || !dirty}
                      className="btn-editorial inline-flex items-center gap-1.5 min-h-[40px] !w-auto !py-2 !px-4"
                    >
                      <Save size={13} />
                      {saving ? "Menyimpan..." : "Simpan"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handlePublish()}
                    disabled={publishing}
                    className="btn-editorial-filled inline-flex items-center gap-1.5 min-h-[40px] !w-auto !py-2 !px-4"
                  >
                    <Send size={13} />
                    {publishing ? "Menayangkan..." : "Tayangkan"}
                  </button>
                </>
              )}

              {invitation.status === "published" && (
                <Link
                  href={`/i/${invitation.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 min-h-[40px] font-body text-xs text-[var(--accent)] px-2 py-2 hover:underline"
                >
                  Buka Link Online
                  <ExternalLink size={12} />
                </Link>
              )}
            </div>
          </div>

          {workspaceBanners}
        </header>
      )}

      {viewMode === "builder" ? (
        <InvitationBuilder
          invitationId={invitation.id}
          invitationSlug={invitation.slug}
          tenantType={tenantType}
          document={draftDoc}
          canEdit={canEdit}
          isPublished={lifecycleStatus === "published"}
          isExpired={lifecycleStatus === "expired"}
          hasUnpublishedChanges={dirty || invitation.hasUnpublishedChanges}
          lifecycleLabel={lifecycleLabel}
          packageTierLabel={packageTierLabel}
          publishedAt={invitation.publishedAt}
          expiresAt={invitation.expiresAt}
          justPublished={justPublished}
          billingBlockedError={billingBlockedError}
          syncedLyricsEntitled={effectiveSyncedLyricsEntitled}
          miniGameEntitled={effectiveMiniGameEntitled}
          photoBoothEntitled={effectivePhotoBoothEntitled}
          readiness={readiness}
          premiumAllowed={effectivePremiumAllowed}
          premiumConflicts={premiumPublishConflicts ?? premiumEval.conflicts}
          premiumMessage={premiumEval.message}
          autosaveState={autosaveState}
          autosaveError={autosaveError}
          dirty={dirty}
          publishing={publishing}
          canUndo={canUndo(history)}
          canRedo={canRedo(history)}
          banners={workspaceBanners}
          initialStep={initialTab === "publish" ? "publish" : "content"}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onUpdateDocument={updateDraft}
          onDisablePremiumNonDestructive={() => {
            updateDraft(disablePremiumFeaturesNonDestructively);
            setPremiumPublishConflicts(null);
            const msg =
              "Fitur Premium dinonaktifkan sementara (musik latar & seluruh pengaturan tetap tersimpan). Anda sekarang dapat menerbitkan undangan.";
            setFeedback({
              kind: "ok",
              text: msg,
            });
            toast.success(msg);
          }}
          onPublish={() => handlePublish()}
          onOpenVisualStudio={() => setViewMode("visual")}
          onOpenOperations={() => setViewMode("operations")}
          onOpenMediaPicker={(currentUrl, onSelect) =>
            setPickerState({
              currentUrl,
              onSelect: (url) => {
                onSelect(url);
                setPickerState(null);
              },
            })
          }
        />
      ) : viewMode === "visual" ? (
        <VisualEditorStudio
          document={draftDoc}
          invitationSlug={invitation.slug}
          invitationId={invitation.id}
          canEdit={canEdit}
          entitlements={{
            ...detail.entitlements,
            syncedLyrics: effectiveSyncedLyricsEntitled,
            miniGame: effectiveMiniGameEntitled,
          }}
          canUndo={canUndo(history)}
          canRedo={canRedo(history)}
          undoCount={history.past.length}
          autosaveState={autosaveState}
          autosaveError={autosaveError}
          dirty={dirty}
          saving={saving}
          workspaceChrome={{
            title: draftDoc.meta.title,
            slug: invitation.slug,
            lifecycleLabel,
            hasUnpublishedChanges: invitation.hasUnpublishedChanges,
            isPublished: lifecycleStatus === "published",
            readinessReady: readiness.ready,
            readinessMissingCount: readiness.missingCount,
            showReadiness,
            publishing,
            onToggleReadiness: () => setShowReadiness((prev) => !prev),
            onOpenViewMode: (mode) => setViewMode(mode),
            onPublish: () => void handlePublish(),
          }}
          banners={workspaceBanners}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onManualSave={() => void handleSaveDraft()}
          onUpdateDocument={updateDraft}
          onCommitDocument={commitDraft}
          onOpenMediaPicker={(currentUrl, onSelect) =>
            setPickerState({
              currentUrl,
              onSelect: (url) => {
                onSelect(url);
                setPickerState(null);
              },
            })
          }
        />
      ) : viewMode === "preview" ? (
        <div className="flex-1 bg-[var(--bg-secondary)] flex flex-col">
          <DocumentRenderer
            document={draftDoc}
            invitationSlug={invitation.slug}
            invitationId={invitation.id}
            guestName="Tamu Undangan"
            photoBoothPlacement="outside"
            renderMode="preview"
            isPreview
            applyDocumentTheme
          />
        </div>
      ) : viewMode === "operations" ? (
        <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <InvitationOperationsPanel
            invitationId={invitation.id}
            invitationSlug={invitation.slug}
            role={detail.role}
            photoBoothEntitled={effectivePhotoBoothEntitled}
            photoWallEntitled={effectivePhotoWallEntitled}
            isResellerWorkspace={isResellerWorkspace}
          />
        </main>
      ) : (
        <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
          <SectionTabs
            ariaLabel="Bagian undangan"
            activeKey={activeTab}
            onChange={setActiveTab}
            items={[
              { key: "general", label: "Umum & Fitur" },
              { key: "music", label: "Musik" },
              { key: "couple", label: "Mempelai" },
              { key: "sections", label: "Acara & Konten" },
              { key: "media", label: "Media & Foto" },
              { key: "revisions", label: "Riwayat", count: detail.revisions.length },
            ]}
          />

          {activeTab === "general" && (
            <section className="grid gap-6 md:grid-cols-2 border border-[var(--border)] bg-[var(--bg-elevated)] p-6 md:p-8">
              <div>
                <label className="eyebrow block mb-2">Judul Undangan</label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={draftDoc.meta.title}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      meta: { ...d.meta, title: e.target.value },
                    }))
                  }
                  className="input-editorial"
                />
              </div>

              <div>
                <label className="eyebrow block mb-2">Tema Warna</label>
                <select
                  disabled={!canEdit}
                  value={draftDoc.theme.name}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      theme: { ...d.theme, name: e.target.value as ThemeName },
                    }))
                  }
                  className="input-editorial capitalize"
                >
                  {themeNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="eyebrow block mb-2">Deskripsi Undangan</label>
                <textarea
                  rows={2}
                  disabled={!canEdit}
                  value={draftDoc.meta.description}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      meta: { ...d.meta, description: e.target.value },
                    }))
                  }
                  className="input-editorial resize-none"
                />
              </div>

              <div>
                <label className="eyebrow block mb-2">Label Sampul</label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={draftDoc.cover.label}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      cover: { ...d.cover, label: e.target.value },
                    }))
                  }
                  className="input-editorial"
                />
              </div>

              <div>
                <label className="eyebrow block mb-2">Petunjuk Pembuka Segel</label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={draftDoc.cover.openHint}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      cover: { ...d.cover, openHint: e.target.value },
                    }))
                  }
                  className="input-editorial"
                />
              </div>

              <div>
                <label className="eyebrow block mb-2">Tanggal Utama (YYYY-MM-DD)</label>
                <input
                  type="date"
                  disabled={!canEdit}
                  value={draftDoc.wedding.date}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      wedding: { ...d.wedding, date: e.target.value },
                    }))
                  }
                  className="input-editorial"
                />
              </div>

              <div>
                <label className="eyebrow block mb-2">Teks Tanggal Tampil</label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={draftDoc.wedding.displayDate}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      wedding: { ...d.wedding, displayDate: e.target.value },
                    }))
                  }
                  className="input-editorial"
                />
              </div>

              <div className="md:col-span-2 border-t border-[var(--border-subtle)] pt-5 flex flex-wrap items-center gap-4">
                <div className="w-20 h-24 bg-[var(--bg-secondary)] shrink-0 overflow-hidden border border-[var(--border-subtle)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={draftDoc.cover.image}
                    alt="Foto sampul"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-2 flex-1 min-w-[200px]">
                  <p className="eyebrow">Foto Sampul Pembuka</p>
                  <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                    {draftDoc.cover.image}
                  </p>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        setPickerState({
                          currentUrl: draftDoc.cover.image,
                          onSelect: (url) => {
                            updateDraft((d) => ({ ...d, cover: { ...d.cover, image: url } }));
                            setPickerState(null);
                          },
                        })
                      }
                      className="btn-editorial inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-1.5 !px-3.5"
                    >
                      <ImagePlus size={13} />
                      Pilih / Unggah Sampul
                    </button>
                  )}
                </div>
              </div>

              <div className="md:col-span-2 border-t border-[var(--border-subtle)] pt-5 space-y-5">
                <div className="space-y-3">
                  <p className="eyebrow text-[var(--accent)]">Pengaturan Fitur Undangan</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {(
                      [
                        ["photoBooth", "Aktifkan PhotoBooth Tamu", draftDoc.features.photoBooth],
                        ["floatingBar", "Tampilkan Bar Navigasi Bawah", draftDoc.features.floatingBar],
                        [
                          "themeSwitch",
                          "Izinkan Tamu Ganti Tema Warna",
                          draftDoc.theme.allowGuestThemeSwitch,
                        ],
                      ] as const
                    ).map(([key, label, checked]) => (
                      <label
                        key={key}
                        className="flex items-center justify-between gap-3 border border-[var(--border-subtle)] px-4 py-3 cursor-pointer"
                      >
                        <span className="font-body text-sm text-[var(--text-primary)]">{label}</span>
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={checked}
                          onChange={(e) => {
                            const nextVal = e.target.checked;
                            updateDraft((d) =>
                              key === "themeSwitch"
                                ? { ...d, theme: { ...d.theme, allowGuestThemeSwitch: nextVal } }
                                : { ...d, features: { ...d.features, [key]: nextVal } }
                            );
                          }}
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {activeTab === "music" && (
            <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 md:p-8 max-w-2xl">
              <MusicStudioPanel
                invitationId={invitation.id}
                document={draftDoc}
                canEdit={canEdit}
                syncedLyricsEntitled={effectiveSyncedLyricsEntitled}
                onUpdateDocument={updateDraft}
              />
            </section>
          )}

          {activeTab === "couple" && (
            <section className="space-y-6">
              <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
                <label className="eyebrow block mb-2">Nama Pasangan Tampil (Sampul & Header)</label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={draftDoc.couple.displayPair}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      couple: { ...d.couple, displayPair: e.target.value },
                    }))
                  }
                  className="input-editorial"
                />
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {(["bride", "groom"] as const).map((side) => {
                  const person = draftDoc.couple[side];
                  const heading = side === "bride" ? "Mempelai Wanita" : "Mempelai Pria";
                  return (
                    <div
                      key={side}
                      className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
                    >
                      <p className="eyebrow text-[var(--accent)]">{heading}</p>
                      <div>
                        <label className="eyebrow block mb-1">Nama Lengkap</label>
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={person.fullName}
                          onChange={(e) =>
                            updateDraft((d) => ({
                              ...d,
                              couple: {
                                ...d.couple,
                                [side]: {
                                  ...d.couple[side],
                                  fullName: e.target.value,
                                  name: e.target.value,
                                },
                              },
                            }))
                          }
                          className="input-editorial"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="eyebrow block mb-1">Nama Panggilan</label>
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={person.shortName}
                            onChange={(e) =>
                              updateDraft((d) => ({
                                ...d,
                                couple: {
                                  ...d.couple,
                                  [side]: {
                                    ...d.couple[side],
                                    shortName: e.target.value,
                                    displayName: e.target.value,
                                  },
                                },
                              }))
                            }
                            className="input-editorial"
                          />
                        </div>
                        <div>
                          <label className="eyebrow block mb-1">Inisial Monogram</label>
                          <input
                            type="text"
                            maxLength={2}
                            disabled={!canEdit}
                            value={person.monogramInitial}
                            onChange={(e) =>
                              updateDraft((d) => ({
                                ...d,
                                couple: {
                                  ...d.couple,
                                  [side]: {
                                    ...d.couple[side],
                                    monogramInitial: e.target.value.toUpperCase(),
                                  },
                                },
                              }))
                            }
                            className="input-editorial uppercase"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="eyebrow block mb-1">Keterangan Orang Tua (1 baris per orang tua)</label>
                        <textarea
                          rows={2}
                          disabled={!canEdit}
                          value={person.parents.join("\n")}
                          onChange={(e) => {
                            const lines = e.target.value
                              .split("\n")
                              .map((s) => s.trim())
                              .filter(Boolean);
                            updateDraft((d) => ({
                              ...d,
                              couple: {
                                ...d.couple,
                                [side]: {
                                  ...d.couple[side],
                                  parents: lines.length > 0 ? lines : [person.parents[0] ?? ""],
                                },
                              },
                            }));
                          }}
                          className="input-editorial resize-none"
                        />
                      </div>
                      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-3.5">
                        <div className="w-14 h-16 bg-[var(--bg-secondary)] shrink-0 overflow-hidden border border-[var(--border-subtle)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={person.photo}
                            alt={person.displayName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="eyebrow">Foto Potret</p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                setPickerState({
                                  currentUrl: person.photo,
                                  onSelect: (url) => {
                                    updateDraft((d) => ({
                                      ...d,
                                      couple: {
                                        ...d.couple,
                                        [side]: { ...d.couple[side], photo: url },
                                      },
                                    }));
                                    setPickerState(null);
                                  },
                                })
                              }
                              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[var(--border)] px-3 py-1.5 font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                            >
                              <ImagePlus size={12} />
                              Ganti Foto
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === "sections" && (
            <section className="space-y-6">
              <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
                <p className="eyebrow text-[var(--accent)]">Visibilitas Bagian Undangan</p>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {draftDoc.sections.map((section, idx) => (
                    <label
                      key={section.id}
                      className="flex items-center justify-between gap-4 py-3 cursor-pointer"
                    >
                      <div>
                        <p className="font-body text-sm text-[var(--text-primary)]">
                          {SECTION_LABELS[section.type] ?? section.type}
                          {section.type === "catch_the_love" && !isResellerWorkspace && (
                            <span className="ml-2 font-body text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--status-warning)]">
                              · Premium
                            </span>
                          )}
                        </p>
                        <p className="font-body text-xs text-[var(--text-tertiary)]">
                          ID: {section.id}
                          {section.type === "catch_the_love" &&
                          !isResellerWorkspace &&
                          !detail.entitlements.miniGame
                            ? " · Pratinjau gratis; publikasi memerlukan paket Premium"
                            : ""}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={section.visible}
                        onChange={(e) =>
                          updateDraft((d) => {
                            const nextSections = [...d.sections];
                            nextSections[idx] = { ...nextSections[idx], visible: e.target.checked };
                            return { ...d, sections: nextSections };
                          })
                        }
                        className="h-4 w-4 accent-[var(--accent)]"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {quoteSection && quoteSection.type === "quote" && (
                <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
                  <p className="eyebrow text-[var(--accent)]">Kutipan Pembuka</p>
                  <div>
                    <label className="eyebrow block mb-1">Teks Kutipan</label>
                    <textarea
                      rows={2}
                      disabled={!canEdit}
                      value={quoteSection.props.text}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          sections: d.sections.map((s) =>
                            s.id === quoteSection.id && s.type === "quote"
                              ? { ...s, props: { ...s.props, text: e.target.value } }
                              : s
                          ),
                        }))
                      }
                      className="input-editorial resize-none"
                    />
                  </div>
                  <div>
                    <label className="eyebrow block mb-1">Terjemahan / Makna</label>
                    <textarea
                      rows={2}
                      disabled={!canEdit}
                      value={quoteSection.props.translation}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          sections: d.sections.map((s) =>
                            s.id === quoteSection.id && s.type === "quote"
                              ? { ...s, props: { ...s.props, translation: e.target.value } }
                              : s
                          ),
                        }))
                      }
                      className="input-editorial resize-none"
                    />
                  </div>
                </div>
              )}

              {closingSection && closingSection.type === "closing" && (
                <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
                  <p className="eyebrow text-[var(--accent)]">Bagian Penutup</p>
                  <div>
                    <label className="eyebrow block mb-1">Pesan Penutup</label>
                    <textarea
                      rows={3}
                      disabled={!canEdit}
                      value={closingSection.props.message}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          sections: d.sections.map((s) =>
                            s.id === closingSection.id && s.type === "closing"
                              ? { ...s, props: { ...s.props, message: e.target.value } }
                              : s
                          ),
                        }))
                      }
                      className="input-editorial resize-none"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="eyebrow block mb-1">Tanda Tangan Pasangan</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={closingSection.props.signatureHeading}
                        onChange={(e) =>
                          updateDraft((d) => ({
                            ...d,
                            sections: d.sections.map((s) =>
                              s.id === closingSection.id && s.type === "closing"
                                ? {
                                    ...s,
                                    props: { ...s.props, signatureHeading: e.target.value },
                                  }
                                : s
                            ),
                          }))
                        }
                        className="input-editorial"
                      />
                    </div>
                    <div>
                      <label className="eyebrow block mb-1">Catatan Keluarga</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={closingSection.props.familyNote}
                        onChange={(e) =>
                          updateDraft((d) => ({
                            ...d,
                            sections: d.sections.map((s) =>
                              s.id === closingSection.id && s.type === "closing"
                                ? { ...s, props: { ...s.props, familyNote: e.target.value } }
                                : s
                            ),
                          }))
                        }
                        className="input-editorial"
                      />
                    </div>
                  </div>
                </div>
              )}

              <InvitationContentEditors
                draftDoc={draftDoc}
                canEdit={canEdit}
                onUpdateDraft={updateDraft}
                onOpenMediaPicker={(currentUrl, onSelect) =>
                  setPickerState({
                    currentUrl,
                    onSelect: (url) => {
                      onSelect(url);
                      setPickerState(null);
                    },
                  })
                }
              />
            </section>
          )}

          {activeTab === "media" && (
            <MediaLibraryPanel invitationId={invitation.id} canEdit={canEdit} />
          )}

          {activeTab === "revisions" && (
            <section className="border border-[var(--border)] bg-[var(--bg-elevated)] divide-y divide-[var(--border-subtle)]">
              {detail.revisions.map((rev) => {
                const isDraft = rev.id === invitation.draftRevisionId;
                const isPublished = rev.id === invitation.publishedRevisionId;
                const kindLabel =
                  rev.kind === "published"
                    ? "Terbit"
                    : rev.kind === "checkpoint"
                      ? "Tersimpan"
                      : "Perubahan";
                return (
                  <div
                    key={rev.id}
                    className="p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg text-[var(--text-primary)]">
                          Versi {rev.revisionNumber}
                        </span>
                        <span className="eyebrow">{kindLabel}</span>
                        {isDraft && (
                          <span className="border border-[var(--border)] px-2 py-0.5 text-[10px] font-body uppercase tracking-[0.14em]">
                            Sedang Diedit
                          </span>
                        )}
                        {isPublished && (
                          <span className="border border-[var(--status-success)]/35 bg-[var(--status-success-bg)] text-[var(--status-success)] px-2 py-0.5 text-[10px] font-body uppercase tracking-[0.14em]">
                            Versi Terbit
                          </span>
                        )}
                      </div>
                      <p className="font-body text-xs text-[var(--text-tertiary)]">
                        {new Date(rev.createdAt).toLocaleString("id-ID")}
                      </p>
                    </div>

                    {canEdit && !isDraft && (
                      <button
                        type="button"
                        disabled={revertingRev !== null}
                        onClick={() => void handleRevert(rev.revisionNumber)}
                        className="btn-editorial inline-flex items-center gap-1.5 !w-auto !py-2 !px-3.5"
                      >
                        <RotateCcw size={13} />
                        {revertingRev === rev.revisionNumber
                          ? "Memulihkan..."
                          : "Pulihkan Versi Ini"}
                      </button>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </main>
      )}

      {pickerState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pemilih Media Undangan"
          className="fixed inset-0 z-[80] bg-black/65 overflow-y-auto p-4 sm:p-8"
        >
          <div className="max-w-3xl mx-auto bg-[var(--bg-primary)] border border-[var(--border)] p-5 sm:p-6">
            <MediaLibraryPanel
              invitationId={invitation.id}
              canEdit={canEdit}
              selectedUrl={pickerState.currentUrl}
              onSelectUrl={pickerState.onSelect}
              onClose={() => setPickerState(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
