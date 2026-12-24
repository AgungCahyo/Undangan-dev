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
import { BurgundyRoyalDivider, BurgundySectionHeader } from "./BurgundyMotifs";
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";

export function BurgundyStory(props: TemplateStoryProps) {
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
      <div className="section-inner max-w-4xl relative z-[1]">
        <BurgundySectionHeader title={sectionLabel} subtitle={props.subtitle} />

        {items.length === 0 ? (
          <div data-kn-role="luxury-double-frame">
            <p
              data-kn-role="luxury-double-inner"
              className="p-8 text-center font-body italic text-base text-[var(--text-tertiary)]"
            >
              Cerita cinta belum ditambahkan.
            </p>
          </div>
        ) : (
          <div
            data-kn-story-layout={layoutVariant}
            className={
              layoutVariant === "timeline"
                ? "relative border-l-2 border-[var(--accent)]/45 pl-5 sm:pl-8 space-y-6 max-w-2xl mx-auto"
                : layoutVariant === "alternating"
                  ? "space-y-6"
                  : "space-y-6 max-w-2xl mx-auto"
            }
          >
            {items.map((item, idx) => (
              <motion.article
                key={`${item.id ?? item.title}-${idx}`}
                data-kn-role="luxury-double-frame"
                initial={isEditorMode ? false : "hidden"}
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: isEditorMode ? 0 : idx * 0.08 }}
                className={`relative min-w-0 ${
                  layoutVariant === "alternating"
                    ? idx % 2 === 1
                      ? "md:ml-auto md:max-w-[82%]"
                      : "md:max-w-[82%]"
                    : ""
                }`}
              >
                {layoutVariant === "timeline" && (
                  <span
                    aria-hidden="true"
                    className="absolute -left-[28px] sm:-left-[40px] top-8 h-3 w-3 rotate-45 border border-[var(--accent)] bg-[var(--bg-primary)]"
                  />
                )}
                <div
                  data-kn-role="luxury-double-inner"
                  className={`p-6 sm:p-8 space-y-3 ${
                    layoutVariant === "timeline"
                      ? "text-left"
                      : layoutVariant === "alternating" && idx % 2 === 1
                        ? "md:text-right text-center"
                        : layoutVariant === "alternating"
                          ? "md:text-left text-center"
                          : "text-center"
                  }`}
                >
                  {item.date && <time className="eyebrow block">{item.date}</time>}
                  <h3 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)] break-words">
                    {item.title || "Momen"}
                  </h3>
                  {item.description && (
                    <>
                      <BurgundyRoyalDivider
                        className={
                          layoutVariant === "timeline"
                            ? ""
                            : layoutVariant === "alternating" && idx % 2 === 1
                              ? "mx-auto md:ml-auto md:mr-0"
                              : layoutVariant === "alternating"
                                ? "mx-auto md:mx-0"
                                : "mx-auto"
                        }
                      />
                      <p
                        className={`font-body text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] max-w-xl break-words ${
                          layoutVariant === "stacked"
                            ? "mx-auto"
                            : layoutVariant === "alternating" && idx % 2 === 1
                              ? "mx-auto md:ml-auto md:mr-0"
                              : ""
                        }`}
                      >
                        {item.description}
                      </p>
                    </>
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

export function BurgundyRSVP(props: TemplateRSVPProps) {
  const rsvp = useRsvpController(props);

  return (
    <section
      id="rsvp"
      data-kn-render-mode={rsvp.renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl">
        <BurgundySectionHeader title={rsvp.sectionLabel} subtitle={rsvp.subtitle} />

        <form onSubmit={rsvp.handleSubmit} noValidate data-kn-role="luxury-double-frame">
          <div data-kn-role="luxury-double-inner" className="p-6 sm:p-9 space-y-6">
            <div>
              <label htmlFor="burgundy-rsvp-name" className="eyebrow block mb-2">
                Nama Lengkap
              </label>
              <input
                id="burgundy-rsvp-name"
                type="text"
                name="name"
                value={rsvp.formData.name}
                onChange={rsvp.handleFieldChange}
                placeholder="Nama lengkap Anda"
                className="input-editorial w-full capitalize"
                aria-invalid={!!rsvp.errors.name}
              />
              {rsvp.errors.name && (
                <p className="text-red-700 text-sm mt-1.5 font-body">{rsvp.errors.name}</p>
              )}
            </div>

            <fieldset>
              <legend className="eyebrow block mb-3">Konfirmasi Kehadiran</legend>
              <div className="divide-y divide-[var(--accent)]/25 border-y border-[var(--accent)]/25">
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
                        <p className="font-display text-xl text-[var(--text-primary)] break-words">
                          {row.title}
                        </p>
                        {row.date && (
                          <p className="font-body text-sm italic text-[var(--text-tertiary)]">
                            {row.date}
                          </p>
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
                              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 min-h-[44px] font-display text-xs uppercase tracking-[0.14em] sm:tracking-[0.18em] border-2 transition-colors ${
                                active
                                  ? "bg-[var(--accent)] border-[var(--accent)] text-[#faf6f0]"
                                  : "border-[var(--accent)]/40 text-[var(--text-secondary)]"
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
                <p className="text-red-700 text-sm mt-1.5 font-body">{rsvp.errors.attendance}</p>
              )}
            </fieldset>

            {rsvp.formData.attendance === "attending" && (
              <div>
                <p className="eyebrow block mb-2.5" id="burgundy-rsvp-guests">
                  Jumlah Tamu
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby="burgundy-rsvp-guests"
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
                        className={`h-11 w-11 border font-display text-lg tabular-nums transition-colors ${
                          active
                            ? "bg-[var(--accent)] border-[var(--accent)] text-[#faf6f0]"
                            : "border-[var(--accent)]/40 text-[var(--text-secondary)]"
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
                {rsvp.errors.guestCount && (
                  <p className="text-red-700 text-sm mt-1.5 font-body">{rsvp.errors.guestCount}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="burgundy-rsvp-message" className="eyebrow block mb-2">
                Pesan (Opsional)
              </label>
              <textarea
                id="burgundy-rsvp-message"
                name="message"
                value={rsvp.formData.message}
                onChange={rsvp.handleFieldChange}
                placeholder="Sampaikan doa restu atau pesan..."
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
              <p className="text-center text-base text-[var(--accent)]">
                ✓ Konfirmasi Anda telah diterima dengan hormat.
              </p>
            )}
            {rsvp.submitError && (
              <p className="text-center text-sm text-red-700">{rsvp.submitError}</p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}

export function BurgundyWishes(props: TemplateWishesProps) {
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
        <BurgundySectionHeader title={w.sectionLabel} />

        {w.unavailable ? (
          <p className="text-center text-base text-[var(--text-tertiary)] mb-10">
            Fitur ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <div data-kn-role="luxury-double-frame" className="mb-12 max-w-2xl mx-auto">
            <form
              onSubmit={w.handleSubmit}
              data-kn-role="luxury-double-inner"
              className="p-6 sm:p-8 space-y-4"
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
                placeholder="Tuliskan doa & ucapan restu..."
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
              {w.submitted && <p className="text-base text-[var(--accent)]">Terima kasih atas ucapannya</p>}
              {w.submitError && <p className="text-sm text-red-700">{w.submitError}</p>}
            </form>
          </div>
        )}

        {!w.effectiveIsFetching && w.pinnedWishes.length > 0 && (
          <div className="mb-8 max-w-2xl mx-auto space-y-4">
            {w.pinnedWishes.map((wish) => (
              <div key={wish.id} data-kn-role="luxury-double-frame">
                <article data-kn-role="luxury-double-inner" className="p-6 space-y-3">
                  <div className="flex items-center gap-1.5 text-[var(--accent)]">
                    <Pin size={12} />
                    <span className="eyebrow">Ucapan Keluarga</span>
                  </div>
                  <p className="font-body italic text-lg text-[var(--text-primary)] leading-relaxed break-words">
                    {wish.message}
                  </p>
                  <div className="flex justify-between text-xs text-[var(--text-tertiary)]">
                    <span className="font-display text-sm text-[var(--text-primary)]">{wish.name}</span>
                    <time dateTime={wish.date}>{formatWishDate(wish.date)}</time>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}

        {w.effectiveIsFetching ? (
          <p className="text-center text-base text-[var(--text-tertiary)] py-6">Memuat ucapan...</p>
        ) : w.wishes.length === 0 ? (
          <p className="text-center text-base text-[var(--text-tertiary)] py-6">Belum ada ucapan.</p>
        ) : w.regularWishes.length > 0 ? (
          <div className="relative" onMouseEnter={pause} onMouseLeave={resume}>
            <div
              ref={scrollerRef}
              role="region"
              aria-label="Ucapan tamu"
              className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex w-max gap-5">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex shrink-0 gap-5" aria-hidden={dup === 1 || undefined}>
                    {w.regularWishes.map((wish) => (
                      <div
                        key={`${dup}-${wish.id}`}
                        data-scroll-card
                        data-kn-role="luxury-double-frame"
                        className="shrink-0 w-[78vw] sm:w-[300px]"
                      >
                        <article data-kn-role="luxury-double-inner" className="p-5 h-full flex flex-col justify-between gap-3">
                          <p className="font-body italic text-base text-[var(--text-secondary)] leading-relaxed line-clamp-5 break-words">
                            {wish.message}
                          </p>
                          <div className="flex justify-between gap-2 text-xs border-t border-[var(--border-subtle)] pt-3">
                            <span className="font-display text-sm text-[var(--text-primary)] truncate">
                              {wish.name}
                            </span>
                            <time dateTime={wish.date} className="text-[var(--text-tertiary)] shrink-0">
                              {formatWishDate(wish.date)}
                            </time>
                          </div>
                        </article>
                      </div>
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
                className="h-11 w-11 border border-[var(--accent)]/50 flex items-center justify-center bg-[var(--bg-elevated)]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Ucapan berikutnya"
                className="h-11 w-11 border border-[var(--accent)]/50 flex items-center justify-center bg-[var(--bg-elevated)]"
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

export function BurgundyDigitalGift(props: TemplateDigitalGiftProps) {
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
              data-kn-role="luxury-double-frame"
            >
              <div data-kn-role="luxury-double-inner" className="p-8 text-center space-y-5">
                <BurgundySectionHeader title={gift.sectionLabel} subtitle={gift.note} />
                <button
                  type="button"
                  onClick={() => gift.setIsRevealed(true)}
                  className="btn-editorial min-h-[44px]"
                >
                  Lihat Rekening
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              data-kn-role="luxury-double-frame"
            >
              <div data-kn-role="luxury-double-inner" className="p-6 sm:p-8 text-center space-y-6">
                <BurgundySectionHeader
                  title={gift.sectionLabel}
                  subtitle={gift.revealedSubtitle}
                />

                {gift.allMethods.length === 0 ? (
                  <p className="font-body text-base text-[var(--text-tertiary)] py-4">
                    Informasi rekening belum ditambahkan.
                  </p>
                ) : (
                  <>
                    <div role="tablist" aria-label="Pilih mempelai" className="flex flex-wrap justify-center gap-2.5 sm:gap-3 max-w-full">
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
                            className={`px-4 sm:px-5 py-2 min-h-[44px] font-display text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] border-2 break-words ${
                              active
                                ? "bg-[var(--accent)] border-[var(--accent)] text-[#faf6f0]"
                                : "border-[var(--accent)]/40 text-[var(--text-secondary)]"
                            }`}
                          >
                            {owner.name}
                          </button>
                        );
                      })}
                    </div>

                    {gift.ownerMethods.length === 0 ? (
                      <p className="font-body text-base text-[var(--text-tertiary)] py-4 border-t border-[var(--accent)]/30">
                        Belum ada rekening terdaftar untuk mempelai ini.
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--accent)]/30 border-y border-[var(--accent)]/30">
                        {gift.ownerMethods.map((method) => (
                          <div key={method.id} className="py-5 space-y-2">
                            <p className="eyebrow">{method.label}</p>
                            <p className="font-body text-2xl tabular-nums text-[var(--text-primary)] break-all">
                              {method.accountNumber}
                            </p>
                            <p className="font-display text-xl text-[var(--text-secondary)] break-words">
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
                    className="font-display text-xs uppercase tracking-[0.2em] text-[var(--text-tertiary)] underline"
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

export function BurgundyClosing({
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
          data-kn-role="luxury-double-frame"
          initial={isEditorMode ? false : "hidden"}
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeUp}
          transition={easeOut}
        >
          <div data-kn-role="luxury-double-inner" className="px-6 py-12 sm:px-10 sm:py-14 space-y-6">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {message && (
              <p className="font-body italic text-base sm:text-xl leading-relaxed text-[var(--text-secondary)] max-w-md mx-auto break-words">
                {message}
              </p>
            )}
            <div className="flex justify-center">
              <span
                data-kn-role="luxury-crest"
                className="inline-flex px-5 py-2.5 text-xl tracking-[0.18em] text-[var(--accent)] bg-[var(--bg-primary)]"
              >
                {displayMonogram}
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-[var(--text-primary)] break-words">
              {displayHeading}
            </h2>
            {familyNote && (
              <p className="font-body text-sm uppercase tracking-[0.16em] text-[var(--text-tertiary)] break-words">
                {familyNote}
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
