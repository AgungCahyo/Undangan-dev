import type { PhotoRecord } from "@/src/types/photo";
import type { ResolvedFeatureState } from "@/src/templates/shared/capabilities";
import { PhotoAlreadySubmittedError, uploadPhoto } from "@/src/lib/photobooth/photo-service";
import { convertResultToUploadJpegBlob } from "./export";
import type { ComposedPhotoboothResult, PhotoboothRenderMode } from "../types";

export type WallSendState =
  | "idle"
  | "sending"
  | "sent-pending"
  | "sent-approved"
  | "already-sent"
  | "simulated"
  | "error";

export interface PhotoboothWallCapability {
  canInteract: boolean;
  isSimulated: boolean;
  isBlocked: boolean;
  reason?: "not_configured" | "capability_disabled" | "entitlement_disabled";
  buttonLabel: string;
  helperText: string;
}

export type PhotoboothWallSubmitResult =
  | {
      ok: true;
      simulated: true;
      status: "pending";
      message: string;
    }
  | {
      ok: true;
      simulated: false;
      status: "pending" | "approved";
      photo: PhotoRecord;
      message: string;
    }
  | {
      ok: true;
      simulated: false;
      alreadySubmitted: true;
      message: string;
    }
  | {
      ok: false;
      simulated: boolean;
      error: string;
    };

export interface PhotoboothWallSubmitDeps {
  convertToJpeg?: (result: ComposedPhotoboothResult) => Promise<Blob>;
  uploadPhotoFn?: typeof uploadPhoto;
}

export function normalizePhotoboothGuestName(raw: string | undefined): string {
  const cleaned = (raw ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!cleaned || cleaned === "-") return "";
  return cleaned;
}

export function resolvePhotoboothWallCapability(input: {
  renderMode: PhotoboothRenderMode;
  isSupabaseConfigured: boolean;
  photoWallCapability?: ResolvedFeatureState;
  photoboothCapability?: ResolvedFeatureState;
}): PhotoboothWallCapability {
  if (input.renderMode === "editor") {
    return {
      canInteract: true,
      isSimulated: true,
      isBlocked: false,
      buttonLabel: "Simulasi Kirim ke Wall",
      helperText: "Mode editor — hanya simulasi, tidak mengirim foto ke server.",
    };
  }

  if (input.renderMode === "preview") {
    return {
      canInteract: true,
      isSimulated: true,
      isBlocked: false,
      buttonLabel: "Simulasi Kirim ke Wall",
      helperText: "Mode pratinjau — pengiriman disimulasikan tanpa menyimpan data.",
    };
  }

  if (!input.isSupabaseConfigured) {
    return {
      canInteract: false,
      isSimulated: false,
      isBlocked: true,
      reason: "not_configured",
      buttonLabel: "Photo Wall Belum Aktif",
      helperText:
        "Pengiriman ke Photo Wall belum aktif saat ini. Kamu tetap bisa mengunduh foto.",
    };
  }

  if (input.photoboothCapability && !input.photoboothCapability.entitled) {
    return {
      canInteract: false,
      isSimulated: false,
      isBlocked: true,
      reason: "entitlement_disabled",
      buttonLabel: "Kirim ke Wall Tidak Tersedia",
      helperText: "Fitur kirim foto ke Photo Wall tidak aktif pada paket undangan ini.",
    };
  }

  if (
    input.photoWallCapability &&
    (!input.photoWallCapability.supported ||
      !input.photoWallCapability.enabled ||
      !input.photoWallCapability.entitled ||
      !input.photoWallCapability.runtimeAvailable)
  ) {
    return {
      canInteract: false,
      isSimulated: false,
      isBlocked: true,
      reason: "capability_disabled",
      buttonLabel: "Photo Wall Nonaktif",
      helperText:
        "Photo Wall sedang tidak aktif untuk undangan ini. Kamu tetap bisa mengunduh foto.",
    };
  }

  return {
    canInteract: true,
    isSimulated: false,
    isBlocked: false,
    buttonLabel: "Kirim ke Photo Wall",
    helperText: "Foto akan ditinjau pengelola terlebih dahulu sebelum tampil di Photo Wall.",
  };
}

export async function submitPhotoboothToWall(
  input: {
    renderMode: PhotoboothRenderMode;
    isSupabaseConfigured: boolean;
    photoWallCapability?: ResolvedFeatureState;
    photoboothCapability?: ResolvedFeatureState;
    result: ComposedPhotoboothResult;
    guestName: string;
    consent: boolean;
    invitationSlug?: string;
    invitationId?: string;
    submissionId?: string;
  },
  deps: PhotoboothWallSubmitDeps = {}
): Promise<PhotoboothWallSubmitResult> {
  if (!input.consent) {
    return {
      ok: false,
      simulated: input.renderMode !== "published",
      error: "Centang persetujuan terlebih dahulu untuk mengirim foto ke Photo Wall.",
    };
  }

  const capability = resolvePhotoboothWallCapability({
    renderMode: input.renderMode,
    isSupabaseConfigured: input.isSupabaseConfigured,
    photoWallCapability: input.photoWallCapability,
    photoboothCapability: input.photoboothCapability,
  });

  if (input.renderMode === "editor") {
    return {
      ok: true,
      simulated: true,
      status: "pending",
      message: "Simulasi editor berhasil — foto tidak dikirim ke Photo Wall atau database.",
    };
  }

  if (input.renderMode === "preview") {
    return {
      ok: true,
      simulated: true,
      status: "pending",
      message: "Simulasi pratinjau berhasil — foto tidak diunggah ke server.",
    };
  }

  if (!capability.canInteract) {
    return {
      ok: false,
      simulated: false,
      error: capability.helperText,
    };
  }

  const normalizedGuest = normalizePhotoboothGuestName(input.guestName) || "Tamu";
  const convert = deps.convertToJpeg ?? convertResultToUploadJpegBlob;
  const execUpload = deps.uploadPhotoFn ?? uploadPhoto;

  try {
    const jpegBlob = await convert(input.result);
    if (jpegBlob.size <= 0) {
      throw new Error("Hasil foto kosong. Silakan coba kirim ulang.");
    }
    const photo = await execUpload(jpegBlob, normalizedGuest, {
      ...(input.invitationSlug ? { invitationSlug: input.invitationSlug } : {}),
      ...(input.invitationId ? { invitationId: input.invitationId } : {}),
      ...(input.submissionId ? { id: input.submissionId } : {}),
    });

    if (photo.status === "approved") {
      return {
        ok: true,
        simulated: false,
        status: "approved",
        photo,
        message: "Foto berhasil dikirim dan langsung tampil di Photo Wall.",
      };
    }

    return {
      ok: true,
      simulated: false,
      status: "pending",
      photo,
      message:
        "Foto berhasil dikirim dan menunggu persetujuan sebelum tampil di Photo Wall.",
    };
  } catch (err) {
    if (err instanceof PhotoAlreadySubmittedError) {
      return {
        ok: true,
        simulated: false,
        alreadySubmitted: true,
        message: err.message,
      };
    }
    const rawMessage = err instanceof Error ? err.message : "";
    return {
      ok: false,
      simulated: false,
      error:
        rawMessage.trim() ||
        "Gagal mengirim foto ke Photo Wall. Foto kamu tetap aman dan bisa dicoba kirim ulang.",
    };
  }
}
