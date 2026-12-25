"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { Calendar, MapPin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";
import { splitEventDate } from "@/src/lib/event-date";
import { useGuestEvents } from "@/src/hooks/useGuestEvents";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import type {
  TemplateCountdownProps,
  TemplateCoupleProps,
  TemplateEventDetailsProps,
  TemplateGalleryProps,
  TemplateImageBreakProps,
  TemplateQuoteProps,
} from "@/src/templates/shared/contracts";
import {
  TemplateGalleryCarousel,
  TemplateGalleryLightbox,
  resolveGalleryAspectClass,
  shouldUseUnoptimizedImage,
  useCountdownTimer,
  useGalleryLightbox,
  useResolvedCouple,
  useResolvedEvents,
} from "@/src/templates/shared/hooks";
import { TemplateReveal, TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";
import { CoastalHorizonRule, CoastalSectionBanner } from "./CoastalMotifs";

export function CoastalCouple(props: TemplateCoupleProps) {
  const { renderMode, isEditorMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const isVertical = layoutVariant === "portrait";

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-5xl">
        <CoastalSectionBanner title={sectionLabel} />

        <div
          data-kn-role="gala-couple-grid"
          className={
            isVertical
              ? "grid grid-cols-1 gap-10 max-w-md mx-auto"
              : "grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10"
          }
        >
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            return (
              <motion.article
                key={`coastal-person-${idx}`}
                data-kn-role="gala-card"
                initial={isEditorMode ? false : "hidden"}
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.08 }}
                className="flex flex-col min-w-0"
              >
                <div
                  data-kn-role="gala-date-band"
                  className="px-5 py-2.5 flex items-center justify-between text-[10px] font-display uppercase tracking-[0.24em]"
                >
                  <span>{person.roleLabel}</span>
                  <span>0{idx + 1}</span>
                </div>

                <div className="p-5 sm:p-6 flex flex-col gap-5 items-center text-center flex-1">
                  <div
                    style={mediaCss.containerStyle}
                    className={`relative w-full max-w-[280px] overflow-hidden border border-[var(--border)] bg-[var(--muted)] ${
                      mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                    }`}
                  >
                    {person.photo ? (
                      <Image
                        src={person.photo}
                        alt={person.displayName}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(person.photo)}
                        style={mediaCss.imgStyle}
                        className="object-cover object-top"
                        sizes="(max-width: 768px) 280px, 320px"
                        placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                        blurDataURL={getBlurDataURL(person.photo)}
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--bg-secondary)] px-4 text-center">
                        <span className="font-display text-3xl tracking-[0.18em] text-[var(--accent)]/80">
                          {person.displayName.charAt(0).toUpperCase() || "♡"}
                        </span>
                        <span className="font-display text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                          Foto belum diunggah
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 min-w-0 w-full">
                    <h3 className="font-display text-2xl sm:text-[1.65rem] uppercase tracking-[0.04em] text-[var(--text-primary)] break-words">
                      {person.displayName}
                    </h3>
                    {person.fullName && person.fullName !== person.displayName && (
                      <p className="font-body text-xs text-[var(--text-secondary)] break-words">
                        {person.fullName}
                      </p>
                    )}
                    {person.parents.length > 0 && (
                      <>
                        <p className="font-body text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">
                          {person.parentLabel}
                        </p>
                        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                          {person.parents.join(" & ")}
                        </p>
                      </>
                    )}
                  </div>

                  {person.instagram && (
                    <a
                      href={person.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-editorial min-h-[44px]"
                    >
                      Instagram
                    </a>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function CoastalQuote(props: TemplateQuoteProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const text = props.text ?? invitation.quote.quranic;
  const translation = props.translation ?? invitation.quote.quranicTranslation;
  const reference = props.reference ?? invitation.quote.quranicReference;

  const hasQuoteContent = Boolean(text.trim() || translation.trim() || reference.trim());

  return (
    <section
      id="quote"
      data-kn-render-mode={renderMode}
      className="relative section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--bg-secondary)]/85"
        opacityClass="opacity-18"
      />
      <div className="section-inner max-w-4xl relative z-[1]">
        <TemplateReveal personality="formal">
          <div
            data-kn-role="gala-card"
            className="p-6 sm:p-10 md:p-12 text-center space-y-6"
          >
          <div className="flex justify-center">
            <CoastalHorizonRule />
          </div>
          {!hasQuoteContent ? (
            <p className="font-body text-sm text-[var(--text-tertiary)]">
              Kutipan belum ditambahkan.
            </p>
          ) : (
            <>
              {text && (
                <blockquote
                  dir={props.dir ?? "rtl"}
                  lang={props.lang ?? "ar"}
                  className="font-display text-[clamp(1.35rem,3.3vw,1.95rem)] leading-[1.95] text-[var(--text-primary)] break-words"
                >
                  {text}
                </blockquote>
              )}
              {translation && (
                <p className="font-body text-sm sm:text-base italic leading-relaxed text-[var(--text-secondary)] max-w-xl mx-auto break-words">
                  {translation}
                </p>
              )}
              {reference && <p className="eyebrow">{reference}</p>}
            </>
          )}
          </div>
        </TemplateReveal>
      </div>
    </section>
  );
}

export function CoastalCountdown(props: TemplateCountdownProps) {
  const { renderMode, displayDate, pastMessage, time } = useCountdownTimer(props);

  return (
    <section
      id="countdown"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner max-w-3xl text-center">
        {time === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="font-display text-xs uppercase tracking-[0.18em] text-[var(--text-secondary)]">
            Hitung mundur akan aktif setelah tanggal acara diatur.
          </p>
        ) : time.isPast ? (
          <p className="font-display text-2xl uppercase tracking-[0.06em] text-[var(--text-primary)]">
            {pastMessage}
          </p>
        ) : (
          <TemplateReveal personality="formal">
            <div
              data-kn-role="gala-card"
              className="overflow-hidden"
            >
            {displayDate && (
              <div data-kn-role="gala-date-band" className="px-4 py-2.5">
                <p className="font-display text-xs uppercase tracking-[0.18em] sm:tracking-[0.26em] break-words">{displayDate}</p>
              </div>
            )}
            <div
              role="timer"
              aria-label="Hitung mundur menuju hari pernikahan"
              className="grid grid-cols-3 divide-x divide-[var(--border)] py-6 sm:py-8"
            >
              {[
                { value: time.days, label: "Hari" },
                { value: time.hours, label: "Jam" },
                { value: time.minutes, label: "Menit" },
              ].map((cell) => (
                <div key={cell.label} className="px-2 sm:px-6 flex flex-col items-center min-w-0">
                  <span className="font-display text-[clamp(1.85rem,6vw,4rem)] leading-none tabular-nums text-[var(--text-primary)]">
                    {String(cell.value).padStart(2, "0")}
                  </span>
                  <span className="eyebrow mt-3 !tracking-[0.16em] sm:!tracking-[0.28em]">{cell.label}</span>
                </div>
              ))}
            </div>
            </div>
          </TemplateReveal>
        )}
      </div>
    </section>
  );
}

function CoastalGuestExtraEvents() {
  const { extraEvents, calendarHref } = useGuestEvents();
  return (
    <div className="mt-10 space-y-6">
      {extraEvents.map((event) => {
        const { day, month, year } = splitEventDate(event.dateISO);
        return (
          <div
            key={event.id}
            data-kn-role="gala-event-card"
            className="grid grid-cols-1 md:grid-cols-[200px_1fr] border border-[var(--text-primary)]/30 bg-[var(--bg-elevated)]"
          >
            <div
              data-kn-role="gala-date-band"
              className="p-6 flex flex-col items-center justify-center text-center"
            >
              <span className="font-display text-4xl tabular-nums">{String(day).padStart(2, "0")}</span>
              <span className="font-display text-xs uppercase tracking-[0.22em] mt-1">
                {month} {year}
              </span>
              <span className="font-body text-[11px] opacity-80 mt-1">{event.dayName}</span>
            </div>
            <div className="p-6 space-y-2 min-w-0">
              <p className="eyebrow">{event.title}</p>
              <p className="font-body text-sm text-[var(--text-primary)]">{event.time}</p>
              <p className="font-display text-lg text-[var(--text-primary)] break-words">
                {event.venue}
              </p>
              <p className="font-body text-xs text-[var(--text-secondary)] break-words">
                {event.address}
              </p>
              <div className="pt-2">
                <a
                  href={event.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                >
                  <MapPin size={13} aria-hidden="true" />
                  Buka Peta
                </a>
              </div>
            </div>
          </div>
        );
      })}
      <div className="text-center pt-2">
        <a href={calendarHref} className="btn-editorial inline-flex items-center gap-2 min-h-[44px]">
          <Calendar size={14} aria-hidden="true" />
          Simpan ke Kalender
        </a>
      </div>
    </div>
  );
}

export function CoastalEventDetails(props: TemplateEventDetailsProps) {
  const {
    renderMode,
    isEditorMode,
    sectionLabel,
    layoutVariant = "cards",
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);

  const isTimeline = layoutVariant === "timeline";
  const isMinimal = layoutVariant === "minimal";

  return (
    <section
      id="events"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-4xl">
        <CoastalSectionBanner title={sectionLabel} />

        {resolvedItems.length === 0 ? (
          <p
            data-kn-role="gala-card"
            className="p-8 text-center font-body text-sm text-[var(--text-tertiary)]"
          >
            Jadwal acara belum ditambahkan.
          </p>
        ) : (
          <div
            data-kn-events-layout={layoutVariant}
            className={
              isTimeline
                ? "relative border-l-2 border-[var(--text-primary)]/40 pl-5 sm:pl-8 space-y-6 max-w-3xl mx-auto"
                : isMinimal
                  ? "max-w-2xl mx-auto divide-y divide-[var(--border)] border-y border-[var(--border)]"
                  : "space-y-6"
            }
          >
            {resolvedItems.map((item, idx) => {
              const { day, month, year, isValid } = splitEventDate(item.dateISO);
              const visibleTimes = item.times.filter(
                (slot) => slot.label.trim() || slot.value.trim()
              );
              if (isMinimal) {
                return (
                  <motion.article
                    key={`${item.id}-${idx}`}
                    initial={isEditorMode ? false : "hidden"}
                    whileInView="visible"
                    viewport={viewportOnce}
                    variants={fadeUp}
                    transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.08 }}
                    className="py-8 text-center space-y-3 min-w-0"
                  >
                    <p className="eyebrow">{item.title || "Acara"}</p>
                    <p className="font-display text-3xl sm:text-4xl uppercase tracking-[0.04em] text-[var(--text-primary)] tabular-nums">
                      {isValid ? `${String(day).padStart(2, "0")} ${month} ${year}` : "Tanggal belum diatur"}
                    </p>
                    {isValid && item.dayName && (
                      <p className="font-display text-xs uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
                        {item.dayName}
                      </p>
                    )}
                    {visibleTimes.length > 0 && (
                      <p className="font-body text-sm text-[var(--text-primary)] tabular-nums">
                        {visibleTimes.map((s) => [s.label, s.value].filter(Boolean).join(": ")).join(" · ")}
                      </p>
                    )}
                    {item.venue && (
                      <p className="font-display text-lg text-[var(--text-primary)] break-words">{item.venue}</p>
                    )}
                    {item.address && (
                      <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto break-words">
                        {item.address}
                      </p>
                    )}
                    {item.mapsUrl && (
                      <div className="pt-2">
                        <a
                          href={item.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                        >
                          <MapPin size={13} aria-hidden="true" />
                          Buka Peta Lokasi
                        </a>
                      </div>
                    )}
                  </motion.article>
                );
              }
              return (
                <motion.article
                  key={`${item.id}-${idx}`}
                  data-kn-role="gala-event-card"
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.08 }}
                  className="relative grid grid-cols-1 md:grid-cols-[210px_1fr] border border-[var(--text-primary)]/30 bg-[var(--bg-elevated)]"
                >
                  {isTimeline && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-[27px] sm:-left-[39px] top-8 h-3 w-3 bg-[var(--accent)] ring-4 ring-[var(--bg-primary)]"
                    />
                  )}
                  <div
                    data-kn-role="gala-date-band"
                    className="p-6 flex flex-col items-center justify-center text-center"
                  >
                    {isValid ? (
                      <>
                        {item.dayName && (
                          <span className="font-display text-[10px] uppercase tracking-[0.26em] opacity-80">
                            {item.dayName}
                          </span>
                        )}
                        <span className="font-display text-4xl sm:text-5xl tabular-nums mt-1 leading-none">
                          {String(day).padStart(2, "0")}
                        </span>
                        <span className="font-display text-xs uppercase tracking-[0.22em] mt-2">
                          {month} {year}
                        </span>
                      </>
                    ) : (
                      <span className="font-display text-[11px] uppercase tracking-[0.16em] opacity-80">
                        Tanggal belum diatur
                      </span>
                    )}
                  </div>

                  <div className="p-6 sm:p-7 flex flex-col justify-between gap-5 min-w-0">
                    <div className="space-y-3">
                      <h3 className="font-display text-xl sm:text-2xl uppercase tracking-[0.04em] text-[var(--text-primary)] break-words">
                        {item.title || "Acara"}
                      </h3>
                      {visibleTimes.length > 0 && (
                        <div className="flex flex-wrap gap-x-8 gap-y-2 border-y border-[var(--border-subtle)] py-3">
                          {visibleTimes.map((slot, slotIdx) => (
                            <div key={`${slot.label}-${slot.value}-${slotIdx}`}>
                              {slot.label && <p className="eyebrow">{slot.label}</p>}
                              <p className="font-body text-sm text-[var(--text-primary)] tabular-nums mt-0.5">
                                {slot.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                      {(item.venue || item.address) && (
                        <div className="space-y-1">
                          {item.venue && (
                            <p className="font-display text-lg text-[var(--text-primary)] break-words">
                              {item.venue}
                            </p>
                          )}
                          {item.address && (
                            <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                              {item.address}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {item.mapsUrl && (
                      <div>
                        <a
                          href={item.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                        >
                          <MapPin size={13} aria-hidden="true" />
                          Buka Peta Lokasi
                        </a>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {enableGuestExtraEvents ? (
          <CoastalGuestExtraEvents />
        ) : (
          resolvedItems.length > 0 &&
          resolvedCalendarHref && (
            <div className="mt-10 text-center">
              <a
                href={resolvedCalendarHref}
                className="btn-editorial inline-flex items-center gap-2 min-h-[44px]"
              >
                <Calendar size={14} aria-hidden="true" />
                Simpan ke Kalender
              </a>
            </div>
          )
        )}
      </div>
    </section>
  );
}

export function CoastalImageBreak({
  image = invitation.breather.image,
  caption = invitation.breather.caption,
  mediaStyle,
}: TemplateImageBreakProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  if (!image?.trim()) return null;
  const { imgStyle, containerStyle, hasAspectOverride } = buildMediaStyleCss(mediaStyle);

  return (
    <section
      id="image-break"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip py-10 sm:py-14"
    >
      <div className="section-inner max-w-5xl">
        <div data-kn-role="gala-card" className="p-2">
          <div
            style={containerStyle}
            className={`relative w-full overflow-hidden bg-[var(--muted)] ${
              hasAspectOverride ? "max-h-[75vh]" : "aspect-[4/3] sm:aspect-[16/9]"
            }`}
          >
            <Image
              src={image}
              alt={caption ?? ""}
              fill
              unoptimized={shouldUseUnoptimizedImage(image)}
              style={imgStyle}
              className="object-cover object-center"
              sizes="(max-width: 1024px) 100vw, 1000px"
              placeholder={getBlurDataURL(image) ? "blur" : "empty"}
              blurDataURL={getBlurDataURL(image)}
            />
          </div>
          {caption && (
            <div
              data-kn-role="gala-date-band"
              className="px-5 py-3 text-center font-display text-xs uppercase tracking-[0.18em] break-words"
            >
              {caption}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function CoastalGallery(props: TemplateGalleryProps) {
  const {
    renderMode,
    isEditorMode,
    sectionLabel,
    layoutVariant = "grid",
    gallery,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  } = useGalleryLightbox(props);

  return (
    <section
      id="gallery"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner">
        <CoastalSectionBanner title={sectionLabel} />

        {gallery.length === 0 ? (
          <p
            data-kn-role="gala-card"
            className="p-8 text-center font-body text-sm text-[var(--text-tertiary)] max-w-xl mx-auto"
          >
            Belum ada foto di galeri.
          </p>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameRole="gala-card"
            frameClassName="p-2"
            arrowClassName="bg-[var(--bg-elevated)]/95 border border-[var(--text-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]"
            activeThumbClassName="border-[var(--text-primary)] ring-1 ring-[var(--text-primary)] opacity-100"
            inactiveThumbClassName="border-[var(--border)] opacity-60 hover:opacity-100"
            counterClassName="font-display text-[11px] uppercase tracking-[0.2em] text-[var(--text-tertiary)] tabular-nums shrink-0"
          />
        ) : (
          <div
            data-kn-role="gala-gallery-grid"
            data-kn-gallery-layout={layoutVariant}
            className={
              layoutVariant === "masonry"
                ? gallery.length === 1
                  ? "max-w-md mx-auto"
                  : "columns-1 sm:columns-2 lg:columns-3 gap-5 sm:gap-6 space-y-5 sm:space-y-6"
                : gallery.length === 1
                  ? "grid grid-cols-1 max-w-md mx-auto gap-5"
                  : gallery.length === 2
                    ? "grid grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto gap-5 sm:gap-6"
                    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
            }
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const aspectClass = mediaCss.hasAspectOverride
                ? ""
                : resolveGalleryAspectClass(
                    photo.aspect,
                    layoutVariant === "masonry" && index % 2 === 1 ? "aspect-[3/4]" : "aspect-[4/3]"
                  );
              return (
                <motion.button
                  key={`${photo.src}-${index}`}
                  type="button"
                  data-kn-role="gala-card"
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : index * 0.04 }}
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Buka foto ${index + 1}: ${photo.alt}`}
                  className={`group p-2 text-left cursor-pointer w-full ${
                    layoutVariant === "masonry" ? "break-inside-avoid block" : ""
                  }`}
                >
                  <div
                    style={mediaCss.containerStyle}
                    className={`relative w-full overflow-hidden bg-[var(--muted)] ${aspectClass}`}
                  >
                    {photo.src?.trim() ? (
                      <Image
                        src={photo.src}
                        alt={photo.alt || `Foto ${index + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(photo.src)}
                        style={mediaCss.imgStyle}
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 768px) 90vw, 31vw"
                        placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                        blurDataURL={getBlurDataURL(photo.src)}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-secondary)] px-3 text-center">
                        <span className="font-display text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                          Foto belum diunggah
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="pt-2 px-1 flex items-center justify-between text-[10px] font-display uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
                    <span>Plate {String(index + 1).padStart(2, "0")}</span>
                    <span className="truncate ml-2">{photo.alt || "Galeri"}</span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {!isEditorMode && (
        <TemplateGalleryLightbox
          gallery={gallery}
          selectedIndex={selectedIndex}
          onClose={() => setSelectedIndex(null)}
          onPrev={handlePrevious}
          onNext={handleNext}
        />
      )}
    </section>
  );
}
