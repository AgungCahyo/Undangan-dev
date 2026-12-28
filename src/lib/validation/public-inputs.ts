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
    .max(200, "Slug terlalu panjang.")
    .optional(),
  name: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length >= 1 && v.length <= 120, {
      message: "Nama tamu harus 1–120 karakter.",
    }),
  phone: z.string().trim().max(32).nullable().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  side: z.enum(["groom", "bride"]).nullable().optional(),
  relation: z.string().trim().max(120).nullable().optional(),
  personal_note: z.string().trim().max(500).nullable().optional(),
  companion_allowance: z.number().int().min(1).max(20).nullable().optional(),
  is_featured: z.boolean().optional(),
});

export const guestLinkPatchSchema = z
  .object({
    id: z.union([z.string().trim().min(1).max(80), z.number().int().positive()]).optional(),
    slug: z.string().trim().min(1).max(200).optional(),
    name: z
      .string()
      .transform((v) => v.replace(/\s+/g, " ").trim())
      .refine((v) => v.length >= 1 && v.length <= 120, {
        message: "Nama tamu harus 1–120 karakter.",
      })
      .optional(),
    phone: z.string().trim().max(32).nullable().optional(),
    relation: z.string().trim().max(120).nullable().optional(),
    personal_note: z.string().trim().max(500).nullable().optional(),
    is_featured: z.boolean().optional(),
    category: z.string().trim().max(60).nullable().optional(),
    side: z.enum(["groom", "bride"]).nullable().optional(),
    companion_allowance: z.number().int().min(1).max(20).nullable().optional(),
    share_state: z.enum(["not_shared", "copied", "marked_shared"]).optional(),
    attended: z.boolean().optional(),
  })
  .refine((data) => data.id !== undefined || Boolean(data.slug), {
    message: "Identitas tamu (id atau slug) wajib diisi.",
  });

export const guestDeleteSchema = z
  .object({
    id: z.union([z.string().trim().min(1).max(80), z.number().int().positive()]).optional(),
    ids: z.array(z.union([z.string().trim().min(1).max(80), z.number().int().positive()])).max(200).optional(),
    slug: z.string().trim().min(1).max(200).optional(),
    slugs: z.array(z.string().trim().min(1).max(200)).max(200).optional(),
  })
  .refine(
    (data) =>
      data.id !== undefined ||
      (data.ids?.length ?? 0) > 0 ||
      Boolean(data.slug) ||
      (data.slugs?.length ?? 0) > 0,
    { message: "Pilih minimal satu tamu untuk dihapus." }
  );

export const invitationGuestSettingsPatchSchema = z.object({
  messageTemplate: z.string().max(2000).nullable().optional(),
  rsvpSettings: z
    .object({
      isOpen: z.boolean().optional(),
      allowChanges: z.boolean().optional(),
      deadlineDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
      deadlineNote: z.string().trim().max(200).optional(),
      maxGuestsPerResponse: z.number().int().min(1).max(20).optional(),
    })
    .optional(),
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
