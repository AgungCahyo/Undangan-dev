"use client";

import Image from "next/image";
import { Check, Copy, Send } from "lucide-react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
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
  formatWishDate,
  resolveGalleryAspectClass,
  shouldUseUnoptimizedImage,
  TemplateGalleryCarousel,
  TemplateGalleryLightbox,
  useDigitalGiftController,
  useGalleryLightbox,
  useRsvpController,
  useWishesController,
} from "@/src/templates/shared/hooks";
import {
  TemplateReveal,
  TemplateSectionBackdrop,
} from "@/src/templates/shared/motion-presets";
import {
  AtelierCatalogStamp,
  AtelierCobaltBrushArc,
  AtelierExhibitionArtwork,
  AtelierExhibitionSeal,
  AtelierGridRule,
  AtelierInkBrush,
  AtelierMonolithSketch,
  AtelierPaperFoldTape,
} from "./AtelierMotifs";

function AtelierHeader({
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
    <div className={`mb-10 sm:mb-14 space-y-4 ${isCenter ? "text-center max-w-2xl mx-auto" : ""}`}>
      <AtelierGridRule label={eyebrow} code={index} />
      <h2 className="at-display text-[clamp(2.15rem,5vw,3.65rem)] leading-[0.98] font-bold text-[var(--at-ink)]">
        {title}
      </h2>
      {subtitle && (
        <p
          className={`at-body text-sm sm:text-[1.02rem] text-[var(--at-ink-soft)] ${
            isCenter ? "mx-auto max-w-xl" : "max-w-2xl"
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

const INPUT_CLASS =
  "w-full border border-[var(--at-rule-strong)] bg-[var(--at-paper)] px-3.5 py-2.5 text-[0.98rem] at-body text-[var(--at-ink)] placeholder:text-[var(--at-muted)] focus:border-[var(--at-cobalt)] focus:outline-none min-h-[44px] rounded-none";

const GALLERY_MASKS = [
  "at-mask-sharp",
  "at-mask-arch",
  "at-mask-chamfer",
  "at-mask-sharp",
  "at-mask-chamfer",
  "at-mask-arch",
];

export function AtelierStory(props: TemplateStoryProps) {
  const sectionLabel = props.sectionLabel ?? "Jejak Perjalanan";
  const subtitle =
    props.subtitle?.trim() ||
    "Tiga ruang kronologi yang merangkum setiap pertemuan menuju hari ini.";
  const items = props.items ?? [];
  const variant = props.layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-template-component="atelier-story"
      className="at-section relative overflow-hidden at-surface-plaster"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--at-plaster)]/88"
      />

      <div className="relative z-10 at-container">
        <AtelierHeader
          index="03"
          eyebrow="Kurasi Cerita"
          title={sectionLabel}
          subtitle={subtitle}
        />

        {items.length === 0 ? (
          <div className="border border-dashed border-[var(--at-rule-strong)] p-8 text-center">
            <p className="at-body text-sm text-[var(--at-muted)]">
              Bab cerita belum ditambahkan.
            </p>
          </div>
        ) : variant === "stacked" ? (
          <div data-kn-story-layout="stacked" className="max-w-3xl space-y-6">
            {items.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="atelier" delay={idx * 0.05}>
                <article className="border border-[var(--at-rule-strong)] bg-[var(--at-paper)] p-6 sm:p-8 flex flex-col sm:flex-row gap-5 sm:gap-8">
                  <span className="at-condensed text-5xl font-bold text-[var(--at-cobalt)] leading-none at-num shrink-0">
                    0{idx + 1}
                  </span>
                  <div className="space-y-2 min-w-0">
                    <span className="at-mono text-[10px] text-[var(--at-vermilion)] at-num block">
                      {item.date}
                    </span>
                    <h3 className="at-display text-2xl font-bold text-[var(--at-ink)]">
                      {item.title}
                    </h3>
                    <p className="at-body text-sm sm:text-[0.98rem] text-[var(--at-ink-soft)]">
                      {item.description}
                    </p>
                  </div>
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : variant === "timeline" ? (
          <div
            data-kn-story-layout="timeline"
            className="max-w-3xl space-y-5 border-l-2 border-[var(--at-rule-strong)] pl-6 sm:pl-8"
          >
            {items.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="atelier" delay={idx * 0.05}>
                <article className="border border-[var(--at-rule-strong)] bg-[var(--at-paper)] p-5 sm:p-7 space-y-2">
                  <span className="at-mono text-[10px] text-[var(--at-cobalt)] at-num block">
                    ROOM 0{idx + 1} &middot; {item.date}
                  </span>
                  <h3 className="at-display text-2xl font-bold text-[var(--at-ink)]">
                    {item.title}
                  </h3>
                  <p className="at-body text-sm sm:text-[0.98rem] text-[var(--at-ink-soft)]">
                    {item.description}
                  </p>
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : (
          /* Default Exhibition Rooms Alternating Asymmetric Grid */
          <div data-kn-story-layout="alternating" className="space-y-6 sm:space-y-8">
            {items.map((item, idx) => {
              const isRight = idx % 2 === 1;
              return (
                <TemplateReveal
                  key={item.id || idx}
                  personality="atelier"
                  delay={idx * 0.06}
                  className={`md:w-[78%] ${isRight ? "md:ml-auto" : ""}`}
                >
                  <article className="border border-[var(--at-rule-strong)] bg-[var(--at-paper)] grid grid-cols-1 sm:grid-cols-[7.5rem_1fr]">
                    <div
                      className={`px-5 py-4 sm:py-6 flex sm:flex-col items-center sm:items-start justify-between border-b sm:border-b-0 sm:border-r border-[var(--at-rule-strong)] ${
                        isRight ? "at-surface-ink" : "at-surface-stone"
                      }`}
                    >
                      <span
                        className={`at-condensed text-5xl sm:text-6xl font-bold leading-none at-num ${
                          isRight ? "text-[var(--at-on-dark)]" : "text-[var(--at-cobalt)]"
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span
                        className={`at-mono text-[9.5px] at-num ${
                          isRight ? "text-[var(--at-on-dark-muted)]" : "text-[var(--at-muted)]"
                        }`}
                      >
                        ROOM
                      </span>
                    </div>
                    <div className="relative p-6 sm:p-8 space-y-2.5 min-w-0">
                      {isRight ? (
                        <AtelierExhibitionSeal className="hidden sm:block absolute top-4 right-4 w-9 h-9 opacity-85" />
                      ) : (
                        <AtelierMonolithSketch className="hidden sm:block absolute top-4 right-4 w-10 h-10 opacity-55" />
                      )}
                      <span className="at-mono text-[10px] text-[var(--at-vermilion)] at-num block sm:pr-14">
                        {item.date}
                      </span>
                      <h3 className="at-display text-[clamp(1.5rem,3vw,2.15rem)] leading-[1.08] font-bold text-[var(--at-ink)]">
                        {item.title}
                      </h3>
                      <p className="at-body text-sm sm:text-[1rem] text-[var(--at-ink-soft)] leading-relaxed">
                        {item.description}
                      </p>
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

export function AtelierGallery(props: TemplateGalleryProps) {
  const {
    sectionLabel,
    layoutVariant,
    gallery,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  } = useGalleryLightbox(props);

  const variant = layoutVariant ?? "grid";
  const hasLeadHero = variant === "grid" && gallery.length >= 3;

  return (
    <section
      id="gallery"
      data-kn-template-component="atelier-gallery"
      className="at-section at-surface-paper border-t border-[var(--at-rule-strong)]"
    >
      <div className="at-container">
        <AtelierHeader
          index="04"
          eyebrow="Galeri Visual"
          title={sectionLabel}
          subtitle="Dokumentasi pilihan yang disusun dengan potongan geometris arsitektural."
        />

        {gallery.length === 0 ? (
          <div className="border border-dashed border-[var(--at-rule-strong)] p-10 text-center bg-[var(--at-plaster)]">
            <p className="at-body text-sm text-[var(--at-muted)]">
              Koleksi foto belum tersedia.
            </p>
          </div>
        ) : variant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={setSelectedIndex}
            frameClassName="border border-[var(--at-rule-strong)] bg-[var(--at-plaster)] p-2.5"
            imageClassName="object-cover object-top at-photo-grade"
            arrowClassName="bg-[var(--at-paper)] border border-[var(--at-rule-strong)] text-[var(--at-ink)] hover:bg-[var(--at-cobalt)] hover:text-[var(--at-on-cobalt)]"
            counterClassName="at-mono text-[10px] text-[var(--at-ink)] at-num shrink-0"
          />
        ) : variant === "masonry" ? (
          <div
            data-kn-gallery-layout="masonry"
            className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6"
          >
            {gallery.map((photo, idx) => {
              const src = photo.src?.trim() || "";
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;
              const aspectClass = resolveGalleryAspectClass(photo.aspect, "aspect-[4/5]");
              const mask = GALLERY_MASKS[idx % GALLERY_MASKS.length];

              return (
                <figure key={`${String(photo.id)}-${idx}`} className="break-inside-avoid space-y-2">
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat foto ${photo.alt || idx + 1}`}
                    className={`relative block w-full overflow-hidden border border-[var(--at-rule-strong)] bg-[var(--at-stone)] cursor-pointer ${mask} ${
                      mediaCss.hasAspectOverride ? "" : aspectClass
                    }`}
                    style={mediaCss.containerStyle}
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt={photo.alt || `Foto ${idx + 1}`}
                        fill
                        unoptimized={unoptimized}
                        className="object-cover object-top at-photo-grade"
                        style={mediaCss.imgStyle}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        placeholder={blur ? "blur" : "empty"}
                        blurDataURL={blur}
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xs text-[var(--at-muted)]">
                        Foto belum tersedia
                      </span>
                    )}
                  </button>
                  <figcaption className="flex items-baseline justify-between gap-2 border-b border-[var(--at-rule-soft)] pb-1.5">
                    <span className="at-mono text-[9.5px] text-[var(--at-ink)] truncate">
                      {photo.alt || `Karya ${idx + 1}`}
                    </span>
                    <span className="at-mono text-[9.5px] text-[var(--at-vermilion)] at-num shrink-0">
                      FIG. {String(idx + 1).padStart(2, "0")}
                    </span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        ) : (
          /* Default Experimental Multi-Ratio Exhibition Wall Collage */
          <div
            data-kn-gallery-layout="grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8"
          >
            {gallery.map((photo, idx) => {
              const isHero = hasLeadHero && idx === 0;
              const src = photo.src?.trim() || "";
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;
              const spanClass = isHero ? "sm:col-span-2 lg:col-span-2" : "";
              const fallbackAspect = isHero ? "aspect-[16/10]" : "aspect-[4/5]";
              const mask = isHero
                ? "at-mask-chamfer"
                : GALLERY_MASKS[idx % GALLERY_MASKS.length];

              return (
                <figure key={`${String(photo.id)}-${idx}`} className={`${spanClass} relative space-y-2.5`}>
                  {isHero && (
                    <AtelierPaperFoldTape className="at-edge-orn hidden sm:block absolute -top-3 -right-3 w-14 h-14 rotate-6 z-20" />
                  )}
                  <button
                    type="button"
                    data-kn-hero={isHero ? "true" : undefined}
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat foto ${photo.alt || idx + 1}`}
                    className={`relative block w-full overflow-hidden border border-[var(--at-rule-strong)] bg-[var(--at-stone)] cursor-pointer transition-transform duration-300 hover:scale-[1.012] ${mask} ${
                      mediaCss.hasAspectOverride ? "" : fallbackAspect
                    }`}
                    style={mediaCss.containerStyle}
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt={photo.alt || `Foto ${idx + 1}`}
                        fill
                        unoptimized={unoptimized}
                        className={`${
                          isHero ? "object-cover object-[center_24%]" : "object-cover object-top"
                        } at-photo-grade`}
                        style={mediaCss.imgStyle}
                        sizes={
                          isHero
                            ? "(max-width: 640px) 100vw, 66vw"
                            : "(max-width: 640px) 100vw, 33vw"
                        }
                        placeholder={blur ? "blur" : "empty"}
                        blurDataURL={blur}
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xs text-[var(--at-muted)]">
                        Foto belum tersedia
                      </span>
                    )}
                  </button>
                  <figcaption className="flex items-baseline justify-between gap-2 border-b border-[var(--at-rule-soft)] pb-1.5">
                    <span className="at-mono text-[9.5px] text-[var(--at-ink)] truncate">
                      {photo.alt || `Karya ${idx + 1}`}
                    </span>
                    <span className="at-mono text-[9.5px] text-[var(--at-cobalt)] at-num shrink-0">
                      FIG. {String(idx + 1).padStart(2, "0")}
                    </span>
                  </figcaption>
                </figure>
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

export function AtelierRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="atelier-rsvp"
      className="at-section at-surface-stone border-t border-[var(--at-rule-strong)]"
    >
      <div className="at-container">
        <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.18fr] gap-10 lg:gap-14 items-start">
          <div className="space-y-6">
            <AtelierHeader
              index="05"
              eyebrow="Registrasi Tamu"
              title={ctrl.sectionLabel}
              subtitle={ctrl.subtitle}
            />
            <div className="border-t-2 border-[var(--at-rule-strong)] pt-4 space-y-1">
              <p className="at-mono text-[10px] text-[var(--at-cobalt)]">Acara Utama</p>
              <p className="at-display text-2xl font-bold text-[var(--at-ink)]">
                {ctrl.mainEventTitle}
              </p>
            </div>
            <div className="at-edge-orn hidden lg:block pt-2">
              <AtelierInkBrush float className="w-44 h-44 opacity-85" />
            </div>
          </div>

          <div className="border border-[var(--at-rule-strong)] bg-[var(--at-paper)] p-6 sm:p-10">
            <div className="flex items-center justify-between border-b border-[var(--at-rule)] pb-4 mb-6">
              <span className="at-mono text-[10px] text-[var(--at-ink)] font-medium">
                Formulir Check-In
              </span>
              <div className="flex items-center gap-2.5">
                <span className="at-mono text-[9.5px] text-[var(--at-vermilion)]">
                  RSVP
                </span>
                <AtelierExhibitionSeal className="w-8 h-8 opacity-90" />
              </div>
            </div>

            {ctrl.submitted ? (
              <div role="status" aria-live="polite" className="py-10 text-center space-y-3">
                <Check size={28} className="mx-auto text-[var(--at-cobalt)]" aria-hidden="true" />
                <p className="at-display text-2xl font-bold text-[var(--at-ink)]">
                  Kehadiran Anda Tercatat
                </p>
                <p className="at-body text-sm text-[var(--at-ink-soft)]">
                  Terima kasih, kami menantikan kehadiran Anda di hari istimewa kami.
                </p>
              </div>
            ) : (
              <form onSubmit={ctrl.handleSubmit} className="space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="at-rsvp-name"
                    className="at-mono text-[10px] text-[var(--at-ink)] block mb-1.5"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="at-rsvp-name"
                    name="name"
                    type="text"
                    value={ctrl.formData.name}
                    onChange={ctrl.handleFieldChange}
                    placeholder="Masukkan nama Anda"
                    className={INPUT_CLASS}
                    aria-invalid={Boolean(ctrl.errors.name)}
                    disabled={ctrl.isEditorMode}
                  />
                  {ctrl.errors.name && (
                    <p role="alert" className="text-xs text-[var(--at-vermilion)] mt-1.5 font-medium">
                      {ctrl.errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <p className="at-mono text-[10px] text-[var(--at-ink)] mb-2">
                    Status Kehadiran
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ctrl.attendanceOptions.map((opt) => {
                      const active = ctrl.formData.attendance === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={ctrl.isEditorMode}
                          aria-pressed={active}
                          onClick={() => ctrl.setMainAttendance(opt.value)}
                          className={`min-h-[44px] px-4 border at-mono text-[10.5px] transition-colors cursor-pointer ${
                            active
                              ? "bg-[var(--at-cobalt)] text-[var(--at-on-cobalt)] border-[var(--at-cobalt)]"
                              : "bg-transparent text-[var(--at-ink)] border-[var(--at-rule-strong)] hover:border-[var(--at-cobalt)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {ctrl.errors.attendance && (
                    <p role="alert" className="text-xs text-[var(--at-vermilion)] mt-1.5 font-medium">
                      {ctrl.errors.attendance}
                    </p>
                  )}
                </div>

                {ctrl.formData.attendance === "attending" && (
                  <div>
                    <label
                      htmlFor="at-rsvp-count"
                      className="at-mono text-[10px] text-[var(--at-ink)] block mb-1.5"
                    >
                      Jumlah Tamu
                    </label>
                    <select
                      id="at-rsvp-count"
                      name="guestCount"
                      value={ctrl.formData.guestCount}
                      onChange={ctrl.handleFieldChange}
                      className={INPUT_CLASS}
                      disabled={ctrl.isEditorMode}
                    >
                      {["1", "2", "3", "4", "5"].map((n) => (
                        <option key={n} value={n}>
                          {n} Tamu
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="at-rsvp-msg"
                    className="at-mono text-[10px] text-[var(--at-ink)] block mb-1.5"
                  >
                    Catatan Tambahan
                  </label>
                  <textarea
                    id="at-rsvp-msg"
                    name="message"
                    rows={2}
                    value={ctrl.formData.message}
                    onChange={ctrl.handleFieldChange}
                    placeholder="Pesan atau kebutuhan khusus..."
                    className={`${INPUT_CLASS} resize-none`}
                    disabled={ctrl.isEditorMode}
                  />
                </div>

                {ctrl.submitError && (
                  <p role="alert" className="text-xs text-[var(--at-vermilion)] font-medium">
                    {ctrl.submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={ctrl.isLoading || ctrl.isEditorMode}
                  className="at-btn-cobalt w-full sm:w-auto"
                >
                  <Send size={13} aria-hidden="true" />
                  <span>{ctrl.isLoading ? "Menyimpan..." : "Konfirmasi Kehadiran"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function AtelierDigitalGift(props: TemplateDigitalGiftProps) {
  const ctrl = useDigitalGiftController(props);
  if (ctrl.allMethods.length === 0) return null;

  return (
    <section
      id="gift"
      data-kn-template-component="atelier-digital-gift"
      className="at-section at-surface-plaster border-t border-[var(--at-rule-strong)]"
    >
      <div className="at-container max-w-2xl text-center">
        <AtelierHeader
          index="06"
          eyebrow="Tanda Kasih"
          title={ctrl.sectionLabel}
          subtitle={ctrl.note}
          align="center"
        />

        {!ctrl.isRevealed ? (
          <div className="relative max-w-md mx-auto border border-[var(--at-rule-strong)] bg-[var(--at-paper)] p-8 sm:p-11 space-y-5">
            <AtelierPaperFoldTape className="at-edge-orn hidden sm:block absolute -top-4 -right-4 w-14 h-14 rotate-6" />
            <div className="flex items-center justify-center gap-3">
              <AtelierCatalogStamp monogram="GIFT" index="AR. 06" />
              <AtelierExhibitionSeal className="w-11 h-11 opacity-90" />
            </div>
            <p className="at-body text-sm text-[var(--at-ink-soft)]">
              Informasi tanda kasih tersedia di balik arsip ini.
            </p>
            <button
              type="button"
              aria-expanded="false"
              onClick={() => ctrl.setIsRevealed(true)}
              className="at-btn-ink w-full sm:w-auto"
            >
              Tampilkan Detail Tanda Kasih
            </button>
          </div>
        ) : (
          <div className="border border-[var(--at-rule-strong)] bg-[var(--at-paper)] p-6 sm:p-10 space-y-6">
            <p className="at-body text-sm text-[var(--at-ink-soft)]">
              {ctrl.revealedSubtitle}
            </p>

            <div className="flex justify-center gap-6 border-b border-[var(--at-rule)]">
              {ctrl.owners.map((owner) => {
                const active = ctrl.activeOwner === owner.id;
                return (
                  <button
                    key={owner.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => ctrl.setActiveOwner(owner.id)}
                    className={`min-h-[44px] px-2 at-mono text-[10.5px] border-b-2 transition-colors cursor-pointer ${
                      active
                        ? "border-[var(--at-cobalt)] text-[var(--at-ink)] font-medium"
                        : "border-transparent text-[var(--at-muted)] hover:text-[var(--at-ink)]"
                    }`}
                  >
                    {owner.name}
                  </button>
                );
              })}
            </div>

            <div className="space-y-4">
              {ctrl.ownerMethods.map((m) => (
                <div
                  key={m.id}
                  className="border border-[var(--at-rule-strong)] bg-[var(--at-plaster)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="at-mono text-[10px] text-[var(--at-cobalt)] font-medium">
                      {m.label}
                    </p>
                    <p className="at-condensed text-2xl font-bold text-[var(--at-ink)] at-num break-all">
                      {m.accountNumber}
                    </p>
                    <p className="at-body text-sm text-[var(--at-ink-soft)] break-words">
                      a.n. {m.accountHolder}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => ctrl.copyValue(m.accountNumber, m.id)}
                    aria-label={`Salin nomor rekening ${m.label}`}
                    className="at-btn-outline shrink-0"
                  >
                    {ctrl.copiedId === m.id ? (
                      <>
                        <Check size={13} aria-hidden="true" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} aria-hidden="true" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
            <span className="sr-only" aria-live="polite">
              {ctrl.copiedId ? "Nomor rekening disalin ke papan klip" : ""}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

export function AtelierWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const combined = [...ctrl.pinnedWishes, ...ctrl.regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="atelier-wishes"
      className="at-section at-surface-paper border-t border-[var(--at-rule-strong)]"
    >
      <div className="at-container">
        <AtelierHeader
          index="07"
          eyebrow="Buku Tamu"
          title={ctrl.sectionLabel}
          subtitle="Tinggalkan catatan, doa, atau kesan untuk menghiasi arsip perayaan kami."
        />

        <div className="at-wishes-grid">
          <form
            onSubmit={ctrl.handleSubmit}
            className="relative border border-[var(--at-rule-strong)] bg-[var(--at-plaster)] p-6 sm:p-8 space-y-5"
            noValidate
          >
            <AtelierMonolithSketch className="hidden sm:block absolute top-3 right-3 w-11 h-11 opacity-45" />
            <div>
              <label
                htmlFor="at-wish-name"
                className="at-mono text-[10px] text-[var(--at-ink)] block mb-1.5"
              >
                Nama Pengirim
              </label>
              <input
                id="at-wish-name"
                type="text"
                maxLength={WISH_NAME_MAX}
                value={ctrl.newName}
                onChange={(e) => ctrl.setNewName(e.target.value)}
                placeholder="Nama Anda"
                className={INPUT_CLASS}
                disabled={ctrl.isEditorMode}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="at-wish-msg"
                  className="at-mono text-[10px] text-[var(--at-ink)]"
                >
                  Pesan &amp; Doa
                </label>
                <span className="at-mono text-[9.5px] text-[var(--at-muted)] at-num">
                  {ctrl.newWish.length}/{WISH_MESSAGE_MAX}
                </span>
              </div>
              <textarea
                id="at-wish-msg"
                rows={4}
                maxLength={WISH_MESSAGE_MAX}
                value={ctrl.newWish}
                onChange={(e) => ctrl.setNewWish(e.target.value)}
                placeholder="Tuliskan doa terbaik Anda..."
                className={`${INPUT_CLASS} resize-none`}
                disabled={ctrl.isEditorMode}
              />
            </div>

            {ctrl.submitError && (
              <p role="alert" className="text-xs text-[var(--at-vermilion)] font-medium">
                {ctrl.submitError}
              </p>
            )}
            {ctrl.submitted && (
              <p role="status" aria-live="polite" className="text-xs text-[var(--at-cobalt)] font-medium">
                Terima kasih, catatan Anda telah ditambahkan.
              </p>
            )}

            <button
              type="submit"
              disabled={ctrl.isLoading || ctrl.isEditorMode}
              className="at-btn-cobalt w-full"
            >
              <Send size={13} aria-hidden="true" />
              <span>{ctrl.isLoading ? "Mengirim..." : "Kirim Catatan"}</span>
            </button>
          </form>

          <div className="space-y-4">
            {ctrl.effectiveIsFetching ? (
              <div className="border border-[var(--at-rule-strong)] p-8 text-center">
                <p className="at-body text-sm text-[var(--at-muted)]">Memuat catatan tamu...</p>
              </div>
            ) : combined.length === 0 ? (
              <div className="border border-dashed border-[var(--at-rule-strong)] p-8 text-center">
                <p className="at-body text-sm text-[var(--at-muted)]">
                  Jadilah tamu pertama yang menulis di buku pameran ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {combined.map((wish, idx) => (
                  <article
                    key={wish.id}
                    className="border border-[var(--at-rule-strong)] bg-[var(--at-plaster)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <span className="at-mono text-[9px] text-[var(--at-vermilion)] at-num">
                        NOTE {String(idx + 1).padStart(2, "0")}
                      </span>
                      <p className="at-body text-[0.95rem] text-[var(--at-ink)] leading-relaxed break-words">
                        &ldquo;{wish.message}&rdquo;
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-[var(--at-rule-soft)] flex items-baseline justify-between gap-2">
                      <span className="at-display text-base font-bold text-[var(--at-ink)] truncate">
                        {wish.name}
                      </span>
                      <span className="at-mono text-[9px] text-[var(--at-muted)] at-num shrink-0">
                        {formatWishDate(wish.date)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function AtelierClosing(props: TemplateClosingProps) {
  const runtime = useInvitationRuntime();
  const eyebrow = props.eyebrow?.trim() || "Penutup Pameran";
  const message =
    props.message?.trim() ||
    "Merupakan suatu kehormatan apabila Anda berkenan hadir dan merayakan bab baru dalam hidup kami.";
  const signatureHeading =
    props.signatureHeading !== undefined
      ? props.signatureHeading.trim()
      : runtime.coupleNames?.trim() || "";
  const familyNote = props.familyNote?.trim() || "";
  const monogram = props.monogram?.trim() || "A·T";

  return (
    <section
      id="closing"
      data-kn-template-component="atelier-closing"
      className="at-surface-ink border-t border-[#2a2a28] overflow-hidden"
    >
      <div className="at-container py-16 sm:py-24 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 lg:gap-12 items-center">
          <div className="relative">
            <AtelierCobaltBrushArc float className="at-edge-orn hidden sm:block absolute -left-8 -bottom-6 w-28 h-28 opacity-65 z-20" />
            <div className="relative aspect-[16/9] overflow-hidden border border-[#3a3a36]">
              <AtelierExhibitionArtwork className="h-full w-full" />
            </div>
          </div>

          <div className="space-y-6">
            <AtelierGridRule label={eyebrow} code="END" dark />
            <p className="at-body text-sm sm:text-[1.05rem] text-[var(--at-on-dark-muted)] leading-relaxed">
              {message}
            </p>
            {signatureHeading && (
              <h2 className="at-display text-[clamp(2.3rem,5.5vw,4.15rem)] leading-[0.98] font-bold text-[var(--at-on-dark)]">
                {signatureHeading}
              </h2>
            )}
            {familyNote && (
              <p className="at-mono text-[10px] text-[var(--at-on-dark-muted)]">
                {familyNote}
              </p>
            )}
            <div className="flex items-center gap-4 pt-2">
              <div className="border border-[#454540] bg-[#1d1d1b] px-3.5 py-2 at-mono text-[10px] text-[var(--at-on-dark)]">
                {monogram}
              </div>
              <AtelierExhibitionSeal className="w-10 h-10 opacity-90" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
