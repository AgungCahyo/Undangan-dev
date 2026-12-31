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
  CoastalBotanicalBranch,
  CoastalConstellationSeal,
  CoastalEngravedShell,
  CoastalHorizonRule,
  CoastalMoonHalo,
  CoastalMotionReveal,
  CoastalPearlGarland,
  CoastalRopeKnot,
  CoastalSeaFanRight,
  CoastalSectionBanner,
  CoastalShellCorner,
  CoastalWaveCrest,
  CoastalWaveEngraving,
  OCEAN_EASE,
  OCEAN_VIEWPORT,
} from "./CoastalMotifs";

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
      className="relative section bg-[#0D1E30] cn-paper-grain overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#091522]/85"
        opacityClass="opacity-18"
      />
      <div className="section-inner max-w-4xl relative z-[1]">
        <CoastalSectionBanner
          eyebrow="Perjalanan Cinta"
          title={sectionLabel}
          subtitle={props.subtitle}
          motif="wave"
        />

        {items.length === 0 ? (
          <p
            data-kn-role="gala-card"
            className="p-8 text-center font-body text-sm text-[var(--cn-pearl-dim)]"
          >
            Cerita cinta belum ditambahkan.
          </p>
        ) : (
          <div
            data-kn-role="gala-story-grid"
            data-kn-story-layout={layoutVariant}
            className={
              layoutVariant === "timeline"
                ? "relative border-l border-[var(--cn-gold)]/40 pl-5 sm:pl-8 space-y-6 max-w-2xl mx-auto"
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
                initial={isEditorMode ? false : { opacity: 0, x: idx % 2 === 0 ? -12 : 12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={OCEAN_VIEWPORT}
                transition={{ duration: 0.78, delay: isEditorMode ? 0 : idx * 0.08, ease: OCEAN_EASE }}
                className={`relative flex flex-col min-w-0 ${
                  layoutVariant === "alternating" && items.length > 1 && idx % 2 === 1
                    ? "md:mt-10"
                    : ""
                }`}
              >
                {layoutVariant === "timeline" && (
                  <span
                    aria-hidden="true"
                    className="absolute -left-[26px] sm:-left-[38px] top-6 h-2.5 w-2.5 rotate-45 bg-[var(--cn-gold)] ring-4 ring-[#0D1E30]"
                  />
                )}
                <div
                  data-kn-role="gala-date-band"
                  className="px-5 py-2.5 flex items-center justify-between text-[11px] uppercase tracking-[0.2em]"
                  style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                >
                  <span>Babak 0{idx + 1}</span>
                  {item.date && <time className="text-[var(--cn-pearl-muted)]">{item.date}</time>}
                </div>
                <div
                  className={`relative p-6 sm:pb-9 space-y-2.5 flex-1 ${
                    layoutVariant === "stacked" ? "text-center" : ""
                  }`}
                >
                  <CoastalShellCorner
                    corner={idx % 2 === 0 ? "br" : "bl"}
                    className={`hidden sm:block absolute bottom-1.5 ${idx % 2 === 0 ? "right-1.5" : "left-1.5"} w-8 opacity-40`}
                  />
                  <h3 className="font-display text-2xl text-[var(--cn-pearl)] break-words">
                    {item.title || "Momen"}
                  </h3>
                  {item.description && (
                    <p
                      className={`font-body text-sm sm:text-[0.95rem] leading-relaxed text-[var(--cn-pearl-muted)] break-words ${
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
      className="section bg-[#091522] overflow-x-clip"
    >
      <div className="section-inner max-w-2xl">
        <CoastalSectionBanner
          eyebrow="Konfirmasi Kehadiran"
          title={rsvp.sectionLabel}
          subtitle={rsvp.subtitle}
          motif="pearl"
        />

        <CoastalMotionReveal variant="poise">
          <form
            onSubmit={rsvp.handleSubmit}
            noValidate
            className="relative cn-double-border bg-[#0D1E30]/82 overflow-hidden"
          >
            <CoastalShellCorner corner="tl" className="absolute top-2 left-2 w-10 sm:w-12 opacity-65" />
            <CoastalShellCorner corner="tr" className="absolute top-2 right-2 w-10 sm:w-12 opacity-65" />

            <div className="px-6 pt-7 pb-2 text-center flex flex-col items-center gap-2">
              <CoastalConstellationSeal className="w-12 sm:w-14 opacity-90" reveal />
              <span className="eyebrow">Kartu Konfirmasi</span>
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
                  <p className="text-rose-300 text-xs mt-1.5 font-body">{rsvp.errors.name}</p>
                )}
              </div>

              <fieldset>
                <legend className="eyebrow block mb-3">Status Kehadiran</legend>
                <div className="divide-y divide-[var(--cn-gold)]/20 border-y border-[var(--cn-gold)]/24">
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
                          <p className="font-display text-lg text-[var(--cn-pearl)] break-words">
                            {row.title}
                          </p>
                          {row.date && (
                            <p className="font-body text-xs text-[var(--cn-pearl-dim)]">{row.date}</p>
                          )}
                        </div>
                        <div
                          className="flex flex-wrap gap-2 sm:gap-0 sm:inline-flex sm:border sm:border-[var(--cn-gold)]/45 sm:shrink-0"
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
                                style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                                className={`flex-1 min-w-[92px] sm:flex-none px-3 sm:px-4 py-2 min-h-[44px] border border-[var(--cn-gold)]/45 sm:border-0 text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                                  idx > 0 ? "sm:border-l sm:border-[var(--cn-gold)]/35" : ""
                                } ${
                                  active
                                    ? "bg-[#C5A572] text-[#091522] font-semibold"
                                    : "text-[var(--cn-pearl-muted)] hover:bg-[#132B43]"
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
                  <p className="text-rose-300 text-xs mt-1.5 font-body">{rsvp.errors.attendance}</p>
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
                          className={`h-11 w-11 border font-display text-lg tabular-nums transition-colors cursor-pointer ${
                            active
                              ? "bg-[#C5A572] border-[#C5A572] text-[#091522]"
                              : "border-[var(--cn-gold)]/38 text-[var(--cn-pearl-muted)] hover:border-[#C5A572]"
                          }`}
                        >
                          {count}
                        </button>
                      );
                    })}
                  </div>
                  {rsvp.errors.guestCount && (
                    <p className="text-rose-300 text-xs mt-1.5 font-body">{rsvp.errors.guestCount}</p>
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
                className="btn-editorial-filled w-full min-h-[46px] text-center cursor-pointer"
              >
                {rsvp.isLoading
                  ? "Mengirim..."
                  : rsvp.submitted
                    ? "Terima Kasih"
                    : "Kirim Konfirmasi"}
              </button>

              {rsvp.submitted && (
                <p className="text-center text-sm text-[var(--cn-gold)]">
                  ✓ Konfirmasi kehadiran telah kami terima.
                </p>
              )}
              {rsvp.submitError && (
                <p className="text-center text-xs text-rose-300">{rsvp.submitError}</p>
              )}
            </div>
          </form>
        </CoastalMotionReveal>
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
      className="section bg-[#0D1E30] cn-paper-grain overflow-x-clip"
    >
      <div className="section-inner max-w-4xl">
        <CoastalSectionBanner eyebrow="Doa & Harapan" title={w.sectionLabel} motif="pearl" />

        {w.unavailable ? (
          <p className="text-center text-sm text-[var(--cn-pearl-dim)] mb-10">
            Fitur ucapan sedang tidak tersedia saat ini.
          </p>
        ) : (
          <form
            onSubmit={w.handleSubmit}
            className="relative cn-double-border bg-[#091522]/68 p-6 sm:p-8 space-y-4 mb-12 max-w-2xl mx-auto"
          >
            <CoastalShellCorner corner="tl" className="hidden sm:block absolute top-1.5 left-1.5 w-9 opacity-55" />
            <CoastalWaveCrest className="hidden sm:block absolute bottom-2 right-3 w-20 opacity-24" />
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
              <span className="font-body text-xs text-[var(--cn-pearl-dim)] tabular-nums">
                {w.newWish.length}/{WISH_MESSAGE_MAX}
              </span>
            </div>
            {w.submitted && <p className="text-sm text-[var(--cn-gold)]">Terima kasih atas ucapannya</p>}
            {w.submitError && <p className="text-xs text-rose-300">{w.submitError}</p>}
          </form>
        )}

        {!w.effectiveIsFetching && w.pinnedWishes.length > 0 && (
          <div className="mb-8 max-w-2xl mx-auto space-y-4">
            {w.pinnedWishes.map((wish) => (
              <article key={wish.id} data-kn-role="gala-card" className="overflow-hidden">
                <div
                  data-kn-role="gala-date-band"
                  className="px-5 py-2 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em]"
                  style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                >
                  <Pin size={12} />
                  <span>Ucapan Keluarga</span>
                </div>
                <div className="p-6 space-y-3">
                  <p className="font-body text-base text-[var(--cn-pearl)] leading-relaxed break-words">
                    {wish.message}
                  </p>
                  <div className="flex justify-between text-xs text-[var(--cn-pearl-dim)]">
                    <span className="font-medium text-[var(--cn-gold)]">{wish.name}</span>
                    <time dateTime={wish.date}>{formatWishDate(wish.date)}</time>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {w.effectiveIsFetching ? (
          <p className="text-center text-sm text-[var(--cn-pearl-dim)] py-6">Memuat ucapan...</p>
        ) : w.wishes.length === 0 ? (
          <p className="text-center text-sm text-[var(--cn-pearl-dim)] py-6">Belum ada ucapan.</p>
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
                        <p className="font-body text-sm text-[var(--cn-pearl-muted)] leading-relaxed line-clamp-5 break-words">
                          {wish.message}
                        </p>
                        <div className="flex justify-between gap-2 text-xs border-t border-[var(--cn-gold)]/18 pt-3">
                          <span className="font-medium text-[var(--cn-pearl)] truncate">
                            {wish.name}
                          </span>
                          <time dateTime={wish.date} className="text-[var(--cn-pearl-dim)] shrink-0">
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
                className="h-11 w-11 border border-[var(--cn-gold)]/45 text-[var(--cn-pearl)] flex items-center justify-center bg-[#091522]/80 hover:border-[#C5A572] cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Ucapan berikutnya"
                className="h-11 w-11 border border-[var(--cn-gold)]/45 text-[var(--cn-pearl)] flex items-center justify-center bg-[#091522]/80 hover:border-[#C5A572] cursor-pointer"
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
      className="section bg-[#091522] overflow-x-clip"
    >
      <div className="section-inner max-w-xl">
        <AnimatePresence mode="wait">
          {!gift.isRevealed ? (
            <motion.div
              key="teaser"
              initial={gift.isEditorMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="relative cn-double-border bg-[#0D1E30]/82 p-8 sm:p-10 text-center space-y-5"
            >
              <CoastalShellCorner corner="tl" className="hidden sm:block absolute top-2 left-2 w-10 opacity-60" />
              <CoastalShellCorner corner="tr" className="hidden sm:block absolute top-2 right-2 w-10 opacity-60" />
              <CoastalShellCorner corner="bl" className="hidden sm:block absolute bottom-2 left-2 w-10 opacity-60" />
              <CoastalShellCorner corner="br" className="hidden sm:block absolute bottom-2 right-2 w-10 opacity-60" />
              <div className="relative inline-flex justify-center items-center w-32 sm:w-36 mx-auto py-1">
                <CoastalPearlGarland className="w-full opacity-75" />
                <div className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 z-10">
                  <CoastalEngravedShell className="w-12 sm:w-14 h-auto" />
                </div>
              </div>
              <p className="eyebrow">Tanda Kasih</p>
              <h2 className="font-display text-3xl text-[var(--cn-pearl)]">{gift.sectionLabel}</h2>
              {gift.note && (
                <p className="font-body text-sm text-[var(--cn-pearl-muted)] leading-relaxed break-words">
                  {gift.note}
                </p>
              )}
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
              initial={gift.isEditorMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="cn-double-border bg-[#0D1E30]/86 overflow-hidden"
            >
              <div data-kn-role="gala-date-band" className="px-6 py-3.5 text-center flex items-center justify-center gap-2.5">
                <CoastalConstellationSeal className="w-9 h-auto" />
                <p
                  style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                  className="text-xs uppercase tracking-[0.24em]"
                >
                  {gift.sectionLabel}
                </p>
              </div>
              <div className="p-6 sm:p-8 text-center space-y-6">
                <p className="font-body text-sm text-[var(--cn-pearl-muted)]">
                  {gift.revealedSubtitle}
                </p>

                {gift.allMethods.length === 0 ? (
                  <p className="font-body text-sm text-[var(--cn-pearl-dim)] py-4">
                    Informasi rekening belum ditambahkan.
                  </p>
                ) : (
                  <>
                    <div
                      role="tablist"
                      aria-label="Pilih mempelai"
                      className="flex flex-wrap justify-center gap-2 sm:gap-0 sm:inline-flex sm:border sm:border-[var(--cn-gold)]/45"
                    >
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
                            style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
                            className={`flex-1 sm:flex-none px-5 py-2 min-h-[44px] border border-[var(--cn-gold)]/45 sm:border-0 text-xs uppercase tracking-[0.18em] cursor-pointer ${
                              idx > 0 ? "sm:border-l sm:border-[var(--cn-gold)]/35" : ""
                            } ${
                              active
                                ? "bg-[#C5A572] text-[#091522] font-semibold"
                                : "text-[var(--cn-pearl-muted)]"
                            }`}
                          >
                            {owner.name}
                          </button>
                        );
                      })}
                    </div>

                    {gift.ownerMethods.length === 0 ? (
                      <p className="font-body text-sm text-[var(--cn-pearl-dim)] py-4 border-t border-[var(--cn-gold)]/20">
                        Belum ada rekening terdaftar untuk mempelai ini.
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--cn-gold)]/20 border-y border-[var(--cn-gold)]/20">
                        {gift.ownerMethods.map((method) => (
                          <div key={method.id} className="py-5 space-y-2">
                            <p className="eyebrow">{method.label}</p>
                            <p className="font-body text-xl sm:text-2xl tabular-nums text-[var(--cn-pearl)] break-all">
                              {method.accountNumber}
                            </p>
                            <p className="font-display text-lg text-[var(--cn-pearl-muted)] break-words">
                              {method.accountHolder}
                            </p>
                            <button
                              type="button"
                              onClick={() => gift.copyValue(method.accountNumber, method.id)}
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
                    className="eyebrow text-[var(--cn-pearl-dim)] underline min-h-[44px] inline-flex items-center cursor-pointer"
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
  const displayMonogram = monogram.trim() || "♡";
  const displayHeading = signatureHeading.trim() || "Mempelai Berbahagia";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      data-kn-role="gala-closing"
      className="relative section overflow-x-clip pb-28 sm:pb-36"
    >
      <div className="absolute inset-x-0 bottom-0 text-[#C5A572]/70" aria-hidden="true">
        <CoastalWaveEngraving className="w-full h-24 sm:h-32" ambient />
        <CoastalWaveCrest className="cn-edge-orn hidden md:block absolute left-10 bottom-2 w-36 opacity-28" />
        <CoastalWaveCrest flip className="cn-edge-orn hidden md:block absolute right-10 bottom-2 w-36 opacity-28" />
      </div>
      <CoastalBotanicalBranch className="cn-edge-orn hidden sm:block absolute left-4 lg:left-12 bottom-16 w-24 sm:w-28 h-auto opacity-70 -rotate-6" />
      <CoastalSeaFanRight className="cn-edge-orn hidden sm:block absolute right-4 lg:right-12 bottom-16 w-24 sm:w-28 h-auto opacity-70 rotate-6" />

      <div className="section-inner max-w-2xl text-center relative z-[1]">
        <CoastalMotionReveal variant="halo" className="space-y-6">
          <div className="relative inline-flex justify-center items-center w-36 sm:w-44 mx-auto py-2">
            <CoastalPearlGarland className="w-full opacity-80" />
            <CoastalMoonHalo className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-16 sm:w-20 h-auto z-10" />
          </div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <div className="flex justify-center">
            <CoastalHorizonRule variant="wave" />
          </div>
          {message && (
            <p className="font-body text-sm sm:text-base leading-relaxed text-[var(--cn-pearl-muted)] max-w-md mx-auto break-words">
              {message}
            </p>
          )}
          <div className="inline-flex px-5 py-2 border-y border-[var(--cn-gold)]/45 font-display text-2xl tracking-[0.26em] text-[var(--cn-gold)]">
            {displayMonogram}
          </div>
          <h2 className="font-display text-4xl sm:text-5xl text-[var(--cn-pearl)] break-words">
            {displayHeading}
          </h2>
          {familyNote && (
            <p
              style={{ fontFamily: "var(--kn-tpl-font-accent)" }}
              className="text-xs uppercase tracking-[0.22em] text-[var(--cn-pearl-dim)] break-words"
            >
              {familyNote}
            </p>
          )}
          <div className="flex justify-center pt-1">
            <CoastalRopeKnot className="w-20 opacity-65" />
          </div>
        </CoastalMotionReveal>
      </div>
    </section>
  );
}
