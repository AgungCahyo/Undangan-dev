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
  RoseV2OliveBranchLeft,
  RoseV2OliveDivider,
  RoseV2OliveSprig,
  RoseV2PetalCluster,
  RoseV2RanunculusRight,
  RoseV2RoseRibbon,
  RoseV2SectionHeader,
  RoseV2SunStamp,
  RoseV2TerracottaCorner,
  RoseV2TileBand,
} from "./RoseV2Motifs";
import {
  RoseV2ArchCurtain,
  RoseV2ClayStampSettle,
  RoseV2PetalFloat,
  RoseV2SunTick,
  RoseV2TerracottaSlide,
} from "./RoseV2Motion";

export function RoseV2Quote({
  text = invitation.quote.quranic,
  translation = invitation.quote.quranicTranslation,
  reference = invitation.quote.quranicReference,
  backdropImage,
  backdropPosition,
}: TemplateQuoteProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  return (
    <section
      id="quote"
      data-kn-render-mode={renderMode}
      data-kn-template-component="rose-quote"
      className="rt2-surface-terracotta rt2-section relative overflow-x-clip text-center"
    >
      <TemplateSectionBackdrop
        image={backdropImage}
        position={backdropPosition}
        overlayClass="bg-[#5c2419]/84"
        opacityClass="opacity-22"
      />
      <RoseV2TerracottaCorner tone="cream" />
      <RoseV2PetalCluster
        drift
        className="rt2-quote-petals absolute -bottom-8 left-1/2 -translate-x-1/2 w-52 sm:w-72 h-auto opacity-18 z-0 brightness-125"
      />
      <RoseV2PetalFloat className="rt2-inner max-w-2xl relative z-[1] space-y-5">
        <RoseV2OliveDivider tone="cream" />
        <p className="font-display italic text-[1.45rem] sm:text-[2.1rem] leading-[1.34] text-[#fcf6ee] rt2-heading-balance break-words">
          &ldquo;{text}&rdquo;
        </p>
        {translation && (
          <p className="font-body text-sm sm:text-base text-[#f0d7c9] max-w-xl mx-auto leading-relaxed break-words">
            {translation}
          </p>
        )}
        {reference && (
          <p className="rt2-eyebrow-dark pt-1">{reference}</p>
        )}
      </RoseV2PetalFloat>
    </section>
  );
}

