import { isInAppBrowser } from "@/src/lib/photobooth/in-app-browser";
import type {
  PhotoboothErrorCode,
  PhotoboothErrorInfo,
  PhotoboothFacingMode,
  PhotoboothQualityMode,
} from "../types";

export interface CameraEnvironmentCheck {
  supported: boolean;
  secureContext: boolean;
  inAppBrowser: boolean;
  error?: PhotoboothErrorInfo;
}

export function checkCameraEnvironment(): CameraEnvironmentCheck {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      supported: false,
      secureContext: false,
      inAppBrowser: false,
      error: buildCameraError("unsupported"),
    };
  }
  const inApp = isInAppBrowser(navigator.userAgent);
  const secure = window.isSecureContext;
  if (!secure) {
    return {
      supported: false,
      secureContext: false,
      inAppBrowser: inApp,
      error: buildCameraError("insecure-context", inApp),
    };
  }
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
    return {
      supported: false,
      secureContext: true,
      inAppBrowser: inApp,
      error: buildCameraError("unsupported", inApp),
    };
  }
  return { supported: true, secureContext: true, inAppBrowser: inApp };
}

/**
 * Returns ordered getUserMedia constraint fallbacks: starts with optimal resolution
 * for the selected quality mode and gracefully degrades if a webcam/phone rejects it.
 */
export function buildCameraConstraintsList(
  facingMode: PhotoboothFacingMode,
  quality: PhotoboothQualityMode = "balanced"
): MediaStreamConstraints[] {
  const idealWidth = quality === "high" ? 1920 : quality === "low" ? 960 : 1280;
  const idealHeight = quality === "high" ? 1440 : quality === "low" ? 720 : 960;

  return [
    {
      audio: false,
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: idealWidth },
        height: { ideal: idealHeight },
      },
    },
    {
      audio: false,
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    },
    {
      audio: false,
      video: {
        facingMode,
      },
    },
    {
      audio: false,
      video: true,
    },
  ];
}

export function classifyCameraError(error: unknown): PhotoboothErrorCode {
  if (!error) return "unknown";
  const name =
    typeof error === "object" && "name" in error && typeof error.name === "string"
      ? error.name
      : "";
  const message =
    typeof error === "object" && "message" in error && typeof error.message === "string"
      ? error.message.toLowerCase()
      : "";

  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return "permission-denied";
  }
  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    name === "OverconstrainedError"
  ) {
    return "camera-unavailable";
  }
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return "camera-busy";
  }
  if (name === "TypeError" && message.includes("secure")) {
    return "insecure-context";
  }
  return "unknown";
}

export function buildCameraError(
  code: PhotoboothErrorCode,
  inApp = false
): PhotoboothErrorInfo {
  switch (code) {
    case "permission-denied":
      return {
        code,
        title: "Izin kamera ditolak",
        description:
          "Browser belum mengizinkan akses kamera. Aktifkan izin kamera pada pengaturan browser, atau pilih foto dari galeri perangkat.",
        hint: inApp
          ? "Browser di dalam aplikasi (Instagram/WhatsApp/TikTok) sering membatasi kamera. Buka tautan ini di Safari atau Chrome."
          : undefined,
        canRetry: true,
        canUploadFallback: true,
      };
    case "camera-unavailable":
      return {
        code,
        title: "Kamera tidak ditemukan",
        description:
          "Tidak ada perangkat kamera yang siap digunakan pada perangkat ini. Kamu tetap bisa membuat photostrip dari foto galeri.",
        canRetry: true,
        canUploadFallback: true,
      };
    case "camera-busy":
      return {
        code,
        title: "Kamera sedang digunakan aplikasi lain",
        description:
          "Tutup aplikasi atau tab lain yang sedang memakai kamera, lalu coba aktifkan kembali.",
        canRetry: true,
        canUploadFallback: true,
      };
    case "insecure-context":
      return {
        code,
        title: "Koneksi aman (HTTPS) diperlukan",
        description:
          "Fitur kamera hanya dapat berjalan melalui HTTPS atau localhost. Kamu tetap dapat mengunggah foto dari perangkat.",
        hint: inApp ? "Coba buka tautan ini di Chrome atau Safari." : undefined,
        canRetry: false,
        canUploadFallback: true,
      };
    case "unsupported":
      return {
        code,
        title: "Browser tidak mendukung kamera",
        description:
          "Browser ini belum mendukung akses kamera langsung. Gunakan tombol pilih foto dari galeri untuk membuat hasil photobooth.",
        hint: inApp ? "Buka undangan ini di Safari atau Chrome versi terbaru." : undefined,
        canRetry: false,
        canUploadFallback: true,
      };
    case "capture-error":
      return {
        code,
        title: "Gagal mengambil foto",
        description:
          "Frame kamera belum siap saat tombol ditekan. Pastikan kamera menampilkan gambar lalu ulangi pengambilan foto.",
        canRetry: true,
        canUploadFallback: true,
      };
    case "export-error":
      return {
        code,
        title: "Gagal memproses hasil akhir",
        description:
          "Perangkat mengalami kendala saat menyusun gambar. Coba pilih layout lebih ringan atau ulangi proses simpan.",
        canRetry: true,
        canUploadFallback: false,
      };
    default:
      return {
        code: "unknown",
        title: "Kamera belum dapat dibuka",
        description:
          "Terjadi gangguan teknis saat mengakses kamera. Silakan coba lagi atau gunakan foto dari galeri.",
        hint: inApp ? "Coba buka tautan ini di browser utama (Chrome/Safari)." : undefined,
        canRetry: true,
        canUploadFallback: true,
      };
  }
}

export function shouldMirrorStream(facingMode: PhotoboothFacingMode): boolean {
  return facingMode === "user";
}

export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        /* ignore track stop error on closed contexts */
      }
    });
  } catch {
    /* ignore */
  }
}

/**
 * Checks whether CanvasRenderingContext2D.filter is supported in the current browser.
 * Older Safari versions gracefully fall back to post-draw overlay/toning.
 */
export function supportsCanvasFilter(ctx: CanvasRenderingContext2D): boolean {
  return typeof ctx.filter === "string";
}
