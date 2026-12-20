import {
  validateInvitationDocument,
  type InvitationDocumentV1,
  type InvitationSection,
  type InvitationSectionType,
} from "@/src/modules/invitations/schema";

const MAX_SECTIONS = 30;

export function generateUniqueSectionId(
  sections: readonly InvitationSection[],
  prefix: string
): string {
  const existing = new Set(sections.map((s) => s.id));
  const cleanPrefix = prefix.replace(/[^a-z0-9_-]/gi, "-") || "section";
  let index = 1;
  while (existing.has(`${cleanPrefix}-${index}`)) {
    index++;
  }
  return `${cleanPrefix}-${index}`;
}

export function createDefaultSection(
  type: InvitationSectionType,
  doc: InvitationDocumentV1
): InvitationSection {
  const id = generateUniqueSectionId(doc.sections, type);

  switch (type) {
    case "couple":
      return { id, type: "couple", visible: true, props: { sectionLabel: "Mempelai" } };
    case "quote":
      return {
        id,
        type: "quote",
        visible: true,
        props: {
          text: "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup agar kamu merasa tenteram bersamanya.",
          translation: "QS. Ar-Rum: 21",
          reference: "QS. Ar-Rum: 21",
          dir: "ltr",
          lang: "id",
        },
      };
    case "events":
      return {
        id,
        type: "events",
        visible: true,
        props: {
          sectionLabel: "Jadwal Acara",
          enableGuestExtraEvents: false,
          items: [
            {
              id: `ev-${Date.now()}`,
              title: "Akad & Resepsi",
              dateISO: doc.wedding.date,
              dayName: "Minggu",
              times: [{ label: "Resepsi", value: "10:00 – 14:00 WIB" }],
              venue: "Gedung Serbaguna",
              address: "Jakarta Selatan",
              mapsUrl: "https://maps.google.com",
              rsvpEnabled: true,
            },
          ],
        },
      };
    case "countdown":
      return {
        id,
        type: "countdown",
        visible: true,
        props: { pastMessage: "Hari bahagia kami telah tiba." },
      };
    case "image_break":
      return {
        id,
        type: "image_break",
        visible: true,
        props: {
          image: "/images/gallery-1.jpg",
          caption: doc.couple.displayPair,
        },
      };
    case "story":
      return {
        id,
        type: "story",
        visible: true,
        props: {
          sectionLabel: "Kisah Kami",
          subtitle: "Perjalanan menuju hari bahagia",
          items: [
            {
              id: "story-1",
              title: "Pertemuan Pertama",
              date: "2023",
              description: "Awal mula cerita kami dimulai.",
            },
          ],
        },
      };
    case "gallery":
      return {
        id,
        type: "gallery",
        visible: true,
        props: {
          sectionLabel: "Galeri",
          items: [
            { id: "g1", src: "/images/gallery-0.jpg", alt: doc.couple.displayPair, aspect: "tall" },
            { id: "g2", src: "/images/gallery-2.jpg", alt: doc.couple.displayPair, aspect: "square" },
          ],
        },
      };
    case "rsvp":
      return {
        id,
        type: "rsvp",
        visible: true,
        props: {
          sectionLabel: "Konfirmasi",
          deadlineNote: "Mohon konfirmasi kehadiran Anda.",
          mainEventTitle: "Akad & Resepsi",
          mainEventDayName: "Minggu",
          enableGuestExtraEvents: false,
        },
      };
    case "wishes":
      return { id, type: "wishes", visible: true, props: { sectionLabel: "Ucapan & Doa" } };
    case "catch_the_love":
      return { id, type: "catch_the_love", visible: true, props: {} };
    case "digital_gift":
      return {
        id,
        type: "digital_gift",
        visible: true,
        props: {
          sectionLabel: "Tanda Kasih",
          note: "Doa restu Anda merupakan karunia terindah bagi kami.",
          revealedSubtitle: "Jika berkenan berbagi kebahagiaan, berikut informasi rekening kami.",
          methods: [
            {
              id: "gift-1",
              owner: "bride",
              type: "bank",
              label: "BCA",
              accountNumber: "1234567890",
              accountHolder: doc.couple.bride.fullName,
            },
          ],
        },
      };
    case "closing":
      return {
        id,
        type: "closing",
        visible: true,
        props: {
          eyebrow: "Kami yang berbahagia",
          message: "Merupakan kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir.",
          signatureHeading: doc.couple.displayPair,
          familyNote: "Beserta keluarga besar",
        },
      };
  }
}

