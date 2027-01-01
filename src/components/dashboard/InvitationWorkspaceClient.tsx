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
import { InvitationBuilder, type AutosaveState } from "./builder/InvitationBuilder";
import type { BuilderStepId, FormSectionKey } from "./builder/builder-helpers";
import { flushSaveLoop } from "@/src/modules/editor/autosave-flush";
import {
  LoadingRows,
  ModalDialog,
  StatusText,
  WorkspacePageSkeleton,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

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

interface InvitationWorkspaceClientProps {
  initialDetail: DashboardInvitationDetail;
  initialTab?: string;
  initialStep?: string;
  initialSection?: string;
  tenantType?: "personal" | "reseller" | "whitelabel";
}

const VALID_BUILDER_STEPS: ReadonlySet<BuilderStepId> = new Set<BuilderStepId>([
  "template",
  "content",
  "photos",
  "personalization",
  "preview",
  "publish",
]);

const VALID_FORM_SECTIONS: ReadonlySet<FormSectionKey> = new Set<FormSectionKey>([
  "couple",
  "parents",
  "events",
  "story",
  "gift",
  "rsvp",
  "closing",
]);

function resolveInitialBuilderStep(
  rawStep?: string,
  rawTab?: string,
  isResellerWorkspace = false
): BuilderStepId {
  if (rawStep && VALID_BUILDER_STEPS.has(rawStep as BuilderStepId)) {
    if (!isResellerWorkspace && rawStep === "personalization") {
      return "preview";
    }
    return rawStep as BuilderStepId;
  }
  if (rawTab === "publish") return "publish";
  return "content";
}

function resolveInitialFormSection(rawSection?: string): FormSectionKey {
  if (rawSection && VALID_FORM_SECTIONS.has(rawSection as FormSectionKey)) {
    return rawSection as FormSectionKey;
  }
  return "couple";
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
  initialStep,
  initialSection,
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
    "builder" | "edit" | "operations" | "preview"
  >(
    initialTab === "operations"
      ? "operations"
      : initialTab === "edit"
        ? "edit"
        : initialTab === "preview"
          ? "preview"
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
  const [justPublished, setJustPublished] = useState(false);
  const [billingBlockedError, setBillingBlockedError] = useState<string | null>(null);
  const [flushingNav, setFlushingNav] = useState(false);
  const [pendingNavHref, setPendingNavHref] = useState<string | null>(null);
  const [navFlushError, setNavFlushError] = useState<string | null>(null);

  const canEdit = detail.role === "owner" || detail.role === "editor";
  const { invitation } = detail;
  const readiness = useMemo(
    () => evaluatePublicationReadiness(draftDoc, invitation.slug),
    [draftDoc, invitation.slug]
  );
  const effectiveSyncedLyricsEntitled = true;
  const effectiveMiniGameEntitled = true;
  const effectivePhotoBoothEntitled = detail.entitlements.photoBooth;
  const effectivePhotoWallEntitled = detail.entitlements.photoWall;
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
    : detail.entitlements.removeBranding
      ? "Paket Premium (Legacy)"
      : detail.entitlements.canPublish || invitation.isLegacyRoot
        ? "Paket Personal"
        : "Draft Undangan";
  const lifecycleLabel = getPublicationStatusLabel(lifecycleStatus);

  const recoveryStorageKey = `kalanikah:draft-recovery:${invitation.id}`;
  const draftRevisionRef = useRef<string | null>(initialDetail.invitation.draftRevisionId ?? null);
  const latestDocRef = useRef<InvitationDocumentV1>(initialDetail.draftDocument);
  const dirtyVersionRef = useRef<number>(0);
  const savedVersionRef = useRef<number>(0);
  const inFlightSaveRef = useRef<boolean>(false);
  const inFlightPromiseRef = useRef<Promise<boolean> | null>(null);
  const flushingRef = useRef<boolean>(false);
  const pendingSaveAfterFlightRef = useRef<boolean>(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recoveryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRecoveryDocRef = useRef<InvitationDocumentV1 | null>(null);
  const isConflictRef = useRef<boolean>(false);
  const autosaveErrorRef = useRef<string | null>(null);

  useEffect(() => {
    isConflictRef.current = autosaveState === "conflict";
  }, [autosaveState]);

  useEffect(() => {
    autosaveErrorRef.current = autosaveError;
  }, [autosaveError]);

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

  const runAutosave = async (): Promise<boolean> => {
    if (!canEdit) return true;
    if (inFlightSaveRef.current) {
      pendingSaveAfterFlightRef.current = true;
      return inFlightPromiseRef.current ?? false;
    }

    const versionToSave = dirtyVersionRef.current;
    const docSnapshot = latestDocRef.current;
    const validated = validateInvitationDocument(docSnapshot);
    if (!validated.ok) {
      const msg = validated.errors[0] ?? "Data dokumen belum valid.";
      setAutosaveState("error");
      setAutosaveError(msg);
      autosaveErrorRef.current = msg;
      return false;
    }

    inFlightSaveRef.current = true;
    pendingSaveAfterFlightRef.current = false;
    setAutosaveState("saving");
    setAutosaveError(null);
    autosaveErrorRef.current = null;

    const savePromise = (async (): Promise<boolean> => {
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
          const msg =
            json.error || "Draft telah diubah di sesi lain. Muat ulang atau timpa untuk menyimpan.";
          isConflictRef.current = true;
          setAutosaveState("conflict");
          setAutosaveError(msg);
          autosaveErrorRef.current = msg;
          return false;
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
          autosaveErrorRef.current = null;
          clearLocalRecovery();
        } else {
          setAutosaveState("pending");
          pendingSaveAfterFlightRef.current = true;
        }
        return true;
      } catch (err) {
        const msg = getErrorMessage(err, "Gagal menyimpan otomatis.");
        setAutosaveState("error");
        setAutosaveError(msg);
        autosaveErrorRef.current = msg;
        return false;
      } finally {
        inFlightSaveRef.current = false;
        inFlightPromiseRef.current = null;
        if (pendingSaveAfterFlightRef.current) {
          pendingSaveAfterFlightRef.current = false;
          if (!flushingRef.current) {
            scheduleAutosave(latestDocRef.current, 600);
          }
        }
      }
    })();

    inFlightPromiseRef.current = savePromise;
    return savePromise;
  };

  const flushAutosave = async (): Promise<boolean> => {
    clearAutosaveTimer();
    flushingRef.current = true;
    try {
      return await flushSaveLoop({
        canEdit,
        isConflict: () => isConflictRef.current,
        hasUnsavedVersion: () => dirtyVersionRef.current > savedVersionRef.current,
        getInFlightPromise: () => inFlightPromiseRef.current,
        runSaveNow: runAutosave,
      });
    } finally {
      flushingRef.current = false;
    }
  };

  const requestInternalNavigate = async (href: string) => {
    if (flushingNav) return;
    const needsFlush =
      canEdit &&
      (dirty ||
        dirtyVersionRef.current > savedVersionRef.current ||
        inFlightSaveRef.current ||
        autosaveState === "pending" ||
        autosaveState === "saving" ||
        autosaveState === "error" ||
        autosaveState === "conflict");

    if (!needsFlush) {
      stopAllActiveAudio({ resetTime: true });
      router.push(href);
      return;
    }

    setFlushingNav(true);
    setNavFlushError(null);
    const savedOk = await flushAutosave();
    setFlushingNav(false);

    if (savedOk) {
      setPendingNavHref(null);
      stopAllActiveAudio({ resetTime: true });
      router.push(href);
      return;
    }

    setPendingNavHref(href);
    setNavFlushError(
      autosaveErrorRef.current ||
        "Perubahan terbaru belum berhasil disimpan ke server. Periksa koneksi Anda lalu coba lagi."
    );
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

    const needsPublishCheckout =
      (isResellerWorkspace &&
        (invitation.status === "draft" || lifecycleStatus === "expired") &&
        !invitation.isLegacyRoot) ||
      (!isResellerWorkspace &&
        invitation.status === "draft" &&
        !detail.entitlements.canPublish &&
        !invitation.isLegacyRoot);

    if (needsPublishCheckout) {
      if (dirty || autosaveState === "pending") {
        const savedOk = await handleSaveDraft();
        if (!savedOk) return;
      }
      router.push(`/dashboard/${invitation.id}/publish`);
      return;
    }

    if (dirty || autosaveState === "pending") {
      const savedOk = await handleSaveDraft();
      if (!savedOk) return;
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
      if (!res.ok || !json.ok || !json.publishedRevisionId) {
        throw new Error(json.error || "Gagal mempublikasikan undangan.");
      }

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
        "Selamat! Undangan Anda sudah resmi diterbitkan dan siap dibagikan kepada tamu.";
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
        <div className="border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-5 py-4">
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
                  onClick={(e) => {
                    e.preventDefault();
                    void requestInternalNavigate(`/dashboard/${invitation.id}/publish`);
                  }}
                  className="font-body text-xs text-[var(--accent)] underline underline-offset-4 whitespace-nowrap inline-flex items-center min-h-[44px] sm:min-h-0"
                >
                  Halaman Publikasi
                </Link>
                <button
                  type="button"
                  onClick={() => setShowReadiness(false)}
                  aria-label="Tutup checklist kesiapan"
                  className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {readiness.checks.map((item) => (
                <li
                  key={item.key}
                  className="flex items-start gap-2 rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-3 py-2.5"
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
                      <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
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
            className="underline font-medium hover:opacity-80 min-h-[44px] sm:min-h-0 inline-flex items-center"
          >
            Pulihkan
          </button>
          <button
            type="button"
            onClick={() => clearLocalRecovery()}
            className="hover:underline min-h-[44px] sm:min-h-0 inline-flex items-center"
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
            className="underline font-medium min-h-[44px] sm:min-h-0 inline-flex items-center"
          >
            Muat Versi Terbaru
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveDraft(true)}
            className="rounded-lg border border-[var(--status-error)] bg-[var(--status-error)] text-white px-3 min-h-[44px] sm:min-h-0 sm:py-1 text-xs"
          >
            Tetap Simpan Versi Ini
          </button>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.kind === "err" ? "alert" : "status"}
          className={`border-b px-5 py-2 text-center font-body text-xs ${
            feedback.kind === "err"
              ? "border-[var(--status-error)]/30 bg-[var(--status-error-bg)] text-[var(--status-error)]"
              : "border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] text-[var(--ws-primary)]"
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
        viewMode === "preview"
          ? "kn-workspace h-[100dvh] overflow-hidden bg-[var(--ws-canvas)] text-[var(--ws-text)] flex flex-col"
          : "kn-workspace min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)] flex flex-col"
      }
    >
      {viewMode !== "builder" && (
        <>
          <header
            className={`sticky top-0 ${
              viewMode === "preview" ? "z-[60]" : "z-30"
            } shrink-0 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]/95 backdrop-blur-md`}
          >
            {/* Mobile compact single-row sticky app bar (< lg, ~52px tall) */}
            <div className="lg:hidden px-2 py-1 flex items-center gap-1 min-h-[50px]">
              <Link
                href={dashboardHomeHref}
                onClick={(e) => {
                  e.preventDefault();
                  void requestInternalNavigate(dashboardHomeHref);
                }}
                aria-label="Kembali ke Dashboard"
                className="min-h-[40px] min-w-[40px] shrink-0 rounded-[10px] inline-flex items-center justify-center text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
              >
                <ArrowLeft size={18} strokeWidth={1.8} />
              </Link>

              <div className="min-w-0 flex-1 pr-1">
                <h1 className="text-[13px] font-semibold tracking-[-0.01em] truncate text-[var(--ws-text)] leading-tight">
                  {draftDoc.meta.title}
                </h1>
                <p className="text-[11px] text-[var(--ws-text-muted)] truncate leading-tight">
                  {lifecycleStatus === "published" && (dirty || invitation.hasUnpublishedChanges)
                    ? `${lifecycleLabel} · Belum tayang`
                    : `${lifecycleLabel} · /i/${invitation.slug}`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewMode(viewMode === "preview" ? "operations" : "preview")}
                aria-label={viewMode === "preview" ? "Keluar dari Pratinjau" : "Lihat Hasil"}
                className={
                  viewMode === "preview"
                    ? "ws-btn-primary !min-h-[40px] !min-w-[40px] !px-2 !text-xs shrink-0"
                    : "ws-btn-secondary !min-h-[40px] !min-w-[40px] !px-2 !text-xs shrink-0"
                }
              >
                {viewMode === "preview" ? <Pencil size={15} /> : <Eye size={15} />}
              </button>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => void handlePublish()}
                  disabled={publishing}
                  className="ws-btn-primary !min-h-[40px] !px-2.5 !text-xs shrink-0 whitespace-nowrap"
                >
                  <Send size={13} />
                  <span>{publishing ? "..." : "Terbitkan"}</span>
                </button>
              )}
            </div>

            {/* Desktop full sticky header (lg+) */}
            <div className="hidden lg:flex max-w-6xl mx-auto px-6 py-3.5 items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <Link
                  href={dashboardHomeHref}
                  onClick={(e) => {
                    e.preventDefault();
                    void requestInternalNavigate(dashboardHomeHref);
                  }}
                  className="min-h-[40px] px-2.5 rounded-[11px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] whitespace-nowrap transition-colors"
                >
                  <ArrowLeft size={14} strokeWidth={1.6} />
                  Dashboard
                </Link>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h1 className="text-xl font-semibold tracking-[-0.015em] truncate text-[var(--ws-text)]">
                      {draftDoc.meta.title}
                    </h1>
                    <StatusText
                      tone={
                        lifecycleStatus === "published" && (dirty || invitation.hasUnpublishedChanges)
                          ? "warning"
                          : lifecycleStatus === "published"
                            ? "success"
                            : "neutral"
                      }
                      label={
                        lifecycleStatus === "published" && (dirty || invitation.hasUnpublishedChanges)
                          ? `${lifecycleLabel} · Ada perubahan belum tayang`
                          : lifecycleLabel
                      }
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <p className="text-xs text-[var(--ws-text-muted)] truncate">
                      /i/{invitation.slug}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowReadiness((prev) => !prev)}
                      className={`inline-flex items-center gap-1 min-h-[32px] text-xs whitespace-nowrap shrink-0 hover:underline ${
                        readiness.ready ? "text-[var(--accent-text)]" : "text-[var(--status-warning)]"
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

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="inline-flex rounded-xl bg-[var(--ws-soft)] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("builder")}
                    className="inline-flex items-center gap-1.5 min-h-[36px] rounded-lg whitespace-nowrap shrink-0 px-3 py-1.5 text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-surface)]"
                  >
                    <Pencil size={13} />
                    Edit Undangan
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("operations")}
                    className={`inline-flex items-center gap-1.5 min-h-[36px] rounded-lg whitespace-nowrap shrink-0 px-3 py-1.5 text-xs font-medium transition-colors ${
                      viewMode === "operations"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    <Users size={13} />
                    Tamu &amp; RSVP
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setViewMode("preview")}
                  className={
                    viewMode === "preview"
                      ? "ws-btn-primary !min-h-[40px] !px-3.5 !text-xs whitespace-nowrap shrink-0"
                      : "ws-btn-secondary !min-h-[40px] !px-3.5 !text-xs whitespace-nowrap shrink-0"
                  }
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
                        className="ws-btn-secondary inline-flex items-center gap-1.5 min-h-[40px] px-4 text-xs"
                      >
                        <Save size={13} />
                        {saving ? "Menyimpan..." : "Simpan"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handlePublish()}
                      disabled={publishing}
                      className="ws-btn-primary inline-flex items-center gap-1.5 min-h-[40px] px-4 text-xs"
                    >
                      <Send size={13} />
                      {publishing ? "Menerbitkan..." : "Terbitkan"}
                    </button>
                  </>
                )}

                {invitation.status === "published" && (
                  <Link
                    href={`/i/${invitation.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 min-h-[40px] rounded-[11px] text-xs font-medium text-[var(--accent-text)] px-2.5 py-2 hover:bg-[var(--ws-soft)] hover:underline whitespace-nowrap"
                  >
                    Buka Link Online
                    <ExternalLink size={12} />
                  </Link>
                )}
              </div>
            </div>

            <div className="hidden lg:block">{workspaceBanners}</div>
          </header>

          {/* Mobile non-sticky single-row controls strip (scrolls away cleanly so full viewport is usable) */}
          {viewMode !== "preview" && (
            <div className="lg:hidden shrink-0 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-3 py-1.5 flex items-center gap-1.5">
              <div className="grid grid-cols-2 flex-1 min-w-0 gap-1 rounded-[10px] bg-[var(--ws-soft)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("builder")}
                  className="inline-flex items-center justify-center gap-1 min-h-[40px] rounded-[8px] whitespace-nowrap px-2 text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-surface)]"
                >
                  <Pencil size={12} />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("operations")}
                  className={`inline-flex items-center justify-center gap-1 min-h-[40px] rounded-[8px] whitespace-nowrap px-2 text-xs font-medium transition-colors ${
                    viewMode === "operations"
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                      : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                  }`}
                >
                  <Users size={12} />
                  Tamu &amp; RSVP
                </button>
              </div>

              {!readiness.ready && (
                <button
                  type="button"
                  onClick={() => setShowReadiness((prev) => !prev)}
                  aria-label={`${readiness.missingCount} hal belum lengkap`}
                  className="inline-flex items-center justify-center gap-0.5 min-h-[40px] min-w-[40px] px-1.5 rounded-[10px] text-xs font-medium text-[var(--status-warning)] hover:bg-[var(--ws-soft)] shrink-0 tabular-nums"
                >
                  <AlertCircle size={14} />
                  <span>{readiness.missingCount}</span>
                </button>
              )}

              {canEdit && (dirty || saving) && (
                <button
                  type="button"
                  onClick={() => void handleSaveDraft()}
                  disabled={saving || !dirty}
                  aria-label="Simpan"
                  className="ws-btn-secondary !min-h-[40px] !min-w-[40px] !px-2 !text-xs whitespace-nowrap shrink-0"
                >
                  <Save size={13} />
                </button>
              )}

              {invitation.status === "published" && (
                <Link
                  href={`/i/${invitation.slug}`}
                  target="_blank"
                  aria-label="Buka Link Online"
                  className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-[10px] text-xs font-medium text-[var(--accent-text)] hover:bg-[var(--ws-soft)] whitespace-nowrap shrink-0"
                >
                  <span>Online</span>
                  <ExternalLink size={12} />
                </Link>
              )}
            </div>
          )}

          <div className="lg:hidden shrink-0">{workspaceBanners}</div>
        </>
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
          isLegacyRoot={invitation.isLegacyRoot}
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
          autosaveState={autosaveState}
          autosaveError={autosaveError}
          dirty={dirty}
          publishing={publishing}
          canUndo={canUndo(history)}
          canRedo={canRedo(history)}
          banners={workspaceBanners}
          initialStep={resolveInitialBuilderStep(initialStep, initialTab, isResellerWorkspace)}
          initialSection={resolveInitialFormSection(initialSection)}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onUpdateDocument={updateDraft}
          onSlugUpdated={(nextSlug) =>
            setDetail((prev) => ({
              ...prev,
              invitation: { ...prev.invitation, slug: nextSlug },
            }))
          }
          onPublish={() => handlePublish()}
          onOpenOperations={() => setViewMode("operations")}
          onNavigateInternal={(href) => void requestInternalNavigate(href)}
          flushingNav={flushingNav}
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
        <div className="flex-1 min-h-0 relative isolate overflow-y-auto overflow-x-clip bg-[var(--bg-secondary)]">
          <DocumentRenderer
            key={`ws-preview-${invitation.id}`}
            document={draftDoc}
            invitationSlug={invitation.slug}
            invitationId={invitation.id}
            guestName="Tamu Undangan"
            photoBoothPlacement="outside"
            renderMode="preview"
            isPreview
            containedInFrame
            applyDocumentTheme
          />
        </div>
      ) : viewMode === "operations" ? (
        <main className="max-w-5xl w-full mx-auto px-3 sm:px-6 pt-3 pb-6 sm:py-8">
          <InvitationOperationsPanel
            invitationId={invitation.id}
            invitationSlug={invitation.slug}
            role={detail.role}
            photoBoothEntitled={effectivePhotoBoothEntitled}
            photoWallEntitled={effectivePhotoWallEntitled}
            isResellerWorkspace={isResellerWorkspace}
            coupleNames={draftDoc.couple.displayPair}
            displayDate={draftDoc.wedding.displayDate}
            templateId={draftDoc.template?.id}
            templateVersion={draftDoc.template?.version}
            invitationStatus={invitation.status}
          />
        </main>
      ) : (
        <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
          <SectionTabs
            ariaLabel="Bagian undangan"
            activeKey={activeTab}
            onChange={setActiveTab}
            items={[
              { key: "general", label: "Pengaturan" },
              { key: "music", label: "Musik" },
              { key: "couple", label: "Mempelai" },
              { key: "sections", label: "Acara & Cerita" },
              { key: "media", label: "Foto" },
              { key: "revisions", label: "Riwayat Simpanan", count: detail.revisions.length },
            ]}
          />

          {activeTab === "general" && (
            <section className="ws-card grid gap-6 md:grid-cols-2 p-6 md:p-8">
              <div>
                <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1.5">Judul Undangan</label>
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
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1.5">Tema Warna</label>
                <select
                  disabled={!canEdit}
                  value={draftDoc.theme.name}
                  onChange={(e) =>
                    updateDraft((d) => ({
                      ...d,
                      theme: { ...d.theme, name: e.target.value as ThemeName },
                    }))
                  }
                  className="ws-input !text-base sm:!text-sm capitalize"
                >
                  {themeNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1.5">Deskripsi Undangan</label>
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
                  className="ws-input !text-base sm:!text-sm resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1.5">Label Sampul</label>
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
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1.5">Petunjuk Pembuka Segel</label>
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
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1.5">Tanggal Utama (YYYY-MM-DD)</label>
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
                  className="ws-input w-full max-w-full min-w-0 !text-base sm:!text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1.5">Teks Tanggal Tampil</label>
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
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>

              <div className="md:col-span-2 border-t border-[var(--ws-border-subtle)] pt-5 flex flex-wrap items-center gap-4">
                <div className="w-20 h-24 rounded-xl bg-[var(--ws-soft)] shrink-0 overflow-hidden border border-[var(--ws-border-subtle)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={draftDoc.cover.image}
                    alt="Foto sampul"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-2 flex-1 min-w-[200px]">
                  <p className="text-xs font-semibold text-[var(--ws-text)]">Foto Sampul Pembuka</p>
                  <p className="text-xs text-[var(--ws-text-muted)] truncate">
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
                      className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-xs whitespace-nowrap shrink-0"
                    >
                      <ImagePlus size={13} />
                      Pilih / Unggah Sampul
                    </button>
                  )}
                </div>
              </div>

              <div className="md:col-span-2 border-t border-[var(--ws-border-subtle)] pt-5 space-y-5">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[var(--accent-text)]">Pengaturan Fitur Undangan</p>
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
                        className="rounded-xl flex items-center justify-between gap-3 border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-4 py-3 cursor-pointer"
                      >
                        <span className="text-sm text-[var(--ws-text)]">{label}</span>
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
                          className="h-4 w-4 accent-[var(--ws-primary)]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {activeTab === "music" && (
            <section className="ws-card p-6 md:p-8 max-w-2xl">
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
              <div className="ws-card p-6">
                <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1.5">Nama Pasangan Tampil (Sampul &amp; Header)</label>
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
                  className="ws-input !text-base sm:!text-sm"
                />
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {(["bride", "groom"] as const).map((side) => {
                  const person = draftDoc.couple[side];
                  const heading = side === "bride" ? "Mempelai Wanita" : "Mempelai Pria";
                  return (
                    <div
                      key={side}
                      className="ws-card p-6 space-y-4"
                    >
                      <p className="text-xs font-semibold text-[var(--accent-text)]">{heading}</p>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Nama Lengkap</label>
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
                          className="ws-input !text-base sm:!text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Nama Panggilan</label>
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
                            className="ws-input !text-base sm:!text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Inisial Monogram</label>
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
                            className="ws-input !text-base sm:!text-sm uppercase"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Keterangan Orang Tua (1 baris per orang tua)</label>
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
                          className="ws-input !text-base sm:!text-sm resize-none"
                        />
                      </div>
                      <div className="pt-2 border-t border-[var(--ws-border-subtle)] flex items-center gap-3.5">
                        <div className="w-14 h-16 rounded-xl bg-[var(--ws-soft)] shrink-0 overflow-hidden border border-[var(--ws-border-subtle)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={person.photo}
                            alt={person.displayName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="text-xs font-semibold text-[var(--ws-text)]">Foto Potret</p>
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
                              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[38px] !px-3 !text-xs whitespace-nowrap shrink-0"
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
              <div className="ws-card p-6 space-y-4">
                <p className="text-xs font-semibold text-[var(--accent-text)]">Visibilitas Bagian Undangan</p>
                <div className="divide-y divide-[var(--ws-border-subtle)]">
                  {draftDoc.sections.map((section, idx) => (
                    <label
                      key={section.id}
                      className="flex items-center justify-between gap-4 py-3 cursor-pointer"
                    >
                      <div>
                        <p className="text-sm text-[var(--ws-text)]">
                          {SECTION_LABELS[section.type] ?? section.type}
                        </p>
                        <p className="text-xs text-[var(--ws-text-muted)]">
                          ID: {section.id}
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
                        className="h-4 w-4 accent-[var(--ws-primary)]"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {quoteSection && quoteSection.type === "quote" && (
                <div className="ws-card p-6 space-y-4">
                  <p className="text-xs font-semibold text-[var(--accent-text)]">Kutipan Pembuka</p>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Teks Kutipan</label>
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
                      className="ws-input !text-base sm:!text-sm resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Terjemahan / Makna</label>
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
                      className="ws-input !text-base sm:!text-sm resize-none"
                    />
                  </div>
                </div>
              )}

              {closingSection && closingSection.type === "closing" && (
                <div className="ws-card p-6 space-y-4">
                  <p className="text-xs font-semibold text-[var(--accent-text)]">Bagian Penutup</p>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Pesan Penutup</label>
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
                      className="ws-input !text-base sm:!text-sm resize-none"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Tanda Tangan Pasangan</label>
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
                        className="ws-input !text-base sm:!text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--ws-text)] mb-1">Catatan Keluarga</label>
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
                        className="ws-input !text-base sm:!text-sm"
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
            <section className="ws-card overflow-hidden divide-y divide-[var(--ws-border-subtle)]">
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
                        <span className="text-base font-semibold text-[var(--ws-text)]">
                          Versi {rev.revisionNumber}
                        </span>
                        <span className="text-xs text-[var(--ws-text-muted)]">{kindLabel}</span>
                        {isDraft && (
                          <StatusText tone="neutral" label="Sedang Diedit" />
                        )}
                        {isPublished && (
                          <StatusText tone="success" label="Versi Terbit" />
                        )}
                      </div>
                      <p className="text-xs text-[var(--ws-text-muted)]">
                        {new Date(rev.createdAt).toLocaleString("id-ID")}
                      </p>
                    </div>

                    {canEdit && !isDraft && (
                      <button
                        type="button"
                        disabled={revertingRev !== null}
                        onClick={() => void handleRevert(rev.revisionNumber)}
                        className="ws-btn-secondary !min-h-[44px] sm:!min-h-[38px] !px-3.5 !text-xs"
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
          className="fixed inset-0 z-[80] bg-black/65 flex items-end sm:items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] px-0 pb-0 sm:p-6 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerState(null);
          }}
        >
          <div className="w-full max-w-3xl max-h-[92dvh] rounded-t-2xl sm:rounded-2xl bg-[var(--ws-surface)] border-t sm:border border-[var(--ws-border)] shadow-2xl flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
              <MediaLibraryPanel
                invitationId={invitation.id}
                canEdit={canEdit}
                selectedUrl={pickerState.currentUrl}
                onSelectUrl={pickerState.onSelect}
                onClose={() => setPickerState(null)}
              />
            </div>
          </div>
        </div>
      )}

      <ModalDialog
        open={pendingNavHref !== null}
        title="Perubahan belum tersimpan"
        description={
          navFlushError ||
          "Beberapa perubahan terbaru belum berhasil disimpan ke server. Pilih simpan ulang sebelum berpindah halaman agar data Anda tetap aman."
        }
        size="sm"
        busy={flushingNav}
        onClose={() => {
          setPendingNavHref(null);
          setNavFlushError(null);
        }}
        footer={
          <>
            <button
              type="button"
              disabled={flushingNav}
              onClick={() => {
                const target = pendingNavHref;
                setPendingNavHref(null);
                setNavFlushError(null);
                if (target) {
                  stopAllActiveAudio({ resetTime: true });
                  router.push(target);
                }
              }}
              className="px-3.5 py-2 rounded-[11px] text-xs border border-[var(--status-error)]/50 text-[var(--status-error)] hover:bg-[var(--status-error-bg)] disabled:opacity-50 min-h-[44px] sm:min-h-[40px] whitespace-nowrap"
            >
              Tinggalkan Tanpa Menyimpan
            </button>
            <button
              type="button"
              disabled={flushingNav}
              onClick={() => {
                setPendingNavHref(null);
                setNavFlushError(null);
              }}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-xs disabled:opacity-50 whitespace-nowrap"
            >
              Tetap di Halaman
            </button>
            <button
              type="button"
              disabled={flushingNav}
              onClick={() => {
                if (pendingNavHref) void requestInternalNavigate(pendingNavHref);
              }}
              className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs disabled:opacity-50 whitespace-nowrap"
            >
              {flushingNav ? "Menyimpan..." : "Coba Simpan Lagi"}
            </button>
          </>
        }
      >
        <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
          Salinan pemulihan lokal tetap tersimpan di perangkat ini jika Anda memilih meninggalkan
          halaman sekarang.
        </p>
      </ModalDialog>
    </div>
  );
}
