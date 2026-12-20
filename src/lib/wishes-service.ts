import { supabase, isSupabaseConfigured } from "./supabase";
import { adminFetch } from "./admin-fetch";
import type { WishStatus } from "@/src/types/moderation";
import type { WishRecord } from "@/src/types/wish";

export type { WishRecord } from "@/src/types/wish";

// Keep the admin moderation tools available, but let new wishes appear
// immediately while approval is disabled.
export const WISH_APPROVAL_REQUIRED = false;

const NOT_CONFIGURED_MESSAGE =
  "Fitur ucapan belum aktif. Silakan hubungi pengelola undangan.";

/**
 * Save wish through POST /api/wishes so length validation, rate limiting,
 * and initial moderation status are enforced on the server.
 */
export async function saveWish(name: string, message: string, invitationSlug?: string) {
  try {
    const res = await fetch("/api/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        message: message.trim(),
        ...(invitationSlug ? { invitationSlug } : {}),
      }),
    });

    const payload = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      data?: WishRecord;
      error?: string;
    };

    if (!res.ok || !payload.success || !payload.data) {
      throw new Error(payload.error || NOT_CONFIGURED_MESSAGE);
    }

    return { success: true, data: payload.data };
  } catch (error) {
    console.error("Failed to save wish:", error);
    throw error;
  }
}

/**
 * Fetch only approved wishes via GET /api/wishes — scoped by invitationSlug
 * when viewing a dynamic multi-tenant route (`/i/[slug]`).
 */
export async function fetchWishes(invitationSlug?: string) {
  if (!isSupabaseConfigured) {
    return { success: false, data: [], notConfigured: true as const };
  }

  try {
    const url = invitationSlug
      ? `/api/wishes?invitation=${encodeURIComponent(invitationSlug)}`
      : "/api/wishes";
    const res = await fetch(url, { cache: "no-store" });
    const payload = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      wishes?: WishRecord[];
      error?: string;
    };

    if (res.status === 503) {
      return { success: false, data: [], notConfigured: true as const };
    }

    if (res.status === 404) {
      return { success: false, data: [], notFound: true as const };
    }

    if (!res.ok || !payload.success) {
      throw new Error(payload.error || "Gagal memuat ucapan.");
    }

    return {
      success: true,
      data: (payload.wishes ?? []).map((wish) => ({
        id: wish.id,
        name: wish.name,
        message: wish.message,
        date: wish.created_at.split("T")[0],
        isPinned: wish.is_pinned,
      })),
    };
  } catch (error) {
    console.error("Failed to fetch wishes:", error);
    throw error;
  }
}

/* ------------------------------ admin (server) ----------------------------- */
// Moderation goes through /api/admin/wishes (service-role key, PIN-checked).
// Doing it with the anon key from the browser meant RLS could silently turn
// update/delete into "0 rows affected" while the UI still reported success.

/** Fetch every wish regardless of status, for the admin moderation panel. */
export async function fetchAllWishesForModeration(): Promise<WishRecord[]> {
  const { wishes } = await adminFetch<{ wishes: WishRecord[] }>("/api/admin/wishes", "GET");
  return wishes;
}

/** Approve, hide, or reset a wish's moderation status from the admin panel. */
export async function updateWishStatus(id: number, status: WishStatus) {
  await adminFetch("/api/admin/wishes", "PATCH", { id, status });
  return { success: true };
}

/**
 * Pin or unpin a wish so it surfaces above the general Wishes wall — meant
 * for admin-curated highlights (e.g. a message from the parents). Only
 * matters for wishes that are already "approved".
 */
export async function togglePinWish(id: number, isPinned: boolean) {
  await adminFetch("/api/admin/wishes", "PATCH", { id, is_pinned: isPinned });
  return { success: true };
}

/** Permanently delete a wish (e.g. clear spam instead of just hiding it). */
export async function deleteWish(id: number) {
  await adminFetch("/api/admin/wishes", "DELETE", { id });
  return { success: true };
}

/**
 * Get total wishes count
 */
export async function getWishesCount() {
  if (!supabase || !isSupabaseConfigured) {
    return { success: false, count: 0 };
  }

  try {
    const { count, error } = await supabase
      .from("wishes")
      .select("*", { count: "exact", head: true });

    if (error) {
      throw new Error(error.message);
    }

    return { success: true, count: count || 0 };
  } catch (error) {
    console.error("Failed to get wishes count:", error);
    throw error;
  }
}