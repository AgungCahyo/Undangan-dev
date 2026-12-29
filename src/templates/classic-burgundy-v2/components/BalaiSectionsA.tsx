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
  BalaiCornerLattice,
  BalaiKawungRule,
  BalaiLotusFlourish,
  BalaiMelatiSpray,
  BalaiSectionHeader,
  BalaiWaxSeal,
} from "./BalaiMotifs";
import {
  BalaiArchFrame,
  BalaiCrestSettle,
  BalaiDiptychGlide,
  BalaiPendopoReveal,
  BalaiProcessionTick,
} from "./BalaiMotion";

const PENDOPO_FALLBACK = "/images/templates/balai-keraton/pendopo-arch.jpg";

export function BalaiQuote(props: TemplateQuoteProps) {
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
      data-kn-template-component="balai-quote"
      className="bk-surface-bone bk-section relative overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#f6efe4]/86"
        opacityClass="opacity-20"
      />
      <div className="bk-inner max-w-3xl relative z-[1] text-center space-y-5">
        <BalaiCrestSettle disabled={isEditorMode} delay={0.08} className="flex justify-center">
          <BalaiLotusFlourish tone="ink" className="w-28 sm:w-36 h-auto" />
        </BalaiCrestSettle>
        {text?.trim() && (
          <BalaiPendopoReveal disabled={isEditorMode} delay={0.14}>
            <p
              dir={props.dir ?? "auto"}
              lang={props.lang}
              className="font-display text-xl sm:text-2xl leading-relaxed text-[#231416] break-words"
            >
              {text}
            </p>
          </BalaiPendopoReveal>
        )}
        <BalaiKawungRule tone="ink" />
        {translation?.trim() && (
          <BalaiPendopoReveal disabled={isEditorMode} delay={0.22}>
            <blockquote className="font-body italic text-base sm:text-lg leading-[1.8] text-[#5a4044] max-w-2xl mx-auto break-words">
              &ldquo;{translation}&rdquo;
            </blockquote>
          </BalaiPendopoReveal>
        )}
        {reference?.trim() && (
          <p className="bk-eyebrow pt-1 break-words">{reference}</p>
        )}
      </div>
    </section>
  );
}

