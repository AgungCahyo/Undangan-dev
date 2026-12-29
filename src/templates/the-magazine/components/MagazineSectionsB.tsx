"use client";

import Image from "next/image";
import { ArrowUpRight, Check, Copy, Pin } from "lucide-react";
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
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";
import {
  MagazineColophonSeal,
  MagazineFleuronDivider,
  MagazineLinenLayer,
  MagazineOvalStamp,
  MagazineSectionMasthead,
} from "./MagazineMotifs";
import {
  MagazineAperture,
  MagazineColumnGlide,
  MagazinePressReveal,
  MagazineStampSettle,
} from "./MagazineMotion";

export function MagazineStory(props: TemplateStoryProps) {
  const items = props.items ?? [];
  const variant = props.layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-template-component="magazine-story"
      className="mg-section-pad relative bg-[var(--bg-secondary)] border-y border-[#1A1918] overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        opacityClass="opacity-12"
        overlayClass="bg-[#F3F1EC]/90"
      />
      <div className="mg-container relative z-10">
        <MagazineSectionMasthead
          folio="PP. 04 — CHAPTERS"
          label="Editorial Feature"
          title={props.sectionLabel || "Our Story"}
          note={props.subtitle}
          divider="fleuron"
        />

        {items.length === 0 ? (
          <p className="text-sm text-[#66625B]">Belum ada bab cerita ditambahkan.</p>
        ) : variant === "stacked" ? (
          <div data-kn-story-layout="stacked" className="max-w-4xl space-y-10">
            {items.map((item, idx) => (
              <MagazineColumnGlide
                key={item.id}
                side="up"
                delay={idx * 0.05}
                className="border-t border-[#111110] pt-6 space-y-3"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="mg-meta text-[10px] text-[#8F241E]">
                    Chapter {String(idx + 1).padStart(2, "0")}
                  </span>
                  {item.date && <span className="mg-meta text-[10px] text-[#57534C]">{item.date}</span>}
                </div>
                <h3 className="mg-display text-3xl sm:text-4xl text-[#111110]">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-[#3E3C37] leading-relaxed max-w-[60ch]">
                  {item.description}
                </p>
              </MagazineColumnGlide>
            ))}
          </div>
        ) : variant === "timeline" ? (
          <div
            data-kn-story-layout="timeline"
            className="border-l-2 border-[#111110] pl-6 sm:pl-10 space-y-9 max-w-3xl"
          >
            {items.map((item, idx) => (
              <MagazineColumnGlide
                key={item.id}
                side="left"
                delay={idx * 0.05}
                className="space-y-2"
              >
                <p className="mg-meta text-[10px] text-[#8F241E]">
                  {item.date || `Part ${String(idx + 1).padStart(2, "0")}`}
                </p>
                <h3 className="mg-display text-2xl sm:text-3xl text-[#111110]">{item.title}</h3>
                <p className="text-sm text-[#3E3C37] leading-relaxed max-w-[58ch]">
                  {item.description}
                </p>
              </MagazineColumnGlide>
            ))}
          </div>
        ) : (
          <div
            data-kn-story-layout="alternating"
            className="border-t-2 border-b border-[#111110] divide-y divide-[#1A1918]/25"
          >
            {items.map((item, idx) => (
              <MagazineColumnGlide
                key={item.id}
                side={idx % 2 === 0 ? "left" : "right"}
                delay={idx * 0.06}
                className="py-8 sm:py-10 mg-story-chapter"
              >
                <span className="mg-display text-4xl sm:text-6xl leading-none text-[#8F241E] tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="space-y-1">
                  {item.date && (
                    <p className="mg-meta text-[10px] text-[#57534C]">{item.date}</p>
                  )}
                  <h3 className="mg-display text-2xl sm:text-3xl leading-[1.06] text-[#111110]">
                    {item.title}
                  </h3>
                </div>
                <p className="mg-story-chapter-body text-sm sm:text-[0.9375rem] text-[#3E3C37] leading-[1.7] max-w-[56ch]">
                  {item.description}
                </p>
              </MagazineColumnGlide>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function MagazineGallery(props: TemplateGalleryProps) {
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

  const hasHeroSpread = effectiveVariant === "grid" && gallery.length >= 3;
  const leadPhoto = hasHeroSpread ? gallery[0] : null;
  const companionPhoto = hasHeroSpread ? gallery[1] : null;
  const restPhotos = hasHeroSpread ? gallery.slice(2) : gallery;

  return (
    <section
      id="gallery"
      data-kn-template-component="magazine-gallery"
      className="mg-section-pad bg-[var(--bg-primary)]"
    >
      <div className="mg-container">
        <MagazineSectionMasthead
          folio={`PP. 05 — ${String(gallery.length).padStart(2, "0")} PLATES`}
          label="Visual Essay"
          title={sectionLabel}
        />

        {gallery.length === 0 ? (
          <p className="text-sm text-[#66625B]">Foto galeri belum diunggah.</p>
        ) : effectiveVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={setSelectedIndex}
            wrapperClassName="max-w-4xl mx-auto space-y-4"
            frameClassName="border border-[#1A1918]"
            imageClassName="object-cover object-top mg-photo-editorial"
            arrowClassName="bg-[#FCFCFA] border border-[#111110] text-[#111110] hover:bg-[#111110] hover:text-white"
            activeThumbClassName="border-[#111110] ring-1 ring-[#111110] opacity-100"
            inactiveThumbClassName="border-[#D6D2C9] opacity-60 hover:opacity-100"
            counterClassName="mg-meta text-[10px] tabular-nums shrink-0 text-[#111110]"
          />
        ) : effectiveVariant === "masonry" ? (
          <div
            data-kn-gallery-layout="masonry"
            className="columns-2 md:columns-3 gap-4 sm:gap-6 space-y-5 sm:space-y-6"
          >
            {gallery.map((photo, idx) => {
              const src = photo.src?.trim() || "";
              const aspectClass = resolveGalleryAspectClass(photo.aspect, "aspect-[4/5]");
              return (
                <figure key={`${String(photo.id)}-${idx}`} className="break-inside-avoid space-y-2">
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat ${photo.alt || `foto ${idx + 1}`}`}
                    className={`relative block w-full overflow-hidden bg-[#EAE7E0] border border-[#1A1918] ${aspectClass} cursor-pointer`}
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt={photo.alt || `Foto ${idx + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(src)}
                        className="object-cover object-top mg-photo-editorial transition-transform duration-500 hover:scale-[1.025]"
                        sizes="(max-width: 768px) 50vw, 33vw"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center mg-meta text-[10px] text-[#66625B]">
                        Empty
                      </span>
                    )}
                  </button>
                  <figcaption className="flex items-center justify-between gap-2 mg-meta text-[9px] text-[#57534C]">
                    <span className="text-[#8F241E]">Fig. {String(idx + 1).padStart(2, "0")}</span>
                    <span className="truncate">{photo.alt || "Plate"}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        ) : (
          <div data-kn-gallery-layout="grid" className="space-y-6 sm:space-y-8">
            {hasHeroSpread && leadPhoto && companionPhoto && (
              <div className="mg-gallery-hero-row">
                <figure className="flex flex-col space-y-2">
                  <MagazineAperture className="flex-1 flex flex-col">
                    <button
                      type="button"
                      data-kn-hero="true"
                      disabled={!leadPhoto.src?.trim()}
                      onClick={() => leadPhoto.src?.trim() && setSelectedIndex(0)}
                      aria-label={`Lihat ${leadPhoto.alt || "foto utama"}`}
                      className="relative flex-1 block w-full min-h-[300px] sm:min-h-[420px] aspect-[4/3] overflow-hidden bg-[#EAE7E0] border border-[#1A1918] cursor-pointer"
                    >
                      {leadPhoto.src?.trim() ? (
                        <Image
                          src={leadPhoto.src}
                          alt={leadPhoto.alt || "Foto utama"}
                          fill
                          unoptimized={shouldUseUnoptimizedImage(leadPhoto.src)}
                          className="object-cover object-top mg-photo-editorial transition-transform duration-500 hover:scale-[1.02]"
                          sizes="(max-width: 1024px) 100vw, 60vw"
                        />
                      ) : null}
                    </button>
                  </MagazineAperture>
                  <figcaption className="flex items-center justify-between gap-3 mg-meta text-[9px] text-[#57534C] border-b border-[#D6D2C9] pb-1.5">
                    <span className="text-[#8F241E]">Fig. 01 &mdash; Lead Spread</span>
                    <span className="truncate">{leadPhoto.alt}</span>
                  </figcaption>
                </figure>

                <figure className="flex flex-col space-y-2">
                  <button
                    type="button"
                    disabled={!companionPhoto.src?.trim()}
                    onClick={() => companionPhoto.src?.trim() && setSelectedIndex(1)}
                    aria-label={`Lihat ${companionPhoto.alt || "foto kedua"}`}
                    className="relative flex-1 block w-full min-h-[260px] sm:min-h-[420px] aspect-[3/4] overflow-hidden bg-[#EAE7E0] border border-[#1A1918] cursor-pointer"
                  >
                    {companionPhoto.src?.trim() ? (
                      <Image
                        src={companionPhoto.src}
                        alt={companionPhoto.alt || "Foto kedua"}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(companionPhoto.src)}
                        className="object-cover object-top mg-photo-editorial transition-transform duration-500 hover:scale-[1.02]"
                        sizes="(max-width: 1024px) 100vw, 35vw"
                      />
                    ) : null}
                  </button>
                  <figcaption className="flex items-center justify-between gap-3 mg-meta text-[9px] text-[#57534C] border-b border-[#D6D2C9] pb-1.5">
                    <span className="text-[#8F241E]">Fig. 02</span>
                    <span className="truncate">{companionPhoto.alt}</span>
                  </figcaption>
                </figure>
              </div>
            )}

            {restPhotos.length > 0 && (
              <div
                className={`mg-gallery-subgrid ${
                  restPhotos.length === 2 || restPhotos.length === 4 ? "mg-gallery-subgrid-two" : ""
                }`}
              >
                {restPhotos.map((photo, localIdx) => {
                  const realIdx = hasHeroSpread ? localIdx + 2 : localIdx;
                  const src = photo.src?.trim() || "";
                  return (
                    <figure key={`${String(photo.id)}-${realIdx}`} className="space-y-2">
                      <button
                        type="button"
                        disabled={!src}
                        onClick={() => src && setSelectedIndex(realIdx)}
                        aria-label={`Lihat ${photo.alt || `foto ${realIdx + 1}`}`}
                        className="relative block w-full aspect-[4/5] overflow-hidden bg-[#EAE7E0] border border-[#1A1918] cursor-pointer"
                      >
                        {src ? (
                          <Image
                            src={src}
                            alt={photo.alt || `Foto ${realIdx + 1}`}
                            fill
                            unoptimized={shouldUseUnoptimizedImage(src)}
                            className="object-cover object-top mg-photo-editorial transition-transform duration-500 hover:scale-[1.025]"
                            sizes="(max-width: 640px) 50vw, 33vw"
                          />
                        ) : (
                          <span className="absolute inset-0 flex items-center justify-center mg-meta text-[10px] text-[#66625B]">
                            Empty
                          </span>
                        )}
                      </button>
                      <figcaption className="flex items-center justify-between gap-2 mg-meta text-[9px] text-[#57534C] border-b border-[#D6D2C9] pb-1.5">
                        <span className="text-[#8F241E]">
                          Fig. {String(realIdx + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate">{photo.alt}</span>
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            )}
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

export function MagazineRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="magazine-rsvp"
      className="mg-section-pad bg-[var(--bg-secondary)] border-y border-[#1A1918]"
    >
      <div className="mg-container mg-rsvp-grid">
        <div className="space-y-4">
          <span className="mg-meta text-[10px] text-[#8F241E]">PP. 06 &mdash; Response Desk</span>
          <h2 className="mg-display text-[clamp(2.8rem,6.5vw,5rem)] leading-[0.92] text-[#111110]">
            {ctrl.sectionLabel}
          </h2>
          {ctrl.subtitle && (
            <p className="text-sm text-[#3E3C37] leading-relaxed max-w-sm pt-2 border-t border-[#1A1918]">
              {ctrl.subtitle}
            </p>
          )}
          <div className="pt-2 hidden md:block">
            <MagazineStampSettle delay={0.14} fromRotate={-10} toRotate={-3}>
              <MagazineOvalStamp className="w-32 opacity-70" />
            </MagazineStampSettle>
          </div>
        </div>

        <div className="bg-white border border-[#1A1918] p-6 sm:p-10">
          {ctrl.submitted ? (
            <div className="py-10 space-y-3">
              <p className="mg-meta text-[10px] text-[#8F241E]">Confirmed</p>
              <p className="mg-display text-3xl text-[#111110]">Terima kasih atas konfirmasi Anda.</p>
              <p className="text-sm text-[#57534C]">Kehadiran Anda telah kami catat.</p>
            </div>
          ) : (
            <form onSubmit={ctrl.handleSubmit} className="space-y-6" noValidate>
              <div>
                <label htmlFor="mg-rsvp-name" className="mg-meta text-[10px] text-[#3E3C37] block">
                  Full Name
                </label>
                <input
                  id="mg-rsvp-name"
                  name="name"
                  type="text"
                  value={ctrl.formData.name}
                  onChange={ctrl.handleFieldChange}
                  placeholder="Nama lengkap Anda"
                  className="mg-input"
                  disabled={ctrl.isEditorMode}
                />
                {ctrl.errors.name && (
                  <p className="text-xs text-[#8F241E] mt-1">{ctrl.errors.name}</p>
                )}
              </div>

              <div>
                <p className="mg-meta text-[10px] text-[#3E3C37] mb-3">
                  Attendance &mdash; {ctrl.mainEventTitle}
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
                        className={`min-h-[46px] px-4 border mg-meta text-[10px] transition-colors ${
                          active
                            ? "bg-[#111110] text-white border-[#111110]"
                            : "bg-transparent text-[#111110] border-[#1A1918] hover:bg-[#F3F1EC]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {ctrl.errors.attendance && (
                  <p className="text-xs text-[#8F241E] mt-1">{ctrl.errors.attendance}</p>
                )}
              </div>

              {ctrl.formData.attendance === "attending" && (
                <div>
                  <label htmlFor="mg-rsvp-count" className="mg-meta text-[10px] text-[#3E3C37] block">
                    Guests
                  </label>
                  <select
                    id="mg-rsvp-count"
                    name="guestCount"
                    value={ctrl.formData.guestCount}
                    onChange={ctrl.handleFieldChange}
                    className="mg-input"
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
                <label htmlFor="mg-rsvp-msg" className="mg-meta text-[10px] text-[#3E3C37] block">
                  Note (Optional)
                </label>
                <textarea
                  id="mg-rsvp-msg"
                  name="message"
                  rows={2}
                  value={ctrl.formData.message}
                  onChange={ctrl.handleFieldChange}
                  placeholder="Pesan atau doa singkat"
                  className="mg-input resize-none"
                  disabled={ctrl.isEditorMode}
                />
              </div>

              {ctrl.submitError && (
                <p className="text-xs text-[#8F241E]">{ctrl.submitError}</p>
              )}

              <button
                type="submit"
                disabled={ctrl.isLoading || ctrl.isEditorMode}
                className="mg-btn-ink w-full"
              >
                <span>{ctrl.isLoading ? "Sending..." : "Submit RSVP"}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function MagazineDigitalGift(props: TemplateDigitalGiftProps) {
  const ctrl = useDigitalGiftController(props);
  if (ctrl.allMethods.length === 0) return null;

  return (
    <section
      id="gift"
      data-kn-template-component="magazine-digital-gift"
      className="mg-section-pad bg-[var(--bg-primary)]"
    >
      <div className="mg-container">
        <MagazineSectionMasthead
          folio="PP. 07 — REGISTRY"
          label="Contribution Index"
          title={ctrl.sectionLabel}
          note={ctrl.note}
        />

        {!ctrl.isRevealed ? (
          <div className="mg-gift-row border-y border-[#1A1918] py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#3E3C37] max-w-md">
              Nomor rekening &amp; dompet digital disembunyikan demi kerapian. Ketuk untuk membuka daftar.
            </p>
            <button
              type="button"
              onClick={() => ctrl.setIsRevealed(true)}
              className="mg-btn-ink shrink-0"
            >
              <span>Open Details</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex border-b border-[#111110] gap-6">
              {ctrl.owners.map((owner) => {
                const active = ctrl.activeOwner === owner.id;
                return (
                  <button
                    key={owner.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => ctrl.setActiveOwner(owner.id)}
                    className={`min-h-[44px] mg-meta text-[10px] border-b-2 pb-2 transition-colors ${
                      active
                        ? "border-[#8F241E] text-[#111110]"
                        : "border-transparent text-[#66625B] hover:text-[#111110]"
                    }`}
                  >
                    {owner.name}
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-[#D6D2C9] border-b border-[#111110]">
              {ctrl.ownerMethods.map((m) => (
                <div
                  key={m.id}
                  className="py-5 grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] gap-3 sm:gap-6 items-center"
                >
                  <span className="mg-meta text-[10px] text-[#8F241E]">{m.label}</span>
                  <div>
                    <p className="mg-display text-2xl text-[#111110] tabular-nums break-all">
                      {m.accountNumber}
                    </p>
                    <p className="text-xs text-[#57534C]">a.n. {m.accountHolder}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => ctrl.copyValue(m.accountNumber, m.id)}
                    className="mg-btn-line !py-2 !px-4 text-[10px] shrink-0"
                  >
                    {ctrl.copiedId === m.id ? (
                      <>
                        <Check size={12} aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy size={12} aria-hidden="true" />
                        Copy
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

export function MagazineWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const allWishes = [...ctrl.pinnedWishes, ...ctrl.regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="magazine-wishes"
      className="mg-section-pad bg-[var(--bg-secondary)] border-t border-[#1A1918]"
    >
      <div className="mg-container">
        <MagazineSectionMasthead
          folio="PP. 08 — LETTERS"
          label="Reader Notes"
          title={ctrl.sectionLabel}
        />

        <div className="mg-letters-grid">
          <form onSubmit={ctrl.handleSubmit} className="space-y-5 bg-white border border-[#1A1918] p-6 sm:p-8">
            <div>
              <label htmlFor="mg-wish-name" className="mg-meta text-[10px] text-[#3E3C37] block">
                Your Name
              </label>
              <input
                id="mg-wish-name"
                type="text"
                maxLength={WISH_NAME_MAX}
                value={ctrl.newName}
                onChange={(e) => ctrl.setNewName(e.target.value)}
                placeholder="Nama pengirim"
                className="mg-input"
                disabled={ctrl.isEditorMode}
              />
            </div>
            <div>
              <label htmlFor="mg-wish-body" className="mg-meta text-[10px] text-[#3E3C37] block">
                Message
              </label>
              <textarea
                id="mg-wish-body"
                rows={4}
                maxLength={WISH_MESSAGE_MAX}
                value={ctrl.newWish}
                onChange={(e) => ctrl.setNewWish(e.target.value)}
                placeholder="Tuliskan ucapan & doa restu..."
                className="mg-input resize-none"
                disabled={ctrl.isEditorMode}
              />
            </div>
            {ctrl.submitError && <p className="text-xs text-[#8F241E]">{ctrl.submitError}</p>}
            {ctrl.submitted && (
              <p className="text-xs text-[#111110] font-medium">Ucapan berhasil dikirim.</p>
            )}
            <button
              type="submit"
              disabled={ctrl.isLoading || ctrl.isEditorMode}
              className="mg-btn-ink w-full"
            >
              {ctrl.isLoading ? "Sending..." : "Publish Note"}
            </button>
          </form>

          <div className="divide-y divide-[#1A1918]/25 border-t border-[#111110] max-h-[28rem] overflow-y-auto pr-1">
            {ctrl.effectiveIsFetching ? (
              <p className="py-6 text-sm text-[#66625B]">Memuat catatan...</p>
            ) : allWishes.length === 0 ? (
              <p className="py-8 text-sm text-[#57534C]">
                Belum ada ucapan. Tulis catatan pertama untuk kedua mempelai.
              </p>
            ) : (
              allWishes.map((w) => (
                <article key={w.id} className="py-5 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="mg-meta text-[10px] text-[#111110] inline-flex items-center gap-1.5">
                      {w.isPinned && <Pin size={11} className="text-[#8F241E]" aria-hidden="true" />}
                      {w.name}
                    </span>
                    <span className="mg-meta text-[9px] text-[#66625B] shrink-0">
                      {formatWishDate(w.date)}
                    </span>
                  </div>
                  <p className="mg-serif-quote text-lg sm:text-xl italic text-[#1F1E1C] leading-snug">
                    &ldquo;{w.message}&rdquo;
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

export function MagazineClosing({
  message,
  signatureHeading,
  eyebrow,
  familyNote,
}: TemplateClosingProps) {
  const safeSignature = signatureHeading?.trim() || "The Couple";

  return (
    <section
      id="closing"
      data-kn-template-component="magazine-closing"
      className="relative overflow-hidden bg-[#111110] text-[#FCFCFA] py-20 sm:py-28 border-t border-[#111110]"
    >
      <MagazineLinenLayer className="opacity-[0.045] invert" />
      <div className="mg-container relative z-10">
        <div className="space-y-12">
          <div className="flex items-center justify-between gap-4 border-b border-white/25 pb-3 mg-meta text-[10px] text-white/75">
            <span>{eyebrow?.trim() || "Colophon"}</span>
            <span className="text-[#E09B95]">Back Cover</span>
          </div>

          <div className="mg-closing-row flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-4xl min-w-0 space-y-6">
              {message?.trim() && (
                <MagazineColumnGlide side="up">
                  <p className="mg-serif-quote text-xl sm:text-3xl italic text-white/90 leading-relaxed max-w-2xl break-words">
                    {message}
                  </p>
                </MagazineColumnGlide>
              )}
              <MagazinePressReveal from="bottom" delay={0.1}>
                <h2 className="mg-closing-heading mg-display text-[clamp(2.4rem,8vw,6.8rem)] leading-[0.94] text-white text-balance break-words">
                  {safeSignature}
                </h2>
              </MagazinePressReveal>
              <div className="max-w-[200px] pt-2">
                <MagazineFleuronDivider inverted className="w-32 sm:w-40" />
              </div>
            </div>

            <div className="mg-edge-orn hidden sm:block shrink-0 self-start md:self-end">
              <MagazineStampSettle delay={0.2} fromRotate={-12} toRotate={0}>
                <MagazineColophonSeal inverted className="w-20 sm:w-28" />
              </MagazineStampSettle>
            </div>
          </div>

          <div className="pt-6 border-t border-white/20 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            {familyNote?.trim() ? (
              <p className="mg-meta text-[10px] tracking-[0.22em] text-white/80">
                {familyNote}
              </p>
            ) : (
              <span />
            )}
            <span className="mg-meta text-[10px] tracking-[0.26em] text-white/50">
              End Of Issue
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
