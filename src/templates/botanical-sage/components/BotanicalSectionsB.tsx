"use client";

import Image from "next/image";
import { Check, ChevronLeft, ChevronRight, Copy, Gift, Pin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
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
  TemplateGalleryCarousel,
  TemplateGalleryLightbox,
  useAutoScrollingWishTrack,
  useDigitalGiftController,
  useGalleryLightbox,
  useRsvpController,
  useWishesController,
} from "@/src/templates/shared/hooks";
import { TemplateReveal, TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";
import { BotanicalSectionDivider, BotanicalSprig } from "./BotanicalMotifs";

export function BotanicalStory(props: TemplateStoryProps) {
  const sectionLabel = props.sectionLabel ?? "Kisah Kami";
  const subtitle =
    props.subtitle ?? "Perjalanan hangat yang tumbuh perlahan menuju satu ikatan";
  const items: NonNullable<TemplateStoryProps["items"]> = props.items ?? invitation.story;
  const layoutVariant = props.layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-template-component="botanical-story"
      className="relative section bg-[var(--bg-secondary)] overflow-hidden"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--bg-secondary)]/85"
        opacityClass="opacity-18"
      />
      <div className="section-inner max-w-4xl mx-auto relative z-[1]">
        <div className="text-center max-w-xl mx-auto mb-10 md:mb-12">
          <p className="eyebrow mb-2">{sectionLabel}</p>
          {subtitle && (
            <p className="font-body text-sm text-[var(--text-secondary)]">{subtitle}</p>
          )}
          <BotanicalSectionDivider />
        </div>

        {items.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-secondary)]">
            Cerita cinta akan segera ditambahkan.
          </p>
        ) : layoutVariant === "timeline" ? (
          <div
            data-kn-role="botanical-story-grid"
            data-kn-story-layout="timeline"
            className="relative border-l border-[var(--accent)]/40 pl-5 sm:pl-8 space-y-6 max-w-2xl mx-auto"
          >
            {items.map((item, idx) => (
              <article
                key={item.id ?? `${item.title}-${idx}`}
                data-kn-role="botanical-card"
                className="relative border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-6 space-y-2.5 min-w-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[27px] sm:-left-[39px] top-6 h-3 w-3 rounded-full bg-[var(--accent)] ring-4 ring-[var(--bg-secondary)]"
                />
                <div className="flex items-center justify-between gap-2">
                  {item.date ? (
                    <span className="font-body text-xs uppercase tracking-[0.18em] text-[var(--accent)]">
                      {item.date}
                    </span>
                  ) : (
                    <span />
                  )}
                  <BotanicalSprig className="w-7 h-3.5 text-[var(--accent)]/60" />
                </div>
                <h3 className="font-display text-2xl text-[var(--text-primary)] break-words">
                  {item.title || "Momen"}
                </h3>
                {item.description && (
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : layoutVariant === "stacked" ? (
          <div
            data-kn-role="botanical-story-grid"
            data-kn-story-layout="stacked"
            className="max-w-xl mx-auto space-y-5 text-center"
          >
            {items.map((item, idx) => (
              <article
                key={item.id ?? `${item.title}-${idx}`}
                data-kn-role="botanical-card"
                className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 sm:p-7 space-y-3 min-w-0"
              >
                <BotanicalSprig className="w-8 h-4 mx-auto text-[var(--accent)]/65" />
                {item.date && (
                  <span className="block font-body text-xs uppercase tracking-[0.18em] text-[var(--accent)]">
                    {item.date}
                  </span>
                )}
                <h3 className="font-display text-2xl text-[var(--text-primary)] break-words">
                  {item.title || "Momen"}
                </h3>
                {item.description && (
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div
            data-kn-role="botanical-story-grid"
            data-kn-story-layout="alternating"
            className={
              items.length === 1
                ? "max-w-xl mx-auto grid grid-cols-1 gap-6"
                : "grid grid-cols-1 md:grid-cols-2 gap-6 items-start"
            }
          >
            {items.map((item, idx) => (
              <article
                key={item.id ?? `${item.title}-${idx}`}
                data-kn-role="botanical-card"
                className={`border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-6 space-y-2.5 min-w-0 ${
                  items.length > 1 && idx % 2 === 1 ? "md:mt-8" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  {item.date ? (
                    <span className="font-body text-xs uppercase tracking-[0.18em] text-[var(--accent)]">
                      {item.date}
                    </span>
                  ) : (
                    <span />
                  )}
                  <BotanicalSprig className="w-7 h-3.5 text-[var(--accent)]/60" />
                </div>
                <h3 className="font-display text-2xl text-[var(--text-primary)] break-words">
                  {item.title || "Momen"}
                </h3>
                {item.description && (
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed break-words">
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

export function BotanicalGallery(props: TemplateGalleryProps) {
  const {
    sectionLabel,
    layoutVariant = "grid",
    gallery: items,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  } = useGalleryLightbox(props);

  return (
    <section
      id="gallery"
      data-kn-template-component="botanical-gallery"
      className="section bg-[var(--bg-primary)]"
    >
      <div className="section-inner">
        <div className="text-center max-w-xl mx-auto mb-10">
          <p className="eyebrow mb-2">{sectionLabel}</p>
          <BotanicalSectionDivider />
        </div>

        {items.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-secondary)]">
            Galeri foto akan segera ditambahkan.
          </p>
        ) : layoutVariant === "carousel" ? (
          <TemplateGalleryCarousel
            gallery={items}
            onOpenLightbox={(idx) => setSelectedIndex(idx)}
            frameClassName="rounded-[22px] border border-[var(--accent)]/30"
            arrowClassName="rounded-full bg-[var(--bg-elevated)]/92 border border-[var(--accent)]/35 text-[var(--text-primary)] hover:border-[var(--accent)]"
            thumbClassName="rounded-lg"
            activeThumbClassName="border-[var(--accent)] ring-1 ring-[var(--accent)] opacity-100"
            inactiveThumbClassName="border-[var(--border)] opacity-60 hover:opacity-100"
          />
        ) : (
          <div
            data-kn-role="botanical-gallery-grid"
            data-kn-gallery-layout={layoutVariant}
            className={
              layoutVariant === "masonry"
                ? items.length === 1
                  ? "max-w-lg mx-auto"
                  : "columns-1 sm:columns-2 lg:columns-3 gap-4 sm:gap-5 space-y-4 sm:space-y-5"
                : items.length === 1
                  ? "max-w-lg mx-auto grid grid-cols-1 gap-4"
                  : items.length === 2
                    ? "max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5"
                    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
            }
          >
            {items.map((item: TemplateGallerySectionItem, idx: number) => {
              const mediaCss = buildMediaStyleCss(item.mediaStyle);
              const isHeroItem = layoutVariant === "grid" && idx === 0 && items.length >= 3;
              const src = item.src?.trim() || "";
              return (
                <button
                  key={`${String(item.id)}-${idx}`}
                  type="button"
                  data-kn-role="botanical-photo"
                  data-kn-hero={isHeroItem ? "true" : undefined}
                  disabled={!src}
                  onClick={() => src && setSelectedIndex(idx)}
                  style={mediaCss.containerStyle}
                  className={`group relative overflow-hidden bg-[var(--bg-secondary)] border border-[var(--accent)]/25 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] w-full ${
                    layoutVariant === "masonry"
                      ? `break-inside-avoid rounded-[20px] block ${resolveGalleryAspectClass(item.aspect, "aspect-[4/5]")}`
                      : isHeroItem
                        ? "sm:col-span-2 aspect-[16/10] rounded-[20px]"
                        : `${resolveGalleryAspectClass(item.aspect, "aspect-square")} ${
                            idx % 2 === 1 ? "rounded-t-full rounded-b-2xl" : "rounded-[18px]"
                          }`
                  }`}
                >
                  {src ? (
                    <Image
                      src={src}
                      alt={item.alt || "Foto galeri"}
                      fill
                      sizes={
                        isHeroItem
                          ? "(max-width: 640px) 92vw, 66vw"
                          : "(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 32vw"
                      }
                      unoptimized={shouldUseUnoptimizedImage(src)}
                      style={mediaCss.imgStyle}
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
                      <span className="font-body text-xs text-[var(--text-tertiary)]">
                        Foto belum diunggah
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <TemplateGalleryLightbox
        gallery={items}
        selectedIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onPrev={handlePrevious}
        onNext={handleNext}
      />
    </section>
  );
}

export function BotanicalRSVP(props: TemplateRSVPProps) {
  const ctrl = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-template-component="botanical-rsvp"
      className="section bg-[var(--bg-secondary)]"
    >
      <div className="section-inner max-w-xl mx-auto">
        <div className="text-center mb-8">
          <p className="eyebrow mb-2">{props.sectionLabel ?? "Konfirmasi Kehadiran"}</p>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            {props.subtitle ?? invitation.rsvp.deadlineNote}
          </p>
          <BotanicalSectionDivider />
        </div>

        <form
          onSubmit={ctrl.handleSubmit}
          noValidate
          className="border border-[var(--accent)]/30 bg-[var(--bg-elevated)] rounded-[22px] p-4 sm:p-8 space-y-5"
        >
          <div>
            <label htmlFor="botanical-rsvp-name" className="eyebrow block mb-2">
              Nama Tamu
            </label>
            <input
              id="botanical-rsvp-name"
              name="name"
              type="text"
              disabled={ctrl.submitted || ctrl.isLoading}
              value={ctrl.formData.name}
              onChange={ctrl.handleFieldChange}
              placeholder="Tuliskan nama Anda"
              className="input-editorial w-full"
            />
            {ctrl.errors.name && (
              <p className="mt-1 text-xs text-red-700 font-body">{ctrl.errors.name}</p>
            )}
          </div>

          <div>
            <p className="eyebrow mb-2">
              {[ctrl.mainEventTitle, formatEventDate(ctrl.mainEventDateISO, ctrl.mainEventDayName)]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2" role="radiogroup" aria-label="Status kehadiran">
              {ctrl.attendanceOptions.map((opt) => {
                const active = ctrl.formData.attendance === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={ctrl.submitted || ctrl.isLoading}
                    onClick={() => ctrl.setMainAttendance(opt.value)}
                    className={`min-h-[44px] px-3 sm:px-4 rounded-full border font-body text-[11px] sm:text-xs uppercase tracking-[0.08em] sm:tracking-[0.14em] whitespace-nowrap transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {ctrl.errors.attendance && (
              <p className="mt-1 text-xs text-red-700 font-body">{ctrl.errors.attendance}</p>
            )}
          </div>

          {ctrl.rsvpEvents.map((ev) => (
            <div key={ev.id}>
              <p className="eyebrow mb-2">
                {[ev.title, formatEventDate(ev.dateISO, ev.dayName)].filter(Boolean).join(" · ")}
              </p>
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2">
                {ctrl.attendanceOptions.map((opt) => {
                  const active = ctrl.formData.eventResponses[ev.id] === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={ctrl.submitted || ctrl.isLoading}
                      onClick={() => ctrl.setExtraEventAttendance(ev.id, active ? null : opt.value)}
                      className={`min-h-[44px] px-3 sm:px-4 rounded-full border font-body text-[11px] sm:text-xs uppercase tracking-[0.08em] sm:tracking-[0.14em] whitespace-nowrap transition-colors ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {ctrl.formData.attendance === "attending" && (
            <div>
              <label htmlFor="botanical-rsvp-guests" className="eyebrow block mb-2">
                Jumlah Tamu Hadir
              </label>
              <select
                id="botanical-rsvp-guests"
                name="guestCount"
                disabled={ctrl.submitted || ctrl.isLoading}
                value={ctrl.formData.guestCount}
                onChange={ctrl.handleFieldChange}
                className="input-editorial w-full"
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
            <label htmlFor="botanical-rsvp-message" className="eyebrow block mb-2">
              Pesan Tambahan (Opsional)
            </label>
            <textarea
              id="botanical-rsvp-message"
              name="message"
              rows={2}
              disabled={ctrl.submitted || ctrl.isLoading}
              value={ctrl.formData.message}
              onChange={ctrl.handleFieldChange}
              placeholder="Catatan kehadiran atau doa singkat..."
              className="input-editorial w-full resize-none"
            />
          </div>

          {ctrl.submitError && (
            <p className="text-xs text-amber-800 font-body">{ctrl.submitError}</p>
          )}
          {ctrl.submitted && (
            <p className="text-xs text-emerald-800 font-body">
              Terima kasih, konfirmasi kehadiran Anda telah tercatat.
            </p>
          )}

          <button
            type="submit"
            disabled={ctrl.submitted || ctrl.isLoading}
            className="btn-editorial-filled w-full min-h-[44px]"
          >
            {ctrl.isLoading ? "Mengirim..." : "Kirim Konfirmasi"}
          </button>
        </form>
      </div>
    </section>
  );
}

export function BotanicalWishes(props: TemplateWishesProps) {
  const ctrl = useWishesController(props);
  const { scrollerRef, pause, resume, scrollByCard } = useAutoScrollingWishTrack();
  const allWishes = [...ctrl.pinnedWishes, ...ctrl.regularWishes];

  return (
    <section
      id="wishes"
      data-kn-template-component="botanical-wishes"
      className="section bg-[var(--bg-primary)] overflow-hidden"
    >
      <div className="section-inner">
        <div className="text-center max-w-xl mx-auto mb-8">
          <p className="eyebrow mb-2">{props.sectionLabel ?? "Ucapan & Doa"}</p>
          <BotanicalSectionDivider />
        </div>

        <form
          onSubmit={ctrl.handleSubmit}
          className="max-w-xl mx-auto mb-10 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] rounded-[20px] p-4 sm:p-6 space-y-4"
        >
          <input
            type="text"
            value={ctrl.newName}
            onChange={(e) => ctrl.setNewName(e.target.value)}
            placeholder="Nama pengirim"
            maxLength={60}
            className="input-editorial w-full"
          />
          <textarea
            rows={3}
            value={ctrl.newWish}
            onChange={(e) => ctrl.setNewWish(e.target.value)}
            placeholder="Tuliskan doa restu untuk kedua mempelai..."
            maxLength={300}
            className="input-editorial w-full resize-none"
          />
          {ctrl.submitError && <p className="text-xs text-amber-800">{ctrl.submitError}</p>}
          {ctrl.submitted && <p className="text-xs text-emerald-800">Ucapan terkirim.</p>}
          <button
            type="submit"
            disabled={ctrl.isLoading || !ctrl.newName.trim() || !ctrl.newWish.trim()}
            className="btn-editorial min-h-[44px]"
          >
            {ctrl.isLoading ? "Mengirim..." : "Kirim Ucapan"}
          </button>
        </form>

        {ctrl.unavailable ? (
          <p className="text-center font-body text-sm text-[var(--text-tertiary)]">
            Buku ucapan belum dikonfigurasi.
          </p>
        ) : ctrl.effectiveIsFetching ? (
          <p className="text-center font-body text-sm text-[var(--text-tertiary)]">
            Memuat ucapan...
          </p>
        ) : allWishes.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-tertiary)]">
            Jadilah yang pertama menulis doa restu.
          </p>
        ) : (
          <div
            className="relative"
            onMouseEnter={pause}
            onMouseLeave={resume}
          >
            <div ref={scrollerRef} className="overflow-x-auto pb-2 [scrollbar-width:none]">
              <div className="flex w-max gap-4">
                {[0, 1].map((dupIdx) => (
                  <div key={dupIdx} className="flex shrink-0 gap-4" aria-hidden={dupIdx === 1}>
                    {allWishes.map((w) => (
                      <article
                        key={`${dupIdx}-${w.id}`}
                        data-scroll-card=""
                        className="w-[min(82vw,320px)] shrink-0 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] rounded-[18px] p-5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-lg text-[var(--text-primary)] truncate">
                            {w.name}
                          </h3>
                          {w.isPinned && <Pin size={13} className="text-[var(--accent)] shrink-0" />}
                        </div>
                        <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                          {w.message}
                        </p>
                        <p className="font-body text-[10px] text-[var(--text-tertiary)]">
                          {formatWishDate(w.date)}
                        </p>
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-center gap-3 mt-4">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                aria-label="Geser ucapan ke kiri"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Geser ucapan ke kanan"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function BotanicalDigitalGift(props: TemplateDigitalGiftProps) {
  const gift = useDigitalGiftController(props);

  return (
    <section
      id="gift"
      data-kn-template-component="botanical-digital-gift"
      className="section bg-[var(--bg-secondary)]"
    >
      <div className="section-inner max-w-xl mx-auto text-center">
        <p className="eyebrow mb-2">{gift.sectionLabel}</p>
        {gift.note && (
          <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed mb-6 break-words">
            {gift.note}
          </p>
        )}

        {!gift.isRevealed ? (
          <button
            type="button"
            onClick={() => gift.setIsRevealed(true)}
            className="btn-editorial inline-flex items-center gap-2 min-h-[44px]"
          >
            <Gift size={15} aria-hidden="true" />
            <span>Buka Tanda Kasih</span>
          </button>
        ) : gift.allMethods.length === 0 ? (
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Belum ada informasi rekening atau dompet digital yang ditambahkan.
          </p>
        ) : (
          <div className="border border-[var(--accent)]/30 bg-[var(--bg-elevated)] rounded-[22px] p-4 sm:p-6 space-y-5 text-left">
            <p className="font-body text-xs text-center text-[var(--text-secondary)]">
              {props.revealedSubtitle ?? "Rekening & dompet digital kedua mempelai"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {gift.owners.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => gift.setActiveOwner(o.id)}
                  className={`min-h-[44px] px-2 rounded-full border font-body text-xs transition-colors break-words ${
                    gift.activeOwner === o.id
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  {o.name}
                </button>
              ))}
            </div>
            {gift.ownerMethods.length === 0 ? (
              <p className="font-body text-xs text-center text-[var(--text-tertiary)] py-3">
                Belum ada rekening terdaftar untuk mempelai ini.
              </p>
            ) : (
              <div className="space-y-3">
                {gift.ownerMethods.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] rounded-xl p-4"
                  >
                    <div className="min-w-0">
                      <p className="eyebrow text-[var(--accent)]">{m.label}</p>
                      <p className="font-mono text-sm sm:text-base text-[var(--text-primary)] break-all">
                        {m.accountNumber}
                      </p>
                      <p className="font-body text-xs text-[var(--text-tertiary)] break-words">
                        a.n. {m.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void gift.copyValue(m.accountNumber, m.id)}
                      className="btn-editorial !px-3.5 !py-2 min-h-[44px] shrink-0 inline-flex items-center justify-center gap-1.5 self-start sm:self-center"
                    >
                      {gift.copiedId === m.id ? <Check size={13} /> : <Copy size={13} />}
                      <span>{gift.copiedId === m.id ? "Tersalin" : "Salin"}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function BotanicalClosing({
  eyebrow = "Dengan Segenap Kasih",
  message = invitation.closing.message,
  signatureHeading = invitation.closing.couple,
  familyNote = "",
  monogram = "",
}: TemplateClosingProps) {
  const displayMonogram = monogram.trim() || "♡";
  const displayHeading = signatureHeading.trim() || "Mempelai Berbahagia";

  return (
    <section
      id="closing"
      data-kn-template-component="botanical-closing"
      className="section bg-[var(--bg-primary)]"
    >
      <TemplateReveal
        personality="organic"
        className="section-inner max-w-xl mx-auto text-center space-y-6"
      >
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full border border-[var(--accent)]/40 bg-[var(--bg-elevated)] font-display text-2xl text-[var(--accent)]">
          {displayMonogram}
        </div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        {message && (
          <p className="font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed break-words">
            {message}
          </p>
        )}
        <BotanicalSprig className="w-12 h-6 mx-auto text-[var(--accent)]" />
        <p className="font-display text-3xl sm:text-4xl text-[var(--text-primary)] break-words">
          {displayHeading}
        </p>
        {familyNote && (
          <p className="font-body text-xs text-[var(--text-tertiary)] break-words">
            {familyNote}
          </p>
        )}
      </TemplateReveal>
    </section>
  );
}
