import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export type BuilderStepId = "template" | "content" | "photos" | "preview" | "publish";

export type FormSectionKey =
  | "couple"
  | "parents"
  | "events"
  | "couple_photos"
  | "gallery"
  | "story"
  | "music"
  | "gift"
  | "rsvp"
  | "closing";

export function formatIndonesianDisplayDate(dateISO: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO;
  const parsed = new Date(`${dateISO}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return dateISO;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatIndonesianDayName(dateISO: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return "";
  const parsed = new Date(`${dateISO}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("id-ID", { weekday: "long" });
}

export function initialFromName(name: string, fallback: string): string {
  const clean = name.trim();
  return clean ? clean.charAt(0).toUpperCase() : fallback;
}

export function buildPublicInvitationUrl(slug: string): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/i/${slug}`;
  }
  return `/i/${slug}`;
}

export function buildWhatsAppShareUrl(doc: InvitationDocumentV1, publicUrl: string): string {
  const pair = doc.couple.displayPair.trim() || doc.meta.title;
  const dateText = doc.wedding.displayDate.trim() || doc.wedding.date;
  const text = [
    `Kepada Yth. Bapak/Ibu/Saudara/i,`,
    ``,
    `Tanpa mengurangi rasa hormat, perkenankan kami mengundang Anda untuk menghadiri acara pernikahan kami:`,
    ``,
    `*${pair}*`,
    dateText ? `Tanggal: ${dateText}` : "",
    ``,
    `Buka undangan digital di:`,
    publicUrl,
    ``,
    `Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir dan memberikan doa restu.`,
  ]
    .filter((line) => line !== undefined)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");

  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function isFormSectionComplete(
  doc: InvitationDocumentV1,
  key: FormSectionKey
): boolean {
  switch (key) {
    case "couple":
      return (
        doc.couple.displayPair.trim().length > 0 &&
        doc.couple.bride.fullName.trim().length > 0 &&
        doc.couple.groom.fullName.trim().length > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(doc.wedding.date)
      );
    case "parents":
      return (
        doc.couple.bride.parents.some((p) => p.trim().length > 0) &&
        doc.couple.groom.parents.some((p) => p.trim().length > 0)
      );
    case "events": {
      const sec = doc.sections.find((s) => s.type === "events");
      return (
        sec?.type === "events" &&
        sec.visible &&
        sec.props.items.some(
          (ev) => ev.title.trim().length > 0 && ev.venue.trim().length > 0
        )
      );
    }
    case "couple_photos":
      return (
        doc.cover.image.trim().length > 0 &&
        doc.couple.bride.photo.trim().length > 0 &&
        doc.couple.groom.photo.trim().length > 0
      );
    case "gallery": {
      const sec = doc.sections.find((s) => s.type === "gallery");
      return sec?.type === "gallery" ? sec.props.items.length > 0 : true;
    }
    case "story": {
      const sec = doc.sections.find((s) => s.type === "story");
      return sec?.type === "story" ? sec.props.items.length > 0 : true;
    }
    case "music":
      return doc.features.backgroundMusic
        ? Boolean(doc.audio?.src?.trim())
        : true;
    case "gift": {
      const sec = doc.sections.find((s) => s.type === "digital_gift");
      return sec?.type === "digital_gift" && sec.visible
        ? sec.props.methods.length > 0
        : true;
    }
    case "rsvp": {
      const sec = doc.sections.find((s) => s.type === "rsvp");
      return sec?.type === "rsvp"
        ? sec.props.deadlineNote.trim().length > 0
        : true;
    }
    case "closing": {
      const sec = doc.sections.find((s) => s.type === "closing");
      return sec?.type === "closing"
        ? sec.props.message.trim().length > 0 &&
            sec.props.signatureHeading.trim().length > 0
        : true;
    }
  }
}

export function getPhotoAdjustmentSummary(mediaStyle?: {
  objectPosition?: string;
  scale?: number;
  rotate?: number;
  aspectRatio?: string;
}): string {
  if (!mediaStyle) return "Otomatis";
  const parts: string[] = [];
  if (mediaStyle.scale && mediaStyle.scale > 1) {
    parts.push(`Zoom ${Math.round(mediaStyle.scale * 100)}%`);
  }
  if (mediaStyle.rotate && mediaStyle.rotate !== 0) {
    parts.push(`Putar ${mediaStyle.rotate}°`);
  }
  if (mediaStyle.aspectRatio && mediaStyle.aspectRatio !== "auto") {
    parts.push(`Rasio ${mediaStyle.aspectRatio.replace("/", ":")}`);
  }
  if (mediaStyle.objectPosition && mediaStyle.objectPosition !== "50% 50%") {
    parts.push("Fokus khusus");
  }
  return parts.length > 0 ? parts.join(" · ") : "Otomatis";
}

export function mapReadinessKeyToTarget(key: string): {
  step: BuilderStepId;
  section?: FormSectionKey;
} {
  switch (key) {
    case "couple":
    case "date":
      return { step: "content", section: "couple" };
    case "cover":
      return { step: "photos" };
    case "event":
      return { step: "content", section: "events" };
    default:
      return { step: "content", section: "couple" };
  }
}