export function RoseV2Couple(props: TemplateCoupleProps) {
  const { renderMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const isPortrait = layoutVariant === "portrait";
  const isEditorial = layoutVariant === "editorial";

  const resolvedHeading =
    sectionLabel && sectionLabel !== "The Couple"
      ? sectionLabel
      : "Mempelai";

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      data-kn-template-component="rose-couple"
      className="rt2-surface-limewash rt2-section relative overflow-x-clip"
    >
      <div className="rt2-inner max-w-5xl relative">
        <RoseV2SectionHeader
          eyebrow="Assalamu'alaikum Warahmatullahi Wabarakatuh"
          title={resolvedHeading}
          subtitle="Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud mengundang Bapak/Ibu/Saudara/i pada hari pernikahan kami."
          showDivider
        />

        {/* Mediterranean olive & rose ribbon anchoring desktop symmetrical arch diptych */}
        {!isPortrait && (
          <div
            aria-hidden="true"
            className="hidden md:flex justify-center pointer-events-none select-none -mb-10 relative z-[1]"
          >
            <RoseV2RoseRibbon className="w-40 opacity-90" />
          </div>
        )}

        <div
          data-kn-role="romantic-couple-grid"
          className={
            isPortrait
              ? "grid grid-cols-1 gap-10 max-w-lg mx-auto relative z-[2]"
              : "rt2-couple-grid relative z-[2]"
          }
        >
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            const stagger = !isPortrait && isEditorial && idx === 1;
            return (
              <RoseV2TerracottaSlide
                key={`${person.roleLabel}-${idx}`}
                from={idx === 0 ? "left" : "right"}
                delay={idx * 0.1}
                className={stagger ? "md:mt-10" : ""}
              >
                <article
                  data-kn-role={stagger ? "romantic-couple-stagger" : undefined}
                  className="relative rt2-stationery-card p-5 sm:p-7 flex flex-col items-center text-center min-w-0"
                >
                  {idx === 0 ? (
                    <RoseV2OliveBranchLeft
                      sway
                      className="rt2-edge-orn hidden sm:block absolute -top-6 -left-7 w-14 h-auto opacity-85 -rotate-12 z-10"
                    />
                  ) : (
                    <RoseV2RanunculusRight
                      sway
                      className="rt2-edge-orn hidden sm:block absolute -top-6 -right-7 w-14 h-auto opacity-85 rotate-12 z-10"
                    />
                  )}
                  <div className="w-full flex items-center justify-between gap-2 pb-3 mb-5 border-b border-[#8d3d28]/18 relative z-[2]">
                    <span className="rt2-eyebrow">{person.roleLabel}</span>
                    <span className="font-display italic text-sm text-[#425437] rt2-tabular">
                      0{idx + 1}
                    </span>
                  </div>

                  <RoseV2ArchCurtain
                    delay={idx * 0.12}
                    className={`rt2-arch-mask w-full max-w-[260px] mb-5 ${
                      mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                    }`}
                  >
                    <div
                      className="w-full h-full"
                      style={
                        mediaCss.hasAspectOverride
                          ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
                          : undefined
                      }
                    >
                  <div
                    className="rt2-arch-inner relative w-full h-full bg-[#e6d7c8]"
                    style={{
                      ...mediaCss.containerStyle,
                      aspectRatio: undefined,
                    }}
                  >
                    {person.photo ? (
                      <Image
                        src={person.photo}
                        alt={person.displayName}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(person.photo)}
                        style={mediaCss.imgStyle}
                        className="object-cover object-top"
                        sizes="(max-width: 768px) 260px, 280px"
                        placeholder={
                          getBlurDataURL(person.photo) ? "blur" : "empty"
                        }
                        blurDataURL={getBlurDataURL(person.photo)}
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#f2e6da] px-4 text-center">
                        <span className="font-display text-3xl text-[#8d3d28]">
                          {person.displayName.charAt(0).toUpperCase() || "M"}
                        </span>
                        <span className="rt2-eyebrow text-[10px] text-[#75584e]">
                          Potret Mempelai
                        </span>
                      </div>
                    )}
                  </div>
                  </div>
                </RoseV2ArchCurtain>

                <div className="space-y-1.5 min-w-0 w-full">
                  <h3 className="font-display text-2xl sm:text-[1.9rem] leading-tight text-[#2f1d18] break-words">
                    {person.displayName}
                  </h3>
                  {person.fullName && person.fullName !== person.displayName && (
                    <p className="font-body text-sm italic text-[#5b4139] break-words">
                      {person.fullName}
                    </p>
                  )}
                  {person.parents.length > 0 && (
                    <div className="pt-2 space-y-0.5 text-xs sm:text-sm font-body text-[#5b4139]">
                      <p className="rt2-eyebrow text-[10px] text-[#75584e]">
                        {person.parentLabel}
                      </p>
                      <p className="break-words">{person.parents.join(" & ")}</p>
                    </div>
                  )}
                  {person.instagram && (
                    <div className="pt-2">
                      <a
                        href={person.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rt2-btn-outline inline-flex whitespace-nowrap"
                      >
                        <span>Instagram</span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </article>
            </RoseV2TerracottaSlide>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function RoseV2Events(props: TemplateEventDetailsProps) {
  const { renderMode = "published" } = useInvitationRuntime();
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
      data-kn-template-component="rose-events"
      className="rt2-surface-sand relative overflow-x-clip"
    >
      <div className="rt2-section">
        <div className="rt2-inner max-w-5xl">
          <RoseV2SectionHeader
            eyebrow="Susunan Prosesi"
            title={title}
            subtitle="Merupakan suatu kehormatan apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."
            showDivider
            useCeramicDivider
          />

          {allItems.length === 0 ? (
            <div className="rt2-stationery-card p-8 text-center">
              <p className="font-body text-sm italic text-[#5b4139]">
                Jadwal acara akan segera diumumkan.
              </p>
            </div>
          ) : resolvedLayout === "minimal" ? (
            <div
              data-kn-events-layout="minimal"
              className="max-w-3xl mx-auto divide-y divide-[#8d3d28]/20 border-y border-[#8d3d28]/20"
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
                      <p className="rt2-eyebrow">{ev.title || "Acara"}</p>
                      {ev.venue && (
                        <p className="font-display text-2xl text-[#2f1d18] break-words">
                          {ev.venue}
                        </p>
                      )}
                      {ev.address && (
                        <p className="font-body text-xs text-[#5b4139] break-words">
                          {ev.address}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right shrink-0 space-y-1">
                      {split.isValid ? (
                        <p className="font-body text-sm font-medium text-[#2f1d18] rt2-tabular">
                          {ev.dayName ? `${ev.dayName}, ` : ""}
                          {split.day} {split.month} {split.year}
                        </p>
                      ) : (
                        <p className="font-body text-xs text-[#75584e]">
                          Tanggal belum diatur
                        </p>
                      )}
                      {visibleTimes.length > 0 && (
                        <p className="font-body text-xs text-[#425437] rt2-tabular">
                          {visibleTimes
                            .map((t) =>
                              t.label ? `${t.label}: ${t.value}` : t.value
                            )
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
                className="absolute left-2 top-2 bottom-2 w-px bg-[#8d3d28]/35"
              />
              {allItems.map((ev, idx) => {
                const split = splitEventDate(ev.dateISO);
                const visibleTimes = ev.times.filter((t) =>
                  Boolean(t.label?.trim() || t.value?.trim())
                );
                return (
                  <article
                    key={`${ev.id}-${idx}`}
                    className="relative rt2-stationery-card p-6 sm:p-7 space-y-3 min-w-0"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[25px] sm:-left-[37px] top-7 h-3 w-3 rounded-full border border-[#8d3d28] bg-[#f2e6da]"
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="rt2-eyebrow">{ev.title || "Acara"}</p>
                      {split.isValid && (
                        <p className="font-body text-xs text-[#425437] rt2-tabular">
                          {ev.dayName ? `${ev.dayName}, ` : ""}
                          {split.day} {split.month} {split.year}
                        </p>
                      )}
                    </div>
                    {visibleTimes.length > 0 && (
                      <p className="font-body text-sm text-[#5b4139] rt2-tabular">
                        {visibleTimes
                          .map((t) =>
                            t.label ? `${t.label}: ${t.value}` : t.value
                          )
                          .join(" · ")}
                      </p>
                    )}
                    {ev.venue && (
                      <p className="font-display text-2xl text-[#2f1d18] break-words">
                        {ev.venue}
                      </p>
                    )}
                    {ev.address && (
                      <p className="font-body text-xs text-[#5b4139] break-words">
                        {ev.address}
                      </p>
                    )}
                    {ev.mapsUrl && (
                      <div className="pt-1">
                        <a
                          href={ev.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rt2-btn-outline inline-flex whitespace-nowrap"
                        >
                          <MapPin size={14} aria-hidden="true" />
                          <span>Petunjuk Arah</span>
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div data-kn-role="romantic-events-grid" className="rt2-events-grid">
              {allItems.map((ev, idx) => {
                const split = splitEventDate(ev.dateISO);
                const visibleTimes = ev.times.filter((t) =>
                  Boolean(t.label?.trim() || t.value?.trim())
                );
                return (
                  <RoseV2TerracottaSlide
                    key={`${ev.id}-${idx}`}
                    from={idx % 2 === 0 ? "left" : "right"}
                    delay={idx * 0.08}
                  >
                    <article
                      className="relative rt2-stationery-card p-6 sm:p-8 flex flex-col justify-between gap-5 min-w-0 h-full"
                    >
                      <RoseV2ClayStampSettle
                        delay={0.14 + idx * 0.06}
                        className="rt2-edge-orn hidden sm:block absolute -bottom-3 -right-3 w-12 h-auto opacity-55 pointer-events-none z-0"
                      >
                        <RoseV2SunStamp className="w-12 h-auto" />
                      </RoseV2ClayStampSettle>
                      <div className="space-y-4 relative z-[1]">
                      <div className="flex items-start justify-between gap-4 border-b border-[#8d3d28]/18 pb-4">
                        <div className="space-y-1 min-w-0">
                          <p className="rt2-eyebrow">{ev.title || "Acara"}</p>
                          {ev.dayName && (
                            <p className="font-body text-xs italic text-[#5b4139]">
                              {ev.dayName}
                            </p>
                          )}
                        </div>
                        {/* Arched Mediterranean ceramic calendar tablet */}
                        <div className="shrink-0 rounded-t-full rounded-b-[4px] border border-[#8d3d28]/35 bg-[#fbf5ee] px-3.5 pt-2.5 pb-2 text-center min-w-[74px]">
                          {split.isValid ? (
                            <>
                              <p className="font-display text-3xl text-[#5c2419] leading-none rt2-tabular">
                                {String(split.day).padStart(2, "0")}
                              </p>
                              <p className="font-body text-[10px] uppercase tracking-[0.12em] text-[#425437] mt-1 rt2-tabular">
                                {split.month}
                              </p>
                            </>
                          ) : (
                            <p className="font-body text-[11px] text-[#75584e]">
                              Segera
                            </p>
                          )}
                        </div>
                      </div>

                      {visibleTimes.length > 0 && (
                        <div className="space-y-1">
                          {visibleTimes.map((t, tIdx) => (
                            <p
                              key={`${ev.id}-time-${tIdx}`}
                              className="font-body text-sm font-medium text-[#2f1d18] rt2-tabular"
                            >
                              {t.label ? (
                                <span className="text-[#75584e] font-normal">
                                  {t.label}:{" "}
                                </span>
                              ) : null}
                              {t.value}
                            </p>
                          ))}
                        </div>
                      )}

                      {(ev.venue || ev.address) && (
                        <div className="space-y-1 pt-1">
                          {ev.venue && (
                            <p className="font-display text-xl sm:text-2xl text-[#2f1d18] break-words">
                              {ev.venue}
                            </p>
                          )}
                          {ev.address && (
                            <p className="font-body text-sm text-[#5b4139] leading-relaxed break-words">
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
                          className="rt2-btn-outline w-full justify-center whitespace-nowrap"
                        >
                          <MapPin size={14} aria-hidden="true" />
                          <span>Petunjuk Arah</span>
                        </a>
                      </div>
                    )}
                  </article>
                </RoseV2TerracottaSlide>
                );
              })}
            </div>
          )}

          {resolvedCalendarHref && (
            <div className="pt-10 text-center">
              <a
                href={resolvedCalendarHref}
                className="rt2-btn-primary inline-flex whitespace-nowrap"
              >
                <Calendar size={15} aria-hidden="true" />
                <span>Simpan ke Kalender</span>
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Ceramic mosaic transition separating Events from Countdown */}
      <RoseV2TileBand />
    </section>
  );
}

export function RoseV2Countdown(props: TemplateCountdownProps) {
  const { renderMode, displayDate, pastMessage, time } =
    useCountdownTimer(props);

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
      data-kn-template-component="rose-countdown"
      className="rt2-surface-terracotta rt2-section relative overflow-x-clip text-center"
    >
      <div className="rt2-inner max-w-3xl space-y-6">
        <p className="rt2-eyebrow-dark">Menghitung Hari Bahagia</p>
        {displayDate && (
          <h2 className="font-display text-2xl sm:text-4xl text-[#fcf6ee] rt2-tabular">
            {displayDate}
          </h2>
        )}

        {time === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="font-body text-sm text-[#f0d7c9]">
            Hitung mundur akan muncul setelah tanggal pernikahan ditentukan.
          </p>
        ) : !time.isPast ? (
          <div
            data-kn-role="rose-countdown-grid"
            className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 pt-2"
          >
            {units.map((u, idx) => (
              <RoseV2SunTick key={u.label} index={idx}>
                <div className="rounded-t-full rounded-b-[4px] border border-[#f0d7c9]/35 bg-[#4a1d14]/75 py-5 px-3">
                  <p className="font-display text-4xl sm:text-5xl text-[#fcf6ee] rt2-tabular leading-none">
                    {String(u.value).padStart(2, "0")}
                  </p>
                  <p className="font-body text-[11px] uppercase tracking-[0.2em] text-[#f0d7c9] mt-2">
                    {u.label}
                  </p>
                </div>
              </RoseV2SunTick>
            ))}
          </div>
        ) : (
          <p className="font-display italic text-2xl text-[#f0d7c9]">
            {pastMessage || "Hari bahagia telah tiba."}
          </p>
        )}
      </div>
    </section>
  );
}

export function RoseV2ImageBreak({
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
      data-kn-template-component="rose-image-break"
      className="rt2-surface-limewash py-10 sm:py-14 px-4 sm:px-8 overflow-x-clip"
    >
      <figure className="rt2-inner max-w-4xl rt2-stationery-card p-3 sm:p-4">
        <div
          className={`relative w-full overflow-hidden rounded-[4px] border border-[#8d3d28]/16 bg-[#e6d7c8] ${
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
            alt={caption || "Momen pernikahan"}
            fill
            unoptimized={shouldUseUnoptimizedImage(image)}
            style={mediaCss.imgStyle}
            className="object-cover object-center"
            sizes="(max-width: 1024px) 100vw, 960px"
            placeholder={blurUrl ? "blur" : "empty"}
            blurDataURL={blurUrl}
          />
        </div>
        {caption && (
          <figcaption className="pt-3 pb-1 text-center font-body italic text-sm text-[#5b4139] break-words">
            {caption}
          </figcaption>
        )}
      </figure>
    </section>
  );
}

export function RoseV2Gallery(props: TemplateGalleryProps) {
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
      data-kn-template-component="rose-gallery"
      className="rt2-surface-limewash rt2-section relative overflow-x-clip"
    >
      <div className="rt2-inner max-w-5xl">
        <div className="relative">
          <RoseV2SectionHeader
            eyebrow="Potret Kenangan"
            title={title}
            showDivider
          />
          <RoseV2OliveSprig
            sway
            className="rt2-edge-orn hidden lg:block absolute -top-4 right-2 w-24 h-auto opacity-80 pointer-events-none"
          />
        </div>

        {gallery.length === 0 ? (
          <div className="rt2-stationery-card p-8 text-center">
            <p className="font-body italic text-sm text-[#5b4139]">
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
                className="group block w-full break-inside-avoid rt2-stationery-card p-2 text-left cursor-pointer"
              >
                <div
                  className={`relative w-full overflow-hidden bg-[#e6d7c8] ${resolveGalleryAspectClass(
                    item.aspect,
                    idx % 2 === 0 ? "aspect-[3/4]" : "aspect-[4/3]"
                  )}`}
                >
                  <Image
                    src={item.src}
                    alt={item.alt || `Foto ${idx + 1}`}
                    fill
                    unoptimized={shouldUseUnoptimizedImage(item.src)}
                    className="object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
                    sizes="(max-width: 640px) 100vw, 340px"
                  />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div
            data-kn-role="romantic-gallery-grid"
            data-kn-gallery-layout="grid"
            className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5"
          >
            {gallery.map((item, idx) => {
              const isLead = gallery.length >= 3 && idx === 0;
              return (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  data-kn-hero={isLead ? "true" : undefined}
                  onClick={() => setSelectedIndex(idx)}
                  disabled={isEditorMode}
                  className={`group rt2-stationery-card p-2 text-left cursor-pointer ${
                    isLead ? "sm:col-span-2 rt2-gallery-lead" : ""
                  }`}
                >
                  <div
                    className={`relative w-full overflow-hidden bg-[#e6d7c8] ${
                      isLead
                        ? "aspect-[16/9]"
                        : "rt2-scallop-photo aspect-[4/5]"
                    }`}
                  >
                    <Image
                      src={item.src}
                      alt={item.alt || `Foto ${idx + 1}`}
                      fill
                      unoptimized={shouldUseUnoptimizedImage(item.src)}
                      className="object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
                      sizes={
                        isLead
                          ? "(max-width: 1024px) 100vw, 960px"
                          : "(max-width: 640px) 100vw, 480px"
                      }
                    />
                  </div>
                </button>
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
