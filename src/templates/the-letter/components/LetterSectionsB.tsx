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
  LetterBotanicalRose,
  LetterInkFlourish,
  LetterPostmarkRing,
  LetterPressedPetals,
  LetterRoseBudSpray,
  LetterWaxSeal,
} from "./LetterMotifs";

function LetterHeader({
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

const INPUT_CLASS =
  "w-full border-b border-[var(--lt-rule)] bg-transparent py-2.5 text-[0.98rem] lt-body text-[var(--lt-ink)] placeholder:text-[var(--lt-muted)] focus:border-[var(--lt-wax)] focus:outline-none min-h-[44px] rounded-none";

const POLAROID_TILTS = [
  "md:-rotate-[1.6deg]",
  "md:rotate-[1.4deg]",
  "md:-rotate-[1.1deg]",
  "md:rotate-[1.8deg]",
  "md:-rotate-[1.4deg]",
  "md:rotate-[0.9deg]",
];

export function LetterStory(props: TemplateStoryProps) {
  const sectionLabel = props.sectionLabel ?? "Kisah Cinta Kami";
  const subtitle =
    props.subtitle?.trim() ||
    "Himpunan surat dan catatan kecil yang mengantar langkah kami sampai hari ini.";
  const items = props.items ?? [];
  const variant = props.layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-template-component="letter-story"
      className="lt-section relative overflow-hidden lt-surface-cream"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--lt-cream)]/88"
      />

      <LetterPressedPetals
        drift
        className="hidden md:block lt-edge-orn absolute right-6 top-16 w-40 h-auto opacity-65 rotate-12 z-0"
      />
      <LetterRoseBudSpray
        sway
        className="hidden lg:block lt-edge-orn absolute -left-2 bottom-20 w-28 h-auto opacity-50 -rotate-6 z-0"
      />
      <div className="relative z-10 lt-container">
        <LetterHeader
          scriptNote="Dari satu surat ke surat berikutnya"
          eyebrow="Bagian 03 · Korespondensi"
          title={sectionLabel}
          subtitle={subtitle}
        />

        {items.length === 0 ? (
          <div className="border border-dashed border-[var(--lt-rule)] p-8 text-center">
            <p className="lt-body text-sm text-[var(--lt-muted)]">
              Catatan kisah cinta belum ditambahkan.
            </p>
          </div>
        ) : variant === "stacked" ? (
          <div data-kn-story-layout="stacked" className="max-w-2xl mx-auto space-y-7">
            {items.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="letter" delay={idx * 0.05}>
                <article className="lt-story-sheet">
                  <div className="p-6 sm:p-8 space-y-3">
                    <div className="flex items-center justify-between gap-3 border-b border-[var(--lt-rule-soft)] pb-2.5">
                      <span className="lt-script text-xl text-[var(--lt-wax)]">
                        Surat ke-{idx + 1}
                      </span>
                      <span className="lt-mono text-[10px] text-[var(--lt-muted)] lt-num">
                        {item.date}
                      </span>
                    </div>
                    <h3 className="lt-display text-2xl sm:text-[1.75rem] text-[var(--lt-ink)]">
                      {item.title}
                    </h3>
                    <p className="lt-body text-[0.98rem] text-[var(--lt-ink-soft)] leading-relaxed">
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
            className="max-w-3xl space-y-6 border-l border-[var(--lt-wax)]/30 pl-6 sm:pl-8"
          >
            {items.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="letter" delay={idx * 0.05}>
                <article className="lt-story-sheet">
                  <div className="p-5 sm:p-7 space-y-2">
                    <span className="lt-mono text-[10px] text-[var(--lt-wax)] lt-num block">
                      {item.date}
                    </span>
                    <h3 className="lt-display text-2xl text-[var(--lt-ink)]">{item.title}</h3>
                    <p className="lt-body text-sm sm:text-[0.98rem] text-[var(--lt-ink-soft)]">
                      {item.description}
                    </p>
                  </div>
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : (
          /* Default Alternating Love Letter Chapters along fine ink thread */
          <div
            data-kn-story-layout="alternating"
            className="relative max-w-4xl mx-auto space-y-8 md:space-y-10"
          >
            <span
              aria-hidden="true"
              className="hidden md:block absolute top-4 bottom-4 left-1/2 -translate-x-px w-px bg-[var(--lt-rule)]"
            />
            {items.map((item, idx) => {
              const isRight = idx % 2 === 1;
              return (
                <TemplateReveal
                  key={item.id || idx}
                  personality="letter"
                  delay={idx * 0.06}
                  className={`relative md:w-[calc(50%-1.75rem)] ${isRight ? "md:ml-auto" : ""}`}
                >
                  <span
                    aria-hidden="true"
                    className={`hidden md:block absolute top-8 h-2.5 w-2.5 rotate-45 bg-[var(--lt-wax)] ${
                      isRight ? "-left-[2.08rem]" : "-right-[2.08rem]"
                    }`}
                  />
                  <article className="lt-story-sheet">
                    <div className="p-6 sm:p-8 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-[var(--lt-rule-soft)] pb-2.5">
                        <span className="lt-script text-xl sm:text-2xl text-[var(--lt-wax)] leading-none">
                          Surat 0{idx + 1}
                        </span>
                        <span className="lt-mono text-[9.5px] text-[var(--lt-muted)] lt-num">
                          {item.date}
                        </span>
                      </div>
                      <h3 className="lt-display text-2xl sm:text-[1.7rem] leading-tight text-[var(--lt-ink)]">
                        {item.title}
                      </h3>
                      <p className="lt-body text-[0.98rem] text-[var(--lt-ink-soft)] leading-relaxed">
                        {item.description}
                      </p>
                      <p className="lt-script text-lg text-[var(--lt-rose)] pt-1">
                        — tersimpan rapi dalam ingatan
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

export function LetterGallery(props: TemplateGalleryProps) {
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
      data-kn-template-component="letter-gallery"
      className="lt-section lt-surface-blush border-t border-[var(--lt-rule)]"
    >
      <div className="lt-container">
        <LetterHeader
          scriptNote="Potongan foto di antara halaman"
          eyebrow="Bagian 04 · Scrapbook"
          title={sectionLabel}
          subtitle="Polaroid kenangan kecil yang kami selipkan di dalam amplop ini."
        />

        {gallery.length === 0 ? (
          <div className="border border-dashed border-[var(--lt-rule)] p-10 text-center bg-[var(--lt-card)]">
            <p className="lt-body text-sm text-[var(--lt-muted)]">
              Belum ada foto galeri yang ditampilkan.
            </p>
          </div>
        ) : variant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={setSelectedIndex}
            frameClassName="lt-polaroid"
            imageClassName="object-cover object-top lt-photo-warm"
            arrowClassName="bg-[var(--lt-card)]/95 border border-[var(--lt-rule)] text-[var(--lt-ink)] hover:border-[var(--lt-wax)]"
            counterClassName="lt-mono text-[10px] text-[var(--lt-ink-soft)] lt-num shrink-0"
          />
        ) : variant === "masonry" ? (
          <div
            data-kn-gallery-layout="masonry"
            className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-7 pt-2"
          >
            {gallery.map((photo, idx) => {
              const src = photo.src?.trim() || "";
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;
              const aspectClass = resolveGalleryAspectClass(photo.aspect, "aspect-[4/5]");

              return (
                <figure
                  key={`${String(photo.id)}-${idx}`}
                  className={`break-inside-avoid lt-polaroid ${POLAROID_TILTS[idx % POLAROID_TILTS.length]}`}
                >
                  <span className="lt-tape" aria-hidden="true" />
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat foto ${photo.alt || idx + 1}`}
                    className={`relative block w-full overflow-hidden bg-[var(--lt-linen)] cursor-pointer ${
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
                        className="object-cover object-top lt-photo-warm"
                        style={mediaCss.imgStyle}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        placeholder={blur ? "blur" : "empty"}
                        blurDataURL={blur}
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xs text-[var(--lt-muted)]">
                        Foto belum tersedia
                      </span>
                    )}
                  </button>
                  {photo.alt && (
                    <figcaption className="pt-2.5 flex items-baseline justify-between gap-2">
                      <span className="lt-script text-lg text-[var(--lt-ink-soft)] truncate">
                        {photo.alt}
                      </span>
                      <span className="lt-mono text-[9px] text-[var(--lt-muted)] lt-num shrink-0">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        ) : (
          /* Default Scrapbook Polaroid Collage */
          <div
            data-kn-gallery-layout="grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-3"
          >
            {gallery.map((photo, idx) => {
              const isHero = hasLeadHero && idx === 0;
              const src = photo.src?.trim() || "";
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;
              const spanClass = isHero ? "sm:col-span-2 lg:col-span-2" : "";
              const fallbackAspect = isHero ? "aspect-[16/10]" : "aspect-[4/5]";

              return (
                <figure
                  key={`${String(photo.id)}-${idx}`}
                  className={`${spanClass} lt-polaroid ${POLAROID_TILTS[idx % POLAROID_TILTS.length]}`}
                >
                  <span className="lt-tape" aria-hidden="true" />
                  <button
                    type="button"
                    data-kn-hero={isHero ? "true" : undefined}
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat foto ${photo.alt || idx + 1}`}
                    className={`relative block w-full overflow-hidden bg-[var(--lt-linen)] cursor-pointer ${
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
                        } lt-photo-warm`}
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
                      <span className="flex h-full w-full items-center justify-center text-xs text-[var(--lt-muted)]">
                        Foto belum tersedia
                      </span>
                    )}
                  </button>
                  <figcaption className="pt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                    <span className="lt-script text-lg text-[var(--lt-ink-soft)] truncate">
                      {photo.alt || `Kenangan ${idx + 1}`}
                    </span>
                    <span className="lt-mono text-[9px] text-[var(--lt-muted)] lt-num shrink-0">
                      #{String(idx + 1).padStart(2, "0")}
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

export function LetterRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="letter-rsvp"
      className="lt-section lt-surface-cream border-t border-[var(--lt-rule)]"
    >
      <div className="lt-container">
        <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.18fr] gap-10 lg:gap-14 items-start">
          <div className="space-y-5">
            <LetterHeader
              scriptNote="Balas surat kami"
              eyebrow="Bagian 05 · Carte de Réponse"
              title={ctrl.sectionLabel}
              subtitle={ctrl.subtitle}
            />
            <div className="border-t border-[var(--lt-rule)] pt-4 space-y-1.5">
              <p className="lt-mono text-[10px] text-[var(--lt-wax)]">Acara Utama</p>
              <p className="lt-display text-2xl text-[var(--lt-ink)]">{ctrl.mainEventTitle}</p>
            </div>
            <div className="hidden lg:block pt-2">
              <LetterRoseBudSpray sway className="lt-edge-orn w-32 h-auto opacity-85" />
            </div>
          </div>

          <div className="relative overflow-hidden border border-[var(--lt-rule)] lt-surface-card p-6 sm:p-10 shadow-[0_22px_48px_-32px_rgba(45,31,33,0.28)]">
            <LetterPressedPetals className="hidden sm:block lt-edge-orn absolute -left-4 -bottom-4 w-24 h-auto opacity-45 rotate-12 z-0" />
            <div className="relative z-10 border-b border-[var(--lt-rule-soft)] pb-4 mb-6 flex items-center justify-between gap-3">
              <div>
                <p className="lt-mono text-[9.5px] text-[var(--lt-muted)]">Carte de Réponse</p>
                <p className="lt-script text-xl text-[var(--lt-wax)] leading-tight">
                  Mohon beri kabar kehadiran Anda
                </p>
              </div>
              <LetterPostmarkRing
                label="BALASAN"
                subLabel="RSVP"
                dateLabel="REPLY"
                className="hidden sm:block lt-edge-orn w-16 h-16 opacity-60 shrink-0 rotate-6"
              />
            </div>

            {ctrl.submitted ? (
              <div role="status" aria-live="polite" className="py-10 text-center space-y-3">
                <Check size={28} className="mx-auto text-[var(--lt-wax)]" aria-hidden="true" />
                <p className="lt-display text-2xl text-[var(--lt-ink)]">
                  Terima Kasih, Balasan Anda Telah Kami Terima
                </p>
                <p className="lt-body text-sm sm:text-[0.98rem] text-[var(--lt-ink-soft)]">
                  Dengan senang hati kami menantikan kehadiran Anda.
                </p>
              </div>
            ) : (
              <form onSubmit={ctrl.handleSubmit} className="space-y-6" noValidate>
                <div>
                  <label
                    htmlFor="lt-rsvp-name"
                    className="lt-mono text-[10px] text-[var(--lt-ink-soft)] block mb-1"
                  >
                    Nama Tamu Undangan
                  </label>
                  <input
                    id="lt-rsvp-name"
                    name="name"
                    type="text"
                    value={ctrl.formData.name}
                    onChange={ctrl.handleFieldChange}
                    placeholder="Tuliskan nama Anda"
                    className={INPUT_CLASS}
                    aria-invalid={Boolean(ctrl.errors.name)}
                    disabled={ctrl.isEditorMode}
                  />
                  {ctrl.errors.name && (
                    <p role="alert" className="text-xs text-[var(--lt-wax-deep)] mt-1.5 font-medium">
                      {ctrl.errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <p className="lt-mono text-[10px] text-[var(--lt-ink-soft)] mb-3">
                    Konfirmasi Kehadiran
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
                          className={`min-h-[44px] px-4 border lt-mono text-[10.5px] transition-colors cursor-pointer ${
                            active
                              ? "bg-[var(--lt-wax-deep)] text-[var(--lt-on-wax)] border-[var(--lt-wax-deep)]"
                              : "bg-transparent text-[var(--lt-ink)] border-[var(--lt-rule)] hover:border-[var(--lt-wax)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {ctrl.errors.attendance && (
                    <p role="alert" className="text-xs text-[var(--lt-wax-deep)] mt-1.5 font-medium">
                      {ctrl.errors.attendance}
                    </p>
                  )}
                </div>

                {ctrl.formData.attendance === "attending" && (
                  <div>
                    <label
                      htmlFor="lt-rsvp-count"
                      className="lt-mono text-[10px] text-[var(--lt-ink-soft)] block mb-1"
                    >
                      Jumlah Kehadiran
                    </label>
                    <select
                      id="lt-rsvp-count"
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
                    htmlFor="lt-rsvp-msg"
                    className="lt-mono text-[10px] text-[var(--lt-ink-soft)] block mb-1"
                  >
                    Catatan Kecil untuk Kami
                  </label>
                  <textarea
                    id="lt-rsvp-msg"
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
                  <p role="alert" className="text-xs text-[var(--lt-wax-deep)] font-medium">
                    {ctrl.submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={ctrl.isLoading || ctrl.isEditorMode}
                  className="lt-btn-wax w-full sm:w-auto"
                >
                  <Send size={13} aria-hidden="true" />
                  <span>{ctrl.isLoading ? "Mengirim..." : "Kirim Balasan"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function LetterDigitalGift(props: TemplateDigitalGiftProps) {
  const ctrl = useDigitalGiftController(props);
  if (ctrl.allMethods.length === 0) return null;

  return (
    <section
      id="gift"
      data-kn-template-component="letter-digital-gift"
      className="lt-section lt-surface-linen border-t border-[var(--lt-rule)]"
    >
      <div className="lt-container max-w-2xl text-center">
        <LetterHeader
          scriptNote="Amplop tanda kasih"
          eyebrow="Bagian 06 · Tanda Kasih"
          title={ctrl.sectionLabel}
          subtitle={ctrl.note}
          align="center"
        />

        {!ctrl.isRevealed ? (
          <div className="relative max-w-md mx-auto lt-envelope-body p-8 sm:p-11 space-y-5">
            <div className="lt-envelope-pocket" aria-hidden="true" />
            <LetterPressedPetals className="hidden sm:block lt-edge-orn absolute -left-8 -bottom-5 w-24 h-auto opacity-75 -rotate-12 z-20" />
            <LetterPostmarkRing className="hidden sm:block lt-edge-orn absolute right-3 top-3 w-14 h-14 opacity-45 rotate-12 z-20" />
            <div className="relative z-10 flex flex-col items-center gap-4">
              <LetterWaxSeal size={74} />
              <p className="lt-script text-xl text-[var(--lt-ink-soft)]">
                Tersegel dengan rasa terima kasih
              </p>
              <button
                type="button"
                aria-expanded="false"
                onClick={() => ctrl.setIsRevealed(true)}
                className="lt-btn-outline w-full sm:w-auto"
              >
                Buka Amplop Tanda Kasih
              </button>
            </div>
          </div>
        ) : (
          <div className="border border-[var(--lt-rule)] lt-surface-card p-6 sm:p-10 space-y-6">
            <p className="lt-body text-sm sm:text-[0.98rem] text-[var(--lt-ink-soft)]">
              {ctrl.revealedSubtitle}
            </p>

            <div className="flex justify-center gap-6 border-b border-[var(--lt-rule)]">
              {ctrl.owners.map((owner) => {
                const active = ctrl.activeOwner === owner.id;
                return (
                  <button
                    key={owner.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => ctrl.setActiveOwner(owner.id)}
                    className={`min-h-[44px] px-2 lt-mono text-[10.5px] border-b-2 transition-colors cursor-pointer ${
                      active
                        ? "border-[var(--lt-wax)] text-[var(--lt-ink)] font-medium"
                        : "border-transparent text-[var(--lt-muted)] hover:text-[var(--lt-ink)]"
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
                  className="border border-[var(--lt-rule-soft)] lt-surface-cream p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="lt-mono text-[10px] text-[var(--lt-wax)]">{m.label}</p>
                    <p className="lt-display text-xl text-[var(--lt-ink)] lt-num break-all">
                      {m.accountNumber}
                    </p>
                    <p className="lt-body text-sm text-[var(--lt-ink-soft)] break-words">
                      a.n. {m.accountHolder}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => ctrl.copyValue(m.accountNumber, m.id)}
                    aria-label={`Salin nomor rekening ${m.label}`}
                    className="lt-btn-outline shrink-0"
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

export function LetterWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const combined = [...ctrl.pinnedWishes, ...ctrl.regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="letter-wishes"
      className="lt-section lt-surface-cream border-t border-[var(--lt-rule)]"
    >
      <div className="lt-container">
        <LetterHeader
          scriptNote="Titipkan pesan manis"
          eyebrow="Bagian 07 · Kartu Pos Ucapan"
          title={ctrl.sectionLabel}
          subtitle="Tuliskan doa dan ucapan hangat untuk kami simpan selamanya."
        />

        <div className="lt-wishes-grid">
          <form
            onSubmit={ctrl.handleSubmit}
            className="relative overflow-hidden border border-[var(--lt-rule)] lt-surface-card p-6 sm:p-8 space-y-5"
            noValidate
          >
            <LetterPostmarkRing className="hidden sm:block lt-edge-orn absolute right-3 top-3 w-14 h-14 opacity-35 -rotate-12" />
            <div>
              <label
                htmlFor="lt-wish-name"
                className="lt-mono text-[10px] text-[var(--lt-ink-soft)] block mb-1"
              >
                Nama Pengirim
              </label>
              <input
                id="lt-wish-name"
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
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="lt-wish-msg"
                  className="lt-mono text-[10px] text-[var(--lt-ink-soft)]"
                >
                  Isi Kartu Pos
                </label>
                <span className="lt-mono text-[9.5px] text-[var(--lt-muted)] lt-num">
                  {ctrl.newWish.length}/{WISH_MESSAGE_MAX}
                </span>
              </div>
              <textarea
                id="lt-wish-msg"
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
              <p role="alert" className="text-xs text-[var(--lt-wax-deep)] font-medium">
                {ctrl.submitError}
              </p>
            )}
            {ctrl.submitted && (
              <p role="status" aria-live="polite" className="text-xs text-[var(--lt-wax)] font-medium">
                Terima kasih, kartu pos Anda telah terkirim.
              </p>
            )}

            <button
              type="submit"
              disabled={ctrl.isLoading || ctrl.isEditorMode}
              className="lt-btn-wax w-full"
            >
              <Send size={13} aria-hidden="true" />
              <span>{ctrl.isLoading ? "Mengirim..." : "Kirim Ucapan"}</span>
            </button>
          </form>

          <div className="space-y-4">
            {ctrl.effectiveIsFetching ? (
              <div className="border border-[var(--lt-rule)] p-8 text-center lt-surface-card">
                <p className="lt-body text-sm text-[var(--lt-muted)]">Memuat kartu ucapan...</p>
              </div>
            ) : combined.length === 0 ? (
              <div className="border border-dashed border-[var(--lt-rule)] p-8 text-center lt-surface-card">
                <p className="lt-body text-sm text-[var(--lt-muted)]">
                  Jadilah pengirim pertama yang meninggalkan doa hangat.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {combined.map((wish) => (
                  <article
                    key={wish.id}
                    className="border border-[var(--lt-rule)] lt-surface-card p-5 flex flex-col justify-between gap-4"
                  >
                    <p className="lt-body text-[0.96rem] text-[var(--lt-ink-soft)] leading-relaxed break-words">
                      &ldquo;{wish.message}&rdquo;
                    </p>
                    <div className="pt-2.5 border-t border-[var(--lt-rule-soft)] flex items-baseline justify-between gap-2">
                      <span className="lt-script text-xl text-[var(--lt-ink)] truncate">
                        {wish.name}
                      </span>
                      <span className="lt-mono text-[9px] text-[var(--lt-muted)] lt-num shrink-0">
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

export function LetterClosing(props: TemplateClosingProps) {
  const runtime = useInvitationRuntime();
  const eyebrow = props.eyebrow?.trim() || "Dengan cinta,";
  const message =
    props.message?.trim() ||
    "Terima kasih telah membaca surat kecil kami dan menjadi bagian dari bab terindah dalam hidup kami.";
  const signatureHeading =
    props.signatureHeading !== undefined
      ? props.signatureHeading.trim()
      : runtime.coupleNames?.trim() || "";
  const familyNote = props.familyNote?.trim() || "";
  const monogram = props.monogram?.trim() || "";

  return (
    <section
      id="closing"
      data-kn-template-component="letter-closing"
      className="lt-surface-blush border-t border-[var(--lt-rule)]"
    >
      <div className="relative z-10 lt-container max-w-2xl py-16 sm:py-22 text-center space-y-6">
        <div className="relative mx-auto inline-flex items-center justify-center w-48 sm:w-56 h-28 sm:h-32">
          <LetterRoseBudSpray
            sway
            className="hidden sm:block lt-edge-orn absolute left-3 bottom-1 w-20 h-auto -rotate-16 opacity-80 z-0"
          />
          <LetterBotanicalRose sway className="relative z-10 w-24 sm:w-28 h-24 sm:h-28 opacity-95" />
          <LetterPressedPetals
            drift
            className="hidden sm:block lt-edge-orn absolute right-2 bottom-2 w-20 h-auto rotate-14 opacity-72 z-0"
          />
        </div>

        <div className="space-y-4">
          <p className="lt-body text-sm sm:text-[1.06rem] text-[var(--lt-ink-soft)] leading-relaxed">
            {message}
          </p>
          <p className="lt-script text-2xl sm:text-3xl text-[var(--lt-wax)] pt-2">{eyebrow}</p>
          {signatureHeading && (
            <h2 className="lt-script text-[clamp(2.4rem,6vw,4.1rem)] leading-[1.15] text-[var(--lt-ink)]">
              {signatureHeading}
            </h2>
          )}
          {familyNote && (
            <p className="lt-mono text-[10px] text-[var(--lt-muted)] pt-1">{familyNote}</p>
          )}
        </div>

        <div className="flex flex-col items-center gap-4 pt-2">
          <LetterWaxSeal monogram={monogram || undefined} size={66} />
          <LetterInkFlourish className="w-48 sm:w-56 h-auto opacity-80" />
        </div>
      </div>
    </section>
  );
}
