"use client";

import type { ReactNode } from "react";
import { Couple } from "@/src/components/Couple";
import { Quote } from "@/src/components/Quote";
import { EventDetails } from "@/src/components/EventDetails";
import { Countdown } from "@/src/components/Countdown";
import { ImageBreak } from "@/src/components/ImageBreak";
import { Story } from "@/src/components/Story";
import { Gallery } from "@/src/components/Gallery";
import { RSVP } from "@/src/components/RSVP";
import { Wishes } from "@/src/components/Wishes";
import { CatchTheLove } from "@/src/components/CatchTheLove";
import { DigitalGift } from "@/src/components/DigitalGift";
import { Closing } from "@/src/components/Closing";
import {
  CustomSection,
  type CustomSectionEditorProps,
} from "@/src/components/CustomSection";
import { getCoupleMonogram, getPersonShortName } from "./derive";
import type {
  InvitationDocumentV1,
  InvitationSection,
  InvitationSectionType,
} from "./schema";

import type { TemplateComponentOverrides } from "@/src/templates/types";
import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";

export interface SectionRenderContext {
  document: InvitationDocumentV1;
  guestName?: string;
  renderMode?: InvitationRenderMode;
  templateOverrides?: TemplateComponentOverrides;
  editorCanvas?: CustomSectionEditorProps;
}

export interface SectionDefinition<T extends InvitationSectionType = InvitationSectionType> {
  type: T;
  label: string;
  description: string;
  defaultVisible: boolean;
  supportsGuestContext: boolean;
  render: (
    section: Extract<InvitationSection, { type: T }>,
    context: SectionRenderContext
  ) => ReactNode;
}

type ComponentRegistryMap = {
  [K in InvitationSectionType]: SectionDefinition<K>;
};

/**
 * Shared Component Registry binding each canonical `InvitationDocumentV1` section
 * type to its props-driven React component and metadata.
 * Reused identically by templates, `/i/[slug]`, and future visual editor canvases.
 */
