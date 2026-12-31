"use client";

import Image from "next/image";
import { ArrowUpRight, Calendar, MapPin } from "lucide-react";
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
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";
import {
  MagazineCompassDivider,
  MagazineFleuronDivider,
  MagazineOliveLily,
  MagazineOvalStamp,
  MagazinePoppyEtching,
  MagazineRoseEtching,
  MagazineSectionMasthead,
} from "./MagazineMotifs";
import {
  MagazineAperture,
  MagazineColumnGlide,
  MagazinePressReveal,
  MagazineStampSettle,
  MagazineTickCell,
} from "./MagazineMotion";

function EditorialPortrait({
  photo,
  alt,
  imgStyle,
  indexLabel,
  initials,
  aspectClass = "aspect-[4/5]",
}: {
  photo: string;
  alt: string;
  imgStyle?: React.CSSProperties;
  indexLabel: string;
  initials: string;
  aspectClass?: string;
}) {
  return (
    <figure className="space-y-2">
      <div className={`relative w-full ${aspectClass} overflow-hidden bg-[#EAE7E0] border border-[#1A1918]`}>
        {photo ? (
          <Image
            src={photo}
            alt={alt}
            fill
            unoptimized={shouldUseUnoptimizedImage(photo)}
            className="object-cover object-top mg-photo-editorial"
            style={imgStyle}
            sizes="(max-width: 640px) 100vw, 44vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F3F1EC]">
            <span className="mg-display text-7xl text-[#8F241E]/70">{initials}</span>
          </div>
        )}
      </div>
      <figcaption className="flex items-center justify-between mg-meta text-[9px] text-[#66625B] border-b border-[#D6D2C9] pb-1.5">
        <span>Portrait</span>
        <span>{indexLabel}</span>
      </figcaption>
    </figure>
  );
}

