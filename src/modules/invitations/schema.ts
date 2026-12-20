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

const optionalSafeUrlSchema = safeUrlSchema.optional();

const dateIsoSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD.");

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
  name: z.string().trim().min(1).max(120),
  fullName: z.string().trim().min(1).max(120),
  /** Short name shown on Opening cover or secondary headers. */
  displayName: z.string().trim().min(1).max(60),
  /** Nickname used in tabs, closing lines, and photobooth captions. */
  shortName: z.string().trim().min(1).max(40),
  /** Explicit initial used in the wax seal / monogram (replaces brittle charAt). */
  monogramInitial: z.string().trim().min(1).max(2),
  roleLabel: z.string().trim().min(1).max(60),
  parentLabel: z.string().trim().min(1).max(60),
  parents: z.array(z.string().trim().min(1).max(120)).min(1).max(4),
  photo: safeUrlSchema,
  socialLinks: z
    .object({
      instagram: optionalSafeUrlSchema,
    })
    .optional(),
});

export const eventItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(120),
  dateISO: dateIsoSchema,
  dayName: z.string().trim().min(1).max(32),
  times: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        value: z.string().trim().min(1).max(60),
      })
    )
    .min(1)
    .max(4),
  venue: z.string().trim().min(1).max(160),
  address: z.string().trim().min(1).max(400),
  mapsUrl: safeUrlSchema,
  rsvpEnabled: z.boolean().default(false),
});

export const storyItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(120),
  date: z.string().trim().min(1).max(40),
  description: z.string().trim().min(1).max(600),
});

export const galleryItemSchema = z.object({
  id: z.union([z.string().trim().min(1).max(64), z.number().int()]),
  src: safeUrlSchema,
  alt: z.string().trim().min(1).max(160),
  aspect: z.enum(["tall", "square", "wide"]).default("square"),
});

export const giftMethodSchema = z.object({
  id: z.string().trim().min(1).max(64),
  owner: z.enum(["groom", "bride"]),
  type: z.enum(["bank", "ewallet"]),
  label: z.string().trim().min(1).max(80),
  accountNumber: z.string().trim().min(1).max(60),
  accountHolder: z.string().trim().min(1).max(120),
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
  minHeight: z.number().min(0).max(1000).optional(),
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

export const coupleSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("couple"),
  props: z
    .object({
      sectionLabel: z.string().trim().min(1).max(60).default("Couple"),
    })
    .default({ sectionLabel: "Couple" }),
});

export const quoteSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("quote"),
  props: z.object({
    text: z.string().trim().min(1).max(600),
    translation: z.string().trim().min(1).max(600),
    reference: z.string().trim().max(120).optional(),
    dir: z.enum(["rtl", "ltr"]).default("rtl"),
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
    sectionLabel: z.string().trim().min(1).max(60).default("Acara"),
    items: z.array(eventItemSchema).min(1).max(6),
    enableGuestExtraEvents: z.boolean().default(false),
    calendarHref: optionalSafeUrlSchema,
  }),
});

export const countdownSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("countdown"),
  props: z
    .object({
      pastMessage: z.string().trim().min(1).max(120).default("Hari ini hari kami."),
    })
    .default({ pastMessage: "Hari ini hari kami." }),
});

export const imageBreakSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("image_break"),
  props: z.object({
    image: safeUrlSchema,
    caption: z.string().trim().max(240).default(""),
    mediaStyle: mediaStyleSchema.optional(),
  }),
});

export const storySectionSchema = z.object({
  ...sectionBase,
  type: z.literal("story"),
  props: z.object({
    sectionLabel: z.string().trim().min(1).max(60).default("Kisah Kami"),
    subtitle: z.string().trim().max(200).optional(),
    backdropImage: optionalSafeUrlSchema,
    backdropPosition: z.string().trim().max(40).optional(),
    backdropStyle: mediaStyleSchema.optional(),
    items: z.array(storyItemSchema).min(1).max(12),
  }),
});

