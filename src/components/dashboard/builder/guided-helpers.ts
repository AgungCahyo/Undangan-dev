import type { EventItemData, GiftMethodData, StoryItemData } from "@/src/modules/invitations/schema";
import { formatIndonesianDayName } from "./builder-helpers";

export interface CoupleDisplayFormatOption {
  id: "bride-first" | "groom-first" | "bride-initial" | "groom-initial";
  label: string;
  preview: string;
}

function firstInitial(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0 && !p.includes("."));
  if (parts.length < 2) return "";
  return `${parts[1]!.charAt(0).toUpperCase()}.`;
}

export function buildCoupleDisplayFormatOptions(
  brideShort: string,
  brideFull: string,
  groomShort: string,
  groomFull: string
): CoupleDisplayFormatOption[] {
  const bShort = brideShort.trim() || brideFull.trim().split(/\s+/)[0] || "Rina";
  const gShort = groomShort.trim() || groomFull.trim().split(/\s+/)[0] || "Bagas";
  const bInit = firstInitial(brideFull);
  const gInit = firstInitial(groomFull);

  const options: CoupleDisplayFormatOption[] = [
    {
      id: "bride-first",
      label: "Wanita dulu",
      preview: `${bShort} & ${gShort}`,
    },
    {
      id: "groom-first",
      label: "Pria dulu",
      preview: `${gShort} & ${bShort}`,
    },
  ];

  if (bInit || gInit) {
    options.push({
      id: "bride-initial",
      label: "Pakai inisial keluarga",
      preview: `${bShort}${bInit ? ` ${bInit}` : ""} & ${gShort}${gInit ? ` ${gInit}` : ""}`,
    });
  } else {
    options.push({
      id: "groom-initial",
      label: "Lengkap tanpa gelar",
      preview: `${bShort} dan ${gShort}`,
    });
  }

  return options;
}

export const PARENT_LABEL_OPTIONS = {
  bride: [
    "Putri dari",
    "Putri pertama dari",
    "Putri kedua dari",
    "Putri ketiga dari",
    "Putri bungsu dari",
  ],
  groom: [
    "Putra dari",
    "Putra pertama dari",
    "Putra kedua dari",
    "Putra ketiga dari",
    "Putra bungsu dari",
  ],
} as const;

export interface EventPresetTemplate {
  id: "akad" | "pemberkatan" | "resepsi" | "lainnya";
  title: string;
  subtitle: string;
  defaultTitle: string;
  defaultTimeLabel: string;
  defaultTimeValue: string;
}

export const EVENT_PRESET_TEMPLATES: readonly EventPresetTemplate[] = [
  {
    id: "akad",
    title: "Akad Nikah",
    subtitle: "Prosesi ijab kabul pagi hari",
    defaultTitle: "Akad Nikah",
    defaultTimeLabel: "Akad",
    defaultTimeValue: "08:00 – 10:00 WIB",
  },
  {
    id: "pemberkatan",
    title: "Pemberkatan",
    subtitle: "Ibadah pemberkatan nikah",
    defaultTitle: "Pemberkatan",
    defaultTimeLabel: "Pemberkatan",
    defaultTimeValue: "09:00 – 11:00 WIB",
  },
  {
    id: "resepsi",
    title: "Resepsi",
    subtitle: "Ramah tamah & makan bersama",
    defaultTitle: "Resepsi",
    defaultTimeLabel: "Resepsi",
    defaultTimeValue: "11:00 – 14:00 WIB",
  },
  {
    id: "lainnya",
    title: "Acara Lainnya",
    subtitle: "Syukuran, ngunduh mantu, dsb.",
    defaultTitle: "Syukuran",
    defaultTimeLabel: "Acara",
    defaultTimeValue: "19:00 – 21:00 WIB",
  },
];

export const TIME_SLOT_PRESETS: readonly string[] = [
  "08:00 – 10:00 WIB",
  "09:00 – 11:00 WIB",
  "11:00 – 14:00 WIB",
  "15:30 – 18:00 WIB",
  "19:00 – 21:00 WIB",
];

export function createEventItemFromPreset(
  preset: EventPresetTemplate,
  weddingDateISO: string,
  uniqueSuffix: string
): EventItemData {
  return {
    id: `ev-${preset.id}-${uniqueSuffix}`,
    title: preset.defaultTitle,
    dateISO: weddingDateISO,
    dayName: formatIndonesianDayName(weddingDateISO),
    times: [
      {
        label: preset.defaultTimeLabel,
        value: preset.defaultTimeValue,
      },
    ],
    venue: "",
    address: "",
    mapsUrl: "",
    rsvpEnabled: true,
  };
}

export interface StoryMilestonePreset {
  id: string;
  title: string;
  description: string;
}

export const STORY_MILESTONE_PRESETS: readonly StoryMilestonePreset[] = [
  {
    id: "pertemuan",
    title: "Pertemuan Pertama",
    description:
      "Berawal dari perkenalan sederhana yang tak pernah kami duga akan membawa langkah sejauh ini.",
  },
  {
    id: "dekat",
    title: "Mulai Akrab",
    description:
      "Dari obrolan ringan yang semakin sering, kami mulai menemukan rasa nyaman satu sama lain.",
  },
  {
    id: "lamaran",
    title: "Lamaran",
    description:
      "Dengan restu kedua keluarga, kami memantapkan hati untuk melangkah ke jenjang yang lebih serius.",
  },
  {
    id: "pelaminan",
    title: "Menuju Hari Bahagia",
    description:
      "Kini kami siap memulai babak baru sebagai pasangan hidup dalam suka maupun duka.",
  },
];

export function createStoryItemFromPreset(
  preset: StoryMilestonePreset,
  uniqueSuffix: string
): StoryItemData {
  return {
    id: `story-${preset.id}-${uniqueSuffix}`,
    title: preset.title,
    date: "",
    description: preset.description,
  };
}

export interface GiftMethodPreset {
  label: string;
  type: "bank" | "ewallet";
}

export const GIFT_METHOD_PRESETS: readonly GiftMethodPreset[] = [
  { label: "BCA", type: "bank" },
  { label: "Mandiri", type: "bank" },
  { label: "BRI", type: "bank" },
  { label: "BNI", type: "bank" },
  { label: "BSI", type: "bank" },
  { label: "GoPay", type: "ewallet" },
  { label: "OVO", type: "ewallet" },
  { label: "DANA", type: "ewallet" },
];

export function createGiftMethodFromPreset(
  preset: GiftMethodPreset,
  defaultHolder: string,
  uniqueSuffix: string
): GiftMethodData {
  return {
    id: `gift-${preset.label.toLowerCase()}-${uniqueSuffix}`,
    owner: "bride",
    type: preset.type,
    label: preset.label,
    accountNumber: "",
    accountHolder: defaultHolder,
  };
}

export const RSVP_DEADLINE_PRESETS: readonly string[] = [
  "Mohon konfirmasi kehadiran paling lambat 7 hari sebelum acara.",
  "Mohon konfirmasi kehadiran paling lambat 14 hari sebelum acara.",
  "Konfirmasi kehadiran Anda sangat membantu persiapan acara kami.",
];
