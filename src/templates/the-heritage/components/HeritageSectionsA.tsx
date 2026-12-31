"use client";

import Image from "next/image";
import { AtSign, Calendar, MapPin } from "lucide-react";
import { useGuestEvents } from "@/src/hooks/useGuestEvents";
import type {
  TemplateCountdownProps,
  TemplateCoupleProps,
  TemplateEventDetailsProps,
  TemplateImageBreakProps,
  TemplateQuoteProps,
} from "@/src/templates/shared/contracts";
import {
  shouldUseUnoptimizedImage,
  useCountdownTimer,
  useResolvedCouple,
  useResolvedEvents,
} from "@/src/templates/shared/hooks";
import {
  TemplateSectionBackdrop,
} from "@/src/templates/shared/motion-presets";
import {
  HeritageAcanthusLeft,
  HeritageCardCartouche,
  HeritageEngravedRule,
  HeritageFernSpecimen,
  HeritageFloralSpray,
  HeritageLaurelRight,
  HeritageRibbonDivider,
  HeritageSectionHeader,
  toRomanNumeral,
} from "./HeritageMotifs";
import {
  HeritageChronicleTick,
  HeritageEngravingAperture,
  HeritageFolioReveal,
  HeritagePlateSlide,
} from "./HeritageMotion";

