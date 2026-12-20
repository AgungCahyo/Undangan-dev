import {
  validateInvitationDocument,
  type InvitationDocumentV1,
  type InvitationSection,
  type InvitationSectionType,
  type SectionStyleFields,
} from "@/src/modules/invitations/schema";
import type { EditorViewport } from "@/src/modules/invitations/styles";

const MAX_SECTIONS = 30;

function makeItemId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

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

/**
 * Produces a concise human-readable subtitle for a section so duplicate
 * section types are immediately distinguishable inside the Layers panel.
 */
export function getSectionDisplaySubtitle(section: InvitationSection): string | null {
  switch (section.type) {
    case "couple":
      return section.props.sectionLabel !== "Couple" ? section.props.sectionLabel : null;
    case "quote": {
      const ref = section.props.reference?.trim();
      if (ref) return ref;
      const snippet = section.props.translation.trim() || section.props.text.trim();
      return snippet.length > 34 ? `${snippet.slice(0, 34)}…` : snippet || null;
    }
    case "events":
      return `${section.props.items.length} acara · ${section.props.sectionLabel}`;
    case "countdown":
      return section.props.pastMessage.slice(0, 32) || null;
    case "image_break":
      return section.props.caption.trim() || "Foto tanpa keterangan";
    case "story":
      return `${section.props.items.length} momen · ${section.props.sectionLabel}`;
    case "gallery":
      return `${section.props.items.length} foto · ${section.props.sectionLabel}`;
    case "rsvp":
      return section.props.mainEventTitle || section.props.sectionLabel;
    case "wishes":
      return section.props.sectionLabel;
    case "catch_the_love":
      return "Mini game interaktif";
    case "digital_gift":
      return `${section.props.methods.length} metode · ${section.props.sectionLabel}`;
    case "closing":
      return section.props.signatureHeading;
  }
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
              id: makeItemId("ev"),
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
              id: makeItemId("story"),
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
            {
              id: makeItemId("g"),
              src: "/images/gallery-0.jpg",
              alt: doc.couple.displayPair,
              aspect: "tall",
            },
            {
              id: makeItemId("g"),
              src: "/images/gallery-2.jpg",
              alt: doc.couple.displayPair,
              aspect: "square",
            },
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
              id: makeItemId("gift"),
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
  overId: string,
  options?: { respectLock?: boolean }
): InvitationDocumentV1 {
  if (activeId === overId) return doc;
  const oldIndex = doc.sections.findIndex((s) => s.id === activeId);
  const newIndex = doc.sections.findIndex((s) => s.id === overId);
  if (oldIndex < 0 || newIndex < 0) return doc;

  const movedSource = doc.sections[oldIndex];
  if (!movedSource) return doc;
  if (options?.respectLock && movedSource.locked) return doc;

  const nextSections = [...doc.sections];
  const [moved] = nextSections.splice(oldIndex, 1);
  if (!moved) return doc;
  nextSections.splice(newIndex, 0, moved);

  return { ...doc, sections: nextSections };
}

export function moveDocumentSectionByOffset(
  doc: InvitationDocumentV1,
  sectionId: string,
  delta: -1 | 1,
  options?: { respectLock?: boolean }
): InvitationDocumentV1 {
  const idx = doc.sections.findIndex((s) => s.id === sectionId);
  const targetIdx = idx + delta;
  if (idx < 0 || targetIdx < 0 || targetIdx >= doc.sections.length) return doc;
  const targetId = doc.sections[targetIdx]?.id;
  return targetId ? reorderDocumentSections(doc, sectionId, targetId, options) : doc;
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

export function toggleDocumentSectionLock(
  doc: InvitationDocumentV1,
  sectionId: string
): InvitationDocumentV1 {
  return {
    ...doc,
    sections: doc.sections.map((s) =>
      s.id === sectionId ? { ...s, locked: !s.locked } : s
    ),
  };
}

function regenerateNestedIds(section: InvitationSection): InvitationSection {
  if (section.type === "events") {
    return {
      ...section,
      props: {
        ...section.props,
        items: section.props.items.map((item) => ({ ...item, id: makeItemId("ev") })),
      },
    };
  }
  if (section.type === "story") {
    return {
      ...section,
      props: {
        ...section.props,
        items: section.props.items.map((item) => ({ ...item, id: makeItemId("story") })),
      },
    };
  }
  if (section.type === "gallery") {
    return {
      ...section,
      props: {
        ...section.props,
        items: section.props.items.map((item) => ({ ...item, id: makeItemId("g") })),
      },
    };
  }
  if (section.type === "digital_gift") {
    return {
      ...section,
      props: {
        ...section.props,
        methods: section.props.methods.map((item) => ({ ...item, id: makeItemId("gift") })),
      },
    };
  }
  return section;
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
  const cloned = {
    ...structuredClone(source),
    id: newId,
    locked: false,
  } as InvitationSection;
  const copy = regenerateNestedIds(cloned);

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
  sectionId: string,
  options?: { respectLock?: boolean }
): InvitationDocumentV1 {
  if (doc.sections.length <= 1) return doc;
  const target = doc.sections.find((s) => s.id === sectionId);
  if (!target) return doc;
  if (options?.respectLock && target.locked) return doc;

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

function cleanStyleObject(
  input: SectionStyleFields | undefined
): SectionStyleFields | undefined {
  if (!input) return undefined;
  const next: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v !== undefined && v !== "") {
      next[k] = v;
    }
  }
  return Object.keys(next).length > 0 ? (next as SectionStyleFields) : undefined;
}

