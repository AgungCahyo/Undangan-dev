"use client";

import Image from "next/image";
import { Check, Copy, Lock, Send } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import type {
  TemplateClosingProps,
  TemplateDigitalGiftProps,
  TemplateGalleryProps,
  TemplateRSVPProps,
  TemplateStoryProps,
  TemplateWishesProps,
} from "@/src/templates/shared/contracts";
import {
  TemplateGalleryCarousel,
  TemplateGalleryLightbox,
  WISH_MESSAGE_MAX,
  WISH_NAME_MAX,
  formatWishDate,
  shouldUseUnoptimizedImage,
  useAutoScrollingWishTrack,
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
  NoirCallaSilhouette,
  NoirCinemaCrestSeal,
  NoirCinemaStill,
  NoirFilmRule,
  NoirFilmSprocketMark,
  NoirLightLeak,
  NoirLightLeakCorner,
  NoirSilkRibbonSwirl,
  NoirTimecodeBadge,
} from "./NoirMotifs";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export function NoirStory(props: TemplateStoryProps) {
  const sectionLabel = props.sectionLabel ?? "Kisah Kami";
  const layoutVariant = props.layoutVariant ?? "alternating";
  const items = props.items !== undefined ? props.items : invitation.story;

  return (
    <section
      id="story"
      data-kn-template-component="noir-story"
      className="nr-section nr-surface-charcoal overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#151217]/88"
        opacityClass="opacity-22"
      />

      <NoirSilkRibbonSwirl
        float
        className="nr-edge-orn hidden lg:block absolute top-0 right-4 w-24 h-auto opacity-32 z-[1]"
      />
      <NoirCallaSilhouette
        float
        className="nr-edge-orn hidden lg:block absolute bottom-10 left-4 w-24 h-auto opacity-28 z-[1]"
      />

      <div className="relative z-10 nr-container">
        <TemplateReveal personality="noir" className="mb-12 sm:mb-16 max-w-2xl">
          <div className="flex items-center gap-3">
            <NoirTimecodeBadge reel="REEL 04" label={sectionLabel} />
            <NoirFilmSprocketMark corner="tr" className="w-8 h-auto opacity-45" />
          </div>
          <h2 className="nr-display text-[clamp(2.35rem,5vw,3.9rem)] text-[var(--nr-ivory-bright)] mt-4">
            Babak demi Babak
          </h2>
          {props.subtitle && (
            <p className="nr-body text-[0.98rem] text-[var(--nr-silver)] mt-3">
              {props.subtitle}
            </p>
          )}
        </TemplateReveal>

        {layoutVariant === "stacked" ? (
          <div className="max-w-2xl space-y-10">
            {items.map((item, idx) => (
              <TemplateReveal key={`${item.date}-${idx}`} personality="noir" delay={idx * 0.07}>
                <article className="pb-10 border-b border-[var(--nr-rule-soft)]">
                  <p className="nr-condensed nr-num text-[11px] text-[var(--nr-accent-text)]">
                    ACT {ROMAN[idx] ?? idx + 1} · {item.date}
                  </p>
                  <h3 className="nr-display text-[clamp(1.75rem,3vw,2.3rem)] text-[var(--nr-ivory-bright)] mt-2">
                    {item.title}
                  </h3>
                  <p className="nr-body text-[0.98rem] text-[var(--nr-silver)] mt-3">
                    {item.description}
                  </p>
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : layoutVariant === "timeline" ? (
          <div className="border-t border-[var(--nr-rule)]">
            {items.map((item, idx) => (
              <TemplateReveal key={`${item.date}-${idx}`} personality="noir" delay={idx * 0.06}>
                <article className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-3 sm:gap-8 py-8 border-b border-[var(--nr-rule-soft)]">
                  <p className="nr-mono nr-num text-[11px] text-[var(--nr-accent-text)] pt-1.5">
                    {item.date}
                  </p>
                  <div>
                    <h3 className="nr-display text-[clamp(1.65rem,3vw,2.2rem)] text-[var(--nr-ivory-bright)]">
                      {item.title}
                    </h3>
                    <p className="nr-body text-[0.96rem] text-[var(--nr-silver)] mt-2.5 max-w-2xl">
                      {item.description}
                    </p>
                  </div>
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : (
          <div>
            {items.map((item, idx) => (
              <TemplateReveal key={`${item.date}-${idx}`} personality="noir" delay={idx * 0.07}>
                <article className="nr-act-row">
                  <div>
                    <span className="nr-condensed block text-[1.05rem] text-[var(--nr-accent-text)] tracking-[0.2em]">
                      ACT {ROMAN[idx] ?? idx + 1}
                    </span>
                    <span className="nr-mono nr-num block text-[10px] text-[var(--nr-muted)] mt-1.5">
                      {item.date}
                    </span>
                  </div>
                  <h3 className="nr-display text-[clamp(1.8rem,3.2vw,2.5rem)] text-[var(--nr-ivory-bright)]">
                    {item.title}
                  </h3>
                  <p className="nr-act-desc nr-body text-[0.98rem] text-[var(--nr-silver)]">
                    {item.description}
                  </p>
                </article>
              </TemplateReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function NoirGallery(props: TemplateGalleryProps) {
  const {
    sectionLabel,
    layoutVariant = "grid",
    gallery,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  } = useGalleryLightbox(props);

  const count = gallery.length;

  return (
    <section
      id="gallery"
      data-kn-template-component="noir-gallery"
      className="nr-section nr-surface-obsidian border-t border-[var(--nr-rule-soft)] overflow-hidden"
    >
      <NoirLightLeakCorner
        corner="tr"
        className="absolute top-0 right-0 w-[190px] sm:w-[270px] h-auto opacity-36 z-[1]"
      />
      <NoirFilmSprocketMark
        corner="tl"
        className="nr-edge-orn hidden md:block absolute top-10 left-4 w-16 h-auto opacity-35 z-[1]"
      />
      <div className="relative z-10 nr-container">
        <TemplateReveal personality="noir" className="mb-12 sm:mb-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <NoirTimecodeBadge reel="REEL 05" label={sectionLabel} />
            <h2 className="nr-display text-[clamp(2.35rem,5vw,3.9rem)] text-[var(--nr-ivory-bright)] mt-4">
              Potongan Frame
            </h2>
          </div>
          <p className="nr-mono nr-num text-[10px] text-[var(--nr-muted)]">
            {String(count).padStart(2, "0")} Film Stills
          </p>
        </TemplateReveal>

        {count === 0 ? (
          <div className="border border-[var(--nr-rule)] bg-[var(--nr-card)] py-16 text-center">
            <p className="nr-mono text-[11px] text-[var(--nr-muted)]">
              Belum ada foto yang diunggah
            </p>
          </div>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameClassName="border border-[var(--nr-rule)] bg-[#110e13]"
            arrowClassName="bg-[#141016]/90 border border-[var(--nr-rule)] text-[var(--nr-ivory)] hover:border-[var(--nr-accent-text)]"
            activeThumbClassName="border-[var(--nr-accent-text)] ring-1 ring-[var(--nr-accent-text)] opacity-100"
            inactiveThumbClassName="border-[var(--nr-rule-soft)] opacity-60 hover:opacity-100"
            counterClassName="nr-mono nr-num text-[10px] text-[var(--nr-silver)] shrink-0"
          />
        ) : (
          <div className="nr-gallery-grid">
            {gallery.map((photo, idx) => {
              const src = photo.src?.trim() || "";
              const unoptimized = shouldUseUnoptimizedImage(src);
              const blur = !unoptimized && src ? getBlurDataURL(src) : undefined;
              const isHero = count > 2 && idx === 0;
              const spanClass =
                count <= 2
                  ? "nr-gallery-half"
                  : layoutVariant === "masonry"
                    ? idx % 4 === 0
                      ? "nr-gallery-lead"
                      : idx % 4 === 1
                        ? "nr-gallery-side"
                        : "nr-gallery-half"
                    : idx === 0
                      ? "nr-gallery-lead"
                      : idx === 1
                        ? "nr-gallery-side"
                        : count === 4 && idx >= 2
                          ? "nr-gallery-half"
                          : "nr-gallery-third";
              const aspectClass =
                idx === 0 && count > 2
                  ? "aspect-[4/3]"
                  : idx === 1 && count > 2
                    ? "aspect-[4/5]"
                    : count <= 2
                      ? "aspect-[4/3]"
                      : "aspect-[4/5]";

              return (
                <div
                  key={`${String(photo.id)}-${idx}`}
                  data-kn-hero={isHero ? "true" : undefined}
                  className={spanClass}
                >
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Buka foto ${photo.alt || idx + 1}`}
                    className="nr-gallery-btn group"
                  >
                    <div className={`relative w-full overflow-hidden border border-[var(--nr-rule)] bg-[#110e13] nr-viewfinder-frame ${aspectClass}`}>
                      {src ? (
                        <Image
                          src={src}
                          alt={photo.alt || `Frame ${idx + 1}`}
                          fill
                          unoptimized={unoptimized}
                          placeholder={blur ? "blur" : "empty"}
                          blurDataURL={blur}
                          sizes={isHero ? "(max-width: 640px) 92vw, 65vw" : "(max-width: 640px) 92vw, 35vw"}
                          className="object-cover object-[50%_40%] nr-cinema-photo"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="nr-mono text-[10px] text-[var(--nr-muted)]">
                            Kosong
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2.5">
                      <span className="nr-mono nr-num text-[9.5px] text-[var(--nr-muted)] group-hover:text-[var(--nr-accent-text)] transition-colors">
                        STILL {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="nr-body text-[0.78rem] text-[var(--nr-silver)] truncate max-w-[70%]">
                        {photo.alt}
                      </span>
                    </div>
                  </button>
                </div>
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

export function NoirRSVP(props: TemplateRSVPProps) {
  const {
    sectionLabel,
    subtitle,
    mainEventTitle,
    rsvpEvents,
    attendanceOptions,
    formData,
    submitted,
    errors,
    isLoading,
    submitError,
    handleFieldChange,
    setMainAttendance,
    setExtraEventAttendance,
    setGuestCount,
    handleSubmit,
  } = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="noir-rsvp"
      className="nr-section nr-surface-charcoal border-t border-[var(--nr-rule-soft)] overflow-hidden"
    >
      <NoirLightLeakCorner
        corner="bl"
        className="nr-edge-orn hidden sm:block absolute bottom-0 left-0 w-[210px] h-auto opacity-32 z-[1]"
      />
      <div className="relative z-10 nr-container-narrow">
        <TemplateReveal personality="noir" className="mb-10 sm:mb-12 text-center">
          <NoirTimecodeBadge reel="REEL 06" label={sectionLabel} />
          <h2 className="nr-display text-[clamp(2.3rem,5vw,3.75rem)] text-[var(--nr-ivory-bright)] mt-4">
            Konfirmasi Kehadiran
          </h2>
          {subtitle && (
            <p className="nr-body text-[0.95rem] text-[var(--nr-silver)] mt-3 max-w-lg mx-auto">
              {subtitle}
            </p>
          )}
        </TemplateReveal>

        <div className="nr-frame-card p-6 sm:p-10">
          <NoirCinemaCrestSeal className="absolute -top-5 right-4 sm:right-6 w-11 h-11 opacity-90 z-10" />
          {submitted ? (
            <div className="py-10 text-center space-y-3" role="status">
              <p className="nr-mono text-[10px] text-[var(--nr-accent-text)]">
                Tercatat
              </p>
              <h3 className="nr-display text-[2rem] text-[var(--nr-ivory-bright)]">
                Terima Kasih atas Konfirmasi Anda
              </h3>
              <p className="nr-body text-[0.95rem] text-[var(--nr-silver)]">
                Kami menantikan kehadiran Anda dalam malam istimewa kami.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div>
                <label htmlFor="nr-rsvp-name" className="nr-label">
                  Nama Lengkap
                </label>
                <input
                  id="nr-rsvp-name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleFieldChange}
                  placeholder="Masukkan nama Anda"
                  className="nr-input"
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs text-[var(--nr-accent-text)]" role="alert">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <span className="nr-label">{mainEventTitle}</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {attendanceOptions.map((opt) => {
                    const active = formData.attendance === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setMainAttendance(opt.value)}
                        aria-pressed={active}
                        className={`min-h-[46px] px-4 border text-left nr-body text-sm transition-colors cursor-pointer ${
                          active
                            ? "bg-[var(--nr-oxblood)] border-[var(--nr-accent-text)] text-[var(--nr-on-oxblood)]"
                            : "bg-[#110e13] border-[var(--nr-rule)] text-[var(--nr-silver)] hover:border-[var(--nr-silver)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {errors.attendance && (
                  <p className="mt-1.5 text-xs text-[var(--nr-accent-text)]" role="alert">
                    {errors.attendance}
                  </p>
                )}
              </div>

              {formData.attendance === "attending" && (
                <div>
                  <label htmlFor="nr-rsvp-count" className="nr-label">
                    Jumlah Tamu
                  </label>
                  <select
                    id="nr-rsvp-count"
                    name="guestCount"
                    value={formData.guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    className="nr-select nr-num"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={String(n)}>
                        {n} Orang
                      </option>
                    ))}
                  </select>
                  {errors.guestCount && (
                    <p className="mt-1.5 text-xs text-[var(--nr-accent-text)]" role="alert">
                      {errors.guestCount}
                    </p>
                  )}
                </div>
              )}

              {rsvpEvents.length > 0 && (
                <div className="space-y-4 pt-3 border-t border-[var(--nr-rule-soft)]">
                  {rsvpEvents.map((ev) => {
                    const current = formData.eventResponses[ev.id];
                    return (
                      <div key={ev.id}>
                        <span className="nr-label">{ev.title}</span>
                        <div className="grid grid-cols-2 gap-3">
                          {(["attending", "not-attending"] as const).map((status) => {
                            const isSelected = current === status;
                            return (
                              <button
                                key={status}
                                type="button"
                                onClick={() => setExtraEventAttendance(ev.id, status)}
                                aria-pressed={isSelected}
                                className={`min-h-[44px] px-3 border nr-body text-sm transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-[var(--nr-oxblood)] border-[var(--nr-accent-text)] text-[var(--nr-on-oxblood)]"
                                    : "bg-[#110e13] border-[var(--nr-rule)] text-[var(--nr-silver)]"
                                }`}
                              >
                                {status === "attending" ? "Hadir" : "Berhalangan"}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div>
                <label htmlFor="nr-rsvp-message" className="nr-label">
                  Catatan (Opsional)
                </label>
                <textarea
                  id="nr-rsvp-message"
                  name="message"
                  rows={3}
                  value={formData.message}
                  onChange={handleFieldChange}
                  placeholder="Kebutuhan khusus atau pesan singkat"
                  className="nr-textarea resize-none"
                />
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="border border-[var(--nr-accent-line)] bg-[#2b1419] px-4 py-3 text-sm text-[var(--nr-ivory)]"
                >
                  {submitError}
                </p>
              )}

              <button type="submit" disabled={isLoading} className="nr-btn-primary w-full">
                {isLoading ? "Menyimpan..." : "Kirim Konfirmasi"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function NoirDigitalGift(props: TemplateDigitalGiftProps) {
  const {
    sectionLabel,
    note,
    revealedSubtitle,
    owners,
    isRevealed,
    setIsRevealed,
    activeOwner,
    setActiveOwner,
    ownerMethods,
    copiedId,
    copyValue,
  } = useDigitalGiftController(props);

  return (
    <section
      id="gift"
      data-kn-template-component="noir-digital-gift"
      className="nr-section nr-surface-obsidian border-t border-[var(--nr-rule-soft)] overflow-hidden"
    >
      <NoirSilkRibbonSwirl
        flip
        float
        className="nr-edge-orn hidden md:block absolute top-0 left-4 w-22 h-auto opacity-30 z-[1]"
      />
      <div className="relative z-10 nr-container-narrow">
        <TemplateReveal personality="noir" className="text-center mb-10">
          <NoirTimecodeBadge reel="REEL 07" label={sectionLabel} />
          <h2 className="nr-display text-[clamp(2.2rem,4.6vw,3.5rem)] text-[var(--nr-ivory-bright)] mt-4">
            Tanda Kasih
          </h2>
          {note && (
            <p className="nr-body text-[0.95rem] text-[var(--nr-silver)] mt-3 max-w-lg mx-auto">
              {note}
            </p>
          )}
        </TemplateReveal>

        {!isRevealed ? (
          <div className="nr-frame-card p-8 sm:p-10 text-center">
            <NoirCinemaCrestSeal className="w-11 h-11 mx-auto mb-3.5 opacity-85" />
            <Lock size={18} className="mx-auto text-[var(--nr-accent-text)] mb-3" aria-hidden="true" />
            <p className="nr-body text-[0.95rem] text-[var(--nr-silver)] mb-6">
              Detail rekening dan dompet digital disembunyikan demi privasi.
            </p>
            <button
              type="button"
              onClick={() => setIsRevealed(true)}
              className="nr-btn-primary"
            >
              Tampilkan Rekening
            </button>
          </div>
        ) : (
          <div className="nr-frame-card p-6 sm:p-9 space-y-6">
            <p className="nr-body text-sm text-[var(--nr-silver)] text-center">
              {revealedSubtitle}
            </p>

            <div className="grid grid-cols-2 border border-[var(--nr-rule)]">
              {owners.map((o) => {
                const active = activeOwner === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setActiveOwner(o.id)}
                    aria-pressed={active}
                    className={`min-h-[46px] px-3 nr-condensed text-[12px] tracking-[0.18em] transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--nr-oxblood)] text-[var(--nr-on-oxblood)]"
                        : "bg-[#110e13] text-[var(--nr-silver)] hover:text-[var(--nr-ivory)]"
                    }`}
                  >
                    {o.name}
                  </button>
                );
              })}
            </div>

            <div className="space-y-4">
              {ownerMethods.map((m) => {
                const isCopied = copiedId === m.id;
                return (
                  <div
                    key={m.id}
                    className="border border-[var(--nr-rule-soft)] bg-[#110e13] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <span className="nr-mono text-[10px] text-[var(--nr-accent-text)]">
                        {m.label}
                      </span>
                      <p className="nr-condensed nr-num text-[1.4rem] sm:text-[1.6rem] text-[var(--nr-ivory-bright)] tracking-[0.08em] mt-1 break-all">
                        {m.accountNumber}
                      </p>
                      <p className="nr-body text-xs text-[var(--nr-muted)] mt-1">
                        a.n. {m.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyValue(m.accountNumber, m.id)}
                      className="nr-btn-ghost shrink-0"
                    >
                      {isCopied ? (
                        <>
                          <Check size={14} aria-hidden="true" />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} aria-hidden="true" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function NoirWishes(props: TemplateWishesProps) {
  const {
    sectionLabel,
    pinnedWishes,
    regularWishes,
    newWish,
    setNewWish,
    newName,
    setNewName,
    isLoading,
    effectiveIsFetching,
    submitError,
    submitted,
    unavailable,
    handleSubmit,
  } = useWishesController(props);

  const { scrollerRef, pause, resume } = useAutoScrollingWishTrack();
  const displayWishes = [...pinnedWishes, ...regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="noir-wishes"
      className="nr-section nr-surface-charcoal border-t border-[var(--nr-rule-soft)] overflow-hidden"
    >
      <NoirCallaSilhouette
        float
        className="nr-edge-orn hidden md:block absolute top-16 left-4 lg:left-8 w-24 h-auto opacity-30 z-[1]"
      />
      <NoirLightLeakCorner
        corner="br"
        className="absolute bottom-0 right-0 w-[200px] sm:w-[270px] h-auto opacity-32 z-[1]"
      />
      <div className="relative z-10 nr-container">
        <TemplateReveal personality="noir" className="mb-10 sm:mb-12 text-center">
          <NoirTimecodeBadge reel="REEL 08" label={sectionLabel} />
          <h2 className="nr-display text-[clamp(2.3rem,5vw,3.75rem)] text-[var(--nr-ivory-bright)] mt-4">
            Catatan &amp; Doa
          </h2>
        </TemplateReveal>

        <form
          onSubmit={handleSubmit}
          className="nr-frame-card max-w-2xl mx-auto p-6 sm:p-8 space-y-5 mb-12"
        >
          <div>
            <label htmlFor="nr-wish-name" className="nr-label">
              Nama Anda
            </label>
            <input
              id="nr-wish-name"
              type="text"
              maxLength={WISH_NAME_MAX}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tulis nama Anda"
              className="nr-input"
              required
            />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor="nr-wish-body" className="nr-label mb-0">
                Ucapan &amp; Doa
              </label>
              <span className="nr-mono nr-num text-[9.5px] text-[var(--nr-muted)]">
                {newWish.length}/{WISH_MESSAGE_MAX}
              </span>
            </div>
            <textarea
              id="nr-wish-body"
              rows={3}
              maxLength={WISH_MESSAGE_MAX}
              value={newWish}
              onChange={(e) => setNewWish(e.target.value)}
              placeholder="Sampaikan harapan hangat untuk kedua mempelai"
              className="nr-textarea resize-none"
              required
            />
          </div>

          {submitError && (
            <p role="alert" className="border border-[var(--nr-accent-line)] bg-[#2b1419] px-4 py-3 text-sm text-[var(--nr-ivory)]">
              {submitError}
            </p>
          )}
          {submitted && (
            <p role="status" className="text-sm text-[var(--nr-accent-text)]">
              Ucapan Anda telah ditambahkan. Terima kasih!
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || unavailable}
            className="nr-btn-primary w-full sm:w-auto"
          >
            <Send size={14} aria-hidden="true" />
            <span>{isLoading ? "Mengirim..." : "Kirim Ucapan"}</span>
          </button>
        </form>

        {effectiveIsFetching ? (
          <p className="text-center nr-mono text-[10px] text-[var(--nr-muted)]">
            Memuat catatan...
          </p>
        ) : displayWishes.length === 0 ? (
          <p className="text-center nr-body text-sm text-[var(--nr-muted)]">
            Jadilah yang pertama menuliskan doa dan ucapan.
          </p>
        ) : (
          <div
            ref={scrollerRef}
            onMouseEnter={pause}
            onMouseLeave={resume}
            onTouchStart={pause}
            onTouchEnd={resume}
            className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="nr-wishes-track">
              {displayWishes.map((w) => (
                <article key={w.id} data-scroll-card className="nr-wish-card">
                  <p className="nr-body text-[0.95rem] text-[var(--nr-ivory)] leading-relaxed">
                    &ldquo;{w.message}&rdquo;
                  </p>
                  <div className="mt-5 pt-4 border-t border-[var(--nr-rule-soft)] flex items-baseline justify-between gap-2">
                    <span className="nr-condensed text-[11px] text-[var(--nr-accent-text)] truncate">
                      {w.name}
                    </span>
                    <span className="nr-mono nr-num text-[9px] text-[var(--nr-muted)] shrink-0">
                      {formatWishDate(w.date)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function NoirClosing(props: TemplateClosingProps) {
  const eyebrow = props.eyebrow?.trim() || "End Credits";
  const message =
    props.message !== undefined
      ? props.message.trim()
      : "Merupakan sebuah kebahagiaan dan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.";
  const signature =
    props.signatureHeading !== undefined
      ? props.signatureHeading.trim()
      : invitation.closing.couple;
  const familyNote = props.familyNote?.trim();

  return (
    <section
      id="closing"
      data-kn-template-component="noir-closing"
      className="relative overflow-hidden bg-[#09070a] py-24 sm:py-32 border-t border-[var(--nr-rule-soft)]"
    >
      <div className="absolute inset-0 z-0">
        <NoirCinemaStill className="h-full w-full object-cover object-center opacity-48" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#09070a]/88 via-[#09070a]/62 to-[#09070a]/96"
        />
        <NoirLightLeak opacity={0.28} />
        <NoirLightLeakCorner
          corner="tr"
          float
          className="absolute top-0 right-0 w-[210px] sm:w-[320px] h-auto opacity-48"
        />
      </div>

      <NoirCallaSilhouette
        float
        className="nr-edge-orn hidden md:block absolute bottom-12 left-4 lg:left-10 w-28 lg:w-36 h-auto opacity-45 z-[1]"
      />
      <NoirSilkRibbonSwirl
        flip
        float
        className="nr-edge-orn hidden md:block absolute top-0 right-4 lg:right-10 w-24 lg:w-28 h-auto opacity-42 z-[1]"
      />

      <div className="relative z-10 nr-container-narrow text-center">
        <TemplateReveal personality="noir">
          <NoirCinemaCrestSeal className="w-12 h-12 mx-auto mb-5 opacity-90" />
          <p className="nr-mono text-[10px] text-[var(--nr-accent-text)] tracking-[0.26em]">
            {eyebrow}
          </p>
          {message && (
            <p className="nr-body text-[1rem] sm:text-[1.08rem] text-[#dcd5cb] mt-6 max-w-xl mx-auto leading-relaxed">
              {message}
            </p>
          )}

          <NoirFilmRule align="center" className="w-40 mx-auto my-9" />

          {props.monogram && (
            <p className="nr-condensed text-[12px] tracking-[0.34em] text-[var(--nr-accent-text)] mb-3">
              {props.monogram}
            </p>
          )}
          {signature && (
            <h2 className="nr-display text-[clamp(2.8rem,7vw,5.25rem)] text-[#faf6f0] leading-none">
              {signature}
            </h2>
          )}
          {familyNote && (
            <p className="nr-mono text-[10px] text-[#c4bcb2] mt-6 tracking-[0.2em]">
              {familyNote}
            </p>
          )}
        </TemplateReveal>
      </div>
    </section>
  );
}
