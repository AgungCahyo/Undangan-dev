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
import { RoseDiamondFlourish } from "./RoseMotifs";
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";

export function RoseStory(props: TemplateStoryProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const items: NonNullable<TemplateStoryProps["items"]> = props.items ?? invitation.story;
  const sectionLabel = props.sectionLabel ?? "Kisah Kami";
  const layoutVariant = props.layoutVariant ?? "stacked";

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
      <div className="section-inner max-w-3xl relative z-[1]">
        <div className="text-center mb-12 md:mb-16 space-y-2.5">
          <p className="eyebrow">{sectionLabel}</p>
          <div className="flex justify-center">
            <RoseDiamondFlourish />
          </div>
          {props.subtitle && (
            <p className="font-display italic text-sm sm:text-base text-[var(--text-secondary)] max-w-md mx-auto break-words">
              {props.subtitle}
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <p
            data-kn-role="romantic-offset-panel"
            className="p-8 text-center font-display italic text-base text-[var(--text-tertiary)]"
          >
            Cerita cinta belum ditambahkan.
          </p>
        ) : (
          <div
            data-kn-story-layout={layoutVariant}
            className={
              layoutVariant === "timeline"
                ? "relative border-l border-[var(--accent)]/40 pl-5 sm:pl-8 space-y-6 max-w-2xl mx-auto"
                : "space-y-6"
            }
          >
            {items.map((item, idx) => (
              <motion.article
                key={`${item.id ?? item.title}-${idx}`}
                data-kn-role="romantic-offset-panel"
                initial={isEditorMode ? false : "hidden"}
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.08 }}
                className={`relative p-6 sm:p-8 space-y-3 min-w-0 ${
                  layoutVariant === "timeline"
                    ? "text-left"
                    : layoutVariant === "alternating"
                      ? idx % 2 === 1
                        ? "md:ml-auto md:max-w-[82%] md:text-right text-center"
                        : "md:max-w-[82%] md:text-left text-center"
                      : "text-center"
                }`}
              >
                {layoutVariant === "timeline" && (
                  <span
                    aria-hidden="true"
                    className="absolute -left-[27px] sm:-left-[39px] top-8 h-3 w-3 rounded-full bg-[var(--accent)] ring-4 ring-[var(--bg-primary)]"
                  />
                )}
                {item.date && <time className="eyebrow block">{item.date}</time>}
                <h3 className="font-display text-2xl italic text-[var(--text-primary)] break-words">
                  {item.title || "Momen"}
                </h3>
                {item.description && (
                  <p
                    className={`font-body text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-xl break-words ${
                      layoutVariant === "stacked"
                        ? "mx-auto"
                        : layoutVariant === "alternating" && idx % 2 === 1
                          ? "mx-auto md:ml-auto md:mr-0"
                          : ""
                    }`}
                  >
                    {item.description}
                  </p>
                )}
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function RoseRSVP(props: TemplateRSVPProps) {
  const rsvp = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-render-mode={rsvp.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-xl">
        <div className="text-center mb-10 space-y-2">
          <p className="eyebrow">{rsvp.sectionLabel}</p>
          <div className="flex justify-center">
            <RoseDiamondFlourish />
          </div>
          {rsvp.subtitle && (
            <p className="font-display italic text-sm text-[var(--text-secondary)]">
              {rsvp.subtitle}
            </p>
          )}
        </div>

        <form
          onSubmit={rsvp.handleSubmit}
          noValidate
          data-kn-role="romantic-offset-panel"
          className="p-6 sm:p-8 space-y-6"
        >
          <div>
            <label htmlFor="rose-rsvp-name" className="eyebrow block mb-2">
              Nama Lengkap
            </label>
            <input
              id="rose-rsvp-name"
              type="text"
              name="name"
              value={rsvp.formData.name}
              onChange={rsvp.handleFieldChange}
              placeholder="Masukkan nama Anda"
              className="input-editorial w-full capitalize"
              aria-invalid={!!rsvp.errors.name}
            />
            {rsvp.errors.name && (
              <p className="text-red-600/85 text-xs mt-1.5 font-body">{rsvp.errors.name}</p>
            )}
          </div>

          <fieldset>
            <legend className="eyebrow block mb-3">Konfirmasi Kehadiran</legend>
            <div className="space-y-4">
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
                    className="border-b border-[var(--accent)]/20 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display italic text-lg text-[var(--text-primary)] break-words">
                        {row.title}
                      </p>
                      {row.date && (
                        <p className="font-body text-xs text-[var(--text-tertiary)]">{row.date}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 sm:inline-flex sm:shrink-0" role="radiogroup" aria-label={row.title}>
                      {ATTENDANCE_OPTIONS.map((opt) => {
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
                            className={`flex-1 min-w-[92px] sm:flex-none rounded-md px-3.5 sm:px-4 py-2 min-h-[44px] text-xs font-body border transition-colors ${
                              active
                                ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                                : "border-[var(--accent)]/35 text-[var(--text-secondary)]"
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
              <p className="eyebrow block mb-2.5" id="rose-rsvp-guests">
                Jumlah Tamu
              </p>
              <div
                role="radiogroup"
                aria-labelledby="rose-rsvp-guests"
                className="flex flex-wrap gap-2.5"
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
                      className={`h-11 w-11 rounded-md border font-display text-lg tabular-nums transition-colors ${
                        active
                          ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                          : "border-[var(--accent)]/35 text-[var(--text-secondary)]"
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
            <label htmlFor="rose-rsvp-message" className="eyebrow block mb-2">
              Pesan untuk Mempelai (Opsional)
            </label>
            <textarea
              id="rose-rsvp-message"
              name="message"
              value={rsvp.formData.message}
              onChange={rsvp.handleFieldChange}
              placeholder="Tuliskan doa terbaik..."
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
              ✓ Konfirmasi Anda telah kami terima.
            </p>
          )}
          {rsvp.submitError && (
            <p className="text-center text-xs text-red-600/85">{rsvp.submitError}</p>
          )}
        </form>
      </div>
    </section>
  );
}

export function RoseWishes(props: TemplateWishesProps) {
  const w = useWishesController(props);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { pause, resume, scrollByCard } = useAutoScrollingWishTrack(scrollerRef);

  return (
    <section
      id="wishes"
      data-kn-render-mode={w.renderMode}
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner max-w-3xl">
        <div className="text-center mb-10 space-y-2">
          <p className="eyebrow">{w.sectionLabel}</p>
          <div className="flex justify-center">
            <RoseDiamondFlourish />
          </div>
        </div>

        {w.unavailable ? (
          <p className="text-center text-sm text-[var(--text-tertiary)] mb-10">
            Fitur ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <form
            onSubmit={w.handleSubmit}
            data-kn-role="romantic-offset-panel"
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
              placeholder="Tulis ucapan hangat & doa..."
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
              <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                {w.newWish.length}/{WISH_MESSAGE_MAX}
              </span>
            </div>
            {w.submitted && <p className="text-sm text-[var(--accent)]">Terima kasih atas ucapannya</p>}
            {w.submitError && <p className="text-xs text-red-600/85">{w.submitError}</p>}
          </form>
        )}

        {!w.effectiveIsFetching && w.pinnedWishes.length > 0 && (
          <div className="mb-8 max-w-xl mx-auto space-y-4">
            {w.pinnedWishes.map((wish) => (
              <article
                key={wish.id}
                data-kn-role="romantic-offset-panel"
                className="p-6"
              >
                <div className="flex items-center gap-1.5 mb-2 text-[var(--accent)]">
                  <Pin size={12} />
                  <span className="eyebrow">Ucapan Keluarga</span>
                </div>
                <p className="font-display italic text-lg text-[var(--text-primary)] leading-relaxed mb-3 break-words">
                  {wish.message}
                </p>
                <div className="flex justify-between text-xs text-[var(--text-tertiary)]">
                  <span className="font-medium text-[var(--text-primary)]">{wish.name}</span>
                  <time dateTime={wish.date}>{formatWishDate(wish.date)}</time>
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
                        data-kn-role="romantic-offset-panel"
                        className="shrink-0 w-[78vw] sm:w-[300px] p-5 space-y-3"
                      >
                        <p className="font-display italic text-base text-[var(--text-secondary)] leading-relaxed line-clamp-5 break-words">
                          {wish.message}
                        </p>
                        <div className="flex justify-between gap-2 text-xs text-[var(--text-tertiary)]">
                          <span className="text-[var(--text-primary)] truncate">{wish.name}</span>
                          <time dateTime={wish.date} className="shrink-0">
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
                className="h-11 w-11 rounded-full border border-[var(--accent)]/35 flex items-center justify-center text-[var(--text-secondary)]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Ucapan berikutnya"
                className="h-11 w-11 rounded-full border border-[var(--accent)]/35 flex items-center justify-center text-[var(--text-secondary)]"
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

export function RoseDigitalGift(props: TemplateDigitalGiftProps) {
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
              data-kn-role="romantic-offset-panel"
              className="p-8 text-center space-y-5"
            >
              <p className="eyebrow">{gift.sectionLabel}</p>
              <div className="flex justify-center">
                <RoseDiamondFlourish />
              </div>
              {gift.note && (
                <p className="font-display italic text-sm sm:text-base text-[var(--text-secondary)] max-w-sm mx-auto break-words">
                  {gift.note}
                </p>
              )}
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
              data-kn-role="romantic-offset-panel"
              className="p-6 sm:p-8 text-center space-y-6"
            >
              <div className="space-y-2">
                <p className="eyebrow">{gift.sectionLabel}</p>
                <p className="font-display italic text-sm text-[var(--text-secondary)]">
                  {gift.revealedSubtitle}
                </p>
              </div>
              {gift.allMethods.length === 0 ? (
                <p className="font-body text-sm text-[var(--text-tertiary)] py-4">
                  Informasi rekening belum ditambahkan.
                </p>
              ) : (
                <>
                  <div role="tablist" aria-label="Pilih mempelai" className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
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
                          className={`rounded-md px-5 py-2 min-h-[44px] text-xs font-body border ${
                            active
                              ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                              : "border-[var(--accent)]/35 text-[var(--text-secondary)]"
                          }`}
                        >
                          {owner.name}
                        </button>
                      );
                    })}
                  </div>

                  {gift.ownerMethods.length === 0 ? (
                    <p className="font-body text-sm text-[var(--text-tertiary)] py-4 border-t border-[var(--accent)]/25">
                      Belum ada rekening terdaftar untuk mempelai ini.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--accent)]/25 border-y border-[var(--accent)]/25">
                      {gift.ownerMethods.map((method) => (
                        <div key={method.id} className="py-5 space-y-2">
                          <p className="eyebrow">{method.label}</p>
                          <p className="font-body text-xl sm:text-2xl tabular-nums text-[var(--text-primary)] break-all">
                            {method.accountNumber}
                          </p>
                          <p className="font-display italic text-lg text-[var(--text-secondary)] break-words">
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
                  className="text-xs italic text-[var(--text-tertiary)] underline underline-offset-4 min-h-[44px] inline-flex items-center"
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

export function RoseClosing({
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
      className="section bg-[var(--bg-secondary)] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl text-center">
        <motion.div
          initial={isEditorMode ? false : "hidden"}
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeUp}
          transition={easeOut}
          data-kn-role="romantic-offset-panel"
          className="px-6 py-12 sm:px-10 sm:py-14 space-y-6"
        >
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          {message && (
            <p className="font-display italic text-base sm:text-xl leading-relaxed text-[var(--text-secondary)] max-w-md mx-auto break-words">
              {message}
            </p>
          )}
          <div className="flex justify-center">
            <RoseDiamondFlourish />
          </div>
          <p className="font-display italic text-2xl text-[var(--accent)]">{displayMonogram}</p>
          <h2 className="font-display text-3xl sm:text-4xl italic text-[var(--text-primary)] break-words">
            {displayHeading}
          </h2>
          {familyNote && (
            <p className="font-body text-xs tracking-[0.12em] text-[var(--text-tertiary)] break-words">
              {familyNote}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
