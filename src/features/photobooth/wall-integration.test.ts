import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { ResolvedFeatureState } from "@/src/templates/shared/capabilities";
import type { PhotoRecord } from "@/src/types/photo";
import {
  normalizePhotoboothGuestName,
  resolvePhotoboothWallCapability,
  submitPhotoboothToWall,
} from "./engine/wall-upload";
import type { ComposedPhotoboothResult } from "./types";

const ROOT = process.cwd();

function makeCapability(overrides: Partial<ResolvedFeatureState> = {}): ResolvedFeatureState {
  return {
    supported: true,
    enabled: true,
    entitled: true,
    modeAvailable: true,
    runtimeAvailable: true,
    visible: true,
    interactive: true,
    ...overrides,
  };
}

function makeResult(mimeType: "image/png" | "image/jpeg" = "image/png"): ComposedPhotoboothResult {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  return {
    blob: new Blob([bytes], { type: mimeType }),
    objectUrl: "blob:test-result",
    width: 1080,
    height: 1350,
    mimeType,
    layoutId: "single",
    frameId: "clean-minimal",
    filterId: "original",
    filename: "kalanikah-photobooth-test.png",
    createdAt: 1700000000000,
  };
}

function makePhotoRecord(status: PhotoRecord["status"]): PhotoRecord {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    created_at: "2026-12-26T00:00:00.000Z",
    guest_name: "Budi Santoso",
    storage_path:
      "invitations/22222222-2222-4222-8222-222222222222/photos/11111111-1111-4111-8111-111111111111.jpg",
    status,
  };
}

