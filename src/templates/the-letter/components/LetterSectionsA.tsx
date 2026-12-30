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
  LetterBotanicalRose,
  LetterInkFlourish,
  LetterPostmarkRing,
  LetterPressedPetals,
  LetterRoseBudSpray,
} from "./LetterMotifs";

function LetterSectionHeader({
  scriptNote,
  eyebrow,
  title,
  subtitle,
  align = "left",
}: {
  scriptNote: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
}) {
  const isCenter = align === "center";
  return (
    <div className={`mb-10 sm:mb-12 ${isCenter ? "text-center max-w-2xl mx-auto" : "max-w-2xl"}`}>
      <p className="lt-script text-2xl sm:text-[1.8rem] text-[var(--lt-wax)] leading-tight mb-1">
        {scriptNote}
      </p>
      <p className="lt-mono text-[10px] text-[var(--lt-muted)] mb-2">{eyebrow}</p>
      <h2 className="lt-display text-[clamp(1.95rem,4.3vw,3rem)] leading-[1.08] text-[var(--lt-ink)]">
        {title}
      </h2>
      {subtitle && (
        <p className="lt-body text-sm sm:text-[1.02rem] text-[var(--lt-ink-soft)] mt-3">
          {subtitle}
        </p>
      )}
    </div>
  );
}

function CorrespondencePortrait({
  photo,
  alt,
  imgStyle,
  initials,
  ovalTop = false,
  showRose = false,
}: {
  photo: string;
  alt: string;
  imgStyle?: React.CSSProperties;
  initials: string;
  ovalTop?: boolean;
  showRose?: boolean;
}) {
  return (
    <figure className="relative w-full max-w-[20.5rem] mx-auto md:mx-0">
      <div
        className={`relative p-2.5 bg-[var(--lt-card)] border border-[var(--lt-rule)] shadow-[0_20px_40px_-28px_rgba(45,31,33,0.28)] ${
          ovalTop ? "rounded-t-full" : ""
        }`}
      >
        <div
          className={`relative w-full aspect-[4/5] overflow-hidden bg-[var(--lt-linen)] ${
            ovalTop ? "rounded-t-full" : ""
          }`}
        >
          {photo ? (
            <Image
              src={photo}
              alt={alt}
              fill
              unoptimized={shouldUseUnoptimizedImage(photo)}
              style={imgStyle}
              className="object-cover object-top lt-photo-warm"
              sizes="(max-width: 768px) 84vw, 330px"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center lt-surface-blush gap-2">
              <span className="lt-display text-6xl text-[var(--lt-wax)]">{initials}</span>
              <LetterInkFlourish className="w-24 h-5 text-[var(--lt-rose)]" />
            </div>
          )}
        </div>
      </div>
      {showRose ? (
        <LetterBotanicalRose
          sway
          className="hidden sm:block lt-edge-orn absolute -right-7 -bottom-6 w-24 h-24 opacity-90 rotate-12 z-20"
        />
      ) : (
        <LetterRoseBudSpray
          sway
          className="hidden sm:block lt-edge-orn absolute -left-9 -top-7 w-20 h-auto opacity-85 -rotate-12 z-20"
        />
      )}
    </figure>
  );
}

