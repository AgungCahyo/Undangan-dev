"use client";

import Image from "next/image";
import { CalendarPlus, ExternalLink, MapPin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { splitEventDate } from "@/src/lib/event-date";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import type {
  TemplateCountdownProps,
  TemplateCoupleProps,
  TemplateEventDetailsProps,
  TemplateImageBreakProps,
  TemplateQuoteProps,
} from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useCountdownTimer,
  useResolvedCouple,
  useResolvedEvents,
} from "@/src/templates/shared/hooks";
import { BotanicalCornerStem, BotanicalSectionDivider, BotanicalSprig } from "./BotanicalMotifs";

export function BotanicalCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const people = [bride, groom];

  return (
    <section id="couple" data-kn-template-component="botanical-couple" className="section bg-[var(--bg-primary)]">
      <div className="section-inner">
        <div className="text-center max-w-xl mx-auto mb-10 md:mb-14">
          <p className="eyebrow mb-2">{sectionLabel}</p>
          <BotanicalSectionDivider />
        </div>

        <div
          data-kn-role="botanical-couple-grid"
          className={
            layoutVariant === "portrait"
              ? "max-w-lg mx-auto flex flex-col gap-10"
              : "max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start"
          }
        >
          {people.map((person, idx) => (
            <article
              key={`${person.fullName}-${idx}`}
              data-kn-role="botanical-card"
              className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-7 flex flex-col items-center text-center"
            >
              <div className="relative w-[min(11rem,68vw)] sm:w-52 aspect-[3/4] mb-6 overflow-hidden rounded-t-full rounded-b-xl border border-[var(--accent)]/35 bg-[var(--bg-secondary)]">
                {person.photo ? (
                  <Image
                    src={person.photo}
                    alt={person.displayName}
                    fill
                    sizes="(max-width: 640px) 70vw, 220px"
                    unoptimized={shouldUseUnoptimizedImage(person.photo)}
                    style={person.mediaCss.imgStyle}
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4 text-center">
                    <span className="font-display text-3xl italic text-[var(--accent)]/75">
                      {person.displayName.charAt(0).toUpperCase() || "♡"}
                    </span>
                    <span className="font-body text-[10px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
                      Foto belum diunggah
                    </span>
                  </div>
                )}
              </div>

              <p className="eyebrow mb-2">{person.roleLabel}</p>
              <h2 className="font-display text-3xl sm:text-4xl text-[var(--text-primary)] leading-tight break-words max-w-full">
                {person.displayName}
              </h2>
              {person.fullName && person.fullName !== person.displayName && (
                <p className="font-body text-xs sm:text-sm text-[var(--text-tertiary)] mt-1 break-words max-w-full">
                  {person.fullName}
                </p>
              )}

              {person.parents.length > 0 && (
                <div className="border-t border-[var(--border-subtle)] pt-4 mt-5 w-full space-y-1">
                  <p className="font-body text-[11px] uppercase tracking-[0.18em] text-[var(--accent)] mb-1">
                    {person.parentLabel}
                  </p>
                  {person.parents.map((p, pIdx) => (
                    <p key={`${p}-${pIdx}`} className="font-body text-xs sm:text-sm text-[var(--text-secondary)] break-words">
                      {p}
                    </p>
                  ))}
                </div>
              )}

              {person.instagram && (
                <a
                  href={person.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-1.5 min-h-[44px] px-2 font-body text-xs text-[var(--accent)] hover:underline"
                >
                  <span>Instagram</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BotanicalQuote({
  text = invitation.quote.quranic,
  translation = invitation.quote.quranicTranslation,
  reference = invitation.quote.quranicReference,
  dir = "rtl",
  lang = "ar",
  backdropImage,
  backdropStyle,
}: TemplateQuoteProps) {
  const mediaCss = buildMediaStyleCss(backdropStyle);
  const hasQuoteContent = Boolean(text?.trim() || translation?.trim() || reference?.trim());
  return (
    <section
      data-kn-template-component="botanical-quote"
      className="relative section bg-[var(--bg-secondary)] overflow-hidden"
    >
      {backdropImage?.trim() && (
        <div aria-hidden="true" className="absolute inset-0 opacity-15 pointer-events-none">
          <Image
            src={backdropImage}
            alt=""
            fill
            sizes="100vw"
            unoptimized={shouldUseUnoptimizedImage(backdropImage)}
            style={mediaCss.imgStyle}
            className="object-cover"
          />
        </div>
      )}
      <div className="section-inner relative z-10">
        <div className="max-w-2xl mx-auto border border-[var(--accent)]/25 bg-[var(--bg-elevated)]/92 rounded-[24px] px-6 pt-9 pb-7 sm:p-10 text-center space-y-5 relative">
          <BotanicalCornerStem className="pointer-events-none absolute top-2.5 left-2.5 w-7 h-7 sm:top-3 sm:left-3 sm:w-10 sm:h-10 text-[var(--accent)]/35" />
          <BotanicalSprig className="w-12 h-6 mx-auto text-[var(--accent)]" />
          {!hasQuoteContent ? (
            <p className="font-body text-sm italic text-[var(--text-tertiary)]">
              Kutipan belum ditambahkan.
            </p>
          ) : (
            <>
              {text && (
                <blockquote
                  dir={dir}
                  lang={lang}
                  className="font-display text-xl sm:text-2xl md:text-3xl leading-[1.8] text-[var(--text-primary)] break-words"
                >
                  {text}
                </blockquote>
              )}
              {translation && (
                <p className="font-body text-sm sm:text-base italic text-[var(--text-secondary)] leading-relaxed break-words">
                  {translation}
                </p>
              )}
              {reference && <p className="eyebrow">{reference}</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function BotanicalEvents(props: TemplateEventDetailsProps) {
  const { sectionLabel, layoutVariant, resolvedItems, resolvedCalendarHref } =
    useResolvedEvents(props);

  return (
    <section id="events" data-kn-template-component="botanical-events" className="section bg-[var(--bg-primary)]">
      <div className="section-inner">
        <div className="text-center max-w-xl mx-auto mb-10 md:mb-12">
          <p className="eyebrow mb-2">{sectionLabel}</p>
          <BotanicalSectionDivider />
        </div>

        {resolvedItems.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-secondary)]">
            Jadwal acara belum tersedia.
          </p>
        ) : (
          <div
            data-kn-role="botanical-event-grid"
            className={
              layoutVariant === "timeline"
                ? "max-w-2xl mx-auto space-y-6"
                : resolvedItems.length === 1
                  ? "max-w-lg mx-auto grid grid-cols-1 gap-6"
                  : "max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
            }
          >
            {resolvedItems.map((ev) => {
              const { day, month, year, isValid } = splitEventDate(ev.dateISO);
              const visibleTimes = ev.times.filter((t) => Boolean(t.label?.trim() || t.value?.trim()));
              return (
                <article
                  key={ev.id}
                  data-kn-role="botanical-card"
                  className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 flex flex-col justify-between text-center gap-6"
                >
                  <div className="space-y-3">
                    <span className="eyebrow text-[var(--accent)]">{ev.title || "Acara"}</span>
                    <div className="inline-flex flex-col items-center justify-center rounded-t-full border border-[var(--accent)]/35 bg-[var(--bg-secondary)] px-5 sm:px-6 py-4 mx-auto min-w-[130px] max-w-full">
                      {isValid ? (
                        <>
                          {ev.dayName && (
                            <span className="font-body text-[11px] uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
                              {ev.dayName}
                            </span>
                          )}
                          <span className="font-display text-4xl sm:text-5xl text-[var(--text-primary)] leading-none my-1 tabular-nums">
                            {String(day).padStart(2, "0")}
                          </span>
                          <span className="font-body text-xs text-[var(--text-secondary)]">
                            {month} {year}
                          </span>
                        </>
                      ) : (
                        <span className="font-body text-xs text-[var(--text-tertiary)] py-2">
                          Tanggal belum diatur
                        </span>
                      )}
                    </div>
                  </div>

                  {visibleTimes.length > 0 && (
                    <div className="space-y-2 border-y border-[var(--border-subtle)] py-4">
                      {visibleTimes.map((t, tIdx) => (
                        <p key={`${t.label}-${tIdx}`} className="font-body text-sm text-[var(--text-primary)] tabular-nums">
                          {t.label ? <span className="text-[var(--text-tertiary)]">{t.label}: </span> : null}
                          {t.value}
                        </p>
                      ))}
                    </div>
                  )}

                  {(ev.venue || ev.address) && (
                    <div className="space-y-2 min-w-0">
                      {ev.venue && (
                        <p className="font-display text-xl sm:text-2xl text-[var(--text-primary)] break-words">
                          {ev.venue}
                        </p>
                      )}
                      {ev.address && (
                        <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                          {ev.address}
                        </p>
                      )}
                    </div>
                  )}

                  {ev.mapsUrl && (
                    <div>
                      <a
                        href={ev.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-editorial inline-flex items-center gap-2 min-h-[44px]"
                      >
                        <MapPin size={14} aria-hidden="true" />
                        <span>Peta Lokasi</span>
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {resolvedCalendarHref && (
          <div className="mt-10 text-center">
            <a
              href={resolvedCalendarHref}
              className="inline-flex items-center gap-2 min-h-[44px] px-3 font-body text-xs uppercase tracking-[0.18em] text-[var(--accent)] hover:underline"
            >
              <CalendarPlus size={15} aria-hidden="true" />
              <span>Simpan ke Kalender</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

export function BotanicalCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time: remaining } = useCountdownTimer(props);
  const units = remaining
    ? [
        { label: "Hari", value: remaining.days },
        { label: "Jam", value: remaining.hours },
        { label: "Menit", value: remaining.minutes },
        { label: "Detik", value: remaining.seconds },
      ]
    : [];

  return (
    <section
      data-kn-template-component="botanical-countdown"
      className="section bg-[var(--bg-secondary)]"
    >
      <div className="section-inner text-center max-w-3xl mx-auto">
        <p className="eyebrow mb-2">Menuju Hari Bahagia</p>
        {displayDate && (
          <p className="font-body text-sm text-[var(--text-secondary)] mb-8">{displayDate}</p>
        )}

        {remaining === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : remaining.isUnset ? (
          <p className="font-body text-sm text-[var(--text-secondary)] mt-4">
            Hitung mundur akan aktif setelah tanggal acara diatur.
          </p>
        ) : !remaining.isPast ? (
          <div data-kn-role="botanical-countdown-grid" className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="rounded-t-full rounded-b-2xl border border-[var(--accent)]/35 bg-[var(--bg-elevated)] py-5 px-3 sm:py-6 sm:px-4 flex flex-col items-center justify-center min-w-0"
              >
                <span className="font-display text-4xl sm:text-5xl text-[var(--text-primary)] tabular-nums leading-none">
                  {String(unit.value).padStart(2, "0")}
                </span>
                <span className="eyebrow mt-3">{unit.label}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="font-display italic text-2xl text-[var(--accent)]">{pastMessage}</p>
        )}
      </div>
    </section>
  );
}

export function BotanicalImageBreak({
  image = invitation.breather.image,
  caption = invitation.breather.caption,
  mediaStyle,
}: TemplateImageBreakProps) {
  if (!image?.trim()) return null;
  const mediaCss = buildMediaStyleCss(mediaStyle);
  return (
    <section data-kn-template-component="botanical-image-break" className="section bg-[var(--bg-primary)]">
      <div className="section-inner max-w-5xl mx-auto">
        <figure className="overflow-hidden rounded-[24px] border border-[var(--accent)]/25 bg-[var(--bg-elevated)] p-3">
          <div
            style={mediaCss.containerStyle}
            className="relative w-full aspect-[4/3] sm:aspect-[16/9] overflow-hidden rounded-[18px] bg-[var(--bg-secondary)]"
          >
            <Image
              src={image}
              alt={caption ?? "Foto prewedding"}
              fill
              sizes="(max-width: 1024px) 95vw, 1024px"
              unoptimized={shouldUseUnoptimizedImage(image)}
              style={mediaCss.imgStyle}
              className="object-cover"
            />
          </div>
          {caption && (
            <figcaption className="pt-4 pb-2 text-center font-body text-xs sm:text-sm italic text-[var(--text-secondary)] break-words">
              {caption}
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  );
}
