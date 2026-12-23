import { z } from "zod";
import { themeNames, type ThemeName } from "@/src/data/theme";
import { isSafeHttpOrRelativeUrl } from "@/src/lib/validation/public-inputs";

/**
 * Canonical versioned representation of a wedding invitation (`InvitationDocumentV1`).
 * Used identically by ready-made templates, seeded legacy invitations, draft previews,
 * published pages (`/i/[slug]`), and future visual editor snapshots.
 */

export const INVITATION_SCHEMA_VERSION = 1 as const;

const safeUrlSchema = z
  .string()
  .trim()
  .min(1, "URL tidak boleh kosong.")
  .refine(isSafeHttpOrRelativeUrl, {
    message: "URL harus berupa path relatif atau http(s).",
  });

const draftUrlSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || isSafeHttpOrRelativeUrl(v), {
    message: "URL harus berupa path relatif atau http(s).",
  });

const optionalSafeUrlSchema = safeUrlSchema.optional();
const emptyOrSafeUrlSchema = draftUrlSchema;

const dateIsoSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD.");

const draftDateIsoSchema = z.union([z.literal(""), dateIsoSchema]);

const timezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine(
    (tz) => {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    },
    { message: "Timezone IANA tidak valid." }
  );

const themeNameTuple = themeNames as unknown as [ThemeName, ...ThemeName[]];

export const themeConfigSchema = z.object({
  name: z.enum(themeNameTuple),
  allowGuestThemeSwitch: z.boolean().default(false),
  fonts: z
    .object({
      display: z.string().trim().min(1).max(80),
      body: z.string().trim().min(1).max(80),
    })
    .optional(),
});

export const personSchema = z.object({
  name: z.string().trim().max(120).default(""),
  fullName: z.string().trim().max(120).default(""),
  /** Short name shown on Opening cover or secondary headers. */
  displayName: z.string().trim().max(60).default(""),
  /** Nickname used in tabs, closing lines, and photobooth captions. */
  shortName: z.string().trim().max(40).default(""),
  /** Explicit initial used in the wax seal / monogram (replaces brittle charAt). */
  monogramInitial: z.string().trim().max(2).default(""),
  roleLabel: z.string().trim().max(60).default(""),
  parentLabel: z.string().trim().max(60).default(""),
  parents: z.array(z.string().trim().min(1).max(120)).max(4).default([]),
  photo: draftUrlSchema.default(""),
  mediaStyle: z.lazy(() => mediaStyleSchema).optional(),
  socialLinks: z
    .object({
      instagram: emptyOrSafeUrlSchema.optional(),
    })
    .optional(),
});

export const eventItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  title: z.string().trim().max(120).default(""),
  dateISO: draftDateIsoSchema.default(""),
  dayName: z.string().trim().max(32).default(""),
  times: z
    .array(
      z.object({
        label: z.string().trim().max(60),
        value: z.string().trim().max(60),
      })
    )
    .max(4)
    .default([]),
  venue: z.string().trim().max(160).default(""),
  address: z.string().trim().max(400).default(""),
  mapsUrl: emptyOrSafeUrlSchema.default(""),
  rsvpEnabled: z.boolean().default(false),
});

export const storyItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  title: z.string().trim().max(120).default(""),
  date: z.string().trim().max(40).default(""),
  description: z.string().trim().max(600).default(""),
});

export const galleryItemSchema = z.object({
  id: z.union([z.string().trim().min(1).max(64), z.number().int()]),
  src: draftUrlSchema.default(""),
  alt: z.string().trim().max(160).default(""),
  aspect: z.enum(["tall", "square", "wide"]).default("square"),
  mediaStyle: z.lazy(() => mediaStyleSchema).optional(),
});

export const giftMethodSchema = z.object({
  id: z.string().trim().min(1).max(64),
  owner: z.enum(["groom", "bride"]),
  type: z.enum(["bank", "ewallet"]),
  label: z.string().trim().max(80).default(""),
  accountNumber: z.string().trim().max(60).default(""),
  accountHolder: z.string().trim().max(120).default(""),
});

