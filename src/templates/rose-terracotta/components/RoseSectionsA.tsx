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
import { RoseDiamondFlourish } from "./RoseMotifs";

export function RoseCouple(props: TemplateCoupleProps) {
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
        <div className="text-center mb-12 md:mb-16 space-y-2.5">
          <p className="eyebrow">{sectionLabel}</p>
          <div className="flex justify-center">
            <RoseDiamondFlourish />
          </div>
        </div>

        <div
          data-kn-role="romantic-couple-grid"
          className={
            isVertical
              ? "grid grid-cols-1 gap-12 max-w-md mx-auto"
              : "grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-start"
          }
        >
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            const stagger = !isVertical && idx === 1;
            return (
              <motion.article
                key={`rose-person-${idx}`}
                data-kn-role={stagger ? "romantic-couple-stagger" : undefined}
                initial={isEditorMode ? false : "hidden"}
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.1 }}
                className={`${stagger ? "md:mt-14" : ""} flex flex-col items-center text-center min-w-0`}
              >
                <div
                  data-kn-role="romantic-frame"
                  className={`relative w-full max-w-[300px] rounded-t-full rounded-b-[14px] ${
                    mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                  }`}
                  style={
                    mediaCss.hasAspectOverride
                      ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
                      : undefined
                  }
                >
                  <div
                    className="relative w-full h-full overflow-hidden rounded-t-full rounded-b-[10px] bg-[var(--muted)]"
                    style={{ ...mediaCss.containerStyle, aspectRatio: undefined }}
                  >
                    {person.photo ? (
                      <Image
                        src={person.photo}
                        alt={person.displayName}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(person.photo)}
                        style={mediaCss.imgStyle}
                        className="object-cover object-top"
                        sizes="(max-width: 768px) 300px, 320px"
                        placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                        blurDataURL={getBlurDataURL(person.photo)}
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--bg-secondary)] px-4 text-center">
                        <span className="font-display text-3xl italic text-[var(--accent)]/75">
                          {person.displayName.charAt(0).toUpperCase() || "♡"}
                        </span>
                        <span className="font-body text-[10px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
                          Foto belum diunggah
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Overlapping Romantic Linen Name Card */}
                <div
                  data-kn-role="romantic-offset-panel"
                  className="-mt-7 relative z-10 w-[92%] sm:w-[90%] max-w-[280px] px-4 sm:px-5 py-4 space-y-1.5 shadow-sm min-w-0"
                >
                  <p className="eyebrow">{person.roleLabel}</p>
                  <h3 className="font-display text-2xl tracking-[0.015em] text-[var(--text-primary)] leading-tight break-words">
                    {person.displayName}
                  </h3>
                  {person.fullName && person.fullName !== person.displayName && (
                    <p className="font-body text-xs text-[var(--text-secondary)] break-words">
                      {person.fullName}
                    </p>
                  )}
                  {person.parents.length > 0 && (
                    <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                      {person.parentLabel} {person.parents.join(" & ")}
                    </p>
                  )}
                  {person.instagram && (
                    <a
                      href={person.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center min-h-[44px] px-2 pt-1 text-xs italic text-[var(--accent)] hover:underline underline-offset-4"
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

export function RoseQuote(props: TemplateQuoteProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const text = props.text ?? invitation.quote.quranic;
  const translation = props.translation ?? invitation.quote.quranicTranslation;
  const reference = props.reference ?? invitation.quote.quranicReference;

  const hasQuoteContent = Boolean(text.trim() || translation.trim() || reference.trim());

  return (
    <section
      data-kn-render-mode={renderMode}
      className="relative section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--bg-secondary)]/85"
        opacityClass="opacity-18"
      />
      <div className="section-inner max-w-3xl relative z-[1]">
        <TemplateReveal personality="artistic">
          <div
            data-kn-role="romantic-offset-panel"
            className="px-6 py-10 sm:px-12 sm:py-14 text-center space-y-6"
          >
          {!hasQuoteContent ? (
            <p className="font-display italic text-sm text-[var(--text-tertiary)]">
              Kutipan belum ditambahkan.
            </p>
          ) : (
            <>
              {text && (
                <blockquote
                  dir={props.dir ?? "rtl"}
                  lang={props.lang ?? "ar"}
                  className="font-display text-[clamp(1.4rem,3.6vw,2rem)] leading-[1.95] text-[var(--text-primary)] break-words"
                >
                  {text}
                </blockquote>
              )}
              {text && translation && (
                <div className="flex justify-center">
                  <RoseDiamondFlourish />
                </div>
              )}
              {translation && (
                <p className="font-display italic text-sm sm:text-base text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed break-words">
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

export function RoseCountdown(props: TemplateCountdownProps) {
  const { renderMode, displayDate, pastMessage, time } = useCountdownTimer(props);

  return (
    <section
      id="countdown"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl text-center">
        {time === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="font-display italic text-base text-[var(--text-secondary)]">
            Hitung mundur akan aktif setelah tanggal acara diatur.
          </p>
        ) : time.isPast ? (
          <p className="font-display text-2xl sm:text-3xl italic text-[var(--text-primary)]">
            {pastMessage}
          </p>
        ) : (
          <TemplateReveal personality="artistic" className="space-y-8">
            <p className="eyebrow">Menanti Hari Bahagia</p>
            <div
              role="timer"
              aria-label="Hitung mundur menuju hari pernikahan"
              className="grid grid-cols-3 gap-3 sm:gap-6 max-w-lg mx-auto"
            >
              {[
                { value: time.days, label: "Hari" },
                { value: time.hours, label: "Jam" },
                { value: time.minutes, label: "Menit" },
              ].map((cell) => (
                <div
                  key={cell.label}
                  data-kn-role="romantic-offset-panel"
                  className="py-5 px-2 sm:py-7 sm:px-5 flex flex-col items-center min-w-0"
                >
                  <span className="font-display italic text-[clamp(2rem,6vw,3.75rem)] leading-none tabular-nums text-[var(--text-primary)]">
                    {String(cell.value).padStart(2, "0")}
                  </span>
                  <span className="eyebrow mt-2.5 text-[10px] sm:text-xs !tracking-[0.14em] sm:!tracking-[0.2em]">{cell.label}</span>
                </div>
              ))}
            </div>
            {displayDate && (
              <p className="font-display italic text-sm text-[var(--text-secondary)]">
                {displayDate}
              </p>
            )}
          </TemplateReveal>
        )}
      </div>
    </section>
  );
}

function RoseGuestExtraEvents() {
  const { extraEvents, calendarHref } = useGuestEvents();
  return (
    <div className="mt-10 space-y-6">
      {extraEvents.map((event) => {
        const { day, month, year } = splitEventDate(event.dateISO);
        return (
          <div
            key={event.id}
            data-kn-role="romantic-offset-panel"
            className="p-6 sm:p-8 text-center space-y-3"
          >
            <p className="eyebrow">{event.title}</p>
            <p className="font-display text-2xl italic text-[var(--text-primary)] tabular-nums">
              {event.dayName}, {String(day).padStart(2, "0")} {month} {year}
            </p>
            <p className="font-body text-sm text-[var(--text-secondary)]">{event.time}</p>
            <p className="font-display text-lg text-[var(--text-primary)] break-words">
              {event.venue}
            </p>
            <p className="font-body text-xs text-[var(--text-secondary)] max-w-sm mx-auto break-words">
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
                Peta Lokasi
              </a>
            </div>
          </div>
        );
      })}
      <div className="text-center pt-2">
        <a href={calendarHref} className="btn-editorial inline-flex items-center gap-2 min-h-[44px]">
          <Calendar size={14} aria-hidden="true" />
          Tambah ke Kalender
        </a>
      </div>
    </div>
  );
}

export function RoseEventDetails(props: TemplateEventDetailsProps) {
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
        <div className="text-center mb-12 md:mb-16 space-y-2.5">
          <p className="eyebrow">{sectionLabel}</p>
          <div className="flex justify-center">
            <RoseDiamondFlourish />
          </div>
        </div>

        {resolvedItems.length === 0 ? (
          <p
            data-kn-role="romantic-offset-panel"
            className="p-8 text-center font-display italic text-base text-[var(--text-tertiary)] max-w-xl mx-auto"
          >
            Jadwal acara belum ditambahkan.
          </p>
        ) : (
          <div
            data-kn-role="romantic-events-grid"
            data-kn-events-layout={layoutVariant}
            className={
              isTimeline
                ? "relative border-l border-[var(--accent)]/40 pl-5 sm:pl-8 space-y-6 max-w-2xl mx-auto"
                : isMinimal
                  ? "max-w-2xl mx-auto divide-y divide-[var(--accent)]/25 border-y border-[var(--accent)]/25"
                  : resolvedItems.length > 1
                    ? "grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8"
                    : "max-w-xl mx-auto"
            }
          >
            {resolvedItems.map((item, idx) => {
              const { day, month, year, isValid } = splitEventDate(item.dateISO);
              const visibleTimes = item.times.filter(
                (slot) => slot.label.trim() || slot.value.trim()
              );
              return (
                <motion.article
                  key={`${item.id}-${idx}`}
                  data-kn-role={isMinimal ? undefined : "romantic-offset-panel"}
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.08 }}
                  className={
                    isMinimal
                      ? "py-8 text-center space-y-3 min-w-0"
                      : `relative p-6 sm:p-8 flex flex-col justify-between gap-6 min-w-0 ${
                          isTimeline ? "text-left" : "text-center"
                        }`
                  }
                >
                  {isTimeline && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-[27px] sm:-left-[39px] top-8 h-3 w-3 rounded-full bg-[var(--accent)] ring-4 ring-[var(--bg-primary)]"
                    />
                  )}
                  <div className="space-y-4">
                    <p className="eyebrow">{item.title || "Acara"}</p>
                    <div>
                      <p className="font-display text-3xl sm:text-4xl italic text-[var(--text-primary)] tabular-nums">
                        {isValid ? `${String(day).padStart(2, "0")} ${month} ${year}` : "Tanggal belum diatur"}
                      </p>
                      {isValid && item.dayName && (
                        <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
                          {item.dayName}
                        </p>
                      )}
                    </div>

                    {visibleTimes.length > 0 && (
                      <div className="border-y border-[var(--accent)]/25 py-3.5 space-y-1.5">
                        {visibleTimes.map((slot, slotIdx) => (
                          <p key={`${slot.label}-${slot.value}-${slotIdx}`} className="font-body text-sm text-[var(--text-primary)]">
                            {slot.label && (
                              <span className="italic text-[var(--text-tertiary)]">{slot.label}: </span>
                            )}
                            <span className="tabular-nums">{slot.value}</span>
                          </p>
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
                        Buka Peta
                      </a>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        )}

        {enableGuestExtraEvents ? (
          <RoseGuestExtraEvents />
        ) : (
          resolvedItems.length > 0 &&
          resolvedCalendarHref && (
            <div className="mt-10 text-center">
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

export function RoseImageBreak({
  image = invitation.breather.image,
  caption = invitation.breather.caption,
  mediaStyle,
}: TemplateImageBreakProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  if (!image?.trim()) return null;
  const { imgStyle, containerStyle, hasAspectOverride } = buildMediaStyleCss(mediaStyle);

  return (
    <section
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip py-10 sm:py-14"
    >
      <div className="section-inner max-w-4xl">
        <div data-kn-role="romantic-frame">
          <div
            style={containerStyle}
            className={`relative w-full overflow-hidden rounded-md bg-[var(--muted)] ${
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
              sizes="(max-width: 1024px) 100vw, 880px"
              placeholder={getBlurDataURL(image) ? "blur" : "empty"}
              blurDataURL={getBlurDataURL(image)}
            />
          </div>
        </div>
        {caption && (
          <p className="mt-6 text-center font-display italic text-base sm:text-xl text-[var(--text-secondary)] max-w-lg mx-auto break-words">
            {caption}
          </p>
        )}
      </div>
    </section>
  );
}

export function RoseGallery(props: TemplateGalleryProps) {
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
        <div className="text-center mb-12 md:mb-16 space-y-2.5">
          <p className="eyebrow">{sectionLabel}</p>
          <div className="flex justify-center">
            <RoseDiamondFlourish />
          </div>
        </div>

        {gallery.length === 0 ? (
          <p
            data-kn-role="romantic-offset-panel"
            className="p-8 text-center font-display italic text-base text-[var(--text-tertiary)] max-w-xl mx-auto"
          >
            Belum ada foto di galeri.
          </p>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameRole="romantic-frame"
            frameClassName="rounded-md"
            arrowClassName="rounded-full bg-[var(--bg-elevated)]/92 border border-[var(--accent)]/40 text-[var(--text-primary)] hover:border-[var(--accent)]"
            thumbClassName="rounded-sm"
            activeThumbClassName="border-[var(--accent)] ring-1 ring-[var(--accent)] opacity-100"
            inactiveThumbClassName="border-[var(--accent)]/25 opacity-60 hover:opacity-100"
          />
        ) : (
          <div
            data-kn-role="romantic-gallery-grid"
            data-kn-gallery-layout={layoutVariant}
            className={
              layoutVariant === "masonry"
                ? gallery.length === 1
                  ? "max-w-md mx-auto"
                  : "columns-1 sm:columns-2 lg:columns-3 gap-5 sm:gap-6 space-y-5 sm:space-y-6"
                : gallery.length === 1
                  ? "grid grid-cols-1 max-w-md mx-auto gap-5"
                  : gallery.length === 2
                    ? "grid grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto gap-5 sm:gap-6 items-start"
                    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-start"
            }
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const isLead = layoutVariant === "grid" && index === 0 && gallery.length >= 3;
              const aspectClass = mediaCss.hasAspectOverride
                ? ""
                : resolveGalleryAspectClass(
                    photo.aspect,
                    isLead
                      ? "aspect-[16/10]"
                      : layoutVariant === "masonry" && index % 2 === 1
                        ? "aspect-[3/4]"
                        : "aspect-[4/5]"
                  );
              return (
                <motion.button
                  key={`${photo.src}-${index}`}
                  type="button"
                  data-kn-role="romantic-photo"
                  data-kn-hero={isLead ? "true" : undefined}
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : index * 0.04 }}
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Buka foto ${index + 1}: ${photo.alt}`}
                  className={`group w-full text-left cursor-pointer ${
                    layoutVariant === "masonry"
                      ? "break-inside-avoid block"
                      : isLead
                        ? "sm:col-span-2 lg:col-span-3"
                        : ""
                  }`}
                >
                  <div
                    style={mediaCss.containerStyle}
                    className={`relative w-full overflow-hidden rounded-md bg-[var(--muted)] ${aspectClass}`}
                  >
                    {photo.src?.trim() ? (
                      <Image
                        src={photo.src}
                        alt={photo.alt || `Foto ${index + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(photo.src)}
                        style={mediaCss.imgStyle}
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes={isLead ? "92vw" : "(max-width: 768px) 90vw, 31vw"}
                        placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                        blurDataURL={getBlurDataURL(photo.src)}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-secondary)] px-3 text-center">
                        <span className="font-body text-xs italic text-[var(--text-tertiary)]">
                          Foto belum diunggah
                        </span>
                      </div>
                    )}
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
