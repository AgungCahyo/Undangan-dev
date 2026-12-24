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
import { MinimalIndexHeading } from "./MinimalMotifs";
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";

export function MinimalStory(props: TemplateStoryProps) {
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
        overlayClass="bg-[var(--bg-primary)]/88"
        opacityClass="opacity-16"
      />
      <div className="section-inner relative z-[1]">
        <MinimalIndexHeading index="04" title={sectionLabel} subtitle={props.subtitle} />

        {items.length === 0 ? (
          <p className="font-body text-sm text-[var(--text-secondary)] py-6">
            Cerita cinta akan segera ditambahkan.
          </p>
        ) : (
          <div
            data-kn-role="modern-story-grid"
            data-kn-story-layout={layoutVariant}
            className={
              layoutVariant === "timeline"
                ? "relative border-l border-[var(--border)] pl-5 sm:pl-8 space-y-6 max-w-2xl"
                : layoutVariant === "stacked"
                  ? "max-w-2xl space-y-6"
                  : items.length === 1
                    ? "max-w-xl grid grid-cols-1 gap-6"
                    : items.length === 2
                      ? "grid grid-cols-1 md:grid-cols-2 gap-6"
                      : "grid grid-cols-1 md:grid-cols-3 gap-6"
            }
          >
            {items.map((item, idx) => (
              <motion.article
                key={item.id ?? `${item.title}-${idx}`}
                data-kn-role="modern-card"
                initial={isEditorMode ? false : "hidden"}
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.06 }}
                className="relative space-y-3 min-w-0"
              >
                {layoutVariant === "timeline" && (
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] sm:-left-[37px] top-6 h-2.5 w-2.5 bg-[var(--text-primary)]"
                  />
                )}
                <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-tertiary)] uppercase tracking-[0.14em]">
                  <span>{String(idx + 1).padStart(2, "0")}</span>
                  {item.date && <time>{item.date}</time>}
                </div>
                <h3 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)] break-words">
                  {item.title || "Momen"}
                </h3>
                {item.description && (
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed break-words">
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

export function MinimalRSVP(props: TemplateRSVPProps) {
  const rsvp = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-render-mode={rsvp.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl">
        <MinimalIndexHeading index="05" title={rsvp.sectionLabel} subtitle={rsvp.subtitle} />

        <form onSubmit={rsvp.handleSubmit} noValidate className="space-y-6">
          <div>
            <label htmlFor="minimal-rsvp-name" className="eyebrow block mb-2">
              Nama Lengkap
            </label>
            <input
              id="minimal-rsvp-name"
              type="text"
              name="name"
              value={rsvp.formData.name}
              onChange={rsvp.handleFieldChange}
              placeholder="Nama Anda"
              className="input-editorial w-full capitalize"
              aria-invalid={!!rsvp.errors.name}
            />
            {rsvp.errors.name && (
              <p className="text-red-600/85 text-xs mt-1.5 font-body">{rsvp.errors.name}</p>
            )}
          </div>

          <fieldset>
            <legend className="eyebrow block mb-2">Kehadiran</legend>
            <div className="border border-[var(--border)] divide-y divide-[var(--border)] bg-[var(--bg-elevated)]">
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
                    className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-base font-semibold text-[var(--text-primary)] break-words">
                        {row.title}
                      </p>
                      {row.date && (
                        <p className="font-mono text-[11px] text-[var(--text-tertiary)]">{row.date}</p>
                      )}
                    </div>
                    <div
                      className="flex flex-wrap gap-2 sm:gap-0 sm:inline-flex sm:border sm:border-[var(--border)] sm:rounded-[4px] sm:overflow-hidden sm:shrink-0"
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
                            className={`flex-1 min-w-[92px] sm:flex-none px-3 sm:px-3.5 py-2 min-h-[44px] border border-[var(--border)] rounded-[4px] sm:rounded-none sm:border-0 font-display text-xs font-semibold uppercase tracking-wider transition-colors ${
                              idx > 0 ? "sm:border-l sm:border-[var(--border)]" : ""
                            } ${
                              active
                                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] border-[var(--text-primary)]"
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
              <p className="eyebrow block mb-2" id="minimal-rsvp-guests">
                Jumlah Tamu
              </p>
              <div
                role="radiogroup"
                aria-labelledby="minimal-rsvp-guests"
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
                      className={`h-11 w-11 rounded-[4px] border font-mono text-sm tabular-nums transition-colors ${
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
            <label htmlFor="minimal-rsvp-message" className="eyebrow block mb-2">
              Pesan (Opsional)
            </label>
            <textarea
              id="minimal-rsvp-message"
              name="message"
              value={rsvp.formData.message}
              onChange={rsvp.handleFieldChange}
              placeholder="Tuliskan pesan..."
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
            <p className="text-sm text-[var(--accent)]">✓ Konfirmasi Anda telah tercatat.</p>
          )}
          {rsvp.submitError && <p className="text-sm text-red-600/85">{rsvp.submitError}</p>}
        </form>
      </div>
    </section>
  );
}

export function MinimalWishes(props: TemplateWishesProps) {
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
        <MinimalIndexHeading index="06" title={w.sectionLabel} />

        {w.unavailable ? (
          <p className="text-sm text-[var(--text-tertiary)] mb-10">
            Fitur ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <form onSubmit={w.handleSubmit} className="mb-12 space-y-4 max-w-2xl">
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
              placeholder="Tulis ucapan..."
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
                className="btn-editorial-filled min-h-[44px] px-5"
              >
                {w.isLoading ? "Mengirim..." : "Kirim Ucapan"}
              </button>
              <span className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
                {w.newWish.length}/{WISH_MESSAGE_MAX}
              </span>
            </div>
            {w.submitted && <p className="text-sm text-[var(--accent)]">Terima kasih atas ucapannya</p>}
            {w.submitError && <p className="text-sm text-red-600/85">{w.submitError}</p>}
          </form>
        )}

        {!w.effectiveIsFetching && w.pinnedWishes.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {w.pinnedWishes.map((wish) => (
              <div
                key={wish.id}
                className="border border-[var(--text-primary)] bg-[var(--bg-elevated)] p-5 space-y-3"
              >
                <div className="flex items-center gap-1.5 text-[var(--accent)]">
                  <Pin size={12} />
                  <span className="font-mono text-[10px] uppercase tracking-wider">Ucapan Keluarga</span>
                </div>
                <p className="font-body text-sm text-[var(--text-primary)] leading-relaxed break-words">
                  {wish.message}
                </p>
                <div className="flex justify-between font-mono text-[10px] text-[var(--text-tertiary)]">
                  <span>{wish.name}</span>
                  <time dateTime={wish.date}>{formatWishDate(wish.date)}</time>
                </div>
              </div>
            ))}
          </div>
        )}

        {w.effectiveIsFetching ? (
          <p className="text-sm text-[var(--text-tertiary)] py-6">Memuat ucapan...</p>
        ) : w.wishes.length === 0 ? (
          <p className="text-sm text-[var(--text-tertiary)] py-6">Belum ada ucapan.</p>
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
                      <div
                        key={`${dup}-${wish.id}`}
                        data-scroll-card
                        className="shrink-0 w-[76vw] sm:w-[290px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3"
                      >
                        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-5 break-words">
                          {wish.message}
                        </p>
                        <div className="flex justify-between font-mono text-[10px] text-[var(--text-tertiary)] pt-2 border-t border-[var(--border-subtle)]">
                          <span className="text-[var(--text-primary)] truncate">{wish.name}</span>
                          <time dateTime={wish.date} className="shrink-0 ml-2">
                            {formatWishDate(wish.date)}
                          </time>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                aria-label="Ucapan sebelumnya"
                className="h-11 w-11 border border-[var(--border)] flex items-center justify-center bg-[var(--bg-elevated)]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Ucapan berikutnya"
                className="h-11 w-11 border border-[var(--border)] flex items-center justify-center bg-[var(--bg-elevated)]"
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

export function MinimalDigitalGift(props: TemplateDigitalGiftProps) {
  const gift = useDigitalGiftController(props);

  return (
    <section
      id="gift"
      data-kn-render-mode={gift.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl">
        <MinimalIndexHeading index="07" title={gift.sectionLabel} />

        <AnimatePresence mode="wait">
          {!gift.isRevealed ? (
            <motion.div
              key="teaser"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5"
            >
              <p className="font-body text-sm text-[var(--text-secondary)] max-w-sm break-words">
                {gift.note}
              </p>
              <button
                type="button"
                onClick={() => gift.setIsRevealed(true)}
                className="btn-editorial shrink-0 min-h-[44px]"
              >
                Lihat Rekening
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6"
            >
              <p className="font-body text-sm text-[var(--text-secondary)]">{gift.revealedSubtitle}</p>
              {gift.allMethods.length === 0 ? (
                <p className="font-body text-xs text-[var(--text-tertiary)] py-3">
                  Belum ada informasi rekening atau dompet digital yang ditambahkan.
                </p>
              ) : (
                <>
                  <div role="tablist" aria-label="Pilih mempelai" className="flex flex-wrap gap-2 sm:gap-0 sm:inline-flex sm:border sm:border-[var(--border)]">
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
                          className={`flex-1 sm:flex-none px-4 py-2 min-h-[44px] border border-[var(--border)] sm:border-0 font-display text-xs uppercase tracking-wider ${
                            idx > 0 ? "sm:border-l sm:border-[var(--border)]" : ""
                          } ${
                            active
                              ? "bg-[var(--text-primary)] text-[var(--bg-primary)] border-[var(--text-primary)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {owner.name}
                        </button>
                      );
                    })}
                  </div>

                  {gift.ownerMethods.length === 0 ? (
                    <p className="font-body text-xs text-[var(--text-tertiary)] py-3">
                      Belum ada rekening terdaftar untuk mempelai ini.
                    </p>
                  ) : (
                    <div
                      className={`grid grid-cols-1 gap-4 ${
                        gift.ownerMethods.length >= 2 ? "sm:grid-cols-2" : ""
                      }`}
                    >
                      {gift.ownerMethods.map((method) => (
                        <div key={method.id} className="border border-[var(--border-subtle)] p-4 space-y-2">
                          <p className="eyebrow">{method.label}</p>
                          <p className="font-mono text-lg tabular-nums text-[var(--text-primary)] break-all">
                            {method.accountNumber}
                          </p>
                          <p className="font-body text-sm text-[var(--text-secondary)] break-words">
                            {method.accountHolder}
                          </p>
                          <button
                            type="button"
                            onClick={() => void gift.copyValue(method.accountNumber, method.id)}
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
                  className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] underline min-h-[44px] inline-flex items-center"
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

export function MinimalClosing({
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
      <div className="section-inner">
        <motion.div
          initial={isEditorMode ? false : "hidden"}
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeUp}
          transition={easeOut}
          className="grid grid-cols-1 md:grid-cols-[0.35fr_0.65fr] gap-8 items-end border-t border-[var(--border)] pt-10"
        >
          <div className="space-y-3">
            <span className="inline-flex px-3 py-1 border border-[var(--border)] font-mono text-xs text-[var(--text-primary)]">
              {displayMonogram}
            </span>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          </div>
          <div className="space-y-4 min-w-0">
            {message && (
              <p className="font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-lg break-words">
                {message}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)] break-words">
              {displayHeading}
            </h2>
            {familyNote && (
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] break-words">
                {familyNote}
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
