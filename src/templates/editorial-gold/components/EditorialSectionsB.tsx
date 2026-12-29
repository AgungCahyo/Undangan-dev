"use client";

import { useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Pin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { formatEventDate } from "@/src/lib/event-date";
import { ATTENDANCE_OPTIONS } from "@/src/types/rsvp";
import type {
  TemplateClosingProps,
  TemplateDigitalGiftProps,
  TemplateRSVPProps,
  TemplateStoryProps,
  TemplateWishesProps,
} from "@/src/templates/shared/contracts";
import {
  WISH_MESSAGE_MAX,
  WISH_NAME_MAX,
  formatWishDate,
  useAutoScrollingWishTrack,
  useDigitalGiftController,
  useRsvpController,
  useWishesController,
} from "@/src/templates/shared/hooks";
import {
  EditorialBotanicalDivider,
  EditorialCardFlourish,
  EditorialFoilMistLayer,
  EditorialFolioHeader,
  EditorialWreathSeal,
} from "./EditorialMotifs";
import {
  EditorialAccentSettle,
  EditorialMaskReveal,
  EditorialRhythmItem,
} from "./EditorialMotion";
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";

export function EditorialStory(props: TemplateStoryProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const items: NonNullable<TemplateStoryProps["items"]> = props.items ?? invitation.story;
  const sectionLabel = props.sectionLabel ?? "Kisah Kami";
  const subtitle =
    props.subtitle ?? "Jejak langkah perjalanan cinta yang membawa kami ke ikatan suci ini";
  const layoutVariant = props.layoutVariant ?? "alternating";

  return (
    <section
      id="story"
      data-kn-render-mode={renderMode}
      className="relative section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[var(--bg-primary)]/86"
        opacityClass="opacity-18"
      />
      <div className="section-inner max-w-4xl relative z-[1]">
        <EditorialFolioHeader
          folio="04"
          title={sectionLabel}
          subtitle={subtitle}
          dividerVariant="botanical"
        />

        {items.length === 0 ? (
          <p className="border-t border-[var(--border)] py-8 text-center font-body text-sm text-[var(--text-secondary)]">
            Cerita cinta akan segera ditambahkan.
          </p>
        ) : layoutVariant === "timeline" ? (
          <div
            data-kn-story-layout="timeline"
            className="relative border-l border-[var(--border)] pl-5 sm:pl-8 space-y-10 max-w-2xl mx-auto"
          >
            {items.map((item, idx) => (
              <EditorialRhythmItem
                key={item.id ?? `${item.title}-${idx}`}
                delay={idx * 0.08}
                x={-12}
                y={12}
              >
                <article data-kn-role="editorial-story-row" className="relative space-y-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] sm:-left-[37px] top-1.5 h-2.5 w-2.5 rotate-45 border border-[var(--accent)] bg-[var(--bg-primary)]"
                  />
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[var(--accent)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {item.date && <time className="eyebrow">{item.date}</time>}
                  </div>
                  <h3 className="font-display text-2xl sm:text-[1.75rem] text-[var(--text-primary)] break-words">
                    {item.title || "Momen"}
                  </h3>
                  {item.description && (
                    <p className="font-body text-sm md:text-[0.95rem] leading-relaxed text-[var(--text-secondary)] break-words">
                      {item.description}
                    </p>
                  )}
                </article>
              </EditorialRhythmItem>
            ))}
          </div>
        ) : layoutVariant === "stacked" ? (
          <div
            data-kn-story-layout="stacked"
            className="max-w-2xl mx-auto text-center divide-y divide-[var(--border)] border-t border-[var(--border)]"
          >
            {items.map((item, idx) => (
              <EditorialRhythmItem
                key={item.id ?? `${item.title}-${idx}`}
                delay={idx * 0.08}
                y={16}
              >
                <article data-kn-role="editorial-story-row" className="py-9 space-y-3 min-w-0">
                  {item.date && <time className="eyebrow block">{item.date}</time>}
                  <h3 className="font-display text-2xl sm:text-[1.85rem] text-[var(--text-primary)] break-words">
                    {item.title || "Momen"}
                  </h3>
                  <div className="max-w-[180px] mx-auto">
                    <EditorialBotanicalDivider variant="botanical" className="w-24 sm:w-28 opacity-80" />
                  </div>
                  {item.description && (
                    <p className="font-body text-sm md:text-[0.95rem] leading-relaxed text-[var(--text-secondary)] break-words">
                      {item.description}
                    </p>
                  )}
                </article>
              </EditorialRhythmItem>
            ))}
          </div>
        ) : (
          <div
            data-kn-story-layout="alternating"
            className="border-t border-[var(--border)] divide-y divide-[var(--border)]"
          >
            {items.map((item, idx) => (
              <EditorialRhythmItem
                key={item.id ?? `${item.title}-${idx}`}
                delay={idx * 0.08}
                x={idx % 2 === 1 ? 18 : -18}
                y={10}
              >
                <article
                  data-kn-role="editorial-story-row"
                  className={`py-8 md:py-10 grid grid-cols-1 gap-4 md:gap-10 items-baseline min-w-0 ${
                    idx % 2 === 1
                      ? "md:grid-cols-[0.7fr_0.3fr] md:text-right"
                      : "md:grid-cols-[0.3fr_0.7fr]"
                  }`}
                >
                  <div
                    className={`flex items-baseline gap-3 ${
                      idx % 2 === 1 ? "md:order-2 md:justify-end" : ""
                    }`}
                  >
                    <span className="font-mono text-xs text-[var(--accent)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {item.date && <time className="eyebrow">{item.date}</time>}
                  </div>
                  <div className={`space-y-2.5 min-w-0 ${idx % 2 === 1 ? "md:order-1" : ""}`}>
                    <h3 className="font-display text-2xl sm:text-[1.75rem] text-[var(--text-primary)] break-words">
                      {item.title || "Momen"}
                    </h3>
                    {item.description && (
                      <p className="font-body text-sm md:text-[0.95rem] leading-relaxed text-[var(--text-secondary)] break-words">
                        {item.description}
                      </p>
                    )}
                  </div>
                </article>
              </EditorialRhythmItem>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function EditorialRSVP(props: TemplateRSVPProps) {
  const rsvp = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-render-mode={rsvp.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-xl">
        <EditorialFolioHeader folio="05" title={rsvp.sectionLabel} subtitle={rsvp.subtitle} />

        <form onSubmit={rsvp.handleSubmit} noValidate className="space-y-8">
          <div>
            <label htmlFor="editorial-rsvp-name" className="eyebrow block mb-2.5">
              Nama Lengkap
            </label>
            <input
              id="editorial-rsvp-name"
              type="text"
              name="name"
              value={rsvp.formData.name}
              onChange={rsvp.handleFieldChange}
              placeholder="Masukkan nama Anda"
              className="input-editorial w-full capitalize"
              aria-invalid={!!rsvp.errors.name}
            />
            {rsvp.errors.name && (
              <p className="text-red-600/85 text-xs mt-2 font-body">{rsvp.errors.name}</p>
            )}
          </div>

          <fieldset>
            <legend className="eyebrow block mb-2">Kehadiran</legend>
            <div className="border-y border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
              {[
                {
                  id: "main",
                  title: rsvp.mainEventTitle,
                  date: formatEventDate(rsvp.mainEventDateISO, rsvp.mainEventDayName),
                },
                ...rsvp.rsvpEvents.map((ev) => ({
                  id: ev.id,
                  title: ev.title,
                  date: formatEventDate(ev.dateISO, ev.dayName),
                })),
              ].map((row) => {
                const isMain = row.id === "main";
                const val = isMain
                  ? rsvp.formData.attendance
                  : (rsvp.formData.eventResponses[row.id] ?? "");
                return (
                  <div
                    key={row.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-lg text-[var(--text-primary)] break-words">
                        {row.title}
                      </p>
                      {row.date && (
                        <p className="font-body text-xs text-[var(--text-tertiary)]">{row.date}</p>
                      )}
                    </div>
                    <div
                      className="flex flex-wrap gap-2 sm:gap-0 sm:inline-flex sm:border sm:border-[var(--border)] sm:shrink-0"
                      role="radiogroup"
                      aria-label={row.title}
                    >
                      {ATTENDANCE_OPTIONS.map((opt, idx) => {
                        const active = val === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() =>
                              isMain
                                ? rsvp.setMainAttendance(active ? "" : opt.value)
                                : rsvp.setExtraEventAttendance(row.id, active ? null : opt.value)
                            }
                            className={`flex-1 min-w-[92px] sm:flex-none px-3 sm:px-4 py-2.5 min-h-[44px] border border-[var(--border)] sm:border-0 font-body text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.18em] transition-colors ${
                              idx > 0 ? "sm:border-l sm:border-[var(--border)]" : ""
                            } ${
                              active
                                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] border-[var(--text-primary)]"
                                : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            {rsvp.errors.attendance && (
              <p className="text-red-600/85 text-xs mt-2 font-body">{rsvp.errors.attendance}</p>
            )}
          </fieldset>

          {rsvp.formData.attendance === "attending" && (
            <div>
              <p className="eyebrow block mb-3" id="editorial-rsvp-guests">
                Jumlah Tamu
              </p>
              <div
                role="radiogroup"
                aria-labelledby="editorial-rsvp-guests"
                className="flex flex-wrap gap-5"
              >
                {["1", "2", "3", "4", "5"].map((count) => {
                  const active = rsvp.formData.guestCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => rsvp.setGuestCount(count)}
                      className={`min-h-[44px] min-w-[44px] px-2 font-display text-2xl tabular-nums border-b transition-colors ${
                        active
                          ? "border-[var(--text-primary)] text-[var(--text-primary)]"
                          : "border-transparent text-[var(--text-tertiary)]"
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
              {rsvp.errors.guestCount && (
                <p className="text-red-600/85 text-xs mt-2 font-body">{rsvp.errors.guestCount}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="editorial-rsvp-message" className="eyebrow block mb-2.5">
              Pesan (Opsional)
            </label>
            <textarea
              id="editorial-rsvp-message"
              name="message"
              value={rsvp.formData.message}
              onChange={rsvp.handleFieldChange}
              placeholder="Tulis pesan untuk mempelai..."
              rows={3}
              className="input-editorial w-full resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={rsvp.submitted || rsvp.isLoading}
            className="btn-editorial-filled w-full min-h-[46px] text-center"
          >
            {rsvp.isLoading
              ? "Mengirim..."
              : rsvp.submitted
                ? "Terima Kasih"
                : "Kirim Konfirmasi"}
          </button>

          {rsvp.submitted && (
            <p className="text-center text-sm text-[var(--accent)]">
              ✓ Konfirmasi Anda telah diterima.
            </p>
          )}
          {rsvp.submitError && (
            <p className="text-center text-sm text-red-600/85">{rsvp.submitError}</p>
          )}
        </form>
      </div>
    </section>
  );
}

export function EditorialWishes(props: TemplateWishesProps) {
  const w = useWishesController(props);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { pause, resume, scrollByCard } = useAutoScrollingWishTrack(scrollerRef);

  return (
    <section
      id="wishes"
      data-kn-render-mode={w.renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl">
        <EditorialFolioHeader folio="06" title={w.sectionLabel} />

        {w.unavailable ? (
          <p className="text-center text-sm text-[var(--text-tertiary)] mb-12">
            Fitur ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <form onSubmit={w.handleSubmit} className="mb-12 space-y-5">
            <input
              type="text"
              value={w.newName}
              onChange={(e) => w.setNewName(e.target.value)}
              placeholder="Nama Anda"
              maxLength={WISH_NAME_MAX}
              className="input-editorial w-full capitalize"
              aria-label="Nama untuk ucapan"
              disabled={w.isLoading}
            />
            <textarea
              value={w.newWish}
              onChange={(e) => w.setNewWish(e.target.value)}
              placeholder="Tulis ucapan atau doa..."
              rows={3}
              maxLength={WISH_MESSAGE_MAX}
              className="input-editorial w-full resize-none"
              aria-label="Ucapan"
              disabled={w.isLoading}
            />
            <div className="flex items-center justify-between gap-4">
              <button
                type="submit"
                disabled={w.isLoading || !w.newName.trim() || !w.newWish.trim()}
                className="btn-editorial min-h-[44px]"
              >
                {w.isLoading ? "Mengirim..." : "Kirim Ucapan"}
              </button>
              <span className="text-[11px] font-mono text-[var(--text-tertiary)] tabular-nums">
                {w.newWish.length}/{WISH_MESSAGE_MAX}
              </span>
            </div>
            {w.submitted && <p className="text-sm text-[var(--accent)]">Terima kasih atas ucapannya</p>}
            {w.submitError && <p className="text-sm text-red-600/85">{w.submitError}</p>}
          </form>
        )}

        {!w.effectiveIsFetching && w.pinnedWishes.length > 0 && (
          <div className="mb-10 space-y-4">
            {w.pinnedWishes.map((wish) => (
              <div
                key={wish.id}
                className="relative overflow-hidden border border-[var(--accent)]/40 bg-[var(--bg-primary)] px-6 py-6"
              >
                <EditorialCardFlourish corner="bottom-right" className="w-16 opacity-45" />
                <div className="flex items-center gap-1.5 mb-3 text-[var(--accent)]">
                  <Pin size={12} />
                  <span className="eyebrow">Ucapan Keluarga</span>
                </div>
                <p className="font-display italic text-lg text-[var(--text-secondary)] leading-relaxed mb-4 break-words">
                  {wish.message}
                </p>
                <div className="flex justify-between gap-4 text-xs">
                  <span className="text-[var(--text-primary)]">{wish.name}</span>
                  <time dateTime={wish.date} className="eyebrow shrink-0">
                    {formatWishDate(wish.date)}
                  </time>
                </div>
              </div>
            ))}
          </div>
        )}

        {w.effectiveIsFetching ? (
          <p className="text-center text-sm text-[var(--text-tertiary)] py-8">Memuat ucapan...</p>
        ) : w.wishes.length === 0 ? (
          <p className="text-center text-sm text-[var(--text-tertiary)] py-8">Belum ada ucapan.</p>
        ) : w.regularWishes.length > 0 ? (
          <div className="relative" onMouseEnter={pause} onMouseLeave={resume}>
            <div
              ref={scrollerRef}
              role="region"
              aria-label="Ucapan tamu"
              className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex w-max gap-6">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex shrink-0 gap-6" aria-hidden={dup === 1 || undefined}>
                    {w.regularWishes.map((wish) => (
                      <div
                        key={`${dup}-${wish.id}`}
                        data-scroll-card
                        className="shrink-0 w-[78vw] sm:w-[300px] border-t border-[var(--border)] pt-6"
                      >
                        <p className="font-display italic text-base text-[var(--text-secondary)] leading-relaxed mb-4 line-clamp-6 break-words">
                          {wish.message}
                        </p>
                        <div className="flex justify-between gap-3 text-xs">
                          <span className="text-[var(--text-primary)] truncate">{wish.name}</span>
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
            <div data-kn-role="editorial-wishes-mobile-arrows" className="mt-3 flex justify-end gap-2 sm:hidden">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                aria-label="Ucapan sebelumnya"
                className="h-11 w-11 flex items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Ucapan berikutnya"
                className="h-11 w-11 flex items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <button
              type="button"
              data-kn-role="editorial-wishes-desktop-arrow"
              onClick={() => scrollByCard(-1)}
              aria-label="Ucapan sebelumnya"
              className="hidden sm:flex absolute left-1 lg:-left-12 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              data-kn-role="editorial-wishes-desktop-arrow"
              onClick={() => scrollByCard(1)}
              aria-label="Ucapan berikutnya"
              className="hidden sm:flex absolute right-1 lg:-right-12 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function EditorialDigitalGift(props: TemplateDigitalGiftProps) {
  const gift = useDigitalGiftController(props);

  return (
    <section
      id="gift"
      data-kn-render-mode={gift.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-xl text-center">
        <AnimatePresence mode="wait">
          {!gift.isRevealed ? (
            <motion.div
              key="teaser"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-6"
            >
              <EditorialFolioHeader folio="07" title={gift.sectionLabel} subtitle={gift.note} />
              <button
                type="button"
                onClick={() => gift.setIsRevealed(true)}
                className="btn-editorial min-h-[44px]"
              >
                Lihat Rekening
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <EditorialFolioHeader
                folio="07"
                title={gift.sectionLabel}
                subtitle={gift.revealedSubtitle}
              />

              {gift.allMethods.length === 0 ? (
                <p className="font-body text-xs text-[var(--text-tertiary)] py-4">
                  Belum ada informasi rekening atau dompet digital yang ditambahkan.
                </p>
              ) : (
                <>
                  <div role="tablist" aria-label="Pilih mempelai" className="flex flex-wrap justify-center gap-x-6 gap-y-2 sm:gap-10">
                    {gift.owners.map((owner) => {
                      const active = owner.id === gift.activeOwner;
                      return (
                        <button
                          key={owner.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            gift.setActiveOwner(owner.id);
                            gift.setCopiedId(null);
                          }}
                          className={`eyebrow px-2 pb-1.5 border-b min-h-[44px] ${
                            active
                              ? "text-[var(--text-primary)] border-[var(--text-primary)]"
                              : "border-transparent text-[var(--text-tertiary)]"
                          }`}
                        >
                          {owner.name}
                        </button>
                      );
                    })}
                  </div>

                  {gift.ownerMethods.length === 0 ? (
                    <p className="font-body text-xs text-[var(--text-tertiary)] py-4">
                      Belum ada rekening terdaftar untuk mempelai ini.
                    </p>
                  ) : (
                    <div className="border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                      {gift.ownerMethods.map((method) => (
                        <div key={method.id} className="py-6 space-y-2">
                          <p className="eyebrow">{method.label}</p>
                          <p className="font-body text-xl sm:text-2xl tabular-nums text-[var(--text-primary)] break-all">
                            {method.accountNumber}
                          </p>
                          <p className="font-display text-lg text-[var(--text-secondary)] break-words">
                            {method.accountHolder}
                          </p>
                          <button
                            type="button"
                            onClick={() => void gift.copyValue(method.accountNumber, method.id)}
                            className="btn-editorial mt-2 min-h-[44px]"
                          >
                            {gift.copiedId === method.id ? "Tersalin" : "Salin Nomor"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {!gift.isEditorMode && (
                <button
                  type="button"
                  onClick={() => gift.setIsRevealed(false)}
                  className="btn-editorial text-[var(--text-tertiary)] min-h-[44px]"
                >
                  Sembunyikan
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

export function EditorialClosing({
  eyebrow = "Terima kasih",
  message = invitation.closing.message,
  signatureHeading = invitation.closing.couple,
  familyNote = "",
  monogram = "",
}: TemplateClosingProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const displayMonogram = monogram.trim() || "♡";
  const displayHeading = signatureHeading.trim() || "Mempelai Berbahagia";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      className="relative section bg-[var(--bg-secondary)] overflow-x-clip border-t border-[var(--border-subtle)]"
    >
      <EditorialFoilMistLayer className="opacity-30" />
      <div className="section-inner max-w-2xl text-center relative z-[1]">
        <div className="space-y-7">
          {eyebrow && (
            <EditorialMaskReveal from="center">
              <p className="eyebrow">{eyebrow}</p>
            </EditorialMaskReveal>
          )}
          {message && (
            <EditorialRhythmItem delay={0.1} y={12}>
              <p className="font-display italic text-lg sm:text-xl leading-relaxed text-[var(--text-secondary)] max-w-md mx-auto break-words">
                {message}
              </p>
            </EditorialRhythmItem>
          )}
          <EditorialAccentSettle delay={0.16} tilt={-5} className="py-1">
            <EditorialWreathSeal className="w-36 h-36 sm:w-44 sm:h-44">
              <span className="font-display text-2xl sm:text-3xl tracking-[0.14em] text-[var(--accent)]">
                {displayMonogram}
              </span>
            </EditorialWreathSeal>
          </EditorialAccentSettle>
          <div className="max-w-xs mx-auto">
            <EditorialBotanicalDivider variant="lozenge" className="w-28 sm:w-36" />
          </div>
          <EditorialMaskReveal from="bottom" delay={0.2}>
            <h2 className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-tight text-[var(--text-primary)] break-words">
              {displayHeading}
            </h2>
          </EditorialMaskReveal>
          {familyNote && (
            <EditorialRhythmItem delay={0.26} y={8}>
              <p className="eyebrow break-words">{familyNote}</p>
            </EditorialRhythmItem>
          )}
        </div>
      </div>
    </section>
  );
}
