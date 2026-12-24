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
import { BurgundyRoyalDivider, BurgundySectionHeader } from "./BurgundyMotifs";

export function BurgundyCouple(props: TemplateCoupleProps) {
  const { renderMode, isEditorMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const isVertical = layoutVariant === "portrait";

  const renderRoyalPerson = (person: typeof bride, idx: number) => {
    const mediaCss = buildMediaStyleCss(person.mediaStyle);
    return (
      <motion.article
        key={`burgundy-person-${idx}`}
        initial={isEditorMode ? false : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: "some" }}
        variants={fadeUp}
        transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.1 }}
        className="flex flex-col items-center text-center space-y-5 min-w-0"
      >
        <div
          data-kn-role="luxury-double-frame"
          className={`w-full max-w-[270px] ${
            mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
          }`}
          style={
            mediaCss.hasAspectOverride
              ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
              : undefined
          }
        >
          <div
            data-kn-role="luxury-double-inner"
            className="relative w-full h-full bg-[var(--muted)] overflow-hidden"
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
                sizes="(max-width: 768px) 270px, 300px"
                placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                blurDataURL={getBlurDataURL(person.photo)}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--bg-secondary)] px-4 text-center">
                <span className="font-display text-3xl text-[var(--accent)]/80">
                  {person.displayName.charAt(0).toUpperCase() || "♡"}
                </span>
                <span className="font-body text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                  Foto belum diunggah
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-1.5 min-w-0">
          <p className="eyebrow">{person.roleLabel}</p>
          <h3 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)] leading-tight break-words">
            {person.displayName}
          </h3>
          {person.fullName && person.fullName !== person.displayName && (
            <p className="font-body text-sm text-[var(--text-secondary)] break-words">
              {person.fullName}
            </p>
          )}
          {person.parents.length > 0 && (
            <>
              <p className="font-body text-sm italic text-[var(--text-tertiary)]">
                {person.parentLabel}
              </p>
              <p className="font-body text-base text-[var(--text-secondary)] leading-relaxed max-w-xs mx-auto break-words">
                {person.parents.join(" & ")}
              </p>
            </>
          )}
          {person.instagram && (
            <div className="pt-1">
              <a
                href={person.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-editorial inline-flex min-h-[44px]"
              >
                Instagram
              </a>
            </div>
          )}
        </div>
      </motion.article>
    );
  };

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-5xl">
        <BurgundySectionHeader title={sectionLabel} />

        <div
          data-kn-role="luxury-couple-grid"
          className={
            isVertical
              ? "grid grid-cols-1 gap-12 max-w-md mx-auto"
              : "grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-10 lg:gap-12"
          }
        >
          {renderRoyalPerson(bride, 0)}

          {!isVertical && (
            <div className="flex flex-col items-center justify-center gap-3 py-2" aria-hidden="true">
              <span data-kn-role="luxury-couple-divider-line" className="hidden lg:block w-px h-14 bg-[var(--accent)]/45" />
              <span
                data-kn-role="luxury-crest"
                className="h-14 w-14 flex items-center justify-center text-2xl text-[var(--accent)] bg-[var(--bg-elevated)]"
              >
                &amp;
              </span>
              <span data-kn-role="luxury-couple-divider-line" className="hidden lg:block w-px h-14 bg-[var(--accent)]/45" />
            </div>
          )}

          {renderRoyalPerson(groom, 1)}
        </div>
      </div>
    </section>
  );
}

export function BurgundyQuote(props: TemplateQuoteProps) {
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
      <div className="section-inner max-w-4xl relative z-[1]">
        <TemplateReveal personality="ceremonial">
          <div data-kn-role="luxury-double-frame">
            <div
              data-kn-role="luxury-double-inner"
              className="px-6 py-10 sm:px-12 sm:py-14 text-center space-y-6"
            >
            <div className="flex justify-center">
              <BurgundyRoyalDivider />
            </div>
            {!hasQuoteContent ? (
              <p className="font-body italic text-sm text-[var(--text-tertiary)]">
                Kutipan belum ditambahkan.
              </p>
            ) : (
              <>
                {text && (
                  <blockquote
                    dir={props.dir ?? "rtl"}
                    lang={props.lang ?? "ar"}
                    className="font-display text-[clamp(1.4rem,3.6vw,2.05rem)] leading-[1.95] text-[var(--text-primary)] break-words"
                  >
                    {text}
                  </blockquote>
                )}
                {translation && (
                  <p className="font-body text-base sm:text-lg italic leading-relaxed text-[var(--text-secondary)] max-w-xl mx-auto break-words">
                    {translation}
                  </p>
                )}
                {reference && <p className="eyebrow">{reference}</p>}
              </>
            )}
          </div>
          </div>
        </TemplateReveal>
      </div>
    </section>
  );
}