export const gallerySectionSchema = z.object({
  ...sectionBase,
  type: z.literal("gallery"),
  props: z.object({
    sectionLabel: z.string().trim().min(1).max(60).default("Galeri"),
    items: z.array(galleryItemSchema).min(1).max(24),
  }),
});

export const rsvpSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("rsvp"),
  props: z.object({
    sectionLabel: z.string().trim().min(1).max(60).default("Konfirmasi"),
    deadline: z.string().trim().max(80).optional(),
    deadlineNote: z.string().trim().min(1).max(200),
    mainEventTitle: z.string().trim().min(1).max(120).default("Akad Nikah & Resepsi"),
    mainEventDayName: z.string().trim().min(1).max(32),
    waNumber: z.string().trim().max(24).optional(),
    enableGuestExtraEvents: z.boolean().default(false),
  }),
});

export const wishesSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("wishes"),
  props: z
    .object({
      sectionLabel: z.string().trim().min(1).max(60).default("Ucapan"),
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
    sectionLabel: z.string().trim().min(1).max(60).default("Tanda Kasih"),
    note: z.string().trim().min(1).max(300),
    revealedSubtitle: z
      .string()
      .trim()
      .max(240)
      .default("Jika berkenan memberikan tanda kasih, berikut rekening kami."),
    methods: z.array(giftMethodSchema).max(16),
  }),
});

export const closingSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("closing"),
  props: z.object({
    message: z.string().trim().min(1).max(400),
    signatureHeading: z.string().trim().min(1).max(80),
    eyebrow: z.string().trim().max(80).default("Kami yang berbahagia"),
    familyNote: z.string().trim().max(120).default("Beserta keluarga besar"),
  }),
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
]);

export const templateRefSchema = z.object({
  id: z.string().trim().min(1).max(64),
  version: z.string().trim().min(1).max(24).default("1.0.0"),
  variant: z.string().trim().max(40).optional(),
});

export const invitationDocumentV1Schema = z
  .object({
    schemaVersion: z.literal(INVITATION_SCHEMA_VERSION),
    template: templateRefSchema.optional(),
    meta: z.object({
      title: z.string().trim().min(1).max(120),
      description: z.string().trim().min(1).max(300),
      url: optionalSafeUrlSchema,
      ogImage: optionalSafeUrlSchema,
      locale: z.string().trim().min(2).max(16).default("id-ID"),
    }),
    theme: themeConfigSchema,
    cover: z.object({
      label: z.string().trim().min(1).max(60),
      image: safeUrlSchema,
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
    }),
    couple: z.object({
      bride: personSchema,
      groom: personSchema,
      displayPair: z.string().trim().min(1).max(80),
    }),
    wedding: z.object({
      date: dateIsoSchema,
      displayDate: z.string().trim().min(1).max(60),
      timezone: timezoneSchema,
    }),
    features: z
      .object({
        photoBooth: z.boolean().default(true),
        floatingBar: z.boolean().default(true),
        lyricsRail: z.boolean().default(true),
      })
      .default({ photoBooth: true, floatingBar: true, lyricsRail: true }),
    audio: z
      .object({
        src: safeUrlSchema,
        lyricsSrc: optionalSafeUrlSchema,
      })
      .optional(),
    maker: z
      .object({
        name: z.string().trim().min(1).max(80),
        url: optionalSafeUrlSchema,
      })
      .optional(),
    sections: z.array(invitationSectionSchema).min(1).max(30),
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

export type TemplateRefData = z.infer<typeof templateRefSchema>;
export type FontFamilyToken = z.infer<typeof fontFamilyTokenSchema>;
export type MediaStyleData = z.infer<typeof mediaStyleSchema>;
export type SectionStyleFields = z.infer<typeof sectionStyleFieldsSchema>;
export type ResponsiveOverrides = z.infer<typeof responsiveOverridesSchema>;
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
