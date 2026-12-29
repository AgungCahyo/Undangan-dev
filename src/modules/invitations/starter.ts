import { parseInvitationDocument, type InvitationDocumentV1 } from "./schema";
import {
  TEMPLATE_CATALOG,
  TEMPLATE_KEYS,
  getTemplateCatalogItem,
  type StarterTemplateKey,
  type TemplateCatalogItem,
} from "./templates-catalog";
import { getTemplateDesignSystemById } from "@/src/templates/registry";
import { resolveTemplateOpenHint } from "@/src/templates/shared/default-copy";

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

export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "admin",
  "platform-admin",
  "api",
  "app",
  "auth",
  "login",
  "logout",
  "register",
  "signup",
  "signin",
  "reset-password",
  "forgot-password",
  "dashboard",
  "onboarding",
  "billing",
  "settings",
  "account",
  "profile",
  "pricing",
  "packages",
  "templates",
  "template",
  "i",
  "u",
  "e2e",
  "business",
  "partner",
  "partners",
  "reseller",
  "resellers",
  "white-label",
  "whitelabel",
  "support",
  "help",
  "docs",
  "blog",
  "terms",
  "privacy",
  "legal",
  "about",
  "contact",
  "www",
  "mail",
  "static",
  "assets",
  "images",
  "audio",
  "lyrics",
  "fonts",
  "robots",
  "sitemap",
  "favicon",
  "health",
  "status",
  "webhook",
  "webhooks",
  "photowall",
  "photobooth",
  "agung-tika",
]);

export function normalizeInvitationSlug(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 81);
}

export function validateInvitationSlug(
  raw: string
): { ok: true; slug: string } | { ok: false; error: string } {
  const slug = raw.trim().toLowerCase();
  if (!INVITATION_SLUG_RE.test(slug) || slug.endsWith("-") || slug.includes("--")) {
    return {
      ok: false,
      error:
        "Slug harus 2–81 karakter (huruf kecil, angka, tanda hubung tunggal, tidak diawali/diakhiri tanda hubung).",
    };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return {
      ok: false,
      error: `Slug "${slug}" dicadangkan oleh sistem. Gunakan alamat lain.`,
    };
  }
  return { ok: true, slug };
}

/**
 * Derives a clean, human-readable invitation title from bride and groom nicknames.
 */
export function deriveInvitationTitle(brideName?: string, groomName?: string): string {
  const bride = (brideName ?? "").replace(/\s+/g, " ").trim();
  const groom = (groomName ?? "").replace(/\s+/g, " ").trim();
  const raw =
    bride && groom ? `${bride} & ${groom}` : bride || groom || "Undangan Pernikahan";
  return raw.slice(0, 120);
}

/**
 * Builds a normalized, non-reserved base slug (<=70 chars) from couple nicknames
 * so optional collision suffixes always fit inside the 81-char DB constraint.
 */
export function buildSlugBaseFromCouple(brideName?: string, groomName?: string): string {
  const bride = (brideName ?? "").trim();
  const groom = (groomName ?? "").trim();
  const combined = bride && groom ? `${bride}-${groom}` : bride || groom;
  let base = normalizeInvitationSlug(combined).slice(0, 70).replace(/-+$/g, "");
  if (base.length < 2) {
    base = base ? `undangan-${base}` : "undangan";
  }
  if (RESERVED_SLUGS.has(base)) {
    base = `${base}-nikah`;
  }
  return base;
}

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

function createEmptyPerson(): InvitationDocumentV1["couple"]["bride"] {
  return {
    name: "",
    fullName: "",
    displayName: "",
    shortName: "",
    monogramInitial: "",
    roleLabel: "",
    parentLabel: "",
    parents: [],
    photo: "",
  };
}

/**
 * Forks one of the curated templates into an independent, clean client
 * `InvitationDocumentV1` validated strictly against the canonical schema.
 * Template demo content (names, parents, photos, venues, stories, accounts, audio)
 * is never persisted as customer draft data.
 */
