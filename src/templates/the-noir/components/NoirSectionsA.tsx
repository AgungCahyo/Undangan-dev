"use client";

import Image from "next/image";
import { ArrowUpRight, Calendar, ExternalLink, MapPin } from "lucide-react";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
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
  NoirCallaSilhouette,
  NoirCinemaCrestSeal,
  NoirCinemaStill,
  NoirFilmRule,
  NoirFilmSprocketMark,
  NoirLightLeak,
  NoirLightLeakCorner,
  NoirSilkRibbonSwirl,
  NoirSilkShadow,
  NoirTimecodeBadge,
} from "./NoirMotifs";

function formatEventDateShort(dateISO: string): string {
  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) return dateISO;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDayBadge(dateISO: string): { day: string; monthYear: string } {
  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) {
    return { day: "—", monthYear: dateISO };
  }
  return {
    day: String(d.getDate()).padStart(2, "0"),
    monthYear: d.toLocaleDateString("id-ID", { month: "short", year: "numeric" }),
  };
}

function CouplePlate({
  person,
  indexLabel,
  cornerAccent = "sprocket",
  aspectClass = "aspect-[3/4]",
  className = "",
}: {
  person: ReturnType<typeof useResolvedCouple>["bride"];
  indexLabel: string;
  cornerAccent?: "sprocket" | "leak";
  aspectClass?: string;
  className?: string;
}) {
  const src = person.photo?.trim() || "";
  const unoptimized = shouldUseUnoptimizedImage(src);
  const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;
  const igHandle = person.instagram?.replace(/^@/, "").trim();

  return (
    <article className={`flex flex-col ${className}`}>
      <div
        className={`relative w-full overflow-hidden border border-[var(--nr-rule)] bg-[#110e13] nr-viewfinder-frame ${
          person.mediaCss.hasAspectOverride ? "" : aspectClass
        }`}
        style={person.mediaCss.containerStyle}
      >
        {src ? (
          <Image
            src={src}
            alt={person.fullName || person.displayName}
            fill
            unoptimized={unoptimized}
            placeholder={blur ? "blur" : "empty"}
            blurDataURL={blur}
            sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 480px"
            style={person.mediaCss.imgStyle}
            className="object-cover object-top nr-cinema-photo"
          />
        ) : (
          <NoirSilkShadow className="h-full w-full object-cover object-center opacity-90" />
        )}
        {cornerAccent === "sprocket" ? (
          <NoirFilmSprocketMark
            corner="tl"
            className="absolute top-2 left-2 w-12 sm:w-14 h-auto opacity-55 z-10"
          />
        ) : (
          <NoirLightLeakCorner
            corner="tr"
            className="absolute top-0 right-0 w-28 sm:w-36 h-auto opacity-45 z-10"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0d0b0e]/85 via-[#0d0b0e]/25 to-transparent pointer-events-none"
        />
        <span className="nr-mono nr-num absolute bottom-3 left-3.5 text-[10px] text-[#f2ede6]/90 z-10">
          {indexLabel}
        </span>
      </div>

      <div className="pt-5 sm:pt-6">
        <p className="nr-condensed text-[11px] text-[var(--nr-accent-text)] mb-2">
          {person.roleLabel}
        </p>
        <h3 className="nr-display text-[clamp(2rem,3.6vw,2.9rem)] text-[var(--nr-ivory-bright)]">
          {person.displayName}
        </h3>
        {person.fullName && person.fullName !== person.displayName && (
          <p className="nr-body text-[0.95rem] text-[var(--nr-silver)] mt-1">
            {person.fullName}
          </p>
        )}
        {person.parents.length > 0 && (
          <div className="mt-3.5 pt-3.5 border-t border-[var(--nr-rule-soft)] text-[0.875rem] text-[var(--nr-muted)] leading-relaxed">
            <span className="nr-mono text-[9.5px] text-[var(--nr-silver)] block mb-1">
              {person.parentLabel}
            </span>
            {person.parents.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>
        )}
        {igHandle && (
          <a
            href={`https://instagram.com/${encodeURIComponent(igHandle)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-4 min-h-[44px] nr-mono text-[10px] text-[var(--nr-silver)] hover:text-[var(--nr-accent-text)] transition-colors"
          >
            <span>@{igHandle}</span>
            <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}

export function NoirCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant = "editorial", bride, groom } =
    useResolvedCouple(props);

  return (
    <section
      id="couple"
      data-kn-template-component="noir-couple"
      className="nr-section nr-surface-obsidian border-t border-[var(--nr-rule-soft)] overflow-hidden"
    >
      <NoirSilkRibbonSwirl
        float
        className="nr-edge-orn hidden lg:block absolute top-0 right-4 w-24 h-auto opacity-32 z-[1]"
      />

      <div className="relative z-10 nr-container">
        <TemplateReveal personality="noir" className="mb-12 sm:mb-16 max-w-2xl">
          <NoirTimecodeBadge reel="REEL 01" label={sectionLabel} />
          <h2 className="nr-display text-[clamp(2.35rem,5vw,3.9rem)] text-[var(--nr-ivory-bright)] mt-4">
            Dua Pemeran Utama
          </h2>
          <NoirFilmRule align="left" className="w-40 mt-5" />
        </TemplateReveal>

        <div
          data-kn-role="noir-couple-grid"
          data-kn-template-component="noir-couple-grid"
          data-kn-couple-variant={layoutVariant}
          className={
            layoutVariant === "side-by-side"
              ? "nr-couple-sbs-grid"
              : layoutVariant === "portrait"
                ? "nr-couple-portrait-stack"
                : "nr-couple-editorial-grid"
          }
        >
          <TemplateReveal personality="noir" delay={0.05}>
            <CouplePlate
              person={bride}
              indexLabel="CAST 01"
              cornerAccent="sprocket"
              aspectClass={layoutVariant === "portrait" ? "aspect-[4/5]" : "aspect-[3/4]"}
            />
          </TemplateReveal>

          {layoutVariant === "editorial" && (
            <div
              aria-hidden="true"
              className="nr-couple-center-divider flex flex-col items-center justify-center pt-32 gap-5"
            >
              <span className="h-24 w-px bg-[var(--nr-rule)]" />
              <span className="nr-display italic text-[2.4rem] text-[var(--nr-accent-text)]">
                &amp;
              </span>
              <span className="h-24 w-px bg-[var(--nr-rule)]" />
            </div>
          )}

          <TemplateReveal
            personality="noir"
            delay={0.14}
            className={layoutVariant === "editorial" ? "nr-couple-card-offset" : ""}
          >
            <CouplePlate
              person={groom}
              indexLabel="CAST 02"
              cornerAccent="leak"
              aspectClass={layoutVariant === "portrait" ? "aspect-[4/5]" : "aspect-[3/4]"}
            />
          </TemplateReveal>
        </div>
      </div>
    </section>
  );
}

export function NoirQuote(props: TemplateQuoteProps) {
  const quoteText =
    props.text?.trim() ||
    "Cinta tidak selalu bersuara lantang; terkadang ia hadir seperti cahaya hangat di ujung lorong yang tenang.";
  const translation = props.translation?.trim();
  const reference = props.reference?.trim();

  return (
    <section
      id="quote"
      data-kn-template-component="noir-quote"
      className="nr-section nr-surface-oxblood border-y border-[var(--nr-rule-soft)] overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#120b0f]/82"
        opacityClass="opacity-28"
      />
      <NoirLightLeak opacity={0.18} />
      <NoirLightLeakCorner
        corner="tl"
        className="absolute top-0 left-0 w-[190px] sm:w-[270px] h-auto opacity-45 z-[1]"
      />
      <NoirCallaSilhouette
        flip
        float
        className="nr-edge-orn hidden md:block absolute bottom-6 right-5 lg:right-10 w-24 lg:w-28 h-auto opacity-32 z-[1]"
      />

      <div className="relative z-10 nr-container-narrow text-center">
        <TemplateReveal personality="noir">
          <p className="nr-mono text-[10px] text-[var(--nr-accent-text)] mb-6">
            Epigraph · Prologue
          </p>
          <blockquote
            dir={props.dir}
            lang={props.lang}
            className="nr-display italic text-[clamp(1.7rem,3.6vw,2.65rem)] leading-[1.32] text-[var(--nr-ivory-bright)]"
          >
            &ldquo;{quoteText}&rdquo;
          </blockquote>
          {translation && (
            <p className="nr-body text-[0.98rem] text-[var(--nr-silver)] mt-5 max-w-xl mx-auto">
              {translation}
            </p>
          )}
          {reference && (
            <p className="nr-condensed text-[11px] text-[var(--nr-muted)] mt-6 tracking-[0.22em]">
              — {reference}
            </p>
          )}
          <NoirCinemaCrestSeal className="w-10 h-10 mx-auto mt-7 opacity-75" />
        </TemplateReveal>
      </div>
    </section>
  );
}

export function NoirCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time } = useCountdownTimer(props);

  const units = [
    { label: "Hari", value: time ? String(time.days).padStart(2, "0") : "--" },
    { label: "Jam", value: time ? String(time.hours).padStart(2, "0") : "--" },
    { label: "Menit", value: time ? String(time.minutes).padStart(2, "0") : "--" },
    { label: "Detik", value: time ? String(time.seconds).padStart(2, "0") : "--" },
  ];

  return (
    <section
      id="countdown"
      data-kn-template-component="noir-countdown"
      className="nr-section nr-surface-charcoal overflow-hidden"
    >
      <NoirFilmSprocketMark
        corner="br"
        className="nr-edge-orn hidden lg:block absolute bottom-6 right-5 w-20 h-auto opacity-30 z-[1]"
      />
      <div className="relative z-10 nr-container">
        <TemplateReveal personality="noir" className="text-center mb-10 sm:mb-12">
          <NoirCinemaCrestSeal className="w-11 h-11 mx-auto mb-3.5 opacity-85" />
          <NoirTimecodeBadge reel="REEL 02" label="Hitungan Mundur" />
          <p className="nr-condensed text-[0.9rem] text-[var(--nr-silver)] mt-4 tracking-[0.24em]">
            Pemutaran Perdana · <span className="nr-num text-[var(--nr-ivory-bright)]">{displayDate}</span>
          </p>
        </TemplateReveal>

        {time?.isPast ? (
          <div className="border-y border-[var(--nr-rule)] py-12 text-center">
            <p className="nr-display italic text-[clamp(1.8rem,4vw,2.6rem)] text-[var(--nr-ivory-bright)]">
              {pastMessage}
            </p>
          </div>
        ) : (
          <div className="nr-countdown-grid" role="timer" aria-live="polite">
            {units.map((u) => (
              <div key={u.label} className="nr-countdown-cell">
                <span className="nr-condensed nr-num block text-[clamp(2.6rem,6.5vw,4.75rem)] text-[var(--nr-ivory-bright)] font-light tracking-[0.06em] leading-none">
                  {u.value}
                </span>
                <span className="nr-mono block text-[10px] text-[var(--nr-muted)] mt-3">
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

export function NoirEvents(props: TemplateEventDetailsProps) {
  const {
    sectionLabel,
    layoutVariant = "cards",
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);
  const { extraEvents } = useGuestEvents();

  const mergedItems = [
    ...resolvedItems.map((item) => ({
      id: item.id,
      title: item.title,
      dateISO: item.dateISO,
      dayName: item.dayName,
      times: item.times,
      venue: item.venue,
      address: item.address,
      mapsUrl: item.mapsUrl,
    })),
    ...(enableGuestExtraEvents
      ? extraEvents.map((ev) => ({
          id: `extra-${ev.id}`,
          title: ev.title,
          dateISO: ev.dateISO,
          dayName: "",
          times: ev.time ? [{ label: "Waktu", value: ev.time }] : [],
          venue: ev.venue,
          address: ev.address,
          mapsUrl: ev.mapsUrl,
        }))
      : []),
  ];

  const isSingle = mergedItems.length <= 1;

  return (
    <section
      id="events"
      data-kn-template-component="noir-events"
      className="nr-section nr-surface-obsidian border-t border-[var(--nr-rule-soft)] overflow-hidden"
    >
      <NoirSilkRibbonSwirl
        flip
        float
        className="nr-edge-orn hidden lg:block absolute top-0 left-3 w-20 h-auto opacity-28 z-[1]"
      />
      <div className="relative z-10 nr-container">
        <TemplateReveal
          personality="noir"
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12 sm:mb-14"
        >
          <div>
            <NoirTimecodeBadge reel="REEL 03" label={sectionLabel} />
            <h2 className="nr-display text-[clamp(2.35rem,5vw,3.9rem)] text-[var(--nr-ivory-bright)] mt-4">
              Jadwal Pemutaran
            </h2>
          </div>

          {resolvedCalendarHref && (
            <a
              href={resolvedCalendarHref}
              className="nr-btn-ghost self-start sm:self-auto"
            >
              <Calendar size={14} aria-hidden="true" />
              <span>Simpan Kalender</span>
            </a>
          )}
        </TemplateReveal>

        {layoutVariant === "timeline" ? (
          <div className="border-t border-[var(--nr-rule)]">
            {mergedItems.map((item, idx) => (
              <TemplateReveal key={item.id} personality="noir" delay={idx * 0.08}>
                <article className="py-8 sm:py-10 border-b border-[var(--nr-rule-soft)] grid grid-cols-1 md:grid-cols-[180px_1fr_auto] gap-6 items-start">
                  <div>
                    <p className="nr-mono nr-num text-[10px] text-[var(--nr-accent-text)]">
                      SCENE {String(idx + 1).padStart(2, "0")}
                    </p>
                    <p className="nr-condensed nr-num text-[1.1rem] text-[var(--nr-ivory)] mt-1.5">
                      {formatEventDateShort(item.dateISO)}
                    </p>
                    {item.dayName && (
                      <p className="nr-body text-xs text-[var(--nr-muted)] mt-0.5">
                        {item.dayName}
                      </p>
                    )}
                  </div>
                  <div>
                    <h3 className="nr-display text-[clamp(1.75rem,3vw,2.35rem)] text-[var(--nr-ivory-bright)]">
                      {item.title}
                    </h3>
                    <div className="mt-3 space-y-1">
                      {item.times.map((t, tIdx) => (
                        <p key={tIdx} className="nr-body text-[0.95rem] text-[var(--nr-silver)]">
                          <span className="nr-mono text-[10px] text-[var(--nr-muted)] mr-2.5">
                            {t.label}
                          </span>
                          <span className="nr-num">{t.value}</span>
                        </p>
                      ))}
                    </div>
                    <p className="nr-body text-[0.95rem] text-[var(--nr-ivory)] mt-3 font-normal">
                      {item.venue}
                    </p>
                    <p className="nr-body text-[0.875rem] text-[var(--nr-muted)] mt-0.5">
                      {item.address}
                    </p>
                  </div>
                  {item.mapsUrl && (
                    <a
                      href={item.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nr-btn-ghost shrink-0"
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <span>Peta</span>
                    </a>
                  )}
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : layoutVariant === "minimal" ? (
          <div className="border-t border-[var(--nr-rule)] max-w-3xl">
            {mergedItems.map((item, idx) => (
              <div
                key={item.id}
                className="py-7 border-b border-[var(--nr-rule-soft)] flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div>
                  <span className="nr-mono nr-num text-[10px] text-[var(--nr-accent-text)]">
                    {String(idx + 1).padStart(2, "0")} · {formatEventDateShort(item.dateISO)}
                  </span>
                  <h3 className="nr-display text-[1.85rem] text-[var(--nr-ivory-bright)] mt-1">
                    {item.title}
                  </h3>
                  <p className="nr-body text-sm text-[var(--nr-silver)] mt-1">
                    {item.times.map((t) => `${t.label}: ${t.value}`).join(" · ")}
                  </p>
                  <p className="nr-body text-sm text-[var(--nr-muted)] mt-1">
                    {item.venue} — {item.address}
                  </p>
                </div>
                {item.mapsUrl && (
                  <a
                    href={item.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] nr-mono text-[10px] text-[var(--nr-silver)] hover:text-[var(--nr-accent-text)] shrink-0"
                  >
                    <span>Lokasi</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className={`nr-events-grid ${isSingle ? "nr-events-grid-single" : ""}`}>
            {mergedItems.map((item, idx) => {
              const badge = formatDayBadge(item.dateISO);
              return (
                <TemplateReveal key={item.id} personality="noir" delay={idx * 0.08}>
                  <article className="nr-frame-card h-full flex flex-col justify-between p-6 sm:p-9 overflow-hidden">
                    {idx % 2 === 0 ? (
                      <NoirFilmSprocketMark
                        corner="br"
                        className="absolute bottom-2.5 right-2.5 w-11 h-auto opacity-28 z-0"
                      />
                    ) : (
                      <NoirCinemaCrestSeal className="absolute bottom-3.5 right-3.5 w-10 h-auto opacity-30 z-0" />
                    )}
                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-4 pb-6 border-b border-[var(--nr-rule-soft)]">
                        <div>
                          <span className="nr-mono nr-num text-[10px] text-[var(--nr-accent-text)]">
                            SCREENING {String(idx + 1).padStart(2, "0")}
                          </span>
                          <h3 className="nr-display text-[clamp(1.85rem,3vw,2.4rem)] text-[var(--nr-ivory-bright)] mt-2">
                            {item.title}
                          </h3>
                          {item.dayName && (
                            <p className="nr-body text-xs text-[var(--nr-muted)] mt-1">
                              {item.dayName}
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="nr-condensed nr-num block text-[2.45rem] leading-none text-[var(--nr-ivory-bright)] font-light">
                            {badge.day}
                          </span>
                          <span className="nr-mono block text-[9.5px] text-[var(--nr-silver)] mt-1.5">
                            {badge.monthYear}
                          </span>
                        </div>
                      </div>

                      <div className="py-6 space-y-3 border-b border-[var(--nr-rule-soft)]">
                        {item.times.map((t, tIdx) => (
                          <div
                            key={tIdx}
                            className="flex items-baseline justify-between gap-4"
                          >
                            <span className="nr-mono text-[10px] text-[var(--nr-muted)]">
                              {t.label}
                            </span>
                            <span className="nr-body nr-num text-[0.98rem] text-[var(--nr-ivory)] text-right">
                              {t.value}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-6">
                        <p className="nr-display text-[1.4rem] text-[var(--nr-ivory-bright)]">
                          {item.venue}
                        </p>
                        <p className="nr-body text-[0.9rem] text-[var(--nr-silver)] mt-1.5 leading-relaxed">
                          {item.address}
                        </p>
                      </div>
                    </div>

                    {item.mapsUrl && (
                      <div className="relative z-10 pt-7">
                        <a
                          href={item.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="nr-btn-ghost w-full sm:w-auto"
                        >
                          <MapPin size={14} aria-hidden="true" />
                          <span>Petunjuk Arah</span>
                        </a>
                      </div>
                    )}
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

export function NoirImageBreak(props: TemplateImageBreakProps) {
  const src = props.image?.trim() || "";
  const unoptimized = shouldUseUnoptimizedImage(src);
  const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;

  return (
    <section
      id="image-break"
      data-kn-template-component="noir-image-break"
      className="bg-[#060507] border-y border-[var(--nr-rule-soft)]"
    >
      <div className="nr-letterbox-bar" aria-hidden="true" />
      <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] max-h-[620px] overflow-hidden bg-[#0a080c]">
        {src ? (
          <Image
            src={src}
            alt={props.caption || "Adegan sinematik"}
            fill
            unoptimized={unoptimized}
            placeholder={blur ? "blur" : "empty"}
            blurDataURL={blur}
            sizes="100vw"
            className="object-cover object-center nr-cinema-photo"
          />
        ) : (
          <NoirCinemaStill className="h-full w-full object-cover object-center" />
        )}
        <NoirLightLeak opacity={0.2} />
        <NoirLightLeakCorner
          corner="bl"
          className="absolute bottom-0 left-0 w-[180px] sm:w-[250px] h-auto opacity-45 z-[1]"
        />
        <NoirFilmSprocketMark
          corner="tr"
          className="absolute top-3 right-3 w-12 sm:w-16 h-auto opacity-45 z-[1]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#060507]/85 via-[#060507]/25 to-transparent"
        />
        {props.caption && (
          <p className="nr-display italic text-[clamp(1.1rem,2vw,1.5rem)] text-[#f2ede6] absolute bottom-5 sm:bottom-7 inset-x-4 text-center z-10">
            {props.caption}
          </p>
        )}
      </div>
      <div className="nr-letterbox-bar" aria-hidden="true" />
    </section>
  );
}