const SAFE_COLOR_RE =
  /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*[\d.\s,/%]+\)|hsla?\(\s*[\d.\s,/%deg]+\)|transparent|inherit|currentColor|var\(--[a-zA-Z0-9_-]+\))$/;

const SAFE_GRADIENT_RE =
  /^(linear|radial)-gradient\(\s*[a-zA-Z0-9\s.,#%()/-]+\)$/;

export const safeColorSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine((v) => SAFE_COLOR_RE.test(v), {
    message: "Format warna tidak valid.",
  });

export const safeGradientSchema = z
  .string()
  .trim()
  .min(1)
  .max(300)
  .refine(
    (v) =>
      SAFE_GRADIENT_RE.test(v) &&
      !/url\s*\(/i.test(v) &&
      !/[;{}]/.test(v),
    {
      message: "Format gradien tidak valid.",
    }
  );

export const safeObjectPositionSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .refine((v) => /^[a-zA-Z0-9%\s.-]+$/.test(v), {
    message: "Posisi fokus gambar tidak valid.",
  });

export const mediaStyleSchema = z.object({
  objectFit: z.enum(["cover", "contain", "fill"]).optional(),
  objectPosition: safeObjectPositionSchema.optional(),
  aspectRatio: z
    .enum(["auto", "1/1", "4/5", "4/3", "16/10", "16/9", "21/9"])
    .optional(),
  scale: z.number().min(0.5).max(2.2).optional(),
  rotate: z.number().min(-360).max(360).optional(),
  opacity: z.number().min(0.05).max(1).optional(),
  borderWidth: z.number().min(0).max(16).optional(),
  borderColor: safeColorSchema.optional(),
  borderRadius: z.number().min(0).max(64).optional(),
  brightness: z.number().min(0.4).max(1.8).optional(),
  contrast: z.number().min(0.4).max(1.8).optional(),
  saturate: z.number().min(0).max(2).optional(),
});

export const fontFamilyTokenSchema = z.enum([
  "default",
  "display",
  "body",
  "playfair",
  "cinzel",
  "jakarta",
  "lora",
  "calligraphy",
  "molani",
  "maellen",
  "serif",
  "sans",
  "mono",
]);

export const sectionStyleFieldsSchema = z.object({
  // Typography
  fontFamily: fontFamilyTokenSchema.optional(),
  fontSize: z.number().min(10).max(96).optional(),
  fontWeight: z.enum(["300", "400", "500", "600", "700"]).optional(),
  lineHeight: z.number().min(0.9).max(2.6).optional(),
  letterSpacing: z.number().min(-0.08).max(0.45).optional(),
  textAlign: z.enum(["left", "center", "right", "justify"]).optional(),
  textTransform: z.enum(["none", "uppercase", "lowercase", "capitalize"]).optional(),
  textDecoration: z.enum(["none", "underline", "line-through"]).optional(),
  textColor: safeColorSchema.optional(),
  textShadow: z.enum(["none", "soft", "crisp", "glow"]).optional(),

  // Colors & Appearance
  backgroundColor: safeColorSchema.optional(),
  backgroundGradient: safeGradientSchema.optional(),
  backgroundImage: optionalSafeUrlSchema,
  backgroundSize: z.enum(["cover", "contain", "auto"]).optional(),
  backgroundPosition: safeObjectPositionSchema.optional(),
  overlayColor: safeColorSchema.optional(),
  overlayOpacity: z.number().min(0).max(0.95).optional(),
  opacity: z.number().min(0.05).max(1).optional(),
  borderWidth: z.number().min(0).max(16).optional(),
  borderStyle: z.enum(["none", "solid", "dashed", "dotted", "double"]).optional(),
  borderColor: safeColorSchema.optional(),
  borderRadius: z.number().min(0).max(64).optional(),
  shadow: z.enum(["none", "sm", "md", "lg"]).optional(),
  filterBrightness: z.number().min(0.4).max(1.8).optional(),
  filterContrast: z.number().min(0.4).max(1.8).optional(),
  filterSaturate: z.number().min(0).max(2).optional(),
  filterGrayscale: z.number().min(0).max(1).optional(),

  // Layout & Spacing
  contentWidth: z.enum(["narrow", "normal", "wide", "full"]).optional(),
  textMaxWidth: z.number().min(180).max(1200).optional(),
  contentGap: z.number().min(0).max(96).optional(),
  contentAlign: z.enum(["start", "center", "end"]).optional(),
  verticalAlign: z.enum(["start", "center", "end"]).optional(),
  minHeight: z.number().min(0).max(1200).optional(),
  maxHeight: z.number().min(60).max(1600).optional(),
  paddingTop: z.number().min(0).max(220).optional(),
  paddingBottom: z.number().min(0).max(220).optional(),
  paddingX: z.number().min(0).max(140).optional(),
  marginTop: z.number().min(-60).max(180).optional(),
  marginBottom: z.number().min(-60).max(180).optional(),
  overflow: z.enum(["visible", "hidden", "auto"]).optional(),
});

export const responsiveOverridesSchema = z.object({
  tablet: sectionStyleFieldsSchema.optional(),
  mobile: sectionStyleFieldsSchema.optional(),
  hiddenOn: z
    .object({
      desktop: z.boolean().optional(),
      tablet: z.boolean().optional(),
      mobile: z.boolean().optional(),
    })
    .optional(),
});

const sectionBase = {
  id: z.string().trim().min(1).max(64),
  visible: z.boolean().default(true),
  locked: z.boolean().optional(),
  style: sectionStyleFieldsSchema.optional(),
  responsive: responsiveOverridesSchema.optional(),
};

export const coupleLayoutVariantSchema = z.enum(["side-by-side", "portrait", "editorial"]);
export const galleryLayoutVariantSchema = z.enum(["grid", "masonry", "carousel"]);
export const eventsLayoutVariantSchema = z.enum(["cards", "timeline", "minimal"]);
export const storyLayoutVariantSchema = z.enum(["timeline", "stacked", "alternating"]);

export const coupleSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("couple"),
  props: z
    .object({
      sectionLabel: z.string().trim().max(60).default("Mempelai"),
      layoutVariant: coupleLayoutVariantSchema.optional(),
    })
    .default({ sectionLabel: "Mempelai" }),
});

export const quoteSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("quote"),
  props: z.object({
    text: z.string().trim().max(600).default(""),
    translation: z.string().trim().max(600).default(""),
    reference: z.string().trim().max(120).optional(),
    dir: z.enum(["rtl", "ltr"]).default("ltr"),
    lang: z.string().trim().max(12).optional(),
    backdropImage: optionalSafeUrlSchema,
    backdropPosition: z.string().trim().max(40).optional(),
    backdropStyle: mediaStyleSchema.optional(),
  }),
});

