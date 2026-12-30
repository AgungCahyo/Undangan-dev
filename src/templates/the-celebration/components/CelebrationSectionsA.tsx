"use client";

import Image from "next/image";
import { AtSign, CalendarPlus, Clock, MapPin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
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
  CelebrationChampagneRibbon,
  CelebrationConfettiCluster,
  CelebrationSectionHeader,
  CelebrationSparkle,
  CelebrationSquiggle,
  CelebrationStarburst,
} from "./CelebrationMotifs";

const TICKET_ACCENTS = ["#e03e1a", "#1b7a5c", "#b8296b", "#ffc928"];

function formatEventDateShort(dateISO?: string): string {
  if (!dateISO) return "";
  const parsed = new Date(`${dateISO}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateISO;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function CelebrationQuote(props: TemplateQuoteProps) {
  const quoteText = props.text !== undefined ? props.text : invitation.quote.quranic;
  const translation =
    props.translation !== undefined ? props.translation : invitation.quote.quranicTranslation;
  const reference =
    props.reference !== undefined ? props.reference : invitation.quote.quranicReference;

  if (!quoteText.trim() && !translation.trim() && !reference.trim()) {
    return null;
  }

  return (
    <section
      id="quote"
      data-kn-template-component="celebration-quote"
      className="cb-section cb-surface-coral overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#be3112]/82"
        opacityClass="opacity-26"
      />

      <CelebrationConfettiCluster
        float
        className="hidden md:block cb-edge-orn absolute -left-6 top-6 w-44 lg:w-52 h-auto opacity-85 -rotate-12 z-0"
      />
      <CelebrationConfettiCluster
        float
        className="hidden md:block cb-edge-orn absolute -right-6 bottom-6 w-44 lg:w-52 h-auto opacity-80 rotate-12 -scale-x-100 z-0"
      />

      <div className="relative z-10 cb-container">
        <TemplateReveal personality="celebration">
          <div
            className="max-w-4xl mx-auto bg-[var(--cb-paper)] text-[var(--cb-ink)] border-2 border-[var(--cb-ink)] rounded-[28px] p-7 sm:p-11 md:p-14 relative"
            style={{ boxShadow: "8px 8px 0 var(--cb-ink)" }}
          >
            <div className="hidden sm:block cb-edge-orn absolute -top-7 -right-5 w-16 h-16 pointer-events-none" aria-hidden="true">
              <CelebrationStarburst className="w-full h-full cb-spin-slow" />
            </div>
            <CelebrationChampagneRibbon
              sway
              className="hidden sm:block cb-edge-orn absolute -left-9 -bottom-10 w-24 h-auto -rotate-12 z-20"
            />

            <div className="flex items-center gap-3 mb-5">
              <CelebrationSquiggle color="#e03e1a" className="w-20 h-4 shrink-0" />
              <span className="cb-mono text-[0.72rem] font-bold text-[var(--cb-coral-deep)]">
                {reference || "The Celebration Begins"}
              </span>
            </div>

            {quoteText.trim() && (
              <blockquote
                dir={props.dir}
                lang={props.lang}
                className="cb-display cb-word-safe text-[clamp(1.35rem,3vw,2.15rem)] text-[var(--cb-ink)] leading-[1.28]"
              >
                &ldquo;{quoteText}&rdquo;
              </blockquote>
            )}

            {translation.trim() && (
              <p className="cb-body text-[0.98rem] sm:text-[1.06rem] text-[var(--cb-ink-soft)] mt-5 max-w-2xl">
                {translation}
              </p>
            )}
          </div>
        </TemplateReveal>
      </div>
    </section>
  );
}

export function CelebrationCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant = "editorial", bride, groom } =
    useResolvedCouple(props);

  const renderPersonCard = (
    person: typeof bride,
    accentHex: string,
    extraClass: string,
    cardIndex: number
  ) => {
    const hasPhoto = Boolean(person.photo?.trim());
    const initial = (person.displayName || person.name || "?").trim().charAt(0).toUpperCase();

    return (
      <TemplateReveal
        personality="celebration"
        delay={cardIndex * 0.08}
        className={extraClass}
      >
        <article
          className="relative bg-[var(--cb-paper)] border-2 border-[var(--cb-ink)] rounded-[24px] p-4 sm:p-5 h-full flex flex-col"
          style={{ boxShadow: `6px 6px 0 ${accentHex === "#ffc928" ? "#1c1815" : accentHex}` }}
        >
          {cardIndex === 0 ? (
            <CelebrationChampagneRibbon
              sway
              className="hidden sm:block cb-edge-orn absolute -left-7 -top-8 w-20 h-auto -rotate-12 z-20"
            />
          ) : (
            <CelebrationStarburst
              className="hidden sm:block cb-edge-orn absolute -right-5 -top-5 w-14 h-14 cb-spin-slow z-20"
            />
          )}
          <div className="cb-portrait-frame mb-5">
            {hasPhoto ? (() => {
              const blur = getBlurDataURL(person.photo);
              return (
                <Image
                  src={person.photo}
                  alt={person.fullName || person.displayName}
                  fill
                  sizes="(max-width: 640px) 92vw, 46vw"
                  placeholder={blur ? "blur" : undefined}
                  blurDataURL={blur}
                  unoptimized={shouldUseUnoptimizedImage(person.photo)}
                  style={person.mediaCss.imgStyle}
                  className="object-cover object-top"
                />
              );
            })() : (
              <div
                className="w-full h-full flex flex-col items-center justify-center p-6"
                style={{ backgroundColor: accentHex === "#ffc928" ? "#fff1be" : "#fdebd1" }}
              >
                <span
                  className="cb-display text-[clamp(4rem,10vw,6.5rem)] leading-none text-[var(--cb-ink)]"
                  aria-hidden="true"
                >
                  {initial}
                </span>
                <span className="cb-mono text-[0.68rem] font-bold text-[var(--cb-ink-soft)] mt-3">
                  {person.roleLabel}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 mb-2">
            <span
              className="cb-mono text-[0.68rem] font-bold px-2.5 py-1 border-2 border-[var(--cb-ink)] rounded-lg"
              style={{
                backgroundColor: accentHex,
                color: accentHex === "#ffc928" ? "#1c1815" : "#fffdf7",
              }}
            >
              {person.roleLabel}
            </span>
            <CelebrationSparkle color={accentHex} className="w-5 h-5 shrink-0" />
          </div>

          <h3 className="cb-display cb-word-safe text-[clamp(1.45rem,2.9vw,2.05rem)] text-[var(--cb-ink)] mt-2">
            {person.fullName || person.displayName}
          </h3>

          {person.parents.length > 0 && (
            <div className="mt-3 pt-3 border-t-2 border-dashed border-[var(--cb-ink)]/25">
              <p className="cb-mono text-[0.65rem] font-bold text-[var(--cb-ink-muted)]">
                {person.parentLabel}
              </p>
              <p className="cb-body text-[0.94rem] text-[var(--cb-ink-soft)] mt-1 cb-word-safe">
                {person.parents.join(" & ")}
              </p>
            </div>
          )}

          {person.instagram && (
            <div className="mt-auto pt-4">
              <a
                href={`https://instagram.com/${person.instagram.replace(/^@/, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 cb-mono text-[0.72rem] font-bold text-[var(--cb-ink)] underline decoration-2 decoration-[var(--cb-coral)] underline-offset-4 hover:text-[var(--cb-coral-deep)] min-h-[44px]"
              >
                <AtSign className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>@{person.instagram.replace(/^@/, "")}</span>
              </a>
            </div>
          )}
        </article>
      </TemplateReveal>
    );
  };

  return (
    <section
      id="couple"
      data-kn-template-component="celebration-couple"
      className="cb-section cb-surface-cream overflow-hidden"
    >
      <div className="cb-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
          <CelebrationSectionHeader
            eyebrow={sectionLabel}
            title="Meet the Stars"
            accentColor="#ffc928"
            subtitle="Dua orang yang paling bahagia hari ini—dan tidak sabar merayakan bareng kalian."
          />
          <div className="hidden md:block w-36 shrink-0 -mb-2" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/templates/celebration-bouquet.webp"
              alt=""
              className="cb-spot-img"
            />
          </div>
        </div>

        <div
          data-kn-role="celebration-couple-grid"
          className={
            layoutVariant === "portrait"
              ? "max-w-lg mx-auto flex flex-col gap-10"
              : layoutVariant === "side-by-side"
                ? "cb-couple-grid"
                : "cb-couple-grid cb-couple-editorial"
          }
        >
          {renderPersonCard(bride, "#e03e1a", "", 0)}
          {renderPersonCard(
            groom,
            "#1b7a5c",
            layoutVariant === "editorial" ? "cb-couple-card-b" : "",
            1
          )}
        </div>
      </div>
    </section>
  );
}