export function buildStarterInvitationDocument(options: {
  starterKey: StarterTemplateKey;
  title: string;
  brideName?: string;
  groomName?: string;
  weddingDate?: string;
  baseDocument?: InvitationDocumentV1;
  isPersonal?: boolean;
}): InvitationDocumentV1 {
  const catalogEntry =
    getTemplateCatalogItem(options.starterKey) ?? TEMPLATE_CATALOG[0];
  const base = structuredClone(options.baseDocument ?? catalogEntry.document);
  const designSystem = getTemplateDesignSystemById(catalogEntry.key);
  base.template = {
    id: designSystem.id,
    version: designSystem.version,
  };

  const brideShort = options.brideName?.trim() || "";
  const groomShort = options.groomName?.trim() || "";
  const displayPair =
    brideShort && groomShort
      ? `${brideShort} & ${groomShort}`
      : brideShort || groomShort || "";

  base.meta = {
    title:
      options.title.trim() ||
      (displayPair ? `${displayPair} Wedding` : "Undangan Pernikahan"),
    description: displayPair ? `Undangan pernikahan ${displayPair}.` : "",
    locale: base.meta.locale || "id-ID",
  };

  base.theme = {
    name: base.theme.name,
    allowGuestThemeSwitch: false,
    ...(base.theme.fonts ? { fonts: base.theme.fonts } : {}),
  };

  base.cover = {
    label: "",
    image: "",
    guestGreetingLabel:
      base.cover.guestGreetingLabel || "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: resolveTemplateOpenHint(designSystem.id, base.cover.openHint),
    ...(base.cover.layoutVariant ? { layoutVariant: base.cover.layoutVariant } : {}),
    ...(base.cover.showCornerFrame !== undefined
      ? { showCornerFrame: base.cover.showCornerFrame }
      : {}),
    ...(base.cover.showFlourish !== undefined
      ? { showFlourish: base.cover.showFlourish }
      : {}),
    ...(base.cover.showMonogram !== undefined
      ? { showMonogram: base.cover.showMonogram }
      : {}),
  };

  const bride = createEmptyPerson();
  bride.name = brideShort;
  bride.fullName = brideShort;
  bride.displayName = brideShort;
  bride.shortName = brideShort;
  bride.monogramInitial = initialOf(brideShort, "");

  const groom = createEmptyPerson();
  groom.name = groomShort;
  groom.fullName = groomShort;
  groom.displayName = groomShort;
  groom.shortName = groomShort;
  groom.monogramInitial = initialOf(groomShort, "");

  base.couple = {
    bride,
    groom,
    displayPair,
  };

  const hasValidDate = Boolean(
    options.weddingDate && /^\d{4}-\d{2}-\d{2}$/.test(options.weddingDate)
  );
  const customDate = hasValidDate ? options.weddingDate! : "";
  const customDayName = hasValidDate ? formatIndonesianDayName(customDate) : "";

  base.wedding = {
    date: customDate,
    displayDate: hasValidDate ? formatIndonesianDisplayDate(customDate) : "",
    timezone: base.wedding.timezone || "Asia/Jakarta",
  };

  base.features = {
    backgroundMusic: false,
    photoBooth: false,
    floatingBar: true,
    lyricsRail: false,
  };
  delete base.audio;
  delete base.maker;
  delete base.savedCompositions;

  base.sections = base.sections.map((section): InvitationDocumentV1["sections"][number] => {
    const resolvedVisible =
      options.isPersonal === true
        ? section.type === "catch_the_love"
          ? false
          : section.type === "rsvp" || section.type === "wishes"
            ? true
            : section.visible
        : section.visible;
    const cleanBase = {
      id: section.id,
      visible: resolvedVisible,
      ...(section.locked !== undefined ? { locked: section.locked } : {}),
    };

    switch (section.type) {
      case "couple":
        return {
          ...cleanBase,
          type: "couple" as const,
          props: {
            sectionLabel: section.props.sectionLabel || "Mempelai",
            ...(section.props.layoutVariant
              ? { layoutVariant: section.props.layoutVariant }
              : {}),
          },
        };
      case "quote":
        return {
          ...cleanBase,
          type: "quote" as const,
          props: {
            text: "",
            translation: "",
            reference: "",
            dir: "ltr" as const,
            lang: "id",
          },
        };
      case "events":
        return {
          ...cleanBase,
          type: "events" as const,
          props: {
            sectionLabel: section.props.sectionLabel || "Jadwal Acara",
            ...(section.props.layoutVariant
              ? { layoutVariant: section.props.layoutVariant }
              : {}),
            enableGuestExtraEvents: false,
            items: hasValidDate
              ? [
                  {
                    id: "ev-main",
                    title: "",
                    dateISO: customDate,
                    dayName: customDayName,
                    times: [],
                    venue: "",
                    address: "",
                    mapsUrl: "",
                    rsvpEnabled: true,
                  },
                ]
              : [],
          },
        };
      case "countdown":
        return {
          ...cleanBase,
          type: "countdown" as const,
          props: {
            pastMessage: "",
          },
        };
      case "image_break":
        return {
          ...cleanBase,
          type: "image_break" as const,
          props: {
            image: "",
            caption: "",
          },
        };
      case "story":
        return {
          ...cleanBase,
          type: "story" as const,
          props: {
            sectionLabel: section.props.sectionLabel || "Kisah Kami",
            subtitle: "",
            ...(section.props.layoutVariant
              ? { layoutVariant: section.props.layoutVariant }
              : {}),
            items: [],
          },
        };
      case "gallery":
        return {
          ...cleanBase,
          type: "gallery" as const,
          props: {
            sectionLabel: section.props.sectionLabel || "Galeri",
            ...(section.props.layoutVariant
              ? { layoutVariant: section.props.layoutVariant }
              : {}),
            items: [],
          },
        };
      case "rsvp":
        return {
          ...cleanBase,
          type: "rsvp" as const,
          props: {
            sectionLabel: section.props.sectionLabel || "Konfirmasi",
            deadlineNote: "",
            mainEventTitle: "",
            mainEventDayName: customDayName,
            waNumber: "",
            enableGuestExtraEvents: false,
          },
        };
      case "wishes":
        return {
          ...cleanBase,
          type: "wishes" as const,
          props: {
            sectionLabel: section.props.sectionLabel || "Ucapan",
          },
        };
      case "catch_the_love":
        return {
          ...cleanBase,
          type: "catch_the_love" as const,
          props: {},
        };
      case "digital_gift":
        return {
          ...cleanBase,
          type: "digital_gift" as const,
          props: {
            sectionLabel: section.props.sectionLabel || "Tanda Kasih",
            note: "",
            revealedSubtitle: "",
            methods: [],
          },
        };
      case "closing":
        return {
          ...cleanBase,
          type: "closing" as const,
          props: {
            eyebrow: "",
            message: "",
            signatureHeading: displayPair,
            familyNote: "",
          },
        };
      case "custom":
        return {
          ...cleanBase,
          type: "custom" as const,
          props: {
            sectionLabel: section.props.sectionLabel || "Bagian Kustom",
            layoutMode: section.props.layoutMode,
            columns: section.props.columns,
            gap: section.props.gap,
            alignItems: section.props.alignItems,
            elements: [],
          },
        };
    }
  });

  return parseInvitationDocument(base);
}
