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
  AtelierCobaltBrushArc,
  AtelierExhibitionArtwork,
  AtelierExhibitionSeal,
  AtelierGridRule,
  AtelierMonolithSketch,
  AtelierPaperFoldTape,
  AtelierSculpturePlate,
} from "./AtelierMotifs";

function AtelierSectionHeader({
  index,
  eyebrow,
  title,
  subtitle,
  dark = false,
}: {
  index: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  dark?: boolean;
}) {
  return (
    <div className="mb-10 sm:mb-14 space-y-4">
      <AtelierGridRule label={eyebrow} code={index} dark={dark} />
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 md:items-end">
        <h2
          className={`at-display text-[clamp(2.15rem,5vw,3.85rem)] leading-[0.98] font-bold ${
            dark ? "text-[var(--at-on-dark)]" : "text-[var(--at-ink)]"
          }`}
        >
          {title}
        </h2>
        <span
          className={`at-condensed text-4xl sm:text-5xl font-bold leading-none at-num ${
            dark ? "text-[var(--at-on-dark)]/40" : "text-[var(--at-cobalt)]"
          }`}
          aria-hidden="true"
        >
          {index}
        </span>
      </div>
      {subtitle && (
        <p
          className={`at-body text-sm sm:text-[1.02rem] max-w-2xl ${
            dark ? "text-[var(--at-on-dark-muted)]" : "text-[var(--at-ink-soft)]"
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

function ExhibitionPortrait({
  photo,
  alt,
  imgStyle,
  initials,
  maskClass,
  tag,
}: {
  photo: string;
  alt: string;
  imgStyle?: React.CSSProperties;
  initials: string;
  maskClass: string;
  tag: string;
}) {
  return (
    <figure className="relative flex gap-3 items-start w-full">
      <span className="at-vertical-tag hidden sm:block text-[var(--at-muted)] pt-1 shrink-0">
        {tag}
      </span>
      <div className="relative w-full">
        <div
          className={`relative w-full aspect-[4/5] overflow-hidden border border-[var(--at-rule-strong)] bg-[var(--at-stone)] ${maskClass}`}
        >
          {photo ? (
            <Image
              src={photo}
              alt={alt}
              fill
              unoptimized={shouldUseUnoptimizedImage(photo)}
              style={imgStyle}
              className="object-cover object-top at-photo-grade"
              sizes="(max-width: 768px) 90vw, 440px"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--at-stone)]">
              <span className="at-display text-7xl font-bold text-[var(--at-cobalt)]">
                {initials}
              </span>
            </div>
          )}
        </div>
        <figcaption className="sm:hidden at-mono text-[9.5px] text-[var(--at-muted)] pt-2">
          {tag}
        </figcaption>
      </div>
    </figure>
  );
}

export function AtelierCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const variant = layoutVariant ?? "editorial";

  const renderBio = (person: typeof bride, idxTag: string) => (
    <div className="space-y-3 min-w-0 pt-2 border-t-2 border-[var(--at-rule-strong)]">
      <div className="flex items-center justify-between gap-2">
        <span className="at-mono text-[10px] text-[var(--at-cobalt)] font-medium">
          {person.roleLabel}
        </span>
        <span className="at-mono text-[9.5px] text-[var(--at-vermilion)] at-num">
          {idxTag}
        </span>
      </div>
      <h3 className="at-display text-[clamp(1.85rem,3.6vw,2.75rem)] leading-[1.02] font-bold text-[var(--at-ink)] break-words">
        {person.displayName}
      </h3>
      {person.fullName && person.fullName !== person.displayName && (
        <p className="at-body text-sm sm:text-[0.98rem] text-[var(--at-ink-soft)] break-words">
          {person.fullName}
        </p>
      )}
      {person.parents.length > 0 && (
        <p className="at-body text-sm text-[var(--at-ink-soft)] pt-2.5 border-t border-[var(--at-rule-soft)] leading-relaxed">
          <span className="at-mono text-[9.5px] text-[var(--at-muted)] block mb-1">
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
          className="inline-flex items-center gap-1.5 min-h-[44px] at-mono text-[10px] text-[var(--at-ink)] hover:text-[var(--at-cobalt)] transition-colors"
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
      data-kn-template-component="atelier-couple"
      className="at-section at-surface-plaster"
    >
      <div className="at-container">
        <AtelierSectionHeader
          index="01"
          eyebrow="Subjek Pameran"
          title={sectionLabel}
          subtitle="Dua figur dengan karakter berbeda yang membentuk satu komposisi utuh."
        />

        {variant === "portrait" ? (
          <div data-kn-role="atelier-couple-grid" className="max-w-xl mx-auto space-y-14">
            <TemplateReveal personality="atelier" className="space-y-5">
              <ExhibitionPortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                initials={bride.displayName.charAt(0).toUpperCase() || "A"}
                maskClass="at-mask-arch"
                tag="FIG. 01A · MEMPELAI WANITA"
              />
              {renderBio(bride, "01/A")}
            </TemplateReveal>
            <TemplateReveal personality="atelier" delay={0.07} className="space-y-5">
              <ExhibitionPortrait
                photo={groom.photo}
                alt={groom.fullName || groom.displayName}
                imgStyle={groom.mediaCss.imgStyle}
                initials={groom.displayName.charAt(0).toUpperCase() || "B"}
                maskClass="at-mask-chamfer"
                tag="FIG. 01B · MEMPELAI PRIA"
              />
              {renderBio(groom, "01/B")}
            </TemplateReveal>
          </div>
        ) : variant === "side-by-side" ? (
          <div data-kn-role="atelier-couple-grid" className="at-couple-grid">
            <TemplateReveal personality="atelier" className="space-y-5">
              <ExhibitionPortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                initials={bride.displayName.charAt(0).toUpperCase() || "A"}
                maskClass="at-mask-sharp"
                tag="FIG. 01A · WANITA"
              />
              {renderBio(bride, "01/A")}
            </TemplateReveal>
            <TemplateReveal personality="atelier" delay={0.08} className="space-y-5">
              <ExhibitionPortrait
                photo={groom.photo}
                alt={groom.fullName || groom.displayName}
                imgStyle={groom.mediaCss.imgStyle}
                initials={groom.displayName.charAt(0).toUpperCase() || "B"}
                maskClass="at-mask-sharp"
                tag="FIG. 01B · PRIA"
              />
              {renderBio(groom, "01/B")}
            </TemplateReveal>
          </div>
        ) : (
          /* Default Editorial Sculptural Exhibition Spread */
          <div data-kn-role="atelier-couple-grid" className="space-y-12">
            <div className="at-couple-grid">
              <TemplateReveal personality="atelier" className="relative space-y-6">
                <AtelierPaperFoldTape className="at-edge-orn hidden sm:block absolute -top-4 -right-3 w-16 h-16 rotate-6 z-20" />
                <ExhibitionPortrait
                  photo={bride.photo}
                  alt={bride.fullName || bride.displayName}
                  imgStyle={bride.mediaCss.imgStyle}
                  initials={bride.displayName.charAt(0).toUpperCase() || "A"}
                  maskClass="at-mask-arch"
                  tag="FIG. 01A · MEMPELAI WANITA"
                />
                {renderBio(bride, "01/A")}
              </TemplateReveal>

              <TemplateReveal
                personality="atelier"
                delay={0.08}
                className="relative space-y-6 md:mt-16"
              >
                <AtelierCobaltBrushArc
                  float
                  className="at-edge-orn hidden sm:block absolute -right-4 top-6 w-24 h-24 opacity-60 z-20"
                />
                <ExhibitionPortrait
                  photo={groom.photo}
                  alt={groom.fullName || groom.displayName}
                  imgStyle={groom.mediaCss.imgStyle}
                  initials={groom.displayName.charAt(0).toUpperCase() || "B"}
                  maskClass="at-mask-chamfer"
                  tag="FIG. 01B · MEMPELAI PRIA"
                />
                {renderBio(groom, "01/B")}
              </TemplateReveal>
            </div>

            {/* Secondary Sculptural Gallery Interlude */}
            <div className="grid grid-cols-1 md:grid-cols-[0.42fr_0.58fr] border border-[var(--at-rule-strong)] bg-[var(--at-paper)]">
              <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[15rem] overflow-hidden border-b md:border-b-0 md:border-r border-[var(--at-rule)]">
                <AtelierSculpturePlate className="h-full w-full" />
              </div>
              <div className="p-6 sm:p-8 md:p-10 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="at-mono text-[9.5px] text-[var(--at-vermilion)]">
                    Catatan Kurator &mdash; Bentuk &amp; Keseimbangan
                  </span>
                  <AtelierExhibitionSeal className="w-8 h-8 opacity-90 shrink-0" />
                </div>
                <p className="at-display text-[clamp(1.25rem,2.4vw,1.8rem)] leading-[1.28] font-semibold text-[var(--at-ink)]">
                  Seperti dua lengkungan plester yang saling menopang ruang kosong di tengahnya, pertemuan kami merayakan perbedaan sebagai harmoni.
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--at-rule-soft)]">
                  <span className="at-mono text-[9.5px] text-[var(--at-muted)]">
                    PLATE 01 &middot; MONOLIT
                  </span>
                  <AtelierMonolithSketch className="w-10 h-10 opacity-85" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function AtelierQuote(props: TemplateQuoteProps) {
  const text = props.text?.trim() || "";
  const translation = props.translation?.trim() || "";
  const reference = props.reference?.trim() || "";
  const hasContent = Boolean(text || translation || reference);

  return (
    <section
      id="quote"
      data-kn-template-component="atelier-quote"
      className="relative overflow-hidden at-surface-cobalt py-20 sm:py-28"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--at-cobalt)]/85"
      />
      <AtelierCobaltBrushArc float className="at-edge-orn hidden md:block absolute -right-10 -bottom-10 w-64 h-64 opacity-26" />

      <div className="relative z-10 at-container max-w-4xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 bg-[var(--at-on-cobalt)]" aria-hidden="true" />
            <span className="at-mono text-[10px] text-[var(--at-on-cobalt)]/90">
              Manifesto &middot; Kutipan
            </span>
          </div>
          <AtelierExhibitionSeal className="w-10 h-10 opacity-90 shrink-0" />
        </div>

        {hasContent ? (
          <>
            {text && (
              <blockquote className="at-display text-[clamp(1.65rem,3.8vw,2.95rem)] leading-[1.16] font-bold text-[var(--at-on-cobalt)]">
                &ldquo;{text}&rdquo;
              </blockquote>
            )}
            {translation && (
              <p className="at-body text-sm sm:text-[1.06rem] text-[var(--at-on-cobalt)]/90 max-w-2xl">
                {translation}
              </p>
            )}
            {reference && (
              <p className="at-mono text-[10.5px] text-[var(--at-on-cobalt)]/90 pt-2">
                &mdash; {reference}
              </p>
            )}
          </>
        ) : (
          <p className="at-display text-2xl text-[var(--at-on-cobalt)]">
            Cinta adalah karya seni yang paling jujur di antara dua jiwa.
          </p>
        )}
      </div>
    </section>
  );
}

export function AtelierCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time } = useCountdownTimer(props);
  const units = time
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
      data-kn-template-component="atelier-countdown"
      className="relative overflow-hidden at-surface-ink border-y border-[#2a2a28]"
    >
      <AtelierMonolithSketch className="at-edge-orn hidden lg:block absolute right-8 bottom-3 w-36 h-36 opacity-16" />
      <div className="at-container relative z-10 py-14 sm:py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#2e2e2a] pb-4">
          <span className="at-mono text-[10px] text-[var(--at-on-dark-muted)]">
            Hitung Mundur Pembukaan
          </span>
          {displayDate && (
            <span className="at-mono text-[10.5px] text-[var(--at-on-dark)] at-num">
              {displayDate}
            </span>
          )}
        </div>

        {time?.isPast ? (
          <p className="at-display text-2xl sm:text-3xl font-bold text-[var(--at-on-dark)]">
            {pastMessage}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#2e2e2a] divide-y sm:divide-y-0 sm:divide-x divide-[#2e2e2a]">
            {units.map((u) => (
              <div key={u.label} className="py-6 sm:py-8 px-4 text-center space-y-2">
                <span className="block at-condensed text-[clamp(3rem,7vw,5rem)] leading-none font-bold text-[var(--at-on-dark)] at-num">
                  {u.value}
                </span>
                <span className="block at-mono text-[9.5px] text-[var(--at-on-dark-muted)]">
                  {u.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function getDayNumber(dateISO: string): string {
  const m = dateISO.match(/^\d{4}-\d{2}-(\d{2})$/);
  return m ? m[1] : "--";
}

function getMonthYear(dateISO: string): string {
  const d = dateISO ? new Date(`${dateISO}T00:00:00`) : null;
  if (!d || Number.isNaN(d.getTime())) return dateISO || "";
  return d.toLocaleDateString("id-ID", { month: "short", year: "numeric" });
}

export function AtelierEvents(props: TemplateEventDetailsProps) {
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
      data-kn-template-component="atelier-events"
      className="at-section at-surface-stone border-b border-[var(--at-rule)]"
    >
      <div className="at-container">
        <AtelierSectionHeader
          index="02"
          eyebrow="Program Acara"
          title={sectionLabel}
          subtitle="Rangkaian jadwal perayaan dan koordinat ruang yang dapat Anda ikuti."
        />

        {events.length === 0 ? (
          <div className="border border-dashed border-[var(--at-rule-strong)] p-8 text-center">
            <p className="at-body text-sm text-[var(--at-muted)]">
              Jadwal acara akan segera diperbarui.
            </p>
          </div>
        ) : variant === "minimal" ? (
          <div
            data-kn-events-layout="minimal"
            className="divide-y divide-[var(--at-rule-strong)] border-y-2 border-[var(--at-rule-strong)]"
          >
            {events.map((item, idx) => (
              <div
                key={item.id || idx}
                className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <span className="at-mono text-[10px] text-[var(--at-cobalt)] at-num">
                    {item.dayName ? `${item.dayName} · ` : ""}
                    {item.dateISO}
                  </span>
                  <h3 className="at-display text-2xl font-bold text-[var(--at-ink)]">
                    {item.title}
                  </h3>
                  <p className="at-body text-sm text-[var(--at-ink-soft)]">
                    {item.venue}
                    {item.address ? ` — ${item.address}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {item.times.map((t, tidx) => (
                    <span
                      key={tidx}
                      className="at-mono text-[10px] text-[var(--at-ink-soft)] at-num"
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
                      className="at-btn-outline"
                    >
                      <MapPin size={13} aria-hidden="true" />
                      <span>Peta</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : variant === "timeline" ? (
          <div
            data-kn-events-layout="timeline"
            className="max-w-3xl space-y-5 border-l-2 border-[var(--at-cobalt)] pl-6 sm:pl-8"
          >
            {events.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="atelier" delay={idx * 0.05}>
                <article className="border border-[var(--at-rule-strong)] bg-[var(--at-paper)] p-6 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--at-rule)] pb-2.5">
                    <h3 className="at-display text-2xl font-bold text-[var(--at-ink)]">
                      {item.title}
                    </h3>
                    <span className="at-mono text-[10px] text-[var(--at-cobalt)] at-num">
                      {item.dayName} &middot; {getMonthYear(item.dateISO)}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-sm at-body text-[var(--at-ink-soft)]">
                    {item.times.map((t, tidx) => (
                      <p key={tidx} className="flex items-center gap-2 at-num">
                        <Clock size={14} className="text-[var(--at-cobalt)] shrink-0" aria-hidden="true" />
                        <span>
                          {t.label ? `${t.label}: ` : ""}
                          {t.value}
                        </span>
                      </p>
                    ))}
                    {item.venue && (
                      <p className="font-semibold text-[var(--at-ink)]">{item.venue}</p>
                    )}
                    {item.address && <p className="whitespace-pre-line">{item.address}</p>}
                  </div>
                  {item.mapsUrl && (
                    <div className="pt-2">
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="at-btn-outline"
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
          /* Default Exhibition Program Poster Blocks */
          <div data-kn-events-layout="cards" className="at-events-grid">
            {events.map((item, idx) => {
              const isAccent = idx % 2 === 0;
              return (
                <TemplateReveal key={item.id || idx} personality="atelier" delay={idx * 0.06}>
                  <article className="h-full flex flex-col border border-[var(--at-rule-strong)] bg-[var(--at-paper)]">
                    <div
                      className={`px-6 py-4 flex items-center justify-between gap-4 border-b border-[var(--at-rule-strong)] ${
                        isAccent ? "at-surface-cobalt" : "at-surface-ink"
                      }`}
                    >
                      <div className="flex items-baseline gap-3">
                        <span className="at-condensed text-5xl font-bold leading-none at-num">
                          {getDayNumber(item.dateISO)}
                        </span>
                        <div className="at-mono text-[9.5px] leading-tight opacity-90 at-num">
                          <span className="block">{item.dayName || "Jadwal"}</span>
                          <span className="block">{getMonthYear(item.dateISO)}</span>
                        </div>
                      </div>
                      <span className="at-mono text-[9.5px] opacity-90 at-num">
                        SESI 0{idx + 1}
                      </span>
                    </div>

                    <div className="relative p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="at-display text-[clamp(1.65rem,3vw,2.15rem)] leading-[1.06] font-bold text-[var(--at-ink)]">
                          {item.title}
                        </h3>
                        {isAccent ? (
                          <AtelierExhibitionSeal className="w-9 h-9 shrink-0 opacity-90" />
                        ) : (
                          <AtelierMonolithSketch className="w-10 h-10 shrink-0 opacity-80" />
                        )}
                      </div>
                      <div className="space-y-4">
                        {item.times.length > 0 && (
                          <div className="space-y-1.5 border-y border-[var(--at-rule-soft)] py-3">
                            {item.times.map((t, tidx) => (
                              <p key={tidx} className="at-body text-sm text-[var(--at-ink-soft)] at-num">
                                {t.label && (
                                  <span className="at-mono text-[9.5px] text-[var(--at-cobalt)] mr-2">
                                    {t.label}
                                  </span>
                                )}
                                {t.value}
                              </p>
                            ))}
                          </div>
                        )}
                        {(item.venue || item.address) && (
                          <div className="space-y-1">
                            {item.venue && (
                              <p className="at-body text-[0.98rem] font-semibold text-[var(--at-ink)]">
                                {item.venue}
                              </p>
                            )}
                            {item.address && (
                              <p className="at-body text-sm text-[var(--at-ink-soft)] whitespace-pre-line">
                                {item.address}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        {item.mapsUrl && (
                          <a
                            href={item.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="at-btn-ink flex-1 sm:flex-none"
                          >
                            <MapPin size={13} aria-hidden="true" />
                            <span>Peta Lokasi</span>
                          </a>
                        )}
                        {resolvedCalendarHref && (
                          <a href={resolvedCalendarHref} className="at-btn-outline flex-1 sm:flex-none">
                            <Calendar size={13} aria-hidden="true" />
                            <span>Kalender</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                </TemplateReveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function AtelierImageBreak(props: TemplateImageBreakProps) {
  const imageSrc = props.image?.trim() || "";
  const caption = props.caption?.trim() || "Instalasi Ruang Utama";

  return (
    <section
      id="image-break"
      data-kn-template-component="atelier-image-break"
      className="at-surface-plaster py-12 sm:py-16 border-b border-[var(--at-rule)]"
    >
      <div className="at-container space-y-3">
        <div className="relative">
          <AtelierPaperFoldTape className="at-edge-orn hidden sm:block absolute -top-4 -left-4 w-18 h-18 -rotate-6 z-20" />
          <div className="relative w-full aspect-[16/9] overflow-hidden border border-[var(--at-rule-strong)] bg-[var(--at-stone)]">
            {imageSrc ? (
              <Image
                src={imageSrc}
                alt={caption}
                fill
                unoptimized={shouldUseUnoptimizedImage(imageSrc)}
                className="object-cover at-photo-grade"
                sizes="(max-width: 768px) 100vw, 1180px"
              />
            ) : (
              <AtelierExhibitionArtwork className="h-full w-full" alt={caption} />
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 border-b border-[var(--at-rule)] pb-2.5">
          <p className="at-mono text-[10px] text-[var(--at-ink)] truncate">
            PLATE 02 &mdash; {caption}
          </p>
          <AtelierExhibitionSeal className="w-7 h-7 shrink-0 opacity-90" />
        </div>
      </div>
    </section>
  );
}
