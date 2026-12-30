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
  TemplateReveal,
  TemplateSectionBackdrop,
} from "@/src/templates/shared/motion-presets";
import {
  GardenDriedPetalScatter,
  GardenFernSpray,
  GardenOliveSpecimen,
  GardenPressedDivider,
  GardenSectionHeader,
  GardenStemTick,
  GardenWildflowerStem,
} from "./GardenMotifs";

function HerbariumPortrait({
  photo,
  alt,
  imgStyle,
  frameClass,
  specimenCode,
  initials,
  leafSide,
}: {
  photo: string;
  alt: string;
  imgStyle?: React.CSSProperties;
  frameClass: string;
  specimenCode: string;
  initials: string;
  leafSide: "left" | "right";
}) {
  return (
    <figure className="relative space-y-2.5 max-w-[21rem] mx-auto md:mx-0 w-full">
      <div className="relative">
        <div className={`${frameClass} relative w-full aspect-[4/5]`}>
          {photo ? (
            <Image
              src={photo}
              alt={alt}
              fill
              unoptimized={shouldUseUnoptimizedImage(photo)}
              style={imgStyle}
              className="object-cover object-top gd-photo-botanical"
              sizes="(max-width: 768px) 84vw, 340px"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gd-paper-alt gap-2">
              <span className="gd-display text-6xl text-[var(--gd-accent)]/70">
                {initials}
              </span>
              <span className="gd-mono text-[10px] text-[var(--gd-muted)]">
                {specimenCode}
              </span>
            </div>
          )}
        </div>
        {leafSide === "left" ? (
          <GardenWildflowerStem
            className="hidden sm:block gd-edge-orn pointer-events-none absolute -left-8 -bottom-6 w-20 sm:w-22 h-auto opacity-92 -rotate-6"
            sway={false}
          />
        ) : (
          <GardenOliveSpecimen
            className="hidden sm:block gd-edge-orn pointer-events-none absolute -right-8 -bottom-6 w-20 sm:w-24 h-auto opacity-90 rotate-6"
            sway={false}
          />
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-2 pt-2 border-b border-[var(--gd-rule-soft)] pb-1.5 gd-mono text-[10px] text-[var(--gd-muted)]">
        <span>{specimenCode}</span>
        <span>Herbarium Plate</span>
      </figcaption>
    </figure>
  );
}

export function GardenCouple(props: TemplateCoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const effectiveVariant = layoutVariant ?? "side-by-side";

  const renderBio = (person: typeof bride, roleCode: string) => (
    <div className="space-y-3 min-w-0">
      <div className="flex items-center gap-2">
        <span className="gd-mono text-[10px] text-[var(--gd-accent)]">
          {roleCode} &middot; {person.roleLabel}
        </span>
      </div>
      <h3 className="gd-display text-[clamp(1.75rem,3.6vw,2.65rem)] leading-[1.06] text-[var(--gd-ink)]">
        {person.displayName}
      </h3>
      {person.fullName && person.fullName !== person.displayName && (
        <p className="gd-body text-sm text-[var(--gd-ink-soft)] break-words">
          {person.fullName}
        </p>
      )}
      {person.parents.length > 0 && (
        <p className="gd-body text-xs sm:text-[0.875rem] text-[var(--gd-ink-soft)] pt-2 border-t border-[var(--gd-rule-soft)] leading-relaxed">
          <span className="gd-mono text-[10px] text-[var(--gd-muted)] block mb-1">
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
          className="inline-flex items-center gap-1.5 min-h-[44px] gd-mono text-[10px] text-[var(--gd-ink)] hover:text-[var(--gd-accent)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd-ink)]"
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
      data-kn-template-component="garden-couple"
      className="gd-section-pad gd-paper-surface"
    >
      <div className="gd-container">
        <GardenSectionHeader
          index="01"
          eyebrow="Mempelai"
          title={sectionLabel}
          subtitle="Dua insan yang dipertemukan dan dirawat bersama dalam satu lembaran hidup."
        />

        {effectiveVariant === "portrait" ? (
          <div data-kn-role="garden-couple-grid" className="max-w-xl mx-auto space-y-16">
            <TemplateReveal personality="garden" className="space-y-6">
              <HerbariumPortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                frameClass="gd-arch-organic"
                specimenCode="FIG. 01A"
                initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                leafSide="left"
              />
              {renderBio(bride, "SPEC. A")}
            </TemplateReveal>
            <TemplateReveal personality="garden" delay={0.08} className="space-y-6">
              <HerbariumPortrait
                photo={groom.photo}
                alt={groom.fullName || groom.displayName}
                imgStyle={groom.mediaCss.imgStyle}
                frameClass="gd-arch-bevel"
                specimenCode="FIG. 01B"
                initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                leafSide="right"
              />
              {renderBio(groom, "SPEC. B")}
            </TemplateReveal>
          </div>
        ) : effectiveVariant === "editorial" ? (
          <div data-kn-role="garden-couple-grid" className="space-y-14">
            <TemplateReveal
              personality="garden"
              className="grid grid-cols-1 md:grid-cols-[0.85fr_1.15fr] gap-8 md:gap-12 items-center"
            >
              <HerbariumPortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                frameClass="gd-arch-organic"
                specimenCode="FIG. 01A"
                initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                leafSide="left"
              />
              {renderBio(bride, "SPEC. A")}
            </TemplateReveal>
            <TemplateReveal
              personality="garden"
              delay={0.08}
              className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-8 md:gap-12 items-center"
            >
              <div className="order-2 md:order-1">{renderBio(groom, "SPEC. B")}</div>
              <div className="order-1 md:order-2 md:justify-self-end w-full max-w-[21rem]">
                <HerbariumPortrait
                  photo={groom.photo}
                  alt={groom.fullName || groom.displayName}
                  imgStyle={groom.mediaCss.imgStyle}
                  frameClass="gd-arch-bevel"
                  specimenCode="FIG. 01B"
                  initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                  leafSide="right"
                />
              </div>
            </TemplateReveal>
          </div>
        ) : (
          <div data-kn-role="garden-couple-grid" className="gd-couple-grid">
            <TemplateReveal personality="garden" className="space-y-7">
              <HerbariumPortrait
                photo={bride.photo}
                alt={bride.fullName || bride.displayName}
                imgStyle={bride.mediaCss.imgStyle}
                frameClass="gd-arch-organic"
                specimenCode="FIG. 01A"
                initials={bride.displayName.charAt(0).toUpperCase() || "B"}
                leafSide="left"
              />
              {renderBio(bride, "SPEC. A")}
            </TemplateReveal>

            <div className="gd-couple-divider flex flex-col items-center gap-3 pt-28" aria-hidden="true">
              <span className="h-20 w-px bg-[var(--gd-rule)]" />
              <span className="gd-display-italic text-3xl text-[var(--gd-accent)]">&amp;</span>
              <span className="h-20 w-px bg-[var(--gd-rule)]" />
            </div>

            <TemplateReveal personality="garden" delay={0.1} className="space-y-7 md:mt-14">
              <div className="md:order-2">
                <HerbariumPortrait
                  photo={groom.photo}
                  alt={groom.fullName || groom.displayName}
                  imgStyle={groom.mediaCss.imgStyle}
                  frameClass="gd-arch-bevel"
                  specimenCode="FIG. 01B"
                  initials={groom.displayName.charAt(0).toUpperCase() || "G"}
                  leafSide="right"
                />
              </div>
              {renderBio(groom, "SPEC. B")}
            </TemplateReveal>
          </div>
        )}
      </div>
    </section>
  );
}

export function GardenQuote(props: TemplateQuoteProps) {
  const hasContent = Boolean(props.text?.trim() || props.translation?.trim());
  if (!hasContent) return null;

  return (
    <section
      id="quote"
      data-kn-template-component="garden-quote"
      className="gd-section-pad gd-paper-alt relative border-y border-[var(--gd-rule)] overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        opacityClass="opacity-14"
        overlayClass="bg-[#EFEADE]/88"
      />
      <GardenDriedPetalScatter
        className="hidden md:block gd-edge-orn absolute top-8 left-6 lg:left-14 w-[140px] lg:w-[175px] h-auto opacity-[0.42] -rotate-12 z-0"
        drift
      />
      <GardenOliveSpecimen
        className="hidden md:block gd-edge-orn absolute -bottom-10 right-3 lg:right-10 w-[108px] lg:w-[128px] h-auto opacity-[0.28] rotate-[10deg] z-0"
        sway
      />
      <div className="gd-container relative z-10 max-w-3xl text-center">
        <TemplateReveal personality="garden" className="space-y-6">
          <GardenPressedDivider />
          <p className="gd-mono text-[10px] text-[var(--gd-accent)]">
            Catatan Lapangan
          </p>
          {props.text?.trim() && (
            <blockquote
              dir={props.dir}
              lang={props.lang}
              className="gd-display-italic text-[clamp(1.45rem,3.4vw,2.3rem)] leading-[1.35] text-[var(--gd-ink)] text-balance"
            >
              &ldquo;{props.text}&rdquo;
            </blockquote>
          )}
          {props.translation?.trim() && (
            <p className="gd-body text-sm sm:text-base text-[var(--gd-ink-soft)] max-w-2xl mx-auto leading-relaxed">
              {props.translation}
            </p>
          )}
          {props.reference?.trim() && (
            <p className="gd-mono text-[10px] text-[var(--gd-muted)] pt-1">
              &mdash; {props.reference}
            </p>
          )}
        </TemplateReveal>
      </div>
    </section>
  );
}

export function GardenCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time } = useCountdownTimer(props);

  return (
    <section
      id="countdown"
      data-kn-template-component="garden-countdown"
      className="relative overflow-hidden py-9 sm:py-11 bg-[var(--gd-accent)] text-[var(--gd-on-accent)]"
    >
      <GardenFernSpray
        className="hidden md:block gd-edge-orn absolute -left-14 -bottom-14 w-36 h-auto invert opacity-[0.14] -rotate-12 z-0"
        sway={false}
      />
      <GardenFernSpray
        className="hidden md:block gd-edge-orn absolute -right-14 -top-12 w-32 h-auto invert opacity-[0.12] rotate-[168deg] z-0"
        sway={false}
      />
      <div className="gd-container relative z-10 gd-countdown-grid">
        <div className="space-y-1">
          <span className="gd-mono text-[10px] text-[var(--gd-on-accent)]/80">
            Almanak Hari Bahagia
          </span>
          {displayDate && (
            <p className="gd-display text-2xl sm:text-3xl text-[var(--gd-on-accent)] tabular-nums">
              {displayDate}
            </p>
          )}
        </div>

        {time?.isUnset ? (
          <p className="gd-mono text-xs text-[var(--gd-on-accent)]/85">
            Tanggal Segera Diumumkan
          </p>
        ) : time?.isPast ? (
          <p className="gd-display-italic text-xl text-[var(--gd-on-accent)]">
            {pastMessage}
          </p>
        ) : (
          <div className="flex flex-wrap justify-center md:justify-end gap-5 sm:gap-8">
            {[
              { value: time ? time.days : "--", label: "Hari" },
              { value: time ? String(time.hours).padStart(2, "0") : "--", label: "Jam" },
              { value: time ? String(time.minutes).padStart(2, "0") : "--", label: "Menit" },
              { value: time ? String(time.seconds).padStart(2, "0") : "--", label: "Detik" },
            ].map((u) => (
              <div key={u.label} className="text-center min-w-[3.25rem]">
                <p className="gd-display text-3xl sm:text-4xl leading-none text-[var(--gd-on-accent)] tabular-nums">
                  {u.value}
                </p>
                <p className="gd-mono text-[10px] text-[var(--gd-on-accent)]/80 mt-1.5">
                  {u.label}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function GardenEvents(props: TemplateEventDetailsProps) {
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
      data-kn-template-component="garden-events"
      className="gd-section-pad gd-paper-surface"
    >
      <div className="gd-container">
        <GardenSectionHeader
          index="02"
          eyebrow="Itinerari Acara"
          title={sectionLabel}
          subtitle="Rangkaian waktu dan tempat berlangsungnya perayaan kami."
        />

        {resolvedItems.length === 0 ? (
          <p className="gd-body text-sm text-[var(--gd-muted)]">
            Jadwal acara belum ditambahkan.
          </p>
        ) : effectiveVariant === "minimal" ? (
          <div
            data-kn-events-layout="minimal"
            className="border-t border-b border-[var(--gd-rule)] divide-y divide-[var(--gd-rule-soft)]"
          >
            {resolvedItems.map((item, idx) => (
              <div
                key={item.id}
                className="py-6 grid grid-cols-1 md:grid-cols-[72px_190px_1fr_auto] gap-3 md:gap-6 items-baseline"
              >
                <span className="gd-mono text-xs text-[var(--gd-accent)]">
                  EV.{String(idx + 1).padStart(2, "0")}
                </span>
                <div className="space-y-0.5">
                  <p className="gd-mono text-[10px] text-[var(--gd-ink)]">{item.dayName}</p>
                  <p className="gd-body text-xs text-[var(--gd-ink-soft)] tabular-nums">
                    {item.dateISO}
                  </p>
                </div>
                <div className="space-y-1 min-w-0">
                  <h3 className="gd-display text-2xl text-[var(--gd-ink)]">{item.title}</h3>
                  <p className="gd-body text-xs text-[var(--gd-ink-soft)] tabular-nums">
                    {item.times.map((t) => `${t.label}: ${t.value}`).join(" · ")}
                  </p>
                  {item.venue && (
                    <p className="gd-body text-sm font-semibold text-[var(--gd-ink)]">
                      {item.venue}
                    </p>
                  )}
                </div>
                {item.mapsUrl && (
                  <a
                    href={item.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gd-btn-outline shrink-0"
                  >
                    <MapPin size={14} aria-hidden="true" />
                    <span>Peta</span>
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : effectiveVariant === "timeline" ? (
          <div
            data-kn-events-layout="timeline"
            className="max-w-2xl border-l border-[var(--gd-accent-decor)] pl-6 sm:pl-10 space-y-10"
          >
            {resolvedItems.map((item, idx) => (
              <TemplateReveal
                key={item.id}
                personality="garden"
                delay={idx * 0.06}
                className="relative space-y-2 pb-8 border-b border-[var(--gd-rule-soft)]"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[calc(1.5rem+5px)] sm:-left-[calc(2.5rem+5px)] top-2 h-2.5 w-2.5 rounded-full bg-[var(--gd-accent)]"
                />
                <p className="gd-mono text-[10px] text-[var(--gd-accent)]">
                  Sesi {String(idx + 1).padStart(2, "0")} &middot; {item.dayName} {item.dateISO}
                </p>
                <h3 className="gd-display text-2xl sm:text-3xl text-[var(--gd-ink)]">
                  {item.title}
                </h3>
                {item.times.map((t, ti) => (
                  <p key={ti} className="gd-body text-sm text-[var(--gd-ink)] tabular-nums">
                    <span className="gd-mono text-[10px] text-[var(--gd-muted)] mr-2">
                      {t.label}
                    </span>
                    {t.value}
                  </p>
                ))}
                {item.venue && (
                  <p className="gd-body text-sm font-semibold text-[var(--gd-ink)] pt-1">
                    {item.venue}
                  </p>
                )}
                {item.address && (
                  <p className="gd-body text-xs text-[var(--gd-ink-soft)] whitespace-pre-line">
                    {item.address}
                  </p>
                )}
                {item.mapsUrl && (
                  <div className="pt-2">
                    <a
                      href={item.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gd-btn-outline"
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                )}
              </TemplateReveal>
            ))}
          </div>
        ) : (
          <div
            data-kn-events-layout="cards"
            className={`gd-events-grid ${
              resolvedItems.length === 1 ? "gd-events-grid-single" : ""
            }`}
          >
            {resolvedItems.map((item, idx) => (
              <TemplateReveal
                key={item.id}
                personality="garden"
                delay={idx * 0.08}
                className="gd-specimen-card relative overflow-hidden p-6 sm:p-9 flex flex-col justify-between gap-7"
              >
                {idx % 2 === 0 ? (
                  <GardenOliveSpecimen
                    className="hidden sm:block gd-edge-orn absolute -right-5 -bottom-6 w-24 h-auto opacity-[0.18] rotate-[-8deg] z-0"
                    sway={false}
                  />
                ) : (
                  <GardenWildflowerStem
                    className="hidden sm:block gd-edge-orn absolute -right-4 -bottom-6 w-22 h-auto opacity-[0.2] rotate-[8deg] z-0"
                    sway={false}
                  />
                )}
                <div className="relative z-10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--gd-rule-soft)] pb-3">
                    <div className="flex items-center gap-2 shrink-0">
                      <GardenStemTick className="w-9 h-auto opacity-80 shrink-0" />
                      <span className="gd-mono text-[10px] text-[var(--gd-accent)] whitespace-nowrap">
                        Itinerari {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <span className="gd-mono text-[10px] text-[var(--gd-muted)] whitespace-nowrap">
                      {[item.dayName, item.dateISO].filter(Boolean).join(" · ")}
                    </span>
                  </div>

                  <h3 className="gd-display text-[clamp(1.65rem,3vw,2.25rem)] leading-[1.1] text-[var(--gd-ink)]">
                    {item.title}
                  </h3>

                  {item.times.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {item.times.map((t, ti) => (
                        <p key={ti} className="gd-body text-sm text-[var(--gd-ink)] tabular-nums">
                          <span className="gd-mono text-[10px] text-[var(--gd-muted)] mr-2.5">
                            {t.label}
                          </span>
                          <span className="font-medium">{t.value}</span>
                        </p>
                      ))}
                    </div>
                  )}

                  {(item.venue || item.address) && (
                    <div className="pt-3 border-t border-dashed border-[var(--gd-rule)] space-y-1">
                      {item.venue && (
                        <p className="gd-body text-sm sm:text-[0.95rem] font-semibold text-[var(--gd-ink)] break-words">
                          {item.venue}
                        </p>
                      )}
                      {item.address && (
                        <p className="gd-body text-xs sm:text-[0.875rem] text-[var(--gd-ink-soft)] leading-relaxed whitespace-pre-line break-words">
                          {item.address}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {item.mapsUrl && (
                  <div className="relative z-10 pt-1">
                    <a
                      href={item.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gd-btn-outline w-full sm:w-auto"
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <span>Petunjuk Arah</span>
                    </a>
                  </div>
                )}
              </TemplateReveal>
            ))}
          </div>
        )}

        {visibleExtra.length > 0 && (
          <div className="mt-10 pt-8 border-t border-[var(--gd-rule)] space-y-5">
            <p className="gd-mono text-[10px] text-[var(--gd-accent)]">
              Undangan Tambahan
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleExtra.map((ev) => (
                <div
                  key={ev.id}
                  className="border-t border-[var(--gd-rule-soft)] pt-4 space-y-1"
                >
                  <h4 className="gd-display text-xl text-[var(--gd-ink)]">{ev.title}</h4>
                  <p className="gd-body text-xs text-[var(--gd-ink-soft)] tabular-nums">
                    {[ev.dayName, ev.dateISO].filter(Boolean).join(", ")} &middot; {ev.time}
                  </p>
                  <p className="gd-body text-xs text-[var(--gd-muted)]">{ev.venue}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {resolvedCalendarHref && resolvedItems.length > 0 && (
          <div className="mt-9 flex justify-start sm:justify-end">
            <a href={resolvedCalendarHref} className="gd-btn-primary w-full sm:w-auto">
              <Calendar size={14} aria-hidden="true" />
              <span>Simpan ke Kalender</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

export function GardenImageBreak({ image, caption }: TemplateImageBreakProps) {
  const src = image?.trim() || "";
  if (!src) return null;

  return (
    <section
      id="image-break"
      data-kn-template-component="garden-image-break"
      className="py-8 sm:py-12 gd-paper-alt border-y border-[var(--gd-rule)]"
    >
      <div className="gd-container">
        <figure className="space-y-2.5">
          <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] overflow-hidden border border-[var(--gd-rule)] bg-[var(--gd-paper-alt)]">
            <Image
              src={src}
              alt={caption || "Catatan visual kebun"}
              fill
              unoptimized={shouldUseUnoptimizedImage(src)}
              className="object-cover object-[50%_20%] gd-photo-botanical"
              sizes="100vw"
            />
          </div>
          {caption?.trim() && (
            <figcaption className="flex items-center justify-between gap-3 gd-mono text-[10px] text-[var(--gd-muted)]">
              <span>Contact Plate</span>
              <span className="truncate">{caption}</span>
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  );
}
