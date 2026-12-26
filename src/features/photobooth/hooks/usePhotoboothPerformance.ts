"use client";

import { useEffect, useState } from "react";
import type { PhotoboothQualityMode } from "../types";

export interface PerformanceProfile {
  quality: PhotoboothQualityMode;
  reducedMotion: boolean;
  isLowEndDevice: boolean;
}

/**
 * Selects safe export & camera target quality based on hardware concurrency,
 * device memory hints, and user reduced-motion preference.
 */
export function usePhotoboothPerformance(): PerformanceProfile {
  const [profile, setProfile] = useState<PerformanceProfile>({
    quality: "balanced",
    reducedMotion: false,
    isLowEndDevice: false,
  });

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const compute = () => {
      const reducedMotion = Boolean(media?.matches);
      const cores = navigator.hardwareConcurrency ?? 4;
      const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
      const isLowEndDevice = cores <= 2 || memory <= 2;
      const quality: PhotoboothQualityMode = isLowEndDevice
        ? "low"
        : cores >= 8 && memory >= 6
          ? "high"
          : "balanced";
      setProfile({ quality, reducedMotion, isLowEndDevice });
    };

    compute();
    media?.addEventListener?.("change", compute);
    return () => media?.removeEventListener?.("change", compute);
  }, []);

  return profile;
}
