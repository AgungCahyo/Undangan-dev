"use client";

import { Fragment } from "react";
import { motion } from "motion/react";
import { MapPin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { SectionHeader } from "@/src/components/ui/SectionHeader";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";
import { splitEventDate } from "@/src/lib/event-date";
import { useGuestEvents } from "@/src/hooks/useGuestEvents";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import type { EventsLayoutVariant } from "@/src/modules/invitations/schema";

interface EventBlockProps {
  title: string;
  dateISO: string;
  dayName: string;
  times: { label: string; value: string }[];
  venue: string;
  address: string;
  mapsUrl: string;
  asCard?: boolean;
}

/** Satu acara: judul, tanggal, jam, tempat, peta. Dipakai sama untuk semua acara. */
function EventBlock({
  title,
  dateISO,
  dayName,
  times,
  venue,
  address,
  mapsUrl,
  asCard = false,
  isEditorMode = false,
}: EventBlockProps & { isEditorMode?: boolean }) {
  const { day, month, year, isValid } = splitEventDate(dateISO);

  return (
    <motion.article
      initial={isEditorMode ? false : "hidden"}
      whileInView="visible"
      viewport={viewportOnce}
      variants={fadeUp}
      transition={easeOut}
      className={
        asCard
          ? "text-center border border-[var(--border)] bg-[var(--bg-elevated)] p-7 md:p-9"
          : "text-center"
      }
    >
      <p className="eyebrow mb-5">{title || "Acara"}</p>
      {isValid ? (
        <>
          {dayName && <p className="eyebrow mb-3 text-[var(--text-secondary)]">{dayName}</p>}
          <p className="font-display text-[clamp(3.75rem,13vw,6rem)] leading-none tracking-tight text-[var(--text-primary)]">
            {String(day).padStart(2, "0")}
          </p>
          <p className="font-display italic text-lg md:text-xl text-[var(--text-secondary)] mt-2 mb-10">
            {month} {year}
          </p>
        </>
      ) : (
        <p className="font-body text-sm text-[var(--text-tertiary)] my-6">
          Tanggal belum diatur
        </p>
      )}

      {times.length > 0 && (
        <div
          className={`grid gap-4 sm:gap-8 md:gap-16 max-w-md mx-auto mb-8 sm:mb-10 ${
            times.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {times.map((t, i) => (
            <div key={`${t.label}-${i}`}>
              <p className="eyebrow mb-2">{t.label}</p>
              <p className="font-body text-sm md:text-base text-[var(--text-primary)]">
                {t.value || "Waktu belum diatur"}
              </p>
            </div>
          ))}
        </div>
      )}

      {venue && <p className="font-display text-xl md:text-2xl text-[var(--text-primary)] mb-2">{venue}</p>}
      {address && (
        <p className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-sm mx-auto mb-8">
          {address}
        </p>
      )}

      {mapsUrl?.trim() && (
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-editorial">
          Peta Lokasi
        </a>
      )}
    </motion.article>
  );
}

export interface EventDetailsItem {
  id: string;
  title: string;
  dateISO: string;
  dayName: string;
  times: { label: string; value: string }[];
  venue: string;
  address: string;
  mapsUrl: string;
}

export interface EventDetailsProps {
  sectionLabel?: string;
  layoutVariant?: EventsLayoutVariant;
  items?: EventDetailsItem[];
  enableGuestExtraEvents?: boolean;
  calendarHref?: string;
}

export function SharedEventsTimelineView({ items }: { items: EventDetailsItem[] }) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  return (
    <div className="relative pl-6 md:pl-8 border-l border-[var(--border)] space-y-10 max-w-2xl mx-auto text-left">
      {items.map((item) => {
        const { day, month, year, isValid } = splitEventDate(item.dateISO);
        const dateLabel = isValid
          ? [item.dayName, `${String(day).padStart(2, "0")} ${month} ${year}`].filter(Boolean).join(", ")
          : "Tanggal belum diatur";
        return (
          <motion.article
            key={item.id}
            initial={isEditorMode ? false : "hidden"}
            whileInView="visible"
            viewport={viewportOnce}
            variants={fadeUp}
            transition={easeOut}
            className="relative border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-3"
          >
            <span
              className="absolute -left-[31px] md:-left-[39px] top-7 h-3 w-3 rounded-full bg-[var(--accent)] ring-4 ring-[var(--bg-primary)]"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="eyebrow text-[var(--accent)]">{item.title || "Acara"}</p>
              <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                {dateLabel}
              </span>
            </div>
            {item.times.length > 0 && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--text-primary)]">
                {item.times.map((t) => (
                  <span key={t.label} className="tabular-nums">
                    <strong className="font-medium">{t.label}:</strong> {t.value || "Waktu belum diatur"}
                  </span>
                ))}
              </div>
            )}
            {(item.venue || item.address) && (
              <div className="pt-1 space-y-1">
                {item.venue && <p className="font-display text-xl text-[var(--text-primary)]">{item.venue}</p>}
                {item.address && <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.address}</p>}
              </div>
            )}
            {item.mapsUrl?.trim() && (
              <div className="pt-2">
                <a
                  href={item.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-editorial inline-flex items-center gap-1.5"
                >
                  <MapPin size={13} aria-hidden="true" />
                  Peta Lokasi
                </a>
              </div>
            )}
          </motion.article>
        );
      })}
    </div>
  );
}

export function SharedEventsMinimalView({ items }: { items: EventDetailsItem[] }) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  return (
    <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] max-w-4xl mx-auto">
      {items.map((item) => {
        const { day, month, year, isValid } = splitEventDate(item.dateISO);
        return (
          <motion.article
            key={item.id}
            initial={isEditorMode ? false : "hidden"}
            whileInView="visible"
            viewport={viewportOnce}
            variants={fadeUp}
            transition={easeOut}
            className="py-6 grid grid-cols-1 md:grid-cols-[150px_1fr_auto] gap-5 items-center text-left"
          >
            <div>
              {isValid ? (
                <>
                  {item.dayName && (
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                      {item.dayName}
                    </p>
                  )}
                  <p className="font-display text-4xl text-[var(--text-primary)] leading-none tabular-nums mt-1">
                    {String(day).padStart(2, "0")}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {month} {year}
                  </p>
                </>
              ) : (
                <p className="text-xs text-[var(--text-tertiary)]">Tanggal belum diatur</p>
              )}
            </div>
            <div className="space-y-1.5">
              <p className="eyebrow">{item.title || "Acara"}</p>
              {item.venue && <p className="font-display text-xl text-[var(--text-primary)]">{item.venue}</p>}
              {item.times.length > 0 && (
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  {item.times.map((t) => (
                    <span key={t.label}>
                      {t.label}: {t.value || "Waktu belum diatur"}
                    </span>
                  ))}
                </div>
              )}
              {item.address && <p className="text-xs text-[var(--text-tertiary)]">{item.address}</p>}
            </div>
            {item.mapsUrl?.trim() ? (
              <div className="shrink-0">
                <a
                  href={item.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-editorial inline-flex items-center gap-1.5"
                >
                  <MapPin size={13} aria-hidden="true" />
                  Peta Lokasi
                </a>
              </div>
            ) : null}
          </motion.article>
        );
      })}
    </div>
  );
}

function EventDetailsGuestExtras() {
  const { extraEvents, calendarHref } = useGuestEvents();

  return (
    <>
      {extraEvents.map((event) => (
        <Fragment key={event.id}>
          <span aria-hidden="true" className="block w-px h-14 md:h-20 bg-[var(--border)] mx-auto my-12 md:my-16" />
          <EventBlock
            title={event.title}
            dateISO={event.dateISO}
            dayName={event.dayName}
            times={[{ label: "Waktu", value: event.time }]}
            venue={event.venue}
            address={event.address}
            mapsUrl={event.mapsUrl}
          />
        </Fragment>
      ))}

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
        variants={fadeUp}
        transition={easeOut}
        className="mt-14 md:mt-16 text-center"
      >
        <a href={calendarHref} className="btn-editorial">
          Tambah ke Kalender
        </a>
      </motion.div>
    </>
  );
}

export function EventDetails({
  sectionLabel = "Acara",
  layoutVariant,
  items,
  enableGuestExtraEvents = true,
  calendarHref,
}: EventDetailsProps = {}) {
  const { invitationSlug, renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const { akad, reception } = invitation.events;
  const resolvedCalendarHref =
    calendarHref ?? (invitationSlug ? `/i/${encodeURIComponent(invitationSlug)}/calendar.ics` : undefined);
  const resolvedItems: EventDetailsItem[] = items ?? [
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

  return (
    <section
      id="events"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)]"
    >
      <div className={`section-inner ${layoutVariant === "minimal" ? "max-w-4xl" : "max-w-2xl"}`}>
        <SectionHeader label={sectionLabel} />

        {layoutVariant === "timeline" ? (
          <SharedEventsTimelineView items={resolvedItems} />
        ) : layoutVariant === "minimal" ? (
          <SharedEventsMinimalView items={resolvedItems} />
        ) : layoutVariant === "cards" ? (
          <div className={`grid gap-6 ${resolvedItems.length > 1 ? "md:grid-cols-2 max-w-4xl mx-auto" : ""}`}>
            {resolvedItems.map((item) => (
              <EventBlock
                key={item.id}
                title={item.title}
                dateISO={item.dateISO}
                dayName={item.dayName}
                times={item.times}
                venue={item.venue}
                address={item.address}
                mapsUrl={item.mapsUrl}
                asCard
                isEditorMode={isEditorMode}
              />
            ))}
          </div>
        ) : (
          resolvedItems.map((item, idx) => (
            <Fragment key={item.id}>
              {idx > 0 && (
                <span aria-hidden="true" className="block w-px h-14 md:h-20 bg-[var(--border)] mx-auto my-12 md:my-16" />
              )}
              <EventBlock
                title={item.title}
                dateISO={item.dateISO}
                dayName={item.dayName}
                times={item.times}
                venue={item.venue}
                address={item.address}
                mapsUrl={item.mapsUrl}
                isEditorMode={isEditorMode}
              />
            </Fragment>
          ))
        )}

        {enableGuestExtraEvents && !isEditorMode ? (
          <EventDetailsGuestExtras />
        ) : resolvedCalendarHref ? (
          <motion.div
            initial={isEditorMode ? false : "hidden"}
            whileInView="visible"
            viewport={viewportOnce}
            variants={fadeUp}
            transition={easeOut}
            className="mt-14 md:mt-16 text-center"
          >
            <a href={resolvedCalendarHref} className="btn-editorial">
              Tambah ke Kalender
            </a>
          </motion.div>
        ) : null}
      </div>
    </section>
  );
}
