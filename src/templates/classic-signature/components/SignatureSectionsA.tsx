"use client";

import Image from "next/image";
import { Fragment } from "react";
import { MapPin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { SectionHeader } from "@/src/components/ui/SectionHeader";
import { Ornament } from "@/src/components/ui/Ornament";
import { CornerFrame } from "@/src/components/ui/CornerFrame";
import { Flourish } from "@/src/components/ui/Flourish";
import { splitEventDate } from "@/src/lib/event-date";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import { useGuestEvents } from "@/src/hooks/useGuestEvents";
import type {
  TemplateCountdownProps,
  TemplateCoupleProps,
  TemplateEventDetailsItem,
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
import { TemplateDividerReveal, TemplateReveal } from "@/src/templates/shared/motion-presets";

function SignaturePersonBlock({
  role,
  name,
  fullName,
  parents,
  parentLabel,
  photo,
  mediaCss,
  instagram,
  align,
  offsetClass,
  horizontalEditorial = false,
}: {
  role: string;
  name: string;
  fullName: string;
  parents: string[];
  parentLabel: string;
  photo: string;
  mediaCss: ReturnType<typeof buildMediaStyleCss>;
  instagram?: string;
  align: "left" | "right" | "center";
  offsetClass: string;
  horizontalEditorial?: boolean;
}) {
  const isLeft = align === "left";
  const isCenter = align === "center";
  const hasPhoto = Boolean(photo?.trim());
  const unoptimized = shouldUseUnoptimizedImage(photo);
  const blurUrl = hasPhoto && !unoptimized ? getBlurDataURL(photo) : undefined;
  const monogramChar = name.trim().charAt(0).toUpperCase() || "♡";

  const photoFrame = (
    <div
      className={`relative w-full ${
        horizontalEditorial ? "max-w-[240px]" : "max-w-[260px] md:max-w-[300px] mb-10 md:mb-12"
      } ${mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"} p-2.5 shrink-0`}
      style={
        mediaCss.hasAspectOverride
          ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
          : undefined
      }
    >
      <span
        className="absolute inset-0 border border-[var(--accent-muted)]"
        aria-hidden="true"
      />
      <CornerFrame
        className="text-[var(--accent-muted)]"
        insetClassName="inset-0"
        markClassName="w-4 h-4 md:w-5 md:h-5"
      />
      <div
        className="relative w-full h-full overflow-hidden bg-[var(--muted)]"
        style={{
          ...mediaCss.containerStyle,
          aspectRatio: undefined,
        }}
      >
        {hasPhoto ? (
          <Image
            src={photo}
            alt={name}
            fill
            unoptimized={unoptimized}
            className="object-cover object-top grayscale-[15%] contrast-[1.03]"
            style={mediaCss.imgStyle}
            sizes="(max-width: 768px) 260px, 300px"
            placeholder={blurUrl ? "blur" : "empty"}
            blurDataURL={blurUrl}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--bg-secondary)] px-4 text-center">
            <span className="sig-script-name text-4xl text-[var(--accent)]/80">{monogramChar}</span>
            <span className="font-body text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
              Foto belum diunggah
            </span>
          </div>
        )}
      </div>
    </div>
  );

  const textBlock = (
    <div className={horizontalEditorial ? "flex-1 min-w-0 w-full" : "contents"}>
      <p className="eyebrow mb-3 md:mb-4 max-w-full [overflow-wrap:anywhere]">{role}</p>

      <div className="relative max-w-full min-w-0">
        <h2
          data-kn-role="signature-couple-name"
          className="sig-script-name text-[clamp(2.3rem,6.5vw,4.35rem)] mb-2 text-[var(--text-primary)] [overflow-wrap:anywhere] max-w-full"
        >
          {name}
        </h2>
      </div>
      {fullName && fullName !== name && (
        <p className="text-[var(--text-tertiary)] text-sm font-body mb-6 md:mb-8 [overflow-wrap:anywhere] max-w-full">
          {fullName}
        </p>
      )}

      {parents.length > 0 && (
        <div className="space-y-1.5 mb-6 md:mb-8 max-w-full">
          <p className="eyebrow mb-3">{parentLabel}</p>
          {parents.map((parent, idx) => (
            <p
              key={`${parent}-${idx}`}
              className="text-[var(--text-secondary)] text-sm font-body leading-relaxed [overflow-wrap:anywhere]"
            >
              {parent}
            </p>
          ))}
        </div>
      )}

      {instagram && (
        <a
          href={instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors text-[10px] tracking-[0.2em] uppercase font-body inline-flex items-center min-h-[44px]"
          aria-label={`Instagram ${name}`}
        >
          Instagram
        </a>
      )}
    </div>
  );

  return (
    <article
      data-kn-role={horizontalEditorial ? "signature-couple-editorial-card" : undefined}
      className={`relative flex min-w-0 ${
        horizontalEditorial
          ? "flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 text-center sm:text-left border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 sm:p-6 md:p-8"
          : `flex-col ${offsetClass} ${
              isCenter
                ? "items-center text-center"
                : isLeft
                  ? "items-center md:items-end md:text-right text-center"
                  : "items-center md:items-start md:text-left text-center"
            }`
      }`}
    >
      {photoFrame}
      {textBlock}
    </article>
  );
}

export function SignatureCouple(props: TemplateCoupleProps) {
  const { renderMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  return (
    <section
      id="couple"
      data-kn-template-component="signature-couple"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner">
        <SectionHeader label={sectionLabel} />

        {layoutVariant === "portrait" ? (
          <div
            data-kn-role="signature-couple-grid"
            data-kn-variant="portrait"
            className="max-w-xl mx-auto grid grid-cols-1 gap-10 md:gap-12"
          >
            <SignaturePersonBlock
              role={bride.roleLabel}
              name={bride.displayName}
              fullName={bride.fullName}
              parents={bride.parents}
              parentLabel={bride.parentLabel}
              photo={bride.photo}
              mediaCss={bride.mediaCss}
              instagram={bride.instagram}
              align="center"
              offsetClass=""
            />
            <div className="flex items-center justify-center gap-4" aria-hidden="true">
              <span className="w-12 sm:w-14 h-px bg-[var(--border)]" />
              <span className="sig-script-name text-5xl text-[var(--accent)] leading-none">
                &amp;
              </span>
              <span className="w-12 sm:w-14 h-px bg-[var(--border)]" />
            </div>
            <SignaturePersonBlock
              role={groom.roleLabel}
              name={groom.displayName}
              fullName={groom.fullName}
              parents={groom.parents}
              parentLabel={groom.parentLabel}
              photo={groom.photo}
              mediaCss={groom.mediaCss}
              instagram={groom.instagram}
              align="center"
              offsetClass=""
            />
          </div>
        ) : layoutVariant === "editorial" ? (
          <div
            data-kn-role="signature-couple-grid"
            data-kn-variant="editorial"
            className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8"
          >
            <SignaturePersonBlock
              role={bride.roleLabel}
              name={bride.displayName}
              fullName={bride.fullName}
              parents={bride.parents}
              parentLabel={bride.parentLabel}
              photo={bride.photo}
              mediaCss={bride.mediaCss}
              instagram={bride.instagram}
              align="right"
              offsetClass=""
              horizontalEditorial
            />
            <SignaturePersonBlock
              role={groom.roleLabel}
              name={groom.displayName}
              fullName={groom.fullName}
              parents={groom.parents}
              parentLabel={groom.parentLabel}
              photo={groom.photo}
              mediaCss={groom.mediaCss}
              instagram={groom.instagram}
              align="right"
              offsetClass=""
              horizontalEditorial
            />
          </div>
        ) : (
          <div className="max-w-5xl mx-auto">
            <div
              data-kn-role="signature-couple-grid"
              className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] md:items-center gap-10 md:gap-6 lg:gap-10"
            >
              <SignaturePersonBlock
                role={bride.roleLabel}
                name={bride.displayName}
                fullName={bride.fullName}
                parents={bride.parents}
                parentLabel={bride.parentLabel}
                photo={bride.photo}
                mediaCss={bride.mediaCss}
                instagram={bride.instagram}
                align="left"
                offsetClass="md:-mt-6 lg:-mt-10"
              />

              <div
                data-kn-role="signature-couple-divider-mobile"
                className="flex md:hidden items-center justify-center gap-4 my-1"
                aria-hidden="true"
              >
                <span className="w-12 h-px bg-[var(--border)]" />
                <Ornament className="w-2.5 h-2.5" />
                <span className="sig-script-name text-4xl text-[var(--accent)] leading-none">
                  &amp;
                </span>
                <Ornament className="w-2.5 h-2.5" />
                <span className="w-12 h-px bg-[var(--border)]" />
              </div>

              <div
                data-kn-role="signature-couple-divider"
                className="hidden md:flex flex-col items-center px-2"
                aria-hidden="true"
              >
                <span className="w-px h-16 bg-[var(--border)] mb-6" />
                <Ornament className="mb-2 w-3 h-3" />
                <span className="sig-script-name text-5xl lg:text-6xl text-[var(--accent)] leading-none">
                  &amp;
                </span>
                <Ornament className="mt-2 w-3 h-3" />
                <span className="w-px h-16 bg-[var(--border)] mt-6" />
              </div>

              <SignaturePersonBlock
                role={groom.roleLabel}
                name={groom.displayName}
                fullName={groom.fullName}
                parents={groom.parents}
                parentLabel={groom.parentLabel}
                photo={groom.photo}
                mediaCss={groom.mediaCss}
                instagram={groom.instagram}
                align="right"
                offsetClass="md:mt-10 lg:mt-16"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function SignatureQuote({
  text = invitation.quote.quranic,
  translation = invitation.quote.quranicTranslation,
  reference = invitation.quote.quranicReference,
  dir = "rtl",
  lang = "ar",
  backdropImage = invitation.quoteImage.image,
  backdropPosition = "center 30%",
  backdropStyle,
}: TemplateQuoteProps) {
  const mediaCss = buildMediaStyleCss(backdropStyle);
  const hasBackdrop = Boolean(backdropImage?.trim());
  const unoptimized = shouldUseUnoptimizedImage(backdropImage);
  const hasQuoteContent = Boolean(text?.trim() || translation?.trim() || reference?.trim());

  return (
    <section
      data-kn-template-component="signature-quote"
      className="relative section bg-[var(--bg-secondary)] overflow-hidden"
    >
      {hasBackdrop && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none opacity-15">
          <Image
            src={backdropImage}
            alt=""
            fill
            unoptimized={unoptimized}
            sizes="100vw"
            style={{ objectPosition: backdropPosition, ...mediaCss.imgStyle }}
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[var(--bg-secondary)]/65" />
        </div>
      )}
      <div className="relative z-10 section-inner">
        <TemplateReveal personality="signature" className="max-w-[var(--prose-max)] mx-auto text-center py-6 md:py-10">
          {!hasQuoteContent ? (
            <p className="text-sm text-[var(--text-tertiary)] font-body italic">
              Kutipan belum ditambahkan.
            </p>
          ) : (
            <>
              {text && (
                <blockquote
                  className="font-display text-[clamp(1.375rem,3.8vw,2.15rem)] text-[var(--text-primary)] leading-[2] text-balance [overflow-wrap:anywhere]"
                  dir={dir}
                  lang={lang}
                >
                  {text}
                </blockquote>
              )}

              <div className="flex items-center justify-center gap-4 my-8 md:my-12">
                <TemplateDividerReveal personality="signature" origin="right" className="h-px w-12 bg-[var(--accent)]/40" />
                <Flourish className="text-[var(--accent)] opacity-75 w-24" />
                <TemplateDividerReveal personality="signature" origin="left" className="h-px w-12 bg-[var(--accent)]/40" />
              </div>

              {translation && (
                <p className="text-sm md:text-[0.95rem] text-[var(--text-secondary)] font-body italic leading-relaxed max-w-md mx-auto [overflow-wrap:anywhere]">
                  {translation}
                </p>
              )}
              {reference && <p className="eyebrow mt-6">{reference}</p>}
            </>
          )}
        </TemplateReveal>
      </div>
    </section>
  );
}

function SignatureEventBlock({
  item,
  asCard = false,
}: {
  item: TemplateEventDetailsItem;
  asCard?: boolean;
}) {
  const { day, month, year, isValid } = splitEventDate(item.dateISO);
  const visibleTimes = item.times.filter((t) => Boolean(t.label?.trim() || t.value?.trim()));

  return (
    <article
      className={
        asCard
          ? "text-center border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-8 min-w-0"
          : "text-center min-w-0"
      }
    >
      <p className="eyebrow mb-4 [overflow-wrap:anywhere]">{item.title || "Acara"}</p>
      {isValid ? (
        <>
          {item.dayName && (
            <p className="eyebrow mb-3 text-[var(--text-secondary)]">{item.dayName}</p>
          )}
          <p
            data-kn-role="signature-event-day"
            className="font-display text-[clamp(3.25rem,12vw,5.75rem)] leading-none tracking-tight text-[var(--text-primary)] tabular-nums"
          >
            {String(day).padStart(2, "0")}
          </p>
          <p className="font-display italic text-lg md:text-xl text-[var(--text-secondary)] mt-2 mb-8">
            {month} {year}
          </p>
        </>
      ) : (
        <p className="font-display italic text-lg text-[var(--text-tertiary)] my-6">
          Tanggal belum diatur
        </p>
      )}

      {visibleTimes.length > 0 && (
        <div
          className={`grid gap-4 sm:gap-6 md:gap-12 max-w-md mx-auto mb-8 ${
            visibleTimes.length > 1 ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          {visibleTimes.map((t, idx) => (
            <div key={`${t.label}-${idx}`} className="min-w-0">
              <p className="eyebrow mb-1.5 [overflow-wrap:anywhere]">{t.label}</p>
              <p className="font-body text-xs sm:text-sm md:text-base text-[var(--text-primary)] tabular-nums [overflow-wrap:anywhere]">
                {t.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {item.venue && (
        <p className="font-display text-xl md:text-2xl text-[var(--text-primary)] mb-2 [overflow-wrap:anywhere]">
          {item.venue}
        </p>
      )}
      {item.address && (
        <p className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-sm mx-auto mb-7 [overflow-wrap:anywhere]">
          {item.address}
        </p>
      )}

      {item.mapsUrl && (
        <a
          href={item.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
        >
          <MapPin size={13} aria-hidden="true" />
          Peta Lokasi
        </a>
      )}
    </article>
  );
}

function SignatureGuestExtraEvents({ calendarHref }: { calendarHref?: string }) {
  const { extraEvents, calendarHref: guestCalendarHref } = useGuestEvents();
  const effectiveCalendarHref = calendarHref ?? guestCalendarHref;

  return (
    <>
      {extraEvents.map((ev) => (
        <Fragment key={ev.id}>
          <span
            aria-hidden="true"
            className="block w-px h-14 md:h-20 bg-[var(--border)] mx-auto my-12 md:my-16"
          />
          <SignatureEventBlock
            item={{
              id: ev.id,
              title: ev.title,
              dateISO: ev.dateISO,
              dayName: ev.dayName,
              times: [{ label: "Waktu", value: ev.time }],
              venue: ev.venue,
              address: ev.address,
              mapsUrl: ev.mapsUrl,
            }}
          />
        </Fragment>
      ))}
      {effectiveCalendarHref && (
        <div className="mt-14 md:mt-16 text-center">
          <a href={effectiveCalendarHref} className="btn-editorial inline-flex items-center min-h-[44px]">
            Tambah ke Kalender
          </a>
        </div>
      )}
    </>
  );
}

export function SignatureEvents(props: TemplateEventDetailsProps) {
  const {
    renderMode,
    sectionLabel,
    layoutVariant,
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);

  return (
    <section
      id="events"
      data-kn-template-component="signature-events"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div
        className={`section-inner ${
          layoutVariant === "minimal" || layoutVariant === "cards"
            ? "max-w-4xl"
            : "max-w-2xl"
        }`}
      >
        <SectionHeader label={sectionLabel} />

        {resolvedItems.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-secondary)]">
            Jadwal acara akan segera ditambahkan.
          </p>
        ) : layoutVariant === "timeline" ? (
          <div className="relative pl-5 sm:pl-6 md:pl-8 border-l border-[var(--border)] space-y-8 sm:space-y-10 max-w-2xl mx-auto text-left">
            {resolvedItems.map((item) => {
              const { day, month, year, isValid } = splitEventDate(item.dateISO);
              const visibleTimes = item.times.filter((t) =>
                Boolean(t.label?.trim() || t.value?.trim())
              );
              return (
                <article
                  key={item.id}
                  className="relative border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-6 space-y-3 min-w-0"
                >
                  <span
                    className="absolute -left-[27px] sm:-left-[31px] md:-left-[39px] top-6 sm:top-7 h-3 w-3 rounded-full bg-[var(--accent)] ring-4 ring-[var(--bg-primary)]"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="eyebrow text-[var(--accent)] [overflow-wrap:anywhere]">
                      {item.title || "Acara"}
                    </p>
                    <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                      {isValid
                        ? `${item.dayName ? `${item.dayName}, ` : ""}${String(day).padStart(2, "0")} ${month} ${year}`
                        : "Tanggal belum diatur"}
                    </span>
                  </div>
                  {visibleTimes.length > 0 && (
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--text-primary)]">
                      {visibleTimes.map((t, idx) => (
                        <span key={`${t.label}-${idx}`} className="tabular-nums">
                          <strong className="font-medium">{t.label}:</strong> {t.value}
                        </span>
                      ))}
                    </div>
                  )}
                  {(item.venue || item.address) && (
                    <div className="pt-1 space-y-1">
                      {item.venue && (
                        <p className="font-display text-xl text-[var(--text-primary)] [overflow-wrap:anywhere]">
                          {item.venue}
                        </p>
                      )}
                      {item.address && (
                        <p className="text-sm text-[var(--text-secondary)] leading-relaxed [overflow-wrap:anywhere]">
                          {item.address}
                        </p>
                      )}
                    </div>
                  )}
                  {item.mapsUrl && (
                    <div className="pt-2">
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                      >
                        <MapPin size={13} aria-hidden="true" />
                        Peta Lokasi
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : layoutVariant === "minimal" ? (
          <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] max-w-4xl mx-auto">
            {resolvedItems.map((item) => {
              const { day, month, year, isValid } = splitEventDate(item.dateISO);
              const visibleTimes = item.times.filter((t) =>
                Boolean(t.label?.trim() || t.value?.trim())
              );
              return (
                <article
                  key={item.id}
                  data-kn-role="signature-event-minimal-row"
                  className="py-6 grid grid-cols-1 md:grid-cols-[150px_1fr_auto] gap-4 md:gap-5 items-start md:items-center text-left min-w-0"
                >
                  <div>
                    {isValid ? (
                      <>
                        {item.dayName && (
                          <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                            {item.dayName}
                          </p>
                        )}
                        <p className="font-display text-4xl text-[var(--text-primary)] leading-none tabular-nums mt-1">
                          {String(day).padStart(2, "0")}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                          {month} {year}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-[var(--text-tertiary)]">
                        Tanggal belum diatur
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <p className="eyebrow [overflow-wrap:anywhere]">{item.title || "Acara"}</p>
                    {item.venue && (
                      <p className="font-display text-xl text-[var(--text-primary)] [overflow-wrap:anywhere]">
                        {item.venue}
                      </p>
                    )}
                    {visibleTimes.length > 0 && (
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
                        {visibleTimes.map((t, idx) => (
                          <span key={`${t.label}-${idx}`}>
                            {t.label}: {t.value}
                          </span>
                        ))}
                      </div>
                    )}
                    {item.address && (
                      <p className="text-xs text-[var(--text-tertiary)] [overflow-wrap:anywhere]">
                        {item.address}
                      </p>
                    )}
                  </div>
                  {item.mapsUrl && (
                    <div className="shrink-0">
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-editorial inline-flex items-center gap-1.5 min-h-[44px]"
                      >
                        <MapPin size={13} aria-hidden="true" />
                        Peta Lokasi
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : layoutVariant === "cards" ? (
          <div
            data-kn-role="signature-events-grid"
            className={`grid gap-6 ${
              resolvedItems.length > 1 ? "md:grid-cols-2 max-w-4xl mx-auto" : "max-w-lg mx-auto"
            }`}
          >
            {resolvedItems.map((item) => (
              <SignatureEventBlock key={item.id} item={item} asCard />
            ))}
          </div>
        ) : (
          <div data-kn-role="signature-events-grid" className="space-y-0">
            {resolvedItems.map((item, idx) => (
              <Fragment key={item.id}>
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="block w-px h-14 md:h-20 bg-[var(--border)] mx-auto my-12 md:my-16"
                  />
                )}
                <SignatureEventBlock item={item} />
              </Fragment>
            ))}
          </div>
        )}

        {enableGuestExtraEvents ? (
          <SignatureGuestExtraEvents calendarHref={resolvedCalendarHref} />
        ) : resolvedCalendarHref ? (
          <div className="mt-14 md:mt-16 text-center">
            <a href={resolvedCalendarHref} className="btn-editorial inline-flex items-center min-h-[44px]">
              Tambah ke Kalender
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function SignatureCountdown(props: TemplateCountdownProps) {
  const { displayDate, pastMessage, time } = useCountdownTimer(props);

  return (
    <section
      id="countdown"
      data-kn-template-component="signature-countdown"
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner">
        <TemplateReveal personality="signature">
          {time === null ? (
            <div className="h-28 flex items-center justify-center">
              {displayDate && <p className="eyebrow">{displayDate}</p>}
            </div>
          ) : time.isUnset ? (
            <p className="text-center font-body text-sm text-[var(--text-secondary)]">
              Hitung mundur akan aktif setelah tanggal acara diatur.
            </p>
          ) : time.isPast ? (
            <p className="text-center font-display text-2xl md:text-3xl text-[var(--text-primary)] italic [overflow-wrap:anywhere]">
              {pastMessage}
            </p>
          ) : (
            <>
              <div
                className="flex flex-wrap justify-center items-start gap-x-4 min-[360px]:gap-x-7 sm:gap-x-0 sm:justify-between sm:max-w-xl md:max-w-2xl mx-auto"
                role="timer"
                aria-label="Hitung mundur menuju hari pernikahan"
              >
                {[
                  { value: time.days, label: "Hari" },
                  { value: time.hours, label: "Jam" },
                  { value: time.minutes, label: "Menit" },
                ].map((unit, idx) => (
                  <Fragment key={unit.label}>
                    {idx > 0 && (
                      <span
                        className="hidden sm:block w-px h-14 md:h-20 bg-[var(--border)] self-center shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <div className="flex flex-col items-center min-w-[64px] min-[360px]:min-w-[72px] sm:min-w-[88px] md:min-w-[100px]">
                      <span
                        data-kn-role="signature-countdown-value"
                        className="font-display text-[clamp(2.35rem,7vw,5rem)] text-[var(--text-primary)] tabular-nums leading-none tracking-tight"
                      >
                        {String(unit.value).padStart(2, "0")}
                      </span>
                      <span className="eyebrow mt-3 sm:mt-4 md:mt-5">{unit.label}</span>
                    </div>
                  </Fragment>
                ))}
              </div>
              {displayDate && (
                <p className="eyebrow text-center mt-10 sm:mt-12 md:mt-16 [overflow-wrap:anywhere]">
                  {displayDate}
                </p>
              )}
            </>
          )}
        </TemplateReveal>
      </div>
    </section>
  );
}

export function SignatureImageBreak({
  image = invitation.breather.image,
  caption = invitation.breather.caption,
  mediaStyle,
}: TemplateImageBreakProps) {
  if (!image?.trim()) return null;
  const { imgStyle, containerStyle, hasAspectOverride } = buildMediaStyleCss(mediaStyle);
  const unoptimized = shouldUseUnoptimizedImage(image);
  const blurUrl = unoptimized ? undefined : getBlurDataURL(image);

  return (
    <section
      data-kn-template-component="signature-image-break"
      className="bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div
        style={containerStyle}
        className={`relative w-full overflow-hidden bg-[var(--bg-secondary)] ${
          hasAspectOverride
            ? "max-h-[85vh]"
            : "aspect-[4/5] sm:aspect-[16/10] md:aspect-[21/9] max-h-[70vh]"
        }`}
      >
        <Image
          src={image}
          alt={caption ?? ""}
          fill
          unoptimized={unoptimized}
          style={imgStyle}
          className="object-cover object-top"
          sizes="100vw"
          placeholder={blurUrl ? "blur" : "empty"}
          blurDataURL={blurUrl}
        />
      </div>

      {caption && (
        <p className="text-center font-display italic text-base md:text-xl text-[var(--text-secondary)] leading-relaxed max-w-lg mx-auto px-6 py-10 md:py-14 [overflow-wrap:anywhere]">
          {caption}
        </p>
      )}
    </section>
  );
}
