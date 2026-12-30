"use client";

import Image from "next/image";
import { AtSign, Calendar, Clock, MapPin } from "lucide-react";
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
  TemplateReveal,
  TemplateSectionBackdrop,
} from "@/src/templates/shared/motion-presets";
import {
  RivieraAmalfiVilla,
  RivieraCitrusBlossom,
  RivieraLemonBranch,
  RivieraMajolicaCorner,
  RivieraMajolicaRibbon,
  RivieraPostmarkStamp,
  RivieraSunEmblem,
  RivieraWaveRule,
} from "./RivieraMotifs";

function SectionTitleBand({
  index,
  eyebrow,
  title,
  subtitle,
  align = "left",
}: {
  index: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
}) {
  const isCenter = align === "center";
  return (
    <div className={`mb-10 sm:mb-12 ${isCenter ? "text-center max-w-2xl mx-auto" : "max-w-2xl"}`}>
      <div
        className={`flex items-center gap-3 mb-2.5 ${
          isCenter ? "justify-center" : "justify-start"
        }`}
      >
        <span className="rv-mono text-[10px] text-[var(--rv-terra)] font-medium">
          {index} &middot; {eyebrow}
        </span>
        <span className="h-px w-8 bg-[var(--rv-lemon)]" aria-hidden="true" />
      </div>
      <h2 className="rv-display text-[clamp(1.95rem,4.4vw,3.1rem)] leading-[1.06] text-[var(--rv-ink)]">
        {title}
      </h2>
      {subtitle && (
        <p className="rv-body text-sm sm:text-[0.95rem] text-[var(--rv-ink-soft)] mt-3">
          {subtitle}
        </p>
      )}
    </div>
  );
}

function VillaPortrait({
  photo,
  alt,
  imgStyle,
  frameClass,
  initials,
  accentSide,
}: {
  photo: string;
  alt: string;
  imgStyle?: React.CSSProperties;
  frameClass: string;
  initials: string;
  accentSide: "left" | "right";
}) {
  return (
    <figure className="relative w-full max-w-[21.5rem] mx-auto md:mx-0">
      <div className="relative rv-stamp-mat">
        <div className={`${frameClass} relative w-full aspect-[4/5]`}>
          {photo ? (
            <Image
              src={photo}
              alt={alt}
              fill
              unoptimized={shouldUseUnoptimizedImage(photo)}
              style={imgStyle}
              className="object-cover object-top rv-photo-sunlit"
              sizes="(max-width: 768px) 84vw, 340px"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center rv-surface-sand gap-2">
              <span className="rv-display text-6xl text-[var(--rv-sea-deep)]">
                {initials}
              </span>
              <RivieraWaveRule className="w-20 h-4 text-[var(--rv-terra)]" />
            </div>
          )}
        </div>
        {accentSide === "left" ? (
          <>
            <RivieraMajolicaCorner className="hidden sm:block rv-edge-orn absolute left-0 top-0 w-12 h-12 opacity-60 z-10" />
            <RivieraLemonBranch
              className="hidden sm:block rv-edge-orn absolute -left-8 -bottom-7 w-24 h-auto opacity-95 -scale-x-100 z-20"
              sway={false}
            />
          </>
        ) : (
          <>
            <RivieraMajolicaCorner
              flip="xy"
              className="hidden sm:block rv-edge-orn absolute right-0 bottom-0 w-12 h-12 opacity-55 z-10"
            />
            <RivieraCitrusBlossom
              className="hidden sm:block rv-edge-orn absolute -right-9 -top-7 w-24 h-auto opacity-95 z-20"
              sway
            />
          </>
        )}
      </div>
    </figure>
  );
}

