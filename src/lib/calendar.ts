/**
 * Calendar & navigation link helpers.
 *
 * All event times in `invitation.ts` are given in Asia/Jakarta (WIB),
 * which is a fixed UTC+7 offset with no daylight saving. We can safely
 * build ISO datetimes with a literal "+07:00" offset instead of pulling
 * in a timezone library.
 */

import { invitation } from "@/src/data/invitation";
import { COUPLE_SHORT } from "@/src/data/couple";

export interface CalendarEventInput {
  /** Event title, e.g. "Akad Nikah — Agung & Ayu" */
  title: string;
  /** Free-text description shown in the calendar entry */
  description: string;
  /** Venue + address combined, shown as the calendar location */
  location: string;
  /** ISO date, e.g. "2026-12-04" */
  dateISO: string;
  /** Display time range as stored in invitation data, e.g. "09:00 – 11:00 WIB" */
  timeRange: string;
}

export interface CalendarEvent {
  title: string;
  description: string;
  location: string;
  start: Date;
  end: Date;
  /** True when the time is not fixed yet — exported as an all-day event. */
  allDay?: boolean;
}

/** Extracts the first two HH:MM occurrences from a time-range string. */
function parseTimeRange(timeRange: string): [string, string] {
  const matches = timeRange.match(/(\d{1,2}):(\d{2})/g) ?? [];
  if (matches.length >= 2) {
    return [matches[0]!, matches[1]!];
  }
  if (matches.length === 1) {
    return [matches[0]!, matches[0]!];
  }
  // Sensible fallback so a malformed string never throws.
  return ["09:00", "10:00"];
}

export function buildCalendarEvent(input: CalendarEventInput): CalendarEvent {
  const [startTime, endTime] = parseTimeRange(input.timeRange);
  const start = new Date(`${input.dateISO}T${startTime}:00+07:00`);
  let end = new Date(`${input.dateISO}T${endTime}:00+07:00`);

  // Guard against an end time that rolls past midnight or is otherwise
  // not after start — default to a 2-hour block instead.
  if (Number.isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
    end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  }

  return {
    title: input.title,
    description: input.description,
    location: input.location,
    start,
    end,
  };
}

/** Formats a Date as the compact UTC form calendars expect: YYYYMMDDTHHMMSSZ */
function toUtcCompact(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** YYYYMMDD of a Date in WIB (all-day events; DTEND is exclusive). */
function toDateCompactWib(date: Date): string {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10).replace(/-/g, "");
}

export function buildGoogleCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: event.allDay
      ? `${toDateCompactWib(event.start)}/${toDateCompactWib(event.end)}`
      : `${toUtcCompact(event.start)}/${toUtcCompact(event.end)}`,
    details: event.description,
    location: event.location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeICSText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export function getWeddingCalendarEvent(): CalendarEvent {
  const { akad, reception } = invitation.events;
  const { groom, bride } = invitation.couple;
  const fullLocation = `${akad.mapsUrl}`;
  const startTime = (akad.time.match(/\d{1,2}:\d{2}/) ?? ["09:00"])[0];
  const receptionTimes = reception.time.match(/\d{1,2}:\d{2}/g) ?? ["23:00"];
  const endTime = receptionTimes[receptionTimes.length - 1];

  return buildCalendarEvent({
    title: `Pernikahan ${COUPLE_SHORT}`,
    description: `Pernikahan ${groom.name} & ${bride.name}.\nAkad: ${akad.time}\nResepsi: ${reception.time}\nLokasi: ${fullLocation}`,
    location: fullLocation,
    dateISO: invitation.wedding.date,
    timeRange: `${startTime} – ${endTime}`,
  });
}

function icsEventLines(event: CalendarEvent): string[] {
  const uid = `pernikahan-${toUtcCompact(event.start)}@undangan`;
  return [
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${toUtcCompact(new Date())}`,
    event.allDay
      ? `DTSTART;VALUE=DATE:${toDateCompactWib(event.start)}`
      : `DTSTART:${toUtcCompact(event.start)}`,
    event.allDay
      ? `DTEND;VALUE=DATE:${toDateCompactWib(event.end)}`
      : `DTEND:${toUtcCompact(event.end)}`,
    `SUMMARY:${escapeICSText(event.title)}`,
    `DESCRIPTION:${escapeICSText(event.description)}`,
    `LOCATION:${escapeICSText(event.location)}`,
    "END:VEVENT",
  ];
}

/** One VEVENT per event; accepts a single event for backwards compatibility. */
export function buildICSContent(events: CalendarEvent | CalendarEvent[]): string {
  const list = Array.isArray(events) ? events : [events];
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Undangan Pernikahan Digital//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...list.flatMap(icsEventLines),
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

interface DocumentEventLike {
  couple: { displayPair: string; groom: { name: string }; bride: { name: string } };
  wedding: { date: string };
  sections: Array<{
    type: string;
    visible: boolean;
    props: unknown;
  }>;
}

/**
 * Generates iCalendar events dynamically from a canonical `InvitationDocumentV1`
 * so `/i/[slug]/calendar.ics` never relies on static Agung & Ayu data.
 */
export function getDocumentCalendarEvents(doc: DocumentEventLike): CalendarEvent[] {
  const result: CalendarEvent[] = [];

  for (const section of doc.sections) {
    if (section.type !== "events" || !section.visible) continue;
    const props = section.props as {
      items?: Array<{
        title: string;
        dateISO: string;
        times: Array<{ label: string; value: string }>;
        venue: string;
        address: string;
        mapsUrl: string;
      }>;
    };

    for (const item of props.items ?? []) {
      const timeSummary = item.times.map((t) => `${t.label}: ${t.value}`).join("\n");
      const allClockTimes = item.times
        .flatMap((t) => t.value.match(/\d{1,2}:\d{2}/g) ?? []);
      const timeRange =
        allClockTimes.length >= 2
          ? `${allClockTimes[0]} – ${allClockTimes[allClockTimes.length - 1]}`
          : allClockTimes.length === 1
            ? allClockTimes[0]
            : "09:00 – 12:00";

      result.push(
        buildCalendarEvent({
          title: `${item.title} — ${doc.couple.displayPair}`,
          description: `${item.title} ${doc.couple.groom.name} & ${doc.couple.bride.name}.\n${timeSummary}\nLokasi: ${item.venue}, ${item.address}\nPeta: ${item.mapsUrl}`,
          location: `${item.venue}, ${item.address}`,
          dateISO: item.dateISO || doc.wedding.date,
          timeRange,
        })
      );
    }
  }

  if (result.length === 0) {
    result.push(
      buildCalendarEvent({
        title: `Pernikahan ${doc.couple.displayPair}`,
        description: `Pernikahan ${doc.couple.groom.name} & ${doc.couple.bride.name}.`,
        location: "",
        dateISO: doc.wedding.date,
        timeRange: "09:00 – 12:00",
      })
    );
  }

  return result;
}

/** Triggers a browser download of the event as an .ics file. Client-side only. */
export function downloadICSFile(event: CalendarEvent, filename: string): void {
  if (typeof window === "undefined") return;

  const content = buildICSContent(event);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildWazeUrl(address: string): string {
  return `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;
}

export function buildAppleMapsUrl(address: string): string {
  return `https://maps.apple.com/?q=${encodeURIComponent(address)}`;
}
