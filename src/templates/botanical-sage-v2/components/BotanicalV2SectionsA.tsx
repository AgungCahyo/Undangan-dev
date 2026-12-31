"use client";

import Image from "next/image";
import { Calendar, ExternalLink, MapPin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { splitEventDate } from "@/src/lib/event-date";
import { useGuestEvents } from "@/src/hooks/useGuestEvents";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import type {
  TemplateCountdownProps,
  TemplateCoupleProps,
  TemplateEventDetailsItem,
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
  BotanicalV2BerryTwig,
  BotanicalV2CornerMullion,
  BotanicalV2Crest,
  BotanicalV2EucalyptusLeft,
  BotanicalV2Rule,
  BotanicalV2SageRight,
  BotanicalV2SectionHeader,
  BotanicalV2WreathSeal,
} from "./BotanicalV2Motifs";
import {
  BotanicalV2ApertureFrame,
  BotanicalV2CanopyReveal,
  BotanicalV2FoliageSlide,
  BotanicalV2SeasonTick,
  BotanicalV2SpecimenSettle,
} from "./BotanicalV2Motion";

export function BotanicalV2Quote(props: TemplateQuoteProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const text = props.text ?? invitation.quote.quranic;
  const translation = props.translation ?? invitation.quote.quranicTranslation;
  const reference = props.reference ?? invitation.quote.quranicReference;
  const hasQuote = Boolean(text?.trim() || translation?.trim());

  if (!hasQuote && !props.backdropImage) return null;

  return (
    <section
      id="quote"
      data-kn-render-mode={renderMode}
      data-kn-template-component="botanical-quote"
      className="bs2-surface-stone bs2-section relative overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#f3f6f1]/86"
        opacityClass="opacity-20"
      />
      <div className="bs2-inner max-w-3xl relative z-[1]">
        <div className="bs2-plate px-6 py-9 sm:px-12 sm:py-12 text-center space-y-5 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
          >
            <BotanicalV2WreathSeal
              tone="sage"
              className="bs2-quote-wreath w-52 sm:w-72 h-auto opacity-20 bs2-wreath-pulse"
            />
          </div>
          <div className="relative z-[1] space-y-5">
            <BotanicalV2SpecimenSettle
              disabled={isEditorMode}
              fromRotate={-6}
              delay={0.08}
            >
              <BotanicalV2Crest tone="sage" className="w-10 sm:w-12 h-auto mx-auto" />
            </BotanicalV2SpecimenSettle>
            {text?.trim() && (
              <BotanicalV2CanopyReveal disabled={isEditorMode} delay={0.14}>
                <p
                  dir={props.dir ?? "auto"}
                  lang={props.lang}
                  className="font-display text-xl sm:text-2xl leading-relaxed text-[#18261d] break-words"
                >
                  {text}
                </p>
              </BotanicalV2CanopyReveal>
            )}
            <BotanicalV2Rule tone="sage" />
            {translation?.trim() && (
              <BotanicalV2CanopyReveal disabled={isEditorMode} delay={0.22}>
                <blockquote className="font-body text-sm sm:text-base italic leading-[1.8] text-[#43574a] max-w-2xl mx-auto break-words">
                  &ldquo;{translation}&rdquo;
                </blockquote>
              </BotanicalV2CanopyReveal>
            )}
            {reference?.trim() && (
              <p className="bs2-eyebrow pt-1 break-words">{reference}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function BotanicalV2Couple(props: TemplateCoupleProps) {
  const { renderMode, isEditorMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const isPortrait = layoutVariant === "portrait";
  const isEditorial = layoutVariant === "editorial";
  const title =
    sectionLabel && sectionLabel !== "Couple" ? sectionLabel : "Kedua Mempelai";
  const people = [bride, groom];

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      data-kn-template-component="botanical-couple"
      className="bs2-surface-mist bs2-section relative overflow-x-clip"
    >
      <div className="bs2-inner max-w-5xl">
        <BotanicalV2SectionHeader
          eyebrow="Assalamu'alaikum Warahmatullahi Wabarakatuh"
          title={title}
          subtitle="Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami mengundang kehadiran Bapak/Ibu/Saudara/i pada hari pernikahan putra-putri kami."
        />

        <div
          data-kn-role="botanical-couple-grid"
          data-kn-couple-layout={layoutVariant ?? "side-by-side"}
          className={
            isPortrait
              ? "max-w-lg mx-auto flex flex-col gap-10"
              : "bs2-couple-grid"
          }
        >
          {people.map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            const staggerOffset =
              !isPortrait && isEditorial && idx === 1 ? "md:mt-10" : "";
            const ordinal = idx === 0 ? "01" : "02";

            return (
              <BotanicalV2FoliageSlide
                key={`bs2-person-${idx}`}
                side={idx === 0 ? "left" : "right"}
                delay={isEditorMode ? 0 : idx * 0.1}
                disabled={isEditorMode}
                className={`min-w-0 ${staggerOffset}`}
              >
                <article className="bs2-plate relative overflow-hidden p-5 sm:p-8 flex flex-col gap-5 min-w-0">
                  <BotanicalV2SpecimenSettle
                    disabled={isEditorMode}
                    fromRotate={idx === 0 ? -8 : 8}
                    delay={isEditorMode ? 0 : 0.22 + idx * 0.08}
                    className={`bs2-edge-orn pointer-events-none hidden sm:block absolute bottom-2 z-0 opacity-22 ${
                      idx === 0 ? "-left-4" : "-right-4"
                    }`}
                  >
                    {idx === 0 ? (
                      <BotanicalV2EucalyptusLeft
                        tone="sage"
                        className="w-20 h-auto bs2-leaf-drift"
                      />
                    ) : (
                      <BotanicalV2SageRight
                        tone="sage"
                        className="w-20 h-auto bs2-leaf-drift-slow"
                      />
                    )}
                  </BotanicalV2SpecimenSettle>

                  <div className="relative z-[1] flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                    <span className="bs2-eyebrow">{person.roleLabel}</span>
                    <span className="bs2-font-accent text-xs font-medium tracking-[0.16em] text-[#6a562d] bs2-tabular">
                      {ordinal}
                    </span>
                  </div>

                  <BotanicalV2ApertureFrame
                    disabled={isEditorMode}
                    delay={isEditorMode ? 0 : 0.12 + idx * 0.08}
                    className={`relative z-[1] w-full border border-[#18261d]/12 bg-[#dce4da] ${
                      mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                    }`}
                  >
                    <div
                      className="relative h-full w-full"
                      style={
                        mediaCss.hasAspectOverride
                          ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
                          : undefined
                      }
                    >
                      {person.photo ? (
                        <Image
                          src={person.photo}
                          alt={person.displayName}
                          fill
                          unoptimized={shouldUseUnoptimizedImage(person.photo)}
                          style={mediaCss.imgStyle}
                          className="object-cover object-top bs2-image-filter"
                          sizes="(max-width: 768px) 92vw, 420px"
                          placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                          blurDataURL={getBlurDataURL(person.photo)}
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#e7ede5] px-4 text-center">
                          <span className="font-display text-5xl italic text-[#486853]">
                            {person.displayName.charAt(0).toUpperCase() || "♡"}
                          </span>
                          <span className="bs2-eyebrow">Potret Mempelai</span>
                        </div>
                      )}
                    </div>
                  </BotanicalV2ApertureFrame>

                <div className="space-y-2.5 min-w-0 text-center">
                  <h3 className="font-display bs2-heading-balance text-3xl sm:text-4xl text-[#18261d] leading-[1.12] break-words">
                    {person.displayName}
                  </h3>
                  {person.fullName && person.fullName !== person.displayName && (
                    <p className="font-body text-sm text-[#43574a] break-words">
                      {person.fullName}
                    </p>
                  )}

                  {person.parents.length > 0 && (
                    <div className="pt-3 mt-2 border-t border-[var(--border)] space-y-1">
                      <p className="bs2-font-accent text-[11px] uppercase tracking-[0.16em] text-[#6a562d]">
                        {person.parentLabel}
                      </p>
                      <p className="font-body text-sm text-[#18261d] leading-relaxed break-words">
                        {person.parents.join(" & ")}
                      </p>
                    </div>
                  )}

                  {person.instagram && (
                    <div className="pt-2">
                      <a
                        href={person.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bs2-btn-outline-stone inline-flex whitespace-nowrap"
                      >
                        <span>Instagram</span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
                </article>
              </BotanicalV2FoliageSlide>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function BotanicalV2Events(props: TemplateEventDetailsProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const {
    sectionLabel,
    layoutVariant,
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);
  const { extraEvents } = useGuestEvents();

  const resolvedLayout = layoutVariant ?? "cards";
  const allItems: TemplateEventDetailsItem[] = enableGuestExtraEvents
    ? [
        ...resolvedItems,
        ...extraEvents.map((e) => ({
          id: e.id,
          title: e.title,
          dateISO: e.dateISO,
          dayName: e.dayName,
          times: e.time ? [{ label: "", value: e.time }] : [],
          venue: e.venue,
          address: e.address,
          mapsUrl: e.mapsUrl ?? undefined,
        })),
      ]
    : resolvedItems;

  const title =
    sectionLabel && sectionLabel !== "Event Details"
      ? sectionLabel
      : "Rangkaian Acara";

  return (
    <section
      id="events"
      data-kn-render-mode={renderMode}
      data-kn-template-component="botanical-events"
      className="bs2-surface-stone bs2-section relative overflow-x-clip"
    >
      <div className="bs2-inner max-w-5xl">
        <BotanicalV2SectionHeader
          eyebrow="Jadwal Pavilion"
          title={title}
        />

        {allItems.length === 0 ? (
          <div className="bs2-plate p-8 text-center">
            <p className="font-body text-sm italic text-[#5c7063]">
              Jadwal acara akan segera diumumkan.
            </p>
          </div>
        ) : resolvedLayout === "minimal" ? (
          <div
            data-kn-events-layout="minimal"
            className="max-w-3xl mx-auto divide-y divide-[#486853]/20 border-y border-[#486853]/20"
          >
            {allItems.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              const visibleTimes = ev.times.filter((t) =>
                Boolean(t.label?.trim() || t.value?.trim())
              );
              return (
                <article
                  key={`${ev.id}-${idx}`}
                  className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="bs2-eyebrow">{ev.title || "Acara"}</p>
                    {ev.venue && (
                      <p className="font-display text-2xl text-[#18261d] break-words">
                        {ev.venue}
                      </p>
                    )}
                    {ev.address && (
                      <p className="font-body text-xs text-[#43574a] break-words">
                        {ev.address}
                      </p>
                    )}
                  </div>
                  <div className="sm:text-right shrink-0 space-y-1">
                    {split.isValid ? (
                      <p className="font-body text-sm font-medium text-[#18261d] bs2-tabular">
                        {ev.dayName ? `${ev.dayName}, ` : ""}
                        {split.day} {split.month} {split.year}
                      </p>
                    ) : (
                      <p className="font-body text-xs text-[#5c7063]">
                        Tanggal belum diatur
                      </p>
                    )}
                    {visibleTimes.length > 0 && (
                      <p className="font-body text-xs text-[#6a562d] bs2-tabular">
                        {visibleTimes
                          .map((t) => (t.label ? `${t.label}: ${t.value}` : t.value))
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : resolvedLayout === "timeline" ? (
          <div
            data-kn-events-layout="timeline"
            className="relative pl-7 sm:pl-10 space-y-8 max-w-2xl mx-auto"
          >
            <span
              aria-hidden="true"
              className="absolute left-2 top-2 bottom-2 w-px bg-[#486853]/35"
            />
            {allItems.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              const visibleTimes = ev.times.filter((t) =>
                Boolean(t.label?.trim() || t.value?.trim())
              );
              return (
                <article
                  key={`${ev.id}-${idx}`}
                  className="bs2-plate p-6 relative space-y-2.5 min-w-0"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] sm:-left-[37px] top-6 h-3 w-3 border border-[#486853] bg-[#f3f6f1]"
                  />
                  <p className="bs2-eyebrow bs2-tabular">
                    {split.isValid
                      ? `${ev.dayName ? `${ev.dayName} · ` : ""}${split.day} ${split.month} ${split.year}`
                      : "Tanggal belum diatur"}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl text-[#18261d] break-words">
                    {ev.title || "Acara"}
                  </h3>
                  {visibleTimes.length > 0 && (
                    <p className="font-body text-sm font-medium text-[#486853] bs2-tabular">
                      {visibleTimes
                        .map((t) => (t.label ? `${t.label}: ${t.value}` : t.value))
                        .join(" · ")}
                    </p>
                  )}
                  {(ev.venue || ev.address) && (
                    <p className="font-body text-sm text-[#43574a] leading-relaxed break-words">
                      <strong className="font-semibold text-[#18261d]">{ev.venue}</strong>
                      {ev.venue && ev.address ? " — " : ""}
                      {ev.address}
                    </p>
                  )}
                  {ev.mapsUrl && (
                    <div className="pt-1">
                      <a
                        href={ev.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bs2-btn-outline-stone inline-flex whitespace-nowrap"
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
        ) : (
          <div
            data-kn-events-layout="cards"
            className={
              allItems.length === 1
                ? "max-w-lg mx-auto grid grid-cols-1 gap-6"
                : "bs2-events-grid"
            }
          >
            {allItems.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              const visibleTimes = ev.times.filter((t) =>
                Boolean(t.label?.trim() || t.value?.trim())
              );
              return (
                <BotanicalV2FoliageSlide
                  key={`${ev.id}-${idx}`}
                  side={idx % 2 === 0 ? "left" : "right"}
                  delay={isEditorMode ? 0 : idx * 0.09}
                  disabled={isEditorMode}
                  className="min-w-0 h-full"
                >
                  <article className="bs2-plate relative overflow-hidden p-6 sm:p-8 flex flex-col justify-between gap-5 min-w-0 h-full">
                    <BotanicalV2SpecimenSettle
                      disabled={isEditorMode}
                      fromRotate={idx % 2 === 0 ? -7 : 7}
                      delay={isEditorMode ? 0 : 0.2 + idx * 0.06}
                      className="pointer-events-none absolute bottom-16 sm:bottom-20 right-3 z-0 opacity-28"
                    >
                      <BotanicalV2BerryTwig tone="sage" className="w-11 sm:w-13 h-auto" />
                    </BotanicalV2SpecimenSettle>
                    <div className="relative z-[1] space-y-4">
                      <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
                        <div className="space-y-1 min-w-0">
                          <p className="bs2-eyebrow">{ev.title || "Acara"}</p>
                        {ev.dayName && (
                          <p className="font-body text-xs text-[#5c7063]">
                            {ev.dayName}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        {split.isValid ? (
                          <>
                            <p className="font-display text-4xl text-[#16291e] leading-none bs2-tabular">
                              {String(split.day).padStart(2, "0")}
                            </p>
                            <p className="bs2-font-accent text-[11px] uppercase tracking-[0.14em] text-[#6a562d] mt-1 bs2-tabular">
                              {split.month} {split.year}
                            </p>
                          </>
                        ) : (
                          <p className="font-body text-xs text-[#5c7063]">
                            Segera hadir
                          </p>
                        )}
                      </div>
                    </div>

                    {visibleTimes.length > 0 && (
                      <div className="space-y-1">
                        {visibleTimes.map((t, tIdx) => (
                          <p
                            key={`${ev.id}-time-${tIdx}`}
                            className="font-body text-sm font-medium text-[#18261d] bs2-tabular"
                          >
                            {t.label ? (
                              <span className="text-[#5c7063] font-normal">
                                {t.label}:{" "}
                              </span>
                            ) : null}
                            {t.value}
                          </p>
                        ))}
                      </div>
                    )}

                    {(ev.venue || ev.address) && (
                      <div className="space-y-1 pt-1 pr-12 sm:pr-14">
                        {ev.venue && (
                          <p className="font-display text-xl sm:text-2xl text-[#18261d] break-words">
                            {ev.venue}
                          </p>
                        )}
                        {ev.address && (
                          <p className="font-body text-sm text-[#43574a] leading-relaxed break-words">
                            {ev.address}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {ev.mapsUrl && (
                    <div className="pt-2">
                      <a
                        href={ev.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bs2-btn-outline-stone w-full justify-center whitespace-nowrap"
                      >
                        <MapPin size={14} aria-hidden="true" />
                        <span>Buka Peta Lokasi</span>
                      </a>
                    </div>
                  )}
                  </article>
                </BotanicalV2FoliageSlide>
              );
            })}
          </div>
        )}

        {resolvedCalendarHref && (
          <div className="pt-10 text-center">
            <a
              href={resolvedCalendarHref}
              className="bs2-btn-stone inline-flex whitespace-nowrap"
            >
              <Calendar size={15} aria-hidden="true" />
              <span>Simpan ke Kalender</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

export function BotanicalV2Countdown(props: TemplateCountdownProps) {
  const { renderMode, displayDate, pastMessage, time } =
    useCountdownTimer(props);
  const isEditorMode = renderMode === "editor";

  const units =
    time && !time.isUnset && !time.isPast
      ? [
          { label: "Hari", value: time.days },
          { label: "Jam", value: time.hours },
          { label: "Menit", value: time.minutes },
          { label: "Detik", value: time.seconds },
        ]
      : [];

  return (
    <section
      id="countdown"
      data-kn-render-mode={renderMode}
      data-kn-template-component="botanical-countdown"
      className="bs2-surface-cypress bs2-section relative overflow-x-clip"
    >
      <BotanicalV2CornerMullion tone="brass" />
      <div
        aria-hidden="true"
        className="bs2-edge-orn pointer-events-none hidden md:block absolute left-3 bottom-3 z-0 opacity-32"
      >
        <BotanicalV2EucalyptusLeft tone="brass" className="w-24 h-auto bs2-leaf-drift" />
      </div>
      <div
        aria-hidden="true"
        className="bs2-edge-orn pointer-events-none hidden md:block absolute right-3 top-3 z-0 opacity-32"
      >
        <BotanicalV2SageRight tone="brass" className="w-24 h-auto bs2-leaf-drift-slow" />
      </div>
      <div className="bs2-inner max-w-3xl relative z-[1] text-center space-y-6">
        <p className="bs2-eyebrow-dark">Menuju Hari Bahagia</p>
        {displayDate && (
          <BotanicalV2CanopyReveal disabled={isEditorMode}>
            <h2 className="font-display text-2xl sm:text-4xl text-[#f1f5ef] bs2-tabular">
              {displayDate}
            </h2>
          </BotanicalV2CanopyReveal>
        )}
        <BotanicalV2Rule tone="brass" />

        {time === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="font-body text-sm text-[#c9d6cb]">
            Hitung mundur akan aktif setelah tanggal acara diatur.
          </p>
        ) : !time.isPast ? (
          <div
            data-kn-role="botanical-countdown-grid"
            className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 pt-2"
          >
            {units.map((u, idx) => (
              <BotanicalV2SeasonTick
                key={u.label}
                index={idx}
                disabled={isEditorMode}
                className="border border-[#e2d2ae]/38 bg-[#16291e]/75 py-5 px-3 rounded-[4px]"
              >
                <p className="font-display text-4xl sm:text-5xl text-[#f1f5ef] bs2-tabular leading-none">
                  {String(u.value).padStart(2, "0")}
                </p>
                <p className="bs2-font-accent text-[11px] uppercase tracking-[0.2em] text-[#e2d2ae] mt-2.5">
                  {u.label}
                </p>
              </BotanicalV2SeasonTick>
            ))}
          </div>
        ) : (
          <p className="font-display italic text-2xl text-[#e2d2ae]">
            {pastMessage || "Hari bahagia telah tiba."}
          </p>
        )}
      </div>
    </section>
  );
}

export function BotanicalV2ImageBreak({
  image = invitation.breather.image,
  caption = invitation.breather.caption,
  mediaStyle,
}: TemplateImageBreakProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  if (!image?.trim()) return null;

  const mediaCss = buildMediaStyleCss(mediaStyle);
  const blurUrl = getBlurDataURL(image);

  return (
    <section
      id="image-break"
      data-kn-render-mode={renderMode}
      data-kn-template-component="botanical-image-break"
      className="bs2-surface-stone py-10 sm:py-14 px-4 sm:px-8 overflow-x-clip"
    >
      <figure className="bs2-inner max-w-5xl bs2-plate p-3 sm:p-4">
        <div
          className={`relative w-full overflow-hidden border border-[#18261d]/12 bg-[#dce4da] ${
            mediaCss.hasAspectOverride ? "" : "aspect-[16/9]"
          }`}
          style={
            mediaCss.hasAspectOverride
              ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
              : undefined
          }
        >
          <Image
            src={image}
            alt={caption || "Potret momen bahagia"}
            fill
            unoptimized={shouldUseUnoptimizedImage(image)}
            style={mediaCss.imgStyle}
            className="object-cover object-center bs2-image-filter"
            sizes="(max-width: 1024px) 100vw, 1024px"
            placeholder={blurUrl ? "blur" : "empty"}
            blurDataURL={blurUrl}
          />
        </div>
        {caption && (
          <figcaption className="pt-3.5 pb-1 text-center font-body italic text-sm text-[#43574a] break-words">
            {caption}
          </figcaption>
        )}
      </figure>
    </section>
  );
}

export function BotanicalV2Gallery(props: TemplateGalleryProps) {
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

  const resolvedLayout = layoutVariant ?? "grid";
  const title =
    sectionLabel && sectionLabel !== "Gallery" && sectionLabel !== "Galeri"
      ? sectionLabel
      : "Galeri Momen";

  return (
    <section
      id="gallery"
      data-kn-render-mode={renderMode}
      data-kn-template-component="botanical-gallery"
      className="bs2-surface-stone bs2-section relative overflow-x-clip"
    >
      <div className="bs2-inner max-w-5xl">
        <BotanicalV2SectionHeader eyebrow="Rekam Jejak" title={title} />

        {gallery.length === 0 ? (
          <div className="bs2-plate p-8 text-center">
            <p className="font-body italic text-sm text-[#5c7063]">
              Galeri foto belum ditambahkan.
            </p>
          </div>
        ) : resolvedLayout === "carousel" ? (
          <div data-kn-gallery-layout="carousel">
            <TemplateGalleryCarousel
              gallery={gallery}
              onOpenLightbox={(idx) => {
                if (!isEditorMode) setSelectedIndex(idx);
              }}
            />
          </div>
        ) : resolvedLayout === "masonry" ? (
          <div
            data-kn-gallery-layout="masonry"
            className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4"
          >
            {gallery.map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                disabled={isEditorMode}
                className="group block w-full break-inside-avoid bs2-plate p-2 text-left cursor-pointer"
              >
                <div
                  className={`relative w-full overflow-hidden bg-[#dce4da] ${resolveGalleryAspectClass(
                    item.aspect,
                    idx % 2 === 0 ? "aspect-[3/4]" : "aspect-[4/3]"
                  )}`}
                >
                  <Image
                    src={item.src}
                    alt={item.alt || `Foto ${idx + 1}`}
                    fill
                    unoptimized={shouldUseUnoptimizedImage(item.src)}
                    className="object-cover bs2-image-filter transition-transform duration-500 group-hover:scale-[1.03]"
                    sizes="(max-width: 640px) 100vw, 340px"
                  />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div
            data-kn-gallery-layout="grid"
            className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5"
          >
            {gallery.map((item, idx) => {
              const isLead = gallery.length >= 3 && idx === 0;
              return (
                <BotanicalV2ApertureFrame
                  key={`${item.id}-${idx}`}
                  disabled={isEditorMode}
                  delay={isEditorMode ? 0 : Math.min(idx * 0.06, 0.24)}
                  className={isLead ? "sm:col-span-2 bs2-gallery-lead" : ""}
                >
                  <button
                    type="button"
                    data-kn-hero={isLead ? "true" : undefined}
                    onClick={() => setSelectedIndex(idx)}
                    disabled={isEditorMode}
                    className="group bs2-plate p-2 text-left cursor-pointer w-full"
                  >
                    <div
                      className={`relative w-full overflow-hidden bg-[#dce4da] ${
                        isLead ? "aspect-[16/9]" : "aspect-[4/5]"
                      }`}
                    >
                      <Image
                        src={item.src}
                        alt={item.alt || `Foto ${idx + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(item.src)}
                        className="object-cover bs2-image-filter transition-transform duration-500 group-hover:scale-[1.03]"
                        sizes={
                          isLead
                            ? "(max-width: 1024px) 100vw, 960px"
                            : "(max-width: 640px) 100vw, 480px"
                        }
                      />
                    </div>
                  </button>
                </BotanicalV2ApertureFrame>
              );
            })}
          </div>
        )}
      </div>

      <TemplateGalleryLightbox
        gallery={gallery}
        selectedIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onPrev={handlePrevious}
        onNext={handleNext}
      />
    </section>
  );
}
