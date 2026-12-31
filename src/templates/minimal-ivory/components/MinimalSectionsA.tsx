"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ArrowUpRight, Calendar } from "lucide-react";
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
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";
import {
  ATELIER_EASE,
  ATELIER_VIEWPORT,
  MinimalBotanicalReveal,
  MinimalBotanicalSeal,
  MinimalCallaLily,
  MinimalEucalyptusBranch,
  MinimalGypsophilaSpray,
  MinimalIndexHeading,
  MinimalJasmineCorner,
  MinimalWhiteOrchid,
  MinimalWildflowerSprig,
  MinimalWindowLightShadow,
} from "./MinimalMotifs";

export function MinimalCouple(props: TemplateCoupleProps) {
  const { renderMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const isVerticalStack = layoutVariant === "portrait";

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      className="section bg-[#FAF8F2] mi-paper-grain overflow-x-clip"
    >
      <MinimalWindowLightShadow className="opacity-55" />
      <div className="section-inner max-w-5xl relative z-[1]">
        <MinimalIndexHeading eyebrow="Mempelai" title={sectionLabel} motif="eucalyptus" />

        <div
          data-kn-role="modern-couple-grid"
          className={
            isVerticalStack
              ? "grid grid-cols-1 gap-12 max-w-md mx-auto"
              : "grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12"
          }
        >
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            return (
              <MinimalBotanicalReveal
                key={`minimal-person-${idx}`}
                variant="petal-mask"
                delay={idx * 0.12}
                className="flex flex-col items-center text-center min-w-0"
              >
                <article className="relative mi-paper-layer rounded-[12px] p-6 sm:p-9 w-full flex flex-col gap-5 items-center text-center">
                  <MinimalJasmineCorner
                    corner={idx === 0 ? "tl" : "tr"}
                    className={`mi-edge-orn hidden sm:block absolute top-1 ${idx === 0 ? "left-1" : "right-1"} w-16 h-auto opacity-42`}
                  />

                  <p className="eyebrow">{person.roleLabel}</p>

                  <div className="relative w-full max-w-[238px] sm:max-w-[260px] mx-auto">
                    {idx === 0 ? (
                      <MinimalEucalyptusBranch
                        sway
                        className="mi-edge-orn hidden sm:block absolute bottom-1 -left-12 -rotate-12 w-20 sm:w-24 h-auto opacity-80"
                      />
                    ) : (
                      <MinimalGypsophilaSpray
                        sway
                        className="mi-edge-orn hidden sm:block absolute bottom-1 -right-12 rotate-6 w-22 sm:w-26 h-auto opacity-80"
                      />
                    )}
                    <div
                      style={mediaCss.containerStyle}
                      className={`relative w-full overflow-hidden mi-arch-mask border border-[#8A806F]/38 p-1.5 bg-[#FAF8F2] ${
                        mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                      }`}
                    >
                      <div className="relative w-full h-full overflow-hidden mi-arch-mask bg-[#EEE8DC]">
                        {person.photo ? (
                          <Image
                            src={person.photo}
                            alt={person.displayName}
                            fill
                            unoptimized={shouldUseUnoptimizedImage(person.photo)}
                            style={mediaCss.imgStyle}
                            className="object-cover object-top"
                            sizes="(max-width: 768px) 260px, 320px"
                            placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                            blurDataURL={getBlurDataURL(person.photo)}
                          />
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#EEE8DC] px-4 text-center">
                            <MinimalWhiteOrchid className="w-14 h-auto opacity-85" />
                            <span className="font-display italic text-3xl text-[#34352E]/75">
                              {person.displayName.charAt(0).toUpperCase() || "♡"}
                            </span>
                            <span className="font-body text-[11px] uppercase tracking-[0.14em] text-[#8A806F]">
                              Foto belum diunggah
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 min-w-0 pt-1">
                    <h3 className="font-display text-3xl sm:text-[2.1rem] leading-[1.12] text-[#34352E] break-words">
                      {person.displayName}
                    </h3>
                    {person.fullName && person.fullName !== person.displayName && (
                      <p className="font-body text-sm text-[#59554B] break-words">
                        {person.fullName}
                      </p>
                    )}
                    {person.parents.length > 0 && (
                      <div className="pt-2 space-y-1">
                        <p className="eyebrow">{person.parentLabel}</p>
                        <p className="font-body text-sm text-[#59554B] leading-relaxed break-words">
                          {person.parents.join(" & ")}
                        </p>
                      </div>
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

                  <MinimalWildflowerSprig className="w-8 opacity-55 pt-1" />
                </article>
              </MinimalBotanicalReveal>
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
      className="relative section bg-[#EEE8DC] overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#EEE8DC]/88"
        opacityClass="opacity-16"
      />
      <div className="section-inner max-w-3xl relative z-[1]">
        <MinimalBotanicalReveal variant="breeze">
          <div className="relative mi-blind-emboss rounded-[12px] bg-[#FCFBF7]/86 px-6 py-10 sm:px-12 sm:py-14 text-center space-y-6">
            <MinimalJasmineCorner corner="bl" className="hidden sm:block absolute bottom-1.5 left-1.5 w-14 opacity-36" />
            <MinimalJasmineCorner corner="br" className="hidden sm:block absolute bottom-1.5 right-1.5 w-14 opacity-36" />
            <div className="flex justify-center">
              <MinimalWhiteOrchid className="w-16 sm:w-20 h-auto" />
            </div>

            {!hasQuoteContent ? (
              <p className="font-body text-sm text-[#797265]">Kutipan belum ditambahkan.</p>
            ) : (
              <>
                {text && (
                  <blockquote
                    dir={props.dir ?? "rtl"}
                    lang={props.lang ?? "ar"}
                    className="font-display text-[clamp(1.45rem,3.2vw,2.05rem)] leading-[1.7] text-[#34352E] break-words"
                  >
                    {text}
                  </blockquote>
                )}
                {translation && (
                  <p className="font-body text-sm sm:text-base italic text-[#59554B] leading-relaxed max-w-xl mx-auto break-words">
                    {translation}
                  </p>
                )}
                {reference && <p className="eyebrow pt-1">{reference}</p>}
              </>
            )}
          </div>
        </MinimalBotanicalReveal>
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
      className="relative section bg-[#FAF8F2] overflow-x-clip"
    >
      <MinimalCallaLily className="mi-edge-orn hidden lg:block absolute left-8 bottom-6 w-20 opacity-45 -rotate-6" />
      <MinimalGypsophilaSpray className="mi-edge-orn hidden lg:block absolute right-8 top-10 w-24 opacity-40" />
      <div className="section-inner max-w-3xl text-center relative z-[1]">
        {time === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="eyebrow">Hitung mundur akan aktif setelah tanggal acara diatur.</p>
        ) : time.isPast ? (
          <p className="font-display text-3xl text-[#34352E]">{pastMessage}</p>
        ) : (
          <MinimalBotanicalReveal variant="gentle-scale" className="space-y-6">
            <div className="space-y-2 flex flex-col items-center">
              <MinimalBotanicalSeal className="w-12 opacity-85" inView />
              <p className="eyebrow">Menuju Hari Bahagia</p>
              {displayDate && (
                <p className="font-display italic text-xl text-[#59554B] break-words">{displayDate}</p>
              )}
            </div>

            <div
              role="timer"
              aria-label="Hitung mundur menuju hari pernikahan"
              className="relative grid grid-cols-3 divide-x divide-[#8A806F]/22 mi-paper-layer rounded-full max-w-xl mx-auto py-6 sm:py-8 px-4"
            >
              {[
                { value: time.days, label: "Hari" },
                { value: time.hours, label: "Jam" },
                { value: time.minutes, label: "Menit" },
              ].map((cell) => (
                <div key={cell.label} className="px-2 sm:px-5 flex flex-col items-center min-w-0">
                  <span className="font-display text-[clamp(2rem,5.8vw,3.85rem)] font-normal leading-none tabular-nums text-[#34352E]">
                    {String(cell.value).padStart(2, "0")}
                  </span>
                  <span className="eyebrow mt-2 !tracking-[0.14em] sm:!tracking-[0.22em]">
                    {cell.label}
                  </span>
                </div>
              ))}
            </div>
          </MinimalBotanicalReveal>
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
              <p className="font-display text-2xl tabular-nums text-[#34352E] mt-1">
                {String(day).padStart(2, "0")} {month} {year}
              </p>
            </div>
            <div className="min-w-0 space-y-1">
              <p className="font-body text-sm text-[#34352E]">{event.time}</p>
              <p className="font-display text-lg text-[#34352E] break-words">{event.venue}</p>
              <p className="font-body text-sm text-[#59554B] break-words">{event.address}</p>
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
      <div className="pt-4 text-center">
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
      className="section bg-[#EEE8DC]/72 mi-paper-grain overflow-x-clip"
    >
      <div className="section-inner max-w-4xl">
        <MinimalIndexHeading eyebrow="Rangkaian Acara" title={sectionLabel} motif="cosmos" />

        {resolvedItems.length === 0 ? (
          <p className="border-t border-[#8A806F]/25 py-8 text-center font-body text-sm text-[#59554B]">
            Jadwal acara belum tersedia.
          </p>
        ) : (
          <div
            data-kn-events-layout={layoutVariant}
            className={
              isCards
                ? "grid grid-cols-1 md:grid-cols-2 gap-6"
                : isTimeline
                  ? "relative border-l border-[#8A806F]/35 pl-5 sm:pl-8 space-y-6 max-w-3xl mx-auto"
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
                  initial={isEditorMode ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={ATELIER_VIEWPORT}
                  transition={{ duration: 0.78, delay: isEditorMode ? 0 : idx * 0.08, ease: ATELIER_EASE }}
                  className={
                    isCards
                      ? "relative mi-paper-layer rounded-[12px] p-6 sm:p-8 space-y-4 min-w-0 text-center"
                      : isTimeline
                        ? "relative mi-paper-layer rounded-[12px] p-6 space-y-4 min-w-0"
                        : "grid grid-cols-1 md:grid-cols-[0.28fr_0.44fr_0.28fr] gap-5 md:gap-8 items-start"
                  }
                >
                  {isTimeline && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-[25px] sm:-left-[37px] top-8 h-2.5 w-2.5 rounded-full bg-[#8A806F] ring-4 ring-[#EEE8DC]"
                    />
                  )}
                  {(isCards || isTimeline) && (
                    idx % 2 === 0 ? (
                      <MinimalJasmineCorner corner="tr" className="hidden sm:block absolute top-1.5 right-1.5 w-12 opacity-36" />
                    ) : (
                      <MinimalCallaLily className="hidden sm:block absolute top-2 right-3 w-10 opacity-40" />
                    )
                  )}
                  <div className="space-y-1 min-w-0">
                    <span
                      data-kn-role="modern-index"
                      className="text-sm text-[#8A806F] block"
                    >
                      {item.dayName || `Bagian ${String(idx + 1).padStart(2, "0")}`}
                    </span>
                    <p className="font-display text-3xl sm:text-[2.1rem] tabular-nums text-[#34352E] leading-tight">
                      {isValid ? `${String(day).padStart(2, "0")} ${month} ${year}` : "Tanggal belum diatur"}
                    </p>
                  </div>

                  <div className="space-y-3 min-w-0">
                    <h3 className="font-display text-2xl text-[#34352E] break-words">
                      {item.title || "Acara"}
                    </h3>
                    {visibleTimes.length > 0 && (
                      <div className={`flex flex-wrap gap-x-6 gap-y-2 ${isCards ? "justify-center" : ""}`}>
                        {visibleTimes.map((slot, sIdx) => (
                          <div key={`${slot.label}-${slot.value}-${sIdx}`}>
                            <p className="eyebrow">{slot.label}</p>
                            <p className="font-body text-sm text-[#34352E] tabular-nums">
                              {slot.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                    {(item.venue || item.address) && (
                      <div className="pt-1 space-y-0.5">
                        {item.venue && (
                          <p className="font-display text-xl text-[#34352E] break-words">
                            {item.venue}
                          </p>
                        )}
                        {item.address && (
                          <p className="font-body text-sm text-[#59554B] leading-relaxed break-words">
                            {item.address}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className={isCards ? "pt-1" : "md:text-right"}>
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
      className="section bg-[#FAF8F2] overflow-x-clip py-12 sm:py-16"
    >
      <div className="section-inner max-w-5xl">
        <MinimalBotanicalReveal variant="breeze">
          <div className="relative mi-paper-layer rounded-[12px] p-2.5 sm:p-3.5">
            <MinimalJasmineCorner corner="tl" className="hidden sm:block absolute -top-3 -left-3 w-16 opacity-45 z-20" />
            <MinimalBotanicalSeal className="hidden sm:block absolute -bottom-5 -right-4 w-12 opacity-90 z-20" />
            <div
              style={containerStyle}
              className={`relative w-full overflow-hidden rounded-[8px] bg-[#EEE8DC] ${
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
              <p className="mt-3 px-2 sm:px-14 font-display italic text-base text-[#59554B] text-center break-words">
                {caption}
              </p>
            )}
          </div>
        </MinimalBotanicalReveal>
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
      className="relative section bg-[#FAF8F2] overflow-x-clip"
    >
      <MinimalGypsophilaSpray className="mi-edge-orn hidden lg:block absolute left-6 top-16 w-24 opacity-35" />
      <MinimalCallaLily className="mi-edge-orn hidden lg:block absolute right-6 bottom-12 w-20 opacity-38" />
      <div className="section-inner relative z-[1]">
        <MinimalIndexHeading eyebrow="Potret Kenangan" title={sectionLabel} motif="divider" />

        {gallery.length === 0 ? (
          <p className="font-body text-sm text-[#59554B] text-center py-6">
            Galeri foto akan segera ditambahkan.
          </p>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameClassName="mi-paper-layer rounded-[10px] p-2"
            arrowClassName="bg-[#FCFBF7] border border-[#8A806F]/40 text-[#34352E] hover:bg-[#34352E] hover:text-[#FAF8F2]"
            activeThumbClassName="border-[#34352E] ring-1 ring-[#34352E] opacity-100"
            inactiveThumbClassName="border-[#8A806F]/25 opacity-60 hover:opacity-100"
            counterClassName="font-display italic text-xs text-[#797265] tabular-nums shrink-0"
          />
        ) : (
          <div
            data-kn-role="modern-gallery-grid"
            data-kn-gallery-layout={layoutVariant}
            className={
              layoutVariant === "masonry"
                ? gallery.length === 1
                  ? "max-w-md mx-auto"
                  : "columns-2 md:columns-3 gap-3.5 sm:gap-5 space-y-3.5 sm:space-y-5"
                : gallery.length === 1
                  ? "max-w-md mx-auto grid grid-cols-1 gap-4"
                  : "grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5"
            }
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const aspectClass = mediaCss.hasAspectOverride
                ? ""
                : layoutVariant === "masonry"
                  ? resolveGalleryAspectClass(
                      photo.aspect,
                      index % 2 === 1 ? "aspect-[3/4]" : "aspect-[4/5]"
                    )
                  : "aspect-[4/5]";
              return (
                <motion.button
                  key={`${photo.src}-${index}`}
                  type="button"
                  initial={isEditorMode ? false : { opacity: 0, scale: 0.96 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={ATELIER_VIEWPORT}
                  transition={{ duration: 0.78, delay: isEditorMode ? 0 : Math.min(index, 6) * 0.04, ease: ATELIER_EASE }}
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Buka foto ${index + 1}: ${photo.alt}`}
                  className={`group flex flex-col mi-paper-layer rounded-[10px] p-2 text-left cursor-pointer hover:border-[#8A806F]/55 transition-colors w-full ${
                    layoutVariant === "masonry" ? "break-inside-avoid" : ""
                  }`}
                >
                  <div
                    style={mediaCss.containerStyle}
                    className={`relative w-full overflow-hidden rounded-[6px] bg-[#EEE8DC] ${aspectClass}`}
                  >
                    {photo.src?.trim() ? (
                      <Image
                        src={photo.src}
                        alt={photo.alt || `Foto ${index + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(photo.src)}
                        style={mediaCss.imgStyle}
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        sizes="(max-width: 768px) 46vw, 31vw"
                        placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                        blurDataURL={getBlurDataURL(photo.src)}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#EEE8DC] px-3 text-center">
                        <span className="font-body text-xs text-[#797265]">Foto belum diunggah</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 px-1 text-[11px] font-body text-[#797265]">
                    <span className="font-display italic text-[#8A806F]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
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
