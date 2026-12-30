"use client";

import Image from "next/image";
import { Check, Copy, Mail, Navigation, Send } from "lucide-react";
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
  RivieraAmalfiVilla,
  RivieraCitrusBlossom,
  RivieraLemonBranch,
  RivieraMajolicaCorner,
  RivieraMajolicaRibbon,
  RivieraPostmarkStamp,
  RivieraSunEmblem,
  RivieraWaveRule,
} from "./RivieraMotifs";

function SectionHeader({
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
    <div className={`mb-10 sm:mb-12 ${isCenter ? "text-center max-w-2xl mx-auto" : "max-w-2xl"}`}>
      <div
        className={`flex items-center gap-3 mb-2.5 ${
          isCenter ? "justify-center" : "justify-start"
        }`}
      >
        <span className="rv-mono text-[10px] text-[var(--rv-terra)] font-medium">
          {index} &middot; {eyebrow}
        </span>
        <span className="h-px w-8 bg-[var(--rv-lemon)]" aria-hidden="true" />
      </div>
      <h2 className="rv-display text-[clamp(1.95rem,4.4vw,3.1rem)] leading-[1.06] text-[var(--rv-ink)]">
        {title}
      </h2>
      {subtitle && (
        <p className="rv-body text-sm sm:text-[0.95rem] text-[var(--rv-ink-soft)] mt-3">
          {subtitle}
        </p>
      )}
    </div>
  );
}

const INPUT_CLASS =
  "w-full border-b border-[var(--rv-rule)] bg-transparent py-2.5 text-sm text-[var(--rv-ink)] placeholder:text-[var(--rv-muted)] focus:border-[var(--rv-sea-deep)] focus:outline-none min-h-[44px] rounded-none";