export const eventsSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("events"),
  props: z.object({
    sectionLabel: z.string().trim().max(60).default("Jadwal Acara"),
    layoutVariant: eventsLayoutVariantSchema.optional(),
    items: z.array(eventItemSchema).max(6),
    enableGuestExtraEvents: z.boolean().default(false),
    calendarHref: optionalSafeUrlSchema,
  }),
});

export const countdownSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("countdown"),
  props: z
    .object({
      pastMessage: z.string().trim().max(120).default(""),
    })
    .default({ pastMessage: "" }),
});

export const imageBreakSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("image_break"),
  props: z.object({
    image: draftUrlSchema.default(""),
    caption: z.string().trim().max(240).default(""),
    mediaStyle: mediaStyleSchema.optional(),
  }),
});

export const storySectionSchema = z.object({
  ...sectionBase,
  type: z.literal("story"),
  props: z.object({
    sectionLabel: z.string().trim().max(60).default("Kisah Kami"),
    subtitle: z.string().trim().max(200).optional(),
    layoutVariant: storyLayoutVariantSchema.optional(),
    backdropImage: optionalSafeUrlSchema,
    backdropPosition: z.string().trim().max(40).optional(),
    backdropStyle: mediaStyleSchema.optional(),
    items: z.array(storyItemSchema).max(12),
  }),
});

