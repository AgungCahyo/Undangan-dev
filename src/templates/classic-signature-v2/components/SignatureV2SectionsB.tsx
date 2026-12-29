"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Pin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { formatEventDate } from "@/src/lib/event-date";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import type {
  TemplateClosingProps,
  TemplateDigitalGiftProps,
  TemplateGalleryProps,
  TemplateRSVPProps,
  TemplateStoryProps,
  TemplateWishesProps,
} from "@/src/templates/shared/contracts";
import {
  WISH_MESSAGE_MAX,
  WISH_NAME_MAX,
  TemplateGalleryCarousel,
  TemplateGalleryLightbox,
  formatWishDate,
  resolveGalleryAspectClass,
  shouldUseUnoptimizedImage,
  useAutoScrollingWishTrack,
  useDigitalGiftController,
  useGalleryLightbox,
  useRsvpController,
  useWishesController,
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
  SignatureV2DossierSlide,
  SignatureV2PressReveal,
  SignatureV2SealSettle,
} from "./SignatureV2Motion";
import { GsapMonogramEngraving } from "./primitives/GsapMonogramEngraving";
import { CoutureSplitHeadline } from "./primitives/CoutureSplitHeadline";
import { AtelierMaskFrame } from "./primitives/AtelierMaskFrame";
import { AnimateCopyBadgeButton, AnimatePlateButton } from "./primitives/AnimatePlateButton";

const STORY_ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"] as const;

const LOOKBOOK_SPANS = [
  "col-span-2 lg:col-span-7 lg:row-span-2 aspect-[4/5] lg:aspect-auto lg:min-h-[470px]",
  "col-span-1 lg:col-span-5 aspect-square lg:aspect-auto lg:min-h-[224px]",
  "col-span-1 lg:col-span-5 aspect-[4/5] lg:aspect-auto lg:min-h-[224px]",
  "col-span-1 lg:col-span-4 aspect-[4/5] lg:aspect-auto lg:min-h-[250px]",
  "col-span-1 lg:col-span-4 aspect-square lg:aspect-auto lg:min-h-[250px]",
  "col-span-2 lg:col-span-4 aspect-[16/10] lg:aspect-auto lg:min-h-[250px]",
];