export function RivieraCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const variant = layoutVariant ?? "editorial";

  const renderBio = (person: typeof bride, tag: string) => (
    <div className="space-y-3 min-w-0">
      <span className="rv-mono text-[10px] text-[var(--rv-terra)] block">
        {tag} &middot; {person.roleLabel}
      </span>
      <h3 className="rv-display text-[clamp(1.8rem,3.6vw,2.75rem)] leading-[1.06] text-[var(--rv-ink)] break-words">
        {person.displayName}
      </h3>
      {person.fullName && person.fullName !== person.displayName && (
        <p className="rv-body text-sm text-[var(--rv-ink-soft)] break-words">
          {person.fullName}
        </p>
      )}
      {person.parents.length > 0 && (
        <p className="rv-body text-xs sm:text-sm text-[var(--rv-ink-soft)] pt-2 border-t border-[var(--rv-rule-soft)] leading-relaxed">
          <span className="rv-mono text-[10px] text-[var(--rv-muted)] block mb-1">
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
          className="inline-flex items-center gap-1.5 min-h-[44px] rv-mono text-[10px] text-[var(--rv-sea-deep)] hover:text-[var(--rv-terra)] transition-colors"
        >
          <AtSign size={13} aria-hidden="true" />
          <span>
            {person.instagram
              .replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
              .replace(/^@/, "")
              .replace(/\/$/, "")}
          </span>
        </a>
      )}
    </div>
  );

  return (
    <section
      id="couple"
      data-kn-template-component="riviera-couple"
      className="rv-section rv-surface-limestone"
    >
      <div className="rv-container">
        <SectionTitleBand
          index="01"
          eyebrow="Mempelai"
          title={sectionLabel}
          subtitle="Dua kisah yang berlabuh bersama di bawah cahaya pagi tepian laut."
        />

        {variant === "portrait" ? (
          <div data-kn-role="riviera-couple-grid" className="max-w-xl mx-auto space-y-14">
            <TemplateReveal personality="riviera" className="space-y-5">
              <VillaPortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                frameClass="rv-arch-frame"
                initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                accentSide="left"
              />
              {renderBio(bride, "La Sposa")}
            </TemplateReveal>
            <TemplateReveal personality="riviera" delay={0.08} className="space-y-5">
              <VillaPortrait
                photo={groom.photo}
                alt={groom.fullName || groom.displayName}
                imgStyle={groom.mediaCss.imgStyle}
                frameClass="rv-portal-frame"
                initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                accentSide="right"
              />
              {renderBio(groom, "Lo Sposo")}
            </TemplateReveal>
          </div>
        ) : variant === "side-by-side" ? (
          <div data-kn-role="riviera-couple-grid" className="rv-couple-grid">
            <TemplateReveal personality="riviera" className="space-y-6">
              <VillaPortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                frameClass="rv-arch-frame"
                initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                accentSide="left"
              />
              {renderBio(bride, "La Sposa")}
            </TemplateReveal>
            <TemplateReveal personality="riviera" delay={0.08} className="space-y-6">
              <VillaPortrait
                photo={groom.photo}
                alt={groom.fullName || groom.displayName}
                imgStyle={groom.mediaCss.imgStyle}
                frameClass="rv-arch-frame"
                initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                accentSide="right"
              />
              {renderBio(groom, "Lo Sposo")}
            </TemplateReveal>
          </div>
        ) : (
          /* Default Asymmetric Amalfi Terrace Stagger */
          <div data-kn-role="riviera-couple-grid" className="space-y-10">
            <div className="rv-couple-grid">
              <TemplateReveal personality="riviera" className="space-y-6">
                <VillaPortrait
                  photo={bride.photo}
                  alt={bride.fullName || bride.displayName}
                  imgStyle={bride.mediaCss.imgStyle}
                  frameClass="rv-arch-frame"
                  initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                  accentSide="left"
                />
                {renderBio(bride, "La Sposa")}
              </TemplateReveal>

              <TemplateReveal
                personality="riviera"
                delay={0.1}
                className="rv-couple-stagger space-y-6 flex flex-col"
              >
                <div className="order-2 md:order-1">
                  {renderBio(groom, "Lo Sposo")}
                </div>
                <div className="order-1 md:order-2">
                  <VillaPortrait
                    photo={groom.photo}
                    alt={groom.fullName || groom.displayName}
                    imgStyle={groom.mediaCss.imgStyle}
                    frameClass="rv-portal-frame"
                    initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                    accentSide="right"
                  />
                </div>
              </TemplateReveal>
            </div>
            <div className="flex justify-center pt-2" aria-hidden="true">
              <RivieraSunEmblem className="w-24 sm:w-28 h-auto opacity-85" drift />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function RivieraQuote(props: TemplateQuoteProps) {
  const text = props.text?.trim() || "";
  const translation = props.translation?.trim() || "";
  const reference = props.reference?.trim() || "";
  const hasContent = Boolean(text || translation || reference);

  return (
    <section
      id="quote"
      data-kn-template-component="riviera-quote"
      className="relative overflow-hidden rv-surface-sand border-y border-[var(--rv-rule)] py-14 sm:py-20"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--rv-sand)]/85"
      />

      <RivieraSunEmblem
        drift
        className="hidden md:block rv-edge-orn absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-auto opacity-[0.09] z-0"
      />
      <RivieraCitrusBlossom
        className="hidden md:block rv-edge-orn absolute -right-4 -bottom-6 w-36 lg:w-44 h-auto opacity-55 z-0"
        sway
      />
      <RivieraMajolicaCorner
        className="hidden lg:block rv-edge-orn absolute left-4 top-4 w-16 h-16 opacity-35 z-0"
      />

      <div className="relative z-10 rv-container max-w-3xl text-center space-y-6">
        <RivieraWaveRule className="w-32 sm:w-36 h-auto mx-auto opacity-85" />
        {hasContent ? (
          <>
            {text && (
              <blockquote className="rv-display text-[clamp(1.45rem,3.4vw,2.35rem)] leading-[1.35] text-[var(--rv-ink)] italic">
                &ldquo;{text}&rdquo;
              </blockquote>
            )}
            {translation && (
              <p className="rv-body text-sm sm:text-base text-[var(--rv-ink-soft)] max-w-xl mx-auto">
                {translation}
              </p>
            )}
            {reference && (
              <p className="rv-mono text-[10px] text-[var(--rv-terra)]">
                &mdash; {reference} &mdash;
              </p>
            )}
          </>
        ) : (
          <p className="rv-mono text-[10px] text-[var(--rv-muted)]">
            Sotto il Sole del Mediterraneo
          </p>
        )}
      </div>
    </section>
  );
}

export function RivieraCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time } = useCountdownTimer(props);
  const items = time
    ? [
        { label: "Hari", value: String(time.days).padStart(2, "0") },
        { label: "Jam", value: String(time.hours).padStart(2, "0") },
        { label: "Menit", value: String(time.minutes).padStart(2, "0") },
        { label: "Detik", value: String(time.seconds).padStart(2, "0") },
      ]
    : [
        { label: "Hari", value: "--" },
        { label: "Jam", value: "--" },
        { label: "Menit", value: "--" },
        { label: "Detik", value: "--" },
      ];

  return (
    <section
      id="countdown"
      data-kn-template-component="riviera-countdown"
      className="relative overflow-hidden rv-surface-sea"
    >
      <RivieraMajolicaRibbon />
      <RivieraPostmarkStamp
        className="hidden md:block rv-edge-orn absolute -left-8 top-1/2 -translate-y-1/2 w-36 h-36 opacity-20 brightness-[2.6] grayscale -rotate-12"
      />
      <RivieraPostmarkStamp
        className="hidden md:block rv-edge-orn absolute -right-8 top-1/2 -translate-y-1/2 w-36 h-36 opacity-20 brightness-[2.6] grayscale rotate-12"
      />
      <div className="relative z-10 rv-container py-14 sm:py-16 text-center space-y-6">
        <div className="space-y-2">
          <p className="rv-mono text-[10px] text-[var(--rv-on-sea)]/90">
            Menuju Hari Bahagia
          </p>
          {displayDate && (
            <p className="rv-display text-2xl sm:text-3xl text-[var(--rv-on-sea)] rv-num">
              {displayDate}
            </p>
          )}
        </div>

        {time?.isPast ? (
          <p className="rv-display text-2xl italic text-[var(--rv-on-sea)]">
            {pastMessage}
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-12 pt-2">
            {items.map((unit, idx) => (
              <div key={unit.label} className="flex items-center gap-6 sm:gap-12">
                <div className="min-w-[4.25rem]">
                  <span className="block rv-display text-[clamp(2.4rem,6vw,3.9rem)] leading-none text-[var(--rv-on-sea)] rv-num">
                    {unit.value}
                  </span>
                  <span className="block rv-mono text-[9.5px] text-[var(--rv-on-sea)]/88 mt-2">
                    {unit.label}
                  </span>
                </div>
                {idx < items.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-block h-2 w-2 rotate-45 border border-[var(--rv-on-sea)]/45"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <RivieraMajolicaRibbon />
    </section>
  );
}

function formatDayNumber(dateISO: string): string {
  const m = dateISO.match(/^\d{4}-\d{2}-(\d{2})$/);
  return m ? m[1] : "--";
}

function formatMonthYear(dateISO: string): string {
  const parsed = dateISO ? new Date(`${dateISO}T00:00:00`) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return dateISO || "";
  return parsed.toLocaleDateString("id-ID", { month: "short", year: "numeric" });
}

export function RivieraEvents(props: TemplateEventDetailsProps) {
  const {
    sectionLabel,
    layoutVariant,
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);
  const { extraEvents } = useGuestEvents();

  const extraMapped = enableGuestExtraEvents
    ? extraEvents.map((ev) => ({
        id: ev.id,
        title: ev.title,
        dateISO: ev.dateISO,
        dayName: ev.dayName,
        times: [{ label: "Jadwal", value: ev.time }],
        venue: ev.venue,
        address: ev.address,
        mapsUrl: ev.mapsUrl,
      }))
    : [];

  const events = [...resolvedItems, ...extraMapped];
  const variant = layoutVariant ?? "cards";

  return (
    <section
      id="events"
      data-kn-template-component="riviera-events"
      className="rv-section rv-surface-limestone"
    >
      <div className="rv-container">
        <SectionTitleBand
          index="02"
          eyebrow="Itinerari Pesisir"
          title={sectionLabel}
          subtitle="Rangkaian momen kebersamaan yang telah kami siapkan untuk Anda hadiri."
        />

        {events.length === 0 ? (
          <div className="border border-dashed border-[var(--rv-rule)] p-8 text-center">
            <p className="rv-body text-sm text-[var(--rv-muted)]">
              Jadwal acara akan segera diumumkan.
            </p>
          </div>
        ) : variant === "minimal" ? (
          <div data-kn-events-layout="minimal" className="divide-y divide-[var(--rv-rule)] border-y border-[var(--rv-rule)]">
            {events.map((item, idx) => (
              <div
                key={item.id || idx}
                className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <span className="rv-mono text-[10px] text-[var(--rv-terra)]">
                    {item.dayName ? `${item.dayName}, ` : ""}
                    {item.dateISO}
                  </span>
                  <h3 className="rv-display text-2xl text-[var(--rv-ink)]">{item.title}</h3>
                  <p className="rv-body text-sm text-[var(--rv-ink-soft)]">
                    {item.venue}
                    {item.address ? ` — ${item.address}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {item.times.map((t, tidx) => (
                    <span key={tidx} className="rv-mono text-[10px] text-[var(--rv-sea-deep)] rv-num">
                      {t.label ? `${t.label}: ` : ""}
                      {t.value}
                    </span>
                  ))}
                  {item.mapsUrl && (
                    <a
                      href={item.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rv-btn-outline"
                    >
                      <MapPin size={13} aria-hidden="true" />
                      <span>Peta Lokasi</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : variant === "timeline" ? (
          <div data-kn-events-layout="timeline" className="max-w-3xl space-y-6 border-l border-[var(--rv-sea-deep)]/35 pl-6 sm:pl-8">
            {events.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="riviera" delay={idx * 0.05}>
                <article className="border border-[var(--rv-rule)] rv-surface-card p-6 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rv-rule-soft)] pb-2.5">
                    <h3 className="rv-display text-2xl sm:text-3xl text-[var(--rv-ink)]">
                      {item.title}
                    </h3>
                    <span className="rv-mono text-[10px] text-[var(--rv-terra)] rv-num">
                      {item.dayName} &middot; {formatMonthYear(item.dateISO)}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-sm rv-body text-[var(--rv-ink-soft)]">
                    {item.times.map((t, tidx) => (
                      <p key={tidx} className="flex items-center gap-2 rv-num">
                        <Clock size={14} className="text-[var(--rv-sea-deep)] shrink-0" aria-hidden="true" />
                        <span>
                          {t.label ? `${t.label}: ` : ""}
                          {t.value}
                        </span>
                      </p>
                    ))}
                    {item.venue && (
                      <p className="font-medium text-[var(--rv-ink)]">{item.venue}</p>
                    )}
                    {item.address && <p className="whitespace-pre-line">{item.address}</p>}
                  </div>
                  {item.mapsUrl && (
                    <div className="pt-2">
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rv-btn-outline"
                      >
                        <MapPin size={13} aria-hidden="true" />
                        <span>Buka Peta</span>
                      </a>
                    </div>
                  )}
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : (
          /* Default Travel Itinerary Docket Cards */
          <div data-kn-events-layout="cards" className="rv-events-grid">
            {events.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="riviera" delay={idx * 0.06}>
                <article className="relative overflow-hidden h-full border border-[var(--rv-rule)] rv-surface-card flex flex-col justify-between">
                  <RivieraMajolicaCorner
                    flip="x"
                    className="hidden sm:block rv-edge-orn absolute right-0 top-0 w-12 h-12 opacity-40 z-0"
                  />
                  <div className="relative z-10">
                    {/* Boarding-pass date header bar */}
                    <div className="flex items-center justify-between gap-4 border-b border-[var(--rv-rule)] rv-surface-sand px-6 py-4">
                      <div className="flex items-baseline gap-3">
                        <span className="rv-display text-4xl leading-none text-[var(--rv-sea-deep)] rv-num">
                          {formatDayNumber(item.dateISO)}
                        </span>
                        <div className="rv-mono text-[9.5px] text-[var(--rv-ink-soft)] leading-tight rv-num">
                          <span className="block">{item.dayName || "Perayaan"}</span>
                          <span className="block text-[var(--rv-muted)]">
                            {formatMonthYear(item.dateISO)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="rv-mono text-[9.5px] text-[var(--rv-terra)]">
                          Tappa {String(idx + 1).padStart(2, "0")}
                        </span>
                        <RivieraPostmarkStamp
                          className={`w-10 h-10 sm:w-12 sm:h-12 opacity-55 ${idx % 2 === 0 ? "rotate-6" : "-rotate-6"}`}
                        />
                      </div>
                    </div>

                    <div className="p-6 space-y-4">
                      <h3 className="rv-display text-2xl sm:text-[1.85rem] text-[var(--rv-ink)]">
                        {item.title}
                      </h3>

                      {item.times.length > 0 && (
                        <div className="space-y-1.5 border-l border-[var(--rv-lemon)] pl-3">
                          {item.times.map((t, tidx) => (
                            <p key={tidx} className="rv-body text-sm text-[var(--rv-ink-soft)] rv-num">
                              {t.label && (
                                <span className="rv-mono text-[10px] text-[var(--rv-muted)] mr-2">
                                  {t.label}
                                </span>
                              )}
                              {t.value}
                            </p>
                          ))}
                        </div>
                      )}

                      {(item.venue || item.address) && (
                        <div className="pt-1 space-y-1">
                          {item.venue && (
                            <p className="rv-body text-sm sm:text-base font-medium text-[var(--rv-ink)]">
                              {item.venue}
                            </p>
                          )}
                          {item.address && (
                            <p className="rv-body text-xs sm:text-sm text-[var(--rv-ink-soft)] whitespace-pre-line">
                              {item.address}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2 flex flex-wrap items-center gap-3">
                    {item.mapsUrl && (
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rv-btn-outline flex-1 sm:flex-none"
                      >
                        <MapPin size={13} aria-hidden="true" />
                        <span>Penunjuk Arah</span>
                      </a>
                    )}
                    {resolvedCalendarHref && (
                      <a href={resolvedCalendarHref} className="rv-btn-outline flex-1 sm:flex-none">
                        <Calendar size={13} aria-hidden="true" />
                        <span>Kalender</span>
                      </a>
                    )}
                  </div>
                </article>
              </TemplateReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function RivieraImageBreak(props: TemplateImageBreakProps) {
  const imageSrc = props.image?.trim() || "";
  const caption = props.caption?.trim() || "";

  return (
    <section
      id="image-break"
      data-kn-template-component="riviera-image-break"
      className="rv-surface-sand py-10 sm:py-14 border-y border-[var(--rv-rule)]"
    >
      <div className="rv-container">
        <div className="rv-stamp-mat">
          <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] overflow-hidden bg-[var(--rv-limestone)]">
            {imageSrc ? (
              <Image
                src={imageSrc}
                alt={caption || "Panorama pesisir pernikahan"}
                fill
                unoptimized={shouldUseUnoptimizedImage(imageSrc)}
                className="object-cover rv-photo-sunlit"
                sizes="(max-width: 768px) 100vw, 1120px"
              />
            ) : (
              <RivieraAmalfiVilla className="w-full h-full object-cover" />
            )}
          </div>
          {caption && (
            <div className="pt-3 flex items-center justify-between gap-4 border-t border-[var(--rv-rule-soft)] mt-3">
              <p className="rv-body text-xs sm:text-sm italic text-[var(--rv-ink-soft)]">
                {caption}
              </p>
              <span className="rv-mono text-[9.5px] text-[var(--rv-terra)] shrink-0">
                Costa Azzurra
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
