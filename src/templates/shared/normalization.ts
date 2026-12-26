import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";
import type {
  EventItemData,
  GalleryItemData,
  InvitationDocumentV1,
  InvitationSection,
} from "@/src/modules/invitations/schema";

export interface NormalizedEventItem extends EventItemData {
  displayTitle: string;
  hasLocation: boolean;
  hasDate: boolean;
  hasTime: boolean;
  sortKey: string;
}

export interface NormalizedCoupleSummary {
  brideDisplay: string;
  groomDisplay: string;
  pairLabel: string;
}

export interface NormalizedInvitationRuntimeData {
  renderMode: InvitationRenderMode;
  couple: NormalizedCoupleSummary;
  events: NormalizedEventItem[];
  hasMultipleEvents: boolean;
  hasSameDayEvents: boolean;
  gallery: GalleryItemData[];
  visibleSectionIds: string[];
  containsSyntheticData: false;
}

/**
 * Deterministic, non-mutating event normalizer supporting 0, 1, 2, 3, 5, 10+
 * events, missing optional fields, duplicate event IDs/titles, and long strings
 * without fabricating synthetic events.
 */
export function normalizeEventsList<T extends Partial<EventItemData> & { id: string }>(
  rawEvents: readonly T[] | undefined
): Array<
  T & {
    id: string;
    title: string;
    dateISO: string;
    dayName: string;
    times: Array<{ label: string; value: string }>;
    venue: string;
    address: string;
    mapsUrl: string;
    rsvpEnabled: boolean;
    displayTitle: string;
    hasLocation: boolean;
    hasDate: boolean;
    hasTime: boolean;
    sortKey: string;
  }
> {
  if (!rawEvents || rawEvents.length === 0) return [];

  const seenIds = new Set<string>();
  const normalized = rawEvents.map((event, index) => {
    const baseId = event.id?.trim() || `event-${index + 1}`;
    const id = seenIds.has(baseId) ? `${baseId}-${index + 1}` : baseId;
    seenIds.add(id);

    const title = (event.title ?? "").trim();
    const venue = (event.venue ?? "").trim();
    const address = (event.address ?? "").trim();
    const dateISO = (event.dateISO ?? "").trim();
    const dayName = (event.dayName ?? "").trim();
    const mapsUrl = (event.mapsUrl ?? "").trim();
    const times = Array.isArray(event.times)
      ? event.times
          .map((t) => ({
            label: (t?.label ?? "").trim(),
            value: (t?.value ?? "").trim(),
          }))
          .filter((t) => Boolean(t.label || t.value))
      : [];

    const hasDate = /^\d{4}-\d{2}-\d{2}$/.test(dateISO);
    const hasTime = times.some((t) => Boolean(t.value));

    return {
      ...event,
      id,
      title,
      dateISO,
      dayName,
      times,
      venue,
      address,
      mapsUrl,
      rsvpEnabled: Boolean(event.rsvpEnabled),
      displayTitle: title || `Acara ${index + 1}`,
      hasLocation: Boolean(venue || address),
      hasDate,
      hasTime,
      sortKey: `${hasDate ? dateISO : "9999-99-99"}|${String(index).padStart(3, "0")}`,
    };
  });

  // Preserve original relative ordering for same-day and undated events.
  return normalized.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
}

export function normalizeInvitationRuntimeData(
  doc: InvitationDocumentV1,
  renderMode: InvitationRenderMode = "published"
): NormalizedInvitationRuntimeData {
  const eventsSection = doc.sections.find(
    (section): section is Extract<InvitationSection, { type: "events" }> =>
      section.type === "events"
  );
  const gallerySection = doc.sections.find(
    (section): section is Extract<InvitationSection, { type: "gallery" }> =>
      section.type === "gallery"
  );

  const events = normalizeEventsList(eventsSection?.props.items) as NormalizedEventItem[];
  const datedEvents = events.filter((ev) => ev.hasDate);
  const uniqueDates = new Set(datedEvents.map((ev) => ev.dateISO));

  const brideDisplay =
    doc.couple.bride.displayName?.trim() ||
    doc.couple.bride.shortName?.trim() ||
    doc.couple.bride.name?.trim() ||
    doc.couple.bride.fullName?.trim() ||
    "";
  const groomDisplay =
    doc.couple.groom.displayName?.trim() ||
    doc.couple.groom.shortName?.trim() ||
    doc.couple.groom.name?.trim() ||
    doc.couple.groom.fullName?.trim() ||
    "";
  const pairLabel =
    doc.couple.displayPair?.trim() ||
    [brideDisplay, groomDisplay].filter(Boolean).join(" & ");

  return {
    renderMode,
    couple: {
      brideDisplay,
      groomDisplay,
      pairLabel,
    },
    events,
    hasMultipleEvents: events.length > 1,
    hasSameDayEvents: datedEvents.length > 1 && uniqueDates.size < datedEvents.length,
    gallery: (gallerySection?.props.items ?? []).filter((item) =>
      Boolean(item.src?.trim())
    ),
    visibleSectionIds: doc.sections
      .filter((section) => section.visible)
      .map((section) => section.id),
    containsSyntheticData: false,
  };
}