export function BalaiCouple(props: TemplateCoupleProps) {
  const { renderMode, isEditorMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const isPortraitStack = layoutVariant === "portrait";
  const isEditorialPair = layoutVariant === "editorial";
  const title = sectionLabel && sectionLabel !== "Couple" ? sectionLabel : "Kedua Mempelai";

  const renderPersonDiptych = (person: typeof bride, idx: number) => {
    const reversed = !isPortraitStack && !isEditorialPair && idx === 1;
    const mediaCss = buildMediaStyleCss(person.mediaStyle);
    const parentText =
      person.parents.length > 0 ? person.parents.join(" & ") : "";

    const portraitBlock = (
      <div
        className={`mx-auto w-full max-w-[290px] sm:max-w-[330px] ${
          reversed ? "md:order-2" : "md:order-1"
        }`}
      >
        <div
          className={`relative bk-hairline-plate p-2.5 ${
            mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
          }`}
          style={
            mediaCss.hasAspectOverride
              ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
              : undefined
          }
        >
          <BalaiCrestSettle
            disabled={isEditorMode}
            fromRotate={idx === 0 ? -8 : 8}
            delay={isEditorMode ? 0 : 0.2}
            className={`bk-edge-orn pointer-events-none hidden sm:block absolute -top-6 z-10 ${
              idx === 0 ? "-left-7" : "-right-7"
            }`}
          >
            <BalaiMelatiSpray
              tone="ink"
              className={`w-16 h-auto ${idx === 1 ? "scale-x-[-1]" : ""}`}
            />
          </BalaiCrestSettle>
          <BalaiArchFrame
            disabled={isEditorMode}
            delay={isEditorMode ? 0 : 0.08 + idx * 0.08}
            className="relative w-full h-full bg-[#e6dac6]"
          >
            <div
              className="relative w-full h-full"
              style={{ ...mediaCss.containerStyle, aspectRatio: undefined }}
            >
              {person.photo ? (
                <Image
                  src={person.photo}
                  alt={person.displayName}
                  fill
                  unoptimized={shouldUseUnoptimizedImage(person.photo)}
                  style={mediaCss.imgStyle}
                  className="object-cover object-top bk-image-filter"
                  sizes="(max-width: 768px) 290px, 330px"
                  placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                  blurDataURL={getBlurDataURL(person.photo)}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#ede3d3] px-4 text-center">
                  <span className="font-display text-5xl text-[#7d5c24]">
                    {person.displayName.charAt(0).toUpperCase() || "♡"}
                  </span>
                  <span className="bk-eyebrow">Potret Mempelai</span>
                </div>
              )}
            </div>
          </BalaiArchFrame>
        </div>
      </div>
    );

    const bioBlock = (
      <div
        className={`min-w-0 space-y-3 ${
          isPortraitStack || isEditorialPair
            ? "text-center"
            : reversed
              ? "md:order-1 text-center md:text-right"
              : "md:order-2 text-center md:text-left"
        }`}
      >
        <p className="bk-eyebrow">{person.roleLabel}</p>
        <h3 className="font-display bk-heading-balance text-3xl sm:text-4xl text-[#231416] leading-[1.15] break-words">
          {person.displayName}
        </h3>
        {person.fullName && person.fullName !== person.displayName && (
          <p className="font-body text-base text-[#5a4044] break-words">
            {person.fullName}
          </p>
        )}
        <div
          className={`flex ${
            isPortraitStack || isEditorialPair
              ? "justify-center"
              : reversed
                ? "justify-center md:justify-end"
                : "justify-center md:justify-start"
          }`}
        >
          <span
            aria-hidden="true"
            className="block w-14 h-px bg-[#7d5c24]/45 my-1"
          />
        </div>
        {parentText && (
          <div className="space-y-1">
            <p className="font-body text-sm italic text-[#6e5457]">
              {person.parentLabel}
            </p>
            <p className="font-body text-base text-[#231416] leading-relaxed break-words max-w-md mx-auto md:mx-0">
              {parentText}
            </p>
          </div>
        )}
        {person.instagram && (
          <div className="pt-2">
            <a
              href={person.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="bk-btn-outline-bone inline-flex whitespace-nowrap"
            >
              Instagram
            </a>
          </div>
        )}
      </div>
    );

    return (
      <BalaiDiptychGlide
        key={`balai-person-${idx}`}
        side={reversed ? "right" : "left"}
        delay={isEditorMode ? 0 : idx * 0.1}
        disabled={isEditorMode}
      >
        <article
          className={
            isPortraitStack || isEditorialPair
              ? "flex flex-col items-center gap-6"
              : `bk-diptych-row ${reversed ? "bk-diptych-row-reverse" : ""}`
          }
        >
          {portraitBlock}
          {bioBlock}
        </article>
      </BalaiDiptychGlide>
    );
  };

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      data-kn-template-component="balai-couple"
      className="bk-surface-bone-soft bk-section relative overflow-x-clip"
    >
      <div className="bk-inner max-w-5xl">
        <BalaiSectionHeader
          eyebrow="Assalamu'alaikum Warahmatullahi Wabarakatuh"
          title={title}
          subtitle="Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan akad serta syukuran pernikahan putra-putri kami."
        />

        <div
          data-kn-role="luxury-couple-grid"
          data-kn-couple-layout={layoutVariant ?? "diptych"}
          className={
            isEditorialPair
              ? "grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16 items-start"
              : "space-y-14 sm:space-y-20"
          }
        >
          {renderPersonDiptych(bride, 0)}
          {renderPersonDiptych(groom, 1)}
        </div>
      </div>
    </section>
  );
}

export function BalaiEventDetails(props: TemplateEventDetailsProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const { sectionLabel, layoutVariant, resolvedItems, resolvedCalendarHref } =
    useResolvedEvents(props);
  const { extraEvents } = useGuestEvents();

  const resolvedLayout = layoutVariant ?? "cards";
  const allItems: TemplateEventDetailsItem[] = props.enableGuestExtraEvents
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
      data-kn-template-component="balai-events"
      className="bk-surface-bone bk-section relative overflow-x-clip"
    >
      <div className="bk-inner max-w-4xl">
        <BalaiSectionHeader
          eyebrow="Jadwal & Lokasi Prosesi"
          title={title}
        />

        {allItems.length === 0 ? (
          <div className="bk-hairline-plate p-8 text-center">
            <p className="font-body italic text-[#6e5457]">
              Rangkaian acara akan segera diumumkan.
            </p>
          </div>
        ) : resolvedLayout === "minimal" ? (
          <div
            data-kn-events-layout="minimal"
            className="divide-y divide-[#7d5c24]/25 border-t border-b border-[#7d5c24]/25"
          >
            {allItems.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              return (
                <article
                  key={`${ev.id}-${idx}`}
                  className="py-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                >
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl text-[#231416] break-words">
                      {ev.title}
                    </h3>
                    {ev.venue && (
                      <p className="font-body text-sm text-[#5a4044] break-words">
                        {ev.venue}
                      </p>
                    )}
                  </div>
                  <div className="font-body text-sm text-[#7d5c24] bk-tabular shrink-0">
                    {ev.dayName && <span>{ev.dayName}, </span>}
                    <span>{split.day} {split.month} {split.year}</span>
                    {ev.times?.[0]?.value && <span> · {ev.times[0].value}</span>}
                  </div>
                </article>
              );
            })}
          </div>
        ) : resolvedLayout === "timeline" ? (
          <div
            data-kn-events-layout="timeline"
            className="relative pl-7 sm:pl-10 space-y-10"
          >
            <span
              aria-hidden="true"
              className="absolute left-2 top-2 bottom-2 w-px bg-[#7d5c24]/35"
            />
            {allItems.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              return (
                <article key={`${ev.id}-${idx}`} className="relative space-y-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] sm:-left-[37px] top-2 h-3 w-3 rotate-45 border border-[#7d5c24] bg-[#f6efe4]"
                  />
                  <p className="bk-eyebrow bk-tabular">
                    {ev.dayName ? `${ev.dayName} · ` : ""}
                    {split.day} {split.month} {split.year}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl text-[#231416] break-words">
                    {ev.title}
                  </h3>
                  {ev.times?.length > 0 && (
                    <p className="font-body text-sm text-[#7d5c24] bk-tabular">
                      {ev.times.map((t) => `${t.label ? `${t.label}: ` : ""}${t.value}`).join(" · ")}
                    </p>
                  )}
                  {(ev.venue || ev.address) && (
                    <p className="font-body text-base text-[#5a4044] break-words">
                      <strong className="font-medium text-[#231416]">{ev.venue}</strong>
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
                        className="bk-btn-outline-bone inline-flex whitespace-nowrap"
                      >
                        <MapPin size={15} aria-hidden="true" />
                        <span>Lihat Peta</span>
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div data-kn-events-layout="cards" className="w-full">
            {allItems.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              const ordinal = String(idx + 1).padStart(2, "0");
              return (
                <BalaiDiptychGlide
                  key={`${ev.id}-${idx}`}
                  side={idx % 2 === 0 ? "left" : "right"}
                  delay={isEditorMode ? 0 : idx * 0.08}
                  disabled={isEditorMode}
                >
                  <article className="bk-ledger-row items-start relative">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <BalaiWaxSeal className="w-8 h-8" />
                        <p className="bk-eyebrow bk-tabular">Prosesi {ordinal}</p>
                      </div>
                      <p className="font-display text-3xl sm:text-4xl text-[#260c11] bk-tabular leading-none pt-1">
                        {split.day}
                      </p>
                      <p className="bk-font-accent text-xs tracking-[0.14em] text-[#5a4044] bk-tabular">
                        {split.month} {split.year}
                      </p>
                      {ev.dayName && (
                        <p className="font-body italic text-sm text-[#6e5457]">
                          {ev.dayName}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 min-w-0">
                      <h3 className="font-display text-2xl sm:text-3xl text-[#231416] leading-tight break-words">
                        {ev.title}
                      </h3>
                      {ev.times?.length > 0 && (
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-body text-[#7d5c24] bk-tabular">
                          {ev.times.map((t, tIdx) => (
                            <span key={`${ev.id}-time-${tIdx}`}>
                              {t.label ? `${t.label}: ` : ""}
                              {t.value}
                            </span>
                          ))}
                        </div>
                      )}
                      {(ev.venue || ev.address) && (
                        <div className="space-y-0.5 text-[#5a4044] font-body text-base">
                          {ev.venue && (
                            <p className="font-medium text-[#231416] break-words">
                              {ev.venue}
                            </p>
                          )}
                          {ev.address && (
                            <p className="leading-relaxed break-words">
                              {ev.address}
                            </p>
                          )}
                        </div>
                      )}
                      {ev.mapsUrl && (
                        <div className="pt-2">
                          <a
                            href={ev.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bk-btn-outline-bone inline-flex whitespace-nowrap"
                          >
                            <MapPin size={15} aria-hidden="true" />
                            <span>Petunjuk Arah</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </article>
                </BalaiDiptychGlide>
              );
            })}
          </div>
        )}

        {resolvedCalendarHref && (
          <div className="pt-10 text-center">
            <a
              href={resolvedCalendarHref}
              className="bk-btn-bone inline-flex whitespace-nowrap"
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

export function BalaiCountdown(props: TemplateCountdownProps) {
  const { renderMode, displayDate, pastMessage, time } =
    useCountdownTimer(props);
  const isEditorMode = renderMode === "editor";

  const units = time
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
      data-kn-template-component="balai-countdown"
      className="bk-surface-silk bk-section relative overflow-x-clip"
    >
      <BalaiCornerLattice tone="gold" />
      <div className="bk-inner max-w-3xl relative z-[1] text-center space-y-6">
        <p className="bk-eyebrow-dark">Menuju Hari Bahagia</p>
        {displayDate && (
          <h2 className="font-display text-2xl sm:text-3xl text-[#f5ecdf] bk-tabular">
            {displayDate}
          </h2>
        )}
        <BalaiKawungRule tone="gold" />
        {time ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 pt-2">
            {units.map((u, idx) => (
              <BalaiProcessionTick
                key={u.label}
                index={idx}
                disabled={isEditorMode}
                className="border-t border-b border-[#c8a25a]/35 py-5 px-2"
              >
                <p className="font-display text-4xl sm:text-5xl text-[#f5ecdf] bk-tabular leading-none">
                  {String(u.value).padStart(2, "0")}
                </p>
                <p className="bk-font-accent text-xs tracking-[0.2em] text-[#dfd0ad] mt-2">
                  {u.label}
                </p>
              </BalaiProcessionTick>
            ))}
          </div>
        ) : (
          <p className="font-body italic text-base text-[#dfd0ad]">
            {pastMessage || "Hari yang dinanti telah tiba."}
          </p>
        )}
      </div>
    </section>
  );
}

export function BalaiImageBreak(props: TemplateImageBreakProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const src = props.image?.trim() || PENDOPO_FALLBACK;
  const mediaCss = buildMediaStyleCss(props.mediaStyle);
  const blurUrl = getBlurDataURL(src);

  return (
    <section
      id="image-break"
      data-kn-render-mode={renderMode}
      data-kn-template-component="balai-image-break"
      className="bk-surface-bone py-10 sm:py-14 px-4 sm:px-8 overflow-x-clip"
    >
      <figure className="bk-inner max-w-5xl">
        <div
          className={`relative w-full overflow-hidden border border-[#7d5c24]/28 bg-[#ede3d3] ${
            mediaCss.hasAspectOverride ? "" : "aspect-[16/9]"
          }`}
          style={
            mediaCss.hasAspectOverride
              ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
              : undefined
          }
        >
          <Image
            src={src}
            alt={props.caption || "Suasana pendopo keraton"}
            fill
            unoptimized={shouldUseUnoptimizedImage(src)}
            style={mediaCss.imgStyle}
            className="object-cover object-center bk-image-filter"
            sizes="(max-width: 1024px) 100vw, 1024px"
            placeholder={blurUrl ? "blur" : "empty"}
            blurDataURL={blurUrl}
          />
        </div>
        {props.caption && (
          <figcaption className="mt-3 text-center font-body italic text-sm text-[#6e5457] break-words">
            {props.caption}
          </figcaption>
        )}
      </figure>
    </section>
  );
}

export function BalaiGallery(props: TemplateGalleryProps) {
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
      : "Galeri Kenangan";

  return (
    <section
      id="gallery"
      data-kn-render-mode={renderMode}
      data-kn-template-component="balai-gallery"
      className="bk-surface-bone bk-section relative overflow-x-clip"
    >
      <div className="bk-inner max-w-5xl">
        <BalaiSectionHeader
          eyebrow="Potret & Arsip"
          title={title}
        />

        {gallery.length === 0 ? (
          <div className="bk-hairline-plate p-8 text-center">
            <p className="font-body italic text-[#6e5457]">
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
                className="group block w-full break-inside-avoid bk-hairline-plate p-2 text-left cursor-pointer"
              >
                <div
                  className={`relative w-full overflow-hidden bg-[#e6dac6] ${resolveGalleryAspectClass(
                    item.aspect,
                    idx % 2 === 0 ? "aspect-[3/4]" : "aspect-[4/3]"
                  )}`}
                >
                  <Image
                    src={item.src}
                    alt={item.alt || `Foto ${idx + 1}`}
                    fill
                    unoptimized={shouldUseUnoptimizedImage(item.src)}
                    className="object-cover bk-image-filter transition-transform duration-500 group-hover:scale-[1.03]"
                    sizes="(max-width: 640px) 100vw, 340px"
                  />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div
            data-kn-gallery-layout="grid"
            className="grid grid-cols-1 sm:grid-cols-2 gap-5"
          >
            {gallery.map((item, idx) => {
              const isLeadWide = gallery.length >= 3 && idx % 3 === 0;
              return (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  data-kn-hero={isLeadWide ? "true" : undefined}
                  onClick={() => setSelectedIndex(idx)}
                  disabled={isEditorMode}
                  className={`group bk-hairline-plate p-2.5 text-left cursor-pointer ${
                    isLeadWide ? "sm:col-span-2 bk-tapestry-wide" : ""
                  }`}
                >
                  <div
                    className={`relative w-full overflow-hidden bg-[#e6dac6] ${
                      isLeadWide ? "aspect-[16/9]" : "aspect-[4/5]"
                    }`}
                  >
                    <Image
                      src={item.src}
                      alt={item.alt || `Foto ${idx + 1}`}
                      fill
                      unoptimized={shouldUseUnoptimizedImage(item.src)}
                      className="object-cover bk-image-filter transition-transform duration-500 group-hover:scale-[1.03]"
                      sizes={isLeadWide ? "(max-width: 1024px) 100vw, 960px" : "(max-width: 640px) 100vw, 480px"}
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