export const gallerySectionSchema = z.object({
  ...sectionBase,
  type: z.literal("gallery"),
  props: z.object({
    sectionLabel: z.string().trim().max(60).default("Galeri"),
    layoutVariant: galleryLayoutVariantSchema.optional(),
    items: z.array(galleryItemSchema).max(24),
  }),
});

export const rsvpSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("rsvp"),
  props: z.object({
    sectionLabel: z.string().trim().max(60).default("Konfirmasi"),
    deadline: z.string().trim().max(80).optional(),
    deadlineNote: z.string().trim().max(200).default(""),
    mainEventTitle: z.string().trim().max(120).default(""),
    mainEventDayName: z.string().trim().max(32).default(""),
    waNumber: z.string().trim().max(24).optional(),
    enableGuestExtraEvents: z.boolean().default(false),
  }),
});

export const wishesSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("wishes"),
  props: z
    .object({
      sectionLabel: z.string().trim().max(60).default("Ucapan"),
    })
    .default({ sectionLabel: "Ucapan" }),
});

export const catchTheLoveSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("catch_the_love"),
  props: z.object({}).default({}),
});

export const digitalGiftSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("digital_gift"),
  props: z.object({
    sectionLabel: z.string().trim().max(60).default("Tanda Kasih"),
    note: z.string().trim().max(300).default(""),
    revealedSubtitle: z.string().trim().max(240).default(""),
    methods: z.array(giftMethodSchema).max(16),
  }),
});

export const closingSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("closing"),
  props: z.object({
    message: z.string().trim().max(400).default(""),
    signatureHeading: z.string().trim().max(80).default(""),
    eyebrow: z.string().trim().max(80).default(""),
    familyNote: z.string().trim().max(120).default(""),
  }),
});

export const customElementCommonStyleSchema = z.object({
  fontFamily: fontFamilyTokenSchema.optional(),
  fontSize: z.number().min(10).max(96).optional(),
  fontWeight: z.enum(["300", "400", "500", "600", "700"]).optional(),
  lineHeight: z.number().min(0.9).max(2.6).optional(),
  letterSpacing: z.number().min(-0.08).max(0.45).optional(),
  textAlign: z.enum(["left", "center", "right", "justify"]).optional(),
  textTransform: z.enum(["none", "uppercase", "lowercase", "capitalize"]).optional(),
  textDecoration: z.enum(["none", "underline", "line-through"]).optional(),
  textColor: safeColorSchema.optional(),
  textShadow: z.enum(["none", "soft", "crisp", "glow"]).optional(),
  backgroundColor: safeColorSchema.optional(),
  backgroundGradient: safeGradientSchema.optional(),
  borderWidth: z.number().min(0).max(16).optional(),
  borderStyle: z.enum(["none", "solid", "dashed", "dotted", "double"]).optional(),
  borderColor: safeColorSchema.optional(),
  borderRadius: z.number().min(0).max(999).optional(),
  shadow: z.enum(["none", "sm", "md", "lg"]).optional(),
  opacity: z.number().min(0.05).max(1).optional(),
  widthPct: z.number().min(10).max(100).optional(),
  maxWidth: z.number().min(40).max(1200).optional(),
  minHeight: z.number().min(0).max(900).optional(),
  paddingX: z.number().min(0).max(120).optional(),
  paddingY: z.number().min(0).max(120).optional(),
  alignSelf: z.enum(["auto", "start", "center", "end", "stretch"]).optional(),
});

const customElementMeta = {
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().max(60).optional(),
  visible: z.boolean().default(true),
  locked: z.boolean().optional(),
  style: customElementCommonStyleSchema.optional(),
};

export const customTextElementSchema = z.object({
  ...customElementMeta,
  kind: z.literal("text"),
  text: z.string().max(1200).default("Tulis teks Anda di sini"),
  role: z.enum(["heading", "subheading", "body", "eyebrow"]).default("body"),
});