/**
 * Updates style properties for a section on either the base desktop layer
 * or a responsive override layer (`tablet` / `mobile`).
 */
export function updateSectionStyle(
  doc: InvitationDocumentV1,
  sectionId: string,
  patch: Partial<SectionStyleFields>,
  viewport: EditorViewport = "desktop"
): InvitationDocumentV1 {
  return {
    ...doc,
    sections: doc.sections.map((section) => {
      if (section.id !== sectionId) return section;

      if (viewport === "desktop") {
        const merged = cleanStyleObject({
          ...(section.style ?? {}),
          ...patch,
        });
        return { ...section, style: merged };
      }

      const prevResp = section.responsive ?? {};
      const mergedVp = cleanStyleObject({
        ...(prevResp[viewport] ?? {}),
        ...patch,
      });
      const nextResp = { ...prevResp, [viewport]: mergedVp };
      if (!nextResp.tablet) delete nextResp.tablet;
      if (!nextResp.mobile) delete nextResp.mobile;
      if (!nextResp.hiddenOn) delete nextResp.hiddenOn;

      return {
        ...section,
        responsive: Object.keys(nextResp).length > 0 ? nextResp : undefined,
      };
    }),
  };
}

export function clearSectionStyleKey(
  doc: InvitationDocumentV1,
  sectionId: string,
  key: keyof SectionStyleFields,
  viewport: EditorViewport = "desktop"
): InvitationDocumentV1 {
  return updateSectionStyle(doc, sectionId, { [key]: undefined }, viewport);
}

export function clearSectionResponsiveOverrides(
  doc: InvitationDocumentV1,
  sectionId: string,
  viewport: "tablet" | "mobile"
): InvitationDocumentV1 {
  return {
    ...doc,
    sections: doc.sections.map((section) => {
      if (section.id !== sectionId || !section.responsive) return section;
      const nextResp = { ...section.responsive };
      delete nextResp[viewport];
      return {
        ...section,
        responsive: Object.keys(nextResp).length > 0 ? nextResp : undefined,
      };
    }),
  };
}

export function updateSectionHiddenOn(
  doc: InvitationDocumentV1,
  sectionId: string,
  viewport: EditorViewport,
  hidden: boolean
): InvitationDocumentV1 {
  return {
    ...doc,
    sections: doc.sections.map((section) => {
      if (section.id !== sectionId) return section;
      const prevResp = section.responsive ?? {};
      const prevHidden = { ...(prevResp.hiddenOn ?? {}) };
      if (hidden) {
        prevHidden[viewport] = true;
      } else {
        delete prevHidden[viewport];
      }
      const nextResp = { ...prevResp };
      if (Object.keys(prevHidden).length > 0) {
        nextResp.hiddenOn = prevHidden;
      } else {
        delete nextResp.hiddenOn;
      }
      return {
        ...section,
        responsive: Object.keys(nextResp).length > 0 ? nextResp : undefined,
      };
    }),
  };
}

export function resetDocumentSectionStyle(
  doc: InvitationDocumentV1,
  sectionId: string
): InvitationDocumentV1 {
  return {
    ...doc,
    sections: doc.sections.map((section) => {
      if (section.id !== sectionId) return section;
      const { style: _s, responsive: _r, ...rest } = section;
      void _s;
      void _r;
      return rest as InvitationSection;
    }),
  };
}

/**
 * Picks the adjacent section to keep editing fluid after deleting the active section.
 */
export function getNextSelectedIdAfterDelete(
  sections: readonly InvitationSection[],
  deletedId: string
): string | null {
  const idx = sections.findIndex((s) => s.id === deletedId);
  if (idx < 0) return sections[0]?.id ?? null;
  const remaining = sections.filter((s) => s.id !== deletedId);
  if (remaining.length === 0) return null;
  return remaining[Math.min(idx, remaining.length - 1)]?.id ?? null;
}