export function BurgundyCountdown(props: TemplateCountdownProps) {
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
          <p className="font-body text-sm italic text-[var(--text-secondary)]">
            Hitung mundur akan aktif setelah tanggal acara diatur.
          </p>
        ) : time.isPast ? (
          <p className="font-display text-2xl sm:text-3xl italic text-[var(--text-primary)]">
            {pastMessage}
          </p>
        ) : (
          <TemplateReveal personality="ceremonial">
            <div data-kn-role="luxury-double-frame">
              <div data-kn-role="luxury-double-inner" className="p-6 sm:p-10 space-y-6">
              {displayDate && <p className="eyebrow">{displayDate}</p>}
              <div
                role="timer"
                aria-label="Hitung mundur menuju hari pernikahan"
                className="grid grid-cols-3 divide-x divide-[var(--border)]"
              >
                {[
                  { value: time.days, label: "Hari" },
                  { value: time.hours, label: "Jam" },
                  { value: time.minutes, label: "Menit" },
                ].map((cell) => (
                  <div key={cell.label} className="px-2 sm:px-6 flex flex-col items-center min-w-0">
                    <span className="font-display text-[clamp(2rem,6vw,4.1rem)] leading-none tabular-nums text-[var(--text-primary)]">
                      {String(cell.value).padStart(2, "0")}
                    </span>
                    <span className="eyebrow mt-3 !tracking-[0.16em] sm:!tracking-[0.3em]">{cell.label}</span>
                  </div>
                ))}
              </div>
              </div>
            </div>
          </TemplateReveal>
        )}
      </div>
    </section>
  );
}

