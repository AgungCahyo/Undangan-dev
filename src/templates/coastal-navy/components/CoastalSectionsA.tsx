"use client";

import Image from "next/image";
import { motion } from "motion/react";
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
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";
import {
  CoastalBotanicalBranch,
  CoastalCompassDial,
  CoastalConstellation,
  CoastalConstellationSeal,
  CoastalEngravedShell,
  CoastalMoonHalo,
  CoastalMotionReveal,
  CoastalPearlGarland,
  CoastalRopeKnot,
  CoastalSeaFanRight,
  CoastalSectionBanner,
  CoastalShellCorner,
  CoastalWaterLightAmbient,
  CoastalWaveCrest,
  OCEAN_EASE,
  OCEAN_VIEWPORT,
} from "./CoastalMotifs";

export function CoastalCouple(props: TemplateCoupleProps) {
  const { renderMode, isEditorMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const isVertical = layoutVariant === "portrait";

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      className="section bg-[#091522] cn-paper-grain overflow-x-clip"
    >
      <CoastalWaterLightAmbient className="opacity-55" />
      <div className="section-inner max-w-5xl relative z-[1]">
        <CoastalSectionBanner eyebrow="Mempelai" title={sectionLabel} motif="shell" />

        <div
          data-kn-role="gala-couple-grid"
          className={
            isVertical
              ? "grid grid-cols-1 gap-12 max-w-md mx-auto"
              : "grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12"
          }
        >
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            return (
              <CoastalMotionReveal
                key={`coastal-person-${idx}`}
                variant="mask"
                delay={idx * 0.1}
                className="flex flex-col items-center text-center min-w-0"
              >
                <article
                  data-kn-role="gala-card"
                  className="relative w-full p-6 sm:p-8 flex flex-col gap-5 items-center text-center flex-1"
                >
                  <CoastalShellCorner corner="tl" className="absolute top-1.5 left-1.5 w-10 sm:w-12 opacity-75" />
                  <CoastalShellCorner corner="tr" className="absolute top-1.5 right-1.5 w-10 sm:w-12 opacity-75" />

                  <p
                    style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                    className="text-[11px] uppercase tracking-[0.26em] text-[var(--cn-gold)]"
                  >
                    {person.roleLabel}
                  </p>

                  <div className="relative w-full max-w-[248px] sm:max-w-[268px] mx-auto">
                    {idx === 0 ? (
                      <CoastalBotanicalBranch
                        className="cn-edge-orn hidden sm:block absolute -left-14 bottom-1 w-20 sm:w-24 h-auto opacity-85 -rotate-12"
                      />
                    ) : (
                      <CoastalSeaFanRight
                        className="cn-edge-orn hidden sm:block absolute -right-14 bottom-1 w-20 sm:w-24 h-auto opacity-85 rotate-6"
                      />
                    )}
                    <div
                      style={mediaCss.containerStyle}
                      className={`relative w-full overflow-hidden cn-arch-mask border border-[var(--cn-gold)]/55 p-1.5 bg-[#0E2034] ${
                        mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                      }`}
                    >
                      <div className="relative w-full h-full overflow-hidden cn-arch-mask bg-[#132B43]">
                        {person.photo ? (
                          <Image
                            src={person.photo}
                            alt={person.displayName}
                            fill
                            unoptimized={shouldUseUnoptimizedImage(person.photo)}
                            style={mediaCss.imgStyle}
                            className="object-cover object-top"
                            sizes="(max-width: 768px) 268px, 320px"
                            placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                            blurDataURL={getBlurDataURL(person.photo)}
                          />
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#132B43] px-4 text-center">
                            <CoastalEngravedShell className="w-14 h-auto opacity-80" />
                            <span className="font-display text-3xl tracking-[0.18em] text-[var(--cn-gold)]">
                              {person.displayName.charAt(0).toUpperCase() || "♡"}
                            </span>
                            <span className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--cn-pearl-dim)]">
                              Foto belum diunggah
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 min-w-0 w-full pt-1">
                    <h3 className="font-display text-3xl sm:text-[2.15rem] leading-[1.12] tracking-[0.015em] text-[var(--cn-pearl)] break-words">
                      {person.displayName}
                    </h3>
                    {person.fullName && person.fullName !== person.displayName && (
                      <p className="font-body text-sm text-[var(--cn-pearl-muted)] break-words">
                        {person.fullName}
                      </p>
                    )}
                    {person.parents.length > 0 && (
                      <div className="pt-2 space-y-1">
                        <p
                          style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                          className="text-[11px] uppercase tracking-[0.2em] text-[var(--cn-gold)]"
                        >
                          {person.parentLabel}
                        </p>
                        <p className="font-body text-sm text-[var(--cn-pearl-muted)] leading-relaxed break-words">
                          {person.parents.join(" & ")}
                        </p>
                      </div>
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

                  <CoastalRopeKnot className="w-16 opacity-60 pt-1" />

                  {!isEditorMode && <span className="sr-only">{person.displayName}</span>}
                </article>
              </CoastalMotionReveal>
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
      className="relative section bg-[#0D1E30] overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#091522]/84"
        opacityClass="opacity-18"
      />
      <div className="section-inner max-w-4xl relative z-[1]">
        <CoastalMotionReveal variant="halo">
          <div className="relative cn-double-border px-6 py-10 sm:px-12 sm:py-14 text-center space-y-6 bg-[#0B1A2B]/80">
            <CoastalShellCorner corner="bl" className="hidden sm:block absolute bottom-2 left-2 w-10 opacity-65" />
            <CoastalShellCorner corner="br" className="hidden sm:block absolute bottom-2 right-2 w-10 opacity-65" />
            <div className="relative flex flex-col items-center gap-3 text-[var(--cn-gold)]">
              <div className="relative inline-flex items-center justify-center w-36 sm:w-44 py-2">
                <CoastalPearlGarland className="w-full opacity-85" />
                <CoastalMoonHalo className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-16 sm:w-20 h-auto z-10" />
              </div>
              <CoastalConstellation className="w-48 sm:w-60" />
            </div>
            {!hasQuoteContent ? (
              <p className="font-body text-sm text-[var(--cn-pearl-dim)]">
                Kutipan belum ditambahkan.
              </p>
            ) : (
              <>
                {text && (
                  <blockquote
                    dir={props.dir ?? "rtl"}
                    lang={props.lang ?? "ar"}
                    className="font-display text-[clamp(1.45rem,3.4vw,2.15rem)] leading-[1.7] text-[var(--cn-pearl)] break-words"
                  >
                    {text}
                  </blockquote>
                )}
                {translation && (
                  <p className="font-body text-sm sm:text-base italic leading-relaxed text-[var(--cn-pearl-muted)] max-w-xl mx-auto break-words">
                    {translation}
                  </p>
                )}
                {reference && <p className="eyebrow pt-1">{reference}</p>}
              </>
            )}
          </div>
        </CoastalMotionReveal>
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
      className="relative section bg-[#091522] overflow-x-clip"
    >
      <CoastalWaveCrest className="cn-edge-orn hidden lg:block absolute left-8 bottom-8 w-36 opacity-20" />
      <CoastalWaveCrest flip className="cn-edge-orn hidden lg:block absolute right-8 bottom-8 w-36 opacity-20" />
      <div className="section-inner max-w-3xl text-center relative z-[1]">
        {time === null ? (
          <div className="h-32" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="eyebrow text-[var(--cn-pearl-muted)]">
            Hitung mundur akan aktif setelah tanggal acara diatur.
          </p>
        ) : time.isPast ? (
          <p className="font-display text-3xl text-[var(--cn-pearl)]">{pastMessage}</p>
        ) : (
          <CoastalMotionReveal variant="halo" className="space-y-6">
            <div className="flex flex-col items-center gap-2">
              <CoastalCompassDial className="w-24 sm:w-28 h-auto" inViewDraw />
              <p className="eyebrow">Menuju Hari Bahagia</p>
              {displayDate && (
                <p className="font-display text-lg sm:text-xl text-[var(--cn-pearl-muted)] break-words">
                  {displayDate}
                </p>
              )}
            </div>

            <div
              role="timer"
              aria-label="Hitung mundur menuju hari pernikahan"
              className="relative cn-double-border grid grid-cols-3 divide-x divide-[var(--cn-gold)]/24 bg-[#0D1E30]/75 py-7 sm:py-9"
            >
              <CoastalShellCorner corner="tl" className="hidden sm:block absolute top-1.5 left-1.5 w-8 opacity-55" />
              <CoastalShellCorner corner="br" className="hidden sm:block absolute bottom-1.5 right-1.5 w-8 opacity-55" />
              {[
                { value: time.days, label: "Hari" },
                { value: time.hours, label: "Jam" },
                { value: time.minutes, label: "Menit" },
              ].map((cell) => (
                <div key={cell.label} className="px-2 sm:px-6 flex flex-col items-center min-w-0">
                  <span className="font-display text-[clamp(2.1rem,6.5vw,4.25rem)] leading-none tabular-nums text-[var(--cn-pearl)]">
                    {String(cell.value).padStart(2, "0")}
                  </span>
                  <span className="eyebrow mt-3 !tracking-[0.18em] sm:!tracking-[0.28em]">
                    {cell.label}
                  </span>
                </div>
              ))}
            </div>
          </CoastalMotionReveal>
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
            className="grid grid-cols-1 md:grid-cols-[200px_1fr] cn-double-border bg-[#0D1E30]/82"
          >
            <div
              data-kn-role="gala-date-band"
              className="p-6 flex flex-col items-center justify-center text-center md:border-r md:border-b-0 border-[#C5A572]/25"
            >
              <span className="font-display text-4xl text-[var(--cn-pearl)] tabular-nums">
                {String(day).padStart(2, "0")}
              </span>
              <span
                style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                className="text-xs uppercase tracking-[0.22em] text-[var(--cn-gold)] mt-1"
              >
                {month} {year}
              </span>
              <span className="font-body text-xs text-[var(--cn-pearl-muted)] mt-1">
                {event.dayName}
              </span>
            </div>
            <div className="p-6 space-y-2 min-w-0">
              <p className="eyebrow">{event.title}</p>
              <p className="font-body text-sm text-[var(--cn-pearl)]">{event.time}</p>
              <p className="font-display text-xl text-[var(--cn-pearl)] break-words">
                {event.venue}
              </p>
              <p className="font-body text-sm text-[var(--cn-pearl-muted)] break-words">
                {event.address}
              </p>
              <div className="pt-2">
                <a
                  href={event.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                >
                  <MapPin size={14} aria-hidden="true" />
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
      className="section bg-[#0D1E30] cn-paper-grain overflow-x-clip"
    >
      <div className="section-inner max-w-4xl">
        <CoastalSectionBanner eyebrow="Rangkaian Acara" title={sectionLabel} motif="compass" />

        {resolvedItems.length === 0 ? (
          <p
            data-kn-role="gala-card"
            className="p-8 text-center font-body text-sm text-[var(--cn-pearl-dim)]"
          >
            Jadwal acara belum ditambahkan.
          </p>
        ) : (
          <div
            data-kn-events-layout={layoutVariant}
            className={
              isTimeline
                ? "relative border-l border-[var(--cn-gold)]/40 pl-5 sm:pl-8 space-y-6 max-w-3xl mx-auto"
                : isMinimal
                  ? "max-w-2xl mx-auto divide-y divide-[var(--cn-gold)]/24 border-y border-[var(--cn-gold)]/24"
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
                    initial={isEditorMode ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={OCEAN_VIEWPORT}
                    transition={{ duration: 0.72, delay: isEditorMode ? 0 : idx * 0.08, ease: OCEAN_EASE }}
                    className="py-8 text-center space-y-3 min-w-0"
                  >
                    <p className="eyebrow">{item.title || "Acara"}</p>
                    <p className="font-display text-3xl sm:text-4xl text-[var(--cn-pearl)] tabular-nums">
                      {isValid ? `${String(day).padStart(2, "0")} ${month} ${year}` : "Tanggal belum diatur"}
                    </p>
                    {isValid && item.dayName && (
                      <p className="font-body text-xs uppercase tracking-[0.22em] text-[var(--cn-pearl-dim)]">
                        {item.dayName}
                      </p>
                    )}
                    {visibleTimes.length > 0 && (
                      <p className="font-body text-sm text-[var(--cn-pearl)] tabular-nums">
                        {visibleTimes.map((s) => [s.label, s.value].filter(Boolean).join(": ")).join(" · ")}
                      </p>
                    )}
                    {item.venue && (
                      <p className="font-display text-xl text-[var(--cn-pearl)] break-words">{item.venue}</p>
                    )}
                    {item.address && (
                      <p className="font-body text-sm text-[var(--cn-pearl-muted)] max-w-md mx-auto break-words">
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
                          <MapPin size={14} aria-hidden="true" />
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
                  initial={isEditorMode ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={OCEAN_VIEWPORT}
                  transition={{ duration: 0.78, delay: isEditorMode ? 0 : idx * 0.08, ease: OCEAN_EASE }}
                  className="relative grid grid-cols-1 md:grid-cols-[216px_1fr] cn-double-border bg-[#0B1B2C]/88"
                >
                  {isTimeline && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-[26px] sm:-left-[38px] top-9 h-2.5 w-2.5 rotate-45 bg-[var(--cn-gold)] ring-4 ring-[#0D1E30]"
                    />
                  )}
                  <div
                    data-kn-role="gala-date-band"
                    className="p-6 flex flex-col items-center justify-center text-center md:border-r md:border-b-0 border-[#C5A572]/24"
                  >
                    {idx % 2 === 0 ? (
                      <CoastalEngravedShell className="w-12 h-auto opacity-90 mb-2.5" />
                    ) : (
                      <CoastalConstellationSeal className="w-12 h-auto opacity-90 mb-2.5" reveal />
                    )}
                    {isValid ? (
                      <>
                        {item.dayName && (
                          <span
                            style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                            className="text-[11px] uppercase tracking-[0.24em] text-[var(--cn-gold)]"
                          >
                            {item.dayName}
                          </span>
                        )}
                        <span className="font-display text-5xl text-[var(--cn-pearl)] tabular-nums mt-1 leading-none">
                          {String(day).padStart(2, "0")}
                        </span>
                        <span
                          style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                          className="text-xs uppercase tracking-[0.22em] text-[var(--cn-pearl-muted)] mt-2"
                        >
                          {month} {year}
                        </span>
                      </>
                    ) : (
                      <span className="eyebrow">Tanggal belum diatur</span>
                    )}
                  </div>

                  <div className="relative p-6 sm:p-8 flex flex-col justify-between gap-5 min-w-0">
                    <CoastalShellCorner corner="tr" className="hidden sm:block absolute top-2 right-2 w-10 opacity-55" />
                    <CoastalWaveCrest
                      flip={idx % 2 === 1}
                      className="hidden sm:block absolute bottom-2 right-3 w-24 opacity-22"
                    />
                    <div className="space-y-3 relative z-[1]">
                      <h3 className="font-display text-2xl sm:text-[1.75rem] text-[var(--cn-pearl)] break-words">
                        {item.title || "Acara"}
                      </h3>
                      {visibleTimes.length > 0 && (
                        <div className="flex flex-wrap gap-x-8 gap-y-2 border-y border-[var(--cn-gold)]/20 py-3">
                          {visibleTimes.map((slot, slotIdx) => (
                            <div key={`${slot.label}-${slot.value}-${slotIdx}`}>
                              {slot.label && <p className="eyebrow">{slot.label}</p>}
                              <p className="font-body text-sm text-[var(--cn-pearl)] tabular-nums mt-0.5">
                                {slot.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                      {(item.venue || item.address) && (
                        <div className="space-y-1">
                          {item.venue && (
                            <p className="font-display text-xl text-[var(--cn-pearl)] break-words">
                              {item.venue}
                            </p>
                          )}
                          {item.address && (
                            <p className="font-body text-sm text-[var(--cn-pearl-muted)] leading-relaxed break-words">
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
                          <MapPin size={14} aria-hidden="true" />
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
      className="section bg-[#091522] overflow-x-clip py-12 sm:py-16"
    >
      <div className="section-inner max-w-5xl">
        <CoastalMotionReveal variant="halo">
          <div className="relative cn-double-border p-2 sm:p-3 bg-[#0D1E30]/75">
            <CoastalShellCorner corner="tl" className="hidden sm:block absolute -top-2 -left-2 w-10 opacity-75 z-20" />
            <CoastalShellCorner corner="br" className="hidden sm:block absolute -bottom-2 -right-2 w-10 opacity-75 z-20" />
            <div
              style={containerStyle}
              className={`relative w-full overflow-hidden bg-[#132B43] ${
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
              <div className="px-5 py-3.5 text-center font-display text-sm sm:text-base italic tracking-[0.06em] text-[var(--cn-pearl-muted)] break-words">
                {caption}
              </div>
            )}
          </div>
        </CoastalMotionReveal>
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
      className="relative section bg-[#091522] overflow-x-clip"
    >
      <CoastalSeaFanRight className="cn-edge-orn hidden lg:block absolute right-6 top-16 w-28 opacity-25 rotate-12" />
      <CoastalBotanicalBranch className="cn-edge-orn hidden lg:block absolute left-6 bottom-12 w-24 opacity-25 -rotate-12" />
      <div className="section-inner relative z-[1]">
        <CoastalSectionBanner eyebrow="Potret Kenangan" title={sectionLabel} motif="moon" />

        {gallery.length === 0 ? (
          <p
            data-kn-role="gala-card"
            className="p-8 text-center font-body text-sm text-[var(--cn-pearl-dim)] max-w-xl mx-auto"
          >
            Belum ada foto di galeri.
          </p>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameRole="gala-card"
            frameClassName="p-2.5 border border-[#C5A572]/35 bg-[#0D1E30]/80"
            arrowClassName="bg-[#0D1E30]/95 border border-[#C5A572]/60 text-[#F3EDE2] hover:bg-[#C5A572] hover:text-[#091522]"
            activeThumbClassName="border-[#C5A572] ring-1 ring-[#C5A572] opacity-100"
            inactiveThumbClassName="border-[#C5A572]/25 opacity-60 hover:opacity-100"
            counterClassName="font-body text-xs uppercase tracking-[0.2em] text-[#92A4B5] tabular-nums shrink-0"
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
                  initial={isEditorMode ? false : { opacity: 0, scale: 0.96 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={OCEAN_VIEWPORT}
                  transition={{ duration: 0.72, delay: isEditorMode ? 0 : Math.min(index, 6) * 0.05, ease: OCEAN_EASE }}
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Buka foto ${index + 1}: ${photo.alt}`}
                  className={`group p-2.5 text-left cursor-pointer w-full transition-colors hover:border-[#C5A572]/70 ${
                    layoutVariant === "masonry" ? "break-inside-avoid block" : ""
                  }`}
                >
                  <div
                    style={mediaCss.containerStyle}
                    className={`relative w-full overflow-hidden bg-[#132B43] ${aspectClass}`}
                  >
                    {photo.src?.trim() ? (
                      <Image
                        src={photo.src}
                        alt={photo.alt || `Foto ${index + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(photo.src)}
                        style={mediaCss.imgStyle}
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 768px) 90vw, 31vw"
                        placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                        blurDataURL={getBlurDataURL(photo.src)}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#132B43] px-3 text-center">
                        <span className="font-body text-xs text-[var(--cn-pearl-dim)]">
                          Foto belum diunggah
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="pt-2.5 px-1 flex items-center justify-between text-[11px] font-body tracking-[0.06em] text-[var(--cn-pearl-dim)]">
                    <span className="tabular-nums text-[var(--cn-gold)]/85">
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