function CameoPortrait({
  photo,
  alt,
  imgStyle,
  initials,
  sizeClass = "w-48 h-60 sm:w-56 sm:h-72",
}: {
  photo: string;
  alt: string;
  imgStyle?: React.CSSProperties;
  initials: string;
  sizeClass?: string;
}) {
  return (
    <div className={`hr-cameo mx-auto ${sizeClass}`}>
      <div className="hr-cameo-inner">
        {photo ? (
          <Image
            src={photo}
            alt={alt}
            fill
            unoptimized={shouldUseUnoptimizedImage(photo)}
            className="object-cover object-top hr-photo-tone"
            style={imgStyle}
            sizes="(max-width: 640px) 210px, 240px"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#E8DCC7] text-[#6A2E2B]">
            <span className="hr-script text-6xl leading-none">{initials}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function HeritageCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const effectiveVariant = layoutVariant ?? "side-by-side";

  const renderPersonText = (
    person: typeof bride,
    alignClass = "text-center"
  ) => (
    <div className={`space-y-2 ${alignClass}`}>
      <p className="hr-eyebrow text-[10px] tracking-[0.26em] text-[#7A624E]">
        {person.roleLabel}
      </p>
      <h3 className="hr-script text-4xl sm:text-[2.85rem] leading-[1.16] text-[#2B1F18] break-words">
        {person.displayName}
      </h3>
      {person.fullName && person.fullName !== person.displayName && (
        <p className="hr-ink-display text-xs sm:text-[0.8rem] tracking-[0.09em] text-[#47362A] break-words">
          {person.fullName}
        </p>
      )}
      {person.parents.length > 0 && (
        <div className="pt-2 space-y-0.5 text-[#5D493A]">
          <p className="hr-italic-serif text-sm text-[#7A624E]">
            {person.parentLabel}
          </p>
          <p className="text-xs sm:text-[0.8125rem] leading-relaxed">
            {person.parents.join(" & ")}
          </p>
        </div>
      )}
      {person.instagram && (
        <div className="pt-2">
          <a
            href={
              person.instagram.startsWith("http")
                ? person.instagram
                : `https://instagram.com/${person.instagram.replace(/^@/, "")}`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 min-h-[38px] px-2 text-xs text-[#6A2E2B] hover:underline underline-offset-4"
          >
            <AtSign size={13} aria-hidden="true" />
            <span>
              @{person.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").replace(/\/$/, "")}
            </span>
          </a>
        </div>
      )}
    </div>
  );

  return (
    <section
      id="couple"
      data-kn-template-component="heritage-couple"
      className="hr-section-pad bg-[var(--bg-primary)] relative"
    >
      <div className="hr-container">
        <HeritageSectionHeader
          eyebrow="Mempelai"
          title={sectionLabel}
        />

        {effectiveVariant === "portrait" ? (
          <div data-kn-role="heritage-couple-grid" className="max-w-xl mx-auto space-y-12">
            <HeritagePlateSlide from="left" className="space-y-5">
              <HeritageEngravingAperture>
                <CameoPortrait
                  photo={bride.photo}
                  alt={bride.fullName || bride.displayName}
                  imgStyle={bride.mediaCss.imgStyle}
                  initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                />
              </HeritageEngravingAperture>
              {renderPersonText(bride)}
            </HeritagePlateSlide>
            <HeritageRibbonDivider className="w-48 mx-auto" />
            <HeritagePlateSlide from="right" delay={0.08} className="space-y-5">
              <HeritageEngravingAperture delay={0.12}>
                <CameoPortrait
                  photo={groom.photo}
                  alt={groom.fullName || groom.displayName}
                  imgStyle={groom.mediaCss.imgStyle}
                  initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                />
              </HeritageEngravingAperture>
              {renderPersonText(groom)}
            </HeritagePlateSlide>
          </div>
        ) : effectiveVariant === "editorial" ? (
          <div data-kn-role="heritage-couple-grid" className="max-w-4xl mx-auto space-y-10">
            <HeritagePlateSlide
              from="left"
              className="hr-plate-subtle hr-paper-surface p-6 sm:p-10 grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-7 items-center"
            >
              <HeritageEngravingAperture>
                <CameoPortrait
                  photo={bride.photo}
                  alt={bride.fullName || bride.displayName}
                  imgStyle={bride.mediaCss.imgStyle}
                  initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                  sizeClass="w-36 h-44 sm:w-44 sm:h-56"
                />
              </HeritageEngravingAperture>
              {renderPersonText(bride, "text-center sm:text-left")}
            </HeritagePlateSlide>
            <HeritagePlateSlide
              from="right"
              delay={0.08}
              className="hr-plate-subtle hr-paper-surface p-6 sm:p-10 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-7 items-center"
            >
              <div className="order-2 sm:order-1">
                {renderPersonText(groom, "text-center sm:text-right")}
              </div>
              <div className="order-1 sm:order-2">
                <HeritageEngravingAperture delay={0.1}>
                  <CameoPortrait
                    photo={groom.photo}
                    alt={groom.fullName || groom.displayName}
                    imgStyle={groom.mediaCss.imgStyle}
                    initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                    sizeClass="w-36 h-44 sm:w-44 sm:h-56"
                  />
                </HeritageEngravingAperture>
              </div>
            </HeritagePlateSlide>
          </div>
        ) : (
          <div data-kn-role="heritage-couple-grid" className="hr-couple-grid max-w-5xl mx-auto relative">
            <HeritagePlateSlide from="left" className="space-y-6">
              <div className="relative mx-auto w-fit">
                <HeritageAcanthusLeft
                  sway
                  className="hr-edge-orn hidden sm:block absolute top-2 -left-14 md:-left-16 w-14 md:w-18 h-auto opacity-55"
                />
                <HeritageEngravingAperture>
                  <CameoPortrait
                    photo={bride.photo}
                    alt={bride.fullName || bride.displayName}
                    imgStyle={bride.mediaCss.imgStyle}
                    initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                  />
                </HeritageEngravingAperture>
              </div>
              {renderPersonText(bride)}
            </HeritagePlateSlide>

            <div className="flex flex-col items-center justify-center gap-3 py-2" aria-hidden="true">
              <span className="hidden sm:block w-px h-14 bg-[#C5B293]" />
              <span className="hr-script text-5xl sm:text-6xl text-[#8A6A3E] leading-none">
                &amp;
              </span>
              <span className="hidden sm:block w-px h-14 bg-[#C5B293]" />
            </div>

            <HeritagePlateSlide from="right" delay={0.1} className="space-y-6">
              <div className="relative mx-auto w-fit">
                <HeritageLaurelRight
                  sway
                  className="hr-edge-orn hidden sm:block absolute top-2 -right-14 md:-right-16 w-14 md:w-18 h-auto opacity-55"
                />
                <HeritageEngravingAperture delay={0.12}>
                  <CameoPortrait
                    photo={groom.photo}
                    alt={groom.fullName || groom.displayName}
                    imgStyle={groom.mediaCss.imgStyle}
                    initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                  />
                </HeritageEngravingAperture>
              </div>
              {renderPersonText(groom)}
            </HeritagePlateSlide>
          </div>
        )}
      </div>
    </section>
  );
}

export function HeritageQuote(props: TemplateQuoteProps) {
  const hasContent = Boolean(props.text?.trim() || props.translation?.trim());
  if (!hasContent) return null;

  return (
    <section
      id="quote"
      data-kn-template-component="heritage-quote"
      className="hr-section-pad relative bg-[var(--bg-secondary)] border-y border-[#D4C4A8] overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        opacityClass="opacity-14"
        overlayClass="bg-[#EFE6D5]/88"
      />
      <HeritageFernSpecimen className="hr-edge-orn hidden sm:block absolute left-6 bottom-2 w-16 md:w-20 h-auto opacity-26 z-0 -rotate-12" />
      <div className="hr-container relative z-10">
        <HeritageFolioReveal className="hr-plate-subtle hr-paper-surface max-w-2xl mx-auto px-7 sm:px-14 py-12 sm:py-16 text-center space-y-5">
          <HeritageFloralSpray className="w-44 sm:w-52 mx-auto opacity-85" />
          {props.text?.trim() && (
            <blockquote
              dir={props.dir}
              lang={props.lang}
              className="hr-italic-serif text-xl sm:text-[1.65rem] leading-[1.58] text-[#2B1F18] text-balance"
            >
              &ldquo;{props.text}&rdquo;
            </blockquote>
          )}
          {props.translation?.trim() && (
            <p className="text-xs sm:text-[0.875rem] leading-relaxed text-[#534135] max-w-lg mx-auto">
              {props.translation}
            </p>
          )}
          {props.reference?.trim() && (
            <div className="pt-2 space-y-3">
              <HeritageEngravedRule className="max-w-[11rem] mx-auto" />
              <p className="hr-eyebrow text-[10px] tracking-[0.26em] text-[#756051]">
                {props.reference}
              </p>
            </div>
          )}
        </HeritageFolioReveal>
      </div>
    </section>
  );
}

export function HeritageCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time } = useCountdownTimer(props);

  return (
    <section
      id="countdown"
      data-kn-template-component="heritage-countdown"
      className="py-12 sm:py-16 bg-[var(--bg-secondary)] border-y border-[#C8B79B]"
    >
      <div className="hr-container max-w-3xl text-center space-y-6">
        <div className="space-y-1.5">
          <p className="hr-eyebrow text-[10px] tracking-[0.28em]">Menuju Hari Bahagia</p>
          {displayDate && (
            <p className="hr-italic-serif text-xl sm:text-2xl text-[#2B1F18] tabular-nums">
              {displayDate}
            </p>
          )}
        </div>

        {time?.isUnset ? (
          <p className="hr-italic-serif text-base text-[#756051]">
            Tanggal acara akan segera diumumkan.
          </p>
        ) : time?.isPast ? (
          <p className="hr-italic-serif text-lg text-[#6A2E2B]">{pastMessage}</p>
        ) : (
          <div className="hr-countdown-row border-y border-[#C5B293] py-6">
            {[
              { value: time ? time.days : "--", label: "Hari" },
              { value: time ? String(time.hours).padStart(2, "0") : "--", label: "Jam" },
              { value: time ? String(time.minutes).padStart(2, "0") : "--", label: "Menit" },
              { value: time ? String(time.seconds).padStart(2, "0") : "--", label: "Detik" },
            ].map((unit, idx) => (
              <HeritageChronicleTick
                key={unit.label}
                index={idx}
                className={`space-y-1 ${idx > 0 ? "border-l border-[#D4C4A8]" : ""}`}
              >
                <p className="hr-ink-display text-2xl sm:text-4xl text-[#2B1F18] tabular-nums leading-none">
                  {unit.value}
                </p>
                <p className="hr-eyebrow text-[9px] sm:text-[10px] tracking-[0.22em]">
                  {unit.label}
                </p>
              </HeritageChronicleTick>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function HeritageEvents(props: TemplateEventDetailsProps) {
  const {
    sectionLabel,
    layoutVariant,
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);
  const { extraEvents } = useGuestEvents();
  const visibleExtra = enableGuestExtraEvents ? extraEvents : [];
  const effectiveVariant = layoutVariant ?? "cards";

  return (
    <section
      id="events"
      data-kn-template-component="heritage-events"
      className="hr-section-pad bg-[var(--bg-primary)]"
    >
      <div className="hr-container">
        <HeritageSectionHeader
          eyebrow="Rangkaian Acara"
          title={sectionLabel}
        />

        {resolvedItems.length === 0 ? (
          <p className="text-center hr-italic-serif text-base text-[#756051]">
            Jadwal acara belum ditentukan.
          </p>
        ) : effectiveVariant === "minimal" ? (
          <div
            data-kn-events-layout="minimal"
            className="max-w-3xl mx-auto border-y border-[#B79F7A] divide-y divide-[#D4C4A8]"
          >
            {resolvedItems.map((item, idx) => (
              <div key={item.id} className="py-6 grid grid-cols-1 sm:grid-cols-[120px_1fr_auto] gap-3 sm:gap-6 items-baseline">
                <div>
                  <span className="hr-eyebrow text-[10px] text-[#8A6A3E]">
                    {toRomanNumeral(idx + 1)} &middot; {item.dayName}
                  </span>
                  {item.dateISO && (
                    <p className="text-xs text-[#665345] tabular-nums mt-0.5">{item.dateISO}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <h3 className="hr-ink-display text-lg text-[#2B1F18]">{item.title}</h3>
                  {item.times.map((t, ti) => (
                    <p key={ti} className="text-xs text-[#534135] tabular-nums">
                      {t.label}: {t.value}
                    </p>
                  ))}
                  {item.venue && (
                    <p className="hr-italic-serif text-base text-[#4A382C]">{item.venue}</p>
                  )}
                </div>
                {item.mapsUrl && (
                  <a
                    href={item.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hr-btn-outline !py-2 !px-3.5 text-[10px] shrink-0"
                  >
                    <MapPin size={12} aria-hidden="true" />
                    Peta
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : effectiveVariant === "timeline" ? (
          <div data-kn-events-layout="timeline" className="max-w-2xl mx-auto relative pl-8 sm:pl-12 border-l border-[#B79F7A] space-y-10">
            {resolvedItems.map((item, idx) => (
              <HeritagePlateSlide key={item.id} from="left" delay={idx * 0.06} className="relative space-y-2.5">
                <span
                  aria-hidden="true"
                  className="absolute -left-[calc(2rem+6px)] sm:-left-[calc(3rem+6px)] top-1.5 h-3 w-3 rotate-45 border border-[#6A2E2B] bg-[#FAF5EB]"
                />
                <p className="hr-eyebrow text-[10px] text-[#8A6A3E]">
                  Folio {toRomanNumeral(idx + 1)} &middot; {item.dayName} {item.dateISO}
                </p>
                <h3 className="hr-ink-display text-xl text-[#2B1F18]">{item.title}</h3>
                {item.times.map((t, ti) => (
                  <div key={ti} className="flex items-baseline gap-2 text-sm text-[#4A382C]">
                    <span className="hr-italic-serif">{t.label}</span>
                    <span className="hr-dotted-leader" aria-hidden="true" />
                    <span className="text-xs tabular-nums shrink-0">{t.value}</span>
                  </div>
                ))}
                {item.venue && <p className="text-sm font-semibold text-[#2B1F18] pt-1">{item.venue}</p>}
                {item.address && <p className="text-xs text-[#665345] whitespace-pre-line">{item.address}</p>}
                {item.mapsUrl && (
                  <a
                    href={item.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hr-btn-outline mt-2"
                  >
                    <MapPin size={13} aria-hidden="true" />
                    Petunjuk Arah
                  </a>
                )}
              </HeritagePlateSlide>
            ))}
          </div>
        ) : (
          <div
            data-kn-events-layout="cards"
            className={`hr-events-grid ${
              resolvedItems.length === 1 ? "hr-events-grid-single" : ""
            } max-w-5xl mx-auto`}
          >
            {resolvedItems.map((item, idx) => (
              <HeritagePlateSlide
                key={item.id}
                from={idx % 2 === 0 ? "left" : "right"}
                delay={idx * 0.08}
                className="hr-plate-subtle hr-paper-surface p-7 sm:p-10 text-center flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex justify-center -mb-2">
                    <HeritageCardCartouche className="w-24 sm:w-28 h-auto opacity-68" />
                  </div>
                  <p className="hr-eyebrow text-[10px] tracking-[0.28em] text-[#8A6A3E]">
                    {toRomanNumeral(idx + 1)}
                  </p>
                  <h3 className="hr-ink-display text-xl sm:text-2xl text-[#2B1F18] text-balance">
                    {item.title}
                  </h3>
                  <HeritageEngravedRule className="max-w-[10rem] mx-auto" />
                  {(item.dayName || item.dateISO) && (
                    <p className="hr-italic-serif text-lg sm:text-xl text-[#4A382C] tabular-nums">
                      {[item.dayName, item.dateISO].filter(Boolean).join(", ")}
                    </p>
                  )}
                  {item.times.length > 0 && (
                    <div className="max-w-xs mx-auto space-y-2 pt-1">
                      {item.times.map((t, ti) => (
                        <div key={ti} className="flex items-baseline gap-2 text-xs sm:text-[0.8125rem] text-[#534135]">
                          <span className="hr-italic-serif text-sm">{t.label}</span>
                          <span className="hr-dotted-leader" aria-hidden="true" />
                          <span className="tabular-nums shrink-0">{t.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {(item.venue || item.address) && (
                    <div className="pt-2 space-y-1">
                      {item.venue && (
                        <p className="text-sm font-bold text-[#2B1F18] leading-snug">
                          {item.venue}
                        </p>
                      )}
                      {item.address && (
                        <p className="text-xs text-[#665345] leading-relaxed whitespace-pre-line">
                          {item.address}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {item.mapsUrl && (
                  <div className="pt-2">
                    <a
                      href={item.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hr-btn-outline"
                    >
                      <MapPin size={13} aria-hidden="true" />
                      Buka Peta
                    </a>
                  </div>
                )}
              </HeritagePlateSlide>
            ))}
          </div>
        )}

        {visibleExtra.length > 0 && (
          <div className="max-w-4xl mx-auto mt-10 border-t border-[#C5B293] pt-8 space-y-4">
            <p className="hr-eyebrow text-center text-[10px] tracking-[0.26em]">
              Undangan Khusus
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {visibleExtra.map((ev) => (
                <div key={ev.id} className="hr-plate-subtle hr-paper-surface p-6 text-center space-y-2">
                  <h4 className="hr-ink-display text-base text-[#2B1F18]">{ev.title}</h4>
                  <p className="hr-italic-serif text-sm text-[#534135] tabular-nums">
                    {[ev.dayName, ev.dateISO].filter(Boolean).join(", ")} &middot; {ev.time}
                  </p>
                  <p className="text-xs text-[#665345]">{ev.venue}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {resolvedCalendarHref && resolvedItems.length > 0 && (
          <div className="mt-10 text-center">
            <a href={resolvedCalendarHref} className="hr-btn-outline">
              <Calendar size={13} aria-hidden="true" />
              Simpan ke Kalender
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

export function HeritageImageBreak({ image, caption }: TemplateImageBreakProps) {
  const src = image?.trim() || "";
  if (!src) return null;

  return (
    <section
      id="image-break"
      data-kn-template-component="heritage-image-break"
      className="py-12 sm:py-16 bg-[var(--bg-secondary)]"
    >
      <div className="hr-container max-w-4xl">
        <figure className="hr-photo-mat">
          <div className="relative w-full aspect-[16/10] overflow-hidden bg-[var(--muted)]">
            <Image
              src={src}
              alt={caption || "Dokumentasi pasangan"}
              fill
              unoptimized={shouldUseUnoptimizedImage(src)}
              className="object-cover object-center hr-photo-tone"
              sizes="(max-width: 768px) 100vw, 860px"
            />
          </div>
          {caption?.trim() && (
            <figcaption className="pt-4 text-center hr-italic-serif text-base text-[#665345]">
              {caption}
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  );
}
