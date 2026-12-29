"use client";

import Image from "next/image";
import { Check, Copy, Heart, Pin, Send } from "lucide-react";
import type {
  TemplateClosingProps,
  TemplateDigitalGiftProps,
  TemplateGalleryProps,
  TemplateRSVPProps,
  TemplateStoryProps,
  TemplateWishesProps,
} from "@/src/templates/shared/contracts";
import {
  formatWishDate,
  resolveGalleryAspectClass,
  shouldUseUnoptimizedImage,
  TemplateGalleryCarousel,
  TemplateGalleryLightbox,
  useDigitalGiftController,
  useGalleryLightbox,
  useRsvpController,
  useWishesController,
  WISH_MESSAGE_MAX,
  WISH_NAME_MAX,
} from "@/src/templates/shared/hooks";
import {
  TemplateSectionBackdrop,
} from "@/src/templates/shared/motion-presets";
import {
  HeritageAcanthusLeft,
  HeritageCornerScrolls,
  HeritageEngravedRule,
  HeritageFernSpecimen,
  HeritageFloralSpray,
  HeritageLaurelRight,
  HeritageRibbonDivider,
  HeritageSectionHeader,
  HeritageWaxSeal,
  HeritageWreathCrest,
  toRomanNumeral,
} from "./HeritageMotifs";
import {
  HeritageFolioReveal,
  HeritagePlateSlide,
  HeritageSealSettle,
} from "./HeritageMotion";

