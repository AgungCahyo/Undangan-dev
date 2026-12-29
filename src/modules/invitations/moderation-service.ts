import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { PHOTO_COLUMNS, type PhotoRecord } from "@/src/types/photo";
import type { ModerationStatus } from "@/src/types/moderation";

export const PHOTOBOOTH_BUCKET = "photobooth";
export const WISH_MODERATION_COLUMNS = "id, name, message, created_at, status, is_pinned";

export type ShareModerationDecision = Extract<ModerationStatus, "approved" | "hidden">;

export interface ModerationWishRow {
  id: string | number;
  name: string;
  message: string;
  created_at: string;
  status: ModerationStatus;
  is_pinned: boolean;
}

export interface ModerationPhotoRow extends PhotoRecord {
  publicUrl: string;
}

export type ModerationResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

export function publicPhotoStorageUrl(storagePath: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base || !storagePath) return "";
  return `${base}/storage/v1/object/public/${PHOTOBOOTH_BUCKET}/${storagePath}`;
}

export function isShareModerationDecision(value: unknown): value is ShareModerationDecision {
  return value === "approved" || value === "hidden";
}

export async function listInvitationWishes(
  db: SupabaseClient,
  invitationId: string
): Promise<ModerationResult<{ wishes: ModerationWishRow[] }>> {
  const { data, error } = await db
    .from("wishes")
    .select(WISH_MODERATION_COLUMNS)
    .eq("invitation_id", invitationId)
    .order("created_at", { ascending: false });

  if (error) {
    return { ok: false, status: 500, error: "Gagal memuat ucapan." };
  }

  return {
    ok: true,
    data: { wishes: (data ?? []) as ModerationWishRow[] },
  };
}

export async function updateInvitationWishModeration(
  db: SupabaseClient,
  invitationId: string,
  wishId: string | number,
  status: ShareModerationDecision
): Promise<ModerationResult<{ id: string | number; status: ShareModerationDecision }>> {
  const { data, error } = await db
    .from("wishes")
    .update({ status })
    .eq("invitation_id", invitationId)
    .eq("id", wishId)
    .select("id");

  if (error) {
    return { ok: false, status: 500, error: "Gagal memperbarui status ucapan." };
  }
  if (!data || data.length === 0) {
    return { ok: false, status: 404, error: "Ucapan tidak ditemukan." };
  }

  return { ok: true, data: { id: wishId, status } };
}

export async function listInvitationPhotos(
  db: SupabaseClient,
  invitationId: string
): Promise<ModerationResult<{ photos: ModerationPhotoRow[] }>> {
  const { data, error } = await db
    .from("photobooth_photos")
    .select(PHOTO_COLUMNS)
    .eq("invitation_id", invitationId)
    .order("created_at", { ascending: false });

  if (error) {
    return { ok: false, status: 500, error: "Gagal memuat galeri foto PhotoWall." };
  }

  const photos = ((data ?? []) as PhotoRecord[]).map((row) => ({
    ...row,
    publicUrl: publicPhotoStorageUrl(row.storage_path),
  }));

  return { ok: true, data: { photos } };
}

export async function updateInvitationPhotoModeration(
  db: SupabaseClient,
  invitationId: string,
  photoId: string,
  status: ShareModerationDecision
): Promise<ModerationResult<{ id: string; status: ShareModerationDecision }>> {
  const { data, error } = await db
    .from("photobooth_photos")
    .update({ status })
    .eq("invitation_id", invitationId)
    .eq("id", photoId)
    .select("id");

  if (error) {
    return { ok: false, status: 500, error: "Gagal memperbarui status foto." };
  }
  if (!data || data.length === 0) {
    return { ok: false, status: 404, error: "Foto tidak ditemukan." };
  }

  return { ok: true, data: { id: photoId, status } };
}