export function reorderDocumentSections(
  doc: InvitationDocumentV1,
  activeId: string,
  overId: string
): InvitationDocumentV1 {
  if (activeId === overId) return doc;
  const oldIndex = doc.sections.findIndex((s) => s.id === activeId);
  const newIndex = doc.sections.findIndex((s) => s.id === overId);
  if (oldIndex < 0 || newIndex < 0) return doc;

  const nextSections = [...doc.sections];
  const [moved] = nextSections.splice(oldIndex, 1);
  if (!moved) return doc;
  nextSections.splice(newIndex, 0, moved);

  return { ...doc, sections: nextSections };
}

export function moveDocumentSectionByOffset(
  doc: InvitationDocumentV1,
  sectionId: string,
  delta: -1 | 1
): InvitationDocumentV1 {
  const idx = doc.sections.findIndex((s) => s.id === sectionId);
  const targetIdx = idx + delta;
  if (idx < 0 || targetIdx < 0 || targetIdx >= doc.sections.length) return doc;
  const targetId = doc.sections[targetIdx]?.id;
  return targetId ? reorderDocumentSections(doc, sectionId, targetId) : doc;
}

export function toggleDocumentSectionVisibility(
  doc: InvitationDocumentV1,
  sectionId: string
): InvitationDocumentV1 {
  return {
    ...doc,
    sections: doc.sections.map((s) =>
      s.id === sectionId ? { ...s, visible: !s.visible } : s
    ),
  };
}

export function duplicateDocumentSection(
  doc: InvitationDocumentV1,
  sectionId: string
): { document: InvitationDocumentV1; createdId: string | null } {
  if (doc.sections.length >= MAX_SECTIONS) {
    return { document: doc, createdId: null };
  }
  const index = doc.sections.findIndex((s) => s.id === sectionId);
  if (index < 0) return { document: doc, createdId: null };

  const source = doc.sections[index]!;
  const newId = generateUniqueSectionId(doc.sections, source.type);
  const copy = {
    ...structuredClone(source),
    id: newId,
  } as InvitationSection;

  const nextSections = [...doc.sections];
  nextSections.splice(index + 1, 0, copy);

  const candidate = { ...doc, sections: nextSections };
  const valid = validateInvitationDocument(candidate);
  return valid.ok
    ? { document: valid.document, createdId: newId }
    : { document: doc, createdId: null };
}

export function deleteDocumentSection(
  doc: InvitationDocumentV1,
  sectionId: string
): InvitationDocumentV1 {
  if (doc.sections.length <= 1) return doc;
  const nextSections = doc.sections.filter((s) => s.id !== sectionId);
  if (nextSections.length === doc.sections.length || nextSections.length === 0) {
    return doc;
  }
  return { ...doc, sections: nextSections };
}

export function addDocumentSection(
  doc: InvitationDocumentV1,
  type: InvitationSectionType,
  afterSectionId?: string
): { document: InvitationDocumentV1; createdId: string | null } {
  if (doc.sections.length >= MAX_SECTIONS) {
    return { document: doc, createdId: null };
  }
  const created = createDefaultSection(type, doc);
  const nextSections = [...doc.sections];
  const afterIndex = afterSectionId
    ? nextSections.findIndex((s) => s.id === afterSectionId)
    : -1;

  if (afterIndex >= 0) {
    nextSections.splice(afterIndex + 1, 0, created);
  } else {
    nextSections.push(created);
  }

  const candidate = { ...doc, sections: nextSections };
  const valid = validateInvitationDocument(candidate);
  return valid.ok
    ? { document: valid.document, createdId: created.id }
    : { document: doc, createdId: null };
}
