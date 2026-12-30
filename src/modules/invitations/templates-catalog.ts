import { nadiaDimasDocument } from "./seeds/nadia-dimas";
import { parseInvitationDocument, type InvitationDocumentV1 } from "./schema";
import type { ThemeName } from "@/src/data/theme";

import type { StarterTemplateKey } from "./template-options";

export type { StarterTemplateKey };

export type TemplateCategory = "editorial" | "botanical" | "minimal" | "classic";

export type TemplateTier = "free" | "premium";

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  botanical: "Botanical",
  editorial: "Editorial",
  minimal: "Minimalis",
  classic: "Klasik",
};

export interface TemplateCatalogItem {
  key: StarterTemplateKey;
  slug: StarterTemplateKey;
  label: string;
  tagline: string;
  description: string;
  category: TemplateCategory;
  tier: TemplateTier;
  theme: ThemeName;
  previewImage: string;
  highlights: readonly string[];
  document: InvitationDocumentV1;
}

function ensureCoreTemplateSections(
  doc: InvitationDocumentV1,
  options: {
    wishesLabel?: string;
    giftLabel?: string;
    giftNote?: string;
    giftSubtitle?: string;
    accountNumberPrefix?: string;
    imageBreakImage?: string;
    imageBreakCaption?: string;
  } = {}
): InvitationDocumentV1 {
  const tplId = doc.template?.id ?? "core";
  const sections = [...doc.sections];

  // Ensure image_break exists right after events (or before story)
  if (!sections.some((s) => s.type === "image_break")) {
    const eventsIdx = sections.findIndex((s) => s.type === "events");
    const storyIdx = sections.findIndex((s) => s.type === "story");
    const insertBreakAt =
      eventsIdx >= 0 ? eventsIdx + 1 : storyIdx >= 0 ? storyIdx : sections.length;
    sections.splice(insertBreakAt, 0, {
      id: `image-break-${tplId}`,
      type: "image_break",
      visible: true,
      props: {
        image: options.imageBreakImage ?? "/assets/wedding/botanical-sage/moment-wide.webp",
        caption: options.imageBreakCaption ?? "Sebuah jeda tenang menjelang hari bahagia.",
      },
    });
  }

  // Ensure wishes exists before closing
  if (!sections.some((s) => s.type === "wishes")) {
    const closingIdx = sections.findIndex((s) => s.type === "closing");
    const giftIdx = sections.findIndex((s) => s.type === "digital_gift");
    const insertWishesAt =
      giftIdx >= 0 ? giftIdx : closingIdx >= 0 ? closingIdx : sections.length;
    sections.splice(insertWishesAt, 0, {
      id: `wishes-${tplId}`,
      type: "wishes",
      visible: true,
      props: {
        sectionLabel: options.wishesLabel ?? "Ucapan & Doa",
      },
    });
  }

  // Ensure digital_gift exists before closing
  if (!sections.some((s) => s.type === "digital_gift")) {
    const closingIdx = sections.findIndex((s) => s.type === "closing");
    const insertGiftAt = closingIdx >= 0 ? closingIdx : sections.length;
    const prefix = options.accountNumberPrefix ?? "88001234";
    sections.splice(insertGiftAt, 0, {
      id: `gift-${tplId}`,
      type: "digital_gift",
      visible: true,
      props: {
        sectionLabel: options.giftLabel ?? "Tanda Kasih",
        note:
          options.giftNote ??
          "Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Jika berkenan memberikan tanda kasih, dapat melalui rekening berikut.",
        revealedSubtitle:
          options.giftSubtitle ?? "Silakan pilih tujuan tanda kasih di bawah ini.",
        methods: [
          {
            id: `${tplId}-bank-bride`,
            owner: "bride",
            type: "bank",
            label: "Bank Central Asia (BCA)",
            accountNumber: `${prefix}01`,
            accountHolder: doc.couple.bride.fullName || doc.couple.bride.name || "Mempelai Wanita",
          },
          {
            id: `${tplId}-bank-groom`,
            owner: "groom",
            type: "bank",
            label: "Bank Mandiri",
            accountNumber: `${prefix}02`,
            accountHolder: doc.couple.groom.fullName || doc.couple.groom.name || "Mempelai Pria",
          },
        ],
      },
    });
  }

  // Ensure catch_the_love (mini game) exists and is visible right before digital_gift/closing
  const gameIdx = sections.findIndex((s) => s.type === "catch_the_love");
  if (gameIdx >= 0) {
    sections[gameIdx] = { ...sections[gameIdx], visible: true };
  } else {
    const giftIdx = sections.findIndex((s) => s.type === "digital_gift");
    const closingIdx = sections.findIndex((s) => s.type === "closing");
    const insertGameAt =
      giftIdx >= 0 ? giftIdx : closingIdx >= 0 ? closingIdx : sections.length;
    sections.splice(insertGameAt, 0, {
      id: `game-${tplId}`,
      type: "catch_the_love",
      visible: true,
      props: {},
    });
  }

  return parseInvitationDocument({
    ...doc,
    features: {
      ...doc.features,
      photoBooth: true,
      floatingBar: true,
    },
    sections,
  });
}

