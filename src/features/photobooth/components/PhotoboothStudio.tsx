"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { buildCameraError } from "../engine/camera";
import { captureImageFileFrame, captureVideoFrame, createSimulatedFrame } from "../engine/capture";
import { composePhotoboothResult } from "../engine/compositor";
import { usePhotoboothCamera } from "../hooks/usePhotoboothCamera";
import { upsertCapturedSlot, usePhotoboothCapture } from "../hooks/usePhotoboothCapture";
import { usePhotoboothKeyboard } from "../hooks/usePhotoboothKeyboard";
import { usePhotoboothPerformance } from "../hooks/usePhotoboothPerformance";
import { getLayoutPreset } from "../presets/layout-presets";
import { buildPhotoboothMetadata, resolvePhotoboothTheme } from "../presets/template-presets";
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
  templateId,
  templateVersion,
  renderMode: renderModeProp,
}: PhotoboothStudioProps) {
  const runtime = useInvitationRuntime();
  const effectiveRenderMode: PhotoboothRenderMode =
    renderModeProp ?? runtime.renderMode ?? "published";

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
        invitationSlug: invitationSlug ?? runtime.invitationSlug,
        guestName,
        metaTitle: metaTitle ?? runtime.metaTitle,
      }),
    [
      coupleNames,
      runtime.coupleNames,
      displayDate,
      runtime.displayDate,
      invitationSlug,
      runtime.invitationSlug,
      guestName,
      metaTitle,
      runtime.metaTitle,
    ]
  );

  const performance = usePhotoboothPerformance();
  const camera = usePhotoboothCamera(performance.quality);
  const capture = usePhotoboothCapture();

  const [filterId, setFilterId] = useState<PhotoboothFilterId>("original");
  const [frameId, setFrameId] = useState<PhotoboothFrameId>(theme.defaultFrame);
  const [layoutId, setLayoutId] = useState<PhotoboothLayoutId>("single");
  const [activeTab, setActiveTab] = useState<StudioPickerTab>("filter");
  const [timerSeconds, setTimerSeconds] = useState<number>(3);
  const [simulationActive, setSimulationActive] = useState(false);

  const [slots, setSlots] = useState<CapturedSlot[]>([]);
  const [result, setResult] = useState<ComposedPhotoboothResult | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [studioError, setStudioError] = useState<PhotoboothErrorInfo | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  const uploadTargetSlotRef = useRef<number | null>(null);

  const layout = useMemo(() => getLayoutPreset(layoutId), [layoutId]);

  const setResultSafely = useCallback((next: ComposedPhotoboothResult | null) => {
    if (resultUrlRef.current && resultUrlRef.current !== next?.objectUrl) {
      URL.revokeObjectURL(resultUrlRef.current);
    }
    resultUrlRef.current = next?.objectUrl ?? null;
    setResult(next);
  }, []);

  // Preserve & restore keyboard focus when Photobooth Studio dialog opens/closes.
  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = bodyOverflow;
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

  // Changing frame or filter on the Result screen live-recomposes without retaking.
  const handleFrameChange = useCallback(
    (nextFrameId: PhotoboothFrameId) => {
      setFrameId(nextFrameId);
      if (result && slots.length > 0) {
        void runComposition(slots, layoutId, nextFrameId, filterId);
      }
    },
    [result, slots, layoutId, filterId, runComposition]
  );

  const handleFilterChange = useCallback(
    (nextFilterId: PhotoboothFilterId) => {
      setFilterId(nextFilterId);
      if (result && slots.length > 0) {
        void runComposition(slots, layoutId, frameId, nextFilterId);
      }
    },
    [result, slots, layoutId, frameId, runComposition]
  );

  const handleLayoutChange = useCallback(
    (nextLayoutId: PhotoboothLayoutId) => {
      if (nextLayoutId === layoutId) return;
      capture.cancel();
      setLayoutId(nextLayoutId);
      setSlots([]);
      setResultSafely(null);
      setStudioError(null);
    },
    [layoutId, capture, setResultSafely]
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
  }, [capture, setResultSafely]);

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
  const isShowingError = Boolean(studioError || (camera.phase === "error" && !simulationActive && slots.length === 0));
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

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="KalaNikah Photobooth Studio"
      data-testid="photobooth-studio"
      data-render-mode={effectiveRenderMode}
      data-template-id={theme.templateId}
      initial={performance.reducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={performance.reducedMotion ? { opacity: 0 } : { opacity: 0 }}
      transition={{ duration: performance.reducedMotion ? 0.08 : 0.22 }}
      className="fixed inset-0 z-[90] flex h-[100dvh] w-full flex-col overflow-hidden"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
      }}
    >
      {/* Hidden local file input for gallery fallback (never uploaded anywhere) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={handleGalleryFileChange}
      />

      {/* Minimal editorial studio header */}
      <header
        className="flex min-h-[56px] shrink-0 items-center justify-between border-b px-3.5 sm:px-5"
        style={{
          borderColor: theme.borderColor,
          backgroundColor: theme.surfaceColor,
        }}
      >
        <div className="min-w-0 pr-2">
          <p
            className="truncate text-[11px] font-medium uppercase tracking-[0.2em]"
            style={{ color: theme.accentColor }}
          >
            {effectiveRenderMode === "editor"
              ? "Simulasi Editor · Photobooth"
              : "Photobooth Studio"}
          </p>
          <p
            className="truncate text-sm font-medium leading-tight"
            style={{ fontFamily: theme.headingFont }}
          >
            {metadata.coupleNames}
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          data-testid="photobooth-close"
          onClick={handleClose}
          aria-label="Tutup Photobooth Studio"
          className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center border transition hover:opacity-85 cursor-pointer"
          style={{
            borderColor: theme.borderColor,
            color: theme.textColor,
            backgroundColor: theme.surfaceElevatedColor,
          }}
        >
          <X size={19} strokeWidth={1.7} />
        </button>
      </header>

      {/* Main studio viewport */}
      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {result ? (
          <PhotoboothResult
            result={result}
            isRecomposing={isComposing}
            frameId={frameId}
            filterId={filterId}
            shareTitle={metadata.metaTitle ?? metadata.coupleNames}
            theme={theme}
            reducedMotion={performance.reducedMotion}
            onChangeFrame={handleFrameChange}
            onChangeFilter={handleFilterChange}
            onRetake={handleRetakeAll}
            onClose={handleClose}
          />
        ) : isShowingError && activeError ? (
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
        ) : !stageReady && camera.phase !== "requesting" ? (
          <PhotoboothPermissionState
            theme={theme}
            renderMode={effectiveRenderMode}
            coupleNames={metadata.coupleNames}
            pausedFromTab={camera.wasPausedForHidden()}
            onRequestCamera={handleRequestCamera}
            onStartSimulation={handleStartSimulation}
            onPickGallery={() => triggerGalleryPicker()}
          />
        ) : (
          <>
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
                isLoading={camera.phase === "requesting" || isComposing}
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
              />
            </div>

            <PhotoboothSlotStrip
              totalSlots={layout.slotCount}
              slots={slots}
              activeSlotIndex={activeSlotIndex}
              theme={theme}
              disabled={capture.isBusy || isComposing}
              onRetakeSlot={(idx) => void handleRetakeSlot(idx)}
              onComposeReady={() => void runComposition(slots, layoutId, frameId, filterId)}
            />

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
              onToggleTimer={() => setTimerSeconds((prev) => (prev === 0 ? 3 : 0))}
              canSwitchCamera={camera.canSwitchCamera}
              onSwitchCamera={() => void camera.switchCamera()}
              onPickGallery={() => triggerGalleryPicker()}
              onCapture={() => void handleCapture()}
              captureDisabled={capture.isBusy || isComposing || camera.phase === "requesting"}
              captureLabel={
                layout.slotCount > 1
                  ? `Ambil ${layout.slotCount - slots.length} foto`
                  : "Ambil foto"
              }
              isSimulated={simulationActive}
              theme={theme}
            />
          </>
        )}
      </main>
    </motion.div>
  );
}
