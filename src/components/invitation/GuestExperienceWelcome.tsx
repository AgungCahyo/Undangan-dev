"use client";

import { motion } from "motion/react";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";

function WelcomeOrnament({
  kind,
  accent,
  ink,
}: {
  kind: ReturnType<typeof resolveGuestExperienceTheme>["ornamentKind"];
  accent: string;
  ink: string;
}) {
  switch (kind) {
    case "masthead-bar":
      return (
        <div className="w-full max-w-[14rem] mx-auto mb-7 flex items-center gap-2" aria-hidden="true">
          <span className="h-[2px] flex-1" style={{ backgroundColor: ink }} />
          <span className="text-[9px] font-bold tracking-[0.28em] uppercase" style={{ color: accent }}>
            ●
          </span>
          <span className="h-[2px] flex-1" style={{ backgroundColor: ink }} />
        </div>
      );
    case "cinema-sprockets":
      return (
        <div className="w-full max-w-[13rem] mx-auto mb-7 flex items-center justify-between gap-2" aria-hidden="true">
          <span className="h-px flex-1" style={{ backgroundColor: `${accent}66` }} />
          <span className="flex gap-1.5">
            <span className="w-1.5 h-2.5 border" style={{ borderColor: accent }} />
            <span className="w-1.5 h-2.5 border" style={{ borderColor: accent }} />
            <span className="w-1.5 h-2.5 border" style={{ borderColor: accent }} />
          </span>
          <span className="h-px flex-1" style={{ backgroundColor: `${accent}66` }} />
        </div>
      );
    case "poster-burst":
      return (
        <div className="flex items-center justify-center gap-2 mb-6" aria-hidden="true">
          <span className="h-1 w-7 rounded-full" style={{ backgroundColor: ink }} />
          <span
            className="h-2.5 w-2.5 rounded-full border-2"
            style={{ backgroundColor: accent, borderColor: ink }}
          />
          <span className="h-1 w-7 rounded-full" style={{ backgroundColor: ink }} />
        </div>
      );
    case "minimal-bar":
      return (
        <div className="mx-auto mb-7 flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px w-10" style={{ backgroundColor: ink }} />
          <span className="text-[9px] tracking-[0.3em] tabular-nums" style={{ color: ink }}>
            01
          </span>
          <span className="h-px w-10" style={{ backgroundColor: ink }} />
        </div>
      );
    case "botanical-sprig":
      return (
        <svg
          viewBox="0 0 120 20"
          className="w-28 h-5 mx-auto mb-7"
          fill="none"
          aria-hidden="true"
          style={{ color: accent }}
        >
          <path d="M8 10H112" stroke="currentColor" strokeWidth="0.75" opacity="0.5" />
          <path d="M60 10C54 4 49 4 46 10C49 16 54 16 60 10Z" stroke="currentColor" strokeWidth="0.9" />
          <path d="M60 10C66 4 71 4 74 10C71 16 66 16 60 10Z" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="60" cy="10" r="1.5" fill="currentColor" />
        </svg>
      );
    case "wax-dot":
      return (
        <div className="flex items-center justify-center gap-3 mb-7" aria-hidden="true">
          <span className="h-px w-12" style={{ backgroundColor: `${accent}70` }} />
          <span
            className="w-3.5 h-3.5 rounded-full ring-2 ring-offset-2"
            style={{
              backgroundColor: accent,
              boxShadow: `0 0 0 1px ${accent}55`,
            }}
          />
          <span className="h-px w-12" style={{ backgroundColor: `${accent}70` }} />
        </div>
      );
    case "postcard-dash":
      return (
        <div className="w-full max-w-[13rem] mx-auto mb-7 border-t border-dashed" style={{ borderColor: accent }} aria-hidden="true" />
      );
    case "wave-dot":
      return (
        <div className="flex items-center justify-center gap-2 mb-7" aria-hidden="true" style={{ color: accent }}>
          <span className="h-px w-9 opacity-60" style={{ backgroundColor: accent }} />
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
          <span className="h-px w-9 opacity-60" style={{ backgroundColor: accent }} />
        </div>
      );
    case "double-corner":
      return (
        <div className="flex items-center justify-center gap-2.5 mb-7" aria-hidden="true">
          <span className="h-px w-10" style={{ backgroundColor: accent }} />
          <span className="w-2 h-2 rotate-45 border" style={{ borderColor: accent }} />
          <span className="h-px w-10" style={{ backgroundColor: accent }} />
        </div>
      );
    case "crop-marks":
      return (
        <div className="flex items-center justify-center gap-2 mb-7 text-[10px] tracking-[0.28em]" aria-hidden="true" style={{ color: accent }}>
          <span>┼</span>
          <span className="h-px w-12" style={{ backgroundColor: `${accent}88` }} />
          <span>┼</span>
        </div>
      );
    case "diamond-rule":
    default:
      return (
        <div className="flex items-center justify-center gap-2.5 mb-7" aria-hidden="true">
          <span className="h-px w-12" style={{ backgroundColor: `${accent}75` }} />
          <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
          <span className="h-px w-12" style={{ backgroundColor: `${accent}75` }} />
        </div>
      );
  }
}

