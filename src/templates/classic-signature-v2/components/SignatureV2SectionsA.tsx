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
  MonogramCornerBracket,
  SignatureV2EngravedCorners,
  SignatureV2EngravedDivider,
  SignatureV2JasmineBranch,
  SignatureV2ScrollSpray,
  SignatureV2SectionHeader,
  SignatureV2WaxSeal,
} from "./SignatureV2Motifs";
import {
  SignatureV2CadenceCell,
  SignatureV2DossierSlide,
  SignatureV2PressReveal,
  SignatureV2SealSettle,
} from "./SignatureV2Motion";
import { GsapMonogramEngraving } from "./primitives/GsapMonogramEngraving";
import { CoutureSplitHeadline } from "./primitives/CoutureSplitHeadline";
import { AtelierMaskFrame } from "./primitives/AtelierMaskFrame";

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"] as const;

export function SignatureV2Quote(props: TemplateQuoteProps) {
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
      data-kn-template-component="signature-quote"
      className="cs2-surface-vellum-warm cs2-section relative overflow-x-clip border-y border-[#6e5329]/20"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#efe6d5]/84"
        opacityClass="opacity-22"
      />
      <div
        aria-hidden="true"
        className="cs2-edge-orn pointer-events-none hidden sm:block absolute -left-4 bottom-2 opacity-25"
      >
        <SignatureV2JasmineBranch className="w-28 md:w-36" />
      </div>
      <div
        aria-hidden="true"
        className="cs2-edge-orn pointer-events-none hidden sm:block absolute -right-4 top-4 opacity-25"
      >
        <SignatureV2ScrollSpray className="w-24 md:w-32" />
      </div>
      <div className="cs2-inner max-w-3xl relative z-[1] text-center space-y-6">
        <MonogramCornerBracket color="#6e5329" className="w-48 mx-auto" />

        {text?.trim() ? (
          <SignatureV2PressReveal from="bottom">
            <p
              dir={props.dir ?? "auto"}
              lang={props.lang}
              className="font-display text-xl sm:text-2xl lg:text-[1.75rem] leading-[1.6] text-[#151311] [overflow-wrap:anywhere]"
            >
              {text}
            </p>
          </SignatureV2PressReveal>
        ) : null}

        <SignatureV2EngravedDivider tone="ink" className="max-w-xs mx-auto" />

        {translation?.trim() ? (
          <SignatureV2DossierSlide side="up" delay={0.14}>
            <blockquote className="font-body italic text-base sm:text-lg leading-[1.82] text-[#4f4840] max-w-2xl mx-auto [overflow-wrap:anywhere]">
              &ldquo;{translation}&rdquo;
            </blockquote>
          </SignatureV2DossierSlide>
        ) : null}

        {reference?.trim() ? (
          <p className="cs2-eyebrow pt-1 [overflow-wrap:anywhere]">{reference}</p>
        ) : null}
      </div>
    </section>
  );
}

