import { parseInvitationDocument, type InvitationDocumentV1 } from "./schema";
import {
  TEMPLATE_CATALOG,
  TEMPLATE_KEYS,
  getTemplateCatalogItem,
  type StarterTemplateKey,
  type TemplateCatalogItem,
} from "./templates-catalog";
import { getTemplateDesignSystemById } from "@/src/templates/registry";

export type { StarterTemplateKey, TemplateCatalogItem };
export { TEMPLATE_CATALOG, TEMPLATE_KEYS, getTemplateCatalogItem };

export type StarterTemplateInfo = Pick<
  TemplateCatalogItem,
  "key" | "label" | "description" | "theme" | "tagline" | "category" | "previewImage"
>;

export const STARTER_TEMPLATES: readonly StarterTemplateInfo[] = TEMPLATE_CATALOG.map(
  ({ key, label, description, theme, tagline, category, previewImage }) => ({
    key,
    label,
    description,
    theme,
    tagline,
    category,
    previewImage,
  })
);

export const INVITATION_SLUG_RE = /^[a-z0-9][a-z0-9-]{1,80}$/;

function initialOf(name: string, fallback: string): string {
  const clean = name.trim();
  return clean ? clean.charAt(0).toUpperCase() : fallback;
}

function formatIndonesianDisplayDate(dateISO: string): string {
  const parsed = new Date(`${dateISO}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return dateISO;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatIndonesianDayName(dateISO: string): string {
  const parsed = new Date(`${dateISO}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("id-ID", { weekday: "long" });
}

/**
 * Forks one of the curated templates into an independent client
 * `InvitationDocumentV1` validated strictly against the canonical schema.
 */
export function buildStarterInvitationDocument(options: {
  starterKey: StarterTemplateKey;
  title: string;
  brideName?: string;
  groomName?: string;
  weddingDate?: string;
  baseDocument?: InvitationDocumentV1;
}): InvitationDocumentV1 {
  const catalogEntry =
    getTemplateCatalogItem(options.starterKey) ?? TEMPLATE_CATALOG[0];
  const base = structuredClone(options.baseDocument ?? catalogEntry.document);
  const designSystem = getTemplateDesignSystemById(catalogEntry.key);
  base.template = {
    id: designSystem.id,
    version: designSystem.version,
  };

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
  base.couple.bride.monogramInitial = initialOf(
    brideShort,
    base.couple.bride.monogramInitial
  );

  base.couple.groom.name = groomShort;
  base.couple.groom.fullName = groomShort;
  base.couple.groom.displayName = groomShort;
  base.couple.groom.shortName = groomShort;
  base.couple.groom.monogramInitial = initialOf(
    groomShort,
    base.couple.groom.monogramInitial
  );
  base.couple.displayPair = displayPair;

  const hasValidDate = Boolean(
    options.weddingDate && /^\d{4}-\d{2}-\d{2}$/.test(options.weddingDate)
  );
  const customDate = hasValidDate ? options.weddingDate! : base.wedding.date;
  const customDayName = hasValidDate ? formatIndonesianDayName(customDate) : "";

  if (hasValidDate) {
    base.wedding.date = customDate;
    base.wedding.displayDate = formatIndonesianDisplayDate(customDate);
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
          items: hasValidDate
            ? section.props.items.map((item) => ({
                ...item,
                dateISO: customDate,
                dayName: customDayName || item.dayName,
              }))
            : section.props.items,
        },
      };
    }
    if (section.type === "rsvp") {
      return {
        ...section,
        props: {
          ...section.props,
          enableGuestExtraEvents: false,
          mainEventDayName: customDayName || section.props.mainEventDayName,
        },
      };
    }
    return section;
  });

  return parseInvitationDocument(base);
}
