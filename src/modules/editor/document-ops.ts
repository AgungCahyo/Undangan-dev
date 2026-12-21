import {
  validateInvitationDocument,
  type CustomElementNode,
  type CustomGroupElement,
  type CustomLeafElement,
  type CustomSectionData,
  type InvitationDocumentV1,
  type InvitationSection,
  type InvitationSectionType,
  type SavedCompositionData,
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
    case "custom":
      return `${section.props.elements.length} elemen · ${section.props.sectionLabel}`;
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
    case "custom":
      return {
        id,
        type: "custom",
        visible: true,
        props: {
          sectionLabel: "Bagian Kustom",
          layoutMode: "stack",
          columns: 2,
          gap: 16,
          alignItems: "center",
          elements: [
            {
              id: makeItemId("el"),
              kind: "ornament",
              visible: true,
              ornament: "flourish",
              widthPx: 140,
            },
            {
              id: makeItemId("el"),
              kind: "text",
              visible: true,
              role: "heading",
              text: "Tambahkan Judul atau Pesan Khusus",
            },
            {
              id: makeItemId("el"),
              kind: "text",
              visible: true,
              role: "body",
              text: "Susun teks, foto, ornamen, ikon, garis, atau tombol sesuai kebutuhan acara Anda.",
            },
          ],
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
  if (section.type === "custom") {
    return {
      ...section,
      props: {
        ...section.props,
        elements: section.props.elements.map((el) => regenerateCustomElementIds(el)),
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

function regenerateCustomElementIds(el: CustomElementNode): CustomElementNode {
  if (el.kind === "group") {
    return {
      ...el,
      id: makeItemId("grp"),
      locked: false,
      children: el.children.map((child) => ({
        ...structuredClone(child),
        id: makeItemId("el"),
        locked: false,
      })),
    };
  }
  return {
    ...structuredClone(el),
    id: makeItemId("el"),
    locked: false,
  };
}

export function createDefaultCustomElement(
  kind: CustomElementNode["kind"]
): CustomElementNode {
  const id = makeItemId(kind === "group" ? "grp" : "el");
  switch (kind) {
    case "text":
      return {
        id,
        kind: "text",
        visible: true,
        role: "body",
        text: "Tulis teks Anda di sini",
      };
    case "image":
      return {
        id,
        kind: "image",
        visible: true,
        src: "/images/gallery-0.jpg",
        alt: "Foto tambahan",
      };
    case "button":
      return {
        id,
        kind: "button",
        visible: true,
        text: "Buka Tautan",
        href: "https://maps.google.com",
        variant: "outline",
        openInNewTab: true,
      };
    case "divider":
      return {
        id,
        kind: "divider",
        visible: true,
        dividerStyle: "solid",
        thickness: 1,
        widthPct: 50,
      };
    case "shape":
      return {
        id,
        kind: "shape",
        visible: true,
        shape: "rounded",
        widthPx: 220,
        heightPx: 96,
        caption: "Info Tambahan",
      };
    case "icon":
      return {
        id,
        kind: "icon",
        visible: true,
        icon: "heart",
        sizePx: 28,
        strokeWidth: 1.6,
      };
    case "ornament":
      return {
        id,
        kind: "ornament",
        visible: true,
        ornament: "flourish",
        widthPx: 160,
      };
    case "group":
      return {
        id,
        kind: "group",
        label: "Grup Baru",
        visible: true,
        direction: "row",
        wrap: true,
        gap: 12,
        alignItems: "center",
        justifyContent: "center",
        children: [
          {
            id: makeItemId("el"),
            kind: "icon",
            visible: true,
            icon: "sparkles",
            sizePx: 22,
            strokeWidth: 1.6,
          },
          {
            id: makeItemId("el"),
            kind: "text",
            visible: true,
            role: "subheading",
            text: "Item dalam Grup",
          },
        ],
      };
  }
}

export function findCustomElement(
  section: CustomSectionData,
  elementId: string
): { node: CustomElementNode; parentGroupId: string | null } | null {
  for (const el of section.props.elements) {
    if (el.id === elementId) {
      return { node: el, parentGroupId: null };
    }
    if (el.kind === "group") {
      const child = el.children.find((c) => c.id === elementId);
      if (child) {
        return { node: child, parentGroupId: el.id };
      }
    }
  }
  return null;
}

function updateCustomSectionProps(
  doc: InvitationDocumentV1,
  sectionId: string,
  updater: (section: CustomSectionData) => CustomSectionData
): InvitationDocumentV1 {
  return {
    ...doc,
    sections: doc.sections.map((s) =>
      s.id === sectionId && s.type === "custom" ? updater(s) : s
    ),
  };
}

export function addCustomElement(
  doc: InvitationDocumentV1,
  sectionId: string,
  element: CustomElementNode,
  options?: { parentGroupId?: string; afterElementId?: string }
): { document: InvitationDocumentV1; createdId: string | null } {
  const sec = doc.sections.find((s) => s.id === sectionId);
  if (!sec || sec.type !== "custom") return { document: doc, createdId: null };

  const parentGroupId = options?.parentGroupId;
  if (parentGroupId && element.kind !== "group") {
    const targetGroup = sec.props.elements.find(
      (e): e is CustomGroupElement => e.id === parentGroupId && e.kind === "group"
    );
    if (!targetGroup || targetGroup.children.length >= 20) {
      return { document: doc, createdId: null };
    }
    const nextDoc = updateCustomSectionProps(doc, sectionId, (s) => ({
      ...s,
      props: {
        ...s.props,
        elements: s.props.elements.map((e) =>
          e.id === parentGroupId && e.kind === "group"
            ? { ...e, children: [...e.children, element as CustomLeafElement] }
            : e
        ),
      },
    }));
    const valid = validateInvitationDocument(nextDoc);
    return valid.ok
      ? { document: valid.document, createdId: element.id }
      : { document: doc, createdId: null };
  }

  if (sec.props.elements.length >= 40) {
    return { document: doc, createdId: null };
  }
  const nextElements = [...sec.props.elements];
  const afterIdx = options?.afterElementId
    ? nextElements.findIndex((e) => e.id === options.afterElementId)
    : -1;
  if (afterIdx >= 0) {
    nextElements.splice(afterIdx + 1, 0, element);
  } else {
    nextElements.push(element);
  }

  const nextDoc = updateCustomSectionProps(doc, sectionId, (s) => ({
    ...s,
    props: { ...s.props, elements: nextElements },
  }));
  const valid = validateInvitationDocument(nextDoc);
  return valid.ok
    ? { document: valid.document, createdId: element.id }
    : { document: doc, createdId: null };
}

export function updateCustomElement(
  doc: InvitationDocumentV1,
  sectionId: string,
  elementId: string,
  updater: (el: CustomElementNode) => CustomElementNode
): InvitationDocumentV1 {
  return updateCustomSectionProps(doc, sectionId, (s) => ({
    ...s,
    props: {
      ...s.props,
      elements: s.props.elements.map((el) => {
        if (el.id === elementId) {
          return updater(el);
        }
        if (el.kind === "group") {
          const hasChild = el.children.some((c) => c.id === elementId);
          if (!hasChild) return el;
          return {
            ...el,
            children: el.children.map((c) =>
              c.id === elementId ? (updater(c) as CustomLeafElement) : c
            ),
          };
        }
        return el;
      }),
    },
  }));
}

export function deleteCustomElement(
  doc: InvitationDocumentV1,
  sectionId: string,
  elementId: string,
  options?: { respectLock?: boolean }
): InvitationDocumentV1 {
  return updateCustomSectionProps(doc, sectionId, (s) => ({
    ...s,
    props: {
      ...s.props,
      elements: s.props.elements
        .filter((el) => {
          if (el.id !== elementId) return true;
          if (options?.respectLock && el.locked) return true;
          return false;
        })
        .map((el) => {
          if (el.kind !== "group") return el;
          return {
            ...el,
            children: el.children.filter((c) => {
              if (c.id !== elementId) return true;
              if (options?.respectLock && c.locked) return true;
              return false;
            }),
          };
        }),
    },
  }));
}

export function duplicateCustomElement(
  doc: InvitationDocumentV1,
  sectionId: string,
  elementId: string
): { document: InvitationDocumentV1; createdId: string | null } {
  const sec = doc.sections.find((s) => s.id === sectionId);
  if (!sec || sec.type !== "custom") return { document: doc, createdId: null };

  const rootIdx = sec.props.elements.findIndex((e) => e.id === elementId);
  if (rootIdx >= 0) {
    if (sec.props.elements.length >= 40) return { document: doc, createdId: null };
    const copy = regenerateCustomElementIds(sec.props.elements[rootIdx]!);
    const nextElements = [...sec.props.elements];
    nextElements.splice(rootIdx + 1, 0, copy);
    const nextDoc = updateCustomSectionProps(doc, sectionId, (s) => ({
      ...s,
      props: { ...s.props, elements: nextElements },
    }));
    const valid = validateInvitationDocument(nextDoc);
    return valid.ok
      ? { document: valid.document, createdId: copy.id }
      : { document: doc, createdId: null };
  }

  for (const el of sec.props.elements) {
    if (el.kind !== "group") continue;
    const childIdx = el.children.findIndex((c) => c.id === elementId);
    if (childIdx >= 0) {
      if (el.children.length >= 20) return { document: doc, createdId: null };
      const copy = regenerateCustomElementIds(el.children[childIdx]!) as CustomLeafElement;
      const nextChildren = [...el.children];
      nextChildren.splice(childIdx + 1, 0, copy);
      const nextDoc = updateCustomSectionProps(doc, sectionId, (s) => ({
        ...s,
        props: {
          ...s.props,
          elements: s.props.elements.map((item) =>
            item.id === el.id && item.kind === "group"
              ? { ...item, children: nextChildren }
              : item
          ),
        },
      }));
      const valid = validateInvitationDocument(nextDoc);
      return valid.ok
        ? { document: valid.document, createdId: copy.id }
        : { document: doc, createdId: null };
    }
  }

  return { document: doc, createdId: null };
}

export function moveCustomElement(
  doc: InvitationDocumentV1,
  sectionId: string,
  elementId: string,
  delta: -1 | 1,
  options?: { respectLock?: boolean }
): InvitationDocumentV1 {
  const sec = doc.sections.find((s) => s.id === sectionId);
  if (!sec || sec.type !== "custom") return doc;

  const rootIdx = sec.props.elements.findIndex((e) => e.id === elementId);
  if (rootIdx >= 0) {
    const targetIdx = rootIdx + delta;
    if (targetIdx < 0 || targetIdx >= sec.props.elements.length) return doc;
    const node = sec.props.elements[rootIdx]!;
    if (options?.respectLock && node.locked) return doc;
    const nextElements = [...sec.props.elements];
    nextElements.splice(rootIdx, 1);
    nextElements.splice(targetIdx, 0, node);
    return updateCustomSectionProps(doc, sectionId, (s) => ({
      ...s,
      props: { ...s.props, elements: nextElements },
    }));
  }

  for (const el of sec.props.elements) {
    if (el.kind !== "group") continue;
    const childIdx = el.children.findIndex((c) => c.id === elementId);
    if (childIdx >= 0) {
      const targetIdx = childIdx + delta;
      if (targetIdx < 0 || targetIdx >= el.children.length) return doc;
      const child = el.children[childIdx]!;
      if (options?.respectLock && child.locked) return doc;
      const nextChildren = [...el.children];
      nextChildren.splice(childIdx, 1);
      nextChildren.splice(targetIdx, 0, child);
      return updateCustomSectionProps(doc, sectionId, (s) => ({
        ...s,
        props: {
          ...s.props,
          elements: s.props.elements.map((item) =>
            item.id === el.id && item.kind === "group"
              ? { ...item, children: nextChildren }
              : item
          ),
        },
      }));
    }
  }

  return doc;
}

export function groupCustomElements(
  doc: InvitationDocumentV1,
  sectionId: string,
  elementIds: readonly string[],
  label = "Grup Elemen"
): { document: InvitationDocumentV1; groupId: string | null } {
  const sec = doc.sections.find((s) => s.id === sectionId);
  if (!sec || sec.type !== "custom") return { document: doc, groupId: null };

  const selectedSet = new Set(elementIds);
  const selectedLeaves = sec.props.elements.filter(
    (e): e is CustomLeafElement => selectedSet.has(e.id) && e.kind !== "group"
  );
  if (selectedLeaves.length < 2 || selectedLeaves.length > 20) {
    return { document: doc, groupId: null };
  }

  const firstIndex = sec.props.elements.findIndex(
    (e) => selectedSet.has(e.id) && e.kind !== "group"
  );
  const groupedIdSet = new Set(selectedLeaves.map((e) => e.id));
  const groupNode: CustomGroupElement = {
    id: makeItemId("grp"),
    kind: "group",
    label,
    visible: true,
    direction: "column",
    wrap: true,
    gap: 12,
    alignItems: "center",
    justifyContent: "center",
    children: selectedLeaves.map((leaf) => structuredClone(leaf)),
  };

  const nextElements: CustomElementNode[] = [];
  sec.props.elements.forEach((el, idx) => {
    if (idx === firstIndex) {
      nextElements.push(groupNode);
    }
    if (!groupedIdSet.has(el.id)) {
      nextElements.push(el);
    }
  });

  const nextDoc = updateCustomSectionProps(doc, sectionId, (s) => ({
    ...s,
    props: { ...s.props, elements: nextElements },
  }));
  const valid = validateInvitationDocument(nextDoc);
  return valid.ok
    ? { document: valid.document, groupId: groupNode.id }
    : { document: doc, groupId: null };
}

export function ungroupCustomElement(
  doc: InvitationDocumentV1,
  sectionId: string,
  groupId: string
): InvitationDocumentV1 {
  const sec = doc.sections.find((s) => s.id === sectionId);
  if (!sec || sec.type !== "custom") return doc;

  const groupIndex = sec.props.elements.findIndex(
    (e) => e.id === groupId && e.kind === "group"
  );
  if (groupIndex < 0) return doc;
  const group = sec.props.elements[groupIndex] as CustomGroupElement;

  const nextElements = [...sec.props.elements];
  nextElements.splice(groupIndex, 1, ...group.children);
  if (nextElements.length > 40) return doc;

  return updateCustomSectionProps(doc, sectionId, (s) => ({
    ...s,
    props: { ...s.props, elements: nextElements },
  }));
}

export function saveCustomCompositionPreset(
  doc: InvitationDocumentV1,
  sectionId: string,
  name: string
): { document: InvitationDocumentV1; compositionId: string | null } {
  const sec = doc.sections.find((s) => s.id === sectionId);
  if (!sec || sec.type !== "custom") return { document: doc, compositionId: null };
  const existing = doc.savedCompositions ?? [];
  if (existing.length >= 20) return { document: doc, compositionId: null };

  const cleanName = name.trim() || sec.props.sectionLabel || "Komposisi Tersimpan";
  const preset: SavedCompositionData = {
    id: makeItemId("comp"),
    name: cleanName.slice(0, 80),
    layoutMode: sec.props.layoutMode,
    columns: sec.props.columns,
    gap: sec.props.gap,
    alignItems: sec.props.alignItems,
    elements: sec.props.elements.map((el) => regenerateCustomElementIds(el)),
    style: sec.style ? structuredClone(sec.style) : undefined,
  };

  const nextDoc: InvitationDocumentV1 = {
    ...doc,
    savedCompositions: [...existing, preset],
  };
  const valid = validateInvitationDocument(nextDoc);
  return valid.ok
    ? { document: valid.document, compositionId: preset.id }
    : { document: doc, compositionId: null };
}

export function addSavedCompositionSection(
  doc: InvitationDocumentV1,
  compositionId: string,
  afterSectionId?: string
): { document: InvitationDocumentV1; createdId: string | null } {
  if (doc.sections.length >= MAX_SECTIONS) {
    return { document: doc, createdId: null };
  }
  const preset = (doc.savedCompositions ?? []).find((c) => c.id === compositionId);
  if (!preset) return { document: doc, createdId: null };

  const id = generateUniqueSectionId(doc.sections, "custom");
  const section: CustomSectionData = {
    id,
    type: "custom",
    visible: true,
    style: preset.style ? structuredClone(preset.style) : undefined,
    props: {
      sectionLabel: preset.name,
      layoutMode: preset.layoutMode,
      columns: preset.columns,
      gap: preset.gap,
      alignItems: preset.alignItems,
      elements: preset.elements.map((el) => regenerateCustomElementIds(el)),
    },
  };

  const nextSections = [...doc.sections];
  const afterIdx = afterSectionId
    ? nextSections.findIndex((s) => s.id === afterSectionId)
    : -1;
  if (afterIdx >= 0) {
    nextSections.splice(afterIdx + 1, 0, section);
  } else {
    nextSections.push(section);
  }

  const nextDoc = { ...doc, sections: nextSections };
  const valid = validateInvitationDocument(nextDoc);
  return valid.ok
    ? { document: valid.document, createdId: id }
    : { document: doc, createdId: null };
}

export function deleteSavedCompositionPreset(
  doc: InvitationDocumentV1,
  compositionId: string
): InvitationDocumentV1 {
  const existing = doc.savedCompositions ?? [];
  const next = existing.filter((c) => c.id !== compositionId);
  return {
    ...doc,
    savedCompositions: next.length > 0 ? next : undefined,
  };
}
