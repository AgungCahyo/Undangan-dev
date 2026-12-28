"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { isSupabaseConfigured } from "@/src/lib/supabase";
import { buildCameraError } from "../engine/camera";
import { captureImageFileFrame, captureVideoFrame, createSimulatedFrame } from "../engine/capture";
import { composePhotoboothResult } from "../engine/compositor";
import {
  normalizePhotoboothGuestName,
  resolvePhotoboothWallCapability,
  submitPhotoboothToWall,
  type WallSendState,
} from "../engine/wall-upload";
import { usePhotoboothCamera } from "../hooks/usePhotoboothCamera";
import { upsertCapturedSlot, usePhotoboothCapture } from "../hooks/usePhotoboothCapture";
import { usePhotoboothKeyboard } from "../hooks/usePhotoboothKeyboard";
import { usePhotoboothPerformance } from "../hooks/usePhotoboothPerformance";
import { getLayoutPreset } from "../presets/layout-presets";
import {
  buildPhotoboothMetadata,
  extractCoupleMonogram,
  resolveEffectiveFrameId,
  resolvePhotoboothTheme,
} from "../presets/template-presets";
import {
  getSealBorderRadius,
  resolvePhotoboothModalChrome,
} from "../presets/modal-chrome";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
import { acquireBodyScrollLock } from "../utils/scroll-lock";
import type {
  CapturedSlot,
  ComposedPhotoboothResult,
  PhotoboothErrorInfo,
  PhotoboothFilterId,
  PhotoboothFrameId,
  PhotoboothLayoutId,
  PhotoboothRenderMode,
  PhotoboothStudioProps,
} from "../types";
import { PhotoboothCamera } from "./PhotoboothCamera";
import { PhotoboothCountdown } from "./PhotoboothCountdown";
import { PhotoboothErrorState } from "./PhotoboothErrorState";
import { PhotoboothPermissionState } from "./PhotoboothPermissionState";
import { PhotoboothResult } from "./PhotoboothResult";
import { PhotoboothSlotStrip } from "./PhotoboothSlotStrip";
import { PhotoboothToolbar, type StudioPickerTab } from "./PhotoboothToolbar";