export function RivieraStory(props: TemplateStoryProps) {
  const sectionLabel = props.sectionLabel ?? "Kisah Perjalanan";
  const subtitle =
    props.subtitle?.trim() ||
    "Catatan demi catatan kecil yang menuntun langkah kami menuju pelabuhan yang sama.";
  const items = props.items ?? [];
  const variant = props.layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-template-component="riviera-story"
      className="rv-section relative overflow-hidden rv-surface-limestone"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--rv-limestone)]/86"
      />

      <div className="relative z-10 rv-container">
        <SectionHeader
          index="03"
          eyebrow="Diario di Viaggio"
          title={sectionLabel}
          subtitle={subtitle}
        />

        {items.length === 0 ? (
          <div className="border border-dashed border-[var(--rv-rule)] p-8 text-center">
            <p className="rv-body text-sm text-[var(--rv-muted)]">
              Catatan kisah cinta belum ditambahkan.
            </p>
          </div>
        ) : variant === "stacked" ? (
          <div data-kn-story-layout="stacked" className="max-w-2xl mx-auto space-y-6">
            {items.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="riviera" delay={idx * 0.05}>
                <article className="rv-stamp-mat">
                  <div className="p-5 sm:p-7 space-y-2.5 bg-[var(--rv-card)]">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--rv-rule-soft)] pb-2">
                      <span className="rv-mono text-[10px] text-[var(--rv-terra)]">
                        Capitolo {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="rv-mono text-[10px] text-[var(--rv-sea-deep)] rv-num">
                        {item.date}
                      </span>
                    </div>
                    <h3 className="rv-display text-2xl text-[var(--rv-ink)]">{item.title}</h3>
                    <p className="rv-body text-sm sm:text-base text-[var(--rv-ink-soft)]">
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
            className="max-w-3xl space-y-6 border-l border-[var(--rv-sea-deep)]/30 pl-6 sm:pl-8"
          >
            {items.map((item, idx) => (
              <TemplateReveal key={item.id || idx} personality="riviera" delay={idx * 0.05}>
                <article className="relative border border-[var(--rv-rule)] rv-surface-card p-6 space-y-2">
                  <span className="rv-mono text-[10px] text-[var(--rv-sea-deep)] rv-num block">
                    {item.date}
                  </span>
                  <h3 className="rv-display text-2xl text-[var(--rv-ink)]">{item.title}</h3>
                  <p className="rv-body text-sm text-[var(--rv-ink-soft)]">{item.description}</p>
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : (
          /* Default Alternating Travel Chapter Postcards */
          <div data-kn-story-layout="alternating" className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {items.map((item, idx) => (
              <TemplateReveal
                key={item.id || idx}
                personality="riviera"
                delay={idx * 0.06}
                className={idx % 2 === 1 ? "md:mt-8" : ""}
              >
                <article className="relative rv-stamp-mat h-full">
                  <div className="relative overflow-hidden h-full border border-[var(--rv-rule-soft)] p-6 sm:p-7 flex flex-col justify-between gap-4 bg-[var(--rv-card)]">
                    {idx % 2 === 0 ? (
                      <RivieraPostmarkStamp className="absolute -right-2 -top-2 w-14 h-14 opacity-30 rotate-12 z-0" />
                    ) : (
                      <RivieraMajolicaCorner
                        flip="xy"
                        className="hidden sm:block rv-edge-orn absolute right-0 bottom-0 w-12 h-12 opacity-35 z-0"
                      />
                    )}
                    <div className="relative z-10 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="rv-mono text-[10px] text-[var(--rv-terra)]">
                          Kartu Pos {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="rv-mono text-[10px] text-[var(--rv-sea-deep)] rv-num pr-8 sm:pr-10">
                          {item.date}
                        </span>
                      </div>
                      <h3 className="rv-display text-2xl sm:text-[1.75rem] leading-tight text-[var(--rv-ink)]">
                        {item.title}
                      </h3>
                      <p className="rv-body text-sm sm:text-[0.95rem] text-[var(--rv-ink-soft)]">
                        {item.description}
                      </p>
                    </div>
                    <div className="relative z-10 pt-2 border-t border-[var(--rv-rule-soft)] flex items-center justify-between">
                      <span className="rv-mono text-[9px] text-[var(--rv-muted)]">
                        Costiera Italiana
                      </span>
                      <Navigation
                        size={12}
                        className="text-[var(--rv-sea-deep)] rotate-45"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </article>
              </TemplateReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function RivieraGallery(props: TemplateGalleryProps) {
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
      data-kn-template-component="riviera-gallery"
      className="rv-section rv-surface-sand border-t border-[var(--rv-rule)]"
    >
      <div className="rv-container">
        <SectionHeader
          index="04"
          eyebrow="Album Foto"
          title={sectionLabel}
          subtitle="Potret perjalanan berdua yang direkam di bawah mentari hangat."
        />

        {gallery.length === 0 ? (
          <div className="border border-dashed border-[var(--rv-rule)] p-10 text-center bg-[var(--rv-card)]">
            <p className="rv-body text-sm text-[var(--rv-muted)]">
              Belum ada foto galeri yang ditampilkan.
            </p>
          </div>
        ) : variant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={setSelectedIndex}
            frameClassName="rv-stamp-mat"
            imageClassName="object-cover object-top rv-photo-sunlit"
            arrowClassName="bg-[var(--rv-card)]/95 border border-[var(--rv-rule)] text-[var(--rv-ink)] hover:border-[var(--rv-sea-deep)]"
            counterClassName="rv-mono text-[10px] text-[var(--rv-ink-soft)] rv-num shrink-0"
          />
        ) : variant === "masonry" ? (
          <div
            data-kn-gallery-layout="masonry"
            className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5"
          >
            {gallery.map((photo, idx) => {
              const src = photo.src?.trim() || "";
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;
              const aspectClass = resolveGalleryAspectClass(photo.aspect, "aspect-[4/5]");

              return (
                <figure key={`${String(photo.id)}-${idx}`} className="break-inside-avoid rv-stamp-mat">
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat foto ${photo.alt || idx + 1}`}
                    className={`rv-photo-hover relative block w-full overflow-hidden bg-[var(--rv-limestone)] cursor-pointer ${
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
                        className="object-cover object-top rv-photo-sunlit"
                        style={mediaCss.imgStyle}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        placeholder={blur ? "blur" : "empty"}
                        blurDataURL={blur}
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xs text-[var(--rv-muted)]">
                        Foto belum tersedia
                      </span>
                    )}
                  </button>
                  {photo.alt && (
                    <figcaption className="pt-2.5 flex items-center justify-between gap-2 rv-mono text-[9px] text-[var(--rv-muted)]">
                      <span className="truncate">{photo.alt}</span>
                      <span className="rv-num shrink-0">{String(idx + 1).padStart(2, "0")}</span>
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        ) : (
          /* Default Mediterranean Multi-Ratio Editorial Spread */
          <div data-kn-gallery-layout="grid" className="rv-gallery-grid">
            {gallery.map((photo, idx) => {
              const isHero = hasLeadHero && idx === 0;
              const src = photo.src?.trim() || "";
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;
              const spanClass = isHero
                ? "col-span-2 sm:col-span-7 lg:col-span-7"
                : hasLeadHero && idx === 1
                  ? "col-span-2 sm:col-span-5 lg:col-span-5"
                  : "col-span-1 sm:col-span-6 lg:col-span-4";
              const fallbackAspect = isHero
                ? "aspect-[4/3] sm:aspect-[5/4]"
                : "aspect-[4/5]";

              return (
                <figure key={`${String(photo.id)}-${idx}`} className={spanClass}>
                  <div className="rv-stamp-mat">
                    <button
                      type="button"
                      data-kn-hero={isHero ? "true" : undefined}
                      disabled={!src}
                      onClick={() => src && setSelectedIndex(idx)}
                      aria-label={`Lihat foto ${photo.alt || idx + 1}`}
                      className={`rv-photo-hover relative block w-full overflow-hidden bg-[var(--rv-limestone)] cursor-pointer ${
                        isHero ? "rv-portal-frame" : ""
                      } ${mediaCss.hasAspectOverride ? "" : fallbackAspect}`}
                      style={mediaCss.containerStyle}
                    >
                      {src ? (
                        <Image
                          src={src}
                          alt={photo.alt || `Foto ${idx + 1}`}
                          fill
                          unoptimized={unoptimized}
                          className={`${
                            isHero ? "object-cover object-[center_22%]" : "object-cover object-top"
                          } rv-photo-sunlit`}
                          style={mediaCss.imgStyle}
                          sizes={
                            isHero
                              ? "(max-width: 640px) 100vw, 60vw"
                              : "(max-width: 640px) 50vw, 33vw"
                          }
                          placeholder={blur ? "blur" : "empty"}
                          blurDataURL={blur}
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-xs text-[var(--rv-muted)]">
                          Foto belum tersedia
                        </span>
                      )}
                    </button>
                    <figcaption className="pt-2.5 flex items-center justify-between gap-2 rv-mono text-[9.5px] text-[var(--rv-muted)]">
                      <span className="truncate">{photo.alt || `Tavola ${idx + 1}`}</span>
                      <span className="rv-num shrink-0">{String(idx + 1).padStart(2, "0")}</span>
                    </figcaption>
                  </div>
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

export function RivieraRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="riviera-rsvp"
      className="rv-section rv-surface-limestone border-t border-[var(--rv-rule)]"
    >
      <div className="rv-container">
        <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-10 lg:gap-14 items-start">
          {/* Concierge Info Rail */}
          <div className="space-y-5">
            <SectionHeader
              index="05"
              eyebrow="Cartolina RSVP"
              title={ctrl.sectionLabel}
              subtitle={ctrl.subtitle}
            />
            <div className="border-t border-[var(--rv-rule)] pt-4 space-y-2">
              <p className="rv-mono text-[10px] text-[var(--rv-sea-deep)]">
                Acara Utama
              </p>
              <p className="rv-display text-2xl text-[var(--rv-ink)]">{ctrl.mainEventTitle}</p>
            </div>
            <div className="hidden lg:block pt-2">
              <RivieraCitrusBlossom className="rv-edge-orn w-40 h-auto opacity-90" sway />
            </div>
          </div>

          {/* Correspondence Card */}
          <div className="relative rv-stamp-mat">
            <RivieraMajolicaCorner className="hidden sm:block rv-edge-orn absolute left-0 top-0 w-14 h-14 opacity-55 z-10" />
            <RivieraMajolicaCorner flip="xy" className="hidden sm:block rv-edge-orn absolute right-0 bottom-0 w-14 h-14 opacity-50 z-10" />
            <div className="relative border border-[var(--rv-rule-soft)] p-6 sm:p-10 bg-[var(--rv-card)]">
              {ctrl.submitted ? (
                <div role="status" aria-live="polite" className="py-10 text-center space-y-3">
                  <Check
                    size={28}
                    className="mx-auto text-[var(--rv-sea-deep)]"
                    aria-hidden="true"
                  />
                  <p className="rv-display text-2xl text-[var(--rv-ink)]">
                    Grazie! Konfirmasi Anda Telah Dicatat
                  </p>
                  <p className="rv-body text-sm text-[var(--rv-ink-soft)]">
                    Kami menantikan kehadiran Anda dalam perayaan bahagia ini.
                  </p>
                </div>
              ) : (
                <form onSubmit={ctrl.handleSubmit} className="space-y-6" noValidate>
                  <div>
                    <label
                      htmlFor="rv-rsvp-name"
                      className="rv-mono text-[10px] text-[var(--rv-ink-soft)] block mb-1"
                    >
                      Nama Tamu Undangan
                    </label>
                    <input
                      id="rv-rsvp-name"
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
                      <p role="alert" className="text-xs text-[var(--rv-terra)] mt-1.5 font-medium">
                        {ctrl.errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="rv-mono text-[10px] text-[var(--rv-ink-soft)] mb-3">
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
                            className={`min-h-[44px] px-4 border rv-mono text-[10.5px] transition-colors cursor-pointer ${
                              active
                                ? "bg-[var(--rv-sea-deep)] text-[var(--rv-on-sea)] border-[var(--rv-sea-deep)]"
                                : "bg-transparent text-[var(--rv-ink)] border-[var(--rv-rule)] hover:border-[var(--rv-sea-deep)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {ctrl.errors.attendance && (
                      <p role="alert" className="text-xs text-[var(--rv-terra)] mt-1.5 font-medium">
                        {ctrl.errors.attendance}
                      </p>
                    )}
                  </div>

                  {ctrl.formData.attendance === "attending" && (
                    <div>
                      <label
                        htmlFor="rv-rsvp-count"
                        className="rv-mono text-[10px] text-[var(--rv-ink-soft)] block mb-1"
                      >
                        Jumlah Kehadiran
                      </label>
                      <select
                        id="rv-rsvp-count"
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
                      htmlFor="rv-rsvp-msg"
                      className="rv-mono text-[10px] text-[var(--rv-ink-soft)] block mb-1"
                    >
                      Catatan atau Permintaan Khusus
                    </label>
                    <textarea
                      id="rv-rsvp-msg"
                      name="message"
                      rows={2}
                      value={ctrl.formData.message}
                      onChange={ctrl.handleFieldChange}
                      placeholder="Sampaikan pesan atau kebutuhan khusus..."
                      className={`${INPUT_CLASS} resize-none`}
                      disabled={ctrl.isEditorMode}
                    />
                  </div>

                  {ctrl.submitError && (
                    <p role="alert" className="text-xs text-[var(--rv-terra)] font-medium">
                      {ctrl.submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={ctrl.isLoading || ctrl.isEditorMode}
                    className="rv-btn-primary w-full sm:w-auto"
                  >
                    <Send size={13} aria-hidden="true" />
                    <span>{ctrl.isLoading ? "Mengirim..." : "Kirim Konfirmasi"}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function RivieraDigitalGift(props: TemplateDigitalGiftProps) {
  const ctrl = useDigitalGiftController(props);
  if (ctrl.allMethods.length === 0) return null;

  return (
    <section
      id="gift"
      data-kn-template-component="riviera-digital-gift"
      className="rv-section rv-surface-sand border-t border-[var(--rv-rule)]"
    >
      <div className="rv-container max-w-2xl text-center">
        <SectionHeader
          index="06"
          eyebrow="Dono Nuziale"
          title={ctrl.sectionLabel}
          subtitle={ctrl.note}
          align="center"
        />

        {!ctrl.isRevealed ? (
          <div className="relative rv-stamp-mat max-w-md mx-auto">
            <RivieraMajolicaCorner className="hidden sm:block rv-edge-orn absolute left-0 top-0 w-11 h-11 opacity-55 z-10" />
            <RivieraPostmarkStamp className="absolute right-3 top-3 w-11 h-11 opacity-40 rotate-12 z-10" />
            <div className="relative border border-[var(--rv-rule-soft)] p-8 sm:p-11 bg-[var(--rv-card)] space-y-5">
              <Mail
                size={26}
                strokeWidth={1.35}
                className="mx-auto text-[var(--rv-sea-deep)]"
                aria-hidden="true"
              />
              <p className="rv-mono text-[10px] text-[var(--rv-muted)]">
                Bustina Regalo
              </p>
              <button
                type="button"
                aria-expanded="false"
                onClick={() => ctrl.setIsRevealed(true)}
                className="rv-btn-outline w-full sm:w-auto"
              >
                Buka Tanda Kasih
              </button>
            </div>
          </div>
        ) : (
          <div className="rv-stamp-mat">
            <div className="border border-[var(--rv-rule-soft)] p-6 sm:p-10 bg-[var(--rv-card)] space-y-6">
              <p className="rv-body text-sm text-[var(--rv-ink-soft)]">
                {ctrl.revealedSubtitle}
              </p>

              <div className="flex justify-center gap-6 border-b border-[var(--rv-rule)]">
                {ctrl.owners.map((owner) => {
                  const active = ctrl.activeOwner === owner.id;
                  return (
                    <button
                      key={owner.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => ctrl.setActiveOwner(owner.id)}
                      className={`min-h-[44px] px-2 rv-mono text-[10.5px] border-b-2 transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--rv-sea-deep)] text-[var(--rv-ink)] font-medium"
                          : "border-transparent text-[var(--rv-muted)] hover:text-[var(--rv-ink)]"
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
                    className="border border-[var(--rv-rule)] rv-surface-limestone p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="rv-mono text-[10px] text-[var(--rv-terra)]">{m.label}</p>
                      <p className="rv-display text-xl text-[var(--rv-ink)] rv-num break-all">
                        {m.accountNumber}
                      </p>
                      <p className="rv-body text-xs sm:text-sm text-[var(--rv-ink-soft)] break-words">
                        a.n. {m.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => ctrl.copyValue(m.accountNumber, m.id)}
                      aria-label={`Salin nomor rekening ${m.label}`}
                      className="rv-btn-outline shrink-0"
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
          </div>
        )}
      </div>
    </section>
  );
}

export function RivieraWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const combined = [...ctrl.pinnedWishes, ...ctrl.regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="riviera-wishes"
      className="rv-section rv-surface-limestone border-t border-[var(--rv-rule)]"
    >
      <div className="rv-container">
        <SectionHeader
          index="07"
          eyebrow="Cartoline d'Auguri"
          title={ctrl.sectionLabel}
          subtitle="Kirimkan doa dan pesan terbaik Anda di dinding kartu pos kami."
        />

        <div className="rv-wishes-layout">
          {/* Postcard Composer */}
          <form
            onSubmit={ctrl.handleSubmit}
            className="relative overflow-hidden border border-[var(--rv-rule)] rv-surface-card p-6 sm:p-7 space-y-5"
            noValidate
          >
            <RivieraPostmarkStamp className="hidden sm:block rv-edge-orn absolute right-3 top-3 w-12 h-12 opacity-30 -rotate-12" />
            <div>
              <label
                htmlFor="rv-wish-name"
                className="rv-mono text-[10px] text-[var(--rv-ink-soft)] block mb-1"
              >
                Nama Pengirim
              </label>
              <input
                id="rv-wish-name"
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
                  htmlFor="rv-wish-msg"
                  className="rv-mono text-[10px] text-[var(--rv-ink-soft)]"
                >
                  Ucapan &amp; Doa
                </label>
                <span className="rv-mono text-[9.5px] text-[var(--rv-muted)] rv-num">
                  {ctrl.newWish.length}/{WISH_MESSAGE_MAX}
                </span>
              </div>
              <textarea
                id="rv-wish-msg"
                rows={4}
                maxLength={WISH_MESSAGE_MAX}
                value={ctrl.newWish}
                onChange={(e) => ctrl.setNewWish(e.target.value)}
                placeholder="Tuliskan doa restu hangat..."
                className={`${INPUT_CLASS} resize-none`}
                disabled={ctrl.isEditorMode}
              />
            </div>

            {ctrl.submitError && (
              <p role="alert" className="text-xs text-[var(--rv-terra)] font-medium">
                {ctrl.submitError}
              </p>
            )}
            {ctrl.submitted && (
              <p role="status" aria-live="polite" className="text-xs text-[var(--rv-sea-deep)] font-medium">
                Terima kasih, ucapan Anda telah terkirim.
              </p>
            )}

            <button
              type="submit"
              disabled={ctrl.isLoading || ctrl.isEditorMode}
              className="rv-btn-primary w-full"
            >
              <Send size={13} aria-hidden="true" />
              <span>{ctrl.isLoading ? "Mengirim..." : "Kirim Ucapan"}</span>
            </button>
          </form>

          {/* Postcard Wall */}
          <div className="space-y-4">
            {ctrl.effectiveIsFetching ? (
              <div className="border border-[var(--rv-rule)] p-8 text-center rv-surface-card">
                <p className="rv-body text-sm text-[var(--rv-muted)]">Memuat kartu ucapan...</p>
              </div>
            ) : combined.length === 0 ? (
              <div className="border border-dashed border-[var(--rv-rule)] p-8 text-center rv-surface-card">
                <p className="rv-body text-sm text-[var(--rv-muted)]">
                  Jadilah tamu pertama yang menulis kartu ucapan hangat.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {combined.map((wish) => (
                  <article
                    key={wish.id}
                    className="border border-[var(--rv-rule)] rv-surface-card p-5 flex flex-col justify-between gap-3"
                  >
                    <p className="rv-body text-sm text-[var(--rv-ink-soft)] leading-relaxed break-words">
                      &ldquo;{wish.message}&rdquo;
                    </p>
                    <div className="pt-2.5 border-t border-[var(--rv-rule-soft)] flex items-baseline justify-between gap-2">
                      <span className="rv-display text-base text-[var(--rv-ink)] truncate">
                        {wish.name}
                      </span>
                      <span className="rv-mono text-[9px] text-[var(--rv-muted)] rv-num shrink-0">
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

export function RivieraClosing(props: TemplateClosingProps) {
  const runtime = useInvitationRuntime();
  const eyebrow = props.eyebrow?.trim() || "Arrivederci con Amore";
  const message =
    props.message?.trim() ||
    "Merupakan kebahagiaan besar bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan mengiringi langkah awal kami.";
  const signatureHeading =
    props.signatureHeading !== undefined
      ? props.signatureHeading.trim()
      : runtime.coupleNames?.trim() || "";
  const familyNote = props.familyNote?.trim() || "";
  const monogram = props.monogram?.trim() || "";

  return (
    <section
      id="closing"
      data-kn-template-component="riviera-closing"
      className="rv-surface-sand border-t border-[var(--rv-rule)]"
    >
      <div className="rv-container pt-14 sm:pt-20 pb-12 sm:pb-16 text-center space-y-8">
        <div className="max-w-xl mx-auto space-y-4">
          <RivieraSunEmblem className="w-24 sm:w-28 h-auto mx-auto" drift />
          <p className="rv-mono text-[10px] text-[var(--rv-terra)]">{eyebrow}</p>
          <p className="rv-body text-sm sm:text-base text-[var(--rv-ink-soft)] leading-relaxed">
            {message}
          </p>
        </div>

        <div className="relative max-w-2xl mx-auto">
          <RivieraLemonBranch
            className="hidden sm:block rv-edge-orn absolute -left-10 -bottom-8 w-28 h-auto -scale-x-100 z-20 opacity-95"
            sway
          />
          <RivieraCitrusBlossom
            className="hidden sm:block rv-edge-orn absolute -right-10 -top-8 w-28 h-auto z-20 opacity-90"
            sway
          />
          <div className="rv-stamp-mat">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--rv-limestone)]">
              <RivieraAmalfiVilla className="w-full h-full object-cover" />
            </div>
          </div>
          {monogram && (
            <RivieraPostmarkStamp
              label="GRAZIE"
              subLabel={monogram}
              className="hidden sm:block rv-edge-orn absolute -right-7 -bottom-7 w-22 h-22 opacity-80 rotate-12 z-20"
            />
          )}
        </div>

        <div className="space-y-2 pt-2">
          {signatureHeading && (
            <h2 className="rv-display text-[clamp(2.2rem,5.5vw,3.8rem)] leading-none text-[var(--rv-ink)]">
              {signatureHeading}
            </h2>
          )}
          {familyNote && (
            <p className="rv-mono text-[10px] text-[var(--rv-muted)]">{familyNote}</p>
          )}
          <div className="pt-2 flex justify-center">
            <RivieraWaveRule className="w-32 sm:w-36 h-auto opacity-80" />
          </div>
        </div>
      </div>

      <RivieraMajolicaRibbon />
    </section>
  );
}
