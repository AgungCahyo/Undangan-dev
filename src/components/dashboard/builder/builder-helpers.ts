import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export type BuilderStepId =
  | "template"
  | "content"
  | "photos"
  | "personalization"
  | "preview"
  | "publish";

export type FormSectionKey =
  | "couple"
  | "parents"
  | "events"
  | "story"
  | "gift"
  | "rsvp"
  | "closing";

export function formatIndonesianDisplayDate(dateISO: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO;
  const parsed = new Date(`${dateISO}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return dateISO;
  return parsed.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatIndonesianDayName(dateISO: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return "";
  const parsed = new Date(`${dateISO}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
  });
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

export type FormSectionStatusState = "empty" | "partial" | "complete" | "optional";

export interface FormSectionStatus {
  state: FormSectionStatusState;
  label: string;
}

const SECTION_STATUS_LABELS: Record<FormSectionStatusState, string> = {
  empty: "Belum diisi",
  partial: "Sebagian terisi",
  complete: "Lengkap",
  optional: "Opsional",
};

const REQUIRED_FORM_SECTIONS: ReadonlySet<FormSectionKey> = new Set<FormSectionKey>([
  "couple",
  "parents",
  "events",
  "closing",
]);

export function getFormSectionStatus(
  doc: InvitationDocumentV1,
  key: FormSectionKey
): FormSectionStatus {
  let state: FormSectionStatusState;
  switch (key) {
    case "couple": {
      const complete =
        doc.couple.displayPair.trim().length > 0 &&
        doc.couple.bride.fullName.trim().length > 0 &&
        doc.couple.groom.fullName.trim().length > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(doc.wedding.date);
      if (complete) {
        state = "complete";
      } else {
        const trimmedTitle = doc.meta.title.trim();
        const customTitle =
          trimmedTitle.length > 0 && trimmedTitle !== "Undangan Pernikahan"
            ? trimmedTitle
            : "";
        const anyFilled = [
          customTitle,
          doc.couple.displayPair,
          doc.wedding.date,
          doc.wedding.displayDate,
          doc.couple.bride.fullName,
          doc.couple.bride.shortName,
          doc.couple.groom.fullName,
          doc.couple.groom.shortName,
        ].some((v) => v.trim().length > 0);
        state = anyFilled ? "partial" : "empty";
      }
      break;
    }
    case "parents": {
      const hasBride = doc.couple.bride.parents.some((p) => p.trim().length > 0);
      const hasGroom = doc.couple.groom.parents.some((p) => p.trim().length > 0);
      if (hasBride && hasGroom) {
        state = "complete";
      } else if (
        hasBride ||
        hasGroom ||
        doc.couple.bride.parentLabel.trim().length > 0 ||
        doc.couple.groom.parentLabel.trim().length > 0
      ) {
        state = "partial";
      } else {
        state = "empty";
      }
      break;
    }
    case "events": {
      const sec = doc.sections.find((s) => s.type === "events");
      const items = sec?.type === "events" ? sec.props.items : [];
      const complete =
        sec?.type === "events" &&
        sec.visible &&
        items.some(
          (ev) =>
            ev.title.trim().length > 0 &&
            ev.venue.trim().length > 0 &&
            /^\d{4}-\d{2}-\d{2}$/.test(ev.dateISO)
        );
      if (complete) {
        state = "complete";
      } else {
        const anyFilled = items.some(
          (ev) =>
            ev.title.trim().length > 0 ||
            ev.venue.trim().length > 0 ||
            ev.dateISO.trim().length > 0 ||
            ev.address.trim().length > 0 ||
            ev.times.some((t) => t.value.trim().length > 0)
        );
        state = anyFilled ? "partial" : "empty";
      }
      break;
    }
    case "story": {
      const sec = doc.sections.find((s) => s.type === "story");
      const items = sec?.type === "story" ? sec.props.items : [];
      if (
        sec?.type === "story" &&
        sec.visible &&
        items.some((st) => st.title.trim().length > 0 && st.description.trim().length > 0)
      ) {
        state = "complete";
      } else if (
        items.some(
          (st) =>
            st.title.trim().length > 0 ||
            st.date.trim().length > 0 ||
            st.description.trim().length > 0
        )
      ) {
        state = "partial";
      } else {
        state = "optional";
      }
      break;
    }
    case "gift": {
      const sec = doc.sections.find((s) => s.type === "digital_gift");
      const methods = sec?.type === "digital_gift" ? sec.props.methods : [];
      if (
        sec?.type === "digital_gift" &&
        sec.visible &&
        methods.some(
          (m) => m.accountNumber.trim().length > 0 && m.accountHolder.trim().length > 0
        )
      ) {
        state = "complete";
      } else if (
        (sec?.type === "digital_gift" && sec.props.note.trim().length > 0) ||
        methods.some(
          (m) =>
            m.label.trim().length > 0 ||
            m.accountNumber.trim().length > 0 ||
            m.accountHolder.trim().length > 0
        )
      ) {
        state = "partial";
      } else {
        state = "optional";
      }
      break;
    }
    case "rsvp": {
      const sec = doc.sections.find((s) => s.type === "rsvp");
      const note = sec?.type === "rsvp" ? sec.props.deadlineNote.trim() : "";
      const wa = sec?.type === "rsvp" ? (sec.props.waNumber?.trim() ?? "") : "";
      if (sec?.type === "rsvp" && sec.visible && note.length > 0) {
        state = "complete";
      } else if (note.length > 0 || wa.length > 0) {
        state = "partial";
      } else {
        state = "optional";
      }
      break;
    }
    case "closing": {
      const quoteSec = doc.sections.find((s) => s.type === "quote");
      const closingSec = doc.sections.find((s) => s.type === "closing");
      if (
        closingSec?.type === "closing" &&
        closingSec.props.message.trim().length > 0 &&
        closingSec.props.signatureHeading.trim().length > 0
      ) {
        state = "complete";
      } else {
        const anyFilled = [
          quoteSec?.type === "quote" ? quoteSec.props.text : "",
          quoteSec?.type === "quote" ? quoteSec.props.translation : "",
          closingSec?.type === "closing" ? closingSec.props.message : "",
          closingSec?.type === "closing" ? closingSec.props.signatureHeading : "",
          closingSec?.type === "closing" ? closingSec.props.familyNote : "",
          closingSec?.type === "closing" ? closingSec.props.eyebrow : "",
        ].some((v) => v.trim().length > 0);
        state = anyFilled ? "partial" : "empty";
      }
      break;
    }
  }
  return { state, label: SECTION_STATUS_LABELS[state] };
}