describe("Photobooth to Photo Wall — Integration Contract", () => {
  it("normalizes guest names and strips standalone '-' placeholder", () => {
    expect(normalizePhotoboothGuestName("-")).toBe("");
    expect(normalizePhotoboothGuestName("   Budi   Santoso  ")).toBe("Budi Santoso");
    expect(normalizePhotoboothGuestName("A".repeat(80))).toHaveLength(60);
    expect(normalizePhotoboothGuestName(undefined)).toBe("");
  });

  it("simulates safely in editor and preview modes with zero upload or conversion calls", async () => {
    const convertToJpeg = vi.fn();
    const uploadPhotoFn = vi.fn();

    const editorRes = await submitPhotoboothToWall(
      {
        renderMode: "editor",
        isSupabaseConfigured: true,
        result: makeResult(),
        guestName: "Siti",
        consent: true,
        invitationSlug: "alya-raka",
        invitationId: "22222222-2222-4222-8222-222222222222",
      },
      { convertToJpeg, uploadPhotoFn }
    );
    expect(editorRes).toMatchObject({ ok: true, simulated: true, status: "pending" });

    const previewRes = await submitPhotoboothToWall(
      {
        renderMode: "preview",
        isSupabaseConfigured: true,
        result: makeResult(),
        guestName: "Siti",
        consent: true,
        invitationSlug: "alya-raka",
        invitationId: "22222222-2222-4222-8222-222222222222",
      },
      { convertToJpeg, uploadPhotoFn }
    );
    expect(previewRes).toMatchObject({ ok: true, simulated: true, status: "pending" });

    expect(convertToJpeg).not.toHaveBeenCalled();
    expect(uploadPhotoFn).not.toHaveBeenCalled();
  });

  it("blocks active upload in published mode when backend is unconfigured or capability disabled", () => {
    const unconfigured = resolvePhotoboothWallCapability({
      renderMode: "published",
      isSupabaseConfigured: false,
      photoWallCapability: makeCapability(),
    });
    expect(unconfigured.canInteract).toBe(false);
    expect(unconfigured.isBlocked).toBe(true);
    expect(unconfigured.reason).toBe("not_configured");

    const disabledWall = resolvePhotoboothWallCapability({
      renderMode: "published",
      isSupabaseConfigured: true,
      photoWallCapability: makeCapability({ enabled: false, visible: false }),
    });
    expect(disabledWall.canInteract).toBe(false);
    expect(disabledWall.isBlocked).toBe(true);
    expect(disabledWall.reason).toBe("capability_disabled");

    const unentitledBooth = resolvePhotoboothWallCapability({
      renderMode: "published",
      isSupabaseConfigured: true,
      photoboothCapability: makeCapability({ entitled: false }),
    });
    expect(unentitledBooth.canInteract).toBe(false);
    expect(unentitledBooth.isBlocked).toBe(true);
    expect(unentitledBooth.reason).toBe("entitlement_disabled");
  });

  it("requires explicit consent before invoking upload", async () => {
    const convertToJpeg = vi.fn();
    const uploadPhotoFn = vi.fn();

    const res = await submitPhotoboothToWall(
      {
        renderMode: "published",
        isSupabaseConfigured: true,
        photoWallCapability: makeCapability(),
        result: makeResult(),
        guestName: "Budi",
        consent: false,
        invitationSlug: "alya-raka",
        invitationId: "22222222-2222-4222-8222-222222222222",
      },
      { convertToJpeg, uploadPhotoFn }
    );

    expect(res.ok).toBe(false);
    expect(convertToJpeg).not.toHaveBeenCalled();
    expect(uploadPhotoFn).not.toHaveBeenCalled();
  });

  it("converts photo to JPEG, forwards invitation identity, and distinguishes pending vs approved", async () => {
    const jpegBlob = new Blob([new Uint8Array([255, 216, 255])], { type: "image/jpeg" });
    const convertToJpeg = vi.fn().mockResolvedValue(jpegBlob);
    const uploadPhotoFn = vi
      .fn()
      .mockResolvedValueOnce(makePhotoRecord("pending"))
      .mockResolvedValueOnce(makePhotoRecord("approved"));

    const pendingRes = await submitPhotoboothToWall(
      {
        renderMode: "published",
        isSupabaseConfigured: true,
        photoWallCapability: makeCapability(),
        result: makeResult("image/png"),
        guestName: "  Budi Santoso ",
        consent: true,
        invitationSlug: "alya-raka",
        invitationId: "22222222-2222-4222-8222-222222222222",
      },
      { convertToJpeg, uploadPhotoFn }
    );

    expect(convertToJpeg).toHaveBeenCalledTimes(1);
    expect(uploadPhotoFn).toHaveBeenCalledWith(jpegBlob, "Budi Santoso", {
      invitationSlug: "alya-raka",
      invitationId: "22222222-2222-4222-8222-222222222222",
    });
    expect(pendingRes).toMatchObject({ ok: true, simulated: false, status: "pending" });
    if (pendingRes.ok) {
      expect(pendingRes.message).toMatch(/menunggu persetujuan/i);
    }

    const approvedRes = await submitPhotoboothToWall(
      {
        renderMode: "published",
        isSupabaseConfigured: true,
        photoWallCapability: makeCapability(),
        result: makeResult("image/png"),
        guestName: "-",
        consent: true,
        invitationSlug: "alya-raka",
        invitationId: "22222222-2222-4222-8222-222222222222",
      },
      { convertToJpeg, uploadPhotoFn }
    );

    expect(uploadPhotoFn).toHaveBeenLastCalledWith(jpegBlob, "Tamu", {
      invitationSlug: "alya-raka",
      invitationId: "22222222-2222-4222-8222-222222222222",
    });
    expect(approvedRes).toMatchObject({ ok: true, simulated: false, status: "approved" });
    if (approvedRes.ok) {
      expect(approvedRes.message).toMatch(/langsung tampil/i);
    }
  });

  it("returns actionable error when upload fails so user can retry without retaking", async () => {
    const convertToJpeg = vi
      .fn()
      .mockResolvedValue(new Blob([new Uint8Array([255, 216, 255])], { type: "image/jpeg" }));
    const uploadPhotoFn = vi
      .fn()
      .mockRejectedValue(new Error("Ukuran foto melebihi batas maksimal 2 MB."));

    const res = await submitPhotoboothToWall(
      {
        renderMode: "published",
        isSupabaseConfigured: true,
        photoWallCapability: makeCapability(),
        result: makeResult(),
        guestName: "Dewi",
        consent: true,
        invitationSlug: "alya-raka",
        invitationId: "22222222-2222-4222-8222-222222222222",
      },
      { convertToJpeg, uploadPhotoFn }
    );

    expect(res).toEqual({
      ok: false,
      simulated: false,
      error: "Ukuran foto melebihi batas maksimal 2 MB.",
    });
  });

  it("preserves server moderation, approved-only public read, and orphan cleanup contracts", () => {
    const photosRoute = readFileSync(
      path.join(ROOT, "app/api/photobooth/photos/route.ts"),
      "utf8"
    );
    expect(photosRoute).toContain('.eq("status", "approved")');

    const submitRoute = readFileSync(
      path.join(ROOT, "app/api/photobooth/submit/route.ts"),
      "utf8"
    );
    expect(submitRoute).toContain('consent: true');
    expect(submitRoute).toContain('status: autoApprove ? "approved" : "pending"');
    expect(submitRoute).toContain("cleanupUploadedPhoto");
    expect(submitRoute).toContain("MAX_PHOTOBOOTH_BYTES");

    const photoService = readFileSync(
      path.join(ROOT, "src/lib/photobooth/photo-service.ts"),
      "utf8"
    );
    expect(photoService).toContain("remove([storage_path])");
    expect(photoService).toContain('contentType: "image/jpeg"');
    expect(photoService).toContain("MAX_PHOTOBOOTH_BYTES");

    const resultSrc = readFileSync(
      path.join(ROOT, "src/features/photobooth/components/PhotoboothResult.tsx"),
      "utf8"
    );
    // Download button must never be disabled by wall upload state.
    const downloadIdx = resultSrc.indexOf('data-testid="photobooth-download"');
    expect(downloadIdx).toBeGreaterThan(-1);
    const downloadSnippet = resultSrc.slice(downloadIdx, downloadIdx + 240);
    expect(downloadSnippet).not.toContain("disabled=");
  });

  it("reuses stable submissionId on retries and treats 409 as already submitted without deleting Storage", async () => {
    const { PhotoAlreadySubmittedError } = await import("@/src/lib/photobooth/photo-service");
    const jpegBlob = new Blob([new Uint8Array([255, 216, 255])], { type: "image/jpeg" });
    const convertToJpeg = vi.fn().mockResolvedValue(jpegBlob);
    const uploadPhotoFn = vi
      .fn()
      .mockRejectedValueOnce(new Error("Koneksi terputus saat mencatat foto. Silakan coba kirim ulang."))
      .mockRejectedValueOnce(new PhotoAlreadySubmittedError());

    const stableId = "33333333-3333-4333-8333-333333333333";

    const first = await submitPhotoboothToWall(
      {
        renderMode: "published",
        isSupabaseConfigured: true,
        photoWallCapability: makeCapability(),
        result: makeResult(),
        guestName: "Dewi",
        consent: true,
        invitationSlug: "alya-raka",
        invitationId: "22222222-2222-4222-8222-222222222222",
        submissionId: stableId,
      },
      { convertToJpeg, uploadPhotoFn }
    );
    expect(first.ok).toBe(false);

    const retry = await submitPhotoboothToWall(
      {
        renderMode: "published",
        isSupabaseConfigured: true,
        photoWallCapability: makeCapability(),
        result: makeResult(),
        guestName: "Dewi",
        consent: true,
        invitationSlug: "alya-raka",
        invitationId: "22222222-2222-4222-8222-222222222222",
        submissionId: stableId,
      },
      { convertToJpeg, uploadPhotoFn }
    );

    expect(uploadPhotoFn).toHaveBeenNthCalledWith(1, jpegBlob, "Dewi", {
      invitationSlug: "alya-raka",
      invitationId: "22222222-2222-4222-8222-222222222222",
      id: stableId,
    });
    expect(uploadPhotoFn).toHaveBeenNthCalledWith(2, jpegBlob, "Dewi", {
      invitationSlug: "alya-raka",
      invitationId: "22222222-2222-4222-8222-222222222222",
      id: stableId,
    });
    expect(retry).toEqual({
      ok: true,
      simulated: false,
      alreadySubmitted: true,
      message: "Foto ini sudah tercatat di sistem Photo Wall.",
    });

    const photoService = readFileSync(
      path.join(ROOT, "src/lib/photobooth/photo-service.ts"),
      "utf8"
    );
    const catchBlock = photoService.slice(
      photoService.indexOf("} catch {"),
      photoService.indexOf("const json =")
    );
    expect(catchBlock).not.toContain(".remove(");
    expect(photoService).toContain("res.status === 409");
    expect(photoService).toContain("res.status < 502");

    const submitRoute = readFileSync(
      path.join(ROOT, "app/api/photobooth/submit/route.ts"),
      "utf8"
    );
    const dupIdx = submitRoute.indexOf('error.code === "23505"');
    expect(dupIdx).toBeGreaterThan(-1);
    const dupBlock = submitRoute.slice(dupIdx, dupIdx + 120);
    expect(dupBlock).not.toContain("cleanupUploadedPhoto");
  });
});