export const customImageElementSchema = z.object({
  ...customElementMeta,
  kind: z.literal("image"),
  src: draftUrlSchema.default(""),
  alt: z.string().trim().max(160).default(""),
  mediaStyle: mediaStyleSchema.optional(),
});

export const customButtonElementSchema = z.object({
  ...customElementMeta,
  kind: z.literal("button"),
  text: z.string().trim().min(1).max(80).default("Buka Tautan"),
  href: draftUrlSchema.default(""),
  variant: z.enum(["solid", "outline", "ghost"]).default("outline"),
  openInNewTab: z.boolean().default(true),
});

export const customDividerElementSchema = z.object({
  ...customElementMeta,
  kind: z.literal("divider"),
  dividerStyle: z.enum(["solid", "dashed", "dotted", "double", "gradient"]).default("solid"),
  thickness: z.number().min(1).max(12).default(1),
  widthPct: z.number().min(10).max(100).default(50),
  color: safeColorSchema.optional(),
});

export const customShapeElementSchema = z.object({
  ...customElementMeta,
  kind: z.literal("shape"),
  shape: z.enum(["rectangle", "rounded", "pill", "circle", "arch"]).default("rounded"),
  widthPx: z.number().min(24).max(700).default(160),
  heightPx: z.number().min(24).max(700).default(80),
  caption: z.string().trim().max(160).optional(),
});

export const customIconNameSchema = z.enum([
  "heart",
  "sparkles",
  "rings",
  "calendar",
  "map-pin",
  "camera",
  "music",
  "gift",
  "flower",
  "star",
]);

export const customIconElementSchema = z.object({
  ...customElementMeta,
  kind: z.literal("icon"),
  icon: customIconNameSchema.default("heart"),
  sizePx: z.number().min(12).max(120).default(28),
  strokeWidth: z.number().min(1).max(3).default(1.6),
  color: safeColorSchema.optional(),
});

export const customOrnamentKindSchema = z.enum([
  "flourish",
  "botanical",
  "crest",
  "corners",
  "diamond-line",
]);

export const customOrnamentElementSchema = z.object({
  ...customElementMeta,
  kind: z.literal("ornament"),
  ornament: customOrnamentKindSchema.default("flourish"),
  widthPx: z.number().min(40).max(480).default(160),
  color: safeColorSchema.optional(),
});

export const customLeafElementSchema = z.discriminatedUnion("kind", [
  customTextElementSchema,
  customImageElementSchema,
  customButtonElementSchema,
  customDividerElementSchema,
  customShapeElementSchema,
  customIconElementSchema,
  customOrnamentElementSchema,
]);

export const customGroupElementSchema = z.object({
  ...customElementMeta,
  kind: z.literal("group"),
  direction: z.enum(["column", "row"]).default("column"),
  wrap: z.boolean().default(true),
  gap: z.number().min(0).max(64).default(12),
  alignItems: z.enum(["start", "center", "end", "stretch"]).default("center"),
  justifyContent: z.enum(["start", "center", "end", "between"]).default("center"),
  children: z.array(customLeafElementSchema).max(20).default([]),
});

export const customElementSchema = z.discriminatedUnion("kind", [
  customTextElementSchema,
  customImageElementSchema,
  customButtonElementSchema,
  customDividerElementSchema,
  customShapeElementSchema,
  customIconElementSchema,
  customOrnamentElementSchema,
  customGroupElementSchema,
]);

export const customSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("custom"),
  props: z.object({
    sectionLabel: z.string().trim().min(1).max(60).default("Bagian Kustom"),
    layoutMode: z.enum(["stack", "row", "grid"]).default("stack"),
    columns: z.number().int().min(1).max(4).default(2),
    gap: z.number().min(0).max(64).default(16),
    alignItems: z.enum(["start", "center", "end", "stretch"]).default("center"),
    elements: z.array(customElementSchema).max(40).default([]),
  }),
});

