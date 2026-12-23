import { validateInvitationDocument, type InvitationDocumentV1 } from "./schema";
import { INVITATION_SLUG_RE } from "./starter";

export type PublicationLifecycleStatus =
  | "draft"
  | "ready"
  | "published"
  | "suspended"
  | "expired"
  | "archived";

export type BillingLifecycleStatus =
  | "unpaid"
  | "pending_verification"
  | "paid"
  | "refunded"
  | "expired";

export interface ReadinessCheckItem {
  key: string;
  label: string;
  passed: boolean;
  hint?: string;
}

export interface PublicationReadinessResult {
  ready: boolean;
  checks: ReadinessCheckItem[];
  missingCount: number;
}

export function evaluatePublicationReadiness(
  doc: InvitationDocumentV1,
  slug: string
): PublicationReadinessResult {
  const schemaRes = validateInvitationDocument(doc);
  const eventsSection = doc.sections.find((s) => s.type === "events" && s.visible);
  const hasVisibleEvent =
    eventsSection?.type === "events" &&
    eventsSection.props.items.some(
      (ev) =>
        ev.title.trim().length > 0 &&
        ev.venue.trim().length > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(ev.dateISO.trim())
    );

  const checks: ReadinessCheckItem[] = [
    {
      key: "schema",
      label: "Seluruh data undangan sudah lengkap",
      passed: schemaRes.ok,
      hint: schemaRes.ok ? undefined : schemaRes.errors[0],
    },
    {
      key: "slug",
      label: "Alamat tautan undangan sudah sesuai",
      passed: INVITATION_SLUG_RE.test(slug.trim().toLowerCase()),
      hint: "Gunakan huruf kecil, angka, dan tanda hubung (2–81 karakter).",
    },
    {
      key: "couple",
      label: "Profil kedua mempelai lengkap",
      passed:
        doc.couple.bride.fullName.trim().length > 0 &&
        doc.couple.groom.fullName.trim().length > 0 &&
        doc.couple.displayPair.trim().length > 0,
      hint: "Isi nama lengkap kedua mempelai dan nama pasangan tampil.",
    },
    {
      key: "cover",
      label: "Foto sampul pembuka tersedia",
      passed: doc.cover.image.trim().length > 0,
      hint: "Pilih atau unggah foto sampul.",
    },
    {
      key: "date",
      label: "Tanggal utama acara terisi",
      passed: /^\d{4}-\d{2}-\d{2}$/.test(doc.wedding.date),
      hint: "Atur tanggal pernikahan utama.",
    },
    {
      key: "event",
      label: "Minimal 1 jadwal acara tampil dengan lokasi",
      passed: Boolean(hasVisibleEvent),
      hint: "Tambahkan dan tampilkan minimal satu sesi acara beserta nama lokasi.",
    },
  ];

  const missingCount = checks.filter((c) => !c.passed).length;
  return {
    ready: missingCount === 0,
    checks,
    missingCount,
  };
}

export function derivePublicationLifecycleStatus(input: {
  dbStatus: "draft" | "published" | "archived" | "suspended";
  expiresAt?: string | null;
  ready: boolean;
  nowMs?: number;
}): PublicationLifecycleStatus {
  if (input.dbStatus === "suspended") return "suspended";
  if (input.dbStatus === "archived") return "archived";
  if (input.expiresAt) {
    const exp = Date.parse(input.expiresAt);
    if (!Number.isNaN(exp) && exp <= (input.nowMs ?? Date.now())) {
      return "expired";
    }
  }
  if (input.dbStatus === "published") return "published";
  return input.ready ? "ready" : "draft";
}

export function getPublicationStatusLabel(status: PublicationLifecycleStatus): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "ready":
      return "Siap Terbit";
    case "published":
      return "Terbit";
    case "suspended":
      return "Ditangguhkan";
    case "expired":
      return "Kedaluwarsa";
    case "archived":
      return "Diarsipkan";
  }
}

export function getBillingStatusLabel(status: BillingLifecycleStatus): string {
  switch (status) {
    case "unpaid":
      return "Belum Dibayar";
    case "pending_verification":
      return "Menunggu Verifikasi";
    case "paid":
      return "Lunas";
    case "refunded":
      return "Refund";
    case "expired":
      return "Kedaluwarsa";
  }
}