export function CelebrationCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time } = useCountdownTimer(props);
  const units = [
    { label: "Hari", value: time ? String(time.days).padStart(2, "0") : "--", bg: "#e03e1a", fg: "#fffdf7" },
    { label: "Jam", value: time ? String(time.hours).padStart(2, "0") : "--", bg: "#ffc928", fg: "#1c1815" },
    { label: "Menit", value: time ? String(time.minutes).padStart(2, "0") : "--", bg: "#1b7a5c", fg: "#fffdf7" },
    { label: "Detik", value: time ? String(time.seconds).padStart(2, "0") : "--", bg: "#b8296b", fg: "#fffdf7" },
  ];

  return (
    <section
      id="countdown"
      data-kn-template-component="celebration-countdown"
      className="relative cb-section cb-surface-marigold overflow-hidden"
    >
      <CelebrationConfettiCluster
        float
        className="hidden md:block cb-edge-orn absolute -left-8 top-1/2 -translate-y-1/2 w-44 lg:w-56 h-auto opacity-85 -rotate-12 z-0"
      />
      <CelebrationConfettiCluster
        float
        className="hidden md:block cb-edge-orn absolute -right-8 top-1/2 -translate-y-1/2 w-44 lg:w-56 h-auto opacity-85 rotate-12 -scale-x-100 z-0"
      />
      <div className="relative z-10 cb-container">
        <TemplateReveal personality="celebration" className="text-center max-w-3xl mx-auto">
          <p className="cb-mono text-[0.74rem] font-bold text-[var(--cb-ink)] mb-2">
            Hitung Mundur · The Big Day
          </p>
          <h2 className="cb-display cb-word-safe text-[clamp(1.9rem,4.5vw,3rem)] text-[var(--cb-ink)]">
            {displayDate || "Segera Tiba"}
          </h2>

          {time?.isPast ? (
            <div
              className="mt-8 bg-[var(--cb-paper)] border-2 border-[var(--cb-ink)] rounded-2xl p-6"
              style={{ boxShadow: "5px 5px 0 var(--cb-ink)" }}
            >
              <p className="cb-body font-bold text-[1.1rem] text-[var(--cb-ink)]">
                {pastMessage || "Hari bahagia kami telah berlangsung—terima kasih atas doanya!"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 mt-8">
              {units.map((unit) => (
                <div
                  key={unit.label}
                  className="border-2 border-[var(--cb-ink)] rounded-2xl py-5 px-3 flex flex-col items-center justify-center"
                  style={{
                    backgroundColor: unit.bg,
                    color: unit.fg,
                    boxShadow: "4px 4px 0 var(--cb-ink)",
                  }}
                >
                  <span className="cb-display cb-num text-[clamp(2rem,4.5vw,3.1rem)] leading-none">
                    {unit.value}
                  </span>
                  <span className="cb-mono text-[0.68rem] font-bold mt-2">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TemplateReveal>
      </div>
    </section>
  );
}

export function CelebrationEvents(props: TemplateEventDetailsProps) {
  const {
    sectionLabel,
    layoutVariant = "cards",
    resolvedItems,
    resolvedCalendarHref,
  } = useResolvedEvents(props);

  return (
    <section
      id="events"
      data-kn-template-component="celebration-events"
      className="cb-section cb-surface-apricot overflow-hidden"
    >
      <div className="cb-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-12">
          <CelebrationSectionHeader
            eyebrow={sectionLabel}
            title="The Party Lineup"
            accentColor="#b8296b"
            subtitle="Catat jam dan lokasinya—setiap sesi punya vibes seru sendiri!"
          />
          {resolvedCalendarHref && (
            <div className="mb-4 md:mb-12 shrink-0">
              <a
                href={resolvedCalendarHref}
                download
                className="cb-btn cb-btn-paper"
              >
                <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Simpan Kalender</span>
              </a>
            </div>
          )}
        </div>

        {resolvedItems.length === 0 ? (
          <div className="cb-card p-8 text-center">
            <p className="cb-body text-[var(--cb-ink-soft)]">
              Detail jadwal acara akan segera diperbarui.
            </p>
          </div>
        ) : layoutVariant === "minimal" ? (
          <div
            data-kn-events-variant="minimal"
            className="bg-[var(--cb-paper)] border-2 border-[var(--cb-ink)] rounded-[24px] divide-y-2 divide-dashed divide-[var(--cb-ink)]/35 overflow-hidden"
            style={{ boxShadow: "6px 6px 0 var(--cb-ink)" }}
          >
            {resolvedItems.map((item, idx) => (
              <article
                key={item.id}
                className="p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <span
                    className="cb-mono text-[0.68rem] font-bold"
                    style={{ color: TICKET_ACCENTS[idx % TICKET_ACCENTS.length] }}
                  >
                    SET {String(idx + 1).padStart(2, "0")} · {item.dayName} {formatEventDateShort(item.dateISO)}
                  </span>
                  <h3 className="cb-display cb-word-safe text-[clamp(1.25rem,2.6vw,1.65rem)] text-[var(--cb-ink)] mt-1">
                    {item.title}
                  </h3>
                  <p className="cb-body text-[0.94rem] text-[var(--cb-ink-soft)] mt-1">
                    {item.venue}
                    {item.times.length > 0 && ` · ${item.times.map((t) => t.value).join(" / ")}`}
                  </p>
                </div>
                {item.mapsUrl && (
                  <a
                    href={item.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cb-btn cb-btn-marigold shrink-0"
                  >
                    <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Peta</span>
                  </a>
                )}
              </article>
            ))}
          </div>
        ) : layoutVariant === "timeline" ? (
          <div data-kn-events-variant="timeline" className="max-w-3xl space-y-6">
            {resolvedItems.map((item, idx) => {
              const accent = TICKET_ACCENTS[idx % TICKET_ACCENTS.length]!;
              return (
                <TemplateReveal key={item.id} personality="celebration" delay={idx * 0.06}>
                  <article className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-4 items-start">
                    <div
                      className="border-2 border-[var(--cb-ink)] rounded-2xl px-3.5 py-2.5 text-center sm:text-left"
                      style={{
                        backgroundColor: accent,
                        color: accent === "#ffc928" ? "#1c1815" : "#fffdf7",
                        boxShadow: "3px 3px 0 var(--cb-ink)",
                      }}
                    >
                      <span className="cb-mono text-[0.68rem] font-bold block">
                        SESI {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="cb-body font-bold text-[0.86rem] block mt-0.5">
                        {item.dayName || "Jadwal"}
                      </span>
                    </div>
                    <div className="cb-card p-5 sm:p-6">
                      <h3 className="cb-display cb-word-safe text-[clamp(1.3rem,2.6vw,1.7rem)] text-[var(--cb-ink)]">
                        {item.title}
                      </h3>
                      {formatEventDateShort(item.dateISO) && (
                        <p className="cb-mono cb-num text-[0.72rem] font-bold text-[var(--cb-ink-muted)] mt-1.5">
                          {formatEventDateShort(item.dateISO)}
                        </p>
                      )}
                      {item.times.length > 0 && (
                        <div className="mt-3 space-y-1">
                          {item.times.map((t, ti) => (
                            <p key={ti} className="cb-body text-[0.94rem] text-[var(--cb-ink)] flex items-center gap-2">
                              <Clock className="w-4 h-4 shrink-0 text-[var(--cb-coral)]" aria-hidden="true" />
                              <span>{t.label ? `${t.label}: ` : ""}{t.value}</span>
                            </p>
                          ))}
                        </div>
                      )}
                      {(item.venue || item.address) && (
                        <div className="mt-3 pt-3 border-t-2 border-dashed border-[var(--cb-ink)]/25">
                          {item.venue && <p className="cb-body font-bold text-[var(--cb-ink)]">{item.venue}</p>}
                          {item.address && <p className="cb-body text-[0.9rem] text-[var(--cb-ink-soft)] mt-0.5">{item.address}</p>}
                        </div>
                      )}
                      {item.mapsUrl && (
                        <div className="mt-4">
                          <a href={item.mapsUrl} target="_blank" rel="noopener noreferrer" className="cb-btn cb-btn-ink">
                            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Buka Lokasi</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </article>
                </TemplateReveal>
              );
            })}
          </div>
        ) : (
          <div data-kn-events-variant="cards" className="cb-events-grid">
            {resolvedItems.map((item, idx) => {
              const accent = TICKET_ACCENTS[idx % TICKET_ACCENTS.length]!;
              const onAccent = accent === "#ffc928" ? "#1c1815" : "#fffdf7";
              return (
                <TemplateReveal key={item.id} personality="celebration" delay={idx * 0.07} className="h-full">
                  <article className="relative cb-ticket h-full">
                    <div
                      className="px-5 py-4 border-b-2 border-[var(--cb-ink)] flex items-center justify-between gap-2"
                      style={{ backgroundColor: accent, color: onAccent }}
                    >
                      <span className="inline-flex items-center gap-2 cb-mono text-[0.7rem] font-bold">
                        <CelebrationSparkle className="w-3.5 h-3.5 shrink-0" />
                        <span>PASS {String(idx + 1).padStart(2, "0")}</span>
                      </span>
                      <span className="cb-mono text-[0.68rem] font-bold">
                        {item.dayName || "EVENT"}
                      </span>
                    </div>

                    <div className="p-5 sm:p-6 flex-1 flex flex-col">
                      <h3 className="cb-display cb-word-safe text-[clamp(1.3rem,2.4vw,1.65rem)] text-[var(--cb-ink)]">
                        {item.title}
                      </h3>

                      {formatEventDateShort(item.dateISO) && (
                        <p className="cb-mono cb-num text-[0.72rem] font-bold text-[var(--cb-ink-muted)] mt-2">
                          {formatEventDateShort(item.dateISO)}
                        </p>
                      )}

                      {item.times.length > 0 && (
                        <div className="mt-4 space-y-1.5">
                          {item.times.map((t, ti) => (
                            <p
                              key={ti}
                              className="cb-body font-bold text-[0.96rem] text-[var(--cb-ink)] flex items-center gap-2"
                            >
                              <Clock className="w-4 h-4 shrink-0" style={{ color: accent === "#ffc928" ? "#1c1815" : accent }} aria-hidden="true" />
                              <span>{t.label ? `${t.label}: ` : ""}{t.value}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="cb-ticket-perf" aria-hidden="true" />

                    <div className="p-5 sm:p-6 bg-[#fff9ef] flex flex-col gap-4">
                      {(item.venue || item.address) && (
                        <div>
                          {item.venue && (
                            <p className="cb-body font-bold text-[0.98rem] text-[var(--cb-ink)]">
                              {item.venue}
                            </p>
                          )}
                          {item.address && (
                            <p className="cb-body text-[0.88rem] text-[var(--cb-ink-soft)] mt-1">
                              {item.address}
                            </p>
                          )}
                        </div>
                      )}

                      {item.mapsUrl && (
                        <a
                          href={item.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cb-btn cb-btn-paper w-full"
                        >
                          <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Lihat Peta</span>
                        </a>
                      )}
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

export function CelebrationImageBreak(props: TemplateImageBreakProps) {
  const imageSrc = props.image?.trim() || "";
  if (!imageSrc) return null;

  return (
    <section
      id="image-break"
      data-kn-template-component="celebration-image-break"
      className="cb-section cb-surface-paper py-10 sm:py-14"
    >
      <div className="cb-container">
        <TemplateReveal personality="celebration">
          <figure
            className="relative rounded-[26px] border-2 border-[var(--cb-ink)] overflow-hidden bg-[var(--cb-apricot)] aspect-[16/9] sm:aspect-[21/9]"
            style={{ boxShadow: "7px 7px 0 var(--cb-ink)" }}
          >
            {(() => {
              const blur = getBlurDataURL(imageSrc);
              return (
                <Image
                  src={imageSrc}
                  alt={props.caption || "Momen bahagia"}
                  fill
                  sizes="(max-width: 640px) 94vw, 1180px"
                  placeholder={blur ? "blur" : undefined}
                  blurDataURL={blur}
                  unoptimized={shouldUseUnoptimizedImage(imageSrc)}
                  style={buildMediaStyleCss(props.mediaStyle).imgStyle}
                  className="object-cover"
                />
              );
            })()}
            {props.caption && (
              <figcaption
                className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5 px-3.5 py-2 bg-[var(--cb-marigold)] text-[var(--cb-ink)] border-2 border-[var(--cb-ink)] rounded-xl cb-mono text-[0.68rem] font-bold"
                style={{ boxShadow: "3px 3px 0 var(--cb-ink)" }}
              >
                {props.caption}
              </figcaption>
            )}
          </figure>
        </TemplateReveal>
      </div>
    </section>
  );
}
