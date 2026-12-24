"use client";

import { useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Pin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";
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
import { CoastalHorizonRule, CoastalSectionBanner } from "./CoastalMotifs";
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";

export function CoastalStory(props: TemplateStoryProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const items: NonNullable<TemplateStoryProps["items"]> = props.items ?? invitation.story;
  const sectionLabel = props.sectionLabel ?? "Kisah Kami";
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
        overlayClass="bg-[var(--bg-primary)]/85"
        opacityClass="opacity-18"
      />
      <div className="section-inner max-w-4xl relative z-[1]">
        <CoastalSectionBanner title={sectionLabel} subtitle={props.subtitle} />

        {items.length === 0 ? (
          <p
            data-kn-role="gala-card"
            className="p-8 text-center font-body text-sm text-[var(--text-tertiary)]"
          >
            Cerita cinta belum ditambahkan.
          </p>
        ) : (
          <div
            data-kn-role="gala-story-grid"
            data-kn-story-layout={layoutVariant}
            className={
              layoutVariant === "timeline"
                ? "relative border-l-2 border-[var(--text-primary)]/40 pl-5 sm:pl-8 space-y-6 max-w-2xl mx-auto"
                : layoutVariant === "stacked"
                  ? "space-y-6 max-w-2xl mx-auto"
                  : items.length === 1
                    ? "grid grid-cols-1 max-w-xl mx-auto gap-6"
                    : "grid grid-cols-1 md:grid-cols-2 gap-6 items-start"
            }
          >
            {items.map((item, idx) => (
              <motion.article
                key={`${item.id ?? item.title}-${idx}`}
                data-kn-role="gala-card"
                initial={isEditorMode ? false : "hidden"}
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.08 }}
                className={`relative flex flex-col min-w-0 ${
                  layoutVariant === "alternating" && items.length > 1 && idx % 2 === 1
                    ? "md:mt-8"
                    : ""
                }`}
              >
                {layoutVariant === "timeline" && (
                  <span
                    aria-hidden="true"
                    className="absolute -left-[27px] sm:-left-[39px] top-6 h-3 w-3 bg-[var(--accent)] ring-4 ring-[var(--bg-primary)]"
                  />
                )}
                <div
                  data-kn-role="gala-date-band"
                  className="px-5 py-2 flex items-center justify-between text-[10px] font-display uppercase tracking-[0.22em]"
                >
                  <span>Chapter 0{idx + 1}</span>
                  {item.date && <time>{item.date}</time>}
                </div>
                <div
                  className={`p-6 space-y-2.5 flex-1 ${
                    layoutVariant === "stacked" ? "text-center" : ""
                  }`}
                >
                  <h3 className="font-display text-xl uppercase tracking-[0.04em] text-[var(--text-primary)] break-words">
                    {item.title || "Momen"}
                  </h3>
                  {item.description && (
                    <p
                      className={`font-body text-sm leading-relaxed text-[var(--text-secondary)] break-words ${
                        layoutVariant === "stacked" ? "max-w-xl mx-auto" : ""
                      }`}
                    >
                      {item.description}
                    </p>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function CoastalRSVP(props: TemplateRSVPProps) {
  const rsvp = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-render-mode={rsvp.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl">
        <CoastalSectionBanner title={rsvp.sectionLabel} subtitle={rsvp.subtitle} />

        <form
          onSubmit={rsvp.handleSubmit}
          noValidate
          data-kn-role="gala-card"
          className="overflow-hidden"
        >
          <div data-kn-role="gala-date-band" className="px-6 py-3 text-center">
            <span className="font-display text-xs uppercase tracking-[0.24em]">
              Kartu Konfirmasi Kehadiran
            </span>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <label htmlFor="coastal-rsvp-name" className="eyebrow block mb-2">
                Nama Lengkap
              </label>
              <input
                id="coastal-rsvp-name"
                type="text"
                name="name"
                value={rsvp.formData.name}
                onChange={rsvp.handleFieldChange}
                placeholder="Nama Lengkap Anda"
                className="input-editorial w-full capitalize"
                aria-invalid={!!rsvp.errors.name}
              />
              {rsvp.errors.name && (
                <p className="text-red-600/85 text-xs mt-1.5 font-body">{rsvp.errors.name}</p>
              )}
            </div>

            <fieldset>
              <legend className="eyebrow block mb-3">Status Kehadiran</legend>
              <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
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
                      className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-base uppercase tracking-[0.04em] text-[var(--text-primary)] break-words">
                          {row.title}
                        </p>
                        {row.date && (
                          <p className="font-body text-xs text-[var(--text-tertiary)]">{row.date}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 sm:gap-0 sm:inline-flex sm:border sm:border-[var(--text-primary)] sm:shrink-0" role="radiogroup" aria-label={row.title}>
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
                              className={`flex-1 min-w-[92px] sm:flex-none px-3 sm:px-4 py-2 min-h-[44px] border border-[var(--text-primary)] sm:border-0 font-display text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.18em] transition-colors ${
                                idx > 0 ? "sm:border-l sm:border-[var(--text-primary)]" : ""
                              } ${
                                active
                                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                                  : "text-[var(--text-secondary)]"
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
                <p className="text-red-600/85 text-xs mt-1.5 font-body">{rsvp.errors.attendance}</p>
              )}
            </fieldset>

            {rsvp.formData.attendance === "attending" && (
              <div>
                <p className="eyebrow block mb-2.5" id="coastal-rsvp-guests">
                  Jumlah Tamu
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby="coastal-rsvp-guests"
                  className="flex flex-wrap gap-2"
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
                        className={`h-11 w-11 border font-display text-base tabular-nums transition-colors ${
                          active
                            ? "bg-[var(--text-primary)] border-[var(--text-primary)] text-[var(--bg-primary)]"
                            : "border-[var(--border)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
                {rsvp.errors.guestCount && (
                  <p className="text-red-600/85 text-xs mt-1.5 font-body">{rsvp.errors.guestCount}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="coastal-rsvp-message" className="eyebrow block mb-2">
                Pesan (Opsional)
              </label>
              <textarea
                id="coastal-rsvp-message"
                name="message"
                value={rsvp.formData.message}
                onChange={rsvp.handleFieldChange}
                placeholder="Pesan singkat untuk mempelai..."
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
                ✓ Konfirmasi kehadiran telah kami terima.
              </p>
            )}
            {rsvp.submitError && (
              <p className="text-center text-xs text-red-600/85">{rsvp.submitError}</p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}

export function CoastalWishes(props: TemplateWishesProps) {
  const w = useWishesController(props);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { pause, resume, scrollByCard } = useAutoScrollingWishTrack(scrollerRef);

  return (
    <section
      id="wishes"
      data-kn-render-mode={w.renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner max-w-4xl">
        <CoastalSectionBanner title={w.sectionLabel} />

        {w.unavailable ? (
          <p className="text-center text-sm text-[var(--text-tertiary)] mb-10">
            Fitur ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <form
            onSubmit={w.handleSubmit}
            data-kn-role="gala-card"
            className="p-6 sm:p-7 space-y-4 mb-12 max-w-2xl mx-auto"
          >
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
              placeholder="Tulis ucapan & doa restu..."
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
                className="btn-editorial-filled min-h-[44px] px-6"
              >
                {w.isLoading ? "Mengirim..." : "Kirim Ucapan"}
              </button>
              <span className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                {w.newWish.length}/{WISH_MESSAGE_MAX}
              </span>
            </div>
            {w.submitted && <p className="text-sm text-[var(--accent)]">Terima kasih atas ucapannya</p>}
            {w.submitError && <p className="text-xs text-red-600/85">{w.submitError}</p>}
          </form>
        )}

        {!w.effectiveIsFetching && w.pinnedWishes.length > 0 && (
          <div className="mb-8 max-w-2xl mx-auto space-y-4">
            {w.pinnedWishes.map((wish) => (
              <article key={wish.id} data-kn-role="gala-card" className="overflow-hidden">
                <div
                  data-kn-role="gala-date-band"
                  className="px-5 py-2 flex items-center gap-1.5 text-[10px] font-display uppercase tracking-[0.22em]"
                >
                  <Pin size={11} />
                  <span>Ucapan Keluarga</span>
                </div>
                <div className="p-6 space-y-3">
                  <p className="font-body text-base text-[var(--text-primary)] leading-relaxed break-words">
                    {wish.message}
                  </p>
                  <div className="flex justify-between text-xs text-[var(--text-tertiary)]">
                    <span className="font-medium text-[var(--text-primary)]">{wish.name}</span>
                    <time dateTime={wish.date}>{formatWishDate(wish.date)}</time>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {w.effectiveIsFetching ? (
          <p className="text-center text-sm text-[var(--text-tertiary)] py-6">Memuat ucapan...</p>
        ) : w.wishes.length === 0 ? (
          <p className="text-center text-sm text-[var(--text-tertiary)] py-6">Belum ada ucapan.</p>
        ) : w.regularWishes.length > 0 ? (
          <div className="relative" onMouseEnter={pause} onMouseLeave={resume}>
            <div
              ref={scrollerRef}
              role="region"
              aria-label="Ucapan tamu"
              className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex w-max gap-4">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex shrink-0 gap-4" aria-hidden={dup === 1 || undefined}>
                    {w.regularWishes.map((wish) => (
                      <article
                        key={`${dup}-${wish.id}`}
                        data-scroll-card
                        data-kn-role="gala-card"
                        className="shrink-0 w-[78vw] sm:w-[300px] p-5 space-y-3"
                      >
                        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-5 break-words">
                          {wish.message}
                        </p>
                        <div className="flex justify-between gap-2 text-xs border-t border-[var(--border-subtle)] pt-3">
                          <span className="font-medium text-[var(--text-primary)] truncate">
                            {wish.name}
                          </span>
                          <time dateTime={wish.date} className="text-[var(--text-tertiary)] shrink-0">
                            {formatWishDate(wish.date)}
                          </time>
                        </div>
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                aria-label="Ucapan sebelumnya"
                className="h-11 w-11 border border-[var(--text-primary)] flex items-center justify-center bg-[var(--bg-elevated)]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Ucapan berikutnya"
                className="h-11 w-11 border border-[var(--text-primary)] flex items-center justify-center bg-[var(--bg-elevated)]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function CoastalDigitalGift(props: TemplateDigitalGiftProps) {
  const gift = useDigitalGiftController(props);

  return (
    <section
      id="gift"
      data-kn-render-mode={gift.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-xl">
        <AnimatePresence mode="wait">
          {!gift.isRevealed ? (
            <motion.div
              key="teaser"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              data-kn-role="gala-card"
              className="p-8 text-center space-y-5"
            >
              <CoastalSectionBanner title={gift.sectionLabel} subtitle={gift.note} />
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
              data-kn-role="gala-card"
              className="overflow-hidden"
            >
              <div data-kn-role="gala-date-band" className="px-6 py-3 text-center">
                <p className="font-display text-xs uppercase tracking-[0.24em]">{gift.sectionLabel}</p>
              </div>
              <div className="p-6 sm:p-8 text-center space-y-6">
                <p className="font-body text-sm text-[var(--text-secondary)]">
                  {gift.revealedSubtitle}
                </p>

                {gift.allMethods.length === 0 ? (
                  <p className="font-body text-sm text-[var(--text-tertiary)] py-4">
                    Informasi rekening belum ditambahkan.
                  </p>
                ) : (
                  <>
                    <div role="tablist" aria-label="Pilih mempelai" className="flex flex-wrap justify-center gap-2 sm:gap-0 sm:inline-flex sm:border sm:border-[var(--text-primary)]">
                      {gift.owners.map((owner, idx) => {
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
                            className={`flex-1 sm:flex-none px-5 py-2 min-h-[44px] border border-[var(--text-primary)] sm:border-0 font-display text-xs uppercase tracking-[0.2em] ${
                              idx > 0 ? "sm:border-l sm:border-[var(--text-primary)]" : ""
                            } ${
                              active
                                ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                                : "text-[var(--text-secondary)]"
                            }`}
                          >
                            {owner.name}
                          </button>
                        );
                      })}
                    </div>

                    {gift.ownerMethods.length === 0 ? (
                      <p className="font-body text-sm text-[var(--text-tertiary)] py-4 border-t border-[var(--border)]">
                        Belum ada rekening terdaftar untuk mempelai ini.
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                        {gift.ownerMethods.map((method) => (
                          <div key={method.id} className="py-5 space-y-2">
                            <p className="eyebrow">{method.label}</p>
                            <p className="font-body text-xl sm:text-2xl tabular-nums text-[var(--text-primary)] break-all">
                              {method.accountNumber}
                            </p>
                            <p className="font-display text-lg text-[var(--text-secondary)] break-words">
                              {method.accountHolder}
                            </p>
                            <button
                              type="button"
                              onClick={() => gift.copyValue(method.accountNumber, method.id)}
                              className="btn-editorial min-h-[44px]"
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
                    className="font-display text-xs uppercase tracking-[0.2em] text-[var(--text-tertiary)] underline min-h-[44px] inline-flex items-center"
                  >
                    Sembunyikan
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

export function CoastalClosing({
  eyebrow = "Terima kasih",
  message = invitation.closing.message,
  signatureHeading = invitation.closing.couple,
  familyNote = "",
  monogram = "",
}: TemplateClosingProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const displayMonogram = monogram.trim() || "♡";
  const displayHeading = signatureHeading.trim() || "Mempelai Berbahagia";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      data-kn-role="gala-closing"
      className="section overflow-x-clip"
    >
      <div className="section-inner max-w-2xl text-center">
        <motion.div
          initial={isEditorMode ? false : "hidden"}
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeUp}
          transition={easeOut}
          className="space-y-6"
        >
          {eyebrow && (
            <p className="font-display text-xs uppercase tracking-[0.28em] opacity-80">{eyebrow}</p>
          )}
          <div className="flex justify-center">
            <CoastalHorizonRule className="text-[var(--bg-primary)]" />
          </div>
          {message && (
            <p className="font-body text-sm sm:text-base leading-relaxed opacity-90 max-w-md mx-auto break-words">
              {message}
            </p>
          )}
          <div className="inline-flex px-4 py-2 border border-current/40 font-display text-xl tracking-[0.22em]">
            {displayMonogram}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-[0.08em] break-words">
            {displayHeading}
          </h2>
          {familyNote && (
            <p className="font-display text-[11px] uppercase tracking-[0.2em] opacity-75 break-words">
              {familyNote}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
