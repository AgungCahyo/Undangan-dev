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
] as const;

export type EditLinkScope = (typeof ALLOWED_EDIT_LINK_SCOPES)[number];

export const GUEST_DELEGATED_SCOPES = [
  "guests_read",
  "guests_write",
  "guests_delete",
  "guests_import_export",
  "guests_share",
  "rsvp_read",
  "message_edit",
] as const;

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

export function hasAnyGuestScope(scopes: readonly string[]): boolean {
  return GUEST_DELEGATED_SCOPES.some((s) => canUseEditLinkScope(scopes, s));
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
  return labels.join(" · ");
}
