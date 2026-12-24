"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Pin } from "lucide-react";
import { useState } from "react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { SectionHeader } from "@/src/components/ui/SectionHeader";
import { Ornament } from "@/src/components/ui/Ornament";
import { CornerFrame } from "@/src/components/ui/CornerFrame";
import { formatEventDate } from "@/src/lib/event-date";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import type {
  TemplateClosingProps,
  TemplateDigitalGiftProps,
  TemplateGalleryProps,
  TemplateGallerySectionItem,
  TemplateRSVPProps,
  TemplateStoryProps,
  TemplateWishesProps,
} from "@/src/templates/shared/contracts";
import {
  formatWishDate,
  resolveGalleryAspectClass,
  shouldUseUnoptimizedImage,
  TemplateGalleryLightbox,
  useAutoScrollingWishTrack,
  useDigitalGiftController,
  useGalleryLightbox,
  useRsvpController,
  useWishesController,
} from "@/src/templates/shared/hooks";
import { TemplateReveal } from "@/src/templates/shared/motion-presets";

const BENTO_CLASSES = [
  "col-span-2 row-span-2 md:col-span-7 md:row-span-2 aspect-[3/4] md:aspect-auto md:min-h-[420px]",
  "col-span-1 md:col-span-5 aspect-square md:aspect-auto md:min-h-[200px]",
  "col-span-1 md:col-span-5 aspect-[4/5] md:aspect-auto md:min-h-[200px]",
  "col-span-1 md:col-span-4 aspect-square md:aspect-auto md:min-h-[180px]",
  "col-span-1 md:col-span-4 aspect-[3/4] md:aspect-auto md:min-h-[240px]",
  "col-span-2 md:col-span-4 aspect-[16/9] md:aspect-auto md:min-h-[180px]",
];