export const COMPONENT_REGISTRY: ComponentRegistryMap = {
  couple: {
    type: "couple",
    label: "Mempelai",
    description: "Profil kedua mempelai beserta nama orang tua dan tautan sosial.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { document, templateOverrides }) => {
      const CoupleComp = templateOverrides?.couple ?? Couple;
      return (
        <CoupleComp
          sectionLabel={section.props.sectionLabel}
          layoutVariant={section.props.layoutVariant}
          bride={document.couple.bride}
          groom={document.couple.groom}
        />
      );
    },
  },
  quote: {
    type: "quote",
    label: "Kutipan",
    description: "Ayat atau kutipan pembuka dengan terjemahan dan sumber.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { templateOverrides }) => {
      const QuoteComp = templateOverrides?.quote ?? Quote;
      return (
        <QuoteComp
          text={section.props.text}
          translation={section.props.translation}
          reference={section.props.reference}
          dir={section.props.dir}
          lang={section.props.lang}
          backdropImage={section.props.backdropImage ?? ""}
          backdropPosition={section.props.backdropPosition}
          backdropStyle={section.props.backdropStyle}
        />
      );
    },
  },
  events: {
    type: "events",
    label: "Detail Acara",
    description: "Tanggal, waktu, lokasi, tautan peta, dan opsi kalender.",
    defaultVisible: true,
    supportsGuestContext: true,
    render: (section, { templateOverrides }) => {
      const EventsComp = templateOverrides?.events ?? EventDetails;
      return (
        <EventsComp
          sectionLabel={section.props.sectionLabel}
          layoutVariant={section.props.layoutVariant}
          items={section.props.items}
          enableGuestExtraEvents={section.props.enableGuestExtraEvents}
          calendarHref={section.props.calendarHref}
        />
      );
    },
  },
  countdown: {
    type: "countdown",
    label: "Hitung Mundur",
    description: "Penghitung waktu otomatis menuju hari pernikahan sesuai zona waktu.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { document, templateOverrides }) => {
      const CountdownComp = templateOverrides?.countdown ?? Countdown;
      return (
        <CountdownComp
          dateISO={document.wedding.date}
          displayDate={document.wedding.displayDate}
          timezone={document.wedding.timezone}
          pastMessage={section.props.pastMessage}
        />
      );
    },
  },
  image_break: {
    type: "image_break",
    label: "Jeda Foto",
    description: "Foto layar penuh sebagai jeda visual antar bagian.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { templateOverrides }) => {
      const ImageBreakComp = templateOverrides?.imageBreak ?? ImageBreak;
      return (
        <ImageBreakComp
          image={section.props.image}
          caption={section.props.caption}
          mediaStyle={section.props.mediaStyle}
        />
      );
    },
  },
  story: {
    type: "story",
    label: "Kisah Kami",
    description: "Linimasa perjalanan hubungan pasangan.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { templateOverrides }) => {
      const StoryComp = templateOverrides?.story ?? Story;
      return (
        <StoryComp
          sectionLabel={section.props.sectionLabel}
          layoutVariant={section.props.layoutVariant}
          subtitle={section.props.subtitle}
          backdropImage={section.props.backdropImage ?? ""}
          backdropPosition={section.props.backdropPosition}
          backdropStyle={section.props.backdropStyle}
          items={section.props.items}
        />
      );
    },
  },
  gallery: {
    type: "gallery",
    label: "Galeri",
    description: "Kumpulan foto pasangan dengan lightbox interaktif.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { templateOverrides }) => {
      const GalleryComp = templateOverrides?.gallery ?? Gallery;
      return (
        <GalleryComp
          sectionLabel={section.props.sectionLabel}
          layoutVariant={section.props.layoutVariant}
          items={section.props.items}
        />
      );
    },
  },
  rsvp: {
    type: "rsvp",
    label: "RSVP",
    description: "Formulir konfirmasi kehadiran tamu.",
    defaultVisible: true,
    supportsGuestContext: true,
    render: (section, { document, guestName, templateOverrides }) => {
      const RSVPComp = templateOverrides?.rsvp ?? RSVP;
      return (
        <RSVPComp
          guestName={guestName}
          sectionLabel={section.props.sectionLabel}
          subtitle={section.props.deadlineNote}
          mainEventTitle={section.props.mainEventTitle}
          mainEventDateISO={document.wedding.date}
          mainEventDayName={section.props.mainEventDayName}
          enableGuestExtraEvents={section.props.enableGuestExtraEvents}
        />
      );
    },
  },
  wishes: {
    type: "wishes",
    label: "Ucapan & Doa",
    description: "Dinding ucapan dan formulir kirim doa dari tamu.",
    defaultVisible: true,
    supportsGuestContext: true,
    render: (section, { guestName, templateOverrides }) => {
      const WishesComp = templateOverrides?.wishes ?? Wishes;
      return (
        <WishesComp
          guestName={guestName}
          sectionLabel={section.props.sectionLabel}
        />
      );
    },
  },
  catch_the_love: {
    type: "catch_the_love",
    label: "Catch the Love",
    description: "Permainan mini interaktif untuk tamu undangan.",
    defaultVisible: true,
    supportsGuestContext: true,
    render: (_section, { document, guestName }) => {
      const normalized = guestName && guestName !== "Tamu" ? guestName : undefined;
      return (
        <CatchTheLove
          guestName={normalized}
          templateId={document.template?.id}
        />
      );
    },
  },
  digital_gift: {
    type: "digital_gift",
    label: "Tanda Kasih",
    description: "Informasi rekening bank dan e-wallet yang dapat disalin.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { document, templateOverrides }) => {
      const DigitalGiftComp = templateOverrides?.digitalGift ?? DigitalGift;
      return (
        <DigitalGiftComp
          sectionLabel={section.props.sectionLabel}
          note={section.props.note}
          revealedSubtitle={section.props.revealedSubtitle}
          brideLabel={getPersonShortName(document.couple.bride)}
          groomLabel={getPersonShortName(document.couple.groom)}
          methods={section.props.methods}
        />
      );
    },
  },
  closing: {
    type: "closing",
    label: "Penutup",
    description: "Ucapan terima kasih, monogram, dan nama pasangan.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { document, templateOverrides }) => {
      const ClosingComp = templateOverrides?.closing ?? Closing;
      return (
        <ClosingComp
          eyebrow={section.props.eyebrow}
          message={section.props.message}
          signatureHeading={section.props.signatureHeading}
          familyNote={section.props.familyNote}
          monogram={getCoupleMonogram(document.couple.bride, document.couple.groom)}
        />
      );
    },
  },
  custom: {
    type: "custom",
    label: "Bagian Kustom",
    description:
      "Kanvas bebas untuk menyusun teks, foto, tombol, garis, bentuk, ikon, dan ornamen.",
    defaultVisible: true,
    supportsGuestContext: false,
    render: (section, { editorCanvas }) => (
      <CustomSection
        sectionId={section.id}
        sectionLabel={section.props.sectionLabel}
        layoutMode={section.props.layoutMode}
        columns={section.props.columns}
        gap={section.props.gap}
        alignItems={section.props.alignItems}
        elements={section.props.elements}
        editorProps={editorCanvas}
      />
    ),
  },
};

export const REGISTERED_SECTION_TYPES = Object.keys(
  COMPONENT_REGISTRY
) as InvitationSectionType[];

export function hasSectionDefinition(type: string): type is InvitationSectionType {
  return Object.prototype.hasOwnProperty.call(COMPONENT_REGISTRY, type);
}

export function getSectionDefinition<T extends InvitationSectionType>(
  type: T
): SectionDefinition<T> {
  return COMPONENT_REGISTRY[type];
}

export function renderRegisteredSection(
  section: InvitationSection,
  context: SectionRenderContext
): ReactNode {
  const definition = COMPONENT_REGISTRY[section.type] as SectionDefinition<typeof section.type>;
  return definition.render(section, context);
}