export function LetterCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const variant = layoutVariant ?? "editorial";

  const renderBio = (person: typeof bride, note: string) => (
    <div className="space-y-3 min-w-0">
      <p className="lt-script text-xl sm:text-2xl text-[var(--lt-wax)] leading-none">{note}</p>
      <span className="lt-mono text-[9.5px] text-[var(--lt-muted)] block">{person.roleLabel}</span>
      <h3 className="lt-display text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.08] text-[var(--lt-ink)] break-words">
        {person.displayName}
      </h3>
      {person.fullName && person.fullName !== person.displayName && (
        <p className="lt-body text-sm sm:text-[0.98rem] text-[var(--lt-ink-soft)] break-words">
          {person.fullName}
        </p>
      )}
      {person.parents.length > 0 && (
        <p className="lt-body text-sm text-[var(--lt-ink-soft)] pt-2.5 border-t border-[var(--lt-rule-soft)] leading-relaxed">
          <span className="lt-mono text-[9.5px] text-[var(--lt-muted)] block mb-1">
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
          className="inline-flex items-center gap-1.5 min-h-[44px] lt-mono text-[10px] text-[var(--lt-wax)] hover:text-[var(--lt-ink)] transition-colors"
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
      data-kn-template-component="letter-couple"
      className="lt-section lt-surface-cream"
    >
      <div className="lt-container">
        <LetterSectionHeader
          scriptNote="Penulis surat ini"
          eyebrow="Bagian 01 · Mempelai"
          title={sectionLabel}
          subtitle="Dua hati yang saling mengirim cerita, hingga akhirnya memilih menua bersama."
        />

        {variant === "portrait" ? (
          <div data-kn-role="letter-couple-grid" className="max-w-xl mx-auto space-y-14">
            <TemplateReveal personality="letter" className="space-y-5">
              <CorrespondencePortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                ovalTop
                showRose
              />
              {renderBio(bride, "Dari,")}
            </TemplateReveal>
            <TemplateReveal personality="letter" delay={0.08} className="space-y-5">
              <CorrespondencePortrait
                photo={groom.photo}
                alt={groom.fullName || groom.displayName}
                imgStyle={groom.mediaCss.imgStyle}
                initials={groom.displayName.charAt(0).toUpperCase() || "G"}
              />
              {renderBio(groom, "Untuk,")}
            </TemplateReveal>
          </div>
        ) : variant === "side-by-side" ? (
          <div data-kn-role="letter-couple-grid" className="lt-couple-asym">
            <TemplateReveal personality="letter" className="space-y-6">
              <CorrespondencePortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                ovalTop
                showRose
              />
              {renderBio(bride, "Dari,")}
            </TemplateReveal>
            <TemplateReveal personality="letter" delay={0.08} className="space-y-6">
              <CorrespondencePortrait
                photo={groom.photo}
                alt={groom.fullName || groom.displayName}
                imgStyle={groom.mediaCss.imgStyle}
                initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                ovalTop
              />
              {renderBio(groom, "Untuk,")}
            </TemplateReveal>
          </div>
        ) : (
          /* Default Asymmetric Authors of the Correspondence */
          <div data-kn-role="letter-couple-grid" className="space-y-10">
            <div className="lt-couple-asym">
              <TemplateReveal personality="letter" className="space-y-6">
                <CorrespondencePortrait
                  photo={bride.photo}
                  alt={bride.fullName || bride.displayName}
                  imgStyle={bride.mediaCss.imgStyle}
                  initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                  ovalTop
                  showRose
                />
                {renderBio(bride, "Dari,")}
              </TemplateReveal>

              <TemplateReveal
                personality="letter"
                delay={0.09}
                className="md:mt-14 space-y-6 flex flex-col"
              >
                <div className="order-2 md:order-1">{renderBio(groom, "Untuk,")}</div>
                <div className="order-1 md:order-2">
                  <CorrespondencePortrait
                    photo={groom.photo}
                    alt={groom.fullName || groom.displayName}
                    imgStyle={groom.mediaCss.imgStyle}
                    initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                  />
                </div>
              </TemplateReveal>
            </div>
            <div className="flex justify-center pt-1" aria-hidden="true">
              <LetterInkFlourish className="w-56 sm:w-64 h-auto opacity-75" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function LetterQuote(props: TemplateQuoteProps) {
  const text = props.text?.trim() || "";
  const translation = props.translation?.trim() || "";
  const reference = props.reference?.trim() || "";
  const hasContent = Boolean(text || translation || reference);

  return (
    <section
      id="quote"
      data-kn-template-component="letter-quote"
      className="relative overflow-hidden lt-surface-blush border-y border-[var(--lt-rule)] py-16 sm:py-22"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--lt-blush)]/86"
      />

      <LetterPressedPetals
        drift
        className="hidden sm:block lt-edge-orn absolute -left-4 top-6 w-36 lg:w-44 h-auto opacity-75 -rotate-12 z-0"
      />
      <LetterRoseBudSpray
        sway
        className="hidden md:block lt-edge-orn absolute right-2 -bottom-6 w-28 lg:w-36 h-auto opacity-45 rotate-12 z-0"
      />

      <div className="relative z-10 lt-container max-w-3xl text-center space-y-6">
        <p className="lt-script text-2xl sm:text-3xl text-[var(--lt-wax)]">Catatan pembuka</p>
        {hasContent ? (
          <>
            {text && (
              <blockquote className="lt-display text-[clamp(1.45rem,3.3vw,2.3rem)] leading-[1.38] text-[var(--lt-ink)] italic">
                &ldquo;{text}&rdquo;
              </blockquote>
            )}
            {translation && (
              <p className="lt-body text-sm sm:text-[1.04rem] text-[var(--lt-ink-soft)] max-w-xl mx-auto">
                {translation}
              </p>
            )}
            {reference && (
              <p className="lt-mono text-[10px] text-[var(--lt-wax)]">&mdash; {reference} &mdash;</p>
            )}
          </>
        ) : (
          <p className="lt-body text-sm italic text-[var(--lt-muted)]">
            Setiap kata indah berawal dari ketulusan hati.
          </p>
        )}
        <div className="flex justify-center pt-1">
          <LetterInkFlourish className="w-48 sm:w-56 h-auto opacity-75" />
        </div>
      </div>
    </section>
  );
}

export function LetterCountdown(props: TemplateCountdownProps) {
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
      data-kn-template-component="letter-countdown"
      className="relative overflow-hidden lt-surface-ink border-y border-[var(--lt-ink)]"
    >
      <LetterPostmarkRing
        lightOnDark
        className="hidden md:block lt-edge-orn absolute -left-8 top-1/2 -translate-y-1/2 w-36 h-36 opacity-[0.14] -rotate-12"
      />
      <LetterPostmarkRing
        lightOnDark
        className="hidden md:block lt-edge-orn absolute -right-8 top-1/2 -translate-y-1/2 w-36 h-36 opacity-[0.14] rotate-12"
      />
      <div className="relative z-10 lt-container py-14 sm:py-16 text-center space-y-6">
        <div className="space-y-1.5">
          <p className="lt-script text-2xl text-[var(--lt-on-wax)]/90">
            Menghitung hari hingga surat ini menjadi nyata
          </p>
          {displayDate && (
            <p className="lt-mono text-[10.5px] text-[var(--lt-on-wax)]/85 lt-num">
              {displayDate}
            </p>
          )}
        </div>

        {time?.isPast ? (
          <p className="lt-display text-2xl italic text-[var(--lt-on-wax)]">{pastMessage}</p>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-12 pt-1">
            {items.map((unit, idx) => (
              <div key={unit.label} className="flex items-center gap-6 sm:gap-12">
                <div className="min-w-[4.25rem]">
                  <span className="block lt-display text-[clamp(2.35rem,5.8vw,3.75rem)] leading-none text-[var(--lt-on-wax)] lt-num">
                    {unit.value}
                  </span>
                  <span className="block lt-mono text-[9.5px] text-[var(--lt-on-wax)]/85 mt-2">
                    {unit.label}
                  </span>
                </div>
                {idx < items.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-block h-1.5 w-1.5 rotate-45 bg-[var(--lt-on-wax)]/45"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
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

export function LetterEvents(props: TemplateEventDetailsProps) {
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
      data-kn-template-component="letter-events"
      className="lt-section lt-surface-cream"
    >
      <div className="lt-container">
        <LetterSectionHeader
          scriptNote="Catat tanggal istimewa ini"
          eyebrow="Bagian 02 · Rangkaian Acara"
          title={sectionLabel}
          subtitle="Lembar undangan resmi untuk setiap momen kebersamaan kita."
        />

        {events.length === 0 ? (
          <div className="border border-dashed border-[var(--lt-rule)] p-8 text-center">
            <p className="lt-body text-sm text-[var(--lt-muted)]">
              Jadwal acara akan segera diumumkan.
            </p>
          </div>
        ) : variant === "minimal" ? (
          <div
            data-kn-events-layout="minimal"
            className="divide-y divide-[var(--lt-rule)] border-y border-[var(--lt-rule)]"
          >
            {events.map((item, idx) => (
              <div
                key={item.id || idx}
                className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <span className="lt-mono text-[10px] text-[var(--lt-wax)] lt-num">
                    {item.dayName ? `${item.dayName}, ` : ""}
                    {item.dateISO}
                  </span>
                  <h3 className="lt-display text-2xl text-[var(--lt-ink)]">{item.title}</h3>
                  <p className="lt-body text-sm text-[var(--lt-ink-soft)]">
                    {item.venue}
                    {item.address ? ` — ${item.address}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {item.times.map((t, tidx) => (
                    <span
                      key={tidx}
                      className="lt-mono text-[10px] text-[var(--lt-ink-soft)] lt-num"
                    >
                      {t.label ? `${t.label}: ` : ""}
                      {t.value}
                    </span>
                  ))}
                  {item.mapsUrl && (
                    <a
                      href={item.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lt-btn-outline"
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
          <div
            data-kn-events-layout="timeline"
            className="max-w-3xl space-y-6 border-l border-[var(--lt-wax)]/35 pl-6 sm:pl-8"
          >
            {events.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="letter" delay={idx * 0.05}>
                <article className="border border-[var(--lt-rule)] lt-surface-card p-6 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--lt-rule-soft)] pb-2.5">
                    <h3 className="lt-display text-2xl sm:text-3xl text-[var(--lt-ink)]">
                      {item.title}
                    </h3>
                    <span className="lt-mono text-[10px] text-[var(--lt-wax)] lt-num">
                      {item.dayName} &middot; {formatMonthYear(item.dateISO)}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-sm lt-body text-[var(--lt-ink-soft)]">
                    {item.times.map((t, tidx) => (
                      <p key={tidx} className="flex items-center gap-2 lt-num">
                        <Clock
                          size={14}
                          className="text-[var(--lt-wax)] shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {t.label ? `${t.label}: ` : ""}
                          {t.value}
                        </span>
                      </p>
                    ))}
                    {item.venue && (
                      <p className="font-medium text-[var(--lt-ink)]">{item.venue}</p>
                    )}
                    {item.address && <p className="whitespace-pre-line">{item.address}</p>}
                  </div>
                  {item.mapsUrl && (
                    <div className="pt-2">
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lt-btn-outline"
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
          /* Default Formal Invitation Slips with Circular Date Stamp */
          <div data-kn-events-layout="cards" className="lt-events-grid">
            {events.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="letter" delay={idx * 0.06}>
                <article className="relative overflow-hidden h-full border border-[var(--lt-rule)] lt-surface-card p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <LetterPressedPetals
                    className={`hidden sm:block lt-edge-orn absolute right-3 bottom-3 w-20 h-auto opacity-35 z-0 ${
                      idx % 2 === 0 ? "rotate-12" : "-rotate-12 -scale-x-100"
                    }`}
                  />
                  <div className="relative z-10 space-y-5">
                    <div className="flex items-start justify-between gap-4 border-b border-[var(--lt-rule-soft)] pb-4">
                      <div className="flex items-baseline gap-3">
                        <span className="lt-display text-4xl sm:text-5xl leading-none text-[var(--lt-wax)] lt-num">
                          {formatDayNumber(item.dateISO)}
                        </span>
                        <div className="lt-mono text-[9.5px] text-[var(--lt-ink-soft)] leading-tight lt-num">
                          <span className="block">{item.dayName || "Perayaan"}</span>
                          <span className="block text-[var(--lt-muted)]">
                            {formatMonthYear(item.dateISO)}
                          </span>
                        </div>
                      </div>
                      <LetterPostmarkRing
                        label={`SLIP 0${idx + 1}`}
                        subLabel="UNDANGAN"
                        dateLabel={formatDayNumber(item.dateISO)}
                        className={`w-16 h-16 opacity-65 shrink-0 -mt-1 -mr-1 ${
                          idx % 2 === 0 ? "rotate-6" : "-rotate-12"
                        }`}
                      />
                    </div>

                    <div className="space-y-3">
                      <h3 className="lt-display text-2xl sm:text-[1.9rem] leading-tight text-[var(--lt-ink)]">
                        {item.title}
                      </h3>
                      {item.times.length > 0 && (
                        <div className="space-y-1.5 border-l border-[var(--lt-rose)]/55 pl-3">
                          {item.times.map((t, tidx) => (
                            <p key={tidx} className="lt-body text-sm text-[var(--lt-ink-soft)] lt-num">
                              {t.label && (
                                <span className="lt-mono text-[10px] text-[var(--lt-muted)] mr-2">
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
                            <p className="lt-body text-[0.98rem] font-medium text-[var(--lt-ink)]">
                              {item.venue}
                            </p>
                          )}
                          {item.address && (
                            <p className="lt-body text-sm text-[var(--lt-ink-soft)] whitespace-pre-line">
                              {item.address}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--lt-rule-soft)]">
                    {item.mapsUrl && (
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lt-btn-outline flex-1 sm:flex-none"
                      >
                        <MapPin size={13} aria-hidden="true" />
                        <span>Penunjuk Arah</span>
                      </a>
                    )}
                    {resolvedCalendarHref && (
                      <a href={resolvedCalendarHref} className="lt-btn-outline flex-1 sm:flex-none">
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

export function LetterImageBreak(props: TemplateImageBreakProps) {
  const imageSrc = props.image?.trim() || "";
  const caption = props.caption?.trim() || "";

  return (
    <section
      id="image-break"
      data-kn-template-component="letter-image-break"
      className="lt-surface-linen py-12 sm:py-16 border-y border-[var(--lt-rule)]"
    >
      <div className="lt-container">
        <div className="relative bg-[var(--lt-card)] p-3 sm:p-4 border border-[var(--lt-rule)] shadow-[0_20px_42px_-28px_rgba(45,31,33,0.26)]">
          <span className="lt-tape" aria-hidden="true" />
          <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] overflow-hidden bg-[var(--lt-linen)]">
            {imageSrc ? (
              <Image
                src={imageSrc}
                alt={caption || "Potret kenangan kedua mempelai"}
                fill
                unoptimized={shouldUseUnoptimizedImage(imageSrc)}
                className="object-cover lt-photo-warm"
                sizes="(max-width: 768px) 100vw, 1080px"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center lt-surface-blush">
                <LetterBotanicalRose className="w-40 h-40 opacity-85" />
              </div>
            )}
          </div>
          {caption && (
            <div className="pt-3 flex items-center justify-between gap-4 border-t border-[var(--lt-rule-soft)] mt-3">
              <p className="lt-script text-xl sm:text-2xl text-[var(--lt-ink-soft)] leading-none">
                {caption}
              </p>
              <span className="lt-mono text-[9.5px] text-[var(--lt-muted)] shrink-0">
                Kenangan
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
