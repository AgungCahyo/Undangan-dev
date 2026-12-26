"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  buildCameraConstraintsList,
  buildCameraError,
  checkCameraEnvironment,
  classifyCameraError,
  stopMediaStream,
} from "../engine/camera";
import type {
  PhotoboothErrorInfo,
  PhotoboothFacingMode,
  PhotoboothQualityMode,
} from "../types";

export type CameraHookPhase = "idle" | "requesting" | "ready" | "error";

export function usePhotoboothCamera(quality: PhotoboothQualityMode = "balanced") {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const pausedForHiddenRef = useRef(false);

  const [phase, setPhase] = useState<CameraHookPhase>("idle");
  const [facing, setFacing] = useState<PhotoboothFacingMode>("user");
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [error, setError] = useState<PhotoboothErrorInfo | null>(null);
  const [resolution, setResolution] = useState<{ width: number; height: number } | null>(null);

  const stopStream = useCallback(() => {
    requestIdRef.current += 1;
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    setResolution(null);
  }, []);

  const attachStreamToVideo = useCallback(async (stream: MediaStream) => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    video.playsInline = true;
    video.muted = true;
    try {
      await video.play();
    } catch {
      /* autoplay might resolve lazily on some mobile browsers */
    }
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      setResolution({ width: video.videoWidth, height: video.videoHeight });
    }
  }, []);

  const startCamera = useCallback(
    async (requestedFacing: PhotoboothFacingMode = facing) => {
      const env = checkCameraEnvironment();
      if (!env.supported && env.error) {
        setError(env.error);
        setPhase("error");
        return false;
      }

      stopMediaStream(streamRef.current);
      streamRef.current = null;
      const myRequestId = ++requestIdRef.current;
      const isStale = () => !mountedRef.current || myRequestId !== requestIdRef.current;

      setError(null);
      setPhase("requesting");

      const constraintsList = buildCameraConstraintsList(requestedFacing, quality);
      let obtainedStream: MediaStream | null = null;
      let lastError: unknown = null;

      for (const constraints of constraintsList) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia(constraints);
          if (isStale()) {
            stopMediaStream(stream);
            return false;
          }
          obtainedStream = stream;
          break;
        } catch (err) {
          lastError = err;
          const code = classifyCameraError(err);
          // Do not keep retrying weaker constraints if user actively denied permission.
          if (code === "permission-denied" || code === "camera-busy") {
            break;
          }
        }
      }

      if (isStale()) {
        stopMediaStream(obtainedStream);
        return false;
      }

      if (!obtainedStream) {
        const code = classifyCameraError(lastError);
        setError(buildCameraError(code, env.inAppBrowser));
        setPhase("error");
        return false;
      }

      streamRef.current = obtainedStream;
      setFacing(requestedFacing);
      await attachStreamToVideo(obtainedStream);

      if (isStale()) {
        stopMediaStream(obtainedStream);
        return false;
      }

      setPhase("ready");

      // Device enumeration gives accurate count only after permission is granted.
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!isStale()) {
          const videoInputs = devices.filter((device) => device.kind === "videoinput");
          setCanSwitchCamera(videoInputs.length > 1);
        }
      } catch {
        /* ignore enumerateDevices failures on restricted contexts */
      }

      return true;
    },
    [attachStreamToVideo, facing, quality]
  );

  const switchCamera = useCallback(async () => {
    const nextFacing: PhotoboothFacingMode = facing === "user" ? "environment" : "user";
    return startCamera(nextFacing);
  }, [facing, startCamera]);

  const retryCamera = useCallback(() => startCamera(facing), [facing, startCamera]);

  const resetToIdle = useCallback(() => {
    stopStream();
    setError(null);
    setPhase("idle");
  }, [stopStream]);

  // Attach active stream if video element mounts slightly after stream resolves.
  const bindVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      videoRef.current = node;
      if (node && streamRef.current && node.srcObject !== streamRef.current) {
        void attachStreamToVideo(streamRef.current);
      }
    },
    [attachStreamToVideo]
  );

  // Clean up tracks when page tab becomes hidden so camera light turns off,
  // and mark paused so user can resume explicitly when returning.
  useEffect(() => {
    mountedRef.current = true;
    const onVisibilityChange = () => {
      if (document.hidden && streamRef.current) {
        pausedForHiddenRef.current = true;
        stopStream();
        setPhase("idle");
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      mountedRef.current = false;
      pausedForHiddenRef.current = false;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopStream();
    };
  }, [stopStream]);

  return {
    videoRef,
    bindVideoRef,
    phase,
    facing,
    canSwitchCamera,
    error,
    resolution,
    startCamera,
    switchCamera,
    retryCamera,
    stopStream,
    resetToIdle,
    hasActiveStream: () => Boolean(streamRef.current?.active),
    wasPausedForHidden: () => pausedForHiddenRef.current,
  };
}