export function SignatureV2Couple(props: TemplateCoupleProps) {
  const { renderMode, isEditorMode, sectionLabel, layoutVariant, bride, groom } =
    useResolvedCouple(props);

  const brideInitial = (bride.displayName || bride.name || "B").trim().charAt(0).toUpperCase();
  const groomInitial = (groom.displayName || groom.name || "G").trim().charAt(0).toUpperCase();
  const pairMonogram = `${brideInitial}${groomInitial}`;
  const isPortraitStack = layoutVariant === "portrait";
  const isEditorialPair = layoutVariant === "editorial";

  const renderPersonDossier = (
    person: typeof bride,
    idx: number,
    initialChar: string,
    romanOrder: string
  ) => {
    const reversed = !isPortraitStack && !isEditorialPair && idx === 1;
    const mediaCss = buildMediaStyleCss(person.mediaStyle);
    const parentText = person.parents.length > 0 ? person.parents.join(" & ") : "";
    const hasPhoto = Boolean(person.photo?.trim());
    const unoptimized = shouldUseUnoptimizedImage(person.photo);
    const blurUrl = hasPhoto && !unoptimized ? getBlurDataURL(person.photo) : undefined;

    const frameMask =
      isPortraitStack
        ? idx === 0
          ? "oval-medallion"
          : "chamfer-oct"
        : idx === 0
          ? "tall-aperture"
          : "chamfer-oct";

    const portraitBlock = (
      <div
        className={`relative mx-auto w-full ${
          isPortraitStack ? "max-w-[270px] sm:max-w-[300px]" : "max-w-[290px] sm:max-w-[330px]"
        } ${reversed ? "md:order-2" : "md:order-1"}`}
      >
        <SignatureV2DossierSlide side={idx === 0 ? "left" : "right"} delay={idx * 0.1}>
          <div
            className={`relative p-2.5 sm:p-3 border border-[#6e5329]/30 bg-[#fcf8f0] shadow-[0_22px_52px_-32px_rgba(21,19,17,0.3)] ${
              mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
            }`}
            style={
              mediaCss.hasAspectOverride
                ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
                : undefined
            }
          >
            <SignatureV2EngravedCorners
              tone="champagne"
              insetClassName="inset-1"
              sizeClassName="w-5 h-5"
            />
            <AtelierMaskFrame
              maskShape={frameMask}
              interactiveSheen
              disableMotion={isEditorMode}
              className="w-full h-full bg-[#e5dac5]"
            >
              <div
                className="relative w-full h-full overflow-hidden"
                style={{ ...mediaCss.containerStyle, aspectRatio: undefined }}
              >
                {hasPhoto ? (
                  <Image
                    src={person.photo}
                    alt={person.displayName}
                    fill
                    unoptimized={unoptimized}
                    style={mediaCss.imgStyle}
                    className="object-cover object-top cs2-image-filter"
                    sizes="(max-width: 768px) 84vw, 330px"
                    placeholder={blurUrl ? "blur" : "empty"}
                    blurDataURL={blurUrl}
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 cs2-surface-vellum-warm px-4 text-center">
                    <span className="font-display text-6xl text-[#6e5329]">
                      {initialChar}
                    </span>
                    <span className="cs2-eyebrow text-[10px]">Monogram Portrait</span>
                  </div>
                )}
              </div>
            </AtelierMaskFrame>
          </div>
        </SignatureV2DossierSlide>
        <SignatureV2SealSettle
          delay={0.22 + idx * 0.1}
          tilt={idx === 0 ? -7 : 7}
          className={`pointer-events-none absolute -bottom-5 ${
            idx === 0 ? "-left-5" : "-right-5"
          } z-10 opacity-75`}
        >
          {idx === 0 ? (
            <SignatureV2JasmineBranch className="w-16 sm:w-20" />
          ) : (
            <SignatureV2ScrollSpray className="w-16 sm:w-20" />
          )}
        </SignatureV2SealSettle>
      </div>
    );

    const textBlock = (
      <div
        className={`relative min-w-0 space-y-3.5 ${
          isPortraitStack
            ? "text-center max-w-lg mx-auto"
            : isEditorialPair
              ? "text-center sm:text-left"
              : reversed
                ? "md:order-1 md:text-right text-center"
                : "md:order-2 md:text-left text-center"
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none select-none block font-display text-[4.5rem] sm:text-[5.5rem] leading-[0.8] text-[#8b6b38]/14 ${
            isPortraitStack
              ? "mx-auto"
              : isEditorialPair
                ? ""
                : reversed
                  ? "md:ml-auto"
                  : ""
          }`}
        >
          {initialChar}
        </span>

        <p className="cs2-eyebrow">
          {romanOrder} · {person.roleLabel}
        </p>

        <h3
          data-kn-role="signature-couple-name"
          className="font-display text-[clamp(1.95rem,4.4vw,3rem)] leading-[1.08] text-[#151311] tracking-[-0.025em] [overflow-wrap:anywhere]"
        >
          {person.displayName}
        </h3>

        {person.fullName && person.fullName !== person.displayName ? (
          <p className="font-body italic text-sm sm:text-base text-[#585046] [overflow-wrap:anywhere]">
            {person.fullName}
          </p>
        ) : null}

        <div
          className={`w-14 h-px bg-[#6e5329]/55 my-3 ${
            isPortraitStack
              ? "mx-auto"
              : isEditorialPair
                ? "mx-auto sm:mx-0"
                : reversed
                  ? "mx-auto md:ml-auto md:mr-0"
                  : "mx-auto md:mx-0"
          }`}
        />

        {parentText ? (
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.22em] font-body text-[#6e5329]">
              {person.parentLabel}
            </p>
            <p className="font-body text-sm sm:text-base text-[#4f4840] leading-relaxed [overflow-wrap:anywhere]">
              {parentText}
            </p>
          </div>
        ) : null}

        {person.instagram ? (
          <div
            className={`pt-1 flex ${
              isPortraitStack
                ? "justify-center"
                : isEditorialPair
                  ? "justify-center sm:justify-start"
                  : reversed
                    ? "justify-center md:justify-end"
                    : "justify-center md:justify-start"
            }`}
          >
            <a
              href={person.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="cs2-btn-outline"
              aria-label={`Instagram ${person.displayName}`}
            >
              Instagram
            </a>
          </div>
        ) : null}
      </div>
    );

    if (isPortraitStack) {
      return (
        <article key={person.roleLabel} className="space-y-6">
          {portraitBlock}
          {textBlock}
        </article>
      );
    }

    if (isEditorialPair) {
      const darkStyle = idx === 1;
      return (
        <article
          key={person.roleLabel}
          data-kn-role="signature-couple-editorial-card"
          className={`p-6 sm:p-8 border ${
            darkStyle
              ? "cs2-surface-ink border-[#d2b47c]/40 text-[#f7f1e6]"
              : "cs2-plate-card"
          }`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)] gap-6 items-center">
            <div className="mx-auto sm:mx-0 w-44">
              <AtelierMaskFrame
                maskShape="chamfer-oct"
                disableMotion={isEditorMode}
                className="w-full aspect-[3/4] border border-[#8b6b38]/40 bg-[#e5dac5]"
              >
                <div
                  className="relative w-full h-full overflow-hidden"
                  style={mediaCss.containerStyle}
                >
                  {hasPhoto ? (
                    <Image
                      src={person.photo}
                      alt={person.displayName}
                      fill
                      unoptimized={unoptimized}
                      style={mediaCss.imgStyle}
                      className="object-cover object-top cs2-image-filter"
                      sizes="190px"
                      placeholder={blurUrl ? "blur" : "empty"}
                      blurDataURL={blurUrl}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#efe6d5]">
                      <span className="font-display text-5xl text-[#6e5329]">
                        {initialChar}
                      </span>
                    </div>
                  )}
                </div>
              </AtelierMaskFrame>
            </div>

            <div className="text-center sm:text-left min-w-0 space-y-2.5">
              <p className={darkStyle ? "cs2-eyebrow-dark" : "cs2-eyebrow"}>
                {romanOrder} · {person.roleLabel}
              </p>
              <h3
                data-kn-role="signature-couple-name"
                className={`font-display text-3xl sm:text-[2.2rem] leading-[1.08] [overflow-wrap:anywhere] ${
                  darkStyle ? "text-[#f7f1e6]" : "text-[#151311]"
                }`}
              >
                {person.displayName}
              </h3>
              {person.fullName && person.fullName !== person.displayName ? (
                <p
                  className={`font-body italic text-sm [overflow-wrap:anywhere] ${
                    darkStyle ? "text-[#d5cab7]" : "text-[#585046]"
                  }`}
                >
                  {person.fullName}
                </p>
              ) : null}
              {parentText ? (
                <p
                  className={`font-body text-sm pt-1 [overflow-wrap:anywhere] ${
                    darkStyle ? "text-[#e5dccb]" : "text-[#4f4840]"
                  }`}
                >
                  <span
                    className={`block text-[11px] uppercase tracking-[0.2em] mb-0.5 ${
                      darkStyle ? "text-[#d2b47c]" : "text-[#6e5329]"
                    }`}
                  >
                    {person.parentLabel}
                  </span>
                  {parentText}
                </p>
              ) : null}
              {person.instagram ? (
                <div className="pt-2">
                  <a
                    href={person.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={
                      darkStyle
                        ? "inline-flex items-center min-h-[44px] px-4 border border-[#d2b47c]/55 text-[#f7f1e6] text-xs uppercase tracking-[0.2em] hover:bg-[#d2b47c] hover:text-[#151311] transition-colors"
                        : "cs2-btn-outline"
                    }
                    aria-label={`Instagram ${person.displayName}`}
                  >
                    Instagram
                  </a>
                </div>
              ) : null}
            </div>
          </div>
        </article>
      );
    }

    return (
      <article
        key={person.roleLabel}
        className={`cs2-dossier-row ${reversed ? "cs2-dossier-row-reverse" : ""}`}
      >
        {portraitBlock}
        {textBlock}
      </article>
    );
  };

  return (
    <section
      id="couple"
      data-kn-template-component="signature-couple"
      data-kn-render-mode={renderMode}
      className="cs2-surface-vellum cs2-section relative overflow-x-clip"
    >
      <div className="cs2-inner max-w-5xl">
        <SignatureV2SectionHeader
          chapterCode="Dossier"
          eyebrow="Mempelai Berbahagia"
          title={sectionLabel && sectionLabel !== "Couple" ? sectionLabel : "Kedua Mempelai"}
          subtitle="Pertemuan dua nama yang disatukan dalam satu meterai janji."
        />

        <div
          data-kn-role="signature-couple-grid"
          data-kn-variant={layoutVariant ?? "side-by-side"}
          className={
            isPortraitStack
              ? "max-w-xl mx-auto grid grid-cols-1 gap-12"
              : isEditorialPair
                ? "grid grid-cols-1 gap-7"
                : "space-y-10 sm:space-y-12"
          }
        >
          {renderPersonDossier(bride, 0, brideInitial, "I")}

          {!isPortraitStack && !isEditorialPair ? (
            <>
              <div
                data-kn-role="signature-couple-divider"
                className="hidden md:flex items-center justify-center gap-6 py-2"
              >
                <span className="flex-1 h-px bg-[#6e5329]/25" />
                <GsapMonogramEngraving
                  monogram={pairMonogram}
                  brideHeading={bride.displayName}
                  groomHeading={groom.displayName}
                  tone="ink-on-ivory"
                  size="sm"
                  triggerOnScroll={!isEditorMode}
                  disableMotion={isEditorMode}
                />
                <span className="flex-1 h-px bg-[#6e5329]/25" />
              </div>

              <div
                data-kn-role="signature-couple-divider-mobile"
                className="flex md:hidden items-center justify-center py-1"
              >
                <SignatureV2EngravedDivider
                  tone="champagne"
                  label={
                    <span className="font-display italic text-lg text-[#6e5329]">
                      {brideInitial} &amp; {groomInitial}
                    </span>
                  }
                />
              </div>
            </>
          ) : null}

          {renderPersonDossier(groom, 1, groomInitial, "II")}
        </div>
      </div>
    </section>
  );
}

export function SignatureV2Countdown(props: TemplateCountdownProps) {
  const { renderMode, isEditorMode, displayDate, pastMessage, time } =
    useCountdownTimer(props);

  const units =
    time && !time.isPast && !time.isUnset
      ? [
          { value: String(time.days).padStart(2, "0"), label: "Hari" },
          { value: String(time.hours).padStart(2, "0"), label: "Jam" },
          { value: String(time.minutes).padStart(2, "0"), label: "Menit" },
          { value: String(time.seconds).padStart(2, "0"), label: "Detik" },
        ]
      : [
          { value: "00", label: "Hari" },
          { value: "00", label: "Jam" },
          { value: "00", label: "Menit" },
          { value: "00", label: "Detik" },
        ];

  return (
    <section
      id="countdown"
      data-kn-render-mode={renderMode}
      data-kn-template-component="signature-countdown"
      className="cs2-surface-ink cs2-section relative overflow-x-clip border-y border-[#d2b47c]/25"
    >
      <div className="cs2-inner max-w-5xl">
        <div className="border border-[#d2b47c]/40 p-6 sm:p-9 lg:p-11 grid grid-cols-1 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] gap-8 items-center">
          <div className="space-y-2.5 text-center lg:text-left lg:border-r lg:border-[#d2b47c]/25 lg:pr-8">
            <p className="cs2-eyebrow-dark">Penanda Waktu</p>
            <CoutureSplitHeadline
              as="h2"
              splitBy="words,lines"
              mode="transform-only"
              triggerOnScroll={!isEditorMode}
              disableMotion={isEditorMode}
              className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] leading-[1.15] text-[#f7f1e6] [overflow-wrap:anywhere]"
            >
              {displayDate || "Hari Bahagia Kami"}
            </CoutureSplitHeadline>
            <p className="font-body italic text-sm text-[#cbbda4]">
              {time?.isPast
                ? pastMessage
                : time?.isUnset
                  ? "Tanggal perayaan akan segera diumumkan."
                  : "Menuju hari persandingan & akad suci kami."}
            </p>
          </div>

          {time?.isPast ? (
            <p className="font-display text-2xl text-[#d2b47c] text-center py-4">
              {pastMessage}
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#d2b47c]/25">
              {units.map((unit, idx) => (
                <SignatureV2CadenceCell
                  key={unit.label}
                  delay={0.06 + idx * 0.07}
                  className="px-3 py-3 text-center space-y-1.5"
                >
                  <span className="block font-display text-[clamp(2.25rem,4.5vw,3.35rem)] leading-none text-[#f7f1e6] cs2-tabular">
                    {unit.value}
                  </span>
                  <span className="block text-[10px] uppercase tracking-[0.26em] text-[#d2b47c] font-body">
                    {unit.label}
                  </span>
                </SignatureV2CadenceCell>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function SignatureV2Events(props: TemplateEventDetailsProps) {
  const {
    renderMode,
    sectionLabel,
    layoutVariant,
    resolvedItems,
    enableGuestExtraEvents,
    resolvedCalendarHref,
  } = useResolvedEvents(props);
  const { extraEvents } = useGuestEvents();
  const visibleExtraEvents: TemplateEventDetailsItem[] = enableGuestExtraEvents
    ? extraEvents.map((ev) => ({
        id: ev.id,
        title: ev.title,
        dateISO: ev.dateISO,
        dayName: ev.dayName,
        times: ev.time ? [{ label: "Waktu", value: ev.time }] : [],
        venue: ev.venue,
        address: ev.address,
        mapsUrl: ev.mapsUrl,
      }))
    : [];
  const allEvents = [...resolvedItems, ...visibleExtraEvents];
  const resolvedLayout = layoutVariant ?? "cards";

  return (
    <section
      id="events"
      data-kn-render-mode={renderMode}
      data-kn-template-component="signature-events"
      className="cs2-surface-ink cs2-section relative overflow-x-clip"
    >
      <div className="cs2-inner max-w-5xl">
        <SignatureV2SectionHeader
          tone="dark"
          chapterCode="Ordo Diei"
          eyebrow="Susunan Acara Resmi"
          title={sectionLabel && sectionLabel !== "Acara" ? sectionLabel : "Program Perayaan"}
          subtitle="Lembar urutan prosesi akad, ramah tamah, dan resepsi."
        />

        {allEvents.length === 0 ? (
          <p className="text-center font-body italic text-[#d5cab7] py-6">
            Jadwal prosesi sedang dipersiapkan.
          </p>
        ) : resolvedLayout === "timeline" ? (
          <div
            data-kn-events-layout="timeline"
            className="relative max-w-3xl mx-auto pl-6 sm:pl-9 border-l border-[#d2b47c]/35 space-y-10"
          >
            {allEvents.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              const actRoman = ROMAN_NUMERALS[idx] ?? String(idx + 1);
              return (
                <article key={ev.id} className="relative space-y-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[30px] sm:-left-[42px] top-1.5 w-3 h-3 rotate-45 bg-[#151311] border border-[#d2b47c]"
                  />
                  <p className="cs2-eyebrow-dark cs2-tabular">
                    Babak {actRoman} · {ev.dayName}, {split.day} {split.month} {split.year}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl text-[#f7f1e6] [overflow-wrap:anywhere]">
                    {ev.title}
                  </h3>
                  <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-[#e5dccb]">
                    {ev.times.map((t, ti) => (
                      <span key={`${t.label}-${ti}`} className="cs2-tabular">
                        <span className="text-[#d2b47c] mr-1.5">{t.label}:</span>
                        {t.value}
                      </span>
                    ))}
                  </div>
                  <p className="font-body font-medium text-[#f7f1e6] pt-1 [overflow-wrap:anywhere]">
                    {ev.venue}
                  </p>
                  {ev.address ? (
                    <p className="font-body text-sm text-[#c7bba6] whitespace-pre-line [overflow-wrap:anywhere]">
                      {ev.address}
                    </p>
                  ) : null}
                  {ev.mapsUrl ? (
                    <div className="pt-2">
                      <a
                        href={ev.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-[#d2b47c]/55 text-[#d2b47c] text-xs uppercase tracking-[0.2em] hover:bg-[#d2b47c] hover:text-[#151311] transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        Petunjuk Arah
                      </a>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : resolvedLayout === "minimal" ? (
          <div
            data-kn-events-layout="minimal"
            className="max-w-3xl mx-auto cs2-surface-vellum p-6 sm:p-10 border border-[#d2b47c]/55 text-[#151311] divide-y divide-[#6e5329]/25"
          >
            {allEvents.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              const actRoman = ROMAN_NUMERALS[idx] ?? String(idx + 1);
              return (
                <article
                  key={ev.id}
                  className="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-3 min-w-0"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="cs2-eyebrow cs2-tabular">
                      Act {actRoman} · {ev.dayName}, {split.day} {split.month} {split.year}
                    </p>
                    <h3 className="font-display text-2xl text-[#151311] [overflow-wrap:anywhere]">
                      {ev.title}
                    </h3>
                    <p className="font-body text-sm text-[#4f4840] [overflow-wrap:anywhere]">
                      {ev.venue}
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0 space-y-1">
                    {ev.times.map((t, ti) => (
                      <p key={`${t.label}-${ti}`} className="font-body text-sm text-[#151311] cs2-tabular">
                        {t.value}
                      </p>
                    ))}
                    {ev.mapsUrl ? (
                      <a
                        href={ev.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-[44px] text-xs uppercase tracking-[0.18em] text-[#6e5329] underline underline-offset-4 hover:text-[#151311]"
                      >
                        Peta Lokasi
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          // Default "cards" — Engraved Folding Programme Ledger
          <div data-kn-events-layout="cards" className="divide-y-0">
            {allEvents.map((ev, idx) => {
              const split = splitEventDate(ev.dateISO);
              const actRoman = ROMAN_NUMERALS[idx] ?? String(idx + 1);
              return (
                <SignatureV2DossierSlide
                  key={ev.id}
                  side={idx % 2 === 0 ? "left" : "right"}
                  delay={idx * 0.08}
                >
                  <article className="cs2-programme-row relative">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <SignatureV2WaxSeal className="w-5 h-5 shrink-0" />
                        <p className="cs2-eyebrow-dark">Babak {actRoman}</p>
                      </div>
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-display text-4xl sm:text-5xl text-[#f7f1e6] leading-none cs2-tabular">
                          {split.day}
                        </span>
                        <div className="text-xs uppercase tracking-[0.2em] text-[#d2b47c] font-body leading-snug">
                          <span className="block">{ev.dayName}</span>
                          <span className="block text-[#cbbda4]">
                            {split.month} {split.year}
                          </span>
                        </div>
                      </div>
                    </div>

                  <div className="space-y-3 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl sm:text-[2rem] leading-[1.12] text-[#f7f1e6] [overflow-wrap:anywhere]">
                        {ev.title}
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1.5 border-l border-[#d2b47c]/35 pl-3.5">
                        {ev.times.map((t, ti) => (
                          <div key={`${t.label}-${ti}`} className="text-sm font-body cs2-tabular">
                            <span className="text-[11px] uppercase tracking-[0.18em] text-[#d2b47c] mr-2">
                              {t.label}
                            </span>
                            <span className="text-[#f7f1e6]">{t.value}</span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <p className="font-body font-medium text-base text-[#f7f1e6] [overflow-wrap:anywhere]">
                          {ev.venue}
                        </p>
                        {ev.address ? (
                          <p className="font-body text-sm text-[#c7bba6] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">
                            {ev.address}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {ev.mapsUrl ? (
                      <div className="pt-2">
                        <a
                          href={ev.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-[#d2b47c]/55 text-[#d2b47c] text-xs uppercase tracking-[0.2em] hover:bg-[#d2b47c] hover:text-[#151311] transition-colors"
                        >
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                          Buka Peta Lokasi
                        </a>
                      </div>
                    ) : null}
                  </div>
                  </article>
                </SignatureV2DossierSlide>
              );
            })}
          </div>
        )}

        {resolvedCalendarHref ? (
          <div className="mt-10 flex justify-center">
            <a
              href={resolvedCalendarHref}
              className="inline-flex items-center gap-2 min-h-[44px] px-6 border border-[#d2b47c]/65 text-[#f7f1e6] text-xs uppercase tracking-[0.22em] hover:bg-[#d2b47c] hover:text-[#151311] transition-colors"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              Tambahkan ke Kalender
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function SignatureV2ImageBreak(props: TemplateImageBreakProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const imageSrc = props.image?.trim() || "";
  if (!imageSrc) {
    if (!isEditorMode) return null;
    return (
      <section
        id="image-break"
        data-kn-render-mode={renderMode}
        data-kn-template-component="signature-image-break"
        className="cs2-surface-vellum-warm cs2-section py-10 text-center"
      >
        <p className="cs2-eyebrow text-[10px]">Pemisah Foto · Belum ada foto dipilih</p>
      </section>
    );
  }
  const unoptimized = shouldUseUnoptimizedImage(imageSrc);
  const blurUrl = !unoptimized ? getBlurDataURL(imageSrc) : undefined;
  const mediaCss = buildMediaStyleCss(props.mediaStyle);
  const caption = props.caption ?? "";

  return (
    <section
      id="image-break"
      data-kn-render-mode={renderMode}
      data-kn-template-component="signature-image-break"
      className="cs2-surface-vellum-warm cs2-section relative overflow-x-clip"
    >
      <div className="cs2-inner max-w-4xl">
        <div className="cs2-plate-card p-3 sm:p-5">
          <AtelierMaskFrame
            maskShape="chamfer-oct"
            interactiveSheen
            disableMotion={isEditorMode}
            className={`relative w-full bg-[#e5dac5] ${
              mediaCss.hasAspectOverride ? "" : "aspect-[16/10]"
            }`}
          >
            <div
              className="relative w-full h-full overflow-hidden"
              style={
                mediaCss.hasAspectOverride
                  ? { ...mediaCss.containerStyle, aspectRatio: mediaCss.containerStyle.aspectRatio }
                  : mediaCss.containerStyle
              }
            >
              <Image
                src={imageSrc}
                alt={caption || "Keepsake engraving plate"}
                fill
                unoptimized={unoptimized}
                style={mediaCss.imgStyle}
                className="object-cover object-center cs2-image-filter"
                sizes="(max-width: 768px) 95vw, 900px"
                placeholder={blurUrl ? "blur" : "empty"}
                blurDataURL={blurUrl}
              />
            </div>
          </AtelierMaskFrame>

          {caption?.trim() ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="cs2-eyebrow text-[10px]">Planche · Souvenir</span>
              <p className="font-body italic text-sm text-[#4f4840] [overflow-wrap:anywhere]">
                {caption}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
