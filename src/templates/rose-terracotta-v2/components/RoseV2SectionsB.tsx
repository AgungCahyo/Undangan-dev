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
  RoseV2ArchCrown,
  RoseV2ClayWaxSeal,
  RoseV2OliveBranchLeft,
  RoseV2OliveDivider,
  RoseV2PetalCluster,
  RoseV2RanunculusRight,
  RoseV2RoseRibbon,
  RoseV2SectionHeader,
  RoseV2TerracottaCorner,
} from "./RoseV2Motifs";
import {
  RoseV2ClayStampSettle,
  RoseV2PetalFloat,
  RoseV2TerracottaSlide,
} from "./RoseV2Motion";

export function RoseV2Story(props: TemplateStoryProps) {
  const { renderMode = "published" } = useInvitationRuntime();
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
      data-kn-template-component="rose-story"
      className="rt2-surface-sand rt2-section relative overflow-x-clip"
    >
      <TemplateSectionBackdrop
        image={props.backdropImage}
        position={props.backdropPosition}
        overlayClass="bg-[#f2e6da]/86"
        opacityClass="opacity-18"
      />
      <div className="rt2-inner max-w-4xl relative z-[1]">
        <RoseV2SectionHeader
          eyebrow="Jejak Langkah"
          title={sectionLabel}
          subtitle={props.subtitle}
          showDivider
          useCeramicDivider
        />

        {items.length === 0 ? (
          <div className="rt2-stationery-card p-8 text-center">
            <p className="font-body italic text-sm text-[#5b4139]">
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
              className="absolute left-2 top-2 bottom-2 w-px bg-[#8d3d28]/35"
            />
            {items.map((item, idx) => (
              <article
                key={`${"id" in item && item.id ? item.id : item.title}-${idx}`}
                className="relative space-y-1.5 min-w-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] sm:-left-[37px] top-1.5 h-3 w-3 rotate-45 border border-[#8d3d28] bg-[#f2e6da]"
                />
                {item.date && (
                  <time className="rt2-eyebrow block rt2-tabular">{item.date}</time>
                )}
                <h3 className="font-display text-2xl text-[#2f1d18] break-words">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="font-body text-sm sm:text-base text-[#5b4139] leading-relaxed break-words">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : resolvedLayout === "stacked" ? (
          <div
            data-kn-story-layout="stacked"
            className="max-w-2xl mx-auto divide-y divide-[#8d3d28]/20 border-y border-[#8d3d28]/20"
          >
            {items.map((item, idx) => (
              <article
                key={`${"id" in item && item.id ? item.id : item.title}-${idx}`}
                className="py-7 text-center space-y-2 min-w-0"
              >
                {item.date && (
                  <time className="rt2-eyebrow block rt2-tabular">{item.date}</time>
                )}
                <h3 className="font-display text-2xl text-[#2f1d18] break-words">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="font-body text-sm sm:text-base text-[#5b4139] leading-relaxed max-w-xl mx-auto break-words">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div data-kn-story-layout="alternating" className="space-y-6">
            {items.map((item, idx) => {
              const alignRight = idx % 2 === 1;
              return (
                <RoseV2TerracottaSlide
                  key={`${"id" in item && item.id ? item.id : item.title}-${idx}`}
                  from={alignRight ? "right" : "left"}
                  delay={idx * 0.06}
                  className={alignRight ? "md:ml-auto max-w-xl" : "max-w-xl"}
                >
                  <article
                    className={`rt2-stationery-card p-6 sm:p-8 space-y-2 ${
                      alignRight ? "md:text-right" : ""
                    }`}
                  >
                    {item.date && (
                      <time className="rt2-eyebrow block rt2-tabular">
                        {item.date}
                      </time>
                    )}
                    <h3 className="font-display text-2xl text-[#2f1d18] break-words">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="font-body text-sm sm:text-base text-[#5b4139] leading-relaxed break-words">
                        {item.description}
                      </p>
                    )}
                  </article>
                </RoseV2TerracottaSlide>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function RoseV2RSVP(props: TemplateRSVPProps) {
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
      data-kn-template-component="rose-rsvp"
      className="rt2-surface-sand rt2-section relative overflow-x-clip"
    >
      <div className="rt2-inner max-w-2xl">
        <div className="flex justify-center mb-3">
          <RoseV2ClayStampSettle>
            <RoseV2ClayWaxSeal className="w-12 h-12 sm:w-14 sm:h-14" />
          </RoseV2ClayStampSettle>
        </div>
        <RoseV2SectionHeader
          eyebrow="Reservasi Tamu"
          title={title}
          subtitle={subtitle}
        />

        <RoseV2TerracottaSlide from="up">
          <div className="rt2-stationery-card p-6 sm:p-10">
          {submitted ? (
            <div className="text-center space-y-4 py-6">
              <div className="w-12 h-12 mx-auto rounded-full border border-[#425437]/45 flex items-center justify-center text-[#425437]">
                <Check size={20} aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl text-[#2f1d18]">
                Terima Kasih atas Konfirmasi Anda
              </h3>
              <p className="font-body text-sm sm:text-base text-[#5b4139]">
                Kehadiran dan doa restu Anda merupakan kebahagiaan besar bagi kami.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="rt2-rsvp-name" className="rt2-eyebrow block">
                  Nama Lengkap
                </label>
                <input
                  id="rt2-rsvp-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFieldChange}
                  disabled={isEditorMode}
                  placeholder="Nama lengkap Bapak/Ibu/Saudara/i"
                  className="rt2-input"
                />
                {errors.name && (
                  <p className="text-sm text-[#8a1c1c] font-body">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <p className="rt2-eyebrow">Kehadiran · {mainEventTitle}</p>
                <p className="font-body text-sm text-[#5b4139] rt2-tabular">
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
                            ? "bg-[#5c2419] text-[#fcf6ee] border-[#5c2419]"
                            : "bg-transparent text-[#2f1d18] border-[#8d3d28]/30 hover:border-[#8d3d28]"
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
                    className="space-y-2 pt-2 border-t border-[#8d3d28]/16"
                  >
                    <p className="rt2-eyebrow">{ev.title}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {attendanceOptions.map((opt) => {
                        const active = chosen === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={isEditorMode}
                            onClick={() =>
                              setExtraEventAttendance(ev.id, opt.value)
                            }
                            className={`min-h-[44px] px-4 py-2 rounded-[4px] border text-sm font-body transition-colors cursor-pointer ${
                              active
                                ? "bg-[#5c2419] text-[#fcf6ee] border-[#5c2419]"
                                : "bg-transparent text-[#2f1d18] border-[#8d3d28]/30 hover:border-[#8d3d28]"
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
                  <span className="rt2-eyebrow block">Jumlah Tamu</span>
                  <div className="flex items-center gap-3">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        disabled={isEditorMode}
                        onClick={() => setGuestCount(String(num))}
                        className={`min-h-[44px] min-w-[44px] rounded-[4px] border font-body rt2-tabular cursor-pointer ${
                          formData.guestCount === String(num)
                            ? "bg-[#5c2419] text-[#fcf6ee] border-[#5c2419]"
                            : "bg-transparent text-[#2f1d18] border-[#8d3d28]/30"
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
                  className="rt2-btn-primary w-full"
                >
                  {isLoading ? "Mengirim..." : "Kirim Konfirmasi"}
                </button>
              </div>
            </form>
          )}
        </div>
      </RoseV2TerracottaSlide>
      </div>
    </section>
  );
}

export function RoseV2Wishes(props: TemplateWishesProps) {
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
      data-kn-template-component="rose-wishes"
      className="rt2-surface-limewash rt2-section relative overflow-x-clip"
    >
      <RoseV2PetalCluster
        drift
        className="rt2-edge-orn hidden sm:block absolute top-10 -right-8 w-52 h-auto opacity-22 pointer-events-none"
      />
      <div className="rt2-inner max-w-3xl space-y-12 relative z-[1]">
        <RoseV2SectionHeader eyebrow="Buku Tamu" title={title} showDivider />

        {!unavailable && (
          <form
            onSubmit={handleSubmit}
            className="rt2-stationery-card p-6 sm:p-8 space-y-5"
          >
            <div className="space-y-1.5">
              <label htmlFor="rt2-wish-name" className="rt2-eyebrow block">
                Nama Pengirim
              </label>
              <input
                id="rt2-wish-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={WISH_NAME_MAX}
                disabled={isEditorMode}
                placeholder="Tuliskan nama Anda"
                className="rt2-input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rt2-wish-msg" className="rt2-eyebrow block">
                Pesan &amp; Doa
              </label>
              <textarea
                id="rt2-wish-msg"
                rows={3}
                value={newWish}
                onChange={(e) => setNewWish(e.target.value)}
                maxLength={WISH_MESSAGE_MAX}
                disabled={isEditorMode}
                placeholder="Tuliskan doa restu untuk kedua mempelai"
                className="rt2-input resize-none"
              />
            </div>

            {submitError && (
              <p className="text-sm text-[#8a1c1c] font-body">{submitError}</p>
            )}
            {submitted && (
              <p className="text-sm text-[#425437] font-body">
                Ucapan dan doa restu Anda telah diterima.
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading || isEditorMode}
              className="rt2-btn-primary w-full"
            >
              {isLoading ? "Mengirim..." : "Kirim Ucapan"}
            </button>
          </form>
        )}

        {allWishes.length > 0 ? (
          <div ref={trackRef} className="space-y-4">
            {allWishes.map((wish) => (
              <article
                key={wish.id}
                className="rt2-stationery-card p-5 sm:p-6 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-lg text-[#2f1d18] flex items-center gap-2 break-words">
                    {wish.isPinned && (
                      <Pin
                        size={14}
                        className="text-[#8d3d28] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{wish.name}</span>
                  </p>
                  <time className="font-body text-xs text-[#75584e] rt2-tabular shrink-0">
                    {formatWishDate(wish.date)}
                  </time>
                </div>
                <p className="font-body text-sm text-[#5b4139] leading-relaxed break-words">
                  {wish.message}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-center font-body italic text-sm text-[#75584e]">
            Jadilah yang pertama menyampaikan doa restu.
          </p>
        )}
      </div>
    </section>
  );
}

export function RoseV2DigitalGift(props: TemplateDigitalGiftProps) {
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
    sectionLabel &&
    sectionLabel !== "Digital Gift" &&
    sectionLabel !== "Hadiah"
      ? sectionLabel
      : "Tanda Kasih";

  return (
    <section
      id="gift"
      data-kn-render-mode={renderMode}
      data-kn-template-component="rose-gift"
      className="rt2-surface-sand rt2-section relative overflow-x-clip"
    >
      <div className="rt2-inner max-w-2xl text-center space-y-6">
        <RoseV2RoseRibbon className="mb-1 opacity-88" />
        <RoseV2SectionHeader
          eyebrow="Tali Asih"
          title={title}
          subtitle={note}
        />

        {allMethods.length > 0 && !isRevealed && !isEditorMode ? (
          <button
            type="button"
            onClick={() => setIsRevealed(true)}
            className="rt2-btn-primary inline-flex whitespace-nowrap"
          >
            Lihat Informasi Rekening
          </button>
        ) : allMethods.length > 0 ? (
          <div className="space-y-4 text-left">
            {revealedSubtitle && (
              <p className="text-center font-body italic text-sm text-[#5b4139] pb-2">
                {revealedSubtitle}
              </p>
            )}
            {allMethods.map((m) => (
              <div
                key={m.id}
                className="rt2-stationery-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="rt2-eyebrow">{m.label}</p>
                  <p className="font-display text-2xl text-[#2f1d18] rt2-tabular break-all">
                    {m.accountNumber}
                  </p>
                  <p className="font-body text-sm text-[#5b4139] break-words">
                    a.n. {m.accountHolder}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(m.accountNumber, m.id)}
                  className="rt2-btn-outline shrink-0 whitespace-nowrap"
                >
                  {copiedId === m.id ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} aria-hidden="true" />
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

export function RoseV2Closing(props: TemplateClosingProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const eyebrow = props.eyebrow || "Dengan Penuh Syukur";
  const message = props.message ?? invitation.closing.message;
  const signatureHeading = props.signatureHeading ?? invitation.closing.couple;
  const familyNote = props.familyNote ?? "";
  const monogram = props.monogram ?? "";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      data-kn-template-component="rose-closing"
      className="rt2-surface-terracotta rt2-section relative overflow-x-clip text-center"
    >
      <RoseV2TerracottaCorner tone="cream" />
      <RoseV2PetalFloat className="rt2-inner max-w-2xl relative z-[1] space-y-6">
        <RoseV2OliveDivider tone="cream" />
        <p className="rt2-eyebrow-dark">{eyebrow}</p>
        {message && (
          <p className="font-body italic text-base sm:text-xl text-[#f0d7c9] leading-relaxed break-words">
            {message}
          </p>
        )}
        <div className="relative pt-4 pb-2 space-y-3">
          <div className="relative flex items-center justify-center gap-3 sm:gap-5">
            <RoseV2OliveBranchLeft
              sway
              className="w-10 sm:w-14 h-auto opacity-82 brightness-125 -rotate-6"
            />
            <RoseV2ArchCrown
              tone="cream"
              className="w-24 sm:w-28 h-auto opacity-92"
            />
            <RoseV2RanunculusRight
              sway
              className="w-10 sm:w-14 h-auto opacity-82 brightness-125 rotate-6"
            />
          </div>
          <p className="rt2-eyebrow-dark">Kami Yang Berbahagia</p>
          <h2 className="font-display text-3xl sm:text-5xl text-[#fcf6ee] rt2-heading-balance break-words">
            {signatureHeading}
          </h2>
          {monogram && (
            <RoseV2ClayStampSettle className="flex justify-center pt-1">
              <RoseV2ClayWaxSeal
                monogram={monogram}
                className="w-12 h-12 sm:w-14 sm:h-14"
              />
            </RoseV2ClayStampSettle>
          )}
        </div>
        {familyNote && (
          <div className="pt-4 border-t border-[#f0d7c9]/22 max-w-md mx-auto space-y-1">
            <p className="rt2-eyebrow-dark">Turut Mengundang</p>
            <p className="font-body text-sm text-[#fcf6ee] break-words">
              {familyNote}
            </p>
          </div>
        )}
      </RoseV2PetalFloat>
    </section>
  );
}
