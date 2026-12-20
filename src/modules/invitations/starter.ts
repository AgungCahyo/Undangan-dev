import { agungTikaDocument } from "./seeds/agung-tika";
import { nadiaDimasDocument } from "./seeds/nadia-dimas";
import { parseInvitationDocument, type InvitationDocumentV1 } from "./schema";

export type StarterTemplateKey = "editorial-gold" | "botanical-sage";

export interface StarterTemplateInfo {
  key: StarterTemplateKey;
  label: string;
  description: string;
  theme: InvitationDocumentV1["theme"]["name"];
}

export const STARTER_TEMPLATES: readonly StarterTemplateInfo[] = [
  {
    key: "botanical-sage",
    label: "Botanical Sage",
    description: "Palet hijau lembut yang tenang, ideal untuk konsep garden & intimate wedding.",
    theme: "sage",
  },
  {
    key: "editorial-gold",
    label: "Editorial Gold",
    description: "Palet klasik hangat bernuansa emas dengan ritme tipografi editorial lengkap.",
    theme: "gold",
  },
] as const;

export const INVITATION_SLUG_RE = /^[a-z0-9][a-z0-9-]{1,80}$/;

function initialOf(name: string, fallback: string): string {
  const clean = name.trim();
  return clean ? clean.charAt(0).toUpperCase() : fallback;
}

/**
 * Forks one of the verified starter documents into an independent client
 * `InvitationDocumentV1` validated strictly against the canonical schema.
 */
export function buildStarterInvitationDocument(options: {
  starterKey: StarterTemplateKey;
  title: string;
  brideName?: string;
  groomName?: string;
  weddingDate?: string;
}): InvitationDocumentV1 {
  const base =
    options.starterKey === "editorial-gold"
      ? structuredClone(agungTikaDocument)
      : structuredClone(nadiaDimasDocument);

  const brideShort = options.brideName?.trim() || base.couple.bride.shortName;
  const groomShort = options.groomName?.trim() || base.couple.groom.shortName;
  const displayPair = `${brideShort} & ${groomShort}`;

  base.meta.title = options.title.trim() || `${displayPair} Wedding`;
  base.meta.description = `Undangan pernikahan ${displayPair}.`;
  delete base.meta.url;

  base.couple.bride.name = brideShort;
  base.couple.bride.fullName = brideShort;
  base.couple.bride.displayName = brideShort;
  base.couple.bride.shortName = brideShort;
  base.couple.bride.monogramInitial = initialOf(brideShort, base.couple.bride.monogramInitial);

  base.couple.groom.name = groomShort;
  base.couple.groom.fullName = groomShort;
  base.couple.groom.displayName = groomShort;
  base.couple.groom.shortName = groomShort;
  base.couple.groom.monogramInitial = initialOf(groomShort, base.couple.groom.monogramInitial);
  base.couple.displayPair = displayPair;

  if (options.weddingDate && /^\d{4}-\d{2}-\d{2}$/.test(options.weddingDate)) {
    base.wedding.date = options.weddingDate;
  }

  base.sections = base.sections.map((section) => {
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          signatureHeading: displayPair,
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          enableGuestExtraEvents: false,
          calendarHref: undefined,
        },
      };
    }
    if (section.type === "rsvp") {
      return {
        ...section.props ? section : section,
        props: {
          ...section.props,
          enableGuestExtraEvents: false,
        },
      };
    }
    return section;
  });

  return parseInvitationDocument(base);
}