export const savedCompositionSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(80),
  layoutMode: z.enum(["stack", "row", "grid"]).default("stack"),
  columns: z.number().int().min(1).max(4).default(2),
  gap: z.number().min(0).max(64).default(16),
  alignItems: z.enum(["start", "center", "end", "stretch"]).default("center"),
  elements: z.array(customElementSchema).max(40).default([]),
  style: sectionStyleFieldsSchema.optional(),
});

export const invitationSectionSchema = z.discriminatedUnion("type", [
  coupleSectionSchema,
  quoteSectionSchema,
  eventsSectionSchema,
  countdownSectionSchema,
  imageBreakSectionSchema,
  storySectionSchema,
  gallerySectionSchema,
  rsvpSectionSchema,
  wishesSectionSchema,
  catchTheLoveSectionSchema,
  digitalGiftSectionSchema,
  closingSectionSchema,
  customSectionSchema,
]);

export const templateRefSchema = z.object({
  id: z.string().trim().min(1).max(64),
  version: z.string().trim().min(1).max(24).default("1.0.0"),
  variant: z.string().trim().max(40).optional(),
});

export const audioPlayerPositionSchema = z.enum([
  "floating-bar",
  "bottom-left",
  "bottom-right",
  "top-right",
]);

export const audioPlayerStyleSchema = z.enum([
  "minimal",
  "vinyl",
  "editorial-card",
  "hidden",
]);

export const invitationAudioSchema = z.object({
  src: safeUrlSchema,
  sourceType: z.enum(["library", "custom"]).optional(),
  libraryTrackId: z.string().trim().min(1).max(64).optional(),
  title: z.string().trim().max(120).optional(),
  artist: z.string().trim().max(120).optional(),
  volume: z.number().min(0).max(1).default(0.75),
  startAtSec: z.number().min(0).max(600).default(0),
  loop: z.boolean().default(true),
  autoplayOnOpen: z.boolean().default(true),
  playerPosition: audioPlayerPositionSchema.default("floating-bar"),
  playerStyle: audioPlayerStyleSchema.default("minimal"),
  lyricsSrc: optionalSafeUrlSchema,
  lyricsText: z.string().max(12000).optional(),
});

export const coverLayoutVariantSchema = z.enum(["asymmetric", "centered", "editorial"]);
export type CoverLayoutVariant = z.infer<typeof coverLayoutVariantSchema>;

export const invitationDocumentV1Schema = z
  .object({
    schemaVersion: z.literal(INVITATION_SCHEMA_VERSION),
    template: templateRefSchema.optional(),
    meta: z.object({
      title: z.string().trim().min(1).max(120),
      description: z.string().trim().max(300).default(""),
      url: optionalSafeUrlSchema,
      ogImage: optionalSafeUrlSchema,
      locale: z.string().trim().min(2).max(16).default("id-ID"),
    }),
    theme: themeConfigSchema,
    cover: z.object({
      label: z.string().trim().max(60).default(""),
      image: draftUrlSchema.default(""),
      guestGreetingLabel: z
        .string()
        .trim()
        .max(100)
        .default("Kepada Yth. Bapak/Ibu/Saudara/i"),
      openHint: z
        .string()
        .trim()
        .max(100)
        .default("Ketuk segel untuk membuka"),
      mediaStyle: mediaStyleSchema.optional(),
      overlayColor: safeColorSchema.optional(),
      overlayOpacity: z.number().min(0).max(0.95).optional(),
      layoutVariant: coverLayoutVariantSchema.optional(),
      fontFamily: fontFamilyTokenSchema.optional(),
      textColor: safeColorSchema.optional(),
      showCornerFrame: z.boolean().optional(),
      showFlourish: z.boolean().optional(),
      showMonogram: z.boolean().optional(),
    }),
    couple: z.object({
      bride: personSchema,
      groom: personSchema,
      displayPair: z.string().trim().max(80).default(""),
    }),
    wedding: z.object({
      date: draftDateIsoSchema.default(""),
      displayDate: z.string().trim().max(60).default(""),
      timezone: timezoneSchema,
    }),
    features: z
      .object({
        backgroundMusic: z.boolean().default(true),
        photoBooth: z.boolean().default(false),
        floatingBar: z.boolean().default(true),
        lyricsRail: z.boolean().default(false),
      })
      .default({
        backgroundMusic: true,
        photoBooth: false,
        floatingBar: true,
        lyricsRail: false,
      }),
    audio: invitationAudioSchema.optional(),
    maker: z
      .object({
        name: z.string().trim().min(1).max(80),
        url: optionalSafeUrlSchema,
      })
      .optional(),
    sections: z.array(invitationSectionSchema).min(1).max(30),
    savedCompositions: z.array(savedCompositionSchema).max(20).optional(),
  })
  .superRefine((doc, ctx) => {
    const seenIds = new Set<string>();
    doc.sections.forEach((section, index) => {
      if (seenIds.has(section.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sections", index, "id"],
          message: `ID section duplikat: "${section.id}".`,
        });
      }
      seenIds.add(section.id);
    });
  });