export function MagazineCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const effectiveVariant = layoutVariant ?? "side-by-side";

  const renderBio = (person: typeof bride, indexNum: string) => (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="mg-meta text-[10px] text-[#8F241E]">
          {indexNum} / {person.roleLabel}
        </span>
      </div>
      <h3 className="mg-display text-[clamp(2.1rem,4vw,3.3rem)] leading-[0.98] text-[#111110] break-words">
        {person.displayName}
      </h3>
      {person.fullName && person.fullName !== person.displayName && (
        <p className="text-xs sm:text-sm font-medium tracking-[0.02em] text-[#3E3C37] break-words">
          {person.fullName}
        </p>
      )}
      {person.parents.length > 0 && (
        <p className="text-xs sm:text-[0.8125rem] text-[#57534C] leading-relaxed border-t border-[#D6D2C9] pt-3">
          <span className="mg-meta text-[9px] text-[#66625B] block mb-1">
            {person.parentLabel}
          </span>
          {person.parents.join(" & ")}
        </p>
      )}
      {person.instagram && (
        <a
          href={
            person.instagram.startsWith("http")
              ? person.instagram
              : `https://instagram.com/${person.instagram.replace(/^@/, "")}`
          }
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 min-h-[36px] mg-meta text-[10px] text-[#111110] hover:text-[#8F241E] transition-colors"
        >
          <ArrowUpRight size={13} aria-hidden="true" />
          <span>
            @{person.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").replace(/\/$/, "")}
          </span>
        </a>
      )}
    </div>
  );

  return (
    <section
      id="couple"
      data-kn-template-component="magazine-couple"
      className="mg-section-pad bg-[var(--bg-primary)]"
    >
      <div className="mg-container">
        <MagazineSectionMasthead
          folio="PP. 01 — 02"
          label="Profile Feature"
          title={sectionLabel}
          divider="compass"
        />

        {effectiveVariant === "portrait" ? (
          <div data-kn-role="magazine-couple-grid" className="max-w-2xl mx-auto space-y-16">
            <MagazineColumnGlide side="left" className="relative space-y-6">
              <div className="mg-edge-orn pointer-events-none hidden sm:block absolute -left-8 top-6 opacity-60">
                <MagazineOliveLily className="w-20" />
              </div>
              <MagazineAperture>
                <EditorialPortrait
                  photo={bride.photo}
                  alt={bride.fullName || bride.displayName}
                  imgStyle={bride.mediaCss.imgStyle}
                  indexLabel="FIG. 01"
                  initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                />
              </MagazineAperture>
              {renderBio(bride, "01")}
            </MagazineColumnGlide>
            <MagazineColumnGlide side="right" delay={0.07} className="relative space-y-6">
              <div className="mg-edge-orn pointer-events-none hidden sm:block absolute -right-6 top-6 opacity-65">
                <MagazinePoppyEtching className="w-11" />
              </div>
              <MagazineAperture delay={0.06}>
                <EditorialPortrait
                  photo={groom.photo}
                  alt={groom.fullName || groom.displayName}
                  imgStyle={groom.mediaCss.imgStyle}
                  indexLabel="FIG. 02"
                  initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                />
              </MagazineAperture>
              {renderBio(groom, "02")}
            </MagazineColumnGlide>
          </div>
        ) : effectiveVariant === "editorial" ? (
          <div data-kn-role="magazine-couple-grid" className="space-y-12">
            <MagazineColumnGlide
              side="left"
              className="relative grid grid-cols-1 md:grid-cols-[0.85fr_1.15fr] gap-8 items-center border-b border-[#D6D2C9] pb-12"
            >
              <MagazineAperture>
                <EditorialPortrait
                  photo={bride.photo}
                  alt={bride.fullName || bride.displayName}
                  imgStyle={bride.mediaCss.imgStyle}
                  indexLabel="FIG. 01"
                  initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                  aspectClass="aspect-[4/4]"
                />
              </MagazineAperture>
              <div className="md:pl-6">{renderBio(bride, "01")}</div>
            </MagazineColumnGlide>
            <MagazineColumnGlide
              side="right"
              delay={0.07}
              className="relative grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-8 items-center"
            >
              <div className="order-2 md:order-1 md:pr-6">{renderBio(groom, "02")}</div>
              <div className="order-1 md:order-2">
                <MagazineAperture delay={0.06}>
                  <EditorialPortrait
                    photo={groom.photo}
                    alt={groom.fullName || groom.displayName}
                    imgStyle={groom.mediaCss.imgStyle}
                    indexLabel="FIG. 02"
                    initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                    aspectClass="aspect-[4/4]"
                  />
                </MagazineAperture>
              </div>
            </MagazineColumnGlide>
          </div>
        ) : (
          <div data-kn-role="magazine-couple-grid" className="mg-couple-spread">
            <MagazineColumnGlide side="left" className="relative space-y-6">
              <div className="mg-edge-orn pointer-events-none hidden md:block absolute -left-4 -top-4 opacity-55 z-10">
                <MagazineOliveLily className="w-16" />
              </div>
              <MagazineAperture>
                <EditorialPortrait
                  photo={bride.photo}
                  alt={bride.fullName || bride.displayName}
                  imgStyle={bride.mediaCss.imgStyle}
                  indexLabel="FIG. 01"
                  initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                />
              </MagazineAperture>
              {renderBio(bride, "01")}
            </MagazineColumnGlide>

            <div className="mg-couple-gutter self-stretch bg-[#1A1918]" aria-hidden="true" />

            <MagazineColumnGlide side="right" delay={0.08} className="relative space-y-6 md:mt-14">
              {renderBio(groom, "02")}
              <div className="mg-edge-orn pointer-events-none hidden md:block absolute -right-7 lg:-right-9 top-6 opacity-60 z-10">
                <MagazinePoppyEtching className="w-10" />
              </div>
              <MagazineAperture delay={0.08}>
                <EditorialPortrait
                  photo={groom.photo}
                  alt={groom.fullName || groom.displayName}
                  imgStyle={groom.mediaCss.imgStyle}
                  indexLabel="FIG. 02"
                  initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                />
              </MagazineAperture>
            </MagazineColumnGlide>
          </div>
        )}
      </div>
    </section>
  );
}

export function MagazineQuote(props: TemplateQuoteProps) {
  const hasContent = Boolean(props.text?.trim() || props.translation?.trim());
  if (!hasContent) return null;

  return (
    <section
      id="quote"
      data-kn-template-component="magazine-quote"
      className="mg-section-pad relative bg-[var(--bg-secondary)] border-y border-[#1A1918] overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        opacityClass="opacity-14"
        overlayClass="bg-[#F3F1EC]/88"
      />
      <div
        aria-hidden="true"
        className="mg-edge-orn pointer-events-none hidden sm:block absolute right-4 bottom-3 opacity-[0.22]"
      >
        <MagazineRoseEtching className="w-28 sm:w-40" />
      </div>
      <div className="mg-container relative z-10">
        <div className="max-w-5xl border-t-2 border-b border-[#111110] py-10 sm:py-14 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <span className="mg-meta text-[10px] text-[#8F241E]">Epigraph</span>
            {props.reference?.trim() && (
              <span className="mg-meta text-[10px] text-[#3E3C37]">{props.reference}</span>
            )}
          </div>
          {props.text?.trim() && (
            <MagazinePressReveal from="bottom">
              <blockquote
                dir={props.dir}
                lang={props.lang}
                className="mg-italic text-[clamp(1.65rem,4.2vw,3.15rem)] leading-[1.2] text-[#111110] text-balance"
              >
                &ldquo;{props.text}&rdquo;
              </blockquote>
            </MagazinePressReveal>
          )}
          <div className="max-w-[200px]">
            <MagazineFleuronDivider className="w-28 sm:w-36" />
          </div>
          {props.translation?.trim() && (
            <MagazineColumnGlide side="up" delay={0.12}>
              <p className="text-sm sm:text-base text-[#3E3C37] max-w-2xl leading-relaxed">
                {props.translation}
              </p>
            </MagazineColumnGlide>
          )}
        </div>
      </div>
    </section>
  );
}

export function MagazineCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time } = useCountdownTimer(props);

  return (
    <section
      id="countdown"
      data-kn-template-component="magazine-countdown"
      className="py-8 sm:py-10 bg-[#111110] text-[#FCFCFA]"
    >
      <div className="mg-container mg-countdown-strip">
        <div className="space-y-2">
          <span className="mg-meta text-[10px] text-[#E09B95]">Save The Date</span>
          {displayDate && (
            <p className="mg-display text-2xl sm:text-3xl text-white tabular-nums">
              {displayDate}
            </p>
          )}
          <div className="max-w-[180px] pt-1">
            <MagazineCompassDivider inverted className="w-40" />
          </div>
        </div>

        {time?.isUnset ? (
          <p className="mg-meta text-xs text-white/75">Date To Be Announced</p>
        ) : time?.isPast ? (
          <p className="mg-italic text-xl text-white">{pastMessage}</p>
        ) : (
          <div className="mg-countdown-nums">
            {[
              { value: time ? time.days : "--", label: "Days" },
              { value: time ? String(time.hours).padStart(2, "0") : "--", label: "Hrs" },
              { value: time ? String(time.minutes).padStart(2, "0") : "--", label: "Min" },
              { value: time ? String(time.seconds).padStart(2, "0") : "--", label: "Sec" },
            ].map((item, idx) => (
              <MagazineTickCell
                key={item.label}
                delay={0.05 + idx * 0.06}
                className="space-y-0.5 text-left sm:text-right"
              >
                <p className="mg-display text-3xl sm:text-4xl leading-none text-white tabular-nums">
                  {item.value}
                </p>
                <p className="mg-meta text-[9px] text-white/65">{item.label}</p>
              </MagazineTickCell>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function MagazineEvents(props: TemplateEventDetailsProps) {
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
      data-kn-template-component="magazine-events"
      className="mg-section-pad bg-[var(--bg-primary)]"
    >
      <div className="mg-container">
        <MagazineSectionMasthead
          folio="PP. 03 — SCHEDULE"
          label="Directory"
          title={sectionLabel}
        />

        {resolvedItems.length === 0 ? (
          <p className="text-sm text-[#66625B]">Jadwal acara belum ditambahkan.</p>
        ) : effectiveVariant === "minimal" ? (
          <div
            data-kn-events-layout="minimal"
            className="border-t-2 border-b border-[#111110] divide-y divide-[#D6D2C9]"
          >
            {resolvedItems.map((item, idx) => (
              <div
                key={item.id}
                className="py-5 grid grid-cols-1 md:grid-cols-[80px_180px_1fr_auto] gap-3 md:gap-6 items-baseline"
              >
                <span className="mg-display text-xl text-[#8F241E] tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="mg-meta text-[10px] text-[#111110]">{item.dayName}</p>
                  <p className="text-xs text-[#57534C] tabular-nums">{item.dateISO}</p>
                </div>
                <div className="space-y-1">
                  <h3 className="mg-display text-2xl text-[#111110]">{item.title}</h3>
                  <p className="text-xs text-[#3E3C37] tabular-nums">
                    {item.times.map((t) => `${t.label}: ${t.value}`).join(" · ")}
                  </p>
                  {item.venue && <p className="text-xs font-semibold text-[#111110]">{item.venue}</p>}
                </div>
                {item.mapsUrl && (
                  <a
                    href={item.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mg-btn-line !py-2 !px-3 text-[10px] shrink-0"
                  >
                    Maps
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : effectiveVariant === "timeline" ? (
          <div
            data-kn-events-layout="timeline"
            className="border-l-2 border-[#111110] pl-6 sm:pl-10 space-y-10 max-w-3xl"
          >
            {resolvedItems.map((item, idx) => (
              <MagazineColumnGlide
                key={item.id}
                side="up"
                delay={idx * 0.06}
                className="space-y-2.5 border-b border-[#D6D2C9] pb-8"
              >
                <p className="mg-meta text-[10px] text-[#8F241E]">
                  Session {String(idx + 1).padStart(2, "0")} &mdash; {item.dayName} {item.dateISO}
                </p>
                <h3 className="mg-display text-3xl text-[#111110]">{item.title}</h3>
                {item.times.map((t, ti) => (
                  <p key={ti} className="text-sm font-medium text-[#111110] tabular-nums">
                    <span className="mg-meta text-[10px] text-[#66625B] mr-2">{t.label}</span>
                    {t.value}
                  </p>
                ))}
                {item.venue && <p className="text-sm font-semibold text-[#111110]">{item.venue}</p>}
                {item.address && <p className="text-xs text-[#57534C] whitespace-pre-line">{item.address}</p>}
                {item.mapsUrl && (
                  <a
                    href={item.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mg-btn-line mt-2"
                  >
                    <MapPin size={13} aria-hidden="true" />
                    Directions
                  </a>
                )}
              </MagazineColumnGlide>
            ))}
          </div>
        ) : (
          <div
            data-kn-events-layout="cards"
            className={`mg-events-broadsheet ${
              resolvedItems.length === 1 ? "mg-events-broadsheet-single" : ""
            }`}
          >
            {resolvedItems.map((item, idx) => (
              <MagazineColumnGlide
                key={item.id}
                side={idx % 2 === 0 ? "left" : "right"}
                delay={idx * 0.07}
                className={`relative overflow-hidden p-7 sm:p-10 flex flex-col justify-between gap-7 border-b md:border-b-0 border-[#D6D2C9] ${
                  idx % 2 === 1 ? "md:border-l md:border-[#111110]" : ""
                } ${idx >= 2 ? "md:border-t md:border-[#111110]" : ""}`}
              >
                <div className="mg-edge-orn pointer-events-none hidden sm:block absolute right-3 bottom-3 opacity-22">
                  <MagazineStampSettle delay={0.2 + idx * 0.08} fromRotate={-11} toRotate={-4}>
                    <MagazineOvalStamp className="w-20 sm:w-28" />
                  </MagazineStampSettle>
                </div>
                <div className="space-y-4 relative z-[1]">
                  <div className="flex items-baseline justify-between gap-3 border-b border-[#D6D2C9] pb-3">
                    <span className="mg-display text-4xl sm:text-5xl text-[#8F241E] leading-none tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="mg-meta text-[10px] text-[#3E3C37] text-right">
                      {[item.dayName, item.dateISO].filter(Boolean).join(" · ")}
                    </span>
                  </div>

                  <h3 className="mg-display text-3xl sm:text-4xl leading-[1.02] text-[#111110] text-balance">
                    {item.title}
                  </h3>

                  {item.times.length > 0 && (
                    <div className="space-y-1.5">
                      {item.times.map((t, ti) => (
                        <p key={ti} className="text-sm text-[#111110] tabular-nums">
                          <span className="mg-meta text-[10px] text-[#66625B] mr-2.5">
                            {t.label}
                          </span>
                          <span className="font-medium">{t.value}</span>
                        </p>
                      ))}
                    </div>
                  )}

                  {(item.venue || item.address) && (
                    <div className="pt-2 space-y-1">
                      {item.venue && (
                        <p className="text-sm font-bold text-[#111110]">{item.venue}</p>
                      )}
                      {item.address && (
                        <p className="text-xs text-[#57534C] leading-relaxed whitespace-pre-line">
                          {item.address}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {item.mapsUrl && (
                  <div className="relative z-[1]">
                    <a
                      href={item.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mg-btn-line"
                    >
                      <span>Open Map</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </div>
                )}
              </MagazineColumnGlide>
            ))}
          </div>
        )}

        {visibleExtra.length > 0 && (
          <div className="mt-10 pt-6 border-t border-[#D6D2C9] space-y-4">
            <p className="mg-meta text-[10px] text-[#8F241E]">Additional Invitations</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleExtra.map((ev) => (
                <div key={ev.id} className="border-t border-[#111110] pt-4 space-y-1">
                  <h4 className="mg-display text-2xl text-[#111110]">{ev.title}</h4>
                  <p className="text-xs text-[#3E3C37] tabular-nums">
                    {[ev.dayName, ev.dateISO].filter(Boolean).join(", ")} &middot; {ev.time}
                  </p>
                  <p className="text-xs text-[#57534C]">{ev.venue}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {resolvedCalendarHref && resolvedItems.length > 0 && (
          <div className="mt-8 flex justify-end">
            <a href={resolvedCalendarHref} className="mg-btn-ink">
              <Calendar size={13} aria-hidden="true" />
              <span>Add To Calendar</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

export function MagazineImageBreak({ image, caption }: TemplateImageBreakProps) {
  const src = image?.trim() || "";
  if (!src) return null;

  return (
    <section
      id="image-break"
      data-kn-template-component="magazine-image-break"
      className="py-6 sm:py-10 bg-[var(--bg-secondary)] border-y border-[#1A1918]"
    >
      <div className="mg-container">
        <figure className="space-y-2">
          <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] overflow-hidden bg-[#EAE7E0] border border-[#1A1918]">
            <Image
              src={src}
              alt={caption || "Editorial spread"}
              fill
              unoptimized={shouldUseUnoptimizedImage(src)}
              className="object-cover object-center mg-photo-editorial"
              sizes="100vw"
            />
          </div>
          {caption?.trim() && (
            <figcaption className="flex items-center justify-between gap-3 mg-meta text-[10px] text-[#3E3C37]">
              <span>Full-Bleed Plate</span>
              <span>{caption}</span>
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  );
}
