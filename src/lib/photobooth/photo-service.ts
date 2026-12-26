import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/src/lib/supabase";
import { adminFetch } from "@/src/lib/admin-fetch";
import { MAX_PHOTOBOOTH_BYTES } from "@/src/lib/validation/media";
import type { PhotoRecord, PhotoSettings, PhotoStatus } from "@/src/types/photo";

export type { PhotoRecord, PhotoSettings } from "@/src/types/photo";

export const PHOTO_BUCKET = "photobooth";

const NOT_CONFIGURED = "Fitur kirim foto belum aktif. Silakan hubungi pengelola undangan.";

/** Public URL. With `downloadName` the browser saves the file instead of opening it. */
export function photoUrl(path: string, downloadName?: string): string {
  if (!supabase || !path.trim()) return "";
  return supabase.storage
    .from(PHOTO_BUCKET)
    .getPublicUrl(path, downloadName ? { download: downloadName } : undefined).data.publicUrl;
}

/** "Wedding-Budi-Santoso-2026-12-04-1930.jpg" */
export function photoFileName(photo: PhotoRecord): string {
  const guest =
    photo.guest_name
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 40) || "Tamu";
  const d = new Date(photo.created_at);
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `Wedding-${guest}-${stamp}.jpg`;
}

export class PhotoAlreadySubmittedError extends Error {
  constructor(message = "Foto ini sudah tercatat di sistem Photo Wall.") {
    super(message);
    this.name = "PhotoAlreadySubmittedError";
  }
}

export class PhotoWallFetchError extends Error {
  status: number;
  notConfigured: boolean;

  constructor(message: string, status = 500, notConfigured = false) {
    super(message);
    this.name = "PhotoWallFetchError";
    this.status = status;
    this.notConfigured = notConfigured;
  }
}

/**
 * Upload a guest's photo. Starts as `pending` (never on the event screen until
 * an admin approves it) unless the admin turned on auto-approve — the server
 * decides, and the returned record's `status` says which happened.
 * Callers must have the guest's explicit consent — the DB also rejects
 * rows without `consent = true`.
 *
 * Passing a stable `options.id` makes retries idempotent when a prior attempt
 * succeeded before the HTTP response dropped.
 */
export async function uploadPhoto(
  blob: Blob,
  guestName: string,
  options?: { invitationSlug?: string; invitationId?: string; id?: string }
): Promise<PhotoRecord> {
  if (!supabase || !isSupabaseConfigured) throw new Error(NOT_CONFIGURED);
  if (blob.size <= 0 || blob.size > MAX_PHOTOBOOTH_BYTES) {
    throw new Error("Ukuran foto melebihi batas maksimal 2 MB.");
  }

  const hasCallerId = Boolean(options?.id);
  const id = options?.id || crypto.randomUUID();
  const storage_path = options?.invitationId
    ? `invitations/${options.invitationId}/photos/${id}.jpg`
    : `${id}.jpg`;

  const up = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(storage_path, blob, { contentType: "image/jpeg", upsert: false });
  if (up.error) {
    const rawMsg = up.error.message || "";
    const statusCode = (up.error as { statusCode?: string | number }).statusCode;
    const isDuplicateObject =
      statusCode === 409 ||
      statusCode === "409" ||
      /already exists|duplicate|resource already exists/i.test(rawMsg);

    // When retrying the exact same caller-supplied UUID, an existing object
    // means the earlier Storage upload succeeded; proceed to idempotent submit.
    if (!(hasCallerId && isDuplicateObject)) {
      if (/permission denied|row-level security|42501|unauthorized/i.test(rawMsg)) {
        throw new Error(
          "Pengiriman foto ke penyimpanan ditolak sementara. Pastikan undangan sudah aktif lalu coba kirim ulang."
        );
      }
      throw new Error(rawMsg || "Gagal mengunggah foto.");
    }
  }

  const guest_name = guestName.trim().slice(0, 60) || "Tamu";

  // Row insert goes through the server (service-role). Guest RLS typically
  // only allows status=approved, which would block moderation.
  let res: Response;
  try {
    res = await fetch("/api/photobooth/submit", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id,
        guest_name,
        storage_path,
        ...(options?.invitationSlug ? { invitationSlug: options.invitationSlug } : {}),
      }),
    });
  } catch {
    // Do NOT delete the Storage object on an ambiguous network drop: the server
    // may have already committed the DB row before the response dropped, and an
    // authenticated owner/moderator would otherwise break their own DB record.
    throw new Error("Koneksi terputus saat mencatat foto. Silakan coba kirim ulang.");
  }
  const json = (await res.json().catch(() => ({}))) as { photo?: PhotoRecord; error?: string };
  if (res.status === 409) {
    // Server already committed a row for this UUID — never delete its Storage object.
    throw new PhotoAlreadySubmittedError();
  }
  if (!res.ok || !json.photo) {
    // Authoritative cleanup runs server-side in /api/photobooth/submit for all
    // pre-commit failures. Skip client removal on >=502 (ambiguous proxy errors).
    if (res.status < 502) {
      await supabase.storage.from(PHOTO_BUCKET).remove([storage_path]).catch(() => undefined);
    }
    throw new Error(json.error ?? "Foto gagal dicatat. Silakan coba lagi.");
  }

  return json.photo;
}