export type AudioPlayerPosition = z.infer<typeof audioPlayerPositionSchema>;
export type AudioPlayerStyle = z.infer<typeof audioPlayerStyleSchema>;
export type InvitationAudioConfig = z.infer<typeof invitationAudioSchema>;
export type TemplateRefData = z.infer<typeof templateRefSchema>;
export type FontFamilyToken = z.infer<typeof fontFamilyTokenSchema>;
export type MediaStyleData = z.infer<typeof mediaStyleSchema>;
export type SectionStyleFields = z.infer<typeof sectionStyleFieldsSchema>;
export type ResponsiveOverrides = z.infer<typeof responsiveOverridesSchema>;
export type CoupleLayoutVariant = z.infer<typeof coupleLayoutVariantSchema>;
export type GalleryLayoutVariant = z.infer<typeof galleryLayoutVariantSchema>;
export type EventsLayoutVariant = z.infer<typeof eventsLayoutVariantSchema>;
export type StoryLayoutVariant = z.infer<typeof storyLayoutVariantSchema>;
export type CustomElementCommonStyle = z.infer<typeof customElementCommonStyleSchema>;
export type CustomIconName = z.infer<typeof customIconNameSchema>;
export type CustomOrnamentKind = z.infer<typeof customOrnamentKindSchema>;
export type CustomLeafElement = z.infer<typeof customLeafElementSchema>;
export type CustomGroupElement = z.infer<typeof customGroupElementSchema>;
export type CustomElementNode = z.infer<typeof customElementSchema>;
export type CustomSectionData = z.infer<typeof customSectionSchema>;
export type SavedCompositionData = z.infer<typeof savedCompositionSchema>;
export type PersonData = z.infer<typeof personSchema>;
export type EventItemData = z.infer<typeof eventItemSchema>;
export type StoryItemData = z.infer<typeof storyItemSchema>;
export type GalleryItemData = z.infer<typeof galleryItemSchema>;
export type GiftMethodData = z.infer<typeof giftMethodSchema>;
export type InvitationSection = z.infer<typeof invitationSectionSchema>;
export type InvitationSectionType = InvitationSection["type"];
export type InvitationDocumentV1 = z.infer<typeof invitationDocumentV1Schema>;

export type DocumentValidationResult =
  | { ok: true; document: InvitationDocumentV1 }
  | { ok: false; errors: string[] };

/** Strict validation returning readable issues without throwing. */
export function validateInvitationDocument(input: unknown): DocumentValidationResult {
  const parsed = invitationDocumentV1Schema.safeParse(input);
  if (parsed.success) {
    return { ok: true, document: parsed.data };
  }
  return {
    ok: false,
    errors: parsed.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
      return `${path}${issue.message}`;
    }),
  };
}

/** Parses and throws if invalid (for trusted seed compilation / strict API guards). */
export function parseInvitationDocument(input: unknown): InvitationDocumentV1 {
  return invitationDocumentV1Schema.parse(input);
}