export function isRequiredFormSection(key: FormSectionKey): boolean {
  return REQUIRED_FORM_SECTIONS.has(key);
}

export function isFormSectionComplete(
  doc: InvitationDocumentV1,
  key: FormSectionKey
): boolean {
  return getFormSectionStatus(doc, key).state === "complete";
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
    parts.push("Diperbesar");
  }
  if (mediaStyle.rotate && mediaStyle.rotate !== 0) {
    parts.push(`Diputar ${mediaStyle.rotate}°`);
  }
  if (mediaStyle.aspectRatio && mediaStyle.aspectRatio !== "auto") {
    parts.push(`Bingkai ${mediaStyle.aspectRatio.replace("/", ":")}`);
  }
  if (mediaStyle.objectPosition && mediaStyle.objectPosition !== "50% 50%") {
    parts.push("Fokus disesuaikan");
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
    case "schema":
    case "slug":
    default:
      return { step: "content", section: "couple" };
  }
}

export function buildBuilderTargetHref(
  invitationId: string,
  readinessKey: string
): string {
  const target = mapReadinessKeyToTarget(readinessKey);
  const params = new URLSearchParams({ step: target.step });
  if (target.section) {
    params.set("section", target.section);
  }
  return `/dashboard/${invitationId}?${params.toString()}`;
}
