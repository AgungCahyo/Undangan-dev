export const ALLOWED_EDIT_LINK_SCOPES = [
  "content",
  "media",
  "guests_read",
  "guests_write",
  "guests_delete",
  "guests_import_export",
  "guests_share",
  "rsvp_read",
  "message_edit",
  "wishes_moderate",
  "photos_moderate",
] as const;

export type EditLinkScope = (typeof ALLOWED_EDIT_LINK_SCOPES)[number];

export const PREPARE_EDIT_LINK_SCOPES = ["content", "media"] as const;

export const GUEST_DELEGATED_SCOPES = [
  "guests_read",
  "guests_write",
  "guests_delete",
  "guests_import_export",
  "guests_share",
  "rsvp_read",
  "message_edit",
] as const;

export const EVENT_MANAGE_DELEGATED_SCOPES = [
  ...GUEST_DELEGATED_SCOPES,
  "wishes_moderate",
  "photos_moderate",
] as const;

/** Default scope bundle for a couple's main end-to-end link. */
export const COUPLE_MAIN_LINK_SCOPES: readonly EditLinkScope[] = [
  "content",
  "media",
  "guests_read",
  "guests_write",
  "guests_import_export",
  "guests_share",
  "rsvp_read",
  "message_edit",
  "wishes_moderate",
  "photos_moderate",
];

/** Default restricted scope bundle for a committee (panitia) link. */
export const COMMITTEE_LINK_SCOPES: readonly EditLinkScope[] = [
  "guests_read",
  "guests_share",
  "rsvp_read",
  "wishes_moderate",
  "photos_moderate",
];

export const EDIT_LINK_EXPIRY_MODES = ["fixed", "event_plus_30"] as const;
export type EditLinkExpiryMode = (typeof EDIT_LINK_EXPIRY_MODES)[number];

export const EDIT_LINK_EVENT_GRACE_DAYS = 30;
export const EDIT_LINK_NO_DATE_DAYS = 14;

export const EDIT_LINK_SCOPE_LABELS: Record<EditLinkScope, string> = {
  content: "Isi Teks Undangan",
  media: "Unggah Foto",
  guests_read: "Lihat Daftar Tamu",
  guests_write: "Tambah & Edit Tamu",
  guests_delete: "Hapus Tamu",
  guests_import_export: "Impor & Ekspor CSV",
  guests_share: "Bagikan Tautan Tamu",
  rsvp_read: "Lihat RSVP",
  message_edit: "Edit Pesan Undangan",
  wishes_moderate: "Kelola Ucapan",
  photos_moderate: "Kelola PhotoWall",
};

export const EDIT_LINK_SCOPE_HINTS: Record<EditLinkScope, string> = {
  content: "Nama mempelai, orang tua, jadwal, lokasi, dan kutipan.",
  media: "Unggah sampul, foto mempelai, dan foto galeri (maks. 5 MB).",
  guests_read: "Melihat daftar tamu yang telah ditambahkan.",
  guests_write: "Menambahkan tamu baru dan mengedit profil tamu.",
  guests_delete: "Menghapus tamu dari daftar undangan.",
  guests_import_export: "Mengimpor daftar CSV dan mengunduh ekspor tamu.",
  guests_share: "Menyalin tautan undangan, membuka WhatsApp manual, dan menandai sudah dibagikan.",
  rsvp_read: "Melihat status dan ringkasan konfirmasi kehadiran (hanya baca).",
  message_edit: "Mengubah template pesan undangan WhatsApp.",
  wishes_moderate: "Melihat, menyetujui, atau menyembunyikan ucapan tamu (tanpa hapus permanen).",
  photos_moderate: "Melihat, menyetujui, atau menyembunyikan foto tamu bila add-on PhotoWall aktif.",
};

export function sanitizeEditLinkScopes(scopes: readonly string[]): EditLinkScope[] {
  const allowed = new Set<string>(ALLOWED_EDIT_LINK_SCOPES);
  const filtered = new Set<EditLinkScope>(
    scopes.filter((s): s is EditLinkScope => allowed.has(s))
  );

  const impliesGuestRead: EditLinkScope[] = [
    "guests_write",
    "guests_delete",
    "guests_import_export",
    "guests_share",
  ];
  if (impliesGuestRead.some((s) => filtered.has(s))) {
    filtered.add("guests_read");
  }

  return filtered.size > 0 ? Array.from(filtered) : ["content"];
}

export function canUseEditLinkScope(scopes: readonly string[], required: EditLinkScope): boolean {
  if (!(ALLOWED_EDIT_LINK_SCOPES as readonly string[]).includes(required)) return false;
  if (scopes.includes(required)) return true;
  if (required === "guests_read") {
    return (
      scopes.includes("guests_write") ||
      scopes.includes("guests_delete") ||
      scopes.includes("guests_import_export") ||
      scopes.includes("guests_share")
    );
  }
  return false;
}

export function hasPrepareScope(scopes: readonly string[]): boolean {
  return PREPARE_EDIT_LINK_SCOPES.some((s) => canUseEditLinkScope(scopes, s));
}

export function hasAnyGuestScope(scopes: readonly string[]): boolean {
  return GUEST_DELEGATED_SCOPES.some((s) => canUseEditLinkScope(scopes, s));
}

export function hasEventManageScope(scopes: readonly string[]): boolean {
  return EVENT_MANAGE_DELEGATED_SCOPES.some((s) => canUseEditLinkScope(scopes, s));
}

