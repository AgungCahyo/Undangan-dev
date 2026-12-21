import { invitation, fonts } from "@/src/data/invitation";
import { brideFirstName, brideNickname, groomFirstName } from "@/src/data/couple";
import { parseInvitationDocument, type InvitationDocumentV1 } from "../schema";

/**
 * Canonical seeded InvitationDocumentV1 for the production reference invitation
 * (Agung Cahyo Prasetyo & Ayu Cahya Tika).
 * Faithfully mirrors `src/data/invitation.ts` without modifying any copy or asset paths.
 */
export const agungTikaDocument: InvitationDocumentV1 = parseInvitationDocument({
  schemaVersion: 1,
  template: {
    id: "editorial-gold",
    version: "1.0.0",
  },
  meta: {
    title: invitation.meta.title,
    description: invitation.meta.description,
    url: invitation.meta.url,
    ogImage: invitation.meta.ogImage,
    locale: "id-ID",
  },
  theme: {
    name: "gold",
    allowGuestThemeSwitch: false,
    fonts: {
      display: fonts.display,
      body: fonts.body,
    },
  },
  cover: {
    label: invitation.cover.label,
    image: invitation.cover.image,
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Ketuk segel untuk membuka",
  },
  couple: {
    bride: {
      name: invitation.couple.bride.name,
      fullName: invitation.couple.bride.fullName,
      displayName: "Cahya Tika",
      shortName: brideNickname,
      monogramInitial: brideNickname.charAt(0).toUpperCase() || brideFirstName.charAt(0).toUpperCase(),
      roleLabel: "Mempelai Wanita",
      parentLabel: "Putri dari",
      parents: [...invitation.couple.bride.parents],
      photo: invitation.couple.bride.photo,
      socialLinks: {
        instagram: invitation.couple.bride.socialLinks.instagram,
      },
    },
    groom: {
      name: invitation.couple.groom.name,
      fullName: invitation.couple.groom.fullName,
      displayName: "Agung Cahyo",
      shortName: groomFirstName,
      monogramInitial: groomFirstName.charAt(0).toUpperCase(),
      roleLabel: "Mempelai Pria",
      parentLabel: "Putra dari",
      parents: [...invitation.couple.groom.parents],
      photo: invitation.couple.groom.photo,
      socialLinks: {
        instagram: invitation.couple.groom.socialLinks.instagram,
      },
    },
    displayPair: invitation.closing.couple,
  },
  wedding: {
    date: invitation.wedding.date,
    displayDate: invitation.wedding.displayDate,
    timezone: invitation.wedding.timezone,
  },
  features: {
    photoBooth: true,
    floatingBar: true,
    lyricsRail: true,
  },
  audio: {
    src: invitation.audio.src,
    lyricsSrc: invitation.audio.lyricsSrc,
  },
  maker: {
    name: invitation.maker.name,
    url: invitation.maker.url,
  },
  sections: [
    {
      id: "couple-main",
      type: "couple",
      visible: true,
      props: {
        sectionLabel: "Couple",
      },
    },
    {
      id: "quote-main",
      type: "quote",
      visible: true,
      props: {
        text: invitation.quote.quranic,
        translation: invitation.quote.quranicTranslation,
        reference: invitation.quote.quranicReference,
        dir: "rtl",
        lang: "ar",
        backdropImage: invitation.quoteImage.image,
        backdropPosition: "center 30%",
      },
    },
    {
      id: "events-main",
      type: "events",
      visible: true,
      props: {
        sectionLabel: "Acara",
        enableGuestExtraEvents: true,
        calendarHref: "/calendar.ics",
        items: [
          {
            id: "akad-resepsi",
            title: "Akad Nikah & Resepsi",
            dateISO: invitation.wedding.date,
            dayName: invitation.events.akad.dayName,
            times: [
              { label: "Akad Nikah", value: invitation.events.akad.time },
              { label: "Resepsi", value: invitation.events.reception.time },
            ],
            venue: invitation.events.akad.venue,
            address: invitation.events.akad.address,
            mapsUrl: invitation.events.akad.mapsUrl,
            rsvpEnabled: true,
          },
        ],
      },
    },
    {
      id: "countdown-main",
      type: "countdown",
      visible: true,
      props: {
        pastMessage: "Hari ini hari kami.",
      },
    },
    {
      id: "image-break-main",
      type: "image_break",
      visible: true,
      props: {
        image: invitation.breather.image,
        caption: invitation.breather.caption,
      },
    },
    {
      id: "story-main",
      type: "story",
      visible: true,
      props: {
        sectionLabel: "Kisah Kami",
        subtitle: "Jejak langkah perjalanan cinta yang membawa kami ke ikatan suci ini",
        backdropImage: invitation.storyImage.image,
        backdropPosition: "center 25%",
        items: invitation.story.map((item, idx) => ({
          id: `story-${idx + 1}`,
          title: item.title,
          date: item.date,
          description: item.description,
        })),
      },
    },
    {
      id: "gallery-main",
      type: "gallery",
      visible: true,
      props: {
        sectionLabel: "Galeri",
        items: invitation.gallery.map((item) => ({
          id: item.id,
          src: item.src,
          alt: item.alt,
          aspect: item.aspect,
        })),
      },
    },
    {
      id: "rsvp-main",
      type: "rsvp",
      visible: true,
      props: {
        sectionLabel: "Konfirmasi",
        deadline: invitation.rsvp.deadline,
        deadlineNote: invitation.rsvp.deadlineNote,
        mainEventTitle: "Akad Nikah & Resepsi",
        mainEventDayName: invitation.events.akad.dayName,
        waNumber: invitation.rsvp.waNumber,
        enableGuestExtraEvents: true,
      },
    },
    {
      id: "wishes-main",
      type: "wishes",
      visible: true,
      props: {
        sectionLabel: "Ucapan",
      },
    },
    {
      id: "game-main",
      type: "catch_the_love",
      visible: true,
      props: {},
    },
    {
      id: "gift-main",
      type: "digital_gift",
      visible: true,
      props: {
        sectionLabel: "Tanda Kasih",
        note: invitation.gift.note,
        revealedSubtitle: "Jika berkenan memberikan tanda kasih, berikut rekening kami.",
        methods: invitation.gift.methods.map((method) => ({
          id: method.id,
          owner: method.owner,
          type: method.type,
          label: method.label,
          accountNumber: method.accountNumber,
          accountHolder: method.accountHolder,
        })),
      },
    },
    {
      id: "closing-main",
      type: "closing",
      visible: true,
      props: {
        eyebrow: "Kami yang berbahagia",
        message: invitation.closing.message,
        signatureHeading: `${brideNickname} & ${groomFirstName}`,
        familyNote: "Beserta keluarga besar",
      },
    },
  ],
});