export function GuestExperienceWelcome({
  templateId,
  templateVersion,
  greetingLabel,
  guestName,
  relation,
  personalNote,
}: {
  templateId?: string | null;
  templateVersion?: string | null;
  greetingLabel: string;
  guestName: string;
  relation?: string | null;
  personalNote?: string | null;
}) {
  const theme = resolveGuestExperienceTheme({ templateId, templateVersion });
  const isBoldPoster = theme.welcomeVariant === "poster-ticket";
  const isMagazine = theme.welcomeVariant === "magazine-lead";
  const isCinema = theme.welcomeVariant === "cinema-credits";
  const isArch =
    theme.welcomeVariant === "botanical-arch" ||
    theme.welcomeVariant === "terracotta-warm";
  const isPostcard = theme.welcomeVariant === "postcard-greeting";
  const isDoubleRule =
    theme.welcomeVariant === "heritage-folio" ||
    theme.welcomeVariant === "royal-velvet" ||
    theme.welcomeVariant === "maritime-card" ||
    theme.welcomeVariant === "estate-letter";
  const isCrop = theme.welcomeVariant === "atelier-plaque";
  const isMinimal = theme.welcomeVariant === "minimal-grid";

  const frameBorderStyle = isPostcard
    ? "dashed"
    : isDoubleRule
      ? "double"
      : "solid";

  const frameRadius = isArch
    ? "9999px 9999px 8px 8px"
    : isBoldPoster
      ? "18px"
      : theme.dialogRadius;

  return (
    <motion.section
      data-kn-guest-welcome={theme.welcomeVariant}
      data-kn-template={theme.templateId}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
      className="px-5 pt-20 pb-8 md:pt-28 md:pb-12"
      style={{ fontFamily: theme.fontBody }}
    >
      <div
        className={`relative mx-auto max-w-md px-6 sm:px-8 text-center ${
          isArch ? "pt-12 pb-9" : "py-9 sm:py-11"
        }`}
        style={{
          backgroundColor: theme.surface,
          color: theme.ink,
          borderRadius: frameRadius,
          borderStyle: frameBorderStyle,
          borderWidth: isDoubleRule ? "3px" : theme.borderWidth,
          borderColor: theme.border,
          boxShadow: theme.hardShadow
            ? `6px 6px 0 ${theme.ink}`
            : theme.polarity === "dark"
              ? "0 20px 55px -24px rgba(0,0,0,0.65)"
              : "0 14px 40px -28px rgba(0,0,0,0.2)",
        }}
      >
        {isCrop && (
          <>
            <span className="pointer-events-none absolute -top-1 -left-1 w-3 h-3 border-t border-l" style={{ borderColor: theme.ink }} aria-hidden="true" />
            <span className="pointer-events-none absolute -top-1 -right-1 w-3 h-3 border-t border-r" style={{ borderColor: theme.ink }} aria-hidden="true" />
            <span className="pointer-events-none absolute -bottom-1 -left-1 w-3 h-3 border-b border-l" style={{ borderColor: theme.ink }} aria-hidden="true" />
            <span className="pointer-events-none absolute -bottom-1 -right-1 w-3 h-3 border-b border-r" style={{ borderColor: theme.ink }} aria-hidden="true" />
          </>
        )}

        <p
          className={`mb-4 text-[10px] sm:text-[11px] uppercase ${
            isMagazine || isMinimal || isCinema ? "tracking-[0.28em] font-semibold" : "tracking-[0.24em]"
          }`}
          style={{ color: theme.accent }}
        >
          {isPostcard ? `✈ ${greetingLabel}` : isCinema ? `DIPERSEMBAHKAN UNTUK · ${greetingLabel}` : greetingLabel}
        </p>

        <h1
          className={`mb-2 leading-[1.12] ${
            isMagazine
              ? "uppercase tracking-[0.04em] font-semibold"
              : isBoldPoster
                ? "font-bold tracking-[-0.01em]"
                : isMinimal || isCrop
                  ? "font-medium tracking-[0.02em]"
                  : "capitalize italic"
          }`}
          style={{
            fontFamily: theme.fontNames,
            fontSize: "clamp(1.75rem, 5vw, 2.45rem)",
            color: theme.ink,
          }}
        >
          {guestName}
        </h1>

        {relation ? (
          <p
            className="text-xs italic mb-6"
            style={{ color: theme.inkMuted, fontFamily: theme.fontBody }}
          >
            {relation}
          </p>
        ) : (
          <div className="mb-6" />
        )}

        <WelcomeOrnament
          kind={theme.ornamentKind}
          accent={theme.accent}
          ink={theme.ink}
        />

        {personalNote ? (
          <p
            className={`text-sm sm:text-base leading-relaxed max-w-xs mx-auto ${
              isMagazine || isMinimal
                ? "border-l-2 pl-4 text-left"
                : "italic text-center px-2"
            }`}
            style={{
              fontFamily: isMagazine ? theme.fontBody : theme.fontDisplay,
              color: theme.ink,
              borderColor: theme.accent,
            }}
          >
            {personalNote}
          </p>
        ) : (
          <p
            className="text-sm sm:text-[0.94rem] leading-relaxed max-w-xs mx-auto"
            style={{ color: theme.inkSoft, fontFamily: theme.fontBody }}
          >
            Dengan hormat kami mengundang Bapak/Ibu/Saudara/i untuk hadir
            dan memberikan doa restu pada pernikahan kami.
          </p>
        )}

        <p
          className="mt-6 text-[9px] uppercase tracking-[0.26em]"
          style={{ color: theme.inkMuted }}
          aria-hidden="true"
        >
          {theme.eyebrowLabel}
        </p>
      </div>
    </motion.section>
  );
}