/** Approved photos, newest first — what the event screen shows (tenant-scoped via API). */
export async function fetchApprovedPhotos(
  limit = 120,
  invitationSlug?: string
): Promise<PhotoRecord[]> {
  if (!isSupabaseConfigured) return [];
  const url = invitationSlug
    ? `/api/photobooth/photos?invitation=${encodeURIComponent(invitationSlug)}`
    : "/api/photobooth/photos";
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store" });
  } catch {
    throw new PhotoWallFetchError(
      "Koneksi terganggu saat memuat foto. Periksa jaringan lalu coba lagi.",
      0
    );
  }
  const json = (await res.json().catch(() => ({}))) as {
    photos?: PhotoRecord[];
    error?: string;
    notConfigured?: boolean;
  };
  if (res.status === 503 || json.notConfigured) {
    throw new PhotoWallFetchError(
      "Photo Wall belum aktif saat ini.",
      503,
      true
    );
  }
  if (!res.ok) {
    throw new PhotoWallFetchError(
      json.error || "Gagal memuat foto dari Photo Wall. Silakan coba lagi.",
      res.status
    );
  }
  return (Array.isArray(json.photos) ? json.photos : []).slice(0, limit);
}

/**
 * Live updates for the event screen. Reports inserts/updates/deletes so
 * a photo hidden by the admin disappears from the screen within seconds.
 */
export function subscribePhotos(handlers: {
  onUpsert: (photo: PhotoRecord, isNew: boolean) => void;
  onRemove: (id: string) => void;
  onStatusChange?: (status: "SUBSCRIBED" | "TIMED_OUT" | "CHANNEL_ERROR" | "CLOSED") => void;
  invitationId?: string;
}): () => void {
  if (!supabase) return () => {};
  const client = supabase;

  const filterConfig = handlers.invitationId
    ? {
        event: "*" as const,
        schema: "public",
        table: "photobooth_photos",
        filter: `invitation_id=eq.${handlers.invitationId}`,
      }
    : { event: "*" as const, schema: "public", table: "photobooth_photos" };

  const channel: RealtimeChannel = client
    .channel(`photobooth-wall:${handlers.invitationId ?? "root"}`)
    .on("postgres_changes", filterConfig, (payload) => {
      if (payload.eventType === "DELETE") {
        const id = (payload.old as { id?: string }).id;
        if (id) handlers.onRemove(id);
        return;
      }
      const photo = payload.new as PhotoRecord & { invitation_id?: string | null };
      // Prevent other tenants' realtime rows from polluting the legacy root wall.
      if (!handlers.invitationId && photo.invitation_id) return;
      if (photo.status === "approved") {
        const wasApproved =
          payload.eventType === "UPDATE" &&
          (payload.old as PhotoRecord | undefined)?.status === "approved";
        handlers.onUpsert(photo, !wasApproved);
      } else {
        handlers.onRemove(photo.id);
      }
    })
    .subscribe((status) => {
      if (
        status === "SUBSCRIBED" ||
        status === "TIMED_OUT" ||
        status === "CHANNEL_ERROR" ||
        status === "CLOSED"
      ) {
        handlers.onStatusChange?.(status);
      }
    });

  return () => {
    void client.removeChannel(channel);
  };
}

/* ------------------------------- admin (auth) ------------------------------ */

export async function fetchAllPhotosForModeration(): Promise<PhotoRecord[]> {
  const { photos } = await adminFetch<{ photos: PhotoRecord[] }>("/api/admin/photos", "GET");
  return photos;
}

export async function setPhotoStatus(id: string, status: PhotoStatus) {
  await adminFetch("/api/admin/photos", "PATCH", { id, status });
}

export async function deletePhoto(photo: PhotoRecord) {
  await adminFetch("/api/admin/photos", "DELETE", { id: photo.id });
}

export async function fetchPhotoSettings(): Promise<PhotoSettings> {
  return adminFetch<PhotoSettings>("/api/admin/photo-settings", "GET");
}

export async function setPhotoAutoApprove(autoApprove: boolean) {
  await adminFetch("/api/admin/photo-settings", "PATCH", { autoApprove });
}