export function sanitizeEditLinkExpiryMode(raw: unknown): EditLinkExpiryMode {
  return raw === "event_plus_30" ? "event_plus_30" : "fixed";
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Extracts the latest valid YYYY-MM-DD event date from an invitation document. */
export function extractLatestEventDateIso(
  doc: {
    wedding?: { date?: string | null };
    sections?: ReadonlyArray<{ type?: string; props?: unknown }>;
  } | null | undefined
): string | null {
  if (!doc) return null;
  const candidates: string[] = [];

  const weddingDate = doc.wedding?.date?.trim();
  if (weddingDate && ISO_DATE_RE.test(weddingDate)) {
    candidates.push(weddingDate);
  }

  if (Array.isArray(doc.sections)) {
    for (const section of doc.sections) {
      if (section?.type !== "events" || !section.props || typeof section.props !== "object") continue;
      const items = (section.props as { items?: unknown }).items;
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        const rawDate =
          item && typeof item === "object" ? (item as { dateISO?: unknown }).dateISO : null;
        const d = typeof rawDate === "string" ? rawDate.trim() : "";
        if (d && ISO_DATE_RE.test(d)) {
          candidates.push(d);
        }
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort();
  return candidates[candidates.length - 1] ?? null;
}

/**
 * Computes an edit link's effective expiration ISO string.
 * - `fixed`: uses `fixedExpiresAtIso` (legacy links) or `createdAt + clamp(expiresInDays ?? 14, 1, 90)`.
 * - `event_plus_30`: latest event date (23:59:59 WIB) + 30 days, or `createdAt + 14 days` when no event date exists.
 */
export function computeShareLinkExpiresAt(input: {
  expiryMode: EditLinkExpiryMode;
  createdAtIso?: string | null;
  latestEventDateIso?: string | null;
  fixedExpiresAtIso?: string | null;
  expiresInDays?: number | null;
  nowMs?: number;
}): string {
  const nowMs = input.nowMs ?? Date.now();
  const createdMsRaw = input.createdAtIso ? Date.parse(input.createdAtIso) : nowMs;
  const createdMs = Number.isNaN(createdMsRaw) ? nowMs : createdMsRaw;

  if (input.expiryMode === "event_plus_30") {
    const cleanDate = input.latestEventDateIso?.trim();
    if (cleanDate && ISO_DATE_RE.test(cleanDate)) {
      const eventEndMs = Date.parse(`${cleanDate}T23:59:59.000+07:00`);
      if (!Number.isNaN(eventEndMs)) {
        return new Date(eventEndMs + EDIT_LINK_EVENT_GRACE_DAYS * DAY_MS).toISOString();
      }
    }
    return new Date(createdMs + EDIT_LINK_NO_DATE_DAYS * DAY_MS).toISOString();
  }

  if (input.fixedExpiresAtIso) {
    const parsedFixed = Date.parse(input.fixedExpiresAtIso);
    if (!Number.isNaN(parsedFixed)) {
      return new Date(parsedFixed).toISOString();
    }
  }

  const days = Math.min(90, Math.max(1, Math.round(input.expiresInDays ?? EDIT_LINK_NO_DATE_DAYS)));
  return new Date(createdMs + days * DAY_MS).toISOString();
}

export function formatEditLinkScopeSummary(scopes: readonly string[]): string {
  const clean = sanitizeEditLinkScopes(scopes);
  const labels: string[] = [];
  if (clean.includes("content") && clean.includes("media")) {
    labels.push("Teks & Foto");
  } else if (clean.includes("content")) {
    labels.push("Teks");
  } else if (clean.includes("media")) {
    labels.push("Foto");
  }

  const hasGuestAccess =
    clean.includes("guests_read") ||
    clean.includes("guests_write") ||
    clean.includes("guests_delete") ||
    clean.includes("guests_import_export") ||
    clean.includes("guests_share");
  if (hasGuestAccess) {
    const sub: string[] = [];
    if (clean.includes("guests_write")) sub.push("kelola");
    if (clean.includes("guests_delete")) sub.push("hapus");
    if (clean.includes("guests_import_export")) sub.push("CSV");
    if (clean.includes("guests_share")) sub.push("bagikan");
    labels.push(sub.length > 0 ? `Tamu (${sub.join("/")})` : "Lihat Tamu");
  }
  if (clean.includes("rsvp_read")) labels.push("RSVP");
  if (clean.includes("message_edit")) labels.push("Pesan");
  if (clean.includes("wishes_moderate")) labels.push("Ucapan");
  if (clean.includes("photos_moderate")) labels.push("PhotoWall");
  return labels.join(" · ");
}

export type ShareLinkHandoffState = "none" | "submitted" | "updated_after_submit";

/**
 * Derives whether a share link has been handed off, or edited again after handoff,
 * using existing `client_submitted_at` and `last_used_at` timestamps (no DB migration).
 */
export function deriveShareLinkHandoffState(
  submittedAt: string | null | undefined,
  lastUsedAt: string | null | undefined
): ShareLinkHandoffState {
  if (!submittedAt) return "none";
  if (!lastUsedAt) return "submitted";
  const submittedMs = Date.parse(submittedAt);
  const lastUsedMs = Date.parse(lastUsedAt);
  if (Number.isNaN(submittedMs) || Number.isNaN(lastUsedMs)) return "submitted";
  return lastUsedMs > submittedMs ? "updated_after_submit" : "submitted";
}