export function HeritageStory(props: TemplateStoryProps) {
  const items = props.items ?? [];
  const variant = props.layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-template-component="heritage-story"
      className="hr-section-pad relative bg-[var(--bg-secondary)] border-y border-[#D4C4A8] overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        opacityClass="opacity-12"
        overlayClass="bg-[#EFE6D5]/90"
      />
      <HeritageFernSpecimen className="hr-edge-orn hidden lg:block absolute right-6 top-16 w-16 h-auto opacity-24 pointer-events-none rotate-12" />
      <div className="hr-container relative z-10">
        <HeritageSectionHeader
          eyebrow="Kisah Kami"
          title={props.sectionLabel || "Perjalanan"}
          subtitle={props.subtitle}
        />

        {items.length === 0 ? (
          <p className="text-center hr-italic-serif text-base text-[#756051]">
            Cerita perjalanan belum ditambahkan.
          </p>
        ) : variant === "stacked" ? (
          <div data-kn-story-layout="stacked" className="max-w-2xl mx-auto space-y-6">
            {items.map((item, idx) => (
              <HeritageFolioReveal
                key={item.id}
                delay={idx * 0.06}
                className="hr-plate-subtle hr-paper-surface p-7 sm:p-9 text-center space-y-2.5"
              >
                <p className="hr-eyebrow text-[10px] text-[#8A6A3E]">
                  Folio {toRomanNumeral(idx + 1)} {item.date ? `· ${item.date}` : ""}
                </p>
                <h3 className="hr-ink-display text-lg sm:text-xl text-[#2B1F18]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-[0.875rem] leading-relaxed text-[#534135]">
                  {item.description}
                </p>
              </HeritageFolioReveal>
            ))}
          </div>
        ) : variant === "timeline" ? (
          <div
            data-kn-story-layout="timeline"
            className="max-w-2xl mx-auto relative pl-8 sm:pl-11 border-l border-[#B79F7A] space-y-8"
          >
            {items.map((item, idx) => (
              <HeritagePlateSlide
                key={item.id}
                from="left"
                delay={idx * 0.06}
                className="relative space-y-1.5"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[calc(2rem+6px)] sm:-left-[calc(2.75rem+6px)] top-1.5 h-3 w-3 rotate-45 border border-[#6A2E2B] bg-[#FAF5EB]"
                />
                <p className="hr-eyebrow text-[10px] text-[#8A6A3E]">
                  {item.date || `Folio ${toRomanNumeral(idx + 1)}`}
                </p>
                <h3 className="hr-ink-display text-lg text-[#2B1F18]">{item.title}</h3>
                <p className="text-xs sm:text-[0.875rem] leading-relaxed text-[#534135]">
                  {item.description}
                </p>
              </HeritagePlateSlide>
            ))}
          </div>
        ) : (
          <div data-kn-story-layout="alternating" className="max-w-4xl mx-auto relative">
            <span
              aria-hidden="true"
              className="hidden md:block absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-px bg-[#C5B293]"
            />
            <div className="space-y-8 sm:space-y-12">
              {items.map((item, idx) => {
                const isRight = idx % 2 === 1;
                return (
                  <HeritagePlateSlide
                    key={item.id}
                    from={isRight ? "right" : "left"}
                    delay={idx * 0.07}
                    className="relative grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-12 items-start"
                  >
                    <span
                      aria-hidden="true"
                      className="hidden md:block absolute left-1/2 top-7 -translate-x-1/2 h-3 w-3 rotate-45 border border-[#6A2E2B] bg-[#FAF5EB]"
                    />
                    <div
                      className={`hr-plate-subtle hr-paper-surface p-6 sm:p-8 space-y-2.5 ${
                        isRight ? "md:col-start-2 text-left" : "md:col-start-1 md:text-right"
                      }`}
                    >
                      <p className="hr-eyebrow text-[10px] text-[#8A6A3E]">
                        Folio {toRomanNumeral(idx + 1)} {item.date ? `· ${item.date}` : ""}
                      </p>
                      <h3 className="hr-ink-display text-lg text-[#2B1F18]">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-[0.875rem] leading-relaxed text-[#534135]">
                        {item.description}
                      </p>
                    </div>
                  </HeritagePlateSlide>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function HeritageGallery(props: TemplateGalleryProps) {
  const {
    sectionLabel,
    layoutVariant,
    gallery,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  } = useGalleryLightbox(props);
  const effectiveVariant = layoutVariant ?? "grid";

  return (
    <section
      id="gallery"
      data-kn-template-component="heritage-gallery"
      className="hr-section-pad bg-[var(--bg-primary)]"
    >
      <div className="hr-container">
        <HeritageSectionHeader
          eyebrow="Album Kenangan"
          title={sectionLabel}
        />

        {gallery.length === 0 ? (
          <p className="text-center hr-italic-serif text-base text-[#756051]">
            Foto galeri belum diunggah.
          </p>
        ) : effectiveVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={setSelectedIndex}
            wrapperClassName="max-w-3xl mx-auto space-y-4"
            frameClassName="hr-photo-mat"
            imageClassName="object-cover object-top hr-photo-tone"
            arrowClassName="bg-[#FAF5EB]/95 border border-[#B79F7A] text-[#2B1F18] hover:border-[#6A2E2B]"
            activeThumbClassName="border-[#6A2E2B] ring-1 ring-[#6A2E2B] opacity-100"
            inactiveThumbClassName="border-[#C5B293] opacity-65 hover:opacity-100"
            counterClassName="hr-eyebrow text-[10px] tabular-nums shrink-0"
          />
        ) : effectiveVariant === "masonry" ? (
          <div
            data-kn-gallery-layout="masonry"
            className="columns-2 md:columns-3 gap-4 sm:gap-6 space-y-4 sm:space-y-6"
          >
            {gallery.map((photo, idx) => {
              const src = photo.src?.trim() || "";
              const aspectClass = resolveGalleryAspectClass(photo.aspect, "aspect-[4/5]");
              return (
                <figure key={`${String(photo.id)}-${idx}`} className="break-inside-avoid hr-photo-mat">
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat ${photo.alt || `foto ${idx + 1}`}`}
                    className={`relative block w-full overflow-hidden bg-[var(--muted)] ${aspectClass} cursor-pointer`}
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt={photo.alt || `Album ${idx + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(src)}
                        className="object-cover object-top hr-photo-tone transition-transform duration-500 hover:scale-[1.03]"
                        sizes="(max-width: 768px) 50vw, 33vw"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-xs text-[#756051]">
                        Kosong
                      </span>
                    )}
                  </button>
                  <figcaption className="pt-2.5 text-center hr-italic-serif text-xs sm:text-sm text-[#665345] tabular-nums">
                    Plate {String(idx + 1).padStart(2, "0")}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        ) : (
          <div
            data-kn-gallery-layout="grid"
            className="flex flex-wrap justify-center gap-5 sm:gap-7"
          >
            {gallery.map((photo, idx) => {
              const src = photo.src?.trim() || "";
              return (
                <figure
                  key={`${String(photo.id)}-${idx}`}
                  className="hr-photo-mat w-[calc(50%-0.65rem)] lg:w-[calc(33.333%-1.2rem)]"
                >
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat ${photo.alt || `foto ${idx + 1}`}`}
                    className="relative block w-full aspect-[4/5] overflow-hidden bg-[var(--muted)] cursor-pointer"
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt={photo.alt || `Album ${idx + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(src)}
                        className="object-cover object-top hr-photo-tone transition-transform duration-500 hover:scale-[1.03]"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-xs text-[#756051]">
                        Kosong
                      </span>
                    )}
                  </button>
                  <figcaption className="pt-2.5 text-center hr-italic-serif text-xs sm:text-sm text-[#665345] truncate tabular-nums">
                    Plate {String(idx + 1).padStart(2, "0")}
                    {photo.alt ? ` · ${photo.alt}` : ""}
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

export function HeritageRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="heritage-rsvp"
      className="hr-section-pad bg-[var(--bg-secondary)] border-y border-[#D4C4A8]"
    >
      <div className="hr-container max-w-2xl">
        <div className="hr-plate hr-paper-surface p-7 sm:p-12 relative">
          <div className="text-center space-y-2.5 mb-8">
            <HeritageSealSettle className="flex justify-center mb-1">
              <HeritageWaxSeal className="w-12 h-12 sm:w-14 sm:h-14" />
            </HeritageSealSettle>
            <p className="hr-eyebrow text-[10px] tracking-[0.3em] text-[#8A6A3E]">
              Mohon Konfirmasi
            </p>
            <h2 className="hr-ink-display text-2xl sm:text-3xl text-[#2B1F18]">
              {ctrl.sectionLabel}
            </h2>
            <HeritageEngravedRule className="max-w-[11rem] mx-auto" />
            {ctrl.subtitle && (
              <p className="hr-italic-serif text-base text-[#5D493A]">
                {ctrl.subtitle}
              </p>
            )}
          </div>

          {ctrl.submitted ? (
            <div className="py-10 text-center space-y-3">
              <Check className="mx-auto text-[#6A2E2B]" size={26} />
              <p className="hr-ink-display text-lg text-[#2B1F18]">
                Terima Kasih Atas Konfirmasi Anda
              </p>
              <p className="hr-italic-serif text-base text-[#5D493A]">
                Kehadiran serta doa restu Anda amat berarti bagi kami.
              </p>
            </div>
          ) : (
            <form onSubmit={ctrl.handleSubmit} className="space-y-6" noValidate>
              <div>
                <label htmlFor="hr-rsvp-name" className="hr-eyebrow text-[10px] block mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="hr-rsvp-name"
                  name="name"
                  type="text"
                  value={ctrl.formData.name}
                  onChange={ctrl.handleFieldChange}
                  placeholder="Nama Anda atau keluarga"
                  className="hr-ledger-input"
                  disabled={ctrl.isEditorMode}
                />
                {ctrl.errors.name && (
                  <p className="text-xs text-[#8C2626] mt-1">{ctrl.errors.name}</p>
                )}
              </div>

              <div>
                <p className="hr-eyebrow text-[10px] mb-3">
                  Kehadiran &mdash; {ctrl.mainEventTitle}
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
                        className={`min-h-[46px] px-4 border text-xs tracking-[0.12em] uppercase transition-colors ${
                          active
                            ? "bg-[#6A2E2B] text-[#FAF5EB] border-[#6A2E2B]"
                            : "bg-transparent text-[#2B1F18] border-[#B79F7A] hover:border-[#6A2E2B]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {ctrl.errors.attendance && (
                  <p className="text-xs text-[#8C2626] mt-1">{ctrl.errors.attendance}</p>
                )}
              </div>

              {ctrl.formData.attendance === "attending" && (
                <div>
                  <label htmlFor="hr-rsvp-count" className="hr-eyebrow text-[10px] block mb-1">
                    Jumlah Tamu
                  </label>
                  <select
                    id="hr-rsvp-count"
                    name="guestCount"
                    value={ctrl.formData.guestCount}
                    onChange={ctrl.handleFieldChange}
                    className="hr-ledger-input"
                    disabled={ctrl.isEditorMode}
                  >
                    {["1", "2", "3", "4", "5"].map((n) => (
                      <option key={n} value={n}>
                        {n} Orang
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="hr-rsvp-msg" className="hr-eyebrow text-[10px] block mb-1">
                  Catatan (Opsional)
                </label>
                <textarea
                  id="hr-rsvp-msg"
                  name="message"
                  rows={2}
                  value={ctrl.formData.message}
                  onChange={ctrl.handleFieldChange}
                  placeholder="Doa atau pesan singkat..."
                  className="hr-ledger-input resize-none"
                  disabled={ctrl.isEditorMode}
                />
              </div>

              {ctrl.submitError && (
                <p className="text-xs text-center text-[#8C2626]">{ctrl.submitError}</p>
              )}

              <div className="pt-2 text-center">
                <button
                  type="submit"
                  disabled={ctrl.isLoading || ctrl.isEditorMode}
                  className="hr-btn-primary w-full sm:w-auto"
                >
                  <Send size={13} aria-hidden="true" />
                  {ctrl.isLoading ? "Menyimpan..." : "Kirim Konfirmasi"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function HeritageDigitalGift(props: TemplateDigitalGiftProps) {
  const ctrl = useDigitalGiftController(props);
  if (ctrl.allMethods.length === 0) return null;

  return (
    <section
      id="gift"
      data-kn-template-component="heritage-digital-gift"
      className="hr-section-pad bg-[var(--bg-primary)]"
    >
      <div className="hr-container max-w-2xl text-center">
        <HeritageSectionHeader
          eyebrow="Tanda Kasih"
          title={ctrl.sectionLabel}
          subtitle={ctrl.note}
        />

        {!ctrl.isRevealed ? (
          <div className="hr-plate-subtle hr-paper-surface p-8 sm:p-10 max-w-md mx-auto space-y-5">
            <HeritageRibbonDivider className="w-44 mx-auto" />
            <button
              type="button"
              onClick={() => ctrl.setIsRevealed(true)}
              className="hr-btn-outline w-full sm:w-auto"
            >
              <Heart size={13} aria-hidden="true" />
              Buka Amplop Tanda Kasih
            </button>
          </div>
        ) : (
          <div className="hr-plate-subtle hr-paper-surface p-6 sm:p-9 space-y-6">
            <p className="hr-italic-serif text-base text-[#534135]">
              {ctrl.revealedSubtitle}
            </p>

            <div className="flex justify-center border-b border-[#D4C4A8]">
              {ctrl.owners.map((owner) => {
                const active = ctrl.activeOwner === owner.id;
                return (
                  <button
                    key={owner.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => ctrl.setActiveOwner(owner.id)}
                    className={`min-h-[44px] px-5 hr-eyebrow text-[10px] border-b-2 transition-colors ${
                      active
                        ? "border-[#6A2E2B] text-[#2B1F18]"
                        : "border-transparent text-[#756051] hover:text-[#2B1F18]"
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
                  className="border border-[#D4C4A8] bg-[#FAF5EB] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="hr-eyebrow text-[10px] text-[#8A6A3E]">{m.label}</p>
                    <p className="hr-ink-display text-lg text-[#2B1F18] tabular-nums break-all">
                      {m.accountNumber}
                    </p>
                    <p className="hr-italic-serif text-sm text-[#534135]">
                      a.n. {m.accountHolder}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => ctrl.copyValue(m.accountNumber, m.id)}
                    className="hr-btn-outline !py-2 !px-4 text-[10px] shrink-0"
                  >
                    {ctrl.copiedId === m.id ? (
                      <>
                        <Check size={12} aria-hidden="true" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy size={12} aria-hidden="true" />
                        Salin
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function HeritageWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const allWishes = [...ctrl.pinnedWishes, ...ctrl.regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="heritage-wishes"
      className="hr-section-pad bg-[var(--bg-secondary)] border-t border-[#D4C4A8]"
    >
      <div className="hr-container">
        <HeritageSectionHeader
          eyebrow="Buku Tamu"
          title={ctrl.sectionLabel}
        />

        <div className="hr-guestbook-grid max-w-5xl mx-auto">
          <form
            onSubmit={ctrl.handleSubmit}
            className="hr-plate-subtle hr-paper-surface p-6 sm:p-8 space-y-5"
          >
            <div>
              <label htmlFor="hr-wish-name" className="hr-eyebrow text-[10px] block mb-1">
                Nama Pengirim
              </label>
              <input
                id="hr-wish-name"
                type="text"
                maxLength={WISH_NAME_MAX}
                value={ctrl.newName}
                onChange={(e) => ctrl.setNewName(e.target.value)}
                placeholder="Nama Anda"
                className="hr-ledger-input"
                disabled={ctrl.isEditorMode}
              />
            </div>
            <div>
              <label htmlFor="hr-wish-body" className="hr-eyebrow text-[10px] block mb-1">
                Ucapan &amp; Doa
              </label>
              <textarea
                id="hr-wish-body"
                rows={4}
                maxLength={WISH_MESSAGE_MAX}
                value={ctrl.newWish}
                onChange={(e) => ctrl.setNewWish(e.target.value)}
                placeholder="Tuliskan doa terbaik bagi kedua mempelai..."
                className="hr-ledger-input resize-none"
                disabled={ctrl.isEditorMode}
              />
            </div>
            {ctrl.submitError && (
              <p className="text-xs text-[#8C2626]">{ctrl.submitError}</p>
            )}
            {ctrl.submitted && (
              <p className="hr-italic-serif text-sm text-[#6A2E2B]">
                Ucapan Anda telah dicatat dalam buku tamu.
              </p>
            )}
            <button
              type="submit"
              disabled={ctrl.isLoading || ctrl.isEditorMode}
              className="hr-btn-primary w-full"
            >
              {ctrl.isLoading ? "Menyimpan..." : "Catat Ucapan"}
            </button>
          </form>

          <div className="space-y-4 max-h-[28rem] overflow-y-auto pr-1">
            {ctrl.effectiveIsFetching ? (
              <p className="hr-italic-serif text-base text-[#756051]">
                Memuat lembaran buku tamu...
              </p>
            ) : allWishes.length === 0 ? (
              <div className="border border-dashed border-[#C5B293] p-8 text-center hr-italic-serif text-base text-[#756051]">
                Belum ada ucapan tercatat. Jadilah yang pertama menuliskan doa restu.
              </div>
            ) : (
              allWishes.map((w) => (
                <article
                  key={w.id}
                  className="border-b border-[#D4C4A8] pb-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="hr-ink-display text-sm text-[#2B1F18] inline-flex items-center gap-1.5">
                      {w.isPinned && <Pin size={12} className="text-[#6A2E2B]" aria-hidden="true" />}
                      {w.name}
                    </p>
                    <span className="hr-eyebrow text-[9px] tabular-nums shrink-0">
                      {formatWishDate(w.date)}
                    </span>
                  </div>
                  <p className="hr-italic-serif text-base text-[#4A382C] leading-relaxed">
                    {w.message}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function HeritageClosing({
  message,
  signatureHeading,
  eyebrow,
  familyNote,
}: TemplateClosingProps) {
  const safeSignature = signatureHeading?.trim() || "Kedua Mempelai";
  const initials = safeSignature
    .split(/&|\band\b/i)
    .map((p) => p.trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .slice(0, 2)
    .join("");

  return (
    <section
      id="closing"
      data-kn-template-component="heritage-closing"
      className="hr-section-pad bg-[var(--bg-primary)] relative"
    >
      <div className="hr-container max-w-3xl">
        <HeritageFolioReveal
          className="hr-plate hr-paper-surface relative px-7 sm:px-14 py-14 sm:py-20 text-center space-y-5"
        >
          <HeritageCornerScrolls />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-center gap-3 sm:gap-5">
              <HeritageAcanthusLeft
                sway
                className="w-10 sm:w-16 h-auto opacity-55"
              />
              <HeritageSealSettle>
                <HeritageWreathCrest monogram={initials || "H"} sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
              </HeritageSealSettle>
              <HeritageLaurelRight
                sway
                className="w-10 sm:w-16 h-auto opacity-55"
              />
            </div>
            {eyebrow?.trim() && (
              <p className="hr-eyebrow text-[10px] tracking-[0.3em] text-[#8A6A3E]">
                {eyebrow}
              </p>
            )}
            {message?.trim() && (
              <p className="hr-italic-serif text-lg sm:text-xl text-[#4A382C] max-w-lg mx-auto leading-relaxed">
                {message}
              </p>
            )}
            <h2 className="hr-script text-4xl sm:text-5xl md:text-6xl text-[#2B1F18] pt-1">
              {safeSignature}
            </h2>
            <HeritageFloralSpray className="w-48 sm:w-60 mx-auto" />
            <HeritageSealSettle className="flex justify-center pt-1">
              <HeritageWaxSeal monogram={initials || "H"} className="w-11 h-11 sm:w-13 sm:h-13" />
            </HeritageSealSettle>
            {familyNote?.trim() && (
              <p className="hr-eyebrow text-[10px] tracking-[0.24em] text-[#665345]">
                {familyNote}
              </p>
            )}
          </div>
        </HeritageFolioReveal>
      </div>
    </section>
  );
}
