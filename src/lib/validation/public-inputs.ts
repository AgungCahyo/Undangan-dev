import { z } from "zod";

/** Pure Zod validation schemas shared by API routes and unit tests. */

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const TENANT_PHOTO_PATH_RE =
  /^invitations\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/photos\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.jpg$/i;

export const wishInputSchema = z.object({
  name: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length >= 1 && v.length <= 60, {
      message: "Nama harus 1–60 karakter.",
    }),
  message: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length >= 1 && v.length <= 300, {
      message: "Ucapan harus 1–300 karakter.",
    }),
});

export const guestLinkCreateItemSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Slug tidak valid.")
    .max(200, "Slug terlalu panjang."),
  name: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length >= 1 && v.length <= 120, {
      message: "Nama tamu harus 1–120 karakter.",
    }),
});

export const guestLinkPatchSchema = z.object({
  slug: z.string().trim().min(1).max(200),
  name: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length >= 1 && v.length <= 120, {
      message: "Nama tamu harus 1–120 karakter.",
    })
    .optional(),
  relation: z.string().trim().max(120).nullable().optional(),
  personal_note: z.string().trim().max(500).nullable().optional(),
  is_featured: z.boolean().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  side: z.enum(["groom", "bride"]).nullable().optional(),
});

export const guestViewSchema = z.object({
  slug: z.string().trim().min(1).max(200),
  invitationSlug: z.string().trim().min(1).max(120).optional(),
  accessToken: z.string().trim().min(1).max(120).optional(),
});

export type ValidatedPhotoPath =
  | { ok: true; kind: "legacy"; id: string; storagePath: string; invitationId: null }
  | { ok: true; kind: "tenant"; id: string; storagePath: string; invitationId: string }
  | { ok: false; error: string };

/**
 * Validates photo submission id + storage_path strictly against either:
 *   - Legacy flat path: `<uuid>.jpg`
 *   - Multi-tenant path: `invitations/<invitationUuid>/photos/<uuid>.jpg`
 * Rejects traversal segments, mismatched UUIDs, and unexpected extensions.
 */
export function validatePhotoSubmissionPath(
  rawId: unknown,
  rawStoragePath: unknown
): ValidatedPhotoPath {
  const id = typeof rawId === "string" ? rawId.trim() : "";
  const storagePath = typeof rawStoragePath === "string" ? rawStoragePath.trim() : "";

  if (!UUID_RE.test(id) || !storagePath || storagePath.includes("..") || storagePath.includes("\\")) {
    return { ok: false, error: "Permintaan tidak valid." };
  }

  if (storagePath === `${id}.jpg`) {
    return { ok: true, kind: "legacy", id, storagePath, invitationId: null };
  }

  const tenantMatch = TENANT_PHOTO_PATH_RE.exec(storagePath);
  if (tenantMatch && tenantMatch[2].toLowerCase() === id.toLowerCase()) {
    return {
      ok: true,
      kind: "tenant",
      id,
      storagePath,
      invitationId: tenantMatch[1].toLowerCase(),
    };
  }

  return { ok: false, error: "Permintaan tidak valid." };
}

/** Ensures dynamic user-supplied URLs only allow safe http(s) or relative paths. */
export function isSafeHttpOrRelativeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
