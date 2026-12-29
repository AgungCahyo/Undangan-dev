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
  BotanicalV2CornerMullion,
  BotanicalV2EucalyptusLeft,
  BotanicalV2HeroCrown,
  BotanicalV2Rule,
  BotanicalV2SageRight,
  BotanicalV2SectionHeader,
  BotanicalV2WreathSeal,
} from "./BotanicalV2Motifs";
import {
  BotanicalV2CanopyReveal,
  BotanicalV2FoliageSlide,
  BotanicalV2SpecimenSettle,
} from "./BotanicalV2Motion";

export function BotanicalV2Story(props: TemplateStoryProps) {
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
      data-kn-template-component="botanical-story"
      className="bs2-surface-mist bs2-section relative overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#e7ede5]/86"
        opacityClass="opacity-18"
      />
      <div className="bs2-inner max-w-4xl relative z-[1]">
        <BotanicalV2SectionHeader
          eyebrow="Kronik Taman"
          title={sectionLabel}
          subtitle={props.subtitle}
        />

        {items.length === 0 ? (
          <div className="bs2-plate p-8 text-center">
            <p className="font-body italic text-sm text-[#5c7063]">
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
              className="absolute left-2 top-2 bottom-2 w-px bg-[#486853]/35"
            />
            {items.map((item, idx) => (
              <BotanicalV2FoliageSlide
                key={`${"id" in item && item.id ? item.id : item.title}-${idx}`}
                side="left"
                delay={isEditorMode ? 0 : Math.min(idx * 0.06, 0.2)}
                disabled={isEditorMode}
              >
                <article className="relative space-y-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] sm:-left-[37px] top-1.5 h-3 w-3 border border-[#486853] bg-[#e7ede5]"
                  />
                  {item.date && (
                    <time className="bs2-eyebrow block bs2-tabular">{item.date}</time>
                  )}
                  <h3 className="font-display text-2xl text-[#18261d] break-words">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="font-body text-sm sm:text-base text-[#43574a] leading-relaxed break-words">
                      {item.description}
                    </p>
                  )}
                </article>
              </BotanicalV2FoliageSlide>
            ))}
          </div>
        ) : resolvedLayout === "stacked" ? (
          <div
            data-kn-story-layout="stacked"
            className="max-w-2xl mx-auto divide-y divide-[#486853]/22 border-y border-[#486853]/22"
          >
            {items.map((item, idx) => (
              <BotanicalV2FoliageSlide
                key={`${"id" in item && item.id ? item.id : item.title}-${idx}`}
                side="up"
                delay={isEditorMode ? 0 : Math.min(idx * 0.06, 0.2)}
                disabled={isEditorMode}
              >
                <article className="py-7 text-center space-y-2 min-w-0">
                  {item.date && (
                    <time className="bs2-eyebrow block bs2-tabular">{item.date}</time>
                  )}
                  <h3 className="font-display text-2xl text-[#18261d] break-words">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="font-body text-sm sm:text-base text-[#43574a] leading-relaxed max-w-xl mx-auto break-words">
                      {item.description}
                    </p>
                  )}
                </article>
              </BotanicalV2FoliageSlide>
            ))}
          </div>
        ) : (
          <div data-kn-story-layout="alternating" className="space-y-6">
            {items.map((item, idx) => {
              const alignRight = idx % 2 === 1;
              return (
                <BotanicalV2FoliageSlide
                  key={`${"id" in item && item.id ? item.id : item.title}-${idx}`}
                  side={alignRight ? "right" : "left"}
                  delay={isEditorMode ? 0 : Math.min(idx * 0.06, 0.22)}
                  disabled={isEditorMode}
                  className={`max-w-xl ${alignRight ? "md:ml-auto" : ""}`}
                >
                  <article
                    className={`bs2-plate p-6 sm:p-8 space-y-2 ${
                      alignRight ? "md:text-right" : ""
                    }`}
                  >
                    {item.date && (
                      <time className="bs2-eyebrow block bs2-tabular">{item.date}</time>
                    )}
                    <h3 className="font-display text-2xl text-[#18261d] break-words">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="font-body text-sm sm:text-base text-[#43574a] leading-relaxed break-words">
                        {item.description}
                      </p>
                    )}
                  </article>
                </BotanicalV2FoliageSlide>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function BotanicalV2RSVP(props: TemplateRSVPProps) {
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
      data-kn-template-component="botanical-rsvp"
      className="bs2-surface-mist bs2-section relative overflow-x-clip"
    >
      <div className="bs2-inner max-w-2xl">
        <BotanicalV2SectionHeader
          eyebrow="Reservasi Tamu"
          title={title}
          subtitle={subtitle}
        />

        <div className="bs2-plate p-6 sm:p-10">
          {submitted ? (
            <div className="text-center space-y-4 py-6">
              <div className="w-12 h-12 mx-auto rounded-full border border-[#486853]/45 flex items-center justify-center text-[#486853]">
                <Check size={20} aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl text-[#18261d]">
                Terima Kasih atas Konfirmasi Anda
              </h3>
              <p className="font-body text-sm sm:text-base text-[#43574a]">
                Kehadiran dan doa restu Anda sangat berarti bagi kebahagiaan kami.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="bs2-rsvp-name" className="bs2-eyebrow block">
                  Nama Lengkap
                </label>
                <input
                  id="bs2-rsvp-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFieldChange}
                  disabled={isEditorMode}
                  placeholder="Nama lengkap Bapak/Ibu/Saudara/i"
                  className="bs2-input"
                />
                {errors.name && (
                  <p className="text-sm text-[#8a1c1c] font-body">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2.5">
                <p className="bs2-eyebrow">Kehadiran · {mainEventTitle}</p>
                <p className="font-body text-sm text-[#5c7063] bs2-tabular">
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
                        className={`min-h-[44px] px-4 py-2.5 rounded-[4px] border text-sm font-body transition-colors cursor-pointer ${
                          active
                            ? "bg-[#16291e] text-[#f1f5ef] border-[#16291e]"
                            : "bg-transparent text-[#18261d] border-[#486853]/30 hover:border-[#486853]"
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
                  <div
                    key={ev.id}
                    className="space-y-2 pt-2 border-t border-[var(--border)]"
                  >
                    <p className="bs2-eyebrow">{ev.title}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {attendanceOptions.map((opt) => {
                        const active = chosen === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={isEditorMode}
                            onClick={() => setExtraEventAttendance(ev.id, opt.value)}
                            className={`min-h-[44px] px-4 py-2 rounded-[4px] border text-sm font-body transition-colors cursor-pointer ${
                              active
                                ? "bg-[#16291e] text-[#f1f5ef] border-[#16291e]"
                                : "bg-transparent text-[#18261d] border-[#486853]/30 hover:border-[#486853]"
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
                  <span className="bs2-eyebrow block">Jumlah Tamu</span>
                  <div className="flex items-center gap-3">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        disabled={isEditorMode}
                        onClick={() => setGuestCount(String(num))}
                        className={`min-h-[44px] min-w-[44px] rounded-[4px] border font-body bs2-tabular cursor-pointer ${
                          formData.guestCount === String(num)
                            ? "bg-[#16291e] text-[#f1f5ef] border-[#16291e]"
                            : "bg-transparent text-[#18261d] border-[#486853]/30"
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
                  className="bs2-btn-stone w-full"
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

export function BotanicalV2Wishes(props: TemplateWishesProps) {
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
      : "Ucapan & Doa";

  return (
    <section
      id="wishes"
      data-kn-render-mode={renderMode}
      data-kn-template-component="botanical-wishes"
      className="bs2-surface-stone bs2-section relative overflow-x-clip"
    >
      <div className="bs2-inner max-w-3xl space-y-12">
        <BotanicalV2SectionHeader eyebrow="Buku Tamu" title={title} />

        <form onSubmit={handleSubmit} className="bs2-plate p-6 sm:p-9 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="bs2-wish-name" className="bs2-eyebrow block">
              Nama Pengirim
            </label>
            <input
              id="bs2-wish-name"
              type="text"
              maxLength={WISH_NAME_MAX}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              disabled={isEditorMode || unavailable}
              placeholder="Tuliskan nama Anda"
              className="bs2-input"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bs2-wish-msg" className="bs2-eyebrow block">
              Pesan &amp; Doa
            </label>
            <textarea
              id="bs2-wish-msg"
              rows={3}
              maxLength={WISH_MESSAGE_MAX}
              value={newWish}
              onChange={(e) => setNewWish(e.target.value)}
              disabled={isEditorMode || unavailable}
              placeholder="Tuliskan doa restu untuk kedua mempelai"
              className="bs2-input resize-y"
            />
          </div>
          {submitError && (
            <p className="text-sm text-[#8a1c1c] font-body">{submitError}</p>
          )}
          {submitted && (
            <p className="text-sm text-[#245735] font-body">
              Doa &amp; ucapan Anda telah terkirim. Terima kasih.
            </p>
          )}
          <button
            type="submit"
            disabled={isLoading || isEditorMode || unavailable}
            className="bs2-btn-stone"
          >
            {isLoading ? "Mengirim..." : "Kirim Ucapan"}
          </button>
        </form>

        <div
          ref={trackRef}
          className="space-y-4 max-h-[420px] overflow-y-auto pr-1"
        >
          {allWishes.length === 0 ? (
            <p className="text-center font-body italic text-sm text-[#5c7063]">
              Jadilah yang pertama menyampaikan doa restu.
            </p>
          ) : (
            allWishes.map((w) => (
              <article
                key={w.id}
                className="bs2-plate p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg text-[#18261d] flex items-center gap-1.5 break-words">
                    {w.isPinned && (
                      <Pin
                        size={13}
                        className="text-[#486853] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{w.name}</span>
                  </h3>
                  <span className="font-body text-xs text-[#5c7063] bs2-tabular shrink-0">
                    {formatWishDate(w.date)}
                  </span>
                </div>
                <p className="font-body text-sm sm:text-base text-[#43574a] leading-relaxed break-words">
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

export function BotanicalV2DigitalGift(props: TemplateDigitalGiftProps) {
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
      data-kn-template-component="botanical-gift"
      className="bs2-surface-mist bs2-section relative overflow-x-clip"
    >
      <div className="bs2-inner max-w-2xl text-center space-y-6">
        <BotanicalV2SectionHeader
          eyebrow="Tali Asih"
          title={title}
          subtitle={note}
        />

        {allMethods.length > 0 && !isRevealed && !isEditorMode ? (
          <button
            type="button"
            onClick={() => setIsRevealed(true)}
            className="bs2-btn-stone"
          >
            Lihat Informasi Rekening
          </button>
        ) : allMethods.length > 0 ? (
          <div className="space-y-4 text-left">
            {revealedSubtitle && (
              <p className="text-center font-body italic text-sm text-[#5c7063] pb-2">
                {revealedSubtitle}
              </p>
            )}
            {allMethods.map((m) => (
              <div
                key={m.id}
                className="bs2-plate p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="bs2-eyebrow">{m.label}</p>
                  <p className="font-display text-2xl text-[#18261d] bs2-tabular break-all">
                    {m.accountNumber}
                  </p>
                  <p className="font-body text-sm text-[#43574a] break-words">
                    a.n. {m.accountHolder}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(m.accountNumber, m.id)}
                  className="bs2-btn-outline-stone whitespace-nowrap shrink-0"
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

export function BotanicalV2Closing(props: TemplateClosingProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const eyebrow = props.eyebrow || "Terima Kasih";
  const message = props.message ?? invitation.closing.message;
  const signatureHeading = props.signatureHeading ?? invitation.closing.couple;
  const familyNote = props.familyNote ?? "";
  const monogram = props.monogram ?? "";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      data-kn-template-component="botanical-closing"
      className="bs2-surface-cypress bs2-section relative overflow-x-clip text-center"
    >
      <BotanicalV2CornerMullion tone="brass" />
      <div
        aria-hidden="true"
        className="bs2-edge-orn pointer-events-none hidden sm:block absolute left-2 bottom-4 z-0 opacity-45"
      >
        <BotanicalV2EucalyptusLeft
          tone="brass"
          className="w-24 sm:w-32 h-auto bs2-leaf-drift"
        />
      </div>
      <div
        aria-hidden="true"
        className="bs2-edge-orn pointer-events-none hidden sm:block absolute right-2 top-4 z-0 opacity-45"
      >
        <BotanicalV2SageRight
          tone="brass"
          className="w-24 sm:w-32 h-auto bs2-leaf-drift-slow"
        />
      </div>
      <div className="bs2-inner max-w-2xl relative z-[1] space-y-6">
        <BotanicalV2SpecimenSettle
          disabled={isEditorMode}
          fromRotate={-4}
          delay={0.08}
          className="flex justify-center"
        >
          <BotanicalV2HeroCrown
            tone="brass"
            className="w-36 sm:w-48 h-auto bs2-crown-breath"
          />
        </BotanicalV2SpecimenSettle>
        <p className="bs2-eyebrow-dark">{eyebrow}</p>
        {message && (
          <BotanicalV2CanopyReveal disabled={isEditorMode} delay={0.14}>
            <p className="font-body text-sm sm:text-base leading-[1.8] text-[#c9d6cb] break-words">
              {message}
            </p>
          </BotanicalV2CanopyReveal>
        )}
        <BotanicalV2Rule tone="brass" />
        <div className="relative space-y-3 py-4 sm:py-6">
          <div className="relative z-[1] space-y-2">
            <p className="bs2-font-accent text-xs uppercase tracking-[0.2em] text-[#c9d6cb]">
              Kami Yang Berbahagia
            </p>
            <BotanicalV2CanopyReveal disabled={isEditorMode} delay={0.2}>
              <h2 className="font-display bs2-heading-balance text-3xl sm:text-5xl text-[#f1f5ef] break-words">
                {signatureHeading}
              </h2>
            </BotanicalV2CanopyReveal>
          </div>
          {monogram && (
            <div className="pt-2 flex justify-center">
              <div className="relative inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24">
                <BotanicalV2WreathSeal
                  tone="brass"
                  className="pointer-events-none absolute inset-0 w-full h-full object-contain opacity-65 bs2-wreath-pulse"
                />
                <p className="relative z-[1] bs2-font-accent text-xs tracking-[0.22em] text-[#e2d2ae]">
                  {monogram}
                </p>
              </div>
            </div>
          )}
        </div>
        {familyNote && (
          <div className="pt-5 border-t border-[#e2d2ae]/28 max-w-md mx-auto">
            <p className="bs2-eyebrow-dark pb-1">Turut Mengundang</p>
            <p className="font-body italic text-sm text-[#c9d6cb] break-words">
              {familyNote}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
