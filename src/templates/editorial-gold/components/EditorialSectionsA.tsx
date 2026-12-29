"use client";

import Image from "next/image";
import { Calendar, MapPin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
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
import {
  EditorialBotanicalDivider,
  EditorialCardFlourish,
  EditorialFolioHeader,
  EditorialLaurelRibbon,
  EditorialWreathSeal,
} from "./EditorialMotifs";
import {
  EditorialAccentSettle,
  EditorialCropReveal,
  EditorialMaskReveal,
  EditorialPlateCurtain,
  EditorialRhythmItem,
} from "./EditorialMotion";
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";

export function EditorialCouple(props: TemplateCoupleProps) {
  const { renderMode, sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);

  const isPortraitStack = layoutVariant === "portrait";
  const isSideSpread = layoutVariant === "editorial";

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-5xl">
        <EditorialFolioHeader folio="01" title={sectionLabel} dividerVariant="botanical" />

        <div
          data-kn-role="editorial-couple-grid"
          className={
            isPortraitStack
              ? "grid grid-cols-1 gap-12 max-w-md mx-auto"
              : "grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 items-start"
          }
        >
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            const staggerClass = !isPortraitStack && idx === 1 ? "md:mt-16" : "";
            return (
              <article
                key={`editorial-person-${idx}`}
                data-kn-role="editorial-plate"
                data-kn-couple-stagger={idx === 1 && !isPortraitStack ? "true" : undefined}
                className={`relative py-6 ${staggerClass} ${
                  isSideSpread ? "grid grid-cols-1 sm:grid-cols-[0.9fr_1fr] gap-6 items-center" : "space-y-5"
                } min-w-0`}
              >
                <div className="relative">
                  <EditorialPlateCurtain side={idx === 0 ? "left" : "right"} delay={idx * 0.12}>
                    <div
                      style={mediaCss.containerStyle}
                      className={`relative w-full overflow-hidden bg-[var(--muted)] ${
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
                          sizes="(max-width: 768px) 90vw, 40vw"
                          placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                          blurDataURL={getBlurDataURL(person.photo)}
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--bg-secondary)] px-4 text-center">
                          <span className="font-display text-3xl text-[var(--accent)]/75">
                            {person.displayName.charAt(0).toUpperCase() || "♡"}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-tertiary)]">
                            Foto belum diunggah
                          </span>
                        </div>
                      )}
                    </div>
                  </EditorialPlateCurtain>
                  <EditorialAccentSettle
                    delay={0.22 + idx * 0.1}
                    tilt={idx === 0 ? -7 : 7}
                    className={`eg-edge-orn pointer-events-none hidden sm:block absolute -bottom-3 ${
                      idx === 0 ? "left-1" : "right-1"
                    } z-10 opacity-70`}
                  >
                    <EditorialLaurelRibbon flip={idx === 1} className="w-20 sm:w-24" />
                  </EditorialAccentSettle>
                </div>

                <EditorialRhythmItem
                  delay={0.14 + idx * 0.1}
                  x={idx === 0 ? -12 : 12}
                  y={10}
                  className="space-y-2.5 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                    <span className="eyebrow">{person.roleLabel}</span>
                    <span className="font-mono text-[10px] text-[var(--text-tertiary)]">
                      {idx === 0 ? "A" : "B"}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl leading-tight text-[var(--text-primary)] break-words">
                    {person.displayName}
                  </h3>
                  {person.fullName && person.fullName !== person.displayName && (
                    <p className="font-body text-xs text-[var(--text-tertiary)] break-words">
                      {person.fullName}
                    </p>
                  )}
                  {person.parents.length > 0 && (
                    <>
                      <p className="font-body text-xs uppercase tracking-[0.18em] text-[var(--text-tertiary)] pt-1">
                        {person.parentLabel}
                      </p>
                      <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed break-words">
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
                        className="btn-editorial inline-flex min-h-[44px] items-center"
                      >
                        Instagram
                      </a>
                    </div>
                  )}
                </EditorialRhythmItem>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function EditorialQuote(props: TemplateQuoteProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const text = props.text ?? invitation.quote.quranic;
  const translation = props.translation ?? invitation.quote.quranicTranslation;
  const reference = props.reference ?? invitation.quote.quranicReference;

  const hasQuoteContent = Boolean(text.trim() || translation.trim() || reference.trim());

  return (
    <section
      id="quote"
      data-kn-render-mode={renderMode}
      className="relative section bg-[var(--bg-secondary)] overflow-x-clip border-y border-[var(--border-subtle)]"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--bg-secondary)]/85"
        opacityClass="opacity-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.16]"
      >
        <EditorialWreathSeal className="eg-quote-wreath w-52 h-52 sm:w-72 sm:h-72" />
      </div>
      <div className="section-inner max-w-4xl relative z-[1]">
        <div className="py-4 md:py-8 text-center space-y-8">
          {!hasQuoteContent ? (
            <p className="font-body text-sm italic text-[var(--text-tertiary)]">
              Kutipan belum ditambahkan.
            </p>
          ) : (
            <>
              {text && (
                <EditorialMaskReveal from="bottom">
                  <blockquote
                    dir={props.dir ?? "rtl"}
                    lang={props.lang ?? "ar"}
                    className="font-display text-[clamp(1.45rem,3.6vw,2.15rem)] leading-[1.95] text-[var(--text-primary)] max-w-2xl mx-auto text-balance break-words"
                  >
                    {text}
                  </blockquote>
                </EditorialMaskReveal>
              )}

              {text && translation && (
                <EditorialAccentSettle delay={0.12} tilt={0} className="max-w-xs mx-auto">
                  <EditorialBotanicalDivider variant="botanical" className="w-36 sm:w-48" />
                </EditorialAccentSettle>
              )}

              {(translation || reference) && (
                <EditorialRhythmItem delay={0.18} y={10} className="space-y-4 max-w-xl mx-auto">
                  {translation && (
                    <p className="font-body text-sm sm:text-base italic leading-relaxed text-[var(--text-secondary)] break-words">
                      {translation}
                    </p>
                  )}
                  {reference && <p className="eyebrow">{reference}</p>}
                </EditorialRhythmItem>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function EditorialCountdown(props: TemplateCountdownProps) {
  const { renderMode, displayDate, pastMessage, time } = useCountdownTimer(props);

  return (
    <section
      id="countdown"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip border-y border-[var(--border-subtle)]"
    >
      <div className="section-inner max-w-3xl text-center">
        {time === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Hitung mundur akan aktif setelah tanggal acara diatur.
          </p>
        ) : time.isPast ? (
          <p className="font-display text-2xl md:text-3xl italic text-[var(--text-primary)]">
            {pastMessage}
          </p>
        ) : (
          <div className="space-y-7">
            <EditorialAccentSettle delay={0.05} tilt={0} className="max-w-xs mx-auto">
              <EditorialBotanicalDivider variant="lozenge" className="w-32 sm:w-40" />
            </EditorialAccentSettle>
            <div
              role="timer"
              aria-label="Hitung mundur menuju hari pernikahan"
              className="grid grid-cols-3 divide-x divide-[var(--border)] border-y border-[var(--border)] py-7 sm:py-9"
            >
              {[
                { value: time.days, label: "Hari" },
                { value: time.hours, label: "Jam" },
                { value: time.minutes, label: "Menit" },
              ].map((cell, idx) => (
                <EditorialRhythmItem
                  key={cell.label}
                  delay={0.08 + idx * 0.08}
                  y={16}
                  className="px-2 sm:px-6 flex flex-col items-center min-w-0"
                >
                  <span className="font-display text-[clamp(2.25rem,6.5vw,4.5rem)] tabular-nums leading-none text-[var(--text-primary)]">
                    {String(cell.value).padStart(2, "0")}
                  </span>
                  <span className="eyebrow mt-3 !tracking-[0.18em] sm:!tracking-[0.24em]">{cell.label}</span>
                </EditorialRhythmItem>
              ))}
            </div>
            {displayDate && (
              <EditorialMaskReveal from="center" delay={0.2}>
                <p className="eyebrow">{displayDate}</p>
              </EditorialMaskReveal>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function EditorialGuestExtraEvents() {
  const { extraEvents, calendarHref } = useGuestEvents();
  return (
    <div className="mt-10 border-t border-[var(--border)] divide-y divide-[var(--border)]">
      {extraEvents.map((event) => {
        const { day, month, year } = splitEventDate(event.dateISO);
        return (
          <div
            key={event.id}
            className="py-7 grid grid-cols-1 md:grid-cols-[0.38fr_0.62fr] gap-4 items-baseline"
          >
            <div>
              <p className="eyebrow">{event.title}</p>
              <p className="font-display text-2xl tabular-nums text-[var(--text-primary)] mt-1">
                {event.dayName}, {String(day).padStart(2, "0")} {month} {year}
              </p>
            </div>
            <div className="space-y-1.5 min-w-0">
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
      <div className="pt-8 text-center">
        <a href={calendarHref} className="btn-editorial inline-flex items-center gap-2 min-h-[44px]">
          <Calendar size={14} aria-hidden="true" />
          Tambah ke Kalender
        </a>
      </div>
    </div>
  );
}

export function EditorialEventDetails(props: TemplateEventDetailsProps) {
  const {
    renderMode,
    sectionLabel,
    layoutVariant,
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);

  const isMinimal = layoutVariant === "minimal";
  const isCards = layoutVariant === "cards";

  return (
    <section
      id="events"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-4xl">
        <EditorialFolioHeader folio="02" title={sectionLabel} dividerVariant="lozenge" />

        {resolvedItems.length === 0 ? (
          <p className="border-t border-[var(--border)] py-8 text-center font-body text-sm text-[var(--text-secondary)]">
            Jadwal acara belum tersedia.
          </p>
        ) : (
          <div
            data-kn-events-layout={layoutVariant ?? "timeline"}
            className={
              isCards
                ? "grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 border-t border-[var(--border)] pt-8"
                : isMinimal
                  ? "border-t border-[var(--border)] divide-y divide-[var(--border)]"
                  : "relative border-l border-[var(--border)] pl-5 sm:pl-8 space-y-10 ml-1 sm:ml-2"
            }
          >
            {resolvedItems.map((item, idx) => {
              const { day, month, year, isValid } = splitEventDate(item.dateISO);
              const visibleTimes = item.times.filter((t) => Boolean(t.label?.trim() || t.value?.trim()));
              return (
                <EditorialRhythmItem
                  key={item.id}
                  delay={idx * 0.09}
                  x={isCards ? (idx % 2 === 0 ? -12 : 12) : -10}
                  y={14}
                >
                  <article
                    data-kn-role="editorial-event-row"
                    className={
                      isCards
                        ? "relative overflow-hidden border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-7 space-y-5 min-w-0"
                        : isMinimal
                          ? "relative py-8 text-center space-y-4 min-w-0"
                          : "relative py-2 grid grid-cols-1 md:grid-cols-[0.42fr_0.58fr] gap-6 md:gap-10 items-start min-w-0"
                    }
                  >
                    {isCards && (
                      <EditorialAccentSettle delay={0.18 + idx * 0.08} tilt={-5}>
                        <EditorialCardFlourish
                          corner={idx % 2 === 0 ? "bottom-right" : "top-right"}
                          className="w-16 sm:w-20 opacity-50"
                        />
                      </EditorialAccentSettle>
                    )}
                    {!isCards && !isMinimal && (
                      <span
                        aria-hidden="true"
                        className="absolute -left-[25px] sm:-left-[37px] top-4 h-2.5 w-2.5 rotate-45 border border-[var(--accent)] bg-[var(--bg-primary)]"
                      />
                    )}
                    <div className="space-y-1.5 min-w-0">
                      <p className="eyebrow">{item.title || "Acara"}</p>
                      <p className="font-display text-[clamp(2rem,4vw,2.75rem)] leading-tight text-[var(--text-primary)] tabular-nums">
                        {isValid ? `${String(day).padStart(2, "0")} ${month} ${year}` : "Tanggal belum diatur"}
                      </p>
                      {item.dayName && (
                        <p className="font-body text-xs uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
                          {item.dayName}
                        </p>
                      )}
                    </div>

                    <div className="space-y-4 min-w-0 relative z-[1]">
                      {visibleTimes.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-[var(--border-subtle)] pb-4">
                          {visibleTimes.map((slot, sIdx) => (
                            <div key={`${slot.label}-${slot.value}-${sIdx}`}>
                              <p className="eyebrow">{slot.label}</p>
                              <p className="font-display text-lg text-[var(--text-primary)] tabular-nums mt-0.5">
                                {slot.value}
                              </p>
                            </div>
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
                            <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                              {item.address}
                            </p>
                          )}
                        </div>
                      )}
                      {item.mapsUrl && (
                        <div>
                          <a
                            href={item.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                          >
                            <MapPin size={13} aria-hidden="true" />
                            Lihat Lokasi
                          </a>
                        </div>
                      )}
                    </div>
                  </article>
                </EditorialRhythmItem>
              );
            })}
          </div>
        )}

        {enableGuestExtraEvents ? (
          <EditorialGuestExtraEvents />
        ) : (
          resolvedCalendarHref && (
            <div className="mt-10 border-t border-[var(--border-subtle)] pt-8 text-center">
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

export function EditorialImageBreak({
  image = invitation.breather.image,
  caption = invitation.breather.caption,
  mediaStyle,
}: TemplateImageBreakProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  if (!image?.trim()) {
    if (renderMode === "editor") {
      return (
        <section
          id="image-break"
          data-kn-render-mode={renderMode}
          className="bg-[var(--bg-primary)] overflow-x-clip border-y border-[var(--border-subtle)] py-10 text-center"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-tertiary)]">
            Pemisah Foto · Belum ada foto dipilih
          </p>
        </section>
      );
    }
    return null;
  }
  const { imgStyle, containerStyle, hasAspectOverride } = buildMediaStyleCss(mediaStyle);

  return (
    <section
      id="image-break"
      data-kn-render-mode={renderMode}
      className="bg-[var(--bg-primary)] overflow-x-clip border-y border-[var(--border-subtle)]"
    >
      <div
        style={containerStyle}
        className={`relative w-full overflow-hidden bg-[var(--muted)] ${
          hasAspectOverride
            ? "max-h-[82vh]"
            : "aspect-[4/5] sm:aspect-[16/10] md:aspect-[21/9] max-h-[70vh]"
        }`}
      >
        <Image
          src={image}
          alt={caption ?? ""}
          fill
          unoptimized={shouldUseUnoptimizedImage(image)}
          style={imgStyle}
          className="object-cover object-top"
          sizes="100vw"
          placeholder={getBlurDataURL(image) ? "blur" : "empty"}
          blurDataURL={getBlurDataURL(image)}
        />
      </div>
      {caption && (
        <div className="max-w-3xl mx-auto px-5 sm:px-6 py-6 sm:py-8 md:py-11 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-6 border-b border-[var(--border-subtle)]">
          <span className="font-mono text-[10px] tracking-[0.24em] text-[var(--accent)] shrink-0">
            CATATAN
          </span>
          <p className="font-display italic text-base md:text-lg text-[var(--text-secondary)] text-left sm:text-right break-words">
            {caption}
          </p>
        </div>
      )}
    </section>
  );
}

export function EditorialGallery(props: TemplateGalleryProps) {
  const {
    renderMode,
    isEditorMode,
    sectionLabel,
    layoutVariant,
    gallery,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  } = useGalleryLightbox(props);

  const isUniform = layoutVariant === "grid";

  return (
    <section
      id="gallery"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner max-w-6xl">
        <EditorialFolioHeader folio="03" title={sectionLabel} />

        {gallery.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-secondary)] py-6">
            Galeri foto akan segera ditambahkan.
          </p>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameClassName="border border-[var(--border)]"
            arrowClassName="border border-[var(--border)] bg-[var(--bg-primary)]/92 text-[var(--text-primary)] hover:border-[var(--accent)]"
            counterClassName="font-mono text-[10px] tracking-[0.2em] text-[var(--text-tertiary)] uppercase tabular-nums shrink-0"
          />
        ) : (
          <div
            data-kn-role="editorial-gallery-grid"
            data-kn-gallery-layout={layoutVariant ?? "masonry"}
            className={
              gallery.length === 1
                ? "max-w-md mx-auto grid grid-cols-1 gap-4"
                : isUniform
                  ? "grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6"
                  : "grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 items-start"
            }
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const isLeadSpread = !isUniform && gallery.length >= 3 && index === 0;
              const aspectClass = mediaCss.hasAspectOverride
                ? ""
                : resolveGalleryAspectClass(
                    photo.aspect,
                    isLeadSpread ? "aspect-[16/10]" : "aspect-[4/5]"
                  );
              return (
                <div
                  key={`${photo.src}-${index}`}
                  className={`group space-y-2 min-w-0 ${isLeadSpread ? "col-span-2 md:col-span-2" : ""}`}
                >
                  <button
                    type="button"
                    data-kn-hero={isLeadSpread ? "true" : undefined}
                    onClick={() => setSelectedIndex(index)}
                    aria-label={`Buka foto ${index + 1}: ${photo.alt}`}
                    className="block w-full text-left cursor-pointer border-b border-[var(--border)] pb-2"
                  >
                    <div
                      style={mediaCss.containerStyle}
                      className={`relative w-full overflow-hidden bg-[var(--muted)] ${aspectClass}`}
                    >
                      <EditorialCropReveal delay={index * 0.05} className="absolute inset-0">
                        {photo.src?.trim() ? (
                          <Image
                            src={photo.src}
                            alt={photo.alt || `Foto ${index + 1}`}
                            fill
                            unoptimized={shouldUseUnoptimizedImage(photo.src)}
                            style={mediaCss.imgStyle}
                            className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                            sizes="(max-width: 768px) 46vw, 32vw"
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
                      </EditorialCropReveal>
                    </div>
                  </button>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono tracking-[0.2em] text-[var(--text-tertiary)] uppercase">
                    <span>FIG. {String(index + 1).padStart(2, "0")}</span>
                    <span className="truncate">{photo.alt || "Galeri"}</span>
                  </div>
                </div>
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
