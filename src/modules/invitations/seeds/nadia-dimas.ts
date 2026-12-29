import { parseInvitationDocument, type InvitationDocumentV1 } from "../schema";

/**
 * Independent second invitation document verifying multi-couple rendering through
 * the shared DocumentRenderer and ComponentRegistry without touching any
 * couple-specific source code.
 * Uses only verified existing files under `/public/`.
 */
export const nadiaDimasDocument: InvitationDocumentV1 = parseInvitationDocument({
  schemaVersion: 1,
  template: {
    id: "botanical-sage",
    version: "1.0.0",
  },
  meta: {
    title: "Nadia & Dimas Wedding",
    description: "Undangan pernikahan Nadia Putri Larasati dan Dimas Arya Pratama.",
    locale: "id-ID",
  },
  theme: {
    name: "sage",
    allowGuestThemeSwitch: false,
    fonts: {
      display: "Cormorant Garamond",
      body: "DM Sans",
    },
  },
  cover: {
    label: "THE CELEBRATION OF",
    image: "/assets/wedding/botanical-sage/hero.webp",
    guestGreetingLabel: "Kepada Yth.",
    openHint: "",
  },
  couple: {
    bride: {
      name: "Nadia Putri Larasati",
      fullName: "Nadia Putri Larasati",
      displayName: "Nadia Larasati",
      shortName: "Nadia",
      monogramInitial: "N",
      roleLabel: "Bride",
      parentLabel: "Putri dari",
      parents: ["Bp. Hendra Wijaya", "Ibu Ratna Sari"],
      photo: "/assets/wedding/botanical-sage/portrait-bride.webp",
    },
    groom: {
      name: "Dimas Arya Pratama",
      fullName: "Dimas Arya Pratama",
      displayName: "Dimas Pratama",
      shortName: "Dimas",
      monogramInitial: "D",
      roleLabel: "Groom",
      parentLabel: "Putra dari",
      parents: ["Bp. Bambang Santoso", "Ibu Dewi Lestari"],
      photo: "/assets/wedding/botanical-sage/portrait-groom.webp",
    },
    displayPair: "Nadia & Dimas",
  },
  wedding: {
    date: "2027-02-14",
    displayDate: "14 Februari 2027",
    timezone: "Asia/Jakarta",
  },
  features: {
    photoBooth: false,
    floatingBar: true,
    lyricsRail: false,
  },
  audio: {
    src: "/audio/wedding.mp3",
  },
  maker: {
    name: "KalaNikah",
  },
  sections: [
    {
      id: "quote-intro",
      type: "quote",
      visible: true,
      props: {
        text: "Two souls with but a single thought, two hearts that beat as one.",
        translation:
          "Dua jiwa yang saling bertaut, melangkah bersama dalam kasih dan restu keluarga.",
        reference: "John Keats",
        dir: "ltr",
        lang: "en",
        backdropImage: "/assets/wedding/botanical-sage/moment-wide.webp",
        backdropPosition: "center",
      },
    },
    {
      id: "couple-nd",
      type: "couple",
      visible: true,
      props: {
        sectionLabel: "The Couple",
      },
    },
    {
      id: "countdown-nd",
      type: "countdown",
      visible: true,
      props: {
        pastMessage: "Terima kasih telah menjadi bagian dari hari bahagia kami.",
      },
    },
    {
      id: "events-nd",
      type: "events",
      visible: true,
      props: {
        sectionLabel: "Jadwal Acara",
        enableGuestExtraEvents: false,
        items: [
          {
            id: "ceremony",
            title: "Pemberkatan & Resepsi",
            dateISO: "2027-02-14",
            dayName: "Minggu",
            times: [
              { label: "Pemberkatan", value: "09:00 WIB" },
              { label: "Resepsi", value: "12:00 – 15:00 WIB" },
            ],
            venue: "Gedung Serbaguna Taman Anggrek",
            address: "Jl. Senopati No. 18, Kebayoran Baru, Jakarta Selatan",
            mapsUrl: "https://maps.google.com/?q=Senopati+Jakarta+Selatan",
            rsvpEnabled: true,
          },
        ],
      },
    },
    {
      id: "story-nd",
      type: "story",
      visible: true,
      props: {
        sectionLabel: "Our Story",
        subtitle: "Perjalanan singkat menuju hari bahagia",
        backdropImage: "/images/templates/botanical-sage-v2/conservatory-courtyard.jpg",
        items: [
          {
            id: "meet",
            title: "Pertemuan Pertama",
            date: "2022",
            description: "Berkenalan melalui komunitas fotografi di Yogyakarta.",
          },
          {
            id: "engage",
            title: "Pertunangan",
            date: "2026",
            description: "Mengikat janji bersama keluarga besar di Jakarta.",
          },
        ],
      },
    },
    {
      id: "gallery-nd",
      type: "gallery",
      visible: true,
      props: {
        sectionLabel: "Moments",
        items: [
          { id: "g1", src: "/assets/wedding/botanical-sage/portrait-closeup.webp", alt: "Nadia & Dimas 1", aspect: "tall" },
          { id: "g2", src: "/assets/wedding/botanical-sage/detail-square.webp", alt: "Nadia & Dimas 2", aspect: "square" },
          { id: "g3", src: "/images/templates/botanical-sage-v2/conservatory-courtyard.jpg", alt: "Nadia & Dimas 3", aspect: "tall" },
        ],
      },
    },
    {
      id: "rsvp-nd",
      type: "rsvp",
      visible: true,
      props: {
        sectionLabel: "RSVP",
        deadlineNote: "Mohon konfirmasi kehadiran sebelum 1 Februari 2027",
        mainEventTitle: "Pemberkatan & Resepsi",
        mainEventDayName: "Minggu",
        enableGuestExtraEvents: false,
      },
    },
    {
      id: "closing-nd",
      type: "closing",
      visible: true,
      props: {
        eyebrow: "With love",
        message: "Kehadiran serta doa restu Anda merupakan kebahagiaan terbesar bagi kami.",
        signatureHeading: "Nadia & Dimas",
        familyNote: "Keluarga Besar Wijaya & Santoso",
      },
    },
  ],
});