function BurgundyGuestExtraEvents() {
  const { extraEvents, calendarHref } = useGuestEvents();
  return (
    <div className="mt-10 space-y-6">
      {extraEvents.map((event) => {
        const { day, month, year } = splitEventDate(event.dateISO);
        return (
          <div key={event.id} data-kn-role="luxury-double-frame">
            <div
              data-kn-role="luxury-double-inner"
              className="p-6 sm:p-8 text-center space-y-3"
            >
              <p className="eyebrow">{event.title}</p>
              <p className="font-display text-2xl text-[var(--text-primary)] tabular-nums">
                {event.dayName}, {String(day).padStart(2, "0")} {month} {year}
              </p>
              <p className="font-body text-base text-[var(--text-secondary)]">{event.time}</p>
              <p className="font-display text-lg text-[var(--text-primary)] break-words">
                {event.venue}
              </p>
              <p className="font-body text-sm text-[var(--text-secondary)] max-w-sm mx-auto break-words">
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

export function BurgundyEventDetails(props: TemplateEventDetailsProps) {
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
        <BurgundySectionHeader title={sectionLabel} />

        {resolvedItems.length === 0 ? (
          <div data-kn-role="luxury-double-frame" className="max-w-2xl mx-auto">
            <p
              data-kn-role="luxury-double-inner"
              className="p-8 text-center font-body italic text-base text-[var(--text-tertiary)]"
            >
              Jadwal acara belum ditambahkan.
            </p>
          </div>
        ) : (
          <div
            data-kn-role="luxury-events-grid"
            data-kn-events-layout={layoutVariant}
            className={
              isTimeline
                ? "relative border-l-2 border-[var(--accent)]/45 pl-5 sm:pl-8 space-y-6 max-w-2xl mx-auto"
                : isMinimal
                  ? "max-w-2xl mx-auto divide-y divide-[var(--accent)]/30 border-y border-[var(--accent)]/30"
                  : resolvedItems.length > 1
                    ? "grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8"
                    : "max-w-2xl mx-auto"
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
                    <p className="font-display text-3xl sm:text-4xl text-[var(--text-primary)] tabular-nums">
                      {isValid ? `${String(day).padStart(2, "0")} ${month} ${year}` : "Tanggal belum diatur"}
                    </p>
                    {isValid && item.dayName && (
                      <p className="font-body text-sm italic text-[var(--text-tertiary)]">{item.dayName}</p>
                    )}
                    {visibleTimes.length > 0 && (
                      <p className="font-body text-base text-[var(--text-primary)] tabular-nums">
                        {visibleTimes.map((s) => [s.label, s.value].filter(Boolean).join(": ")).join(" · ")}
                      </p>
                    )}
                    {item.venue && (
                      <p className="font-display text-xl text-[var(--text-primary)] break-words">{item.venue}</p>
                    )}
                    {item.address && (
                      <p className="font-body text-sm text-[var(--text-secondary)] max-w-md mx-auto break-words">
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
                  data-kn-role="luxury-double-frame"
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.08 }}
                  className="relative min-w-0"
                >
                  {isTimeline && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-[28px] sm:-left-[40px] top-8 h-3 w-3 rotate-45 border border-[var(--accent)] bg-[var(--bg-primary)]"
                    />
                  )}
                  <div
                    data-kn-role="luxury-double-inner"
                    className="p-6 sm:p-8 text-center flex flex-col justify-between gap-6 h-full"
                  >
                    <div className="space-y-4">
                      <p className="eyebrow">{item.title || "Acara"}</p>
                      <BurgundyRoyalDivider className="mx-auto" />
                      <div>
                        <p className="font-display text-3xl sm:text-4xl text-[var(--text-primary)] tabular-nums">
                          {isValid ? `${String(day).padStart(2, "0")} ${month} ${year}` : "Tanggal belum diatur"}
                        </p>
                        {isValid && item.dayName && (
                          <p className="font-body text-sm italic text-[var(--text-tertiary)] mt-1">
                            {item.dayName}
                          </p>
                        )}
                      </div>

                      {visibleTimes.length > 0 && (
                        <div className="border-y border-[var(--accent)]/30 py-3.5 space-y-1.5">
                          {visibleTimes.map((slot, slotIdx) => (
                            <p key={`${slot.label}-${slot.value}-${slotIdx}`} className="font-body text-base text-[var(--text-primary)]">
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
                            <p className="font-display text-xl text-[var(--text-primary)] break-words">
                              {item.venue}
                            </p>
                          )}
                          {item.address && (
                            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed break-words">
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
          <BurgundyGuestExtraEvents />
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

export function BurgundyImageBreak({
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
        <div data-kn-role="luxury-double-frame">
          <div data-kn-role="luxury-double-inner" className="p-2">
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
                sizes="(max-width: 1024px) 100vw, 880px"
                placeholder={getBlurDataURL(image) ? "blur" : "empty"}
                blurDataURL={getBlurDataURL(image)}
              />
            </div>
          </div>
        </div>
        {caption && (
          <p className="mt-6 text-center font-body italic text-base sm:text-xl text-[var(--text-secondary)] max-w-lg mx-auto break-words">
            {caption}
          </p>
        )}
      </div>
    </section>
  );
}

export function BurgundyGallery(props: TemplateGalleryProps) {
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
        <BurgundySectionHeader title={sectionLabel} />

        {gallery.length === 0 ? (
          <div data-kn-role="luxury-double-frame" className="max-w-xl mx-auto">
            <p
              data-kn-role="luxury-double-inner"
              className="p-8 text-center font-body italic text-base text-[var(--text-tertiary)]"
            >
              Belum ada foto di galeri.
            </p>
          </div>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameRole="luxury-double-frame"
            frameClassName="p-1.5"
            arrowClassName="bg-[var(--bg-elevated)]/92 border-2 border-[var(--accent)]/60 text-[var(--text-primary)] hover:border-[var(--accent)]"
            activeThumbClassName="border-[var(--accent)] ring-1 ring-[var(--accent)] opacity-100"
            inactiveThumbClassName="border-[var(--accent)]/30 opacity-60 hover:opacity-100"
          />
        ) : (
          <div
            data-kn-role="luxury-gallery-grid"
            data-kn-gallery-layout={layoutVariant}
            className={
              layoutVariant === "masonry"
                ? gallery.length === 1
                  ? "max-w-md mx-auto"
                  : "columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6"
                : gallery.length === 1
                  ? "grid grid-cols-1 max-w-md mx-auto gap-6"
                  : gallery.length === 2
                    ? "grid grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto gap-6 sm:gap-7"
                    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7"
            }
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const aspectClass = mediaCss.hasAspectOverride
                ? ""
                : resolveGalleryAspectClass(
                    photo.aspect,
                    layoutVariant === "masonry" && index % 2 === 1 ? "aspect-[3/4]" : "aspect-[4/5]"
                  );
              return (
                <motion.button
                  key={`${photo.src}-${index}`}
                  type="button"
                  data-kn-role="luxury-double-frame"
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : index * 0.04 }}
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Buka foto ${index + 1}: ${photo.alt}`}
                  className={`group text-left cursor-pointer w-full ${
                    layoutVariant === "masonry" ? "break-inside-avoid block" : ""
                  }`}
                >
                  <div data-kn-role="luxury-double-inner" className="p-1.5">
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
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                          sizes="(max-width: 768px) 90vw, 31vw"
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
