"use client";

import { motion } from "motion/react";
import { Calendar, MapPin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { SectionHeader } from "@/src/components/ui/SectionHeader";
import {
  EventDetails,
  SharedEventsMinimalView,
  SharedEventsTimelineView,
  type EventDetailsItem,
  type EventDetailsProps,
} from "@/src/components/EventDetails";
import { splitEventDate } from "@/src/lib/event-date";
import { useGuestEvents } from "@/src/hooks/useGuestEvents";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";
import type { TemplateArchetype } from "../types";

function useResolvedEvents(props: EventDetailsProps) {
  const { invitationSlug } = useInvitationRuntime();
  const { akad, reception } = invitation.events;
  const resolvedCalendarHref =
    props.calendarHref ??
    (invitationSlug ? `/i/${encodeURIComponent(invitationSlug)}/calendar.ics` : undefined);
  const resolvedItems: EventDetailsItem[] = props.items ?? [
    {
      id: "main",
      title: "Akad Nikah & Resepsi",
      dateISO: invitation.wedding.date,
      dayName: akad.dayName,
      times: [
        { label: "Akad Nikah", value: akad.time },
        { label: "Resepsi", value: reception.time },
      ],
      venue: akad.venue,
      address: akad.address,
      mapsUrl: akad.mapsUrl,
    },
  ];
  return {
    sectionLabel: props.sectionLabel ?? "Acara",
    resolvedItems,
    enableGuestExtraEvents: props.enableGuestExtraEvents ?? true,
    resolvedCalendarHref,
  };
}

function GuestExtrasBar({
  enableGuestExtraEvents,
  fallbackCalendarHref,
}: {
  enableGuestExtraEvents: boolean;
  fallbackCalendarHref?: string;
}) {
  if (!enableGuestExtraEvents) {
    if (!fallbackCalendarHref) return null;
    return (
      <div className="mt-10 text-center">
        <a href={fallbackCalendarHref} className="btn-editorial inline-flex items-center gap-2">
          <Calendar size={14} aria-hidden="true" />
          Tambah ke Kalender
        </a>
      </div>
    );
  }
  return <GuestExtrasInner />;
}

function GuestExtrasInner() {
  const { extraEvents, calendarHref } = useGuestEvents();
  return (
    <div className="mt-10 space-y-6">
      {extraEvents.map((event) => {
        const { day, month, year } = splitEventDate(event.dateISO);
        return (
          <div
            key={event.id}
            className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center space-y-2"
          >
            <p className="eyebrow">{event.title}</p>
            <p className="font-display text-2xl text-[var(--text-primary)] tabular-nums">
              {event.dayName}, {String(day).padStart(2, "0")} {month} {year}
            </p>
            <p className="text-sm text-[var(--text-secondary)]">{event.time}</p>
            <p className="text-sm text-[var(--text-primary)] font-medium">{event.venue}</p>
            <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">{event.address}</p>
            <div className="pt-2">
              <a
                href={event.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-editorial inline-flex items-center gap-1.5"
              >
                <MapPin size={13} aria-hidden="true" />
                Peta Lokasi
              </a>
            </div>
          </div>
        );
      })}
      <div className="text-center pt-2">
        <a href={calendarHref} className="btn-editorial inline-flex items-center gap-2">
          <Calendar size={14} aria-hidden="true" />
          Tambah ke Kalender
        </a>
      </div>
    </div>
  );
}

function BotanicalEvents(props: EventDetailsProps) {
  const { sectionLabel, resolvedItems, enableGuestExtraEvents, resolvedCalendarHref } =
    useResolvedEvents(props);
  return (
    <section id="events" className="section bg-[var(--bg-primary)]">
      <div className="section-inner max-w-4xl">
        <div className="text-center mb-12 space-y-2">
          <p className="eyebrow">{sectionLabel}</p>
        </div>
        {props.layoutVariant === "timeline" ? (
          <SharedEventsTimelineView items={resolvedItems} />
        ) : props.layoutVariant === "minimal" ? (
          <SharedEventsMinimalView items={resolvedItems} />
        ) : (
        <div
          data-kn-role="botanical-events-grid"
          className={`grid gap-6 ${resolvedItems.length > 1 ? "md:grid-cols-2" : "max-w-xl mx-auto"}`}
        >
          {resolvedItems.map((item) => {
            const { day, month, year } = splitEventDate(item.dateISO);
            return (
              <motion.article
                key={item.id}
                data-kn-role="botanical-card"
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={easeOut}
                className="p-8 md:p-10 text-center space-y-5"
              >
                <p className="eyebrow">{item.title}</p>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
                    {item.dayName}
                  </p>
                  <p className="font-display text-6xl text-[var(--text-primary)] leading-none tabular-nums">
                    {String(day).padStart(2, "0")}
                  </p>
                  <p className="font-display italic text-lg text-[var(--text-secondary)]">
                    {month} {year}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-[var(--border-subtle)]">
                  {item.times.map((t) => (
                    <div key={t.label}>
                      <p className="text-[11px] italic text-[var(--accent)]">{t.label}</p>
                      <p className="text-sm text-[var(--text-primary)] mt-0.5 tabular-nums">{t.value}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-1">
                  <p className="font-display text-xl text-[var(--text-primary)]">{item.venue}</p>
                  <p className="text-sm text-[var(--text-secondary)] max-w-xs mx-auto leading-relaxed">
                    {item.address}
                  </p>
                </div>
                <a
                  href={item.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-editorial inline-flex items-center gap-1.5"
                >
                  <MapPin size={13} aria-hidden="true" />
                  Peta Lokasi
                </a>
              </motion.article>
            );
          })}
        </div>
        )}
        <GuestExtrasBar
          enableGuestExtraEvents={enableGuestExtraEvents}
          fallbackCalendarHref={resolvedCalendarHref}
        />
      </div>
    </section>
  );
}

function ModernEvents(props: EventDetailsProps) {
  const { sectionLabel, resolvedItems, enableGuestExtraEvents, resolvedCalendarHref } =
    useResolvedEvents(props);
  return (
    <section id="events" className="section bg-[var(--bg-primary)]">
      <div className="section-inner max-w-5xl">
        <div className="flex items-end justify-between border-b border-[var(--border)] pb-4 mb-6">
          <p className="eyebrow">{sectionLabel}</p>
          <span
            data-kn-role="modern-index"
            className="text-xs text-[var(--text-tertiary)] tabular-nums"
          >
            {String(resolvedItems.length).padStart(2, "0")} AGENDA
          </span>
        </div>
        {props.layoutVariant === "timeline" ? (
          <SharedEventsTimelineView items={resolvedItems} />
        ) : props.layoutVariant === "cards" ? (
          <div className={`grid gap-6 ${resolvedItems.length > 1 ? "md:grid-cols-2" : ""}`}>
            {resolvedItems.map((item) => {
              const { day, month, year } = splitEventDate(item.dateISO);
              return (
                <article key={item.id} data-kn-role="modern-card" className="p-6 text-left space-y-4">
                  <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                    <p className="eyebrow">{item.title}</p>
                    <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                      {item.dayName}, {String(day).padStart(2, "0")} {month} {year}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-[var(--text-secondary)]">
                    {item.times.map((t) => (
                      <span key={t.label}>{t.label}: {t.value}</span>
                    ))}
                  </div>
                  <p className="font-display text-xl text-[var(--text-primary)]">{item.venue}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{item.address}</p>
                  <a href={item.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-editorial">
                    Peta Lokasi
                  </a>
                </article>
              );
            })}
          </div>
        ) : (
        <div>
          {resolvedItems.map((item) => {
            const { day, month, year } = splitEventDate(item.dateISO);
            return (
              <motion.article
                key={item.id}
                data-kn-role="modern-event-row"
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ duration: 0.4 }}
                className="grid grid-cols-1 md:grid-cols-[160px_1fr_auto] gap-6 items-center"
              >
                <div>
                  <p className="text-xs text-[var(--text-tertiary)] uppercase tracking-[0.14em]">
                    {item.dayName}
                  </p>
                  <p
                    data-kn-role="modern-index"
                    className="text-5xl font-medium text-[var(--text-primary)] leading-none mt-1"
                  >
                    {String(day).padStart(2, "0")}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {month} {year}
                  </p>
                </div>
                <div className="space-y-2 text-left">
                  <h3 className="font-display text-2xl text-[var(--text-primary)]">{item.title}</h3>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--text-secondary)]">
                    {item.times.map((t) => (
                      <span key={t.label} className="tabular-nums">
                        <strong className="font-medium text-[var(--text-primary)]">{t.label}:</strong>{" "}
                        {t.value}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-[var(--text-primary)]">{item.venue}</p>
                  <p className="text-xs text-[var(--text-secondary)] max-w-lg">{item.address}</p>
                </div>
                <div className="shrink-0">
                  <a
                    href={item.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-editorial"
                  >
                    Peta Lokasi
                  </a>
                </div>
              </motion.article>
            );
          })}
        </div>
        )}
        <GuestExtrasBar
          enableGuestExtraEvents={enableGuestExtraEvents}
          fallbackCalendarHref={resolvedCalendarHref}
        />
      </div>
    </section>
  );
}

function RomanticEvents(props: EventDetailsProps) {
  const { sectionLabel, resolvedItems, enableGuestExtraEvents, resolvedCalendarHref } =
    useResolvedEvents(props);
  return (
    <section id="events" className="section bg-[var(--bg-primary)]">
      <div className="section-inner max-w-3xl">
        <SectionHeader label={sectionLabel} />
        {props.layoutVariant === "timeline" ? (
          <SharedEventsTimelineView items={resolvedItems} />
        ) : props.layoutVariant === "minimal" ? (
          <SharedEventsMinimalView items={resolvedItems} />
        ) : (
        <div className="space-y-8">
          {resolvedItems.map((item) => {
            const { day, month, year } = splitEventDate(item.dateISO);
            return (
              <motion.article
                key={item.id}
                data-kn-role="romantic-offset-panel"
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={easeOut}
                className="p-8 md:p-12 text-center space-y-5"
              >
                <p className="eyebrow">{item.title}</p>
                <p className="font-display italic text-4xl md:text-5xl text-[var(--text-primary)] tabular-nums">
                  {String(day).padStart(2, "0")} {month} {year}
                </p>
                <p className="text-xs uppercase tracking-[0.22em] text-[var(--text-tertiary)]">
                  {item.dayName}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-8 py-4 border-y border-[var(--border-subtle)]">
                  {item.times.map((t) => (
                    <div key={t.label}>
                      <p className="text-xs italic text-[var(--accent)]">{t.label}</p>
                      <p className="text-sm text-[var(--text-primary)] mt-1 tabular-nums">{t.value}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-1">
                  <p className="font-display text-2xl text-[var(--text-primary)]">{item.venue}</p>
                  <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                    {item.address}
                  </p>
                </div>
                <a
                  href={item.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-editorial"
                >
                  Peta Lokasi
                </a>
              </motion.article>
            );
          })}
        </div>
        )}
        <GuestExtrasBar
          enableGuestExtraEvents={enableGuestExtraEvents}
          fallbackCalendarHref={resolvedCalendarHref}
        />
      </div>
    </section>
  );
}

function GalaEvents(props: EventDetailsProps) {
  const { sectionLabel, resolvedItems, enableGuestExtraEvents, resolvedCalendarHref } =
    useResolvedEvents(props);
  return (
    <section id="events" className="section bg-[var(--bg-primary)]">
      <div className="section-inner max-w-4xl">
        <div className="text-center mb-12 space-y-3">
          <p className="eyebrow">{sectionLabel}</p>
          <span className="block w-16 h-px bg-[var(--accent)] mx-auto" aria-hidden="true" />
        </div>
        {props.layoutVariant === "timeline" ? (
          <SharedEventsTimelineView items={resolvedItems} />
        ) : props.layoutVariant === "minimal" ? (
          <SharedEventsMinimalView items={resolvedItems} />
        ) : (
        <div className="space-y-6">
          {resolvedItems.map((item) => {
            const { day, month, year } = splitEventDate(item.dateISO);
            return (
              <motion.article
                key={item.id}
                data-kn-role="gala-card"
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ duration: 0.6 }}
                className="overflow-hidden"
              >
                <div
                  data-kn-role="gala-event-card"
                  className="grid grid-cols-1 md:grid-cols-[200px_1fr]"
                >
                  <div
                    data-kn-role="gala-date-band"
                    className="p-6 md:p-8 flex flex-col items-center justify-center text-center space-y-1"
                  >
                    <span className="text-[11px] uppercase tracking-[0.22em] opacity-80">
                      {item.dayName}
                    </span>
                    <span className="font-display text-5xl leading-none tabular-nums">
                      {String(day).padStart(2, "0")}
                    </span>
                    <span className="text-xs tracking-[0.14em] uppercase opacity-90">
                      {month} {year}
                    </span>
                  </div>
                  <div className="p-6 md:p-8 flex flex-col justify-between gap-5 text-left">
                    <div className="space-y-3">
                      <p className="eyebrow">{item.title}</p>
                      <div className="flex flex-wrap gap-6">
                        {item.times.map((t) => (
                          <div key={t.label}>
                            <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
                              {t.label}
                            </p>
                            <p className="text-sm font-medium text-[var(--text-primary)] tabular-nums">
                              {t.value}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-[var(--border)] pt-3">
                        <p className="font-display text-xl text-[var(--text-primary)]">{item.venue}</p>
                        <p className="text-sm text-[var(--text-secondary)] mt-1">{item.address}</p>
                      </div>
                    </div>
                    <div>
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-editorial"
                      >
                        Peta Lokasi
                      </a>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
        )}
        <GuestExtrasBar
          enableGuestExtraEvents={enableGuestExtraEvents}
          fallbackCalendarHref={resolvedCalendarHref}
        />
      </div>
    </section>
  );
}

function LuxuryEvents(props: EventDetailsProps) {
  const { sectionLabel, resolvedItems, enableGuestExtraEvents, resolvedCalendarHref } =
    useResolvedEvents(props);
  return (
    <section id="events" className="section bg-[var(--bg-primary)]">
      <div className="section-inner max-w-3xl">
        <div className="text-center mb-12 space-y-3">
          <p className="eyebrow">{sectionLabel}</p>
          <span className="block w-24 section-divider mx-auto" aria-hidden="true" />
        </div>
        {props.layoutVariant === "timeline" ? (
          <SharedEventsTimelineView items={resolvedItems} />
        ) : props.layoutVariant === "minimal" ? (
          <SharedEventsMinimalView items={resolvedItems} />
        ) : (
        <div className="space-y-8">
          {resolvedItems.map((item) => {
            const { day, month, year } = splitEventDate(item.dateISO);
            return (
              <motion.article
                key={item.id}
                data-kn-role="luxury-double-frame"
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={easeOut}
              >
                <div
                  data-kn-role="luxury-double-inner"
                  className="p-8 md:p-12 text-center space-y-5"
                >
                  <p className="eyebrow">{item.title}</p>
                  <p className="text-xs uppercase tracking-[0.26em] text-[var(--text-tertiary)]">
                    {item.dayName}
                  </p>
                  <p className="font-display text-6xl text-[var(--text-primary)] leading-none tabular-nums">
                    {String(day).padStart(2, "0")}
                  </p>
                  <p className="font-display italic text-xl text-[var(--text-secondary)]">
                    {month} {year}
                  </p>
                  <span className="block w-20 section-divider mx-auto" aria-hidden="true" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-md mx-auto">
                    {item.times.map((t) => (
                      <div key={t.label}>
                        <p className="eyebrow">{t.label}</p>
                        <p className="text-base text-[var(--text-primary)] mt-1 tabular-nums">{t.value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 pt-2">
                    <p className="font-display text-2xl text-[var(--text-primary)]">{item.venue}</p>
                    <p className="text-base text-[var(--text-secondary)] max-w-md mx-auto">
                      {item.address}
                    </p>
                  </div>
                  <div className="pt-2">
                    <a
                      href={item.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-editorial"
                    >
                      Peta Lokasi
                    </a>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
        )}
        <GuestExtrasBar
          enableGuestExtraEvents={enableGuestExtraEvents}
          fallbackCalendarHref={resolvedCalendarHref}
        />
      </div>
    </section>
  );
}

export function createTemplateEventsComponent(variant: TemplateArchetype) {
  if (variant === "editorial") return EventDetails;
  if (variant === "botanical") return BotanicalEvents;
  if (variant === "modern") return ModernEvents;
  if (variant === "romantic") return RomanticEvents;
  if (variant === "gala") return GalaEvents;
  return LuxuryEvents;
}
