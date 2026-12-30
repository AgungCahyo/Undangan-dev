"use client";

import Image from "next/image";
import { Check, Copy, Lock, Send, Sparkles } from "lucide-react";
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
  CelebrationChampagneRibbon,
  CelebrationConfettiCluster,
  CelebrationPerforatedDivider,
  CelebrationSectionHeader,
  CelebrationSparkle,
  CelebrationStarburst,
} from "./CelebrationMotifs";

const STORY_BG = ["#fffdf7", "#fff1be", "#fdebd1", "#e9f7f2"];
const NOTE_TINTS = ["#fffdf7", "#fff2c2", "#ffe5df", "#e6f5ef"];

export function CelebrationStory(props: TemplateStoryProps) {
  const sectionLabel = props.sectionLabel ?? "The Timeline";
  const layoutVariant = props.layoutVariant ?? "alternating";
  const items = props.items !== undefined ? props.items : invitation.story;

  return (
    <section
      id="story"
      data-kn-template-component="celebration-story"
      className="cb-section cb-surface-cream overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#fff7e8]/88"
        opacityClass="opacity-22"
      />

      <CelebrationConfettiCluster
        float
        className="hidden lg:block cb-edge-orn absolute right-2 top-8 w-44 h-auto opacity-75 rotate-12 z-0"
      />
      <div className="relative z-10 cb-container">
        <CelebrationSectionHeader
          eyebrow={sectionLabel}
          title="How It Started"
          accentColor="#1b7a5c"
          subtitle={props.subtitle || "Dari momen kecil yang nggak sengaja sampai hari perayaan terbesar kami."}
        />

        {items.length === 0 ? (
          <div className="cb-card p-8 text-center">
            <p className="cb-body text-[var(--cb-ink-soft)]">Cerita kami akan segera hadir.</p>
          </div>
        ) : layoutVariant === "stacked" ? (
          <div data-kn-story-variant="stacked" className="max-w-2xl space-y-5">
            {items.map((item, idx) => (
              <TemplateReveal key={`${item.date}-${item.title}-${idx}`} personality="celebration" delay={idx * 0.05}>
                <article
                  className="border-2 border-[var(--cb-ink)] rounded-2xl p-6"
                  style={{
                    backgroundColor: STORY_BG[idx % STORY_BG.length],
                    boxShadow: "4px 4px 0 var(--cb-ink)",
                  }}
                >
                  <span className="cb-mono text-[0.7rem] font-bold text-[var(--cb-coral-deep)]">
                    CH {String(idx + 1).padStart(2, "0")} · {item.date}
                  </span>
                  <h3 className="cb-display cb-word-safe text-[clamp(1.25rem,2.4vw,1.65rem)] text-[var(--cb-ink)] mt-2">
                    {item.title}
                  </h3>
                  <p className="cb-body text-[0.95rem] text-[var(--cb-ink-soft)] mt-2">
                    {item.description}
                  </p>
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : layoutVariant === "timeline" ? (
          <div data-kn-story-variant="timeline" className="relative border-l-2 border-dashed border-[var(--cb-ink)]/45 pl-6 sm:pl-9 space-y-8 max-w-3xl">
            {items.map((item, idx) => (
              <TemplateReveal key={`${item.date}-${item.title}-${idx}`} personality="celebration" delay={idx * 0.06}>
                <article className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[33px] sm:-left-[45px] top-1.5 w-4 h-4 rounded-full border-2 border-[var(--cb-ink)]"
                    style={{ backgroundColor: idx % 2 === 0 ? "#e03e1a" : "#ffc928" }}
                  />
                  <span className="cb-mono text-[0.72rem] font-bold text-[var(--cb-mint)]">
                    {item.date}
                  </span>
                  <h3 className="cb-display cb-word-safe text-[clamp(1.3rem,2.6vw,1.75rem)] text-[var(--cb-ink)] mt-1">
                    {item.title}
                  </h3>
                  <p className="cb-body text-[0.96rem] text-[var(--cb-ink-soft)] mt-2">
                    {item.description}
                  </p>
                </article>
              </TemplateReveal>
            ))}
          </div>
        ) : (
          <div data-kn-story-variant="alternating" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item, idx) => (
              <TemplateReveal
                key={`${item.date}-${item.title}-${idx}`}
                personality="celebration"
                delay={idx * 0.07}
                className={idx % 2 === 1 ? "lg:mt-8" : ""}
              >
                <article
                  className="h-full border-2 border-[var(--cb-ink)] rounded-[22px] p-6 flex flex-col"
                  style={{
                    backgroundColor: STORY_BG[idx % STORY_BG.length],
                    boxShadow: "5px 5px 0 var(--cb-ink)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="cb-mono text-[0.7rem] font-bold px-2.5 py-1 rounded-lg border-2 border-[var(--cb-ink)] bg-[var(--cb-paper)] text-[var(--cb-ink)]">
                      {item.date}
                    </span>
                    <span className="cb-display text-[1.1rem] text-[var(--cb-coral)]">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="cb-display cb-word-safe text-[clamp(1.25rem,2.2vw,1.5rem)] text-[var(--cb-ink)]">
                    {item.title}
                  </h3>
                  <p className="cb-body text-[0.94rem] text-[var(--cb-ink-soft)] mt-3">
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

export function CelebrationGallery(props: TemplateGalleryProps) {
  const {
    sectionLabel,
    layoutVariant = "grid",
    gallery,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  } = useGalleryLightbox(props);

  const allowHeroSpan = gallery.length >= 3;

  return (
    <section
      id="gallery"
      data-kn-template-component="celebration-gallery"
      className="cb-section cb-surface-paper overflow-hidden"
    >
      <div className="cb-container">
        <CelebrationSectionHeader
          eyebrow={sectionLabel}
          title="The Good Times"
          accentColor="#e03e1a"
          subtitle="Potongan momen favorit, tawa candid, dan kenangan yang bikin kami makin nggak sabar."
        />

        {gallery.length === 0 ? (
          <div className="cb-card p-8 text-center">
            <p className="cb-body text-[var(--cb-ink-soft)]">Foto-foto akan segera ditambahkan.</p>
          </div>
        ) : layoutVariant === "carousel" ? (
          <div data-kn-gallery-variant="carousel">
            <TemplateGalleryCarousel
              gallery={gallery}
              onOpenLightbox={setSelectedIndex}
              frameClassName="border-2 border-[var(--cb-ink)] rounded-[22px] bg-[var(--cb-apricot)] shadow-[6px_6px_0_var(--cb-ink)]"
              arrowClassName="bg-[var(--cb-paper)] border-2 border-[var(--cb-ink)] text-[var(--cb-ink)] hover:bg-[var(--cb-marigold)] shadow-[2px_2px_0_var(--cb-ink)]"
              thumbClassName="rounded-xl border-2"
              activeThumbClassName="border-[var(--cb-coral)] ring-2 ring-[var(--cb-ink)] opacity-100"
              inactiveThumbClassName="border-[var(--cb-ink)]/40 opacity-70 hover:opacity-100"
              counterClassName="cb-mono cb-num text-[0.72rem] font-bold text-[var(--cb-ink)] shrink-0"
            />
          </div>
        ) : layoutVariant === "masonry" ? (
          <div data-kn-gallery-variant="masonry" className="cb-gallery-masonry">
            {gallery.map((item, idx) => {
              const blur = getBlurDataURL(item.src);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className="cb-gallery-item p-0 text-left focus-visible:outline-3 focus-visible:outline-[var(--cb-marigold)]"
                >
                  <Image
                    src={item.src}
                    alt={item.alt || `Foto ${idx + 1}`}
                    width={600}
                    height={item.aspect === "wide" ? 420 : item.aspect === "square" ? 600 : 750}
                    sizes="(max-width: 640px) 46vw, 360px"
                    placeholder={blur ? "blur" : undefined}
                    blurDataURL={blur}
                    unoptimized={shouldUseUnoptimizedImage(item.src)}
                    className="w-full h-auto block object-cover"
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <div data-kn-gallery-variant="grid" className="cb-gallery-grid">
            {gallery.map((item, idx) => {
              const isHero = allowHeroSpan && idx === 0;
              const blur = getBlurDataURL(item.src);
              const colSpan = isHero
                ? "col-span-2 sm:col-span-12 lg:col-span-7 aspect-[16/10]"
                : allowHeroSpan && idx === 1
                  ? "col-span-1 sm:col-span-6 lg:col-span-5 aspect-[4/4]"
                  : "col-span-1 sm:col-span-6 lg:col-span-4 aspect-[4/3]";

              return (
                <button
                  key={item.id}
                  type="button"
                  data-kn-hero={isHero ? "true" : undefined}
                  onClick={() => setSelectedIndex(idx)}
                  className={`cb-gallery-item p-0 focus-visible:outline-3 focus-visible:outline-[var(--cb-marigold)] ${colSpan}`}
                >
                  <Image
                    src={item.src}
                    alt={item.alt || `Foto ${idx + 1}`}
                    fill
                    sizes={isHero ? "(max-width: 640px) 94vw, 680px" : "(max-width: 640px) 46vw, 380px"}
                    placeholder={blur ? "blur" : undefined}
                    blurDataURL={blur}
                    unoptimized={shouldUseUnoptimizedImage(item.src)}
                    className="object-cover object-top"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedIndex !== null && (
        <TemplateGalleryLightbox
          gallery={gallery}
          selectedIndex={selectedIndex}
          onClose={() => setSelectedIndex(null)}
          onPrev={handlePrevious}
          onNext={handleNext}
        />
      )}
    </section>
  );
}

export function CelebrationRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="celebration-rsvp"
      className="cb-section cb-surface-apricot overflow-hidden"
    >
      <div className="cb-container">
        <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 lg:gap-12 items-start">
          <div>
            <CelebrationSectionHeader
              eyebrow={ctrl.sectionLabel}
              title="You're on the List!"
              accentColor="#e03e1a"
              subtitle={ctrl.subtitle || "Konfirmasi kehadiran supaya kursi & porsi terbaik sudah aman untuk Anda."}
            />
            <div className="hidden lg:block cb-edge-orn relative w-56 mt-4" aria-hidden="true">
              <CelebrationConfettiCluster
                float
                className="absolute -left-6 -top-6 w-36 h-auto opacity-85 -rotate-12 z-0"
              />
              <Image
                src="/images/templates/celebration-cake.webp"
                alt=""
                width={520}
                height={520}
                unoptimized
                className="relative z-10 cb-spot-img cb-float-gentle"
              />
            </div>
          </div>

          <TemplateReveal personality="celebration" className="relative">
            <CelebrationChampagneRibbon
              sway
              className="hidden sm:block cb-edge-orn absolute -right-8 -top-9 w-22 h-auto rotate-12 z-20"
            />
            <div className="cb-ticket">
              <div className="px-6 py-4 bg-[var(--cb-ink)] text-[var(--cb-cream)] flex items-center justify-between gap-2">
                <span className="cb-mono text-[0.72rem] font-bold">
                  CHECK-IN · {ctrl.mainEventTitle}
                </span>
                <CelebrationSparkle color="#ffc928" className="w-4 h-4 shrink-0" />
              </div>

              <div className="p-6 sm:p-8 bg-[var(--cb-paper)]">
                {ctrl.submitted ? (
                  <div className="py-8 text-center">
                    <div className="inline-flex w-14 h-14 items-center justify-center rounded-full bg-[var(--cb-mint)] text-[var(--cb-paper)] border-2 border-[var(--cb-ink)] mb-4">
                      <Check className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <h3 className="cb-display text-[1.5rem] text-[var(--cb-ink)]">
                      Confirmed!
                    </h3>
                    <p className="cb-body text-[var(--cb-ink-soft)] mt-2">
                      Terima kasih sudah mengisi konfirmasi kehadiran. Sampai ketemu di pesta!
                    </p>
                  </div>
                ) : (
                  <form onSubmit={ctrl.handleSubmit} className="space-y-5" noValidate>
                    <div>
                      <label htmlFor="cb-rsvp-name" className="cb-mono text-[0.72rem] font-bold text-[var(--cb-ink)] block mb-2">
                        Nama Lengkap
                      </label>
                      <input
                        id="cb-rsvp-name"
                        name="name"
                        type="text"
                        value={ctrl.formData.name}
                        onChange={ctrl.handleFieldChange}
                        placeholder="Contoh: Bima Arya"
                        className="cb-input"
                        required
                      />
                      {ctrl.errors.name && (
                        <p className="text-[0.84rem] font-medium text-[var(--cb-coral-deep)] mt-1.5">
                          {ctrl.errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <span className="cb-mono text-[0.72rem] font-bold text-[var(--cb-ink)] block mb-2">
                        Apakah Anda Hadir?
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {ctrl.attendanceOptions.map((option) => {
                          const active = ctrl.formData.attendance === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => ctrl.setMainAttendance(option.value)}
                              className={`min-h-[46px] px-4 py-2.5 rounded-xl border-2 border-[var(--cb-ink)] cb-body font-bold text-[0.94rem] cursor-pointer transition-all ${
                                active
                                  ? "bg-[var(--cb-marigold)] text-[var(--cb-ink)]"
                                  : "bg-[var(--cb-paper)] text-[var(--cb-ink)] hover:bg-[var(--cb-apricot)]"
                              }`}
                              style={active ? { boxShadow: "3px 3px 0 var(--cb-ink)" } : undefined}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {ctrl.formData.attendance === "attending" && (
                      <div>
                        <label htmlFor="cb-rsvp-count" className="cb-mono text-[0.72rem] font-bold text-[var(--cb-ink)] block mb-2">
                          Jumlah Tamu
                        </label>
                        <select
                          id="cb-rsvp-count"
                          value={ctrl.formData.guestCount}
                          onChange={(e) => ctrl.setGuestCount(e.target.value)}
                          className="cb-input"
                        >
                          {["1", "2", "3", "4", "5"].map((n) => (
                            <option key={n} value={n}>{n} orang</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {ctrl.rsvpEvents.length > 1 && ctrl.formData.attendance === "attending" && (
                      <div className="pt-2 space-y-3 border-t-2 border-dashed border-[var(--cb-ink)]/25">
                        <span className="cb-mono text-[0.7rem] font-bold text-[var(--cb-ink-soft)] block">
                          Konfirmasi Per Sesi
                        </span>
                        {ctrl.rsvpEvents.map((ev) => (
                          <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2">
                            <span className="cb-body font-bold text-[0.92rem] text-[var(--cb-ink)]">
                              {ev.title}
                            </span>
                            <div className="flex gap-2">
                              {ctrl.attendanceOptions.map((opt) => {
                                const selected = (ctrl.formData.eventResponses?.[ev.id] ?? "attending") === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => ctrl.setExtraEventAttendance(ev.id, opt.value)}
                                    className={`min-h-[40px] px-3 rounded-lg border-2 border-[var(--cb-ink)] cb-mono text-[0.65rem] font-bold cursor-pointer ${
                                      selected
                                        ? "bg-[var(--cb-mint)] text-[var(--cb-paper)]"
                                        : "bg-[var(--cb-paper)] text-[var(--cb-ink)]"
                                    }`}
                                  >
                                    {opt.value === "attending" ? "Hadir" : "Belum"}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div>
                      <label htmlFor="cb-rsvp-note" className="cb-mono text-[0.72rem] font-bold text-[var(--cb-ink)] block mb-2">
                        Catatan Tambahan (Opsional)
                      </label>
                      <textarea
                        id="cb-rsvp-note"
                        name="message"
                        rows={3}
                        value={ctrl.formData.message}
                        onChange={ctrl.handleFieldChange}
                        placeholder="Request lagu favorit atau pesan singkat..."
                        className="cb-input resize-none"
                      />
                    </div>

                    {ctrl.submitError && (
                      <p className="text-[0.88rem] font-bold text-[var(--cb-coral-deep)]">
                        {ctrl.submitError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={ctrl.isLoading || ctrl.isEditorMode}
                      className="cb-btn cb-btn-coral w-full disabled:opacity-60"
                    >
                      <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{ctrl.isLoading ? "Mengirim..." : "Kirim Konfirmasi"}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </TemplateReveal>
        </div>
      </div>
    </section>
  );
}

export function CelebrationWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const allWishes = [...ctrl.pinnedWishes, ...ctrl.regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="celebration-wishes"
      className="relative cb-section cb-surface-cream overflow-hidden"
    >
      <CelebrationConfettiCluster
        float
        className="hidden md:block cb-edge-orn absolute -right-8 top-10 w-44 h-auto opacity-75 rotate-12 -scale-x-100 z-0"
      />
      <div className="relative z-10 cb-container">
        <CelebrationSectionHeader
          eyebrow={ctrl.sectionLabel}
          title="Leave a Little Love"
          accentColor="#b8296b"
          subtitle="Tulis doa, pesan hangat, atau cerita paling kocak soal kami di papan ucapan ini."
        />

        <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-8 items-start">
          <form
            onSubmit={ctrl.handleSubmit}
            className="cb-card p-6 sm:p-7 space-y-4"
            noValidate
          >
            <div>
              <label htmlFor="cb-wish-name" className="cb-mono text-[0.7rem] font-bold text-[var(--cb-ink)] block mb-1.5">
                Dari
              </label>
              <input
                id="cb-wish-name"
                type="text"
                maxLength={WISH_NAME_MAX}
                value={ctrl.newName}
                onChange={(e) => ctrl.setNewName(e.target.value)}
                placeholder="Nama Anda"
                className="cb-input"
              />
            </div>
            <div>
              <label htmlFor="cb-wish-msg" className="cb-mono text-[0.7rem] font-bold text-[var(--cb-ink)] block mb-1.5">
                Ucapan &amp; Doa
              </label>
              <textarea
                id="cb-wish-msg"
                rows={4}
                maxLength={WISH_MESSAGE_MAX}
                value={ctrl.newWish}
                onChange={(e) => ctrl.setNewWish(e.target.value)}
                placeholder="Semoga langgeng, seru terus, dan selalu kompak!"
                className="cb-input resize-none"
              />
            </div>
            {ctrl.submitError && (
              <p className="text-[0.85rem] font-bold text-[var(--cb-coral-deep)]">
                {ctrl.submitError}
              </p>
            )}
            {ctrl.submitted && (
              <p className="text-[0.85rem] font-bold text-[var(--cb-mint)]">
                Ucapan berhasil ditempel! Terima kasih.
              </p>
            )}
            <button
              type="submit"
              disabled={ctrl.isLoading || ctrl.isEditorMode || !ctrl.newName.trim() || !ctrl.newWish.trim()}
              className="cb-btn cb-btn-mint w-full disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{ctrl.isLoading ? "Menempel..." : "Tempel Ucapan"}</span>
            </button>
          </form>

          <div>
            {ctrl.effectiveIsFetching ? (
              <div className="cb-card p-8 text-center">
                <p className="cb-body text-[var(--cb-ink-soft)]">Memuat ucapan...</p>
              </div>
            ) : allWishes.length === 0 ? (
              <div className="border-2 border-dashed border-[var(--cb-ink)]/45 rounded-[22px] p-10 text-center bg-[var(--cb-paper)]/70">
                <p className="cb-display text-[1.15rem] text-[var(--cb-ink)]">
                  Papan Ucapan Masih Kosong
                </p>
                <p className="cb-body text-[0.94rem] text-[var(--cb-ink-soft)] mt-2">
                  Jadilah orang pertama yang mengirim semangat &amp; doa terbaik!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {allWishes.slice(0, 12).map((wish, idx) => (
                  <article
                    key={wish.id}
                    className="border-2 border-[var(--cb-ink)] rounded-2xl p-5 flex flex-col justify-between"
                    style={{
                      backgroundColor: NOTE_TINTS[idx % NOTE_TINTS.length],
                      boxShadow: "4px 4px 0 var(--cb-ink)",
                    }}
                  >
                    <p className="cb-body text-[0.95rem] text-[var(--cb-ink)] cb-word-safe">
                      &ldquo;{wish.message}&rdquo;
                    </p>
                    <div className="mt-4 pt-3 border-t border-dashed border-[var(--cb-ink)]/30 flex items-center justify-between gap-2">
                      <span className="cb-mono text-[0.68rem] font-bold text-[var(--cb-ink)] truncate">
                        {wish.name}
                      </span>
                      <span className="cb-mono cb-num text-[0.62rem] text-[var(--cb-ink-muted)] shrink-0">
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

export function CelebrationDigitalGift(props: TemplateDigitalGiftProps) {
  const ctrl = useDigitalGiftController(props);

  return (
    <section
      id="gift"
      data-kn-template-component="celebration-digital-gift"
      className="cb-section cb-surface-paper overflow-hidden"
    >
      <div className="cb-container max-w-4xl">
        <CelebrationSectionHeader
          eyebrow={ctrl.sectionLabel}
          title="Send the Love"
          accentColor="#ffc928"
          align="center"
          subtitle={ctrl.note}
        />

        {ctrl.allMethods.length === 0 ? (
          <div className="cb-card p-8 text-center">
            <p className="cb-body text-[var(--cb-ink-soft)]">
              Doa restu Anda adalah hadiah terbaik bagi kami.
            </p>
          </div>
        ) : !ctrl.isRevealed ? (
          <div className="text-center">
            <button
              type="button"
              onClick={() => ctrl.setIsRevealed(true)}
              className="cb-btn cb-btn-marigold"
            >
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tampilkan Tanda Kasih</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-center gap-3 flex-wrap">
              {ctrl.owners.map((owner) => {
                const active = ctrl.activeOwner === owner.id;
                return (
                  <button
                    key={owner.id}
                    type="button"
                    onClick={() => {
                      ctrl.setActiveOwner(owner.id);
                      ctrl.setCopiedId(null);
                    }}
                    className={`cb-btn ${active ? "cb-btn-coral" : "cb-btn-paper"}`}
                  >
                    {owner.name}
                  </button>
                );
              })}
            </div>

            {ctrl.revealedSubtitle && (
              <p className="cb-body text-center text-[0.94rem] text-[var(--cb-ink-soft)]">
                {ctrl.revealedSubtitle}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {ctrl.ownerMethods.map((method, idx) => {
                const isCopied = ctrl.copiedId === method.id;
                return (
                  <article
                    key={method.id}
                    className="cb-ticket"
                  >
                    <div
                      className="px-5 py-3 border-b-2 border-[var(--cb-ink)] flex items-center justify-between"
                      style={{
                        backgroundColor: idx % 2 === 0 ? "#ffc928" : "#1b7a5c",
                        color: idx % 2 === 0 ? "#1c1815" : "#fffdf7",
                      }}
                    >
                      <span className="cb-mono text-[0.7rem] font-bold">
                        {method.type === "ewallet" ? "E-WALLET" : "TRANSFER BANK"}
                      </span>
                      <span className="cb-mono text-[0.7rem] font-bold">
                        {method.label}
                      </span>
                    </div>
                    <div className="p-5 sm:p-6 bg-[var(--cb-paper)]">
                      <p className="cb-display cb-num text-[clamp(1.2rem,2.4vw,1.5rem)] text-[var(--cb-ink)] break-all">
                        {method.accountNumber}
                      </p>
                      <p className="cb-body text-[0.9rem] text-[var(--cb-ink-soft)] mt-1">
                        a.n. {method.accountHolder}
                      </p>
                      <button
                        type="button"
                        onClick={() => ctrl.copyValue(method.accountNumber, method.id)}
                        className={`cb-btn w-full mt-5 ${isCopied ? "cb-btn-mint" : "cb-btn-paper"}`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Tersalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Salin Nomor</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function CelebrationClosing(props: TemplateClosingProps) {
  const eyebrow = props.eyebrow ?? "See You at the Party!";
  const message =
    props.message ??
    "Kehadiran, senyum, dan doa Anda adalah alasan pesta ini terasa lengkap. Sampai jumpa di hari bahagia kami!";
  const signature = props.signatureHeading ?? "";
  const familyNote = props.familyNote ?? "";
  const monogram = props.monogram ?? "";

  return (
    <section
      id="closing"
      data-kn-template-component="celebration-closing"
      className="relative cb-section cb-surface-ink overflow-hidden text-center"
    >
      <CelebrationConfettiCluster
        float
        className="hidden sm:block cb-edge-orn absolute -left-10 top-10 w-44 md:w-56 h-auto opacity-80 -rotate-12 z-0"
      />
      <CelebrationConfettiCluster
        float
        className="hidden sm:block cb-edge-orn absolute -right-10 bottom-10 w-44 md:w-56 h-auto opacity-80 rotate-12 -scale-x-100 z-0"
      />
      <div className="relative z-10 cb-container max-w-3xl mx-auto">
        <TemplateReveal personality="celebration">
          {monogram && (
            <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
              <CelebrationStarburst className="absolute inset-0 w-full h-full cb-spin-slow" />
              <span className="relative z-10 cb-display text-[1.15rem] text-[var(--cb-ink)]">
                {monogram}
              </span>
            </div>
          )}

          <p className="cb-mono text-[0.76rem] font-bold text-[#ffc928]">
            {eyebrow}
          </p>

          <p className="cb-body text-[1rem] sm:text-[1.12rem] text-[#f2e8da] mt-5 max-w-xl mx-auto">
            {message}
          </p>

          <CelebrationPerforatedDivider label="WITH LOVE & CONFETTI" tone="dark" />

          {signature && (
            <h2 className="cb-display cb-word-safe text-[clamp(2.2rem,6vw,4.1rem)] text-[var(--cb-cream)]">
              {signature}
            </h2>
          )}

          {familyNote && (
            <p className="cb-mono text-[0.74rem] text-[#e6dac9] mt-4">
              {familyNote}
            </p>
          )}
        </TemplateReveal>
      </div>
    </section>
  );
}
