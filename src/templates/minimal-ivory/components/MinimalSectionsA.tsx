"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ArrowUpRight, Calendar } from "lucide-react";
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
import { MinimalIndexHeading } from "./MinimalMotifs";

export function MinimalCouple(props: TemplateCoupleProps) {
  const { renderMode, isEditorMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const isVerticalStack = layoutVariant === "portrait";

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner">
        <MinimalIndexHeading index="01" title={sectionLabel} />

        <div
          data-kn-role="modern-couple-grid"
          className={
            isVerticalStack
              ? "grid grid-cols-1 gap-8 max-w-xl mx-auto"
              : "grid grid-cols-1 md:grid-cols-2 border border-[var(--border)] divide-y md:divide-y-0 md:divide-x divide-[var(--border)]"
          }
        >
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            return (
              <motion.article
                key={`minimal-person-${idx}`}
                initial={isEditorMode ? false : "hidden"}
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.06 }}
                className="p-6 sm:p-8 flex flex-col gap-5 min-w-0 bg-[var(--bg-elevated)]/40"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                  <span className="eyebrow">{person.roleLabel}</span>
                  <span className="font-mono text-[10px] text-[var(--text-tertiary)]">
                    0{idx + 1}
                  </span>
                </div>

                <div
                  style={mediaCss.containerStyle}
                  className={`relative w-full overflow-hidden bg-[var(--muted)] ${
                    mediaCss.hasAspectOverride ? "" : "aspect-[4/5]"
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
                      sizes="(max-width: 768px) 90vw, 44vw"
                      placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                      blurDataURL={getBlurDataURL(person.photo)}
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--bg-secondary)] px-4 text-center">
                      <span className="font-mono text-2xl tracking-[0.2em] text-[var(--text-primary)]/60">
                        {person.displayName.charAt(0).toUpperCase() || "♡"}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
                        Foto belum diunggah
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <h3 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[var(--text-primary)] break-words">
                    {person.displayName}
                  </h3>
                  {person.fullName && person.fullName !== person.displayName && (
                    <p className="font-body text-xs text-[var(--text-tertiary)] break-words">
                      {person.fullName}
                    </p>
                  )}
                  {person.parents.length > 0 && (
                    <>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] pt-1">
                        {person.parentLabel}
                      </p>
                      <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                        {person.parents.join(" & ")}
                      </p>
                    </>
                  )}
                </div>

                {person.instagram && (
                  <div className="pt-1">
                    <a
                      href={person.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                    >
                      <span>Instagram</span>
                      <ArrowUpRight size={13} />
                    </a>
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function MinimalQuote(props: TemplateQuoteProps) {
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
        overlayClass="bg-[var(--bg-secondary)]/88"
        opacityClass="opacity-16"
      />
      <div className="section-inner relative z-[1]">
        <TemplateReveal
          personality="minimal"
          className="grid grid-cols-1 md:grid-cols-[0.25fr_0.75fr] gap-6 md:gap-12 border-t border-b border-[var(--border)] py-8 md:py-12 items-start"
        >
          <div className="space-y-2">
            <span className="font-display text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--text-tertiary)] block">
              Kutipan
            </span>
            {reference && <p className="eyebrow">{reference}</p>}
          </div>

          <div className="space-y-6 min-w-0">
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
                    className="font-display text-[clamp(1.35rem,3vw,1.9rem)] leading-[1.85] text-[var(--text-primary)] break-words"
                  >
                    {text}
                  </blockquote>
                )}
                {translation && (
                  <p className="font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed break-words">
                    {translation}
                  </p>
                )}
              </>
            )}
          </div>
        </TemplateReveal>
      </div>
    </section>
  );
}

export function MinimalCountdown(props: TemplateCountdownProps) {
  const { renderMode, displayDate, pastMessage, time } = useCountdownTimer(props);

  return (
    <section
      id="countdown"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner max-w-4xl">
        {time === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)]">
            Hitung mundur akan aktif setelah tanggal acara diatur.
          </p>
        ) : time.isPast ? (
          <p className="font-display text-2xl font-medium text-[var(--text-primary)]">
            {pastMessage}
          </p>
        ) : (
          <TemplateReveal personality="minimal" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow">Hitung Mundur</span>
              {displayDate && (
                <span className="font-mono text-xs text-[var(--text-tertiary)] break-words">{displayDate}</span>
              )}
            </div>
            <div
              role="timer"
              aria-label="Hitung mundur menuju hari pernikahan"
              className="grid grid-cols-3 border border-[var(--border)] divide-x divide-[var(--border)] bg-[var(--bg-elevated)]"
            >
              {[
                { value: time.days, label: "Hari" },
                { value: time.hours, label: "Jam" },
                { value: time.minutes, label: "Menit" },
              ].map((cell) => (
                <div key={cell.label} className="p-3 sm:p-7 flex flex-col items-center sm:items-start min-w-0">
                  <span className="font-display text-[clamp(1.75rem,6vw,4.25rem)] font-semibold leading-none tabular-nums tracking-tight text-[var(--text-primary)]">
                    {String(cell.value).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[var(--text-tertiary)] mt-2.5 sm:mt-3">
                    {cell.label}
                  </span>
                </div>
              ))}
            </div>
          </TemplateReveal>
        )}
      </div>
    </section>
  );
}

function MinimalGuestExtraEvents() {
  const { extraEvents, calendarHref } = useGuestEvents();
  return (
    <div className="mt-8 space-y-6">
      {extraEvents.map((event) => {
        const { day, month, year } = splitEventDate(event.dateISO);
        return (
          <div
            key={event.id}
            data-kn-role="modern-event-row"
            className="grid grid-cols-1 md:grid-cols-[0.3fr_0.4fr_0.3fr] gap-4 items-start"
          >
            <div>
              <p className="eyebrow">{event.title}</p>
              <p className="font-display text-xl font-medium tabular-nums text-[var(--text-primary)] mt-1">
                {String(day).padStart(2, "0")} {month} {year}
              </p>
            </div>
            <div className="min-w-0 space-y-1">
              <p className="font-body text-sm text-[var(--text-primary)]">{event.time}</p>
              <p className="font-display text-base font-medium text-[var(--text-primary)] break-words">
                {event.venue}
              </p>
              <p className="font-body text-xs text-[var(--text-secondary)] break-words">
                {event.address}
              </p>
            </div>
            <div className="md:text-right">
              <a
                href={event.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
              >
                Peta Lokasi
                <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
        );
      })}
      <div className="pt-4">
        <a href={calendarHref} className="btn-editorial inline-flex items-center gap-2 min-h-[44px]">
          <Calendar size={14} aria-hidden="true" />
          Tambah ke Kalender
        </a>
      </div>
    </div>
  );
}

export function MinimalEventDetails(props: TemplateEventDetailsProps) {
  const {
    renderMode,
    isEditorMode,
    sectionLabel,
    layoutVariant = "minimal",
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);

  const isCards = layoutVariant === "cards";
  const isTimeline = layoutVariant === "timeline";

  return (
    <section
      id="events"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner">
        <MinimalIndexHeading index="02" title={sectionLabel} />

        {resolvedItems.length === 0 ? (
          <p className="border-t border-[var(--border)] py-8 font-body text-sm text-[var(--text-secondary)]">
            Jadwal acara belum tersedia.
          </p>
        ) : (
          <div
            data-kn-events-layout={layoutVariant}
            className={
              isCards
                ? "grid grid-cols-1 md:grid-cols-2 gap-6"
                : isTimeline
                  ? "relative border-l border-[var(--border)] pl-5 sm:pl-8 space-y-6 max-w-3xl"
                  : ""
            }
          >
            {resolvedItems.map((item, idx) => {
              const { day, month, year, isValid } = splitEventDate(item.dateISO);
              const visibleTimes = item.times.filter((t) => Boolean(t.label?.trim() || t.value?.trim()));
              return (
                <motion.article
                  key={item.id}
                  data-kn-role="modern-event-row"
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.06 }}
                  className={
                    isCards
                      ? "border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4 min-w-0"
                      : isTimeline
                        ? "relative border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4 min-w-0"
                        : "grid grid-cols-1 md:grid-cols-[0.28fr_0.44fr_0.28fr] gap-5 md:gap-8 items-start"
                  }
                >
                  {isTimeline && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-[25px] sm:-left-[37px] top-7 h-2.5 w-2.5 bg-[var(--text-primary)]"
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <span
                      data-kn-role="modern-index"
                      className="font-mono text-xs text-[var(--accent)] block"
                    >
                      {String(idx + 1).padStart(2, "0")}
                      {item.dayName ? ` · ${item.dayName}` : ""}
                    </span>
                    <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
                      {isValid ? `${String(day).padStart(2, "0")} ${month} ${year}` : "Tanggal belum diatur"}
                    </p>
                  </div>

                  <div className="space-y-3 min-w-0">
                    <h3 className="font-display text-xl font-medium text-[var(--text-primary)] break-words">
                      {item.title || "Acara"}
                    </h3>
                    {visibleTimes.length > 0 && (
                      <div className="flex flex-wrap gap-x-6 gap-y-2">
                        {visibleTimes.map((slot, sIdx) => (
                          <div key={`${slot.label}-${slot.value}-${sIdx}`}>
                            <p className="eyebrow">{slot.label}</p>
                            <p className="font-body text-sm text-[var(--text-primary)] tabular-nums">
                              {slot.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                    {(item.venue || item.address) && (
                      <div className="pt-1">
                        {item.venue && (
                          <p className="font-body text-sm font-medium text-[var(--text-primary)] break-words">
                            {item.venue}
                          </p>
                        )}
                        {item.address && (
                          <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                            {item.address}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="md:text-right">
                    {item.mapsUrl && (
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                      >
                        <span>Buka Peta</span>
                        <ArrowUpRight size={13} />
                      </a>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {enableGuestExtraEvents ? (
          <MinimalGuestExtraEvents />
        ) : (
          resolvedCalendarHref && (
            <div className="mt-8">
              <a
                href={resolvedCalendarHref}
                className="btn-editorial inline-flex items-center gap-2 min-h-[44px]"
              >
                <Calendar size={14} aria-hidden="true" />
                Tambah ke Kalender
              </a>
            </div>
          )
        )}
      </div>
    </section>
  );
}

export function MinimalImageBreak({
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
      <div className="section-inner">
        <div
          style={containerStyle}
          className={`relative w-full overflow-hidden border border-[var(--border)] bg-[var(--muted)] ${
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
            sizes="(max-width: 1024px) 100vw, 1100px"
            placeholder={getBlurDataURL(image) ? "blur" : "empty"}
            blurDataURL={getBlurDataURL(image)}
          />
        </div>
        {caption && (
          <div className="mt-4 flex items-center justify-end border-b border-[var(--border-subtle)] pb-3">
            <p className="font-body text-sm text-[var(--text-secondary)] text-left sm:text-right break-words">
              {caption}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export function MinimalGallery(props: TemplateGalleryProps) {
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
        <MinimalIndexHeading index="03" title={sectionLabel} />

        {gallery.length === 0 ? (
          <p className="font-body text-sm text-[var(--text-secondary)] py-6">
            Galeri foto akan segera ditambahkan.
          </p>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameClassName="border border-[var(--border)] bg-[var(--bg-elevated)]"
            arrowClassName="bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
            activeThumbClassName="border-[var(--text-primary)] ring-1 ring-[var(--text-primary)] opacity-100"
            inactiveThumbClassName="border-[var(--border)] opacity-60 hover:opacity-100"
            counterClassName="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums shrink-0"
          />
        ) : (
          <div
            data-kn-role="modern-gallery-grid"
            data-kn-gallery-layout={layoutVariant}
            className={
              layoutVariant === "masonry"
                ? gallery.length === 1
                  ? "max-w-md"
                  : "columns-2 md:columns-3 gap-3 sm:gap-5 space-y-3 sm:space-y-5"
                : gallery.length === 1
                  ? "max-w-md grid grid-cols-1 gap-4"
                  : "grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5"
            }
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const aspectClass = mediaCss.hasAspectOverride
                ? ""
                : resolveGalleryAspectClass(
                    photo.aspect,
                    layoutVariant === "masonry" && index % 2 === 1 ? "aspect-[3/4]" : "aspect-square"
                  );
              return (
                <motion.button
                  key={`${photo.src}-${index}`}
                  type="button"
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : index * 0.03 }}
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Buka foto ${index + 1}: ${photo.alt}`}
                  className={`group border border-[var(--border)] bg-[var(--bg-elevated)] p-1.5 text-left cursor-pointer hover:border-[var(--text-primary)] transition-colors w-full ${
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
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        sizes="(max-width: 768px) 46vw, 31vw"
                        placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                        blurDataURL={getBlurDataURL(photo.src)}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-secondary)] px-3 text-center">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
                          Foto belum diunggah
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 px-1 text-[10px] font-mono text-[var(--text-tertiary)]">
                    <span>{String(index + 1).padStart(2, "0")}</span>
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