export function PhotoboothStudio({
  onClose,
  guestName,
  coupleNames,
  displayDate,
  metaTitle,
  invitationSlug,
  invitationId,
  templateId,
  templateVersion,
  renderMode: renderModeProp,
}: PhotoboothStudioProps) {
  const runtime = useInvitationRuntime();
  const effectiveRenderMode: PhotoboothRenderMode =
    renderModeProp ?? runtime.renderMode ?? "published";
  const activeInvitationSlug = invitationSlug ?? runtime.invitationSlug;
  const activeInvitationId = invitationId ?? runtime.invitationId;

  const wallCapability = useMemo(
    () =>
      resolvePhotoboothWallCapability({
        renderMode: effectiveRenderMode,
        isSupabaseConfigured,
        photoWallCapability: runtime.capabilities?.photoWall,
        photoboothCapability: runtime.capabilities?.photobooth,
      }),
    [effectiveRenderMode, runtime.capabilities]
  );

  const theme = useMemo(
    () =>
      resolvePhotoboothTheme({
        templateId: templateId ?? runtime.templateId,
        templateVersion: templateVersion ?? runtime.templateVersion,
      }),
    [templateId, runtime.templateId, templateVersion, runtime.templateVersion]
  );

  const metadata = useMemo(
    () =>
      buildPhotoboothMetadata({
        coupleNames: coupleNames ?? runtime.coupleNames,
        displayDate: displayDate ?? runtime.displayDate,
        invitationSlug: activeInvitationSlug,
        guestName,
        metaTitle: metaTitle ?? runtime.metaTitle,
      }),
    [
      coupleNames,
      runtime.coupleNames,
      displayDate,
      runtime.displayDate,
      activeInvitationSlug,
      guestName,
      metaTitle,
      runtime.metaTitle,
    ]
  );

  const modalChrome = useMemo(() => resolvePhotoboothModalChrome(theme), [theme]);
  const coupleMonogram = useMemo(
    () => extractCoupleMonogram(metadata.coupleNames),
    [metadata.coupleNames]
  );

  const performance = usePhotoboothPerformance();
  const camera = usePhotoboothCamera(performance.quality);
  const capture = usePhotoboothCapture();

  const currentTemplateKey = `${theme.templateId}@${theme.templateVersion}`;
  const [filterId, setFilterId] = useState<PhotoboothFilterId>("original");
  const [frameSelection, setFrameSelection] = useState<{
    templateKey: string;
    frameId: PhotoboothFrameId;
  }>(() => ({
    templateKey: currentTemplateKey,
    frameId: theme.defaultFrame,
  }));
  const frameId = resolveEffectiveFrameId({
    selection: frameSelection,
    currentTemplateKey,
    defaultFrame: theme.defaultFrame,
  });
  const [layoutId, setLayoutId] = useState<PhotoboothLayoutId>("single");
  const [activeTab, setActiveTab] = useState<StudioPickerTab>("filter");
  const [timerSeconds, setTimerSeconds] = useState<number>(3);
  const [simulationActive, setSimulationActive] = useState(false);

  const [slots, setSlots] = useState<CapturedSlot[]>([]);
  const [result, setResult] = useState<ComposedPhotoboothResult | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [studioError, setStudioError] = useState<PhotoboothErrorInfo | null>(null);

  const [wallGuestName, setWallGuestName] = useState(() =>
    normalizePhotoboothGuestName(guestName)
  );
  const [wallConsent, setWallConsent] = useState(false);
  const [wallSendState, setWallSendState] = useState<WallSendState>("idle");
  const [wallMessage, setWallMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  const uploadTargetSlotRef = useRef<number | null>(null);
  const wallSubmitLockRef = useRef(false);
  const wallSubmissionIdRef = useRef<string | null>(null);

  const layout = useMemo(() => getLayoutPreset(layoutId), [layoutId]);

  const setResultSafely = useCallback((next: ComposedPhotoboothResult | null) => {
    if (resultUrlRef.current && resultUrlRef.current !== next?.objectUrl) {
      URL.revokeObjectURL(resultUrlRef.current);
    }
    resultUrlRef.current = next?.objectUrl ?? null;
    setResult(next);
  }, []);

  // Ref-counted body scroll lock + keyboard focus preservation & restoration.
  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const releaseScrollLock = acquireBodyScrollLock();
    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      releaseScrollLock();
      if (resultUrlRef.current) {
        URL.revokeObjectURL(resultUrlRef.current);
        resultUrlRef.current = null;
      }
      previousFocusRef.current?.focus?.();
    };
  }, []);

  const handleClose = useCallback(() => {
    capture.cancel();
    camera.stopStream();
    onClose();
  }, [capture, camera, onClose]);

  const runComposition = useCallback(
    async (
      targetSlots: readonly CapturedSlot[],
      nextLayoutId: PhotoboothLayoutId,
      nextFrameId: PhotoboothFrameId,
      nextFilterId: PhotoboothFilterId
    ) => {
      if (targetSlots.length === 0) return;
      setIsComposing(true);
      setStudioError(null);
      try {
        const composed = await composePhotoboothResult({
          slots: targetSlots,
          layoutId: nextLayoutId,
          frameId: nextFrameId,
          filterId: nextFilterId,
          theme,
          metadata,
          quality: performance.quality,
        });
        setResultSafely(composed);
      } catch {
        setStudioError(buildCameraError("export-error"));
      } finally {
        setIsComposing(false);
      }
    },
    [theme, metadata, performance.quality, setResultSafely]
  );

  const resetWallFeedback = useCallback(() => {
    wallSubmissionIdRef.current = null;
    setWallSendState("idle");
    setWallMessage(null);
  }, []);

  // Changing frame or filter on the Result screen live-recomposes without retaking.
  const handleFrameChange = useCallback(
    (nextFrameId: PhotoboothFrameId) => {
      if (wallSendState === "sending") return;
      setFrameSelection({ templateKey: currentTemplateKey, frameId: nextFrameId });
      if (result && slots.length > 0) {
        resetWallFeedback();
        void runComposition(slots, layoutId, nextFrameId, filterId);
      }
    },
    [
      wallSendState,
      currentTemplateKey,
      result,
      slots,
      layoutId,
      filterId,
      runComposition,
      resetWallFeedback,
    ]
  );

  const handleFilterChange = useCallback(
    (nextFilterId: PhotoboothFilterId) => {
      if (wallSendState === "sending") return;
      setFilterId(nextFilterId);
      if (result && slots.length > 0) {
        resetWallFeedback();
        void runComposition(slots, layoutId, frameId, nextFilterId);
      }
    },
    [wallSendState, result, slots, layoutId, frameId, runComposition, resetWallFeedback]
  );

  const handleLayoutChange = useCallback(
    (nextLayoutId: PhotoboothLayoutId) => {
      if (nextLayoutId === layoutId) return;
      capture.cancel();
      setLayoutId(nextLayoutId);
      setSlots([]);
      setResultSafely(null);
      setStudioError(null);
      resetWallFeedback();
    },
    [layoutId, capture, setResultSafely, resetWallFeedback]
  );

  const captureSingleSlot = useCallback(
    async (slotIndex: number): Promise<CapturedSlot | null> => {
      if (simulationActive) {
        const sim = createSimulatedFrame({
          slotIndex,
          totalSlots: layout.slotCount,
          targetAspect: layout.slotAspect,
          theme,
          filterId,
        });
        return {
          slotIndex,
          previewUrl: sim.dataUrl,
          width: sim.width,
          height: sim.height,
          mirrored: false,
          filterId,
          source: "simulation",
          capturedAt: Date.now(),
        };
      }

      const video = camera.videoRef.current;
      if (!video) return null;
      const frame = captureVideoFrame({
        video,
        targetAspect: layout.slotAspect,
        maxWidth: performance.quality === "low" ? 900 : 1200,
        mirrored: camera.facing === "user",
      });
      return {
        slotIndex,
        previewUrl: frame.dataUrl,
        width: frame.width,
        height: frame.height,
        mirrored: camera.facing === "user",
        filterId: "original",
        source: "camera",
        capturedAt: Date.now(),
      };
    },
    [simulationActive, layout.slotCount, layout.slotAspect, theme, filterId, camera, performance.quality]
  );

  const handleCapture = useCallback(async () => {
    if (capture.isBusy || isComposing) return;
    setStudioError(null);

    const existingIndices = new Set(slots.map((s) => s.slotIndex));
    const remaining: number[] = [];
    for (let i = 0; i < layout.slotCount; i++) {
      if (!existingIndices.has(i)) remaining.push(i);
    }
    if (remaining.length === 0) {
      await runComposition(slots, layoutId, frameId, filterId);
      return;
    }

    let collected = [...slots];
    const outcome = await capture.runSequence({
      slotIndices: remaining,
      totalSlots: layout.slotCount,
      countdownSeconds: timerSeconds,
      reducedMotion: performance.reducedMotion,
      captureSlot: captureSingleSlot,
      onSlotCaptured: (newSlot) => {
        collected = upsertCapturedSlot(collected, newSlot);
        setSlots(collected);
      },
    });

    if (outcome.cancelled) return;
    if (outcome.failed) {
      setStudioError(buildCameraError("capture-error"));
      return;
    }
    if (outcome.completed && collected.length >= layout.slotCount) {
      await runComposition(collected, layoutId, frameId, filterId);
    }
  }, [
    capture,
    isComposing,
    slots,
    layout.slotCount,
    timerSeconds,
    performance.reducedMotion,
    captureSingleSlot,
    runComposition,
    layoutId,
    frameId,
    filterId,
  ]);

  const handleRetakeSlot = useCallback(
    async (slotIndex: number) => {
      if (capture.isBusy || isComposing) return;
      setStudioError(null);

      let collected = [...slots];
      const outcome = await capture.runSequence({
        slotIndices: [slotIndex],
        totalSlots: layout.slotCount,
        countdownSeconds: timerSeconds,
        reducedMotion: performance.reducedMotion,
        captureSlot: captureSingleSlot,
        onSlotCaptured: (newSlot) => {
          collected = upsertCapturedSlot(collected, newSlot);
          setSlots(collected);
        },
      });
      if (outcome.failed) {
        setStudioError(buildCameraError("capture-error"));
      }
    },
    [capture, isComposing, slots, layout.slotCount, timerSeconds, performance.reducedMotion, captureSingleSlot]
  );

  const handleRetakeAll = useCallback(() => {
    capture.cancel();
    setSlots([]);
    setResultSafely(null);
    setStudioError(null);
    resetWallFeedback();
  }, [capture, setResultSafely, resetWallFeedback]);

  const handleSendToWall = useCallback(async () => {
    if (
      wallSubmitLockRef.current ||
      !result ||
      isComposing ||
      wallSendState === "sending" ||
      wallSendState === "sent-pending" ||
      wallSendState === "sent-approved" ||
      wallSendState === "already-sent" ||
      wallSendState === "simulated"
    ) {
      return;
    }

    if (!wallCapability.canInteract) {
      setWallSendState("error");
      setWallMessage(wallCapability.helperText);
      return;
    }

    if (!wallConsent) {
      setWallSendState("error");
      setWallMessage(
        "Centang persetujuan terlebih dahulu untuk mengirim foto ke Photo Wall."
      );
      return;
    }

    if (effectiveRenderMode === "published" && !wallSubmissionIdRef.current) {
      wallSubmissionIdRef.current = crypto.randomUUID();
    }

    wallSubmitLockRef.current = true;
    setWallSendState("sending");
    setWallMessage(null);

    try {
      const outcome = await submitPhotoboothToWall({
        renderMode: effectiveRenderMode,
        isSupabaseConfigured,
        photoWallCapability: runtime.capabilities?.photoWall,
        photoboothCapability: runtime.capabilities?.photobooth,
        result,
        guestName: wallGuestName,
        consent: wallConsent,
        invitationSlug: activeInvitationSlug,
        invitationId: activeInvitationId,
        submissionId: wallSubmissionIdRef.current ?? undefined,
      });

      if (outcome.ok) {
        if (outcome.simulated) {
          setWallSendState("simulated");
        } else if ("alreadySubmitted" in outcome) {
          setWallSendState("already-sent");
        } else {
          setWallSendState(
            outcome.status === "approved" ? "sent-approved" : "sent-pending"
          );
        }
        setWallMessage(outcome.message);
      } else {
        setWallSendState("error");
        setWallMessage(outcome.error);
      }
    } finally {
      wallSubmitLockRef.current = false;
    }
  }, [
    result,
    isComposing,
    wallSendState,
    wallCapability,
    wallConsent,
    effectiveRenderMode,
    runtime.capabilities,
    wallGuestName,
    activeInvitationSlug,
    activeInvitationId,
  ]);

  const triggerGalleryPicker = useCallback((slotIndex?: number) => {
    uploadTargetSlotRef.current = typeof slotIndex === "number" ? slotIndex : null;
    fileInputRef.current?.click();
  }, []);

  const handleGalleryFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;

      const objectUrl = URL.createObjectURL(file);
      try {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("IMAGE_LOAD_ERROR"));
          img.src = objectUrl;
        });

        const frame = captureImageFileFrame({
          image: img,
          targetAspect: layout.slotAspect,
          maxWidth: performance.quality === "low" ? 900 : 1200,
        });

        const targetIndex =
          uploadTargetSlotRef.current !== null
            ? uploadTargetSlotRef.current
            : Math.min(slots.length, layout.slotCount - 1);

        const nextSlot: CapturedSlot = {
          slotIndex: targetIndex,
          previewUrl: frame.dataUrl,
          width: frame.width,
          height: frame.height,
          mirrored: false,
          filterId: "original",
          source: "upload",
          capturedAt: Date.now(),
        };

        const updated = upsertCapturedSlot(slots, nextSlot);
        setSlots(updated);
        setStudioError(null);
        setSimulationActive(false);

        if (layout.slotCount === 1 || updated.length >= layout.slotCount) {
          await runComposition(updated, layoutId, frameId, filterId);
        }
      } catch {
        setStudioError(buildCameraError("capture-error"));
      } finally {
        URL.revokeObjectURL(objectUrl);
        uploadTargetSlotRef.current = null;
      }
    },
    [layout.slotAspect, layout.slotCount, performance.quality, slots, runComposition, layoutId, frameId, filterId]
  );

  const stageReady = camera.phase === "ready" || simulationActive || slots.length > 0;
  const isShowingError = Boolean(
    studioError || (camera.phase === "error" && !simulationActive && slots.length === 0)
  );
  const activeError = studioError ?? camera.error;

  const activeSlotIndex = useMemo(() => {
    for (let i = 0; i < layout.slotCount; i++) {
      if (!slots.some((s) => s.slotIndex === i)) return i;
    }
    return 0;
  }, [layout.slotCount, slots]);

  usePhotoboothKeyboard({
    enabled: true,
    canCapture: stageReady && !result && !isShowingError && !capture.isBusy && !isComposing,
    onClose: handleClose,
    onCapture: () => void handleCapture(),
  });

  const handleRequestCamera = useCallback(() => {
    setStudioError(null);
    setSimulationActive(false);
    void camera.startCamera(camera.facing);
  }, [camera]);

  const handleStartSimulation = useCallback(() => {
    setStudioError(null);
    camera.stopStream();
    setSimulationActive(true);
  }, [camera]);

  const handleToggleTimer = useCallback(() => {
    setTimerSeconds((prev) => (prev === 0 ? 3 : 0));
  }, []);

  const handleSwitchCamera = useCallback(() => {
    void camera.switchCamera();
  }, [camera]);

  const handleComposeNow = useCallback(() => {
    void runComposition(slots, layoutId, frameId, filterId);
  }, [runComposition, slots, layoutId, frameId, filterId]);

  const handleBackdropClick = useCallback(() => {
    if (capture.isBusy || isComposing || wallSendState === "sending") return;
    handleClose();
  }, [capture.isBusy, isComposing, wallSendState, handleClose]);

  const viewKey = result
    ? "result"
    : isShowingError && activeError
      ? "error"
      : !stageReady && camera.phase !== "requesting"
        ? "permission"
        : "live";

  const captureLabel =
    layout.slotCount > 1
      ? `Ambil ${Math.max(1, layout.slotCount - slots.length)} Foto`
      : "Ambil Foto";

  const modalNode = (
    <motion.div
      data-testid="photobooth-backdrop"
      initial={performance.reducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: performance.reducedMotion ? 0.08 : 0.2, ease: "easeOut" }}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[100] flex items-center justify-center md:p-5 backdrop-blur-[2px]"
      style={{ backgroundColor: modalChrome.backdropColor }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="KalaNikah Photobooth Studio"
        data-testid="photobooth-studio"
        data-render-mode={effectiveRenderMode}
        data-template-id={theme.templateId}
        data-template-version={theme.templateVersion}
        data-composition-id={modalChrome.compositionId}
        data-view-state={viewKey}
        initial={
          performance.reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985, y: 10 }
        }
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={
          performance.reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985, y: 8 }
        }
        transition={{ duration: performance.reducedMotion ? 0.08 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden rounded-none md:h-[min(86dvh,800px)] md:w-[min(94vw,960px)] md:rounded-[var(--pb-dialog-radius)] md:border md:shadow-2xl"
        style={
          {
            backgroundColor: theme.backgroundColor,
            color: theme.textColor,
            borderColor: theme.borderColor,
            "--pb-dialog-radius": modalChrome.dialogBorderRadius,
          } as React.CSSProperties
        }
      >
        {/* Subtle desktop template-native corner ornaments on modal frame */}
        {modalChrome.cornerOrnament === "crop-marks" && (
          <div aria-hidden className="pointer-events-none hidden md:block">
            <span className="absolute left-2 top-2 z-40 h-3.5 w-3.5 border-l-2 border-t-2" style={{ borderColor: theme.accentColor }} />
            <span className="absolute right-2 top-2 z-40 h-3.5 w-3.5 border-r-2 border-t-2" style={{ borderColor: theme.accentColor }} />
            <span className="absolute bottom-2 left-2 z-40 h-3.5 w-3.5 border-b-2 border-l-2" style={{ borderColor: theme.accentColor }} />
            <span className="absolute bottom-2 right-2 z-40 h-3.5 w-3.5 border-b-2 border-r-2" style={{ borderColor: theme.accentColor }} />
          </div>
        )}
        {modalChrome.cornerOrnament === "heritage-brackets" && (
          <div aria-hidden className="pointer-events-none hidden md:block">
            <span className="absolute left-1.5 top-1.5 z-40 h-5 w-5 border-l-2 border-t-2" style={{ borderColor: theme.accentColor }} />
            <span className="absolute right-1.5 top-1.5 z-40 h-5 w-5 border-r-2 border-t-2" style={{ borderColor: theme.accentColor }} />
            <span className="absolute bottom-1.5 left-1.5 z-40 h-5 w-5 border-b-2 border-l-2" style={{ borderColor: theme.accentColor }} />
            <span className="absolute bottom-1.5 right-1.5 z-40 h-5 w-5 border-b-2 border-r-2" style={{ borderColor: theme.accentColor }} />
          </div>
        )}
        {modalChrome.cornerOrnament === "dashed-postcard" && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-1.5 z-40 hidden border border-dashed md:block"
            style={{ borderColor: theme.accentColor, opacity: 0.42 }}
          />
        )}
        {modalChrome.cornerOrnament === "cinema-sprockets" && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-12 left-1 z-40 hidden w-1 flex-col justify-between md:flex"
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="h-2.5 w-1 opacity-25" style={{ backgroundColor: theme.accentColor }} />
            ))}
          </div>
        )}
        {modalChrome.cornerOrnament === "double-rule" && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-1.5 z-40 hidden border md:block"
            style={{ borderColor: theme.accentColor, opacity: 0.35 }}
          />
        )}
        {modalChrome.cornerOrnament === "diamond-pins" && (
          <div aria-hidden className="pointer-events-none hidden md:block">
            <span className="absolute left-2 top-2 z-40 h-2 w-2 rotate-45 opacity-55" style={{ backgroundColor: theme.accentColor }} />
            <span className="absolute right-2 top-2 z-40 h-2 w-2 rotate-45 opacity-55" style={{ backgroundColor: theme.accentColor }} />
            <span className="absolute bottom-2 left-2 z-40 h-2 w-2 rotate-45 opacity-55" style={{ backgroundColor: theme.accentColor }} />
            <span className="absolute bottom-2 right-2 z-40 h-2 w-2 rotate-45 opacity-55" style={{ backgroundColor: theme.accentColor }} />
          </div>
        )}
        {modalChrome.cornerOrnament === "arch-top" && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-10 top-1 z-40 hidden h-0.5 rounded-full opacity-45 md:block"
            style={{ backgroundColor: theme.accentColor }}
          />
        )}
        {modalChrome.cornerOrnament === "wax-seal-line" && (
          <div aria-hidden className="pointer-events-none hidden md:block">
            <span
              className="absolute inset-x-6 bottom-1.5 z-40 h-px opacity-40"
              style={{ backgroundColor: theme.accentColor }}
            />
            <span
              className="absolute bottom-0.5 left-1/2 z-40 h-2.5 w-2.5 -translate-x-1/2 rounded-full opacity-65"
              style={{ backgroundColor: theme.accentColor }}
            />
          </div>
        )}

        {/* Hidden local file input for gallery fallback (never uploaded anywhere) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          onChange={handleGalleryFileChange}
        />

        {/* Editorial Studio Header adapted to template identity + top safe-area support */}
        <header
          className={`flex min-h-[60px] shrink-0 items-center justify-between px-3.5 pt-[env(safe-area-inset-top)] sm:px-5 ${
            modalChrome.headerBorderStyle === "double"
              ? "border-b-4 border-double"
              : modalChrome.compositionId === "celebration-confetti-arch"
                ? "border-b-2"
                : "border-b"
          } ${modalChrome.headerBorderStyle === "dashed" ? "border-dashed" : ""}`}
          style={{
            borderColor: theme.borderColor,
            backgroundColor: theme.surfaceColor,
          }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3 py-2 pr-2">
            {modalChrome.headerAlignment !== "split" && (
              <span
                aria-hidden
                className={`flex h-9 w-9 shrink-0 items-center justify-center text-[10px] font-bold tracking-wider ${
                  modalChrome.compositionId === "celebration-confetti-arch"
                    ? "border-2"
                    : "border"
                }`}
                style={{
                  borderColor:
                    modalChrome.compositionId === "celebration-confetti-arch"
                      ? "#1C1815"
                      : theme.accentColor,
                  backgroundColor:
                    modalChrome.compositionId === "celebration-confetti-arch"
                      ? "#FFC928"
                      : modalChrome.sealShape === "wax"
                        ? theme.accentColor
                        : theme.accentSoftColor,
                  color:
                    modalChrome.compositionId === "celebration-confetti-arch"
                      ? "#1C1815"
                      : modalChrome.sealShape === "wax"
                        ? resolveGuestExperienceTheme({ templateId: theme.templateId }).accentInk
                        : theme.accentColor,
                  borderRadius: getSealBorderRadius(modalChrome.sealShape),
                  fontFamily: theme.headingFont,
                  boxShadow:
                    modalChrome.compositionId === "celebration-confetti-arch"
                      ? "2px 2px 0 #1C1815"
                      : undefined,
                }}
              >
                {coupleMonogram}
              </span>
            )}
            <div
              className={`min-w-0 flex-1 ${
                modalChrome.headerAlignment === "centered" ? "text-center pr-2" : "text-left"
              }`}
            >
              <p
                className="truncate text-[10px] font-medium uppercase tracking-[0.2em]"
                style={{ color: theme.accentColor }}
              >
                {effectiveRenderMode === "editor"
                  ? `Simulasi · ${modalChrome.eyebrowLabel}`
                  : modalChrome.eyebrowLabel}
              </p>
              <p
                className="truncate text-sm font-medium leading-tight sm:text-[15px]"
                style={{ fontFamily: theme.headingFont }}
              >
                {metadata.coupleNames}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            data-testid="photobooth-close"
            onClick={handleClose}
            aria-label="Tutup Photobooth Studio"
            className={`flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center transition hover:opacity-85 cursor-pointer ${
              modalChrome.compositionId === "celebration-confetti-arch" ? "border-2" : "border"
            }`}
            style={{
              borderColor: theme.borderColor,
              color: theme.textColor,
              backgroundColor: theme.surfaceElevatedColor,
              borderRadius: modalChrome.controlBorderRadius,
              boxShadow:
                modalChrome.compositionId === "celebration-confetti-arch"
                  ? "2px 2px 0 #1C1815"
                  : undefined,
            }}
          >
            <X size={19} strokeWidth={modalChrome.compositionId === "celebration-confetti-arch" ? 2.2 : 1.7} />
          </button>
        </header>

        {/* Main Studio Body — smooth state transitions without remounting live video */}
        <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            {viewKey === "result" && result ? (
              <motion.div
                key="view-result"
                initial={performance.reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: performance.reducedMotion ? 0.08 : 0.18 }}
                className="flex min-h-0 flex-1 flex-col"
              >
                <PhotoboothResult
                  result={result}
                  isRecomposing={isComposing}
                  frameId={frameId}
                  filterId={filterId}
                  shareTitle={metadata.metaTitle ?? metadata.coupleNames}
                  theme={theme}
                  reducedMotion={performance.reducedMotion}
                  invitationSlug={activeInvitationSlug}
                  wallCapability={wallCapability}
                  wallGuestName={wallGuestName}
                  wallConsent={wallConsent}
                  wallSendState={wallSendState}
                  wallMessage={wallMessage}
                  onWallGuestNameChange={(value) => setWallGuestName(value.slice(0, 60))}
                  onWallConsentChange={(checked) => {
                    setWallConsent(checked);
                    if (checked && wallSendState === "error") {
                      resetWallFeedback();
                    }
                  }}
                  onSendToWall={() => void handleSendToWall()}
                  onChangeFrame={handleFrameChange}
                  onChangeFilter={handleFilterChange}
                  onRetake={handleRetakeAll}
                  onClose={handleClose}
                />
              </motion.div>
            ) : viewKey === "error" && activeError ? (
              <motion.div
                key="view-error"
                initial={performance.reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: performance.reducedMotion ? 0.08 : 0.18 }}
                className="flex min-h-0 flex-1 flex-col"
              >
                <PhotoboothErrorState
                  error={activeError}
                  theme={theme}
                  onRetry={() => {
                    setStudioError(null);
                    if (activeError.code === "export-error" && slots.length > 0) {
                      void runComposition(slots, layoutId, frameId, filterId);
                    } else {
                      void camera.retryCamera();
                    }
                  }}
                  onPickGallery={() => triggerGalleryPicker()}
                  onClose={handleClose}
                />
              </motion.div>
            ) : viewKey === "permission" ? (
              <motion.div
                key="view-permission"
                initial={performance.reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: performance.reducedMotion ? 0.08 : 0.18 }}
                className="flex min-h-0 flex-1 flex-col"
              >
                <PhotoboothPermissionState
                  theme={theme}
                  renderMode={effectiveRenderMode}
                  coupleNames={metadata.coupleNames}
                  pausedFromTab={camera.wasPausedForHidden()}
                  onRequestCamera={handleRequestCamera}
                  onStartSimulation={handleStartSimulation}
                  onPickGallery={() => triggerGalleryPicker()}
                />
              </motion.div>
            ) : (
              <motion.div
                key="view-live"
                initial={performance.reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: performance.reducedMotion ? 0.08 : 0.18 }}
                className="flex min-h-0 flex-1 flex-col md:flex-row"
              >
                {/* Live Camera Stage + Multi-capture Strip */}
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="relative min-h-0 flex-1">
                    <PhotoboothCamera
                      bindVideoRef={camera.bindVideoRef}
                      filterId={filterId}
                      frameId={frameId}
                      layout={layout}
                      theme={theme}
                      coupleNames={metadata.coupleNames}
                      displayDate={metadata.displayDate}
                      mirrored={camera.facing === "user"}
                      isSimulated={simulationActive}
                      isInitializing={camera.phase === "requesting"}
                      isComposing={isComposing}
                      flashKey={capture.flashKey}
                      reducedMotion={performance.reducedMotion}
                    />

                    <PhotoboothCountdown
                      seconds={capture.progress.countdownSeconds}
                      phase={capture.progress.phase}
                      currentSlotIndex={capture.progress.currentSlotIndex}
                      totalSlots={capture.progress.totalSlots}
                      completedCount={capture.progress.completedCount}
                      reducedMotion={performance.reducedMotion}
                      accentColor={theme.accentColor}
                      sealShape={modalChrome.sealShape}
                      controlBorderRadius={modalChrome.controlBorderRadius}
                      headingFont={theme.headingFont}
                    />
                  </div>

                  <PhotoboothSlotStrip
                    totalSlots={layout.slotCount}
                    slots={slots}
                    activeSlotIndex={activeSlotIndex}
                    theme={theme}
                    disabled={capture.isBusy || isComposing}
                    onRetakeSlot={(idx) => void handleRetakeSlot(idx)}
                    onComposeReady={handleComposeNow}
                  />
                </div>

                {/* Responsive Toolbar (mobile bottom dock / desktop 320px right sidebar) */}
                <PhotoboothToolbar
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  filterId={filterId}
                  frameId={frameId}
                  layoutId={layoutId}
                  onFilterChange={handleFilterChange}
                  onFrameChange={handleFrameChange}
                  onLayoutChange={handleLayoutChange}
                  timerSeconds={timerSeconds}
                  onToggleTimer={handleToggleTimer}
                  canSwitchCamera={camera.canSwitchCamera}
                  onSwitchCamera={handleSwitchCamera}
                  onPickGallery={() => triggerGalleryPicker()}
                  onCapture={() => void handleCapture()}
                  captureDisabled={capture.isBusy || isComposing || camera.phase === "requesting"}
                  captureLabel={captureLabel}
                  isSimulated={simulationActive}
                  theme={theme}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </motion.div>
    </motion.div>
  );

  // Portal mounts modal directly on document.body so parent overflow/stacking contexts never clip it.
  if (typeof document === "undefined") {
    return null;
  }
  return createPortal(modalNode, document.body);
}
