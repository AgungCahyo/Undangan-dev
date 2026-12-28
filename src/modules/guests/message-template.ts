import { normalizeIdPhone } from "@/src/lib/phone";
import { buildGuestSegment } from "@/src/lib/guest-token";

export const MESSAGE_PLACEHOLDERS = [
  { key: "{nama_tamu}", label: "Nama Tamu" },
  { key: "{nama_mempelai}", label: "Nama Mempelai" },
  { key: "{tanggal_acara}", label: "Tanggal Acara" },
  { key: "{link_undangan}", label: "Link Undangan" },
] as const;

export const DEFAULT_INVITATION_MESSAGE_TEMPLATE = [
  "Assalamu'alaikum Wr. Wb.",
  "",
  "Dengan penuh kebahagiaan, kami mengundang *{nama_tamu}* untuk hadir dan memberikan doa restu pada acara pernikahan kami *{nama_mempelai}*.",
  "Tanggal acara: {tanggal_acara}",
  "",
  "Berikut tautan undangan khusus untuk Anda:",
  "{link_undangan}",
  "",
  "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.",
  "",
  "Terima kasih atas perhatian dan doa restunya.",
  "Salam hangat,",
  "*{nama_mempelai}*",
].join("\n");

export interface RenderGuestMessageInput {
  template: string | null | undefined;
  guestName: string;
  coupleDisplay: string;
  eventDateDisplay: string;
  inviteUrl: string;
  relation?: string | null;
  personalNote?: string | null;
}

export function buildGuestInviteUrl(input: {
  baseUrl: string;
  invitationSlug: string;
  guestSlug: string;
  accessToken?: string | null;
}): string {
  const cleanBase = input.baseUrl.replace(/\/$/, "");
  const segment = buildGuestSegment(input.guestSlug, input.accessToken);
  const path = `/i/${input.invitationSlug}/${segment}`;
  return cleanBase ? `${cleanBase}${path}` : path;
}

export function renderGuestInvitationMessage(input: RenderGuestMessageInput): string {
  const template = input.template?.trim()
    ? input.template.trim()
    : DEFAULT_INVITATION_MESSAGE_TEMPLATE;

  const vars: Record<string, string> = {
    nama_tamu: input.guestName.trim() || "Tamu Undangan",
    nama_mempelai: input.coupleDisplay.trim() || "Kedua Mempelai",
    tanggal_acara: input.eventDateDisplay.trim(),
    link_undangan: input.inviteUrl.trim(),
    nama: input.guestName.trim() || "Tamu Undangan",
    pengantin: input.coupleDisplay.trim() || "Kedua Mempelai",
    link: input.inviteUrl.trim(),
    relasi: input.relation?.trim() ?? "",
    catatan: input.personalNote?.trim() ?? "",
  };

  const rendered = template
    .split("\n")
    .filter((line) => {
      const placeholderMatches = [...line.matchAll(/\{(\w+)\}/g)];
      if (placeholderMatches.length === 0) return true;
      const hasKnownEmpty = placeholderMatches.some(([, k]) => k in vars && vars[k] === "");
      if (!hasKnownEmpty) return true;
      const withoutKnown = line
        .replace(/\{(\w+)\}/g, (match, k) => (k in vars ? "" : match))
        .replace(/^[\s:.,\-–—]+|[\s:.,\-–—]+$/g, "")
        .trim();
      if (!withoutKnown) return false;
      if (line.trim() === `{tanggal_acara}` || line.trim() === `{catatan}` || line.trim() === `{relasi}`) {
        return false;
      }
      if (/^tanggal acara\s*:\s*\{tanggal_acara\}\s*$/i.test(line.trim()) && !vars.tanggal_acara) {
        return false;
      }
      return true;
    })
    .join("\n")
    .replace(/\{(\w+)\}/g, (match, k) => (k in vars ? vars[k] : match));

  return rendered.replace(/\n{3,}/g, "\n\n").trim();
}

export function buildManualWhatsAppUrl(input: {
  phone?: string | null;
  message: string;
}): string {
  const textParam = `text=${encodeURIComponent(input.message)}`;
  const normalizedPhone = input.phone ? normalizeIdPhone(input.phone) : null;
  if (normalizedPhone) {
    return `https://wa.me/${normalizedPhone}?${textParam}`;
  }
  return `https://wa.me/?${textParam}`;
}