export function SignatureStory({
  sectionLabel = "Kisah Kami",
  subtitle = "Jejak langkah perjalanan cinta yang membawa kami ke ikatan suci ini",
  layoutVariant,
  backdropImage = invitation.storyImage.image,
  backdropPosition = "center 25%",
  backdropStyle,
  items = invitation.story,
}: TemplateStoryProps) {
  const mediaCss = buildMediaStyleCss(backdropStyle);
  const backdropSrc = backdropImage?.trim() || "";
  const unoptimized = shouldUseUnoptimizedImage(backdropSrc);

  return (
    <section
      id="story"
      data-kn-template-component="signature-story"
      className="relative section bg-[var(--bg-primary)] overflow-hidden"
    >
      {backdropSrc && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none opacity-15">
          <Image
            src={backdropSrc}
            alt=""
            fill
            unoptimized={unoptimized}
            sizes="100vw"
            style={{ objectPosition: backdropPosition, ...mediaCss.imgStyle }}
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[var(--bg-primary)]/65" />
        </div>
      )}
      <div className="relative z-10 section-inner max-w-3xl">
        <SectionHeader label={sectionLabel} subtitle={subtitle} />

        {items.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-secondary)]">
            Cerita cinta akan segera ditambahkan.
          </p>
        ) : layoutVariant === "timeline" ? (
          <div className="relative pl-5 sm:pl-6 md:pl-9 border-l border-[var(--border)] space-y-8 sm:space-y-10 max-w-2xl mx-auto">
            {items.map((item, idx) => (
              <article key={item.id ?? `${item.title}-${idx}`} className="relative min-w-0">
                <span
                  className="absolute -left-[27px] sm:-left-[31px] md:-left-[43px] top-1.5 h-3 w-3 rounded-full bg-[var(--accent)] ring-4 ring-[var(--bg-primary)]"
                  aria-hidden="true"
                />
                {item.date && <time className="eyebrow block mb-2 text-[var(--accent)]">{item.date}</time>}
                <h3 className="display-heading text-[clamp(1.375rem,3vw,1.75rem)] mb-2 [overflow-wrap:anywhere]">
                  {item.title || "Momen"}
                </h3>
                {item.description && (
                  <p className="prose-editorial text-sm md:text-base [overflow-wrap:anywhere]">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : layoutVariant === "stacked" ? (
          <div className="space-y-10 max-w-xl mx-auto text-center">
            {items.map((item, idx) => (
              <article
                key={item.id ?? `${item.title}-${idx}`}
                className={`space-y-4 min-w-0 ${
                  idx > 0 ? "border-t border-[var(--border-subtle)] pt-10" : ""
                }`}
              >
                {item.date && <time className="eyebrow block">{item.date}</time>}
                <h3 className="display-heading text-[clamp(1.375rem,3vw,1.75rem)] [overflow-wrap:anywhere]">
                  {item.title || "Momen"}
                </h3>
                <span className="block w-8 h-px bg-[var(--accent)] mx-auto" aria-hidden="true" />
                {item.description && (
                  <p className="prose-editorial text-sm md:text-base mx-auto [overflow-wrap:anywhere]">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="space-y-0">
            {items.map((item, index) => (
              <article
                key={item.id ?? `${item.title}-${index}`}
                data-kn-role="signature-story-item"
                className={`relative py-10 md:py-14 min-w-0 ${
                  index > 0 ? "border-t border-[var(--border-subtle)]" : ""
                } ${
                  index % 2 === 1
                    ? "md:text-right md:ml-auto md:max-w-[85%]"
                    : "md:max-w-[85%]"
                }`}
              >
                {index > 0 && (
                  <span
                    className="absolute -top-[7px] left-1/2 -translate-x-1/2 bg-[var(--bg-primary)] px-3"
                    aria-hidden="true"
                  >
                    <Ornament />
                  </span>
                )}
                {item.date && <time className="eyebrow block mb-4">{item.date}</time>}
                <h3 className="display-heading text-[clamp(1.375rem,3vw,1.75rem)] mb-3 [overflow-wrap:anywhere]">
                  {item.title || "Momen"}
                </h3>
                <div
                  data-kn-role="signature-story-bar"
                  className={`w-8 h-px bg-[var(--accent)] mb-5 ${
                    index % 2 === 1 ? "md:ml-auto" : ""
                  }`}
                />
                {item.description && (
                  <p className="prose-editorial text-sm md:text-base [overflow-wrap:anywhere]">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function SignatureGalleryCarousel({
  gallery,
  onOpenLightbox,
}: {
  gallery: TemplateGallerySectionItem[];
  onOpenLightbox: (index: number) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = gallery.length > 0 ? Math.min(activeIndex, gallery.length - 1) : 0;
  const activePhoto = gallery[safeIndex];
  if (!activePhoto) return null;
  const mediaCss = buildMediaStyleCss(activePhoto.mediaStyle);
  const activeSrc = activePhoto.src?.trim() || "";
  const unoptimized = shouldUseUnoptimizedImage(activeSrc);

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="relative">
        <button
          type="button"
          disabled={!activeSrc}
          onClick={() => activeSrc && onOpenLightbox(safeIndex)}
          aria-label={`Buka ${activePhoto.alt || "foto galeri"}`}
          className={`relative block w-full overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)] cursor-pointer ${
            mediaCss.hasAspectOverride ? "" : "aspect-[4/3] md:aspect-[16/10]"
          }`}
          style={mediaCss.containerStyle}
        >
          {activeSrc ? (
            <Image
              src={activeSrc}
              alt={activePhoto.alt || "Foto galeri"}
              fill
              unoptimized={unoptimized}
              className="object-cover object-top"
              style={mediaCss.imgStyle}
              sizes="(max-width: 768px) 100vw, 80vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
              <span className="font-body text-xs text-[var(--text-tertiary)]">
                Foto belum diunggah
              </span>
            </div>
          )}
        </button>

        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev <= 0 ? gallery.length - 1 : prev - 1))
              }
              aria-label="Slide foto sebelumnya"
              className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center bg-[var(--bg-elevated)]/92 border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)] touch-manipulation"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev >= gallery.length - 1 ? 0 : prev + 1))
              }
              aria-label="Slide foto berikutnya"
              className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center bg-[var(--bg-elevated)]/92 border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)] touch-manipulation"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {gallery.map((photo, idx) => {
              const thumbSrc = photo.src?.trim() || "";
              return (
                <button
                  key={`${String(photo.id)}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Pilih foto ${idx + 1}`}
                  aria-current={idx === safeIndex}
                  className={`relative h-12 w-14 shrink-0 overflow-hidden border transition-all bg-[var(--muted)] ${
                    idx === safeIndex
                      ? "border-[var(--accent)] ring-1 ring-[var(--accent)] opacity-100"
                      : "border-[var(--border)] opacity-60 hover:opacity-100"
                  }`}
                >
                  {thumbSrc ? (
                    <Image
                      src={thumbSrc}
                      alt={photo.alt || "Foto galeri"}
                      fill
                      unoptimized={shouldUseUnoptimizedImage(thumbSrc)}
                      className="object-cover"
                      sizes="60px"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[9px] text-[var(--text-tertiary)]">
                      {idx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="eyebrow tabular-nums shrink-0">
            {safeIndex + 1} / {gallery.length}
          </span>
        </div>
      )}
    </div>
  );
}

export function SignatureGallery(props: TemplateGalleryProps) {
  const {
    renderMode,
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
      data-kn-template-component="signature-gallery"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner">
        <SectionHeader label={sectionLabel} />

        {gallery.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-secondary)]">
            Galeri foto akan segera ditambahkan.
          </p>
        ) : layoutVariant === "carousel" ? (
          <SignatureGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
          />
        ) : layoutVariant === "masonry" ? (
          <div
            data-kn-role="signature-gallery-masonry"
            className="columns-2 md:columns-3 gap-3 sm:gap-4 md:gap-6 space-y-3 sm:space-y-4 md:space-y-6"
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
                  className={`relative block w-full break-inside-avoid overflow-hidden bg-[var(--muted)] group cursor-pointer ${
                    mediaCss.hasAspectOverride
                      ? ""
                      : resolveGalleryAspectClass(photo.aspect, "aspect-square")
                  }`}
                  style={mediaCss.containerStyle}
                  aria-label={`Open ${photo.alt || "foto galeri"}`}
                >
                  {src ? (
                    <Image
                      src={src}
                      alt={photo.alt || "Foto galeri"}
                      fill
                      unoptimized={unoptimized}
                      className="object-cover object-top transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
                      style={mediaCss.imgStyle}
                      sizes="(max-width: 768px) 50vw, 33vw"
                      placeholder={blurUrl ? "blur" : "empty"}
                      blurDataURL={blurUrl}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center">
                      <span className="font-body text-xs text-[var(--text-tertiary)]">
                        Foto belum diunggah
                      </span>
                    </div>
                  )}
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
                ? "max-w-lg mx-auto grid grid-cols-1 gap-4"
                : gallery.length === 2
                  ? "max-w-3xl mx-auto grid grid-cols-2 gap-3 sm:gap-4 md:gap-6"
                  : "grid grid-cols-2 md:grid-cols-12 gap-3 sm:gap-4 md:gap-6 auto-rows-min"
            }
          >
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const src = photo.src?.trim() || "";
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blurUrl = !src || unoptimized ? undefined : getBlurDataURL(src);
              const isHeroItem = gallery.length >= 3 && index === 0;
              return (
                <button
                  key={`${String(photo.id)}-${index}`}
                  type="button"
                  data-kn-hero={isHeroItem ? "true" : undefined}
                  disabled={!src}
                  onClick={() => src && setSelectedIndex(index)}
                  className={`relative overflow-hidden bg-[var(--muted)] group cursor-pointer w-full ${
                    gallery.length <= 2
                      ? resolveGalleryAspectClass(photo.aspect, "aspect-[4/3]")
                      : BENTO_CLASSES[index % BENTO_CLASSES.length]
                  }`}
                  style={mediaCss.containerStyle}
                  aria-label={`Open ${photo.alt || "foto galeri"}`}
                >
                  {src ? (
                    <Image
                      src={src}
                      alt={photo.alt || "Foto galeri"}
                      fill
                      unoptimized={unoptimized}
                      className="object-cover object-top transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
                      style={mediaCss.imgStyle}
                      sizes={
                        index === 0
                          ? "(max-width: 768px) 100vw, 50vw"
                          : "(max-width: 768px) 50vw, 25vw"
                      }
                      placeholder={blurUrl ? "blur" : "empty"}
                      blurDataURL={blurUrl}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center">
                      <span className="font-body text-xs text-[var(--text-tertiary)]">
                        Foto belum diunggah
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-[var(--foreground)]/0 group-hover:bg-[var(--foreground)]/8 transition-colors duration-500" />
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

export function SignatureRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="signature-rsvp"
      data-kn-render-mode={ctrl.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-xl">
        <SectionHeader label={ctrl.sectionLabel} subtitle={ctrl.subtitle} />

        <form onSubmit={ctrl.handleSubmit} noValidate className="space-y-8 md:space-y-10">
          <div>
            <label htmlFor="signature-rsvp-name" className="eyebrow block mb-3">
              Nama Lengkap
            </label>
            <input
              id="signature-rsvp-name"
              type="text"
              name="name"
              value={ctrl.formData.name}
              onChange={ctrl.handleFieldChange}
              placeholder="Masukkan nama Anda"
              className="input-editorial capitalize"
              disabled={ctrl.submitted || ctrl.isLoading}
            />
            {ctrl.errors.name && (
              <p className="text-red-600/80 text-xs mt-2 font-body">{ctrl.errors.name}</p>
            )}
          </div>

          <fieldset>
            <legend className="eyebrow block mb-2">Kehadiran</legend>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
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
                    className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 min-w-0"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-lg leading-tight text-[var(--text-primary)] [overflow-wrap:anywhere]">
                        {row.title}
                      </p>
                      {row.date && (
                        <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5 [overflow-wrap:anywhere]">
                          {row.date}
                        </p>
                      )}
                    </div>
                    <div
                      role="radiogroup"
                      aria-label={`Kehadiran ${row.title}`}
                      className="inline-flex flex-wrap shrink-0 max-w-full border border-[var(--border)] self-start sm:self-auto"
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
                            className={`min-h-[44px] px-3 sm:px-4 py-2.5 font-body text-[11px] font-medium uppercase tracking-[0.15em] sm:tracking-[0.18em] transition-colors touch-manipulation ${
                              i > 0 ? "border-l border-[var(--border)]" : ""
                            } ${
                              active
                                ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                                : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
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
            {ctrl.errors.attendance && (
              <p className="text-red-600/80 text-xs mt-2 font-body">{ctrl.errors.attendance}</p>
            )}
          </fieldset>

          {ctrl.formData.attendance === "attending" && (
            <div>
              <p className="eyebrow block mb-4">Jumlah Tamu</p>
              <div className="flex flex-wrap gap-x-5 gap-y-3" role="radiogroup" aria-label="Jumlah tamu">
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
                      className={`font-display text-xl tabular-nums transition-colors min-w-[40px] min-h-[44px] inline-flex items-center justify-center touch-manipulation ${
                        active
                          ? "text-[var(--text-primary)] underline underline-offset-4"
                          : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
              {ctrl.errors.guestCount && (
                <p className="text-red-600/80 text-xs mt-2 font-body">{ctrl.errors.guestCount}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="signature-rsvp-message" className="eyebrow block mb-3">
              Pesan{" "}
              <span className="normal-case tracking-normal text-[var(--text-tertiary)]">
                (opsional)
              </span>
            </label>
            <textarea
              id="signature-rsvp-message"
              name="message"
              value={ctrl.formData.message}
              onChange={ctrl.handleFieldChange}
              placeholder="Tulis pesan untuk mempelai..."
              rows={3}
              disabled={ctrl.submitted || ctrl.isLoading}
              className="input-editorial resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={ctrl.submitted || ctrl.isLoading}
            className="btn-editorial-filled text-center min-h-[44px] touch-manipulation"
          >
            {ctrl.isLoading
              ? "Mengirim..."
              : ctrl.submitted
                ? "Terima kasih"
                : "Kirim Konfirmasi"}
          </button>

          {ctrl.submitted && (
            <p className="text-center text-[var(--accent)] text-sm font-body">
              ✓ Konfirmasi Anda telah diterima.
            </p>
          )}
          {ctrl.submitError && (
            <p className="text-center text-red-600/80 text-sm font-body">{ctrl.submitError}</p>
          )}
        </form>
      </div>
    </section>
  );
}

export function SignatureWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const { scrollerRef, pause, resume, scrollByCard } = useAutoScrollingWishTrack();

  return (
    <section
      id="wishes"
      data-kn-template-component="signature-wishes"
      data-kn-render-mode={ctrl.renderMode}
      className="section bg-[var(--bg-secondary)] overflow-hidden"
    >
      <div className="section-inner max-w-2xl">
        <SectionHeader label={ctrl.sectionLabel} />

        {ctrl.unavailable ? (
          <p className="text-center text-[var(--text-tertiary)] text-sm font-body mb-12">
            Fitur ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <form onSubmit={ctrl.handleSubmit} className="mb-12 md:mb-16 space-y-5">
            <input
              type="text"
              value={ctrl.newName}
              onChange={(e) => ctrl.setNewName(e.target.value)}
              placeholder="Nama Anda"
              maxLength={60}
              className="input-editorial capitalize"
              aria-label="Nama untuk ucapan"
              disabled={ctrl.isLoading}
            />
            <textarea
              value={ctrl.newWish}
              onChange={(e) => ctrl.setNewWish(e.target.value)}
              placeholder="Tulis ucapan atau doa..."
              rows={3}
              maxLength={300}
              className="input-editorial resize-none"
              aria-label="Ucapan"
              disabled={ctrl.isLoading}
            />
            <div className="flex items-center justify-between gap-4">
              <button
                type="submit"
                disabled={ctrl.isLoading || !ctrl.newName.trim() || !ctrl.newWish.trim()}
                className="btn-editorial min-h-[44px]"
              >
                {ctrl.isLoading ? "Mengirim..." : "Kirim Ucapan"}
              </button>
              <span className="text-[10px] text-[var(--text-tertiary)] font-body tabular-nums">
                {ctrl.newWish.length}/300
              </span>
            </div>

            {ctrl.submitted && (
              <p className="text-[var(--accent)] text-sm font-body">Terima kasih atas ucapannya</p>
            )}
            {ctrl.submitError && (
              <p className="text-red-600/80 text-sm font-body">{ctrl.submitError}</p>
            )}
          </form>
        )}

        {!ctrl.effectiveIsFetching && ctrl.pinnedWishes.length > 0 && (
          <div className="mb-10 md:mb-12">
            {ctrl.pinnedWishes.map((wish) => (
              <div
                key={wish.id}
                className="relative border border-[var(--accent)]/30 bg-[var(--bg-primary)] px-5 py-6 md:px-8 md:py-7 max-w-lg mx-auto mb-4"
              >
                <div className="flex items-center gap-1.5 mb-4 text-[var(--accent)]">
                  <Pin size={12} strokeWidth={2} />
                  <span className="eyebrow text-[var(--accent)]">Ucapan Keluarga</span>
                </div>
                <p className="font-display text-base md:text-lg text-[var(--text-secondary)] italic leading-relaxed mb-5 [overflow-wrap:anywhere]">
                  {wish.message}
                </p>
                <div className="flex items-baseline justify-between gap-4">
                  <h4 className="font-body text-sm text-[var(--text-primary)] [overflow-wrap:anywhere]">
                    {wish.name}
                  </h4>
                  <time dateTime={wish.date} className="eyebrow shrink-0">
                    {formatWishDate(wish.date)}
                  </time>
                </div>
              </div>
            ))}
          </div>
        )}

        {ctrl.effectiveIsFetching ? (
          <p className="text-center text-[var(--text-tertiary)] text-sm font-body py-10">
            Memuat ucapan...
          </p>
        ) : ctrl.wishes.length === 0 ? (
          <p className="text-center text-[var(--text-tertiary)] text-sm font-body py-10">
            Belum ada ucapan.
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
                      <div
                        key={`${dupIdx}-${wish.id}`}
                        data-scroll-card=""
                        className="shrink-0 w-[min(78vw,300px)] border-t border-[var(--border-subtle)] pt-8"
                      >
                        <p className="font-display text-base text-[var(--text-secondary)] italic leading-relaxed mb-5 line-clamp-6 [overflow-wrap:anywhere]">
                          {wish.message}
                        </p>
                        <div className="flex items-baseline justify-between gap-4">
                          <h4 className="font-body text-sm text-[var(--text-primary)] truncate">
                            {wish.name}
                          </h4>
                          <time dateTime={wish.date} className="eyebrow shrink-0">
                            {formatWishDate(wish.date)}
                          </time>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Ucapan sebelumnya"
              className="hidden sm:flex absolute left-0 top-1/2 z-10 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)]/70 bg-[var(--bg-primary)]/90 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] touch-manipulation"
            >
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Ucapan berikutnya"
              className="hidden sm:flex absolute right-0 top-1/2 z-10 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)]/70 bg-[var(--bg-primary)]/90 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] touch-manipulation"
            >
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function SignatureDigitalGift(props: TemplateDigitalGiftProps) {
  const gift = useDigitalGiftController(props);

  return (
    <section
      id="gift"
      data-kn-template-component="signature-digital-gift"
      data-kn-render-mode={gift.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-xl">
        {!gift.isRevealed ? (
          <div className="text-center">
            <SectionHeader label={gift.sectionLabel} />
            {gift.note && (
              <p className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-sm mx-auto mb-10 [overflow-wrap:anywhere]">
                {gift.note}
              </p>
            )}
            <button
              type="button"
              onClick={() => gift.setIsRevealed(true)}
              className="btn-editorial min-h-[44px]"
            >
              Lihat Rekening
            </button>
          </div>
        ) : gift.allMethods.length === 0 ? (
          <div className="text-center space-y-4">
            <SectionHeader label={gift.sectionLabel} />
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Belum ada informasi rekening atau dompet digital yang ditambahkan.
            </p>
          </div>
        ) : (
          <div>
            <SectionHeader label={gift.sectionLabel} subtitle={gift.revealedSubtitle} />

            <div
              role="tablist"
              aria-label="Pilih mempelai"
              className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 mb-10 md:mb-12"
            >
              {gift.owners.map((owner) => {
                const isActive = owner.id === gift.activeOwner;
                return (
                  <button
                    key={owner.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => gift.setActiveOwner(owner.id)}
                    className={`text-[11px] tracking-[0.2em] uppercase font-body pb-1 border-b transition-colors min-h-[44px] max-w-full [overflow-wrap:anywhere] ${
                      isActive
                        ? "text-[var(--text-primary)] border-[var(--text-primary)]"
                        : "text-[var(--text-tertiary)] border-transparent hover:text-[var(--text-secondary)]"
                    }`}
                  >
                    {owner.name}
                  </button>
                );
              })}
            </div>

            {gift.ownerMethods.length === 0 ? (
              <p className="font-body text-xs text-center text-[var(--text-tertiary)] py-4">
                Belum ada rekening terdaftar untuk mempelai ini.
              </p>
            ) : (
              <div className="border-b border-[var(--border-subtle)]">
                {gift.ownerMethods.map((method) => (
                  <div
                    key={method.id}
                    className="text-center py-8 border-t border-[var(--border-subtle)]"
                  >
                    <p className="eyebrow mb-3 [overflow-wrap:anywhere]">{method.label}</p>
                    <p className="font-body text-lg sm:text-xl md:text-2xl text-[var(--text-primary)] tracking-[0.06em] sm:tracking-[0.08em] tabular-nums mb-2 break-all">
                      {method.accountNumber}
                    </p>
                    <p className="font-display text-lg md:text-xl text-[var(--text-primary)] mb-5 [overflow-wrap:anywhere]">
                      {method.accountHolder}
                    </p>
                    <button
                      type="button"
                      onClick={() => void gift.copyValue(method.accountNumber, method.id)}
                      className="btn-editorial min-h-[44px]"
                    >
                      {gift.copiedId === method.id ? "Tersalin" : "Salin Nomor"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => gift.setIsRevealed(false)}
              className="mx-auto mt-10 block btn-editorial min-h-[44px] text-[var(--text-tertiary)] border-[var(--text-tertiary)]"
            >
              Sembunyikan
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function SignatureClosing({
  message = invitation.closing.message,
  signatureHeading = invitation.closing.couple,
  eyebrow = "Kami yang berbahagia",
  familyNote = "Beserta keluarga besar",
  monogram = "",
}: TemplateClosingProps) {
  const displayMonogram = monogram.trim() || "♡";
  const displayHeading = signatureHeading.trim() || "Mempelai Berbahagia";

  return (
    <section
      id="closing"
      data-kn-template-component="signature-closing"
      className="section bg-[var(--bg-secondary)] min-h-[58vh] sm:min-h-[65vh] flex items-center relative py-16 sm:py-20 md:py-28 overflow-hidden"
    >
      <CornerFrame
        className="text-[var(--accent-muted)] opacity-50"
        insetClassName="inset-3 sm:inset-5 md:inset-10"
      />
      <div className="section-inner w-full relative z-10">
        <TemplateReveal personality="signature" className="max-w-xl mx-auto text-center px-2 sm:px-4 space-y-7 md:space-y-10 min-w-0">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 mx-auto flex items-center justify-center">
            <span className="absolute inset-0 rounded-full border border-[var(--accent)]/40" />
            <span className="absolute inset-[5px] rounded-full border border-[var(--border)]" />
            <span className="sig-script-name text-2xl sm:text-3xl md:text-4xl text-[var(--accent)] leading-none select-none !p-0">
              {displayMonogram}
            </span>
          </div>

          {message && (
            <p className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto [overflow-wrap:anywhere]">
              {message}
            </p>
          )}

          <div className="space-y-2 pt-2 min-w-0">
            {eyebrow && <p className="eyebrow [overflow-wrap:anywhere]">{eyebrow}</p>}
            <h2
              data-kn-role="signature-closing-title"
              className="sig-script-name text-[clamp(2.35rem,8vw,4.5rem)] text-[var(--text-primary)] [overflow-wrap:anywhere] max-w-full"
            >
              {displayHeading}
            </h2>
            {familyNote && (
              <p className="font-body text-xs text-[var(--text-tertiary)] tracking-wider [overflow-wrap:anywhere]">
                {familyNote}
              </p>
            )}
          </div>
        </TemplateReveal>
      </div>
    </section>
  );
}