export function SignatureV2Story({
  sectionLabel = "Kisah Kami",
  subtitle = "Kronik perjalanan hati dalam rangkaian bab yang membawa kami ke ikatan suci.",
  layoutVariant,
  backdropImage = invitation.storyImage.image,
  backdropPosition = "center 25%",
  items = invitation.story,
}: TemplateStoryProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const resolvedLayout = layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-render-mode={renderMode}
      data-kn-template-component="signature-story"
      className="cs2-surface-vellum cs2-section relative overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={backdropImage}
        position={backdropPosition}
        overlayClass="bg-[#f7f1e6]/86"
        opacityClass="opacity-16"
      />
      <div className="cs2-inner max-w-4xl relative z-[1]">
        <SignatureV2SectionHeader
          chapterCode="Chronique"
          eyebrow="Jejak Langkah"
          title={sectionLabel && sectionLabel !== "Story" ? sectionLabel : "Kisah Kami"}
          subtitle={subtitle}
        />

        {items.length === 0 ? (
          <div className="cs2-plate-card p-8 text-center">
            <p className="font-body italic text-[#685f54]">
              Cerita perjalanan kami akan segera ditambahkan.
            </p>
          </div>
        ) : resolvedLayout === "timeline" ? (
          <div
            data-kn-story-layout="timeline"
            className="relative pl-6 sm:pl-10 border-l border-[#6e5329]/35 space-y-9 max-w-2xl mx-auto"
          >
            {items.map((item, idx) => {
              const roman = STORY_ROMAN[idx] ?? String(idx + 1);
              return (
                <article key={item.id ?? `${item.title}-${idx}`} className="relative space-y-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[30px] sm:-left-[46px] top-1.5 w-3 h-3 rotate-45 border border-[#6e5329] bg-[#f7f1e6]"
                  />
                  <p className="cs2-eyebrow cs2-tabular">
                    Bab {roman}
                    {item.date ? ` · ${item.date}` : ""}
                  </p>
                  <h3 className="font-display text-2xl sm:text-[1.85rem] text-[#151311] [overflow-wrap:anywhere]">
                    {item.title || "Momen"}
                  </h3>
                  {item.description ? (
                    <p className="font-body text-sm sm:text-base text-[#4f4840] leading-[1.8] [overflow-wrap:anywhere]">
                      {item.description}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : resolvedLayout === "stacked" ? (
          <div
            data-kn-story-layout="stacked"
            className="max-w-2xl mx-auto divide-y divide-[#6e5329]/25 border-y border-[#6e5329]/25"
          >
            {items.map((item, idx) => {
              const roman = STORY_ROMAN[idx] ?? String(idx + 1);
              return (
                <article
                  key={item.id ?? `${item.title}-${idx}`}
                  className="py-8 text-center space-y-2.5 min-w-0"
                >
                  <p className="cs2-eyebrow cs2-tabular">
                    Bab {roman}
                    {item.date ? ` · ${item.date}` : ""}
                  </p>
                  <h3 className="font-display text-2xl sm:text-[1.9rem] text-[#151311] [overflow-wrap:anywhere]">
                    {item.title || "Momen"}
                  </h3>
                  {item.description ? (
                    <p className="font-body text-sm sm:text-base text-[#4f4840] leading-[1.8] max-w-xl mx-auto [overflow-wrap:anywhere]">
                      {item.description}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div data-kn-story-layout="alternating" className="space-y-8">
            {items.map((item, idx) => {
              const roman = STORY_ROMAN[idx] ?? String(idx + 1);
              const alignRight = idx % 2 === 1;
              return (
                <SignatureV2DossierSlide
                  key={item.id ?? `${item.title}-${idx}`}
                  side={alignRight ? "right" : "left"}
                  delay={Math.min(idx * 0.08, 0.24)}
                >
                  <article
                    data-kn-role="signature-story-item"
                    className={`cs2-plate-card p-6 sm:p-8 lg:p-10 max-w-2xl ${
                      alignRight ? "md:ml-auto md:text-right" : ""
                    }`}
                  >
                    <div
                      className={`flex items-center gap-3 mb-3 ${
                        alignRight ? "md:justify-end" : ""
                      }`}
                    >
                      <span className="font-display italic text-base text-[#6e5329]">
                        Bab {roman}
                      </span>
                      <span aria-hidden="true" className="w-6 h-px bg-[#6e5329]/45" />
                      {item.date ? (
                        <time className="cs2-eyebrow cs2-tabular">{item.date}</time>
                      ) : null}
                    </div>
                    <h3 className="font-display text-2xl sm:text-[2rem] leading-[1.12] text-[#151311] mb-3 [overflow-wrap:anywhere]">
                      {item.title || "Momen"}
                    </h3>
                    <div
                      data-kn-role="signature-story-bar"
                      className={`w-10 h-px bg-[#6e5329]/55 mb-4 ${
                        alignRight ? "md:ml-auto" : ""
                      }`}
                    />
                    {item.description ? (
                      <p className="font-body text-sm sm:text-base text-[#4f4840] leading-[1.82] [overflow-wrap:anywhere]">
                        {item.description}
                      </p>
                    ) : null}
                  </article>
                </SignatureV2DossierSlide>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function SignatureV2Gallery(props: TemplateGalleryProps) {
  const {
    renderMode,
    isEditorMode,
    sectionLabel,
    layoutVariant = "grid",
    gallery,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  } = useGalleryLightbox(props);

  return (
    <section
      id="gallery"
      data-kn-render-mode={renderMode}
      data-kn-template-component="signature-gallery"
      className="cs2-surface-vellum-warm cs2-section relative overflow-x-clip border-y border-[#6e5329]/20"
    >
      <div className="cs2-inner max-w-6xl">
        <SignatureV2SectionHeader
          chapterCode="Lookbook"
          eyebrow="Potret & Dokumentasi"
          title={sectionLabel && sectionLabel !== "Galeri" ? sectionLabel : "Galeri Momen"}
          subtitle="Kurasi potret berbingkai passe-partout dalam edisi klasik hitam-gading."
        />

        {gallery.length === 0 ? (
          <div className="cs2-plate-card p-8 text-center max-w-xl mx-auto">
            <p className="font-body italic text-sm text-[#685f54]">
              Galeri foto akan segera ditambahkan.
            </p>
          </div>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            wrapperClassName="max-w-4xl mx-auto space-y-4"
            frameClassName="p-2.5 sm:p-3 bg-[#fcf8f0] border border-[#6e5329]/30 shadow-[0_20px_50px_-30px_rgba(21,19,17,0.3)]"
            imageClassName="object-cover object-top cs2-image-filter"
            arrowClassName="bg-[#151311]/90 border border-[#d2b47c]/55 text-[#f7f1e6] hover:bg-[#d2b47c] hover:text-[#151311]"
            activeThumbClassName="border-[#151311] ring-1 ring-[#151311] opacity-100"
            inactiveThumbClassName="border-[#6e5329]/30 opacity-60 hover:opacity-100"
            counterClassName="cs2-eyebrow cs2-tabular shrink-0"
          />
        ) : layoutVariant === "masonry" ? (
          <div
            data-kn-role="signature-gallery-masonry"
            className="columns-2 md:columns-3 gap-4 sm:gap-5 space-y-4 sm:space-y-5"
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const src = photo.src?.trim() || "";
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blurUrl = !src || unoptimized ? undefined : getBlurDataURL(src);
              return (
                <button
                  key={`${String(photo.id)}-${index}`}
                  type="button"
                  disabled={!src}
                  onClick={() => src && setSelectedIndex(index)}
                  aria-label={`Open ${photo.alt || "foto galeri"}`}
                  className="group relative block w-full break-inside-avoid bg-[#fcf8f0] border border-[#6e5329]/28 p-2 sm:p-2.5 text-left cursor-pointer"
                >
                  <AtelierMaskFrame
                    maskShape={index % 2 === 0 ? "chamfer-oct" : "rect-passepartout"}
                    disableMotion={isEditorMode}
                    className={`relative w-full bg-[#e5dac5] ${
                      mediaCss.hasAspectOverride
                        ? ""
                        : resolveGalleryAspectClass(photo.aspect, "aspect-[3/4]")
                    }`}
                  >
                    <div
                      className="relative w-full h-full overflow-hidden"
                      style={mediaCss.containerStyle}
                    >
                      {src ? (
                        <Image
                          src={src}
                          alt={photo.alt || "Foto galeri"}
                          fill
                          unoptimized={unoptimized}
                          style={mediaCss.imgStyle}
                          className="object-cover object-top cs2-image-filter transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                          sizes="(max-width: 768px) 48vw, 32vw"
                          placeholder={blurUrl ? "blur" : "empty"}
                          blurDataURL={blurUrl}
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center px-3 text-center">
                          <span className="font-body text-xs text-[#685f54]">
                            Foto belum diunggah
                          </span>
                        </div>
                      )}
                    </div>
                  </AtelierMaskFrame>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            data-kn-role="signature-gallery-grid"
            data-kn-count={gallery.length}
            className={
              gallery.length === 1
                ? "max-w-lg mx-auto grid grid-cols-1 gap-5"
                : gallery.length === 2
                  ? "max-w-4xl mx-auto grid grid-cols-2 gap-4 sm:gap-6"
                  : "grid grid-cols-2 md:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 auto-rows-min"
            }
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const src = photo.src?.trim() || "";
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blurUrl = !src || unoptimized ? undefined : getBlurDataURL(src);
              const isHeroItem = gallery.length >= 3 && index === 0;
              const spanClass =
                gallery.length <= 2
                  ? resolveGalleryAspectClass(photo.aspect, "aspect-[4/3]")
                  : LOOKBOOK_SPANS[index % LOOKBOOK_SPANS.length];

              return (
                <button
                  key={`${String(photo.id)}-${index}`}
                  type="button"
                  data-kn-hero={isHeroItem ? "true" : undefined}
                  disabled={!src}
                  onClick={() => src && setSelectedIndex(index)}
                  aria-label={`Open ${photo.alt || "foto galeri"}`}
                  className={`group relative flex flex-col bg-[#fcf8f0] border border-[#6e5329]/28 p-2 sm:p-2.5 lg:p-3 shadow-[0_18px_42px_-28px_rgba(21,19,17,0.28)] cursor-pointer w-full ${spanClass}`}
                  style={mediaCss.containerStyle}
                >
                  <AtelierMaskFrame
                    maskShape={isHeroItem ? "tall-aperture" : index % 2 === 1 ? "chamfer-oct" : "rect-passepartout"}
                    interactiveSheen={isHeroItem}
                    disableMotion={isEditorMode}
                    className="relative flex-1 w-full bg-[#e5dac5]"
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt={photo.alt || "Foto galeri"}
                        fill
                        unoptimized={unoptimized}
                        style={mediaCss.imgStyle}
                        className="object-cover object-top cs2-image-filter transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        sizes={
                          isHeroItem
                            ? "(max-width: 1024px) 100vw, 55vw"
                            : "(max-width: 1024px) 50vw, 33vw"
                        }
                        placeholder={blurUrl ? "blur" : "empty"}
                        blurDataURL={blurUrl}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center px-3 text-center">
                        <span className="font-body text-xs text-[#685f54]">
                          Foto belum diunggah
                        </span>
                      </div>
                    )}
                  </AtelierMaskFrame>
                  <span className="mt-1.5 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-[#6e5329] font-body px-0.5">
                    <span className="whitespace-nowrap shrink-0">
                      Plate {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[#685f54] truncate min-w-0">
                      {photo.alt || "Portrait"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <TemplateGalleryLightbox
        gallery={gallery}
        selectedIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onPrev={handlePrevious}
        onNext={handleNext}
      />
    </section>
  );
}

export function SignatureV2RSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-render-mode={ctrl.renderMode}
      data-kn-template-component="signature-rsvp"
      className="cs2-surface-vellum cs2-section relative overflow-x-clip"
    >
      <div className="cs2-inner max-w-2xl">
        <div className="relative cs2-plate-card p-6 sm:p-10 md:p-12">
          <SignatureV2EngravedCorners
            tone="ink"
            insetClassName="inset-2.5 sm:inset-4"
            sizeClassName="w-6 h-6 sm:w-8 sm:h-8"
          />

          <div className="relative z-10">
            <div className="flex justify-center mb-3">
              <SignatureV2SealSettle delay={0.12} tilt={-8}>
                <SignatureV2WaxSeal className="w-11 h-11 drop-shadow-[0_4px_10px_rgba(110,83,41,0.22)]" />
              </SignatureV2SealSettle>
            </div>
            <SignatureV2SectionHeader
              chapterCode="R.S.V.P."
              eyebrow="Répondez s'il vous plaît"
              title={ctrl.sectionLabel && ctrl.sectionLabel !== "Konfirmasi" ? ctrl.sectionLabel : "Kartu Konfirmasi"}
              subtitle={ctrl.subtitle}
            />

            <form onSubmit={ctrl.handleSubmit} noValidate className="space-y-7">
              <div>
                <label htmlFor="signature-v2-rsvp-name" className="cs2-eyebrow block mb-2.5">
                  Nama Lengkap Tamu
                </label>
                <input
                  id="signature-v2-rsvp-name"
                  type="text"
                  name="name"
                  value={ctrl.formData.name}
                  onChange={ctrl.handleFieldChange}
                  placeholder="Tuliskan nama lengkap Anda"
                  className="cs2-input capitalize"
                  disabled={ctrl.submitted || ctrl.isLoading}
                />
                {ctrl.errors.name ? (
                  <p className="text-red-700 text-xs mt-1.5 font-body">{ctrl.errors.name}</p>
                ) : null}
              </div>

              <fieldset>
                <legend className="cs2-eyebrow block mb-3">Konfirmasi Kehadiran</legend>
                <div className="divide-y divide-[#6e5329]/22 border-y border-[#6e5329]/28">
                  {[
                    {
                      id: "main",
                      title: ctrl.mainEventTitle,
                      date: formatEventDate(ctrl.mainEventDateISO, ctrl.mainEventDayName),
                    },
                    ...ctrl.rsvpEvents.map((ev) => ({
                      id: ev.id,
                      title: ev.title,
                      date: formatEventDate(ev.dateISO, ev.dayName),
                    })),
                  ].map((row) => {
                    const isMain = row.id === "main";
                    const currentVal = isMain
                      ? ctrl.formData.attendance
                      : (ctrl.formData.eventResponses[row.id] ?? "");
                    return (
                      <div
                        key={row.id}
                        data-kn-role="signature-rsvp-row"
                        className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 min-w-0"
                      >
                        <div className="min-w-0">
                          <p className="font-display text-xl leading-tight text-[#151311] [overflow-wrap:anywhere]">
                            {row.title}
                          </p>
                          {row.date ? (
                            <p className="font-body italic text-xs text-[#685f54] mt-0.5 [overflow-wrap:anywhere]">
                              {row.date}
                            </p>
                          ) : null}
                        </div>

                        <div
                          role="radiogroup"
                          aria-label={`Kehadiran ${row.title}`}
                          className="inline-flex flex-wrap shrink-0 max-w-full border border-[#151311]/35 self-start sm:self-auto"
                        >
                          {ctrl.attendanceOptions.map((option, i) => {
                            const active = currentVal === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                disabled={ctrl.submitted || ctrl.isLoading}
                                onClick={() => {
                                  if (isMain) {
                                    ctrl.setMainAttendance(active ? "" : option.value);
                                  } else {
                                    ctrl.setExtraEventAttendance(
                                      row.id,
                                      active ? null : option.value
                                    );
                                  }
                                }}
                                className={`min-h-[44px] px-3.5 sm:px-4 py-2 font-body text-[11px] font-medium uppercase tracking-[0.16em] transition-colors touch-manipulation cursor-pointer ${
                                  i > 0 ? "border-l border-[#151311]/35" : ""
                                } ${
                                  active
                                    ? "bg-[#151311] text-[#f7f1e6]"
                                    : "bg-transparent text-[#4f4840] hover:bg-[#151311]/5 hover:text-[#151311]"
                                }`}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {ctrl.errors.attendance ? (
                  <p className="text-red-700 text-xs mt-2 font-body">{ctrl.errors.attendance}</p>
                ) : null}
              </fieldset>

              {ctrl.formData.attendance === "attending" ? (
                <div>
                  <p className="cs2-eyebrow block mb-3">Jumlah Tamu</p>
                  <div
                    className="flex flex-wrap gap-2.5"
                    role="radiogroup"
                    aria-label="Jumlah tamu"
                  >
                    {Array.from({ length: 5 }, (_, i) => String(i + 1)).map((count) => {
                      const active = ctrl.formData.guestCount === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={ctrl.submitted || ctrl.isLoading}
                          onClick={() => ctrl.setGuestCount(count)}
                          className={`min-w-[44px] min-h-[44px] font-display text-lg cs2-tabular border transition-colors touch-manipulation cursor-pointer ${
                            active
                              ? "bg-[#151311] text-[#f7f1e6] border-[#151311]"
                              : "bg-transparent text-[#4f4840] border-[#6e5329]/30 hover:border-[#151311]"
                          }`}
                        >
                          {count}
                        </button>
                      );
                    })}
                  </div>
                  {ctrl.errors.guestCount ? (
                    <p className="text-red-700 text-xs mt-1.5 font-body">
                      {ctrl.errors.guestCount}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label htmlFor="signature-v2-rsvp-msg" className="cs2-eyebrow block mb-2.5">
                  Catatan Tambahan{" "}
                  <span className="normal-case tracking-normal italic text-[#685f54]">
                    (opsional)
                  </span>
                </label>
                <textarea
                  id="signature-v2-rsvp-msg"
                  name="message"
                  rows={3}
                  value={ctrl.formData.message}
                  onChange={ctrl.handleFieldChange}
                  placeholder="Tuliskan doa atau catatan kehadiran..."
                  disabled={ctrl.submitted || ctrl.isLoading}
                  className="cs2-input resize-none"
                />
              </div>

              <div className="pt-1 flex justify-center">
                <button
                  type="submit"
                  disabled={ctrl.submitted || ctrl.isLoading}
                  className="cs2-btn-ink w-full sm:w-auto min-w-[220px]"
                >
                  {ctrl.isLoading
                    ? "Mengirim..."
                    : ctrl.submitted
                      ? "Konfirmasi Tersimpan"
                      : "Kirim Konfirmasi"}
                </button>
              </div>

              {ctrl.submitted ? (
                <p className="text-center text-[#6e5329] font-body text-sm">
                  ✓ Terima kasih, konfirmasi Anda telah kami terima.
                </p>
              ) : null}
              {ctrl.submitError ? (
                <p className="text-center text-red-700 font-body text-sm">{ctrl.submitError}</p>
              ) : null}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SignatureV2Wishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const { scrollerRef, pause, resume, scrollByCard } = useAutoScrollingWishTrack();

  return (
    <section
      id="wishes"
      data-kn-render-mode={ctrl.renderMode}
      data-kn-template-component="signature-wishes"
      className="cs2-surface-vellum-warm cs2-section relative overflow-hidden border-t border-[#6e5329]/20"
    >
      <div className="cs2-inner max-w-3xl">
        <SignatureV2SectionHeader
          chapterCode="Correspondance"
          eyebrow="Buku Tamu"
          title={ctrl.sectionLabel && ctrl.sectionLabel !== "Ucapan" ? ctrl.sectionLabel : "Ucapan & Doa"}
          subtitle="Untaian doa restu dan pesan hangat yang diabadikan dalam lembaran kenangan."
        />

        {ctrl.unavailable ? (
          <p className="text-center font-body italic text-sm text-[#685f54] mb-10">
            Buku ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <form
            onSubmit={ctrl.handleSubmit}
            className="cs2-plate-card p-6 sm:p-8 mb-12 space-y-5 max-w-2xl mx-auto"
          >
            <input
              type="text"
              value={ctrl.newName}
              onChange={(e) => ctrl.setNewName(e.target.value)}
              placeholder="Nama Anda"
              maxLength={WISH_NAME_MAX}
              className="cs2-input capitalize"
              aria-label="Nama untuk ucapan"
              disabled={ctrl.isLoading}
            />
            <textarea
              value={ctrl.newWish}
              onChange={(e) => ctrl.setNewWish(e.target.value)}
              placeholder="Tuliskan ucapan atau doa terbaik untuk kedua mempelai..."
              rows={3}
              maxLength={WISH_MESSAGE_MAX}
              className="cs2-input resize-none"
              aria-label="Ucapan"
              disabled={ctrl.isLoading}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={ctrl.isLoading || !ctrl.newName.trim() || !ctrl.newWish.trim()}
                className="cs2-btn-ink"
              >
                {ctrl.isLoading ? "Mengirim..." : "Kirim Ucapan"}
              </button>
              <span className="cs2-eyebrow text-[10px] cs2-tabular">
                {ctrl.newWish.length}/{WISH_MESSAGE_MAX}
              </span>
            </div>

            {ctrl.submitted ? (
              <p className="font-body text-sm text-[#6e5329]">
                ✓ Ucapan Anda telah dicatat.
              </p>
            ) : null}
            {ctrl.submitError ? (
              <p className="font-body text-sm text-red-700">{ctrl.submitError}</p>
            ) : null}
          </form>
        )}

        {!ctrl.effectiveIsFetching && ctrl.pinnedWishes.length > 0 ? (
          <div className="mb-10 space-y-4 max-w-2xl mx-auto">
            {ctrl.pinnedWishes.map((wish) => (
              <article
                key={wish.id}
                className="cs2-surface-ink p-6 sm:p-8 border border-[#d2b47c]/45 text-[#f7f1e6]"
              >
                <div className="flex items-center gap-2 mb-3 text-[#d2b47c]">
                  <Pin size={13} strokeWidth={2} aria-hidden="true" />
                  <span className="cs2-eyebrow-dark">Ucapan Keluarga</span>
                </div>
                <p className="font-display italic text-lg sm:text-xl leading-relaxed text-[#f7f1e6] mb-4 [overflow-wrap:anywhere]">
                  &ldquo;{wish.message}&rdquo;
                </p>
                <div className="flex items-baseline justify-between gap-4 border-t border-[#d2b47c]/25 pt-3">
                  <h4 className="font-body text-sm font-medium text-[#f7f1e6] [overflow-wrap:anywhere]">
                    {wish.name}
                  </h4>
                  <time dateTime={wish.date} className="cs2-eyebrow-dark text-[10px] shrink-0">
                    {formatWishDate(wish.date)}
                  </time>
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {ctrl.effectiveIsFetching ? (
          <p className="text-center font-body italic text-sm text-[#685f54] py-8">
            Memuat catatan doa...
          </p>
        ) : ctrl.wishes.length === 0 ? (
          <p className="text-center font-body italic text-sm text-[#685f54] py-8">
            Belum ada ucapan tertulis.
          </p>
        ) : ctrl.regularWishes.length > 0 ? (
          <div className="relative" onMouseEnter={pause} onMouseLeave={resume}>
            <div
              ref={scrollerRef}
              role="region"
              aria-label="Ucapan tamu"
              className="overflow-x-auto pb-2 [scrollbar-width:none]"
            >
              <div className="flex w-max gap-4">
                {[0, 1].map((dupIdx) => (
                  <div key={dupIdx} className="flex shrink-0 gap-4" aria-hidden={dupIdx === 1}>
                    {ctrl.regularWishes.map((wish) => (
                      <article
                        key={`${dupIdx}-${wish.id}`}
                        data-scroll-card=""
                        className="cs2-plate-card shrink-0 w-[min(78vw,310px)] p-6 space-y-4"
                      >
                        <p className="font-display italic text-base leading-relaxed text-[#4f4840] line-clamp-5 [overflow-wrap:anywhere]">
                          &ldquo;{wish.message}&rdquo;
                        </p>
                        <div className="flex items-baseline justify-between gap-3 border-t border-[#6e5329]/20 pt-3">
                          <h4 className="font-body text-sm font-medium text-[#151311] truncate">
                            {wish.name}
                          </h4>
                          <time dateTime={wish.date} className="cs2-eyebrow text-[10px] shrink-0">
                            {formatWishDate(wish.date)}
                          </time>
                        </div>
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Ucapan sebelumnya"
              className="hidden sm:flex absolute left-0 top-1/2 z-10 h-11 w-11 -translate-y-1/2 items-center justify-center border border-[#6e5329]/35 bg-[#fcf8f0]/95 text-[#151311] hover:bg-[#151311] hover:text-[#f7f1e6] touch-manipulation cursor-pointer transition-colors"
            >
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Ucapan berikutnya"
              className="hidden sm:flex absolute right-0 top-1/2 z-10 h-11 w-11 -translate-y-1/2 items-center justify-center border border-[#6e5329]/35 bg-[#fcf8f0]/95 text-[#151311] hover:bg-[#151311] hover:text-[#f7f1e6] touch-manipulation cursor-pointer transition-colors"
            >
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function SignatureV2DigitalGift(props: TemplateDigitalGiftProps) {
  const gift = useDigitalGiftController(props);

  return (
    <section
      id="gift"
      data-kn-render-mode={gift.renderMode}
      data-kn-template-component="signature-digital-gift"
      className="cs2-surface-vellum cs2-section relative overflow-x-clip"
    >
      <div className="cs2-inner max-w-xl">
        <div className="cs2-plate-card p-6 sm:p-10 text-center space-y-6">
          <MonogramCornerBracket color="#6e5329" className="w-40 h-3.5 mx-auto" />

          {!gift.isRevealed ? (
            <>
              <SignatureV2SectionHeader
                chapterCode="Hommage"
                eyebrow="Tanda Kehormatan"
                title={gift.sectionLabel}
                subtitle={gift.note || undefined}
              />
              <div className="flex justify-center">
                <AnimatePlateButton
                  label="Lihat Rekening"
                  variant="ink"
                  disableMotion={gift.isEditorMode}
                  onClick={() => gift.setIsRevealed(true)}
                />
              </div>
            </>
          ) : gift.allMethods.length === 0 ? (
            <div className="space-y-4">
              <SignatureV2SectionHeader
                chapterCode="Hommage"
                eyebrow="Tanda Kehormatan"
                title={gift.sectionLabel}
              />
              <p className="font-body italic text-sm text-[#685f54]">
                Belum ada informasi rekening atau dompet digital yang ditambahkan.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <SignatureV2SectionHeader
                chapterCode="Hommage"
                eyebrow="Tanda Kehormatan"
                title={gift.sectionLabel}
                subtitle={gift.revealedSubtitle}
              />

              <div
                role="tablist"
                aria-label="Pilih mempelai"
                className="flex flex-wrap items-center justify-center border border-[#151311]/30 w-fit mx-auto"
              >
                {gift.owners.map((owner, idx) => {
                  const isActive = owner.id === gift.activeOwner;
                  return (
                    <button
                      key={owner.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => gift.setActiveOwner(owner.id)}
                      className={`min-h-[44px] px-5 py-2 text-[11px] uppercase tracking-[0.2em] font-body transition-colors cursor-pointer ${
                        idx > 0 ? "border-l border-[#151311]/30" : ""
                      } ${
                        isActive
                          ? "bg-[#151311] text-[#f7f1e6]"
                          : "bg-transparent text-[#4f4840] hover:text-[#151311]"
                      }`}
                    >
                      {owner.name}
                    </button>
                  );
                })}
              </div>

              {gift.ownerMethods.length === 0 ? (
                <p className="font-body italic text-sm text-[#685f54] py-4">
                  Belum ada rekening terdaftar untuk mempelai ini.
                </p>
              ) : (
                <div className="divide-y divide-[#6e5329]/22 border-y border-[#6e5329]/25">
                  {gift.ownerMethods.map((method) => (
                    <div key={method.id} className="py-6 space-y-2.5 text-center">
                      <p className="cs2-eyebrow [overflow-wrap:anywhere]">{method.label}</p>
                      <p className="font-display text-xl sm:text-2xl text-[#151311] tracking-[0.06em] cs2-tabular break-all">
                        {method.accountNumber}
                      </p>
                      <p className="font-body italic text-base text-[#4f4840] [overflow-wrap:anywhere]">
                        {method.accountHolder}
                      </p>
                      <div className="pt-1 flex justify-center">
                        <AnimateCopyBadgeButton
                          copied={gift.copiedId === method.id}
                          onClick={() => void gift.copyValue(method.accountNumber, method.id)}
                          label="Salin Nomor"
                          copiedLabel="Tersalin"
                          disableMotion={gift.isEditorMode}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => gift.setIsRevealed(false)}
                  className="cs2-btn-outline"
                >
                  Sembunyikan
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function SignatureV2Closing({
  message = invitation.closing.message,
  signatureHeading = invitation.closing.couple,
  eyebrow = "Kami yang berbahagia",
  familyNote = "Beserta keluarga besar",
  monogram = "",
}: TemplateClosingProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const displayHeading = signatureHeading.trim() || "Mempelai Berbahagia";
  const displayMonogram = monogram.trim() || "♡";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      data-kn-template-component="signature-closing"
      className="cs2-surface-ink cs2-section relative overflow-hidden border-t border-[#d2b47c]/30"
    >
      <SignatureV2EngravedCorners
        tone="champagne"
        insetClassName="inset-3 sm:inset-6 lg:inset-10"
        sizeClassName="w-8 h-8 sm:w-11 sm:h-11"
      />
      <div
        aria-hidden="true"
        className="cs2-edge-orn pointer-events-none hidden sm:block absolute left-4 sm:left-10 bottom-8 opacity-40"
      >
        <SignatureV2JasmineBranch tone="dark" className="w-24 md:w-32" />
      </div>
      <div
        aria-hidden="true"
        className="cs2-edge-orn pointer-events-none hidden sm:block absolute right-4 sm:right-10 top-10 opacity-40"
      >
        <SignatureV2ScrollSpray tone="dark" className="w-24 md:w-32" />
      </div>

      <div className="cs2-inner max-w-2xl relative z-10 text-center space-y-7 py-6 sm:py-10">
        <div className="flex justify-center">
          <GsapMonogramEngraving
            monogram={displayMonogram}
            tone="champagne-on-obsidian"
            size="lg"
            triggerOnScroll={!isEditorMode}
            disableMotion={isEditorMode}
            subtitle="Colophon · Édition Signature"
          />
        </div>

        {message ? (
          <SignatureV2PressReveal from="center" delay={0.1}>
            <p className="font-body text-sm sm:text-base text-[#dcd2c0] leading-[1.82] max-w-lg mx-auto [overflow-wrap:anywhere]">
              {message}
            </p>
          </SignatureV2PressReveal>
        ) : null}

        <SignatureV2EngravedDivider tone="ivory" className="max-w-xs mx-auto" />

        <div className="space-y-2.5 min-w-0">
          {eyebrow ? (
            <p className="cs2-eyebrow-dark [overflow-wrap:anywhere]">{eyebrow}</p>
          ) : null}
          <CoutureSplitHeadline
            as="h2"
            splitBy="words,lines"
            mode="transform-only"
            triggerOnScroll={!isEditorMode}
            disableMotion={isEditorMode}
            data-kn-role="signature-closing-title"
            className="font-display cs2-heading-balance text-[clamp(2.35rem,7vw,4.25rem)] leading-[1.16] pb-1 text-[#f7f1e6] tracking-[-0.025em] [overflow-wrap:anywhere]"
          >
            {displayHeading}
          </CoutureSplitHeadline>
          {familyNote ? (
            <p className="font-body italic text-sm pt-1 text-[#cbbda4] [overflow-wrap:anywhere]">
              {familyNote}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