function formatIndonesianDayName(dateISO: string): string {
  const parsed = new Date(`${dateISO}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return "Minggu";
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" }).format(parsed);
}

type TemplateCoupleSuite = {
  card: string;
  cover: string;
  bride: string;
  groom: string;
  couple: string;
  wide: string;
  square: string;
  gallery: string[];
  og: string;
};

function makeSuite(id: string): TemplateCoupleSuite {
  const base = `/assets/wedding/${id}`;
  return {
    card: `${base}/card.webp`,
    cover: `${base}/cover.webp`,
    bride: `${base}/bride.webp`,
    groom: `${base}/groom.webp`,
    couple: `${base}/couple.webp`,
    wide: `${base}/moment-wide.webp`,
    square: `${base}/detail-square.webp`,
    gallery: [
      `${base}/gallery-01.webp`,
      `${base}/gallery-02.webp`,
      `${base}/gallery-03.webp`,
      `${base}/gallery-04.webp`,
      `${base}/gallery-05.webp`,
    ],
    og: `/assets/wedding/social/og-${id}.jpg`,
  };
}

const TEMPLATE_COUPLE_ASSET_SUITES: Record<string, TemplateCoupleSuite> = {
  "botanical-sage": makeSuite("botanical-sage"),
  "editorial-gold": makeSuite("editorial-gold"),
  "minimal-ivory": makeSuite("minimal-ivory"),
  "rose-terracotta": makeSuite("rose-terracotta"),
  "coastal-navy": makeSuite("coastal-navy"),
  "classic-burgundy": makeSuite("classic-burgundy"),
  "classic-signature": makeSuite("classic-signature"),
  "the-heritage": makeSuite("the-heritage"),
  "the-magazine": makeSuite("the-magazine"),
  "the-garden": makeSuite("the-garden"),
  "the-riviera": makeSuite("the-riviera"),
  "the-letter": makeSuite("the-letter"),
  "the-atelier": makeSuite("the-atelier"),
  "the-noir": makeSuite("the-noir"),
  "the-celebration": makeSuite("the-celebration"),
};

function needsTemplateOwnedAsset(templateId: string, src?: string): boolean {
  if (!src) return true;
  if (
    src.startsWith("/images/gallery-") ||
    src === "/images/bride.jpg" ||
    src === "/images/groom.jpg"
  ) {
    return true;
  }
  if (
    src.startsWith("/assets/wedding/") &&
    !src.startsWith(`/assets/wedding/${templateId}/`)
  ) {
    return true;
  }
  if (
    templateId !== "botanical-sage" &&
    src.startsWith("/images/templates/botanical-sage-v2/")
  ) {
    return true;
  }
  return false;
}

function syncTemplateDemoMetadata(
  doc: InvitationDocumentV1,
  options: {
    familyNote?: string;
    rsvpDeadline?: string;
    giftAccountPrefix?: string;
  } = {}
): InvitationDocumentV1 {
  const dayName = formatIndonesianDayName(doc.wedding.date);
  const brideFull = doc.couple.bride.fullName || doc.couple.bride.name || "Mempelai Wanita";
  const groomFull = doc.couple.groom.fullName || doc.couple.groom.name || "Mempelai Pria";
  const templateId = doc.template?.id ?? "botanical-sage";
  const suite = TEMPLATE_COUPLE_ASSET_SUITES[templateId] ?? TEMPLATE_COUPLE_ASSET_SUITES["botanical-sage"];
  const suiteGallery = suite.gallery;

  const sections = doc.sections.map((section) => {
    if (section.type === "quote") {
      return {
        ...section,
        props: {
          ...section.props,
          ...(needsTemplateOwnedAsset(templateId, section.props.backdropImage)
            ? { backdropImage: suite.wide }
            : {}),
        },
      };
    }
    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          ...(needsTemplateOwnedAsset(templateId, section.props.backdropImage)
            ? { backdropImage: suite.square }
            : {}),
        },
      };
    }
    if (section.type === "image_break") {
      return {
        ...section,
        props: {
          ...section.props,
          ...(needsTemplateOwnedAsset(templateId, section.props.image)
            ? { image: suite.wide }
            : {}),
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          items: section.props.items.map((item, idx) => ({
            ...item,
            src: needsTemplateOwnedAsset(templateId, item.src)
              ? suiteGallery[idx % suiteGallery.length]
              : item.src,
            alt: `${doc.couple.displayPair} ${idx + 1}`,
          })),
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          items: section.props.items.map((item) => ({
            ...item,
            dateISO: doc.wedding.date,
            dayName,
          })),
        },
      };
    }
    if (section.type === "rsvp") {
      return {
        ...section,
        props: {
          ...section.props,
          ...(options.rsvpDeadline
            ? {
                deadline: options.rsvpDeadline,
                deadlineNote: `Mohon konfirmasi kehadiran sebelum ${options.rsvpDeadline}`,
              }
            : {}),
          mainEventDayName: dayName,
        },
      };
    }
    if (section.type === "digital_gift" && options.giftAccountPrefix) {
      return {
        ...section,
        props: {
          ...section.props,
          methods: [
            {
              id: `${doc.template?.id ?? "tpl"}-bca-bride`,
              owner: "bride" as const,
              type: "bank" as const,
              label: "Bank Central Asia (BCA)",
              accountNumber: `${options.giftAccountPrefix}01`,
              accountHolder: brideFull,
            },
            {
              id: `${doc.template?.id ?? "tpl"}-mandiri-groom`,
              owner: "groom" as const,
              type: "bank" as const,
              label: "Bank Mandiri",
              accountNumber: `${options.giftAccountPrefix}02`,
              accountHolder: groomFull,
            },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          signatureHeading: doc.couple.displayPair,
          familyNote: options.familyNote ?? "Beserta keluarga besar",
        },
      };
    }
    return section;
  });

  return parseInvitationDocument({
    ...doc,
    meta: {
      ...doc.meta,
      ogImage: suite.og,
    },
    cover: {
      ...doc.cover,
      image: needsTemplateOwnedAsset(templateId, doc.cover.image) ? suite.cover : doc.cover.image,
    },
    couple: {
      ...doc.couple,
      bride: {
        ...doc.couple.bride,
        photo: needsTemplateOwnedAsset(templateId, doc.couple.bride.photo) ? suite.bride : doc.couple.bride.photo,
      },
      groom: {
        ...doc.couple.groom,
        photo: needsTemplateOwnedAsset(templateId, doc.couple.groom.photo) ? suite.groom : doc.couple.groom.photo,
      },
    },
    sections,
  });
}

function makeBotanicalSageCatalogDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Kinasih & Prakasa — Pavilion Botanik";
  base.meta.description = "Undangan pernikahan Pavilion Botanik Kinasih Larasati & Prakasa Adi.";
  base.template = { id: "botanical-sage", version: "2.0.0" };
  base.theme = {
    name: "sage",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "UNDANGAN PERNIKAHAN",
    image: "/images/templates/botanical-sage-v2/conservatory-hero.jpg",
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Ketuk untuk membuka undangan",
    layoutVariant: "centered",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Kinasih Larasati",
      fullName: "Kinasih Larasati Dewi",
      displayName: "Kinasih Larasati",
      shortName: "Kinasih",
      monogramInitial: "K",
      roleLabel: "Mempelai Wanita",
      parents: ["Bp. Darmanto Adi", "Ibu Sri Handayani"],
    },
    groom: {
      ...base.couple.groom,
      name: "Prakasa Adi",
      fullName: "Prakasa Adi Nugroho",
      displayName: "Prakasa Adi",
      shortName: "Prakasa",
      monogramInitial: "P",
      roleLabel: "Mempelai Pria",
      parents: ["Bp. Wibowo Nugroho", "Ibu Ratna Kusuma"],
    },
    displayPair: "Kinasih & Prakasa",
  };
  base.wedding = {
    date: "2027-07-24",
    displayDate: "24 Juli 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "couple") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Kedua Mempelai",
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Jadwal Acara",
          items: [
            {
              id: "akad-bs2",
              title: "Akad Nikah",
              dateISO: "2027-07-24",
              dayName: "Sabtu",
              times: [{ label: "Pagi", value: "08:30 – 10:00 WIB" }],
              venue: "Rumah Kaca Konservatori Kebun Raya",
              address: "Jl. Ir. H. Juanda No. 13, Bogor Tengah",
              mapsUrl: "https://maps.google.com/?q=Kebun+Raya+Bogor",
              rsvpEnabled: true,
            },
            {
              id: "resepsi-bs2",
              title: "Resepsi Taman",
              dateISO: "2027-07-24",
              dayName: "Sabtu",
              times: [{ label: "Siang", value: "11:30 – 14:30 WIB" }],
              venue: "Pavilion Batu Kapur Menteng",
              address: "Jl. Taman Sunda Kelapa No. 16, Jakarta Pusat",
              mapsUrl: "https://maps.google.com/?q=Menteng+Jakarta+Pusat",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "image_break") {
      return {
        ...section,
        props: {
          ...section.props,
          image: "/images/templates/botanical-sage-v2/conservatory-courtyard.jpg",
          caption: "Halaman pavilion konservatori menjelang hari bahagia.",
        },
      };
    }
    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Kisah Perjalanan",
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Galeri Momen",
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "Terima Kasih",
        },
      };
    }
    return section;
  });
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      wishesLabel: "Ucapan & Doa",
      giftLabel: "Tanda Kasih",
      accountNumberPrefix: "71002345",
      imageBreakImage: "/images/templates/botanical-sage-v2/conservatory-courtyard.jpg",
      imageBreakCaption: "Halaman pavilion konservatori menjelang hari bahagia.",
    }),
    {
      familyNote: "Keluarga Besar Adi & Nugroho",
      rsvpDeadline: "14 Juli 2027",
      giftAccountPrefix: "71002345",
    }
  );
}

function makeEditorialGoldCatalogDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Laras & Ardian Wedding";
  base.meta.description = "Undangan pernikahan Laras Ayu Kirana & Ardian Pratama Putra.";
  base.template = { id: "editorial-gold", version: "1.0.0" };
  base.theme = {
    name: "gold",
    allowGuestThemeSwitch: false,
    fonts: {
      display: "Cormorant Garamond",
      body: "DM Sans",
    },
  };
  base.cover = {
    label: "THE WEDDING OF",
    image: "/assets/wedding/editorial-gold/cover.webp",
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Ketuk segel untuk membuka",
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Laras Ayu Kirana",
      fullName: "Laras Ayu Kirana",
      displayName: "Laras Kirana",
      shortName: "Laras",
      monogramInitial: "L",
      roleLabel: "Mempelai Wanita",
      parentLabel: "Putri dari",
      parents: ["Bp. Rahmad Hidayat", "Ibu Siti Aminah"],
    },
    groom: {
      ...base.couple.groom,
      name: "Ardian Pratama Putra",
      fullName: "Ardian Pratama Putra",
      displayName: "Ardian Pratama",
      shortName: "Ardian",
      monogramInitial: "A",
      roleLabel: "Mempelai Pria",
      parentLabel: "Putra dari",
      parents: ["Bp. Hendro Saputra", "Ibu Dewi Kartika"],
    },
    displayPair: "Ardian & Kirana",
  };
  base.wedding = {
    date: "2027-06-20",
    displayDate: "20 Juni 2027",
    timezone: "Asia/Jakarta",
  };
  base.features = { ...base.features, photoBooth: true, floatingBar: true, lyricsRail: false };
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      wishesLabel: "Ucapan & Doa",
      giftLabel: "Tanda Kasih",
      accountNumberPrefix: "70001234",
    }),
    {
      familyNote: "Keluarga Besar Hidayat & Saputra",
      rsvpDeadline: "10 Juni 2027",
    }
  );
}

function makeMinimalIvoryDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Ardian & Clara Wedding";
  base.meta.description = "Undangan pernikahan Ardian Pratama & Clara Wijaya.";
  base.template = { id: "minimal-ivory", version: "1.0.0" };
  base.theme = {
    name: "ivory",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "THE MARRIAGE OF",
    image: "/assets/wedding/minimal-ivory/cover.webp",
    guestGreetingLabel: "Kepada Yth.",
    openHint: "Ketuk untuk membuka",
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Clara Wijaya",
      fullName: "Clara Wijaya",
      displayName: "Clara Wijaya",
      shortName: "Clara",
      monogramInitial: "C",
      parents: ["Bp. Surya Wijaya", "Ibu Maya Putri"],
    },
    groom: {
      ...base.couple.groom,
      name: "Ardian Pratama",
      fullName: "Ardian Pratama",
      displayName: "Ardian Pratama",
      shortName: "Ardian",
      monogramInitial: "A",
      parents: ["Bp. Teguh Pratama", "Ibu Rini Hartono"],
    },
    displayPair: "Clara & Ardian",
  };
  base.wedding = {
    date: "2027-04-18",
    displayDate: "18 April 2027",
    timezone: "Asia/Jakarta",
  };
  base.features = { ...base.features, photoBooth: true, floatingBar: true, lyricsRail: false };
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      wishesLabel: "Ucapan & Doa",
      giftLabel: "Tanda Kasih",
      accountNumberPrefix: "72003456",
    }),
    {
      familyNote: "Keluarga Besar Wijaya & Pratama",
      rsvpDeadline: "8 April 2027",
    }
  );
}

function makeRoseTerracottaDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Alya & Farhan — Villa Mediterania";
  base.meta.description = "Undangan pernikahan Romansa Mediterania Alya Kusuma & Farhan Maulana.";
  base.template = { id: "rose-terracotta", version: "2.0.0" };
  base.theme = {
    name: "terracotta",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "WALIMATUL URSY",
    image: "/images/templates/rose-terracotta-v2/courtyard-arch.jpg",
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Buka Undangan",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Alya Kusuma",
      fullName: "Alya Kusuma Putri",
      displayName: "Alya Kusuma",
      shortName: "Alya",
      monogramInitial: "A",
      roleLabel: "Mempelai Wanita",
      parents: ["Bp. Ridwan Kusuma", "Ibu Sari Dewi"],
    },
    groom: {
      ...base.couple.groom,
      name: "Farhan Maulana",
      fullName: "Farhan Maulana Hakim",
      displayName: "Farhan Maulana",
      shortName: "Farhan",
      monogramInitial: "F",
      roleLabel: "Mempelai Pria",
      parents: ["Bp. Yusuf Hakim", "Ibu Nurhaliza"],
    },
    displayPair: "Alya & Farhan",
  };
  base.wedding = {
    date: "2027-05-22",
    displayDate: "22 Mei 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "couple") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Kedua Mempelai",
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Rangkaian Acara",
          items: [
            {
              id: "akad-rt2",
              title: "Akad Nikah",
              dateISO: "2027-05-22",
              dayName: "Sabtu",
              times: [{ label: "Pagi", value: "08:30 – 10:00 WIB" }],
              venue: "Kapel Terakota Villa Kemang",
              address: "Jl. Kemang Selatan No. 28, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Kemang+Jakarta+Selatan",
              rsvpEnabled: true,
            },
            {
              id: "resepsi-rt2",
              title: "Resepsi Courtyard",
              dateISO: "2027-05-22",
              dayName: "Sabtu",
              times: [{ label: "Sore", value: "16:30 – 19:30 WIB" }],
              venue: "Halaman Batu Villa Mediterania",
              address: "Jl. Ampera Raya No. 15, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Ampera+Jakarta+Selatan",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Kisah Pertemuan",
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Galeri Momen",
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "Dengan Penuh Syukur",
        },
      };
    }
    return section;
  });
  base.features = { ...base.features, photoBooth: true, floatingBar: true, lyricsRail: false };
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      wishesLabel: "Ucapan & Doa",
      giftLabel: "Tanda Kasih",
      accountNumberPrefix: "73004567",
    }),
    {
      familyNote: "Keluarga Besar Kusuma & Hakim",
      rsvpDeadline: "12 Mei 2027",
      giftAccountPrefix: "73004567",
    }
  );
}

function makeCoastalNavyDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Dina & Kevin Wedding";
  base.meta.description = "Undangan pernikahan Dina Kartika & Kevin Santoso.";
  base.template = { id: "coastal-navy", version: "1.0.0" };
  base.theme = {
    name: "navy",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "SAVE THE DATE",
    image: "/assets/wedding/coastal-navy/cover.webp",
    guestGreetingLabel: "Dear",
    openHint: "Tap to open invitation",
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Dina Kartika",
      fullName: "Dina Kartika",
      displayName: "Dina Kartika",
      shortName: "Dina",
      monogramInitial: "D",
      parents: ["Bp. Agus Kartika", "Ibu Linda Susanti"],
    },
    groom: {
      ...base.couple.groom,
      name: "Kevin Santoso",
      fullName: "Kevin Santoso",
      displayName: "Kevin Santoso",
      shortName: "Kevin",
      monogramInitial: "K",
      parents: ["Bp. Daniel Santoso", "Ibu Grace Tan"],
    },
    displayPair: "Dina & Kevin",
  };
  base.wedding = {
    date: "2027-07-10",
    displayDate: "10 Juli 2027",
    timezone: "Asia/Makassar",
  };
  base.features = { ...base.features, photoBooth: true, floatingBar: true, lyricsRail: false };
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      wishesLabel: "Ucapan & Doa",
      giftLabel: "Tanda Kasih",
      accountNumberPrefix: "74005678",
    }),
    {
      familyNote: "Keluarga Besar Kartika & Santoso",
      rsvpDeadline: "1 Juli 2027",
    }
  );
}

function makeClassicBurgundyDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Ratri & Mahendra Wedding";
  base.meta.description = "Undangan pernikahan Ratri Puspita & Mahendra Wijaya.";
  base.template = { id: "classic-burgundy", version: "2.0.0" };
  base.theme = {
    name: "burgundy",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "Dengan Memohon Rahmat",
    image: "/images/templates/balai-keraton/pendopo-arch.jpg",
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Buka Undangan",
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Ratri Puspita",
      fullName: "Ratri Puspita Sari",
      displayName: "Ratri Puspita",
      shortName: "Ratri",
      monogramInitial: "R",
      parents: ["Bp. Widodo", "Ibu Sulastri"],
    },
    groom: {
      ...base.couple.groom,
      name: "Mahendra Wijaya",
      fullName: "Mahendra Wijaya Kusuma",
      displayName: "Mahendra Wijaya",
      shortName: "Mahendra",
      monogramInitial: "M",
      parents: ["Bp. Dharma Wijaya", "Ibu Endang"],
    },
    displayPair: "Ratri & Mahendra",
  };
  base.wedding = {
    date: "2027-08-29",
    displayDate: "29 Agustus 2027",
    timezone: "Asia/Jakarta",
  };
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      wishesLabel: "Ucapan & Doa",
      giftLabel: "Tanda Kasih",
      accountNumberPrefix: "75006789",
    }),
    {
      familyNote: "Beserta keluarga besar",
      rsvpDeadline: "19 Agustus 2027",
      giftAccountPrefix: "75006789",
    }
  );
}

function makeClassicSignatureDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Sekar & Damar Wedding";
  base.meta.description = "Undangan pernikahan Sekarayu Larasati & Damar Kusuma.";
  base.template = { id: "classic-signature", version: "2.0.0" };
  base.theme = {
    name: "gold",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "THE WEDDING OF",
    image: "/images/templates/classic-signature-v2/atelier-still.jpg",
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Ketuk segel untuk membuka",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Sekarayu Larasati",
      fullName: "Sekarayu Larasati",
      displayName: "Sekarayu",
      shortName: "Sekar",
      monogramInitial: "S",
      parents: ["Bp. Bambang Wijaya", "Ibu Endah Permata"],
    },
    groom: {
      ...base.couple.groom,
      name: "Damar Kusuma",
      fullName: "Damar Kusuma Putra",
      displayName: "Damar",
      shortName: "Damar",
      monogramInitial: "D",
      parents: ["Bp. Hartono Kusuma", "Ibu Sri Wahyuni"],
    },
    displayPair: "Sekar & Damar",
  };
  base.wedding = {
    date: "2027-09-12",
    displayDate: "12 September 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          items: section.props.items.map((item) => ({
            ...item,
            dateISO: "2027-09-12",
            dayName: "Minggu",
          })),
        },
      };
    }
    if (section.type === "rsvp") {
      return {
        ...section,
        props: {
          ...section.props,
          deadline: "2 September 2027",
          mainEventDayName: "Minggu",
        },
      };
    }
    if (section.type === "digital_gift") {
      return {
        ...section,
        props: {
          ...section.props,
          methods: [
            {
              id: "bca-groom",
              owner: "groom" as const,
              type: "bank" as const,
              label: "Bank Central Asia (BCA)",
              accountNumber: "0000000001",
              accountHolder: "Damar Kusuma Putra",
            },
            {
              id: "mandiri-bride",
              owner: "bride" as const,
              type: "bank" as const,
              label: "Bank Mandiri",
              accountNumber: "0000000002",
              accountHolder: "Sekarayu Larasati",
            },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          signatureHeading: "Sekar & Damar",
        },
      };
    }
    return section;
  });
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(parseInvitationDocument(base), {
      wishesLabel: "Ucapan & Doa",
      giftLabel: "Tanda Kasih",
      accountNumberPrefix: "76007890",
    }),
    {
      familyNote: "Beserta keluarga besar",
      rsvpDeadline: "2 September 2027",
    }
  );
}

function makeTheHeritageDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Arini & Pratama Wedding";
  base.meta.description = "Undangan pernikahan Arini Kusuma Dewi & Pratama Wijaya.";
  base.template = { id: "the-heritage", version: "1.0.0" };
  base.theme = {
    name: "ivory",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "UNDANGAN PERNIKAHAN",
    image: "/assets/wedding/classic-burgundy/cover.webp",
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Ketuk tombol di atas untuk membuka surat undangan",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Arini Kusuma Dewi",
      fullName: "Arini Kusuma Dewi",
      displayName: "Arini",
      shortName: "Arini",
      monogramInitial: "A",
      roleLabel: "Mempelai Wanita",
      parents: ["Bapak Hadi Kusuma", "Ibu Ratih Permatasari"],
    },
    groom: {
      ...base.couple.groom,
      name: "Pratama Wijaya",
      fullName: "Pratama Wijaya",
      displayName: "Pratama",
      shortName: "Pratama",
      monogramInitial: "P",
      roleLabel: "Mempelai Pria",
      parents: ["Bapak Santoso Wijaya", "Ibu Sri Wahyuni"],
    },
    displayPair: "Arini & Pratama",
  };
  base.wedding = {
    date: "2027-06-12",
    displayDate: "12 Juni 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          items: [
            {
              id: "akad-heritage",
              title: "Akad Nikah",
              dateISO: "2027-06-12",
              dayName: "Sabtu",
              times: [{ label: "Sesi Pagi", value: "08:00 – 10:00 WIB" }],
              venue: "Pendopo Agung Sasono Utomo",
              address: "Jl. Taman Mini Raya, Jakarta Timur",
              mapsUrl: "https://maps.google.com/?q=Jakarta+Timur",
              rsvpEnabled: true,
            },
            {
              id: "resepsi-heritage",
              title: "Resepsi Keluarga",
              dateISO: "2027-06-12",
              dayName: "Sabtu",
              times: [{ label: "Jamuan Siang", value: "11:30 – 14:30 WIB" }],
              venue: "Paviliun Heritage Menteng",
              address: "Jl. Diponegoro No. 12, Menteng, Jakarta Pusat",
              mapsUrl: "https://maps.google.com/?q=Menteng+Jakarta+Pusat",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          signatureHeading: "Arini & Pratama",
          familyNote: "Keluarga Besar Kusuma & Wijaya",
        },
      };
    }
    return section;
  });
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      accountNumberPrefix: "61004500",
    }),
    {
      familyNote: "Keluarga Besar Kusuma & Wijaya",
    }
  );
}

function makeTheMagazineDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Sasha & Adrian — Wedding Issue";
  base.meta.description = "Edisi pernikahan editorial Sasha Kirana & Adrian Mahendra.";
  base.template = { id: "the-magazine", version: "1.0.0" };
  base.theme = {
    name: "ivory",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "WEDDING ISSUE",
    image: "/assets/wedding/the-magazine/cover.webp",
    guestGreetingLabel: "Prepared For",
    openHint: "Open to read the full edition",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Sasha Kirana Putri",
      fullName: "Sasha Kirana Putri",
      displayName: "Sasha",
      shortName: "Sasha",
      monogramInitial: "S",
      roleLabel: "Bride",
      parents: ["Bp. Darmawan Putra", "Ibu Melati Sari"],
    },
    groom: {
      ...base.couple.groom,
      name: "Adrian Mahendra",
      fullName: "Adrian Mahendra",
      displayName: "Adrian",
      shortName: "Adrian",
      monogramInitial: "A",
      roleLabel: "Groom",
      parents: ["Bp. Gunawan Mahendra", "Ibu Lina Kartika"],
    },
    displayPair: "Sasha & Adrian",
  };
  base.wedding = {
    date: "2027-09-18",
    displayDate: "18 September 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          items: [
            {
              id: "vows-mag",
              title: "Ceremony",
              dateISO: "2027-09-18",
              dayName: "Sabtu",
              times: [{ label: "Morning", value: "09:00 – 10:30 WIB" }],
              venue: "Galeri Nasional — Ruang Kaca",
              address: "Jl. Medan Merdeka Timur No. 14, Jakarta Pusat",
              mapsUrl: "https://maps.google.com/?q=Galeri+Nasional+Jakarta",
              rsvpEnabled: true,
            },
            {
              id: "dinner-mag",
              title: "Evening Reception",
              dateISO: "2027-09-18",
              dayName: "Sabtu",
              times: [{ label: "Dinner", value: "18:30 – 21:30 WIB" }],
              venue: "The Dharmawangsa Courtyard",
              address: "Jl. Brawijaya Raya No. 26, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Dharmawangsa+Jakarta",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Visual Essay",
          items: [
            { id: "m1", src: "/assets/wedding/the-magazine/gallery-01.webp", alt: "Lead spread portrait", aspect: "wide" },
            { id: "m2", src: "/assets/wedding/the-magazine/gallery-02.webp", alt: "Companion frame", aspect: "tall" },
            { id: "m3", src: "/assets/wedding/the-magazine/gallery-03.webp", alt: "Afternoon study", aspect: "square" },
            { id: "m4", src: "/assets/wedding/the-magazine/gallery-04.webp", alt: "Evening portrait", aspect: "tall" },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "Colophon",
          signatureHeading: "Sasha & Adrian",
          familyNote: "Keluarga Besar Putra & Mahendra",
        },
      };
    }
    return section;
  });
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      accountNumberPrefix: "92007700",
    }),
    {
      familyNote: "Keluarga Besar Putra & Mahendra",
    }
  );
}

function makeTheGardenDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Arumi & Raka — Herbarium Pernikahan";
  base.meta.description = "Undangan pernikahan botani herbarium Arumi Larasati & Raka Pratama.";
  base.template = { id: "the-garden", version: "1.0.0" };
  base.theme = {
    name: "forest",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "HERBARIUM UNDANGAN",
    image: "/assets/wedding/the-garden/cover.webp",
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Ketuk untuk membuka lembaran undangan",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Arumi Larasati",
      fullName: "Arumi Larasati Putri",
      displayName: "Arumi",
      shortName: "Arumi",
      monogramInitial: "A",
      roleLabel: "Mempelai Wanita",
      parents: ["Bp. Hendro Larasati", "Ibu Retno Wulandari"],
    },
    groom: {
      ...base.couple.groom,
      name: "Raka Pratama",
      fullName: "Raka Pratama Wijaya",
      displayName: "Raka",
      shortName: "Raka",
      monogramInitial: "R",
      roleLabel: "Mempelai Pria",
      parents: ["Bp. Bambang Pratama", "Ibu Sinta Dewi"],
    },
    displayPair: "Arumi & Raka",
  };
  base.wedding = {
    date: "2027-10-16",
    displayDate: "16 Oktober 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          items: [
            {
              id: "akad-garden",
              title: "Akad Nikah",
              dateISO: "2027-10-16",
              dayName: "Sabtu",
              times: [{ label: "Pagi", value: "08:30 – 10:00 WIB" }],
              venue: "Rumah Kaca Kebun Raya Bogor",
              address: "Jl. Ir. H. Juanda No. 13, Paledang, Bogor Tengah",
              mapsUrl: "https://maps.google.com/?q=Kebun+Raya+Bogor",
              rsvpEnabled: true,
            },
            {
              id: "resepsi-garden",
              title: "Jamuan Taman",
              dateISO: "2027-10-16",
              dayName: "Sabtu",
              times: [{ label: "Siang", value: "11:00 – 14:30 WIB" }],
              venue: "Paviliun Taman Dedari",
              address: "Jl. Padjajaran Indah No. 28, Bogor Timur",
              mapsUrl: "https://maps.google.com/?q=Bogor",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Galeri Kenangan",
          items: [
            { id: "gd1", src: "/assets/wedding/the-garden/gallery-01.webp", alt: "Potret di taman", aspect: "tall" },
            { id: "gd2", src: "/assets/wedding/the-garden/gallery-02.webp", alt: "Langkah bersama", aspect: "square" },
            { id: "gd3", src: "/assets/wedding/the-garden/gallery-03.webp", alt: "Cahaya sore", aspect: "tall" },
            { id: "gd4", src: "/assets/wedding/the-garden/gallery-04.webp", alt: "Halaman kebun", aspect: "wide" },
            { id: "gd5", src: "/assets/wedding/the-garden/gallery-05.webp", alt: "Senja tenang", aspect: "square" },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "Terima Kasih",
          signatureHeading: "Arumi & Raka",
          familyNote: "Keluarga Besar Larasati & Pratama",
        },
      };
    }
    return section;
  });
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      accountNumberPrefix: "84003300",
    }),
    {
      familyNote: "Keluarga Besar Larasati & Pratama",
    }
  );
}

function makeTheRivieraDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Clarissa & Matteo — Edizione Amalfi";
  base.meta.description = "Undangan pernikahan destinasi pesisir Clarissa Putri & Matteo Bellini.";
  base.template = { id: "the-riviera", version: "1.0.0" };
  base.theme = {
    name: "sapphire",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "EDIZIONE AMALFI",
    image: "/assets/wedding/the-riviera/cover.webp",
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Ketuk untuk membuka kartu perjalanan kami",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Clarissa Aurelia",
      fullName: "Clarissa Aurelia Hartono",
      displayName: "Clarissa",
      shortName: "Clarissa",
      monogramInitial: "C",
      roleLabel: "Mempelai Wanita",
      parents: ["Bp. Gunawan Hartono", "Ibu Marlina Kusuma"],
    },
    groom: {
      ...base.couple.groom,
      name: "Matteo Bellini",
      fullName: "Matteo Lorenzo Bellini",
      displayName: "Matteo",
      shortName: "Matteo",
      monogramInitial: "M",
      roleLabel: "Mempelai Pria",
      parents: ["Sig. Marco Bellini", "Sig.ra Elena Rossi"],
    },
    displayPair: "Clarissa & Matteo",
  };
  base.wedding = {
    date: "2027-09-18",
    displayDate: "18 September 2027",
    timezone: "Asia/Makassar",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "quote") {
      return {
        ...section,
        props: {
          ...section.props,
          text: "Amare non è guardarsi l’un l’altro, ma guardare insieme verso lo stesso orizzonte.",
          translation: "Cinta bukan hanya saling memandang, melainkan bersama menatap cakrawala yang sama di tepi laut.",
          reference: "Filosofi Pesisir Mediterania",
        },
      };
    }
    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Diario di Viaggio",
          items: [
            {
              id: "rv-s1",
              date: "Musim Panas 2024",
              title: "Pertemuan di Teras Positano",
              description: "Secangkir espresso pagi dan obrolan tentang arsitektur tebing laut mengawali persahabatan hangat kami.",
            },
            {
              id: "rv-s2",
              date: "Oktober 2025",
              title: "Senja Panjang di Uluwatu",
              description: "Di hadapan samudra biru yang membentang, kami sepakat menuliskan bab perjalanan hidup bersama.",
            },
          ],
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Itinerari Acara",
          items: [
            {
              id: "ceremony-riviera",
              title: "Pemberkatan Tepi Tebing",
              dateISO: "2027-09-18",
              dayName: "Sabtu",
              times: [{ label: "Sore", value: "16:00 – 17:30 WITA" }],
              venue: "Kapel Terazza Azzurra, Pecatu",
              address: "Jl. Pantai Karang Cliffside No. 18, Uluwatu, Bali",
              mapsUrl: "https://maps.google.com/?q=Uluwatu+Bali",
              rsvpEnabled: true,
            },
            {
              id: "dinner-riviera",
              title: "Jamuan Malam Mediterania",
              dateISO: "2027-09-18",
              dayName: "Sabtu",
              times: [{ label: "Malam", value: "18:30 – 22:00 WITA" }],
              venue: "Villa Limonaia Courtyard",
              address: "Jl. Goa Lempeh Teras Barat No. 9, Pecatu, Bali",
              mapsUrl: "https://maps.google.com/?q=Pecatu+Bali",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Galeri Pesisir",
          items: [
            { id: "rv1", src: "/assets/wedding/the-riviera/gallery-01.webp", alt: "Cahaya pagi pesisir", aspect: "wide" },
            { id: "rv2", src: "/assets/wedding/the-riviera/gallery-02.webp", alt: "Langkah di beranda batu", aspect: "tall" },
            { id: "rv3", src: "/assets/wedding/the-riviera/gallery-03.webp", alt: "Musim panas berdua", aspect: "tall" },
            { id: "rv4", src: "/assets/wedding/the-riviera/gallery-04.webp", alt: "Teras lemon sore", aspect: "tall" },
            { id: "rv5", src: "/assets/wedding/the-riviera/gallery-05.webp", alt: "Senja Mediterania", aspect: "square" },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "Arrivederci con Amore",
          signatureHeading: "Clarissa & Matteo",
          familyNote: "Keluarga Besar Hartono & Bellini",
        },
      };
    }
    return section;
  });
  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      accountNumberPrefix: "88005500",
    }),
    {
      familyNote: "Keluarga Besar Hartono & Bellini",
    }
  );
}

function makeTheLetterDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Elena & Adrian — Surat Cinta";
  base.meta.description = "Undangan pernikahan korespondensi romantis Elena Maharani & Adrian Kusuma.";
  base.template = { id: "the-letter", version: "1.0.0" };
  base.theme = {
    name: "rose-gold",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "SURAT UNDANGAN PRIBADI",
    image: "/assets/wedding/the-letter/cover.webp",
    guestGreetingLabel: "Kepada Yth.",
    openHint: "Ketuk segel lilin untuk membuka amplop",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Elena Maharani",
      fullName: "Elena Maharani Puspita",
      displayName: "Elena",
      shortName: "Elena",
      monogramInitial: "E",
      roleLabel: "Mempelai Wanita",
      parents: ["Bp. Hendrawan Puspita", "Ibu Ratna Wijaya"],
    },
    groom: {
      ...base.couple.groom,
      name: "Adrian Kusuma",
      fullName: "Adrian Pratama Kusuma",
      displayName: "Adrian",
      shortName: "Adrian",
      monogramInitial: "A",
      roleLabel: "Mempelai Pria",
      parents: ["Bp. Budi Kusuma", "Ibu Kartika Sari"],
    },
    displayPair: "Elena & Adrian",
  };
  base.wedding = {
    date: "2027-11-14",
    displayDate: "14 November 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "quote") {
      return {
        ...section,
        props: {
          ...section.props,
          text: "Apa pun yang membentuk jiwa kita, jiwa kita berdua tercipta dari hal yang sama.",
          translation: "Setiap surat yang kutulis selalu bermuara pada namamu dan rumah yang akan kita bangun bersama.",
          reference: "Catatan Korespondensi",
        },
      };
    }
    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Himpunan Surat Kami",
          items: [
            {
              id: "lt-s1",
              date: "Oktober 2023",
              title: "Surat Pertama di Toko Buku",
              description: "Sebuah catatan kecil yang terselip di halaman buku puisi mempertemukan dua pembaca yang tidak pernah menyangka akan berbagi kisah panjang.",
            },
            {
              id: "lt-s2",
              date: "Mei 2025",
              title: "Sore Hujan & Secangkir Teh",
              description: "Di meja pojok kafe tua, kami bercerita hingga lampu kota menyala dan menyadari bahwa pulang selalu berarti berada di sisi satu sama lain.",
            },
            {
              id: "lt-s3",
              date: "Februari 2026",
              title: "Sebuah Amplop Bersegel Lilin",
              description: "Di bawah cahaya lilin hangat, satu pertanyaan sederhana diakhiri dengan senyum dan janji untuk menulis bab kehidupan berikutnya bersama.",
            },
          ],
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Jadwal Pertemuan",
          items: [
            {
              id: "akad-letter",
              title: "Akad Nikah",
              dateISO: "2027-11-14",
              dayName: "Minggu",
              times: [{ label: "Pagi", value: "08:30 – 10:00 WIB" }],
              venue: "Paviliun Taman Menteng",
              address: "Jl. Teuku Umar No. 28, Menteng, Jakarta Pusat",
              mapsUrl: "https://maps.google.com/?q=Menteng+Jakarta+Pusat",
              rsvpEnabled: true,
            },
            {
              id: "resepsi-letter",
              title: "Jamuan Intim",
              dateISO: "2027-11-14",
              dayName: "Minggu",
              times: [{ label: "Siang", value: "11:30 – 15:00 WIB" }],
              venue: "Rumah Kaca Botanical Hall",
              address: "Jl. Taman Sunda Kelapa No. 12, Jakarta Pusat",
              mapsUrl: "https://maps.google.com/?q=Taman+Sunda+Kelapa+Jakarta",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Scrapbook Kenangan",
          items: [
            { id: "lt1", src: "/assets/wedding/the-letter/gallery-01.webp", alt: "Sore hangat berdua", aspect: "wide" },
            { id: "lt2", src: "/assets/wedding/the-letter/gallery-02.webp", alt: "Langkah pertama", aspect: "tall" },
            { id: "lt3", src: "/assets/wedding/the-letter/gallery-03.webp", alt: "Tawa di balik tirai", aspect: "tall" },
            { id: "lt4", src: "/assets/wedding/the-letter/gallery-04.webp", alt: "Cahaya jendela pagi", aspect: "tall" },
            { id: "lt5", src: "/assets/wedding/the-letter/gallery-05.webp", alt: "Janji yang terjaga", aspect: "square" },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "Dengan cinta,",
          signatureHeading: "Elena & Adrian",
          familyNote: "Keluarga Besar Puspita & Kusuma",
        },
      };
    }
    return section;
  });

  // Ensure Catch the Love mini-game section is enabled and visible right before closing
  const hasGame = base.sections.some((s) => s.type === "catch_the_love");
  if (hasGame) {
    base.sections = base.sections.map((s) =>
      s.type === "catch_the_love" ? { ...s, visible: true } : s
    );
  } else {
    const closingIdx = base.sections.findIndex((s) => s.type === "closing");
    const gameSection = {
      id: "game-letter",
      type: "catch_the_love" as const,
      visible: true,
      props: {},
    };
    if (closingIdx >= 0) {
      base.sections.splice(closingIdx, 0, gameSection);
    } else {
      base.sections.push(gameSection);
    }
  }

  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      accountNumberPrefix: "89004400",
    }),
    {
      familyNote: "Keluarga Besar Puspita & Kusuma",
    }
  );
}

function makeTheAtelierDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Sora & Kian — The Atelier";
  base.meta.description = "Undangan pernikahan seni kontemporer Sora Renata & Kian Baskara.";
  base.template = { id: "the-atelier", version: "1.0.0" };
  base.theme = {
    name: "ivory",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "PAMERAN PERNIKAHAN",
    image: "/assets/wedding/the-atelier/cover.webp",
    guestGreetingLabel: "Kepada Yth.",
    openHint: "Masuk untuk melihat katalog acara & cerita kami",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Sora Renata",
      fullName: "Sora Renata Halim",
      displayName: "Sora",
      shortName: "Sora",
      monogramInitial: "S",
      roleLabel: "Mempelai Wanita",
      parents: ["Bp. Arya Halim", "Ibu Maya Lestari"],
    },
    groom: {
      ...base.couple.groom,
      name: "Kian Baskara",
      fullName: "Kian Baskara Putra",
      displayName: "Kian",
      shortName: "Kian",
      monogramInitial: "K",
      roleLabel: "Mempelai Pria",
      parents: ["Bp. Danu Baskara", "Ibu Ratih Wibowo"],
    },
    displayPair: "Sora & Kian",
  };
  base.wedding = {
    date: "2027-12-11",
    displayDate: "11 Desember 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "quote") {
      return {
        ...section,
        props: {
          ...section.props,
          text: "Setiap pertemuan yang tulus membentuk ruang baru tempat dua dunia saling memahami.",
          translation: "Kami merayakan pernikahan bukan sekadar seremoni, melainkan pameran kecil tentang perjalanan yang kami bangun bersama.",
          reference: "Manifesto · 2027",
        },
      };
    }
    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Jejak Perjalanan",
          items: [
            {
              id: "at-s1",
              date: "Januari 2024",
              title: "Ruang 01 — Pembukaan Pameran",
              description: "Berawal dari diskusi arsitektur dan seni grafis di sebuah galeri kecil di Bandung, obrolan sederhana berubah menjadi langkah bersama.",
            },
            {
              id: "at-s2",
              date: "Agustus 2025",
              title: "Ruang 02 — Studio Bersama",
              description: "Kami belajar melihat keindahan di balik ketidaksempurnaan, menjaga ritme kerja dan tawa dalam satu ruang yang hangat.",
            },
            {
              id: "at-s3",
              date: "April 2026",
              title: "Ruang 03 — Janji Baru",
              description: "Di penghujung musim hujan, kami memilih mengikat komitmen untuk merayakan setiap bab hidup mendatang berdua.",
            },
          ],
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Program Acara",
          items: [
            {
              id: "akad-atelier",
              title: "Akad Nikah",
              dateISO: "2027-12-11",
              dayName: "Sabtu",
              times: [{ label: "Pagi", value: "09:00 – 10:30 WIB" }],
              venue: "Galeri Salihara — Ruang Teater",
              address: "Jl. Salihara No. 16, Pasar Minggu, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Komunitas+Salihara+Jakarta",
              rsvpEnabled: true,
            },
            {
              id: "resepsi-atelier",
              title: "Resepsi Malam",
              dateISO: "2027-12-11",
              dayName: "Sabtu",
              times: [{ label: "Malam", value: "18:30 – 21:30 WIB" }],
              venue: "Selasar Pavilion Kemang",
              address: "Jl. Kemang Selatan Raya No. 88, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Kemang+Jakarta+Selatan",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Galeri Visual",
          items: [
            { id: "at1", src: "/assets/wedding/the-atelier/gallery-01.webp", alt: "Potret utama pameran", aspect: "wide" },
            { id: "at2", src: "/assets/wedding/the-atelier/gallery-02.webp", alt: "Studi cahaya sore", aspect: "tall" },
            { id: "at3", src: "/assets/wedding/the-atelier/gallery-03.webp", alt: "Komposisi arsitektur", aspect: "tall" },
            { id: "at4", src: "/assets/wedding/the-atelier/gallery-04.webp", alt: "Perspektif tenang", aspect: "square" },
            { id: "at5", src: "/assets/wedding/the-atelier/gallery-05.webp", alt: "Senja di halaman", aspect: "tall" },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "Penutup Pameran",
          signatureHeading: "Sora & Kian",
          familyNote: "Keluarga Besar Halim & Baskara",
        },
      };
    }
    return section;
  });

  const hasGame = base.sections.some((s) => s.type === "catch_the_love");
  if (hasGame) {
    base.sections = base.sections.map((s) =>
      s.type === "catch_the_love" ? { ...s, visible: true } : s
    );
  } else {
    const closingIdx = base.sections.findIndex((s) => s.type === "closing");
    const gameSection = {
      id: "game-atelier",
      type: "catch_the_love" as const,
      visible: true,
      props: {},
    };
    if (closingIdx >= 0) {
      base.sections.splice(closingIdx, 0, gameSection);
    } else {
      base.sections.push(gameSection);
    }
  }

  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      accountNumberPrefix: "89506600",
    }),
    {
      familyNote: "Keluarga Besar Halim & Baskara",
    }
  );
}

function makeTheNoirDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Freya & Julian — The Noir";
  base.meta.description = "Undangan pernikahan sinematik gelap Freya Larasati & Julian Mahendra.";
  base.template = { id: "the-noir", version: "1.0.0" };
  base.theme = {
    name: "charcoal",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "A WEDDING FILM",
    image: "/assets/wedding/the-noir/cover.webp",
    guestGreetingLabel: "Undangan Khusus Kepada",
    openHint: "Ketuk untuk memulai pemutaran",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Freya Larasati",
      fullName: "Freya Larasati Wijaya",
      displayName: "Freya",
      shortName: "Freya",
      monogramInitial: "F",
      roleLabel: "Mempelai Wanita",
      parents: ["Bp. Darmadi Wijaya", "Ibu Karina Santoso"],
    },
    groom: {
      ...base.couple.groom,
      name: "Julian Mahendra",
      fullName: "Julian Mahendra Putra",
      displayName: "Julian",
      shortName: "Julian",
      monogramInitial: "J",
      roleLabel: "Mempelai Pria",
      parents: ["Bp. Surya Mahendra", "Ibu Melati Kusuma"],
    },
    displayPair: "Freya & Julian",
  };
  base.wedding = {
    date: "2027-12-11",
    displayDate: "11 Desember 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "quote") {
      return {
        ...section,
        props: {
          ...section.props,
          text: "Di antara bayang dan cahaya, kita memilih berjalan beriringan sebagai satu cerita yang tak pernah usai.",
          translation: "Setiap detik bersamamu terasa seperti adegan terbaik yang ingin selalu kami putar ulang.",
          reference: "Prologue · Chapter One",
        },
      };
    }
    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Sinopsis Kisah",
          subtitle: "Tiga babak singkat yang menuntun langkah kami menuju satu panggung.",
          items: [
            {
              id: "nr-s1",
              date: "November 2023",
              title: "Adegan Pertama di Ruang Putar",
              description: "Sebuah pemutaran film klasik di sudut Menteng mempertemukan kami pada diskusi panjang selepas kredit akhir turun.",
            },
            {
              id: "nr-s2",
              date: "Agustus 2025",
              title: "Malam Panjang di Bandung",
              description: "Hujan turun pelan di balik jendela kaca, dan di sanalah kami sadar bahwa rumah selalu terasa seperti tawa di meja yang sama.",
            },
            {
              id: "nr-s3",
              date: "Mei 2026",
              title: "Janji Sebelum Tirai Dibuka",
              description: "Dengan doa kedua keluarga, kami memulai babak baru untuk saling menjaga di setiap cahaya maupun senyap.",
            },
          ],
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Jadwal Pemutaran",
          items: [
            {
              id: "akad-noir",
              title: "Akad Nikah",
              dateISO: "2027-12-11",
              dayName: "Sabtu",
              times: [{ label: "Sore", value: "16:00 – 17:30 WIB" }],
              venue: "The Glasshouse Pavilion, Dharmawangsa",
              address: "Jl. Brawijaya Raya No. 26, Kebayoran Baru, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Dharmawangsa+Jakarta+Selatan",
              rsvpEnabled: true,
            },
            {
              id: "resepsi-noir",
              title: "Resepsi Malam",
              dateISO: "2027-12-11",
              dayName: "Sabtu",
              times: [{ label: "Malam", value: "19:00 – 22:00 WIB" }],
              venue: "Velvet Ballroom, Hotel Senopati Heritage",
              address: "Jl. Senopati No. 41, Kebayoran Baru, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Senopati+Jakarta+Selatan",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Arsip Frame",
          items: [
            { id: "nr1", src: "/assets/wedding/the-noir/gallery-01.webp", alt: "Sorot cahaya senja", aspect: "wide" },
            { id: "nr2", src: "/assets/wedding/the-noir/gallery-02.webp", alt: "Jeda tenang berdua", aspect: "tall" },
            { id: "nr3", src: "/assets/wedding/the-noir/gallery-03.webp", alt: "Koridor sore", aspect: "tall" },
            { id: "nr4", src: "/assets/wedding/the-noir/gallery-04.webp", alt: "Siluet hangat", aspect: "square" },
            { id: "nr5", src: "/assets/wedding/the-noir/gallery-05.webp", alt: "Penutup senja", aspect: "wide" },
          ],
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "End Credits",
          signatureHeading: "Freya & Julian",
          familyNote: "Keluarga Besar Wijaya & Mahendra",
        },
      };
    }
    return section;
  });

  const hasGame = base.sections.some((s) => s.type === "catch_the_love");
  if (hasGame) {
    base.sections = base.sections.map((s) =>
      s.type === "catch_the_love" ? { ...s, visible: true } : s
    );
  } else {
    const closingIdx = base.sections.findIndex((s) => s.type === "closing");
    const gameSection = {
      id: "game-noir",
      type: "catch_the_love" as const,
      visible: true,
      props: {},
    };
    if (closingIdx >= 0) {
      base.sections.splice(closingIdx, 0, gameSection);
    } else {
      base.sections.push(gameSection);
    }
  }

  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      accountNumberPrefix: "89907700",
    }),
    {
      familyNote: "Keluarga Besar Wijaya & Mahendra",
    }
  );
}

function makeTheCelebrationDocument(): InvitationDocumentV1 {
  const base = structuredClone(nadiaDimasDocument);
  base.meta.title = "Klara & Bagas — The Celebration";
  base.meta.description = "Undangan pernikahan penuh energi dan warna dari Klara Anindya & Bagas Pramudita.";
  base.template = { id: "the-celebration", version: "1.0.0" };
  base.theme = {
    name: "ivory",
    allowGuestThemeSwitch: false,
  };
  base.cover = {
    label: "THE BIG CELEBRATION",
    image: "/assets/wedding/the-celebration/cover.webp",
    guestGreetingLabel: "Special Pass Untuk",
    openHint: "Sobek tiket untuk masuk",
    layoutVariant: "asymmetric",
    showCornerFrame: true,
    showFlourish: true,
    showMonogram: true,
  };
  base.couple = {
    bride: {
      ...base.couple.bride,
      name: "Klara Anindya",
      fullName: "Klara Anindya Kusuma",
      displayName: "Klara",
      shortName: "Klara",
      monogramInitial: "K",
      roleLabel: "The Bride",
      parents: ["Bp. Hendro Kusuma", "Ibu Maya Purnama"],
    },
    groom: {
      ...base.couple.groom,
      name: "Bagas Pramudita",
      fullName: "Bagas Pramudita Rahardjo",
      displayName: "Bagas",
      shortName: "Bagas",
      monogramInitial: "B",
      roleLabel: "The Groom",
      parents: ["Bp. Wira Rahardjo", "Ibu Sinta Dewi"],
    },
    displayPair: "Klara & Bagas",
  };
  base.wedding = {
    date: "2027-11-14",
    displayDate: "14 November 2027",
    timezone: "Asia/Jakarta",
  };
  base.sections = base.sections.map((section) => {
    if (section.type === "quote") {
      return {
        ...section,
        props: {
          ...section.props,
          text: "Akhirnya kami resmi jadi tim seumur hidup—dan rasanya sayang kalau tidak dirayakan bareng orang-orang paling seru di hidup kami!",
          translation: "Siapkan senyum terbaik, sepatu paling nyaman, dan semangat pesta penuh dari pagi sampai malam.",
          reference: "Party Manifesto · Edisi 01",
        },
      };
    }
    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "The Timeline",
          subtitle: "Cerita singkat dari satu obrolan random sampai hari paling ditunggu tahun ini.",
          items: [
            {
              id: "cb-s1",
              date: "Maret 2022",
              title: "Ketemu di Antrean Kopi",
              description: "Sama-sama memesan iced oat latte terakhir di sudut Kemang, lalu malah lanjut ngobrol sampai kedai tutup.",
            },
            {
              id: "cb-s2",
              date: "Oktober 2024",
              title: "Road Trip Pertama & Lagu Patah",
              description: "Nyasar dua jam menuju Bandung, tapi tawa sepanjang jalan justru bikin yakin kalau bareng selalu jadi petualangan seru.",
            },
            {
              id: "cb-s3",
              date: "April 2026",
              title: "Lamaran Penuh Confetti",
              description: "Di hadapan kedua keluarga, kami resmi sepakat memulai babak baru yang penuh rencana gila, hangat, dan tulus.",
            },
          ],
        },
      };
    }
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "The Party Lineup",
          items: [
            {
              id: "akad-celebration",
              title: "Akad & Janji Suci",
              dateISO: "2027-11-14",
              dayName: "Minggu",
              times: [{ label: "Pagi", value: "09:00 – 10:30 WIB" }],
              venue: "Studio Taman Kemang",
              address: "Jl. Kemang Raya No. 78, Mampang Prapatan, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Kemang+Raya+Jakarta+Selatan",
              rsvpEnabled: true,
            },
            {
              id: "resepsi-celebration",
              title: "Lunch & Garden Party",
              dateISO: "2027-11-14",
              dayName: "Minggu",
              times: [{ label: "Siang", value: "12:00 – 15:30 WIB" }],
              venue: "The Pavilion Terrace",
              address: "Jl. Ampera Raya No. 19, Cilandak, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Ampera+Raya+Jakarta+Selatan",
              rsvpEnabled: true,
            },
            {
              id: "afterparty-celebration",
              title: "After Party & Toast",
              dateISO: "2027-11-14",
              dayName: "Minggu",
              times: [{ label: "Sore", value: "16:30 – 19:00 WIB" }],
              venue: "Courtyard Rooftop Stage",
              address: "Jl. Ampera Raya No. 19 (Lantai Atas), Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Ampera+Raya+Jakarta+Selatan",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "The Good Times",
          items: [
            { id: "cb1", src: "/assets/wedding/the-celebration/gallery-01.webp", alt: "Tawa hangat berdua", aspect: "wide" },
            { id: "cb2", src: "/assets/wedding/the-celebration/gallery-02.webp", alt: "Potret santai sore", aspect: "tall" },
            { id: "cb3", src: "/assets/wedding/the-celebration/gallery-03.webp", alt: "Langkah seru bersama", aspect: "tall" },
            { id: "cb4", src: "/assets/wedding/the-celebration/gallery-04.webp", alt: "Sore penuh warna", aspect: "square" },
            { id: "cb5", src: "/assets/wedding/the-celebration/gallery-05.webp", alt: "Cerita favorit kami", aspect: "wide" },
          ],
        },
      };
    }
    if (section.type === "rsvp") {
      return {
        ...section,
        props: {
          ...section.props,
          deadlineNote: "Mohon konfirmasi kehadiran sebelum 1 November 2027",
          subtitle: "Mohon konfirmasi kehadiran sebelum 1 November 2027",
          mainEventTitle: "Akad & Garden Party",
          mainEventDateISO: "2027-11-14",
          mainEventDayName: "Minggu",
        },
      };
    }
    if (section.type === "closing") {
      return {
        ...section,
        props: {
          ...section.props,
          eyebrow: "See You at the Party!",
          signatureHeading: "Klara & Bagas",
          familyNote: "Keluarga Besar Kusuma & Rahardjo",
        },
      };
    }
    return section;
  });

  const hasGame = base.sections.some((s) => s.type === "catch_the_love");
  if (hasGame) {
    base.sections = base.sections.map((s) =>
      s.type === "catch_the_love" ? { ...s, visible: true } : s
    );
  } else {
    const closingIdx = base.sections.findIndex((s) => s.type === "closing");
    const gameSection = {
      id: "game-celebration",
      type: "catch_the_love" as const,
      visible: true,
      props: {},
    };
    if (closingIdx >= 0) {
      base.sections.splice(closingIdx, 0, gameSection);
    } else {
      base.sections.push(gameSection);
    }
  }

  return syncTemplateDemoMetadata(
    ensureCoreTemplateSections(base, {
      accountNumberPrefix: "89908800",
    }),
    {
      familyNote: "Keluarga Besar Kusuma & Rahardjo",
    }
  );
}

export const TEMPLATE_CATALOG: readonly TemplateCatalogItem[] = [
  {
    key: "botanical-sage",
    slug: "botanical-sage",
    label: "Botanical Sage",
    tagline: "Pavilion kaca botani & batu kapur",
    description:
      "Edisi Pavilion Botanik bergaya konservatori rumah kaca modern: bingkai kaca garis kuningan halus, kontras batu kapur sage muda dan cemara gelap, diptych mempelai simetris, serta jadwal pavilion.",
    category: "botanical",
    tier: "free",
    theme: "sage",
    previewImage: "/images/templates/thumb-botanical-sage.jpg?v=20261230",
    highlights: ["Pavilion Konservatori", "RSVP, Ucapan & Hadiah", "12 Bagian Lengkap"],
    document: makeBotanicalSageCatalogDocument(),
  },
  {
    key: "editorial-gold",
    slug: "editorial-gold",
    label: "Editorial Gold",
    tagline: "Klasik hangat & lengkap",
    description: "Desain editorial penuh dengan kutipan pembuka, kisah cinta, countdown, RSVP, ucapan, dan tanda kasih.",
    category: "editorial",
    tier: "free",
    theme: "gold",
    previewImage: "/images/templates/thumb-editorial-gold.jpg?v=20261230",
    highlights: ["Tema Gold", "12 Bagian Lengkap", "PhotoBooth & Tanda Kasih"],
    document: makeEditorialGoldCatalogDocument(),
  },
  {
    key: "minimal-ivory",
    slug: "minimal-ivory",
    label: "Minimal Ivory",
    tagline: "Bersih & modern kontemporer",
    description: "Nuansa gading hangat dengan tipografi tegas dan jarak antarbagian yang lapang.",
    category: "minimal",
    tier: "free",
    theme: "ivory",
    previewImage: "/images/templates/thumb-minimal-ivory.jpg?v=20261230",
    highlights: ["Tema Ivory", "Tipografi Lapang", "RSVP, Ucapan & Hadiah"],
    document: makeMinimalIvoryDocument(),
  },
  {
    key: "rose-terracotta",
    slug: "rose-terracotta",
    label: "Rose Terracotta",
    tagline: "Romansa villa Mediterania & lengkung terakota",
    description:
      "Edisi Romansa Mediterania berarsitektur lengkung batu travertine, ranting zaitun & mawar dusty rose, pita ubin terakota hangat, serta tipografi EB Garamond dan Lora.",
    category: "editorial",
    tier: "free",
    theme: "terracotta",
    previewImage: "/images/templates/thumb-rose-terracotta.jpg?v=20261230",
    highlights: ["Lengkung Courtyard", "Ranting Zaitun & Ubin", "12 Bagian Lengkap"],
    document: makeRoseTerracottaDocument(),
  },
  {
    key: "coastal-navy",
    slug: "coastal-navy",
    label: "Coastal Navy",
    tagline: "Formal malam & elegan",
    description: "Kombinasi biru laut dalam dan kertas pucat yang cocok untuk resepsi malam atau pesta formal.",
    category: "classic",
    tier: "free",
    theme: "navy",
    previewImage: "/images/templates/thumb-coastal-navy.jpg?v=20261230",
    highlights: ["Tema Navy", "Acara & Peta", "PhotoBooth Aktif"],
    document: makeCoastalNavyDocument(),
  },
  {
    key: "classic-burgundy",
    slug: "classic-burgundy",
    label: "Balai Keraton",
    tagline: "Pendopo burgundy & sogan emas",
    description: "Edisi seremonial Nusantara terinspirasi aula pendopo keraton: gapura gunungan simetris, perpaduan sutra burgundy gelap dan kertas tulang hangat, diptych mempelai vertikal, serta buku besar prosesi.",
    category: "classic",
    tier: "free",
    theme: "burgundy",
    previewImage: "/images/templates/thumb-classic-burgundy.jpg?v=20261230",
    highlights: ["Pendopo & Gunungan", "Buku Besar Prosesi", "12 Bagian Lengkap"],
    document: makeClassicBurgundyDocument(),
  },
  {
    key: "classic-signature",
    slug: "classic-signature",
    label: "Classic Signature",
    tagline: "Seni monogram terukir & kertas katun",
    description:
      "Edisi kedua Classic Signature bergaya rumah mode stationery couture: monogram guilloché terukir presisi, tipografi Bodoni Moda & Source Serif 4, kertas katun hangat gading, tinta hitam pekat, serta program acara lipat formal.",
    category: "classic",
    tier: "free",
    theme: "gold",
    previewImage: "/images/templates/thumb-classic-signature.jpg?v=20261230",
    highlights: ["Monogram Guilloché GSAP", "Bodoni Moda & Source Serif 4", "Buku Program Terukir"],
    document: makeClassicSignatureDocument(),
  },
  {
    key: "the-heritage",
    slug: "the-heritage",
    label: "The Heritage",
    tagline: "Stationery ukiran klasik & kertas katun",
    description:
      "Pilot desain klasik ornamental: sampul pelat cetak murni tanpa foto penuh, sudut acanthus scrollwork, monogram rangkaian daun salam, potret cameo oval, kartu balas RSVP formal, dan album passe-partout.",
    category: "classic",
    tier: "free",
    theme: "ivory",
    previewImage: "/images/templates/thumb-the-heritage.jpg?v=20261230",
    highlights: ["Ukiran Tembaga Asli", "Cinzel & Libre Baskerville", "Cameo Oval & Album Mat"],
    document: makeTheHeritageDocument(),
  },
  {
    key: "the-magazine",
    slug: "the-magazine",
    label: "The Magazine",
    tagline: "Majalah editorial & tipografi besar",
    description:
      "Pilot desain editorial eksperimental: sampul majalah bermasthead Bodoni Moda, spread dua halaman profil mempelai, direktori jadwal broadsheet, galeri spread 12 kolom, dan sampul belakang kolofon hitam.",
    category: "editorial",
    tier: "free",
    theme: "ivory",
    previewImage: "/images/templates/thumb-the-magazine.jpg?v=20261230",
    highlights: ["Masthead Bodoni Moda", "Spread Editorial 12 Kolom", "Back Cover Kolofon"],
    document: makeTheMagazineDocument(),
  },
  {
    key: "the-garden",
    slug: "the-garden",
    label: "The Garden",
    tagline: "Herbarium botani & ilustrasi cat air",
    description:
      "Pilot desain botani herbarium: kertas vellum berserat alami, ilustrasi ranting zaitun & pakis cat air transparan, lengkung asimetris, tipografi Fraunces & IBM Plex Mono, galeri contact sheet, amplop benih, dan cap tinta penutup.",
    category: "botanical",
    tier: "free",
    theme: "forest",
    previewImage: "/images/templates/thumb-the-garden.jpg?v=20261230",
    highlights: ["Ilustrasi Herbarium Cat Air", "Fraunces & Source Serif 4", "Contact Sheet & Amplop Benih"],
    document: makeTheGardenDocument(),
  },
  {
    key: "the-riviera",
    slug: "the-riviera",
    label: "The Riviera",
    tagline: "Musim panas pesisir Amalfi, cerah & penuh kisah",
    description:
      "Desain pernikahan destinasi Mediterania: sampul kartu pos Amalfi berbingkai cap prangko, ilustrasi lemon Sorrento & ubin keramik majolica, tipografi Italiana, itinerari perjalanan, serta penutup panorama tebing laut.",
    category: "editorial",
    tier: "free",
    theme: "sapphire",
    previewImage: "/images/templates/thumb-the-riviera.jpg?v=20261230",
    highlights: ["Ilustrasi Amalfi & Lemon", "Ubin Majolica & Italiana", "Itinerari & Kartu Pos Ucapan"],
    document: makeTheRivieraDocument(),
  },
  {
    key: "the-letter",
    slug: "the-letter",
    label: "The Letter",
    tagline: "Surat cinta personal bersegel lilin & kenangan intim",
    description:
      "Pengalaman korespondensi romantis ala stationery Prancis: sampul amplop 3D bersegel lilin interaktif, perangko & cap pos, bab surat kisah cinta, kolase polaroid bertape, kartu balas RSVP, serta tanda tangan pena.",
    category: "classic",
    tier: "free",
    theme: "rose-gold",
    previewImage: "/images/templates/thumb-the-letter.jpg?v=20261230",
    highlights: ["Amplop 3D & Segel Lilin", "Gilda Display & La Belle Aurore", "Scrapbook Polaroid & RSVP"],
    document: makeTheLetterDocument(),
  },
  {
    key: "the-atelier",
    slug: "the-atelier",
    label: "The Atelier",
    tagline: "Pameran seni kontemporer & tipografi avant-garde",
    description:
      "Undangan pernikahan sebagai karya pameran seni kontemporer: sampul poster galeri dengan tipografi monumental Syne, aksen pigmen ultramarine, patung plester brutalist, potongan foto geometris, dan program acara bergaya katalog.",
    category: "editorial",
    tier: "free",
    theme: "ivory",
    previewImage: "/images/templates/thumb-the-atelier.jpg?v=20261230",
    highlights: ["Poster Pameran Ultramarine", "Syne & Antonio Condensed", "Kolase Geometris & Katalog"],
    document: makeTheAtelierDocument(),
  },
  {
    key: "the-noir",
    slug: "the-noir",
    label: "The Noir",
    tagline: "Sinematik gelap romantis dengan bingkai film 35mm",
    description:
      "Undangan pernikahan bergaya film romantis gelap: latar obsidian dan arang beludru, aksen oxblood burgundy dan perak hangat, pendar cahaya 35mm, tipografi panggung Instrument Serif & Oswald, babak kisah ACT I–III, serta galeri potongan still film.",
    category: "editorial",
    tier: "free",
    theme: "charcoal",
    previewImage: "/images/templates/thumb-the-noir.jpg?v=20261230",
    highlights: ["Poster Film & Pendar 35mm", "Instrument Serif & Oswald", "Babak ACT I–III & End Credits"],
    document: makeTheNoirDocument(),
  },
  {
    key: "the-celebration",
    slug: "the-celebration",
    label: "The Celebration",
    tagline: "Poster pesta kontemporer yang seru, hangat & penuh ekspresi",
    description:
      "Undangan pernikahan bergaya poster pesta & stationery pop kontemporer: kertas buttercream risograph, aksen tangerine coral & marigold, ilustrasi pesta orisinal, tiket acara berporforasi, tipografi ekspresif Unbounded & Chivo, serta board ucapan penuh warna.",
    category: "editorial",
    tier: "free",
    theme: "ivory",
    previewImage: "/images/templates/thumb-the-celebration.jpg?v=20261230",
    highlights: ["Poster Pesta & Tiket Acara", "Unbounded, Chivo & Space Mono", "Ilustrasi Risograph Orisinal"],
    document: makeTheCelebrationDocument(),
  },
] as const;

export const TEMPLATE_KEYS = TEMPLATE_CATALOG.map((t) => t.key) as [
  StarterTemplateKey,
  ...StarterTemplateKey[],
];

const TEMPLATE_CATALOG_BY_SLUG = new Map<string, TemplateCatalogItem>(
  TEMPLATE_CATALOG.map((item) => [item.slug, item])
);

export function getTemplateCatalogItem(slug: string): TemplateCatalogItem | null {
  return TEMPLATE_CATALOG_BY_SLUG.get(slug.trim().toLowerCase()) ?? null;
}
