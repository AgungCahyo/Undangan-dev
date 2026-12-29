"use client";

import { useRef } from "react";
import { Check, Copy, Pin } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { formatEventDate } from "@/src/lib/event-date";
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
  BalaiCornerLattice,
  BalaiGununganCrest,
  BalaiKawungRule,
  BalaiLotusFlourish,
  BalaiMelatiSpray,
  BalaiSectionHeader,
  BalaiWaxSeal,
} from "./BalaiMotifs";
import {
  BalaiCrestSettle,
  BalaiDiptychGlide,
  BalaiPendopoReveal,
} from "./BalaiMotion";

export function BalaiStory(props: TemplateStoryProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const items = props.items ?? invitation.story;
  const resolvedLayout = props.layoutVariant ?? "alternating";
  const sectionLabel =
    props.sectionLabel && props.sectionLabel !== "Story"
      ? props.sectionLabel
      : "Kisah Perjalanan";

  return (
    <section
      id="story"
      data-kn-render-mode={renderMode}
      data-kn-template-component="balai-story"
      className="bk-surface-bone-soft bk-section relative overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#ede3d3]/86"
        opacityClass="opacity-18"
      />
      <div className="bk-inner max-w-4xl relative z-[1]">
        <BalaiSectionHeader
          eyebrow="Jejak Langkah"
          title={sectionLabel}
          subtitle={props.subtitle}
        />

        {items.length === 0 ? (
          <div className="bk-hairline-plate p-8 text-center">
            <p className="font-body italic text-[#6e5457]">
              Kisah perjalanan belum ditambahkan.
            </p>
          </div>
        ) : resolvedLayout === "timeline" ? (
          <div
            data-kn-story-layout="timeline"
            className="relative pl-7 sm:pl-10 space-y-8 max-w-2xl mx-auto"
          >
            <span
              aria-hidden="true"
              className="absolute left-2 top-2 bottom-2 w-px bg-[#7d5c24]/35"
            />
            {items.map((item, idx) => (
              <article key={`${"id" in item && item.id ? item.id : item.title}-${idx}`} className="relative space-y-2 min-w-0">
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] sm:-left-[37px] top-1.5 h-3 w-3 rotate-45 border border-[#7d5c24] bg-[#ede3d3]"
                />
                {item.date && <time className="bk-eyebrow block bk-tabular">{item.date}</time>}
                <h3 className="font-display text-2xl text-[#231416] break-words">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="font-body text-base text-[#5a4044] leading-relaxed break-words">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : resolvedLayout === "stacked" ? (
          <div
            data-kn-story-layout="stacked"
            className="max-w-2xl mx-auto divide-y divide-[#7d5c24]/25 border-t border-b border-[#7d5c24]/25"
          >
            {items.map((item, idx) => (
              <article key={`${"id" in item && item.id ? item.id : item.title}-${idx}`} className="py-7 text-center space-y-2 min-w-0">
                {item.date && <time className="bk-eyebrow block bk-tabular">{item.date}</time>}
                <h3 className="font-display text-2xl text-[#231416] break-words">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="font-body text-base text-[#5a4044] leading-relaxed max-w-xl mx-auto break-words">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div data-kn-story-layout="alternating" className="space-y-8">
            {items.map((item, idx) => {
              const alignRight = idx % 2 === 1;
              return (
                <BalaiDiptychGlide
                  key={`${"id" in item && item.id ? item.id : item.title}-${idx}`}
                  side={alignRight ? "right" : "left"}
                  delay={isEditorMode ? 0 : Math.min(idx * 0.06, 0.2)}
                  disabled={isEditorMode}
                  className={`max-w-xl ${alignRight ? "md:ml-auto" : ""}`}
                >
                  <article
                    className={`bk-hairline-plate p-6 sm:p-8 space-y-2 ${
                      alignRight ? "md:text-right" : ""
                    }`}
                  >
                    {item.date && <time className="bk-eyebrow block bk-tabular">{item.date}</time>}
                    <h3 className="font-display text-2xl text-[#231416] break-words">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="font-body text-base text-[#5a4044] leading-relaxed break-words">
                        {item.description}
                      </p>
                    )}
                  </article>
                </BalaiDiptychGlide>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function BalaiRSVP(props: TemplateRSVPProps) {
  const {
    renderMode,
    isEditorMode,
    sectionLabel,
    subtitle,
    mainEventTitle,
    mainEventDateISO,
    mainEventDayName,
    attendanceOptions,
    rsvpEvents,
    formData,
    submitted,
    errors,
    isLoading,
    submitError,
    handleFieldChange,
    setMainAttendance,
    setExtraEventAttendance,
    setGuestCount,
    handleSubmit,
  } = useRsvpController(props);

  const title =
    sectionLabel && sectionLabel !== "RSVP" && sectionLabel !== "Konfirmasi"
      ? sectionLabel
      : "Konfirmasi Kehadiran";

  return (
    <section
      id="rsvp"
      data-kn-render-mode={renderMode}
      data-kn-template-component="balai-rsvp"
      className="bk-surface-bone-soft bk-section relative overflow-x-clip"
    >
      <div className="bk-inner max-w-2xl">
        <BalaiSectionHeader
          eyebrow="Kartu Balasan"
          title={title}
          subtitle={subtitle}
        />

        <div className="bk-hairline-plate relative p-6 sm:p-10">
          <div aria-hidden="true" className="hidden sm:flex justify-center -mt-16 mb-4">
            <BalaiWaxSeal className="w-14 h-14 bk-seal-breathe" />
          </div>
          {submitted ? (
            <div className="text-center space-y-4 py-6">
              <div className="w-12 h-12 mx-auto rounded-full border border-[#7d5c24]/50 flex items-center justify-center text-[#7d5c24]">
                <Check size={20} aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl text-[#231416]">
                Terima Kasih atas Konfirmasi Anda
              </h3>
              <p className="font-body text-base text-[#5a4044]">
                Kehadiran dan doa restu Anda sangat berarti bagi kami dan keluarga besar.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="bk-rsvp-name" className="bk-eyebrow block">
                  Nama Lengkap
                </label>
                <input
                  id="bk-rsvp-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFieldChange}
                  disabled={isEditorMode}
                  placeholder="Nama lengkap Bapak/Ibu/Saudara/i"
                  className="bk-input"
                />
                {errors.name && (
                  <p className="text-sm text-[#8a1c1c] font-body">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2.5">
                <p className="bk-eyebrow">Kehadiran · {mainEventTitle}</p>
                <p className="font-body text-sm text-[#6e5457] bk-tabular">
                  {mainEventDayName ? `${mainEventDayName}, ` : ""}
                  {formatEventDate(mainEventDateISO)}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {attendanceOptions.map((opt) => {
                    const active = formData.attendance === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isEditorMode}
                        onClick={() => setMainAttendance(opt.value)}
                        className={`min-h-[44px] px-4 py-2.5 border text-sm font-body transition-colors cursor-pointer ${
                          active
                            ? "bg-[#260c11] text-[#f5ecdf] border-[#260c11]"
                            : "bg-transparent text-[#231416] border-[#7d5c24]/30 hover:border-[#7d5c24]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {rsvpEvents.map((ev) => {
                const chosen = formData.eventResponses?.[ev.id];
                return (
                  <div key={ev.id} className="space-y-2 pt-2 border-t border-[#7d5c24]/20">
                    <p className="bk-eyebrow">{ev.title}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {attendanceOptions.map((opt) => {
                        const active = chosen === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={isEditorMode}
                            onClick={() => setExtraEventAttendance(ev.id, opt.value)}
                            className={`min-h-[44px] px-4 py-2 border text-sm font-body transition-colors cursor-pointer ${
                              active
                                ? "bg-[#260c11] text-[#f5ecdf] border-[#260c11]"
                                : "bg-transparent text-[#231416] border-[#7d5c24]/30 hover:border-[#7d5c24]"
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

              {formData.attendance === "attending" && (
                <div className="space-y-1.5">
                  <label htmlFor="bk-rsvp-guests" className="bk-eyebrow block">
                    Jumlah Tamu
                  </label>
                  <div className="flex items-center gap-3">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        disabled={isEditorMode}
                        onClick={() => setGuestCount(String(num))}
                        className={`min-h-[44px] min-w-[44px] border font-body bk-tabular cursor-pointer ${
                          formData.guestCount === String(num)
                            ? "bg-[#260c11] text-[#f5ecdf] border-[#260c11]"
                            : "bg-transparent text-[#231416] border-[#7d5c24]/30"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {submitError && (
                <p className="text-sm text-[#8a1c1c] font-body">{submitError}</p>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading || isEditorMode}
                  className="bk-btn-bone w-full"
                >
                  {isLoading ? "Mengirim..." : "Kirim Konfirmasi"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function BalaiWishes(props: TemplateWishesProps) {
  const {
    renderMode,
    isEditorMode,
    sectionLabel,
    pinnedWishes,
    regularWishes,
    newWish,
    setNewWish,
    newName,
    setNewName,
    isLoading,
    submitError,
    submitted,
    unavailable,
    handleSubmit,
  } = useWishesController(props);

  const trackRef = useRef<HTMLDivElement | null>(null);
  useAutoScrollingWishTrack(trackRef);

  const allWishes = [...pinnedWishes, ...regularWishes];
  const title =
    sectionLabel && sectionLabel !== "Wishes" && sectionLabel !== "Ucapan"
      ? sectionLabel
      : "Doa & Restu";

  return (
    <section
      id="wishes"
      data-kn-render-mode={renderMode}
      data-kn-template-component="balai-wishes"
      className="bk-surface-bone bk-section relative overflow-x-clip"
    >
      <div className="bk-inner max-w-3xl space-y-12">
        <BalaiSectionHeader
          eyebrow="Untaian Harapan"
          title={title}
        />

        <form onSubmit={handleSubmit} className="bk-hairline-plate p-6 sm:p-9 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="bk-wish-name" className="bk-eyebrow block">
              Nama Pengirim
            </label>
            <input
              id="bk-wish-name"
              type="text"
              maxLength={WISH_NAME_MAX}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              disabled={isEditorMode || unavailable}
              placeholder="Tuliskan nama Anda"
              className="bk-input"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bk-wish-msg" className="bk-eyebrow block">
              Pesan &amp; Doa
            </label>
            <textarea
              id="bk-wish-msg"
              rows={3}
              maxLength={WISH_MESSAGE_MAX}
              value={newWish}
              onChange={(e) => setNewWish(e.target.value)}
              disabled={isEditorMode || unavailable}
              placeholder="Tuliskan doa restu untuk kedua mempelai"
              className="bk-input resize-y"
            />
          </div>
          {submitError && (
            <p className="text-sm text-[#8a1c1c] font-body">{submitError}</p>
          )}
          {submitted && (
            <p className="text-sm text-[#2d5a3b] font-body">
              Doa &amp; ucapan Anda telah terkirim. Terima kasih.
            </p>
          )}
          <button
            type="submit"
            disabled={isLoading || isEditorMode || unavailable}
            className="bk-btn-bone"
          >
            {isLoading ? "Mengirim..." : "Kirim Doa"}
          </button>
        </form>

        <div
          ref={trackRef}
          className="space-y-4 max-h-[420px] overflow-y-auto pr-1"
        >
          {allWishes.length === 0 ? (
            <p className="text-center font-body italic text-[#6e5457]">
              Jadilah yang pertama menyampaikan doa restu.
            </p>
          ) : (
            allWishes.map((w) => (
              <article
                key={w.id}
                className="border-t border-b border-[#7d5c24]/22 py-5 px-2 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg text-[#231416] flex items-center gap-1.5 break-words">
                    {w.isPinned && (
                      <Pin size={13} className="text-[#7d5c24] shrink-0" aria-hidden="true" />
                    )}
                    <span>{w.name}</span>
                  </h3>
                  <span className="font-body text-xs text-[#6e5457] bk-tabular shrink-0">
                    {formatWishDate(w.date)}
                  </span>
                </div>
                <p className="font-body text-base text-[#5a4044] leading-relaxed break-words">
                  {w.message}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export function BalaiDigitalGift(props: TemplateDigitalGiftProps) {
  const {
    renderMode,
    isEditorMode,
    sectionLabel,
    note,
    revealedSubtitle,
    isRevealed,
    setIsRevealed,
    copiedId,
    allMethods,
    copyValue,
  } = useDigitalGiftController(props);

  const title =
    sectionLabel && sectionLabel !== "Digital Gift"
      ? sectionLabel
      : "Tanda Kasih";

  return (
    <section
      id="gift"
      data-kn-render-mode={renderMode}
      data-kn-template-component="balai-gift"
      className="bk-surface-bone-soft bk-section relative overflow-x-clip"
    >
      <div className="bk-inner max-w-2xl text-center space-y-6">
        <BalaiSectionHeader
          eyebrow="Tali Asih"
          title={title}
          subtitle={note}
        />

        {allMethods.length > 0 && !isRevealed && !isEditorMode ? (
          <button
            type="button"
            onClick={() => setIsRevealed(true)}
            className="bk-btn-bone"
          >
            Lihat Informasi Rekening
          </button>
        ) : allMethods.length > 0 ? (
          <div className="space-y-4 text-left">
            {revealedSubtitle && (
              <p className="text-center font-body italic text-sm text-[#6e5457] pb-2">
                {revealedSubtitle}
              </p>
            )}
            {allMethods.map((m) => (
              <div
                key={m.id}
                className="bk-hairline-plate p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="bk-eyebrow">{m.label}</p>
                  <p className="font-display text-xl sm:text-2xl text-[#231416] bk-tabular break-all">
                    {m.accountNumber}
                  </p>
                  <p className="font-body text-sm text-[#5a4044] break-words">
                    a.n. {m.accountHolder}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(m.accountNumber, m.id)}
                  className="bk-btn-outline-bone whitespace-nowrap shrink-0"
                >
                  {copiedId === m.id ? (
                    <>
                      <Check size={15} aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy size={15} aria-hidden="true" />
                      <span>Salin Nomor</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function BalaiClosing(props: TemplateClosingProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const eyebrow = props.eyebrow || "Matur Nuwun";
  const message = props.message ?? invitation.closing.message;
  const signatureHeading = props.signatureHeading ?? invitation.closing.couple;
  const familyNote = props.familyNote ?? "";
  const monogram = props.monogram ?? "";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      data-kn-template-component="balai-closing"
      className="bk-surface-silk bk-section relative overflow-x-clip text-center"
    >
      <BalaiCornerLattice tone="gold" />
      <div
        aria-hidden="true"
        className="bk-edge-orn pointer-events-none hidden md:block absolute left-8 bottom-8 z-0 opacity-45"
      >
        <BalaiMelatiSpray tone="gold" className="w-28 h-auto bk-melati-sway" />
      </div>
      <div
        aria-hidden="true"
        className="bk-edge-orn pointer-events-none hidden md:block absolute right-8 top-8 z-0 opacity-45"
      >
        <BalaiMelatiSpray tone="gold" className="w-28 h-auto scale-x-[-1] bk-melati-sway" />
      </div>
      <div className="bk-inner max-w-2xl relative z-[1] space-y-6">
        <BalaiCrestSettle disabled={isEditorMode} delay={0.08} className="flex justify-center">
          <BalaiGununganCrest tone="gold" className="w-14 sm:w-16 h-auto bk-crest-gleam" />
        </BalaiCrestSettle>
        <p className="bk-eyebrow-dark">{eyebrow}</p>
        {message && (
          <BalaiPendopoReveal disabled={isEditorMode} delay={0.14}>
            <p className="font-body text-base sm:text-lg leading-[1.8] text-[#e8dac6] break-words">
              {message}
            </p>
          </BalaiPendopoReveal>
        )}
        <BalaiKawungRule tone="gold" />
        <div className="space-y-3 pt-2">
          {monogram && (
            <div className="flex justify-center pb-1">
              <BalaiWaxSeal className="w-16 h-16 bk-seal-breathe" monogram={monogram} />
            </div>
          )}
          <p className="bk-font-accent text-xs tracking-[0.2em] text-[#dfd0ad]">
            Kami Yang Berbahagia
          </p>
          <BalaiPendopoReveal disabled={isEditorMode} delay={0.2}>
            <h2 className="font-display bk-heading-balance text-3xl sm:text-4xl text-[#f5ecdf] break-words">
              {signatureHeading}
            </h2>
          </BalaiPendopoReveal>
          <div className="flex justify-center pt-1">
            <BalaiLotusFlourish tone="gold" className="w-28 sm:w-36 h-auto opacity-78" />
          </div>
        </div>
        {familyNote && (
          <div className="pt-5 border-t border-[#c8a25a]/28 max-w-md mx-auto">
            <p className="bk-eyebrow-dark pb-1">Turut Mengundang</p>
            <p className="font-body italic text-sm text-[#d7c5af] break-words">
              {familyNote}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
