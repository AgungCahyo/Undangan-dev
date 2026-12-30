"use client";

import Image from "next/image";
import { Check, Copy, Flower2, Pin, Send } from "lucide-react";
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
  TemplateReveal,
  TemplateSectionBackdrop,
} from "@/src/templates/shared/motion-presets";
import {
  GardenDriedPetalScatter,
  GardenFernSpray,
  GardenOliveSpecimen,
  GardenPressedDivider,
  GardenSectionHeader,
  GardenSpecimenBranch,
  GardenSpecimenStamp,
  GardenStemTick,
  GardenWildflowerStem,
} from "./GardenMotifs";

export function GardenStory(props: TemplateStoryProps) {
  const items = props.items ?? [];
  const variant = props.layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-template-component="garden-story"
      className="gd-section-pad gd-paper-alt relative border-y border-[var(--gd-rule)] overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        opacityClass="opacity-12"
        overlayClass="bg-[#ECE6D8]/90"
      />
      <GardenDriedPetalScatter
        className="hidden lg:block gd-edge-orn absolute top-14 right-10 w-[160px] h-auto opacity-[0.38] rotate-[10deg] z-0"
        drift
      />
      <div className="gd-container relative z-10">
        <GardenSectionHeader
          index="03"
          eyebrow="Jurnal Kebun"
          title={props.sectionLabel || "Kisah Kami"}
          subtitle={props.subtitle}
        />

        {items.length === 0 ? (
          <p className="gd-body text-sm italic text-[var(--gd-muted)]">
            Catatan perjalanan belum ditambahkan.
          </p>
        ) : variant === "stacked" ? (
          <div data-kn-story-layout="stacked" className="max-w-2xl space-y-6">
            {items.map((item, idx) => (
              <TemplateReveal
                key={item.id}
                personality="garden"
                delay={idx * 0.06}
                className="gd-specimen-card p-6 sm:p-8 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="gd-mono text-[10px] text-[var(--gd-accent)]">
                    Catatan {String(idx + 1).padStart(2, "0")}
                  </span>
                  {item.date && (
                    <span className="gd-mono text-[10px] text-[var(--gd-muted)]">
                      {item.date}
                    </span>
                  )}
                </div>
                <h3 className="gd-display text-xl sm:text-2xl text-[var(--gd-ink)]">
                  {item.title}
                </h3>
                <p className="gd-body text-sm text-[var(--gd-ink-soft)] leading-relaxed">
                  {item.description}
                </p>
              </TemplateReveal>
            ))}
          </div>
        ) : variant === "timeline" ? (
          <div
            data-kn-story-layout="timeline"
            className="max-w-2xl border-l border-[var(--gd-accent-decor)] pl-6 sm:pl-10 space-y-9"
          >
            {items.map((item, idx) => (
              <TemplateReveal
                key={item.id}
                personality="garden"
                delay={idx * 0.06}
                className="relative space-y-1.5"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[calc(1.5rem+5px)] sm:-left-[calc(2.5rem+5px)] top-2 h-2.5 w-2.5 rounded-full bg-[var(--gd-accent)]"
                />
                <p className="gd-mono text-[10px] text-[var(--gd-accent)]">
                  {item.date || `Catatan ${String(idx + 1).padStart(2, "0")}`}
                </p>
                <h3 className="gd-display text-xl sm:text-2xl text-[var(--gd-ink)]">
                  {item.title}
                </h3>
                <p className="gd-body text-sm text-[var(--gd-ink-soft)] leading-relaxed">
                  {item.description}
                </p>
              </TemplateReveal>
            ))}
          </div>
        ) : (
          <div data-kn-story-layout="alternating" className="space-y-8 sm:space-y-12 max-w-4xl mx-auto">
            {items.map((item, idx) => {
              const flip = idx % 2 === 1;
              return (
                <TemplateReveal
                  key={item.id}
                  personality="garden"
                  delay={idx * 0.07}
                  className="grid grid-cols-1 md:grid-cols-[1fr_110px_1fr] gap-4 md:gap-6 items-center"
                >
                  <div
                    className={`gd-specimen-card p-6 sm:p-7 space-y-2.5 ${
                      flip ? "md:col-start-3 md:text-left" : "md:col-start-1 md:text-right"
                    }`}
                  >
                    <p className="gd-mono text-[10px] text-[var(--gd-accent)]">
                      Entri {String(idx + 1).padStart(2, "0")}
                      {item.date ? ` · ${item.date}` : ""}
                    </p>
                    <h3 className="gd-display text-xl sm:text-2xl text-[var(--gd-ink)]">
                      {item.title}
                    </h3>
                    <p className="gd-body text-sm text-[var(--gd-ink-soft)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Alternating botanical field illustration spacer on desktop */}
                  <div
                    aria-hidden="true"
                    className={`hidden md:flex md:col-start-2 md:row-start-1 justify-center items-center ${
                      flip ? "scale-x-[-1]" : ""
                    }`}
                  >
                    {idx % 4 === 0 ? (
                      <GardenWildflowerStem className="w-15 h-auto opacity-88" sway={false} />
                    ) : idx % 4 === 1 ? (
                      <GardenOliveSpecimen className="w-15 h-auto opacity-85" sway={false} />
                    ) : idx % 4 === 2 ? (
                      <GardenSpecimenBranch className="w-16 h-auto opacity-85" sway={false} />
                    ) : (
                      <GardenFernSpray className="w-16 h-auto opacity-80" sway={false} />
                    )}
                  </div>
                </TemplateReveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/** Mixed aspect ratio contact-sheet layout slots that stay balanced for any photo count. */
function getContactSlotClasses(idx: number, total: number): { span: string; aspect: string } {
  if (total === 1) return { span: "w-full max-w-md", aspect: "aspect-[4/5]" };
  if (total === 2) return { span: "col-span-1 md:col-span-6", aspect: "aspect-[4/5]" };
  if (total === 3) {
    if (idx === 0) return { span: "col-span-2 md:col-span-7", aspect: "aspect-[4/3]" };
    if (idx === 1) return { span: "col-span-1 md:col-span-5", aspect: "aspect-[4/5]" };
    return { span: "col-span-1 md:col-span-12 md:max-w-3xl md:mx-auto md:w-full", aspect: "aspect-[16/10]" };
  }
  const mod = idx % 5;
  if (mod === 0) return { span: "col-span-2 md:col-span-5", aspect: "aspect-[3/4]" };
  if (mod === 1) return { span: "col-span-1 md:col-span-4", aspect: "aspect-square" };
  if (mod === 2) return { span: "col-span-1 md:col-span-3", aspect: "aspect-[4/5]" };
  if (mod === 3) return { span: "col-span-1 md:col-span-7", aspect: "aspect-[16/10]" };
  return { span: "col-span-1 md:col-span-5", aspect: "aspect-[4/3]" };
}

export function GardenGallery(props: TemplateGalleryProps) {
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
      data-kn-template-component="garden-gallery"
      className="gd-section-pad gd-paper-surface"
    >
      <div className="gd-container">
        <GardenSectionHeader
          index="04"
          eyebrow="Contact Sheet"
          title={sectionLabel}
          subtitle="Kumpulan pelat foto pilihan yang disusun menyerupai lembaran arsip botani."
        />

        {gallery.length === 0 ? (
          <p className="gd-body text-sm italic text-[var(--gd-muted)]">
            Foto galeri belum diunggah.
          </p>
        ) : effectiveVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={gallery}
            onOpenLightbox={setSelectedIndex}
            wrapperClassName="max-w-3xl mx-auto space-y-4"
            frameClassName="gd-specimen-card p-2 sm:p-3"
            imageClassName="object-cover object-top gd-photo-botanical"
            arrowClassName="bg-[var(--gd-card)] border border-[var(--gd-rule)] text-[var(--gd-ink)] hover:border-[var(--gd-accent)]"
            activeThumbClassName="border-[var(--gd-accent)] ring-1 ring-[var(--gd-accent)] opacity-100"
            inactiveThumbClassName="border-[var(--gd-rule)] opacity-70 hover:opacity-100"
            counterClassName="gd-mono text-[10px] text-[var(--gd-muted)] tabular-nums shrink-0"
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
                <figure
                  key={`${String(photo.id)}-${idx}`}
                  className="break-inside-avoid gd-specimen-card p-2.5 sm:p-3 space-y-2"
                >
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat ${photo.alt || `foto ${idx + 1}`}`}
                    className={`relative block w-full overflow-hidden bg-[var(--gd-paper-alt)] ${aspectClass} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd-ink)]`}
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt={photo.alt || `Pelat foto ${idx + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(src)}
                        className="object-cover object-top gd-photo-botanical transition-transform duration-500 hover:scale-[1.03]"
                        sizes="(max-width: 768px) 50vw, 33vw"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center gd-mono text-[10px] text-[var(--gd-muted)]">
                        Kosong
                      </span>
                    )}
                  </button>
                  <figcaption className="flex items-center justify-between gap-2 gd-mono text-[10px] text-[var(--gd-muted)]">
                    <span>PL.{String(idx + 1).padStart(2, "0")}</span>
                    <span className="truncate">{photo.alt || "Arsip"}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        ) : (
          <div
            data-kn-gallery-layout="grid"
            className={
              gallery.length === 1
                ? "gd-contact-sheet-single"
                : "gd-contact-sheet"
            }
          >
            {gallery.map((photo, idx) => {
              const src = photo.src?.trim() || "";
              const slot = getContactSlotClasses(idx, gallery.length);
              return (
                <figure
                  key={`${String(photo.id)}-${idx}`}
                  className={`gd-specimen-card p-2.5 sm:p-3.5 space-y-2 ${slot.span}`}
                >
                  <button
                    type="button"
                    disabled={!src}
                    onClick={() => src && setSelectedIndex(idx)}
                    aria-label={`Lihat ${photo.alt || `foto ${idx + 1}`}`}
                    className={`relative block w-full overflow-hidden bg-[var(--gd-paper-alt)] ${slot.aspect} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd-ink)]`}
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt={photo.alt || `Pelat foto ${idx + 1}`}
                        fill
                        unoptimized={shouldUseUnoptimizedImage(src)}
                        className="object-cover object-top gd-photo-botanical transition-transform duration-500 hover:scale-[1.03]"
                        sizes="(max-width: 768px) 50vw, 45vw"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center gd-mono text-[10px] text-[var(--gd-muted)]">
                        Kosong
                      </span>
                    )}
                  </button>
                  <figcaption className="flex items-center justify-between gap-2 gd-mono text-[10px] text-[var(--gd-muted)]">
                    <span>PL.{String(idx + 1).padStart(2, "0")}</span>
                    <span className="truncate">{photo.alt || "Herbarium"}</span>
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

export function GardenRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="garden-rsvp"
      className="gd-section-pad gd-paper-alt border-y border-[var(--gd-rule)] relative overflow-hidden"
    >
      <div className="gd-container max-w-2xl relative">
        <GardenWildflowerStem
          className="hidden sm:block gd-edge-orn absolute -right-4 sm:-right-7 -top-10 w-20 sm:w-24 h-auto opacity-80 rotate-[14deg] z-20"
          sway
        />
        <div className="gd-specimen-card p-6 sm:p-11 relative overflow-hidden">
          <GardenDriedPetalScatter
            className="hidden sm:block gd-edge-orn absolute -left-3 -bottom-2 w-32 h-auto opacity-[0.26] -rotate-6 z-0"
            drift={false}
          />
          <div className="relative z-10 text-center space-y-2.5 mb-8">
            <p className="gd-mono text-[10px] text-[var(--gd-accent)]">
              05 / Kartu Korespondensi
            </p>
            <h2 className="gd-display text-[clamp(1.8rem,4vw,2.6rem)] leading-[1.08] text-[var(--gd-ink)]">
              {ctrl.sectionLabel}
            </h2>
            {ctrl.subtitle && (
              <p className="gd-body text-sm sm:text-[0.95rem] text-[var(--gd-ink-soft)]">
                {ctrl.subtitle}
              </p>
            )}
          </div>

          {ctrl.submitted ? (
            <div role="status" aria-live="polite" className="relative z-10 py-10 text-center space-y-3">
              <Check className="mx-auto text-[var(--gd-accent)]" size={28} aria-hidden="true" />
              <p className="gd-display text-2xl text-[var(--gd-ink)]">
                Konfirmasi Telah Diterima
              </p>
              <p className="gd-body text-sm text-[var(--gd-ink-soft)]">
                Terima kasih telah meluangkan waktu membalas undangan kami.
              </p>
            </div>
          ) : (
            <form onSubmit={ctrl.handleSubmit} className="relative z-10 space-y-6" noValidate>
              <div>
                <label htmlFor="gd-rsvp-name" className="gd-mono text-[10px] text-[var(--gd-ink-soft)] block mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="gd-rsvp-name"
                  name="name"
                  type="text"
                  value={ctrl.formData.name}
                  onChange={ctrl.handleFieldChange}
                  placeholder="Nama Anda atau keluarga"
                  className="gd-field-input"
                  aria-invalid={Boolean(ctrl.errors.name)}
                  aria-describedby={ctrl.errors.name ? "gd-rsvp-name-err" : undefined}
                  disabled={ctrl.isEditorMode}
                />
                {ctrl.errors.name && (
                  <p id="gd-rsvp-name-err" role="alert" className="text-xs text-[var(--gd-error)] mt-1.5 font-medium">
                    {ctrl.errors.name}
                  </p>
                )}
              </div>

              <div>
                <p className="gd-mono text-[10px] text-[var(--gd-ink-soft)] mb-3">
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
                        className={`min-h-[46px] px-4 border gd-mono text-[11px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd-ink)] ${
                          active
                            ? "bg-[var(--gd-accent)] text-[var(--gd-on-accent)] border-[var(--gd-accent)]"
                            : "bg-transparent text-[var(--gd-ink)] border-[var(--gd-rule)] hover:border-[var(--gd-accent)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {ctrl.errors.attendance && (
                  <p role="alert" className="text-xs text-[var(--gd-error)] mt-1.5 font-medium">
                    {ctrl.errors.attendance}
                  </p>
                )}
              </div>

              {ctrl.formData.attendance === "attending" && (
                <div>
                  <label htmlFor="gd-rsvp-count" className="gd-mono text-[10px] text-[var(--gd-ink-soft)] block mb-1">
                    Jumlah Tamu
                  </label>
                  <select
                    id="gd-rsvp-count"
                    name="guestCount"
                    value={ctrl.formData.guestCount}
                    onChange={ctrl.handleFieldChange}
                    className="gd-field-input"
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
                <label htmlFor="gd-rsvp-msg" className="gd-mono text-[10px] text-[var(--gd-ink-soft)] block mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  id="gd-rsvp-msg"
                  name="message"
                  rows={2}
                  value={ctrl.formData.message}
                  onChange={ctrl.handleFieldChange}
                  placeholder="Doa atau pesan singkat..."
                  className="gd-field-input resize-none"
                  disabled={ctrl.isEditorMode}
                />
              </div>

              {ctrl.submitError && (
                <p role="alert" className="text-xs text-center text-[var(--gd-error)] font-medium">
                  {ctrl.submitError}
                </p>
              )}

              <div className="pt-2 text-center">
                <button
                  type="submit"
                  disabled={ctrl.isLoading || ctrl.isEditorMode}
                  className="gd-btn-primary w-full sm:w-auto"
                >
                  <Send size={13} aria-hidden="true" />
                  <span>{ctrl.isLoading ? "Menyimpan..." : "Kirim Konfirmasi"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function GardenDigitalGift(props: TemplateDigitalGiftProps) {
  const ctrl = useDigitalGiftController(props);
  if (ctrl.allMethods.length === 0) return null;

  return (
    <section
      id="gift"
      data-kn-template-component="garden-digital-gift"
      className="gd-section-pad gd-paper-surface"
    >
      <div className="gd-container max-w-2xl text-center">
        <GardenSectionHeader
          index="06"
          eyebrow="Amplop Benih"
          title={ctrl.sectionLabel}
          subtitle={ctrl.note}
          align="center"
        />

        {!ctrl.isRevealed ? (
          <div className="relative max-w-md mx-auto">
            <GardenOliveSpecimen
              className="hidden sm:block gd-edge-orn absolute -left-10 -bottom-6 w-20 h-auto opacity-80 -rotate-[12deg] z-10"
              sway
            />
            <div className="gd-seed-envelope relative p-9 sm:p-12 space-y-5">
              <div className="flex flex-col items-center gap-2">
                <Flower2
                  size={26}
                  strokeWidth={1.35}
                  className="mx-auto text-[var(--gd-accent)]"
                  aria-hidden="true"
                />
                <GardenStemTick className="w-12 h-auto opacity-75" />
              </div>
              <p className="gd-mono text-[10px] text-[var(--gd-muted)]">
                Seed Packet Keepsake
              </p>
              <button
                type="button"
                onClick={() => ctrl.setIsRevealed(true)}
                className="gd-btn-outline w-full sm:w-auto"
              >
                Buka Tanda Kasih
              </button>
            </div>
          </div>
        ) : (
          <div className="gd-seed-envelope p-6 sm:p-10 space-y-6">
            <p className="gd-body text-sm text-[var(--gd-ink-soft)]">
              {ctrl.revealedSubtitle}
            </p>

            {/* Underline-tab owner switcher adapted from Animate UI pattern (zero pills) */}
            <div className="flex justify-center gap-6 border-b border-[var(--gd-rule)]">
              {ctrl.owners.map((owner) => {
                const active = ctrl.activeOwner === owner.id;
                return (
                  <button
                    key={owner.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => ctrl.setActiveOwner(owner.id)}
                    className={`min-h-[44px] px-2 gd-mono text-[11px] border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd-ink)] ${
                      active
                        ? "border-[var(--gd-accent)] text-[var(--gd-ink)] font-medium"
                        : "border-transparent text-[var(--gd-muted)] hover:text-[var(--gd-ink)]"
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
                  className="border border-[var(--gd-rule)] bg-[var(--gd-paper)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="gd-mono text-[10px] text-[var(--gd-accent)]">{m.label}</p>
                    <p className="gd-display text-lg sm:text-xl text-[var(--gd-ink)] tabular-nums break-all">
                      {m.accountNumber}
                    </p>
                    <p className="gd-body text-xs sm:text-sm text-[var(--gd-ink-soft)] break-words">
                      a.n. {m.accountHolder}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => ctrl.copyValue(m.accountNumber, m.id)}
                    aria-label={`Salin nomor rekening ${m.label}`}
                    className="gd-btn-outline shrink-0"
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
            <p className="sr-only" aria-live="polite">
              {ctrl.copiedId ? "Nomor rekening berhasil disalin ke papan klip." : ""}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export function GardenWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const allWishes = [...ctrl.pinnedWishes, ...ctrl.regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="garden-wishes"
      className="gd-section-pad gd-paper-alt border-t border-[var(--gd-rule)] relative overflow-hidden"
    >
      <GardenDriedPetalScatter
        className="hidden lg:block gd-edge-orn absolute top-12 right-10 w-[155px] h-auto opacity-[0.36] -rotate-[8deg] z-0"
        drift
      />
      <div className="gd-container relative z-10">
        <GardenSectionHeader
          index="07"
          eyebrow="Buku Doa"
          title={ctrl.sectionLabel}
          subtitle="Tuliskan pesan dan doa baik untuk perjalanan baru kami."
        />

        <div className="gd-guestbook-grid">
          <form
            onSubmit={ctrl.handleSubmit}
            className="gd-specimen-card p-6 sm:p-8 space-y-5"
          >
            <div>
              <label htmlFor="gd-wish-name" className="gd-mono text-[10px] text-[var(--gd-ink-soft)] block mb-1">
                Nama Pengirim
              </label>
              <input
                id="gd-wish-name"
                type="text"
                maxLength={WISH_NAME_MAX}
                value={ctrl.newName}
                onChange={(e) => ctrl.setNewName(e.target.value)}
                placeholder="Nama Anda"
                className="gd-field-input"
                disabled={ctrl.isEditorMode}
              />
            </div>
            <div>
              <label htmlFor="gd-wish-body" className="gd-mono text-[10px] text-[var(--gd-ink-soft)] block mb-1">
                Ucapan &amp; Doa
              </label>
              <textarea
                id="gd-wish-body"
                rows={4}
                maxLength={WISH_MESSAGE_MAX}
                value={ctrl.newWish}
                onChange={(e) => ctrl.setNewWish(e.target.value)}
                placeholder="Tuliskan doa terbaik bagi kedua mempelai..."
                className="gd-field-input resize-none"
                disabled={ctrl.isEditorMode}
              />
            </div>
            {ctrl.submitError && (
              <p role="alert" className="text-xs text-[var(--gd-error)] font-medium">
                {ctrl.submitError}
              </p>
            )}
            {ctrl.submitted && (
              <p role="status" aria-live="polite" className="gd-body text-sm italic text-[var(--gd-accent)]">
                Ucapan Anda telah tercatat dalam buku doa.
              </p>
            )}
            <button
              type="submit"
              disabled={ctrl.isLoading || ctrl.isEditorMode}
              className="gd-btn-primary w-full"
            >
              {ctrl.isLoading ? "Menyimpan..." : "Kirim Ucapan"}
            </button>
          </form>

          <div className="space-y-4 max-h-[28rem] overflow-y-auto pr-1">
            {ctrl.effectiveIsFetching ? (
              <p className="gd-body text-sm italic text-[var(--gd-muted)]">
                Memuat lembaran doa...
              </p>
            ) : allWishes.length === 0 ? (
              <div className="border border-dashed border-[var(--gd-rule)] p-8 text-center gd-body text-sm italic text-[var(--gd-muted)]">
                Belum ada ucapan tercatat. Jadilah yang pertama menuliskan doa restu.
              </div>
            ) : (
              allWishes.map((w) => (
                <article
                  key={w.id}
                  className="border-b border-[var(--gd-rule-soft)] pb-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="gd-display text-base text-[var(--gd-ink)] inline-flex items-center gap-1.5">
                      {w.isPinned && (
                        <Pin size={13} className="text-[var(--gd-accent)] shrink-0" aria-hidden="true" />
                      )}
                      {w.name}
                    </p>
                    <span className="gd-mono text-[10px] text-[var(--gd-muted)] shrink-0">
                      {formatWishDate(w.date)}
                    </span>
                  </div>
                  <p className="gd-body text-sm text-[var(--gd-ink-soft)] leading-relaxed break-words">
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

export function GardenClosing({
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
      data-kn-template-component="garden-closing"
      className="gd-section-pad gd-paper-surface border-t border-[var(--gd-rule)] relative overflow-hidden"
    >
      <GardenWildflowerStem
        className="hidden sm:block gd-edge-orn absolute bottom-4 left-4 md:left-12 w-24 md:w-32 h-auto opacity-[0.42] -rotate-[8deg] z-0"
        sway
      />
      <GardenOliveSpecimen
        className="hidden sm:block gd-edge-orn absolute bottom-4 right-4 md:right-12 w-24 md:w-32 h-auto opacity-[0.38] rotate-[10deg] z-0"
        sway
      />
      <div className="gd-container relative z-10 max-w-2xl text-center">
        <TemplateReveal personality="garden" className="space-y-6">
          <p className="gd-mono text-[10px] text-[var(--gd-muted)]">
            Endplate &middot; Arsip Koleksi
          </p>

          <GardenSpecimenStamp initials={initials || "G"} />

          {eyebrow?.trim() && (
            <p className="gd-mono text-[10px] text-[var(--gd-accent)]">{eyebrow}</p>
          )}

          {message?.trim() && (
            <p className="gd-body text-base sm:text-lg text-[var(--gd-ink-soft)] max-w-lg mx-auto leading-relaxed">
              {message}
            </p>
          )}

          <h2 className="gd-display-italic text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] text-[var(--gd-ink)] pt-1">
            {safeSignature}
          </h2>

          <GardenPressedDivider className="pt-2" />

          {familyNote?.trim() && (
            <p className="gd-mono text-[10px] text-[var(--gd-muted)] pt-1">
              {familyNote}
            </p>
          )}
        </TemplateReveal>
      </div>
    </section>
  );
}
