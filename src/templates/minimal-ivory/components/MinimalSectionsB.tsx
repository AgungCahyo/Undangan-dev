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
import { TemplateSectionBackdrop } from "@/src/templates/shared/motion-presets";
import {
  ATELIER_EASE,
  ATELIER_VIEWPORT,
  MinimalBotanicalReveal,
  MinimalBotanicalSeal,
  MinimalCallaLily,
  MinimalCosmosStem,
  MinimalFallingLeaves,
  MinimalGypsophilaSpray,
  MinimalHandDrawnDivider,
  MinimalIndexHeading,
  MinimalJasmineCorner,
  MinimalWhiteOrchid,
} from "./MinimalMotifs";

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
      className="relative section bg-[#EEE8DC]/65 mi-paper-grain overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#EEE8DC]/88"
        opacityClass="opacity-16"
      />
      <div className="section-inner max-w-4xl relative z-[1]">
        <MinimalIndexHeading
          eyebrow="Perjalanan Cinta"
          title={sectionLabel}
          subtitle={props.subtitle}
          motif="wildflower"
        />

        {items.length === 0 ? (
          <p className="font-body text-sm text-[#59554B] text-center py-6">
            Cerita cinta akan segera ditambahkan.
          </p>
        ) : (
          <div
            data-kn-role="modern-story-grid"
            data-kn-story-layout={layoutVariant}
            className={
              layoutVariant === "timeline"
                ? "relative border-l border-[#8A806F]/35 pl-5 sm:pl-8 space-y-6 max-w-2xl mx-auto"
                : layoutVariant === "stacked"
                  ? "max-w-2xl mx-auto space-y-6"
                  : items.length === 1
                    ? "max-w-xl mx-auto grid grid-cols-1 gap-6"
                    : items.length === 2
                      ? "grid grid-cols-1 md:grid-cols-2 gap-6"
                      : "grid grid-cols-1 md:grid-cols-3 gap-6"
            }
          >
            {items.map((item, idx) => (
              <motion.article
                key={item.id ?? `${item.title}-${idx}`}
                data-kn-role="modern-card"
                initial={isEditorMode ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={ATELIER_VIEWPORT}
                transition={{ duration: 0.78, delay: isEditorMode ? 0 : idx * 0.08, ease: ATELIER_EASE }}
                className="relative mi-paper-layer rounded-[12px] p-6 sm:pb-12 space-y-3 min-w-0"
              >
                {layoutVariant === "timeline" && (
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] sm:-left-[37px] top-7 h-2.5 w-2.5 rounded-full bg-[#8A806F] ring-4 ring-[#EEE8DC]"
                  />
                )}
                {idx % 3 === 0 ? (
                  <MinimalJasmineCorner corner="br" className="hidden sm:block absolute bottom-1.5 right-1.5 w-10 opacity-32" />
                ) : idx % 3 === 1 ? (
                  <MinimalWhiteOrchid className="hidden sm:block absolute bottom-1.5 right-2 w-8 opacity-32" />
                ) : (
                  <MinimalCallaLily className="hidden sm:block absolute bottom-1.5 right-2 w-8 opacity-32" />
                )}
                <div className="flex items-center justify-between font-display italic text-sm text-[#8A806F]">
                  <span>0{idx + 1}</span>
                  {item.date && <time className="not-italic font-body text-xs tracking-[0.06em]">{item.date}</time>}
                </div>
                <h3 className="font-display text-2xl text-[#34352E] break-words">
                  {item.title || "Momen"}
                </h3>
                {item.description && (
                  <p className="font-body text-sm text-[#59554B] leading-relaxed break-words">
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
      className="section bg-[#FAF8F2] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl">
        <MinimalIndexHeading
          eyebrow="Konfirmasi Kehadiran"
          title={rsvp.sectionLabel}
          subtitle={rsvp.subtitle}
          motif="divider"
        />

        <MinimalBotanicalReveal variant="paper-lift">
          <form
            onSubmit={rsvp.handleSubmit}
            noValidate
            className="relative mi-paper-layer rounded-[14px] p-6 sm:p-9 space-y-6"
          >
            <MinimalJasmineCorner corner="tl" className="mi-edge-orn hidden sm:block absolute -top-2 -left-2 w-16 h-auto opacity-42" />
            <MinimalGypsophilaSpray className="mi-edge-orn hidden sm:block absolute -top-3 -right-3 w-18 h-auto opacity-42" />
            <div className="flex justify-center">
              <MinimalBotanicalSeal className="w-14 opacity-90" inView />
            </div>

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
                <p className="text-red-700/85 text-xs mt-1.5 font-body">{rsvp.errors.name}</p>
              )}
            </div>

            <fieldset>
              <legend className="eyebrow block mb-2">Kehadiran</legend>
              <div className="border border-[#8A806F]/28 rounded-[8px] divide-y divide-[#8A806F]/20 bg-[#FAF8F2]/60 overflow-hidden">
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
                        <p className="font-display text-xl text-[#34352E] break-words">
                          {row.title}
                        </p>
                        {row.date && (
                          <p className="font-body text-xs text-[#797265]">{row.date}</p>
                        )}
                      </div>
                      <div
                        className="flex flex-wrap gap-2 sm:gap-1.5 sm:shrink-0"
                        role="radiogroup"
                        aria-label={row.title}
                      >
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
                              className={`flex-1 min-w-[92px] sm:flex-none px-4 py-2 min-h-[44px] rounded-full border font-body text-xs tracking-[0.06em] transition-colors cursor-pointer ${
                                active
                                  ? "bg-[#34352E] text-[#FAF8F2] border-[#34352E]"
                                  : "border-[#8A806F]/35 text-[#59554B] hover:border-[#34352E]"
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
                <p className="text-red-700/85 text-xs mt-1.5 font-body">{rsvp.errors.attendance}</p>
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
                        className={`h-11 w-11 rounded-full border font-display text-lg tabular-nums transition-colors cursor-pointer ${
                          active
                            ? "bg-[#34352E] border-[#34352E] text-[#FAF8F2]"
                            : "border-[#8A806F]/35 text-[#59554B] hover:border-[#34352E]"
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
                {rsvp.errors.guestCount && (
                  <p className="text-red-700/85 text-xs mt-1.5 font-body">{rsvp.errors.guestCount}</p>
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
                placeholder="Tuliskan pesan singkat untuk mempelai..."
                rows={3}
                className="input-editorial w-full resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={rsvp.submitted || rsvp.isLoading}
              className="btn-editorial-filled w-full min-h-[46px] text-center cursor-pointer"
            >
              {rsvp.isLoading
                ? "Mengirim..."
                : rsvp.submitted
                  ? "Terima Kasih"
                  : "Kirim Konfirmasi"}
            </button>

            {rsvp.submitted && (
              <p className="text-center text-sm text-[#8A806F]">✓ Konfirmasi Anda telah tercatat.</p>
            )}
            {rsvp.submitError && (
              <p className="text-center text-sm text-red-700/85">{rsvp.submitError}</p>
            )}
          </form>
        </MinimalBotanicalReveal>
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
      className="section bg-[#EEE8DC]/68 mi-paper-grain overflow-x-clip"
    >
      <div className="section-inner max-w-4xl">
        <MinimalIndexHeading eyebrow="Doa & Ucapan" title={w.sectionLabel} motif="wildflower" />

        {w.unavailable ? (
          <p className="text-sm text-[#59554B] text-center mb-10">
            Fitur ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <form
            onSubmit={w.handleSubmit}
            className="relative mi-paper-layer rounded-[12px] p-6 sm:p-8 mb-12 space-y-4 max-w-2xl mx-auto"
          >
            <MinimalCallaLily className="hidden sm:block absolute top-2 right-2 w-12 opacity-40" />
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
                className="btn-editorial-filled min-h-[44px] px-6 cursor-pointer"
              >
                {w.isLoading ? "Mengirim..." : "Kirim Ucapan"}
              </button>
              <span className="font-body text-xs text-[#797265] tabular-nums">
                {w.newWish.length}/{WISH_MESSAGE_MAX}
              </span>
            </div>
            {w.submitted && <p className="text-sm text-[#8A806F]">Terima kasih atas ucapannya</p>}
            {w.submitError && <p className="text-sm text-red-700/85">{w.submitError}</p>}
          </form>
        )}

        {!w.effectiveIsFetching && w.pinnedWishes.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {w.pinnedWishes.map((wish) => (
              <div
                key={wish.id}
                className="mi-paper-layer rounded-[12px] p-5 space-y-3"
              >
                <div className="flex items-center gap-1.5 text-[#8A806F]">
                  <Pin size={12} />
                  <span className="eyebrow">Ucapan Keluarga</span>
                </div>
                <p className="font-body text-sm text-[#34352E] leading-relaxed break-words">
                  {wish.message}
                </p>
                <div className="flex justify-between font-body text-xs text-[#797265]">
                  <span className="font-medium text-[#34352E]">{wish.name}</span>
                  <time dateTime={wish.date}>{formatWishDate(wish.date)}</time>
                </div>
              </div>
            ))}
          </div>
        )}

        {w.effectiveIsFetching ? (
          <p className="text-sm text-[#59554B] text-center py-6">Memuat ucapan...</p>
        ) : w.wishes.length === 0 ? (
          <p className="text-sm text-[#59554B] text-center py-6">Belum ada ucapan.</p>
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
                        className="shrink-0 w-[76vw] sm:w-[290px] mi-paper-layer rounded-[12px] p-5 space-y-3"
                      >
                        <p className="font-body text-sm text-[#59554B] leading-relaxed line-clamp-5 break-words">
                          {wish.message}
                        </p>
                        <div className="flex justify-between font-body text-xs text-[#797265] pt-2 border-t border-[#8A806F]/18">
                          <span className="text-[#34352E] font-medium truncate">{wish.name}</span>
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
            <div className="mt-4 flex justify-center gap-2.5">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                aria-label="Ucapan sebelumnya"
                className="h-11 w-11 rounded-full border border-[#8A806F]/38 flex items-center justify-center bg-[#FCFBF7] text-[#34352E] hover:border-[#34352E] cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Ucapan berikutnya"
                className="h-11 w-11 rounded-full border border-[#8A806F]/38 flex items-center justify-center bg-[#FCFBF7] text-[#34352E] hover:border-[#34352E] cursor-pointer"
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
      className="section bg-[#FAF8F2] overflow-x-clip"
    >
      <div className="section-inner max-w-xl">
        <MinimalIndexHeading eyebrow="Tanda Kasih" title={gift.sectionLabel} motif="eucalyptus" />

        <AnimatePresence mode="wait">
          {!gift.isRevealed ? (
            <motion.div
              key="teaser"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="relative mi-paper-layer rounded-[14px] p-8 text-center space-y-5"
            >
              <MinimalJasmineCorner corner="tl" className="hidden sm:block absolute top-1 left-1 w-14 opacity-35" />
              <MinimalJasmineCorner corner="br" className="hidden sm:block absolute bottom-1 right-1 w-14 opacity-35" />
              <div className="flex justify-center">
                <MinimalBotanicalSeal className="w-14 opacity-90" />
              </div>
              <p className="font-body text-sm text-[#59554B] leading-relaxed break-words">
                {gift.note}
              </p>
              <button
                type="button"
                onClick={() => gift.setIsRevealed(true)}
                className="btn-editorial min-h-[44px] cursor-pointer"
              >
                Lihat Rekening
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative mi-paper-layer rounded-[14px] p-6 sm:p-8 space-y-6 text-center"
            >
              <MinimalWhiteOrchid className="hidden sm:block absolute top-3 right-3 w-11 opacity-55" />
              <p className="font-body text-sm text-[#59554B]">{gift.revealedSubtitle}</p>
              {gift.allMethods.length === 0 ? (
                <p className="font-body text-sm text-[#797265] py-3">
                  Belum ada informasi rekening atau dompet digital yang ditambahkan.
                </p>
              ) : (
                <>
                  <div role="tablist" aria-label="Pilih mempelai" className="flex flex-wrap justify-center gap-2">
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
                          className={`px-5 py-2 min-h-[44px] rounded-full border font-body text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                            active
                              ? "bg-[#34352E] text-[#FAF8F2] border-[#34352E]"
                              : "border-[#8A806F]/35 text-[#59554B]"
                          }`}
                        >
                          {owner.name}
                        </button>
                      );
                    })}
                  </div>

                  {gift.ownerMethods.length === 0 ? (
                    <p className="font-body text-sm text-[#797265] py-3">
                      Belum ada rekening terdaftar untuk mempelai ini.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#8A806F]/22 border-y border-[#8A806F]/22">
                      {gift.ownerMethods.map((method) => (
                        <div key={method.id} className="py-5 space-y-2">
                          <p className="eyebrow">{method.label}</p>
                          <p className="font-body text-xl tabular-nums text-[#34352E] break-all">
                            {method.accountNumber}
                          </p>
                          <p className="font-display text-lg text-[#59554B] break-words">
                            {method.accountHolder}
                          </p>
                          <button
                            type="button"
                            onClick={() => void gift.copyValue(method.accountNumber, method.id)}
                            className="btn-editorial min-h-[44px] cursor-pointer"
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
                  className="font-body text-xs uppercase tracking-[0.16em] text-[#797265] underline min-h-[44px] inline-flex items-center cursor-pointer"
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
  const displayMonogram = monogram.trim() || "♡";
  const displayHeading = signatureHeading.trim() || "Mempelai Berbahagia";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      className="relative section bg-[#EEE8DC] mi-paper-grain overflow-x-clip pb-28 sm:pb-36"
    >
      <MinimalFallingLeaves />
      <MinimalCosmosStem
        ambient
        className="mi-edge-orn hidden sm:block absolute left-3 lg:left-10 bottom-0 w-24 sm:w-28 h-auto opacity-85"
      />
      <MinimalGypsophilaSpray
        sway
        className="mi-edge-orn hidden sm:block absolute right-3 lg:right-10 bottom-4 w-28 sm:w-32 h-auto opacity-80"
      />

      <div className="section-inner max-w-2xl text-center relative z-[1]">
        <MinimalBotanicalReveal variant="breeze" className="space-y-5 flex flex-col items-center">
          <MinimalBotanicalSeal className="w-14 opacity-90" inView />
          <MinimalHandDrawnDivider />
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          {message && (
            <p className="font-body text-sm sm:text-base text-[#59554B] leading-relaxed max-w-md mx-auto break-words">
              {message}
            </p>
          )}
          <span className="inline-flex px-4 py-1 border-y border-[#8A806F]/40 font-display italic text-2xl text-[#8A806F]">
            {displayMonogram}
          </span>
          <h2 className="font-display text-4xl sm:text-5xl text-[#34352E] break-words">
            {displayHeading}
          </h2>
          {familyNote && (
            <p className="font-body text-xs uppercase tracking-[0.18em] text-[#797265] break-words">
              {familyNote}
            </p>
          )}
        </MinimalBotanicalReveal>
      </div>
    </section>
  );
}
