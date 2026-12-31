"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { brideNickname, groomFirstName } from "@/src/data/couple";
import { themes, themeNames, type ThemeName } from "@/src/data/theme";
import { useTheme } from "@/src/hooks/useTheme";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";
import { useMusic } from "@/src/context/MusicContext";
import {
  useInvitationRuntime,
  type InvitationRenderMode,
} from "@/src/context/InvitationRuntimeContext";
import { buildMediaStyleCss, resolveFontFamilyCss } from "@/src/modules/invitations/styles";
import type { CoverLayoutVariant } from "@/src/modules/invitations/schema";
import { resolveTemplateOpenHint } from "./default-copy";
import { calculateTimeRemaining, isValidIsoDate, type TimeRemaining } from "@/src/lib/countdown";
import { useGuestEvents } from "@/src/hooks/useGuestEvents";
import { resolveFeatureAdapter } from "./feature-adapters";
import { normalizeEventsList } from "./normalization";
import { getErrorMessage } from "@/src/lib/errors";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
import { easeOut, scaleIn } from "@/src/lib/motion";
import { OPEN_PHOTOBOOTH_EVENT, scrollToInvitationTarget } from "@/src/lib/floating-bar";
import {
  ATTENDANCE_OPTIONS,
  initialRSVPForm,
  type EventResponses,
  type RSVPFormData,
} from "@/src/types/rsvp";
import type {
  TemplateCoupleProps,
  TemplateCountdownProps,
  TemplateDigitalGiftMethod,
  TemplateDigitalGiftProps,
  TemplateEventDetailsItem,
  TemplateEventDetailsProps,
  TemplateGalleryProps,
  TemplateGallerySectionItem,
  TemplateOpeningPerson,
  TemplateOpeningProps,
  TemplatePersonProfile,
  TemplateRSVPProps,
  TemplateWishesProps,
} from "./contracts";

function getDisplayName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 2) return fullName;
  return `${parts[0]} ${parts[1]}`;
}

function normalizeParents(parents: string[] | string | undefined): string[] {
  if (Array.isArray(parents)) return parents.filter((p) => Boolean(p?.trim()));
  if (typeof parents === "string") {
    return parents
      .split(/\n|·/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function pickPersonName(person: TemplatePersonProfile, fallback: string): string {
  return (
    person.displayName?.trim() ||
    person.shortName?.trim() ||
    person.name?.trim() ||
    fallback
  );
}

export function shouldUseUnoptimizedImage(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return true;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      return !url.hostname.endsWith(".supabase.co");
    } catch {
      return true;
    }
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("/images/")) {
    return true;
  }
  return false;
}

function resolveShortName(
  person: TemplateOpeningPerson | TemplatePersonProfile
): string | undefined {
  return "shortName" in person && typeof person.shortName === "string"
    ? person.shortName.trim()
    : undefined;
}

function resolveInitial(
  person: TemplateOpeningPerson | TemplatePersonProfile,
  fallback: string
): string {
  const shortName = resolveShortName(person);
  const source =
    person.monogramInitial?.trim() ||
    person.displayName?.trim() ||
    shortName ||
    person.name?.trim() ||
    fallback;
  return source.charAt(0).toUpperCase() || fallback;
}

export function useResolvedOpening(props: TemplateOpeningProps) {
  const runtime = useInvitationRuntime();
  const resolvedRenderMode: InvitationRenderMode =
    props.renderMode ?? runtime.renderMode ?? "published";
  const isEditorMode = resolvedRenderMode === "editor";

  const [isEntering, setIsEntering] = useState(false);
  const { startMusic } = useMusic();
  const reduceMotion = useHydratedReducedMotion();

  const resolvedCover = props.cover
    ? {
        ...props.cover,
        openHint: resolveTemplateOpenHint(runtime.templateId, props.cover.openHint),
      }
    : {
        image: invitation.cover.image,
        label: invitation.cover.label,
        guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
        openHint: resolveTemplateOpenHint(runtime.templateId, undefined),
      };

  const mediaCss = buildMediaStyleCss(resolvedCover.mediaStyle);
  const hasCoupleProps = Boolean(props.bride || props.groom);
  const bride = props.bride ?? invitation.couple.bride;
  const groom = props.groom ?? invitation.couple.groom;
  const monogram = hasCoupleProps
    ? `${resolveInitial(bride, "")}${resolveInitial(groom, "")}`.trim() || "♡"
    : `${resolveInitial(bride, "B")}${resolveInitial(groom, "G")}`;
  const brideShort = resolveShortName(bride);
  const groomShort = resolveShortName(groom);
  const brideHeading = props.bride
    ? props.bride.displayName?.trim() || brideShort || getDisplayName(bride.name) || "Mempelai Wanita"
    : ("displayName" in bride && typeof bride.displayName === "string" ? bride.displayName.trim() : "") ||
      brideShort ||
      getDisplayName(bride.name);
  const groomHeading = props.groom
    ? props.groom.displayName?.trim() || groomShort || getDisplayName(groom.name) || "Mempelai Pria"
    : ("displayName" in groom && typeof groom.displayName === "string" ? groom.displayName.trim() : "") ||
      groomShort ||
      getDisplayName(groom.name);
  const showGuestName = Boolean(
    props.guestName && props.guestName.trim() && props.guestName !== "Tamu"
  );

  const layoutVariant: CoverLayoutVariant = resolvedCover.layoutVariant ?? "asymmetric";
  const showCornerFrame = resolvedCover.showCornerFrame !== false;
  const showFlourish = resolvedCover.showFlourish !== false;
  const showMonogram = resolvedCover.showMonogram !== false;
  const customFontFamily = resolveFontFamilyCss(resolvedCover.fontFamily);
  const customTextColor = resolvedCover.textColor?.trim() || undefined;
  const displayDate = props.displayDate ?? invitation.wedding.displayDate;

  const headingFontStyle: CSSProperties | undefined =
    customFontFamily || customTextColor
      ? {
          ...(customFontFamily ? { fontFamily: customFontFamily } : {}),
          ...(customTextColor ? { color: customTextColor } : {}),
        }
      : undefined;

  const secondaryTextStyle: CSSProperties | undefined = customTextColor
    ? { color: customTextColor }
    : undefined;

  const handleEnter = () => {
    if (isEditorMode) {
      props.onSelectInEditor?.();
      return;
    }
    setIsEntering(true);
    startMusic({ fromOpening: true });
    setTimeout(props.onEnter, reduceMotion ? 400 : 950);
  };

  return {
    resolvedRenderMode,
    isEditorMode,
    isEntering,
    reduceMotion,
    resolvedCover,
    mediaCss,
    monogram,
    brideHeading,
    groomHeading,
    showGuestName,
    layoutVariant,
    showCornerFrame,
    showFlourish,
    showMonogram,
    displayDate,
    headingFontStyle,
    secondaryTextStyle,
    handleEnter,
  };
}

export function useResolvedCouple(props: TemplateCoupleProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const hasBrideProp = props.bride !== undefined;
  const hasGroomProp = props.groom !== undefined;
  const brideSrc: TemplatePersonProfile = props.bride ?? invitation.couple.bride;
  const groomSrc: TemplatePersonProfile = props.groom ?? invitation.couple.groom;
  return {
    renderMode,
    isEditorMode,
    sectionLabel: props.sectionLabel ?? "Couple",
    layoutVariant: props.layoutVariant,
    bride: {
      roleLabel: brideSrc.roleLabel ?? "Mempelai Wanita",
      parentLabel: brideSrc.parentLabel ?? "Putri dari",
      displayName: pickPersonName(brideSrc, hasBrideProp ? "Mempelai Wanita" : invitation.couple.bride.name),
      fullName: hasBrideProp
        ? brideSrc.fullName?.trim() || brideSrc.name?.trim() || ""
        : brideSrc.fullName?.trim() || brideSrc.name || invitation.couple.bride.fullName,
      instagram: brideSrc.socialLinks?.instagram || brideSrc.instagram,
      parents: normalizeParents(brideSrc.parents),
      mediaStyle: brideSrc.mediaStyle,
      mediaCss: buildMediaStyleCss(brideSrc.mediaStyle),
      name: brideSrc.name,
      photo: hasBrideProp ? brideSrc.photo?.trim() || "" : brideSrc.photo || invitation.couple.bride.photo,
      socialLinks: brideSrc.socialLinks,
    },
    groom: {
      roleLabel: groomSrc.roleLabel ?? "Mempelai Pria",
      parentLabel: groomSrc.parentLabel ?? "Putra dari",
      displayName: pickPersonName(groomSrc, hasGroomProp ? "Mempelai Pria" : invitation.couple.groom.name),
      fullName: hasGroomProp
        ? groomSrc.fullName?.trim() || groomSrc.name?.trim() || ""
        : groomSrc.fullName?.trim() || groomSrc.name || invitation.couple.groom.fullName,
      instagram: groomSrc.socialLinks?.instagram || groomSrc.instagram,
      parents: normalizeParents(groomSrc.parents),
      mediaStyle: groomSrc.mediaStyle,
      mediaCss: buildMediaStyleCss(groomSrc.mediaStyle),
      name: groomSrc.name,
      photo: hasGroomProp ? groomSrc.photo?.trim() || "" : groomSrc.photo || invitation.couple.groom.photo,
      socialLinks: groomSrc.socialLinks,
    },
  };
}

export function useResolvedEvents(props: TemplateEventDetailsProps) {
  const { invitationSlug, renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const resolvedCalendarHref =
    props.calendarHref ??
    (invitationSlug ? `/i/${encodeURIComponent(invitationSlug)}/calendar.ics` : undefined);

  const resolvedItems: TemplateEventDetailsItem[] = useMemo(() => {
    return normalizeEventsList(props.items ?? []);
  }, [props.items]);

  return {
    renderMode,
    isEditorMode,
    sectionLabel: props.sectionLabel ?? "Acara",
    layoutVariant: props.layoutVariant,
    resolvedItems,
    enableGuestExtraEvents: (props.enableGuestExtraEvents ?? true) && !isEditorMode,
    resolvedCalendarHref,
  };
}

export function useCountdownTimer(props: TemplateCountdownProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const dateISO = props.dateISO ?? invitation.wedding.date;
  const displayDate = props.displayDate ?? invitation.wedding.displayDate;
  const timezone = props.timezone ?? invitation.wedding.timezone;
  const pastMessage = props.pastMessage?.trim() || "Hari ini hari kami.";

  const [time, setTime] = useState<TimeRemaining | null>(() =>
    isValidIsoDate(dateISO)
      ? null
      : { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false, isUnset: true }
  );

  useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setTime(calculateTimeRemaining(dateISO, timezone));
    }, 0);
    if (isEditorMode) {
      return () => window.clearTimeout(syncTimer);
    }
    const interval = window.setInterval(() => {
      setTime(calculateTimeRemaining(dateISO, timezone));
    }, 1000);
    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(interval);
    };
  }, [dateISO, timezone, isEditorMode]);

  return {
    renderMode,
    isEditorMode,
    displayDate,
    pastMessage,
    time,
  };
}

export function useGalleryLightbox(props: TemplateGalleryProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const gallery: TemplateGallerySectionItem[] = props.items ?? invitation.gallery;
  const [rawSelectedIndex, setRawSelectedIndex] = useState<number | null>(null);
  const selectedIndex = isEditorMode ? null : rawSelectedIndex;

  const setSelectedIndex = useCallback(
    (index: number | null) => {
      if (isEditorMode && index !== null) return;
      setRawSelectedIndex(index);
    },
    [isEditorMode]
  );

  const handlePrevious = useCallback(() => {
    setRawSelectedIndex((current) => {
      if (current === null || gallery.length === 0) return null;
      return current === 0 ? gallery.length - 1 : current - 1;
    });
  }, [gallery.length]);

  const handleNext = useCallback(() => {
    setRawSelectedIndex((current) => {
      if (current === null || gallery.length === 0) return null;
      return current === gallery.length - 1 ? 0 : current + 1;
    });
  }, [gallery.length]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setRawSelectedIndex(null);
      if (e.key === "ArrowLeft") handlePrevious();
      if (e.key === "ArrowRight") handleNext();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedIndex, handlePrevious, handleNext]);

  return {
    renderMode,
    isEditorMode,
    sectionLabel: props.sectionLabel ?? "Galeri",
    layoutVariant: props.layoutVariant,
    gallery,
    selectedIndex,
    setSelectedIndex,
    handlePrevious,
    handleNext,
  };
}

export function resolveGalleryAspectClass(
  aspect: TemplateGallerySectionItem["aspect"],
  defaultAspectClass: string
): string {
  if (aspect === "landscape" || aspect === "wide") return "aspect-[3/2]";
  if (aspect === "square") return "aspect-square";
  if (aspect === "portrait" || aspect === "tall") return "aspect-[3/4]";
  return defaultAspectClass;
}

const emptySubscribe = () => () => {};

export function TemplateGalleryLightbox({
  gallery,
  selectedIndex,
  onClose,
  onPrev,
  onNext,
}: {
  gallery: TemplateGallerySectionItem[];
  selectedIndex: number | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const runtime = useInvitationRuntime();
  const guestTheme = resolveGuestExperienceTheme({
    templateId: runtime.templateId,
    templateVersion: runtime.templateVersion,
  });
  const touchStartX = useRef<number | null>(null);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) return null;

  const isPoster = guestTheme.compositionKind === "poster-ticket";
  const isPostcard = guestTheme.compositionKind === "riviera-postcard";
  const isCinema = guestTheme.compositionKind === "cinema-35mm";
  const isDouble =
    guestTheme.compositionKind === "heritage-ceremonial" ||
    guestTheme.compositionKind === "velvet-crest" ||
    guestTheme.compositionKind === "maritime-double" ||
    guestTheme.compositionKind === "estate-linen";
  const isCrop = guestTheme.compositionKind === "proof-crop";
  const activeItem = selectedIndex !== null ? gallery[selectedIndex] : undefined;

  return createPortal(
    <AnimatePresence>
      {selectedIndex !== null && activeItem?.src?.trim() && (
        <motion.div
          data-kn-gallery-lightbox={guestTheme.templateId}
          data-kn-polarity={guestTheme.polarity}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          style={{
            ...guestTheme.portalCssVars,
            backgroundColor: guestTheme.overlayBg,
            color: guestTheme.overlayInk,
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-3 pt-[max(4rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:p-10"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto galeri"
        >
          {/* Template-aware top bar eyebrow + close button */}
          <div className="fixed top-[max(0.75rem,env(safe-area-inset-top))] inset-x-[max(0.75rem,env(safe-area-inset-right))] z-[101] flex items-center justify-between gap-3 pointer-events-none">
            <span
              className="text-[10px] uppercase tracking-[0.26em] font-medium px-2.5 py-1 pointer-events-auto"
              style={{
                color: guestTheme.accent,
                backgroundColor: guestTheme.overlayControlBg,
                border: `1px solid ${guestTheme.overlayControlBorder}`,
                borderRadius: guestTheme.badgeRadius,
              }}
            >
              {guestTheme.eyebrowLabel}
            </span>
            <button
              type="button"
              onClick={onClose}
              style={{
                backgroundColor: guestTheme.overlayControlBg,
                color: guestTheme.overlayInk,
                borderColor: guestTheme.overlayControlBorder,
                borderWidth: guestTheme.borderWidth,
                borderRadius: guestTheme.controlRadius,
                boxShadow: isPoster ? `3px 3px 0 ${guestTheme.ink}` : undefined,
              }}
              className="pointer-events-auto min-h-[44px] min-w-[44px] inline-flex items-center justify-center border transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2"
              aria-label="Tutup galeri"
            >
              <X size={20} strokeWidth={1.6} />
            </button>
          </div>

          <motion.div
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={scaleIn}
            transition={easeOut}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) > 48) {
                if (delta > 0) onPrev();
                else onNext();
              }
            }}
            className="relative w-full max-w-4xl"
          >
            <div
              className="relative p-2 sm:p-3"
              style={{
                backgroundColor: guestTheme.surface,
                borderColor: guestTheme.border,
                borderStyle: isPostcard ? "dashed" : isDouble ? "double" : "solid",
                borderWidth: isDouble ? "3px" : guestTheme.borderWidth,
                borderRadius: guestTheme.dialogRadius,
                boxShadow: isPoster
                  ? `7px 7px 0 ${guestTheme.ink}`
                  : guestTheme.polarity === "dark"
                    ? "0 24px 68px -20px rgba(0,0,0,0.8)"
                    : "0 18px 50px -24px rgba(0,0,0,0.22)",
              }}
            >
              {isCrop && (
                <>
                  <span className="pointer-events-none absolute -top-1.5 -left-1.5 w-3.5 h-3.5 border-t border-l" style={{ borderColor: guestTheme.ink }} aria-hidden="true" />
                  <span className="pointer-events-none absolute -top-1.5 -right-1.5 w-3.5 h-3.5 border-t border-r" style={{ borderColor: guestTheme.ink }} aria-hidden="true" />
                  <span className="pointer-events-none absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 border-b border-l" style={{ borderColor: guestTheme.ink }} aria-hidden="true" />
                  <span className="pointer-events-none absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 border-b border-r" style={{ borderColor: guestTheme.ink }} aria-hidden="true" />
                </>
              )}
              <div className="relative w-full aspect-[4/5] md:aspect-[3/2] max-h-[62vh] sm:max-h-[68vh] bg-transparent overflow-hidden">
                <Image
                  src={activeItem.src}
                  alt={activeItem.alt || "Foto galeri"}
                  fill
                  unoptimized={shouldUseUnoptimizedImage(activeItem.src)}
                  style={buildMediaStyleCss(activeItem.mediaStyle).imgStyle}
                  className="object-contain"
                  sizes="90vw"
                  priority
                />
              </div>
              {activeItem.alt && activeItem.alt.trim() !== "" && (
                <p
                  className="mt-2.5 text-center text-xs sm:text-[13px] truncate px-2"
                  style={{
                    color: guestTheme.inkSoft,
                    fontFamily: isCinema || guestTheme.compositionKind === "magazine-masthead"
                      ? guestTheme.fontBody
                      : guestTheme.fontDisplay,
                  }}
                >
                  {activeItem.alt}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between mt-4 md:mt-5 gap-2 sm:gap-4">
              <button
                type="button"
                onClick={onPrev}
                style={{
                  backgroundColor: guestTheme.overlayControlBg,
                  color: guestTheme.overlayInk,
                  borderColor: guestTheme.overlayControlBorder,
                  borderWidth: guestTheme.borderWidth,
                  borderRadius: guestTheme.controlRadius,
                  boxShadow: isPoster ? `3px 3px 0 ${guestTheme.ink}` : undefined,
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 border text-[11px] uppercase tracking-[0.18em] transition-opacity hover:opacity-80"
              >
                <ChevronLeft size={16} strokeWidth={1.6} />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>
              <span
                className="text-[11px] uppercase tracking-[0.24em] tabular-nums font-medium"
                style={{ color: guestTheme.overlayInkMuted }}
              >
                {isCinema ? "FRAME " : ""}
                {String(selectedIndex + 1).padStart(2, "0")} /{" "}
                {String(gallery.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={onNext}
                style={{
                  backgroundColor: guestTheme.overlayControlBg,
                  color: guestTheme.overlayInk,
                  borderColor: guestTheme.overlayControlBorder,
                  borderWidth: guestTheme.borderWidth,
                  borderRadius: guestTheme.controlRadius,
                  boxShadow: isPoster ? `3px 3px 0 ${guestTheme.ink}` : undefined,
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 border text-[11px] uppercase tracking-[0.18em] transition-opacity hover:opacity-80"
              >
                <span className="hidden sm:inline">Berikutnya</span>
                <ChevronRight size={16} strokeWidth={1.6} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function TemplateGalleryCarousel({
  gallery,
  onOpenLightbox,
  wrapperClassName = "max-w-4xl mx-auto space-y-4",
  frameClassName = "border border-[var(--border-subtle)]",
  imageClassName = "object-cover object-top",
  arrowClassName = "bg-[var(--bg-elevated)]/92 border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]",
  thumbClassName = "",
  activeThumbClassName = "border-[var(--accent)] ring-1 ring-[var(--accent)] opacity-100",
  inactiveThumbClassName = "border-[var(--border)] opacity-60 hover:opacity-100",
  counterClassName = "eyebrow tabular-nums shrink-0",
  frameRole,
  captionRole,
}: {
  gallery: TemplateGallerySectionItem[];
  onOpenLightbox: (index: number) => void;
  wrapperClassName?: string;
  frameClassName?: string;
  imageClassName?: string;
  arrowClassName?: string;
  thumbClassName?: string;
  activeThumbClassName?: string;
  inactiveThumbClassName?: string;
  counterClassName?: string;
  frameRole?: string;
  captionRole?: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = gallery.length > 0 ? Math.min(activeIndex, gallery.length - 1) : 0;
  const activePhoto = gallery[safeIndex];
  if (!activePhoto) return null;

  const mediaCss = buildMediaStyleCss(activePhoto.mediaStyle);
  const activeSrc = activePhoto.src?.trim() || "";
  const unoptimized = shouldUseUnoptimizedImage(activeSrc);
  const activeBlur = !unoptimized && activeSrc ? getBlurDataURL(activeSrc) : undefined;

  return (
    <div data-kn-gallery-layout="carousel" className={wrapperClassName}>
      <div className="relative">
        <button
          type="button"
          data-kn-role={frameRole}
          disabled={!activeSrc}
          onClick={() => activeSrc && onOpenLightbox(safeIndex)}
          aria-label={`Buka ${activePhoto.alt || "foto galeri"}`}
          className={`relative block w-full overflow-hidden bg-[var(--muted)] cursor-pointer ${frameClassName} ${
            mediaCss.hasAspectOverride ? "" : "aspect-[4/3] md:aspect-[16/10]"
          }`}
          style={mediaCss.containerStyle}
        >
          {activeSrc ? (
            <Image
              src={activeSrc}
              alt={activePhoto.alt || "Foto galeri"}
              fill
              unoptimized={unoptimized}
              className={imageClassName}
              style={mediaCss.imgStyle}
              sizes="(max-width: 768px) 100vw, 80vw"
              placeholder={activeBlur ? "blur" : "empty"}
              blurDataURL={activeBlur}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
              <span className="font-body text-xs text-[var(--text-tertiary)]">
                Foto belum diunggah
              </span>
            </div>
          )}
        </button>

        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev <= 0 ? gallery.length - 1 : prev - 1))
              }
              aria-label="Slide foto sebelumnya"
              className={`absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center transition-colors touch-manipulation ${arrowClassName}`}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev >= gallery.length - 1 ? 0 : prev + 1))
              }
              aria-label="Slide foto berikutnya"
              className={`absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center transition-colors touch-manipulation ${arrowClassName}`}
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {gallery.map((photo, idx) => {
              const thumbSrc = photo.src?.trim() || "";
              return (
                <button
                  key={`${String(photo.id)}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Pilih foto ${idx + 1}`}
                  aria-current={idx === safeIndex}
                  className={`relative h-12 w-14 shrink-0 overflow-hidden border transition-all bg-[var(--muted)] touch-manipulation ${thumbClassName} ${
                    idx === safeIndex ? activeThumbClassName : inactiveThumbClassName
                  }`}
                >
                  {thumbSrc ? (
                    <Image
                      src={thumbSrc}
                      alt={photo.alt || "Foto galeri"}
                      fill
                      unoptimized={shouldUseUnoptimizedImage(thumbSrc)}
                      className="object-cover"
                      sizes="60px"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[9px] text-[var(--text-tertiary)]">
                      {idx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <span data-kn-role={captionRole} className={counterClassName}>
            {safeIndex + 1} / {gallery.length}
          </span>
        </div>
      )}
    </div>
  );
}

interface RsvpFormErrors {
  name?: string;
  attendance?: string;
  guestCount?: string;
}

export function useRsvpController(props: TemplateRSVPProps) {
  const {
    invitationSlug,
    isPreview,
    renderMode = "published",
    capabilities,
  } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const rsvpCapability = capabilities?.rsvp;
  const rsvpAvailable = !rsvpCapability || (rsvpCapability.visible && rsvpCapability.runtimeAvailable);
  const adapter = useMemo(
    () => resolveFeatureAdapter({ renderMode, isPreview }),
    [renderMode, isPreview]
  );
  const effectiveExtraEventsEnabled = (props.enableGuestExtraEvents ?? true) && !isEditorMode;
  const { slug, extraEvents } = useGuestEvents();
  const activeExtraEvents = effectiveExtraEventsEnabled ? extraEvents : [];
  const rsvpEvents = activeExtraEvents.filter((e) => e.rsvp);

  const [formData, setFormData] = useState<RSVPFormData>({
    ...initialRSVPForm,
    name: props.guestName ?? "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<RsvpFormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validateForm = () => {
    const newErrors: RsvpFormErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = "Nama harus diisi";
    }
    if (!formData.attendance) {
      newErrors.attendance = "Pilih status kehadiran";
    }
    if (
      formData.attendance === "attending" &&
      (!formData.guestCount || parseInt(formData.guestCount, 10) < 1)
    ) {
      newErrors.guestCount = "Jumlah tamu tidak valid";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFieldChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const setField = useCallback((name: keyof RSVPFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }, []);

  const setMainAttendance = (next: RSVPFormData["attendance"]) => {
    setFormData((prev) => ({ ...prev, attendance: next }));
    setErrors((prev) => ({ ...prev, attendance: undefined }));
  };

  const setExtraEventAttendance = (eventId: string, next: EventResponses[string] | null) => {
    setFormData((prev) => {
      const eventResponses = { ...prev.eventResponses };
      if (next) eventResponses[eventId] = next;
      else delete eventResponses[eventId];
      return { ...prev, eventResponses };
    });
  };

  const setGuestCount = (count: string) => {
    setFormData((prev) => ({ ...prev, guestCount: count }));
    setErrors((prev) => ({ ...prev, guestCount: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isEditorMode || isLoading || !rsvpAvailable) return;
    if (!validateForm()) return;

    setIsLoading(true);
    setSubmitError(null);

    try {
      const visibleIds = new Set(rsvpEvents.map((ev) => ev.id));
      const eventResponses = Object.fromEntries(
        Object.entries(formData.eventResponses).filter(([id]) => visibleIds.has(id))
      );
      const outcome = await adapter.submitRsvp({
        formData: { ...formData, eventResponses },
        guestSlug: slug,
        invitationSlug: invitationSlug ?? "",
      });
      if (!outcome.ok) {
        setSubmitError(outcome.message);
        return;
      }
      setSubmitted(true);
      setTimeout(() => {
        setFormData(initialRSVPForm);
        setSubmitted(false);
      }, 6000);
    } catch (error) {
      console.error("Error submitting RSVP:", error);
      setSubmitError(getErrorMessage(error, "Gagal menyimpan konfirmasi. Silakan coba lagi."));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    renderMode,
    isEditorMode,
    isPreview,
    sectionLabel: props.sectionLabel ?? "Konfirmasi",
    subtitle: props.subtitle ?? invitation.rsvp.deadlineNote,
    mainEventTitle:
      props.mainEventTitle !== undefined
        ? props.mainEventTitle.trim() || "Acara Utama"
        : "Akad Nikah & Resepsi",
    mainEventDateISO: props.mainEventDateISO ?? invitation.wedding.date,
    mainEventDayName: props.mainEventDayName ?? invitation.events.akad.dayName,
    attendanceOptions: ATTENDANCE_OPTIONS,
    rsvpEvents,
    formData,
    submitted,
    errors,
    isLoading,
    submitError,
    handleFieldChange,
    setField,
    setMainAttendance,
    setExtraEventAttendance,
    setGuestCount,
    handleSubmit,
  };
}

export interface WishRecord {
  id: number;
  name: string;
  message: string;
  date: string;
  isPinned: boolean;
}

export const WISH_NAME_MAX = 60;
export const WISH_MESSAGE_MAX = 300;

export function formatWishDate(date: string) {
  return new Date(date).toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function useWishesController(props: TemplateWishesProps) {
  const {
    invitationSlug,
    isPreview,
    renderMode = "published",
    capabilities,
  } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const wishesCapability = capabilities?.wishes;
  const wishesUnavailableByCapability = Boolean(
    wishesCapability && (!wishesCapability.visible || !wishesCapability.runtimeAvailable)
  );
  const adapter = useMemo(
    () => resolveFeatureAdapter({ renderMode, isPreview }),
    [renderMode, isPreview]
  );
  const [wishes, setWishes] = useState<WishRecord[]>([]);
  const [newWish, setNewWish] = useState("");
  const [newName, setNewName] = useState(props.guestName ?? "");
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(
    !isPreview && !isEditorMode && !wishesUnavailableByCapability
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  // Never expose stale published wishes when switching into editor or preview mode.
  const activeWishes =
    adapter.isPreview || adapter.isEditor || wishesUnavailableByCapability ? [] : wishes;
  const pinnedWishes = activeWishes.filter((w) => w.isPinned);
  const regularWishes = activeWishes.filter((w) => !w.isPinned);
  const effectiveIsFetching =
    !isPreview && !isEditorMode && !wishesUnavailableByCapability && isFetching;

  useEffect(() => {
    if (adapter.isPreview || adapter.isEditor || wishesUnavailableByCapability) return;
    let cancelled = false;
    const loadWishes = async () => {
      try {
        setIsFetching(true);
        const result = await adapter.loadWishes(invitationSlug);
        if (cancelled) return;
        if (result.status === "unavailable") {
          setUnavailable(true);
        } else if (result.status === "not_found") {
          setWishes([]);
        } else if (result.status === "ok") {
          setWishes(result.data);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Error loading wishes:", error);
        }
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    };
    void loadWishes();
    return () => {
      cancelled = true;
    };
  }, [adapter, invitationSlug, wishesUnavailableByCapability]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isEditorMode || wishesUnavailableByCapability) return;
    if (!newName.trim() || !newWish.trim() || isLoading) return;

    setIsLoading(true);
    setSubmitError(null);
    try {
      const outcome = await adapter.submitWish({
        name: newName,
        message: newWish,
        invitationSlug,
      });
      if (!outcome.ok) {
        setSubmitError(outcome.message);
        return;
      }
      const refreshed = await adapter.loadWishes(invitationSlug);
      if (refreshed.status === "ok") setWishes(refreshed.data);
      setNewWish("");
      setNewName("");
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 4000);
    } catch (error) {
      console.error("Error saving wish:", error);
      setSubmitError(getErrorMessage(error, "Gagal menyimpan ucapan. Silakan coba lagi."));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    renderMode,
    isEditorMode,
    isPreview,
    sectionLabel: props.sectionLabel ?? "Ucapan",
    wishes: activeWishes,
    pinnedWishes,
    regularWishes,
    newWish,
    setNewWish,
    newName,
    setNewName,
    isLoading,
    effectiveIsFetching,
    submitError,
    submitted,
    unavailable: unavailable || wishesUnavailableByCapability,
    handleSubmit,
  };
}

export function useAutoScrollingWishTrack(externalRef?: RefObject<HTMLDivElement | null>) {
  const { renderMode = "published" } = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  const isEditorMode = renderMode === "editor";
  const internalRef = useRef<HTMLDivElement>(null);
  const scrollerRef = externalRef ?? internalRef;
  const pauseAutoSlideRef = useRef(false);

  useEffect(() => {
    if (isEditorMode || reduceMotion) return;
    let animationFrame: number;
    let previousTime = performance.now();

    const animate = (time: number) => {
      const el = scrollerRef.current;
      const elapsed = time - previousTime;
      previousTime = time;
      if (el && !pauseAutoSlideRef.current) {
        const track = el.firstElementChild;
        const secondSet = track?.children[1] as HTMLElement | undefined;
        const loopWidth = secondSet?.offsetLeft ?? 0;
        el.scrollLeft += elapsed * 0.025;
        if (loopWidth > 0 && el.scrollLeft >= loopWidth) {
          el.scrollLeft -= loopWidth;
        }
      }
      animationFrame = window.requestAnimationFrame(animate);
    };

    animationFrame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [scrollerRef, isEditorMode, reduceMotion]);

  const scrollByCard = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-scroll-card]");
    const step = card ? card.offsetWidth + 16 : el.clientWidth * 0.8;
    const track = el.firstElementChild;
    const secondSet = track?.children[1] as HTMLElement | undefined;
    const loopWidth = secondSet?.offsetLeft ?? 0;

    if (loopWidth === 0) {
      el.scrollBy({ left: step * direction, behavior: "smooth" });
      return;
    }

    let target = el.scrollLeft + step * direction;
    if (target >= loopWidth) target -= loopWidth;
    if (target < 0) target += loopWidth;
    el.scrollTo({ left: target, behavior: "smooth" });
  };

  return {
    scrollerRef,
    pause: () => {
      pauseAutoSlideRef.current = true;
    },
    resume: () => {
      pauseAutoSlideRef.current = false;
    },
    scrollByCard,
  };
}

export function useDigitalGiftController(props: TemplateDigitalGiftProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const allMethods: TemplateDigitalGiftMethod[] = props.methods ?? invitation.gift.methods;
  const owners: { id: "bride" | "groom"; name: string }[] = [
    {
      id: "bride",
      name:
        props.brideLabel !== undefined
          ? props.brideLabel.trim() || "Mempelai Wanita"
          : brideNickname,
    },
    {
      id: "groom",
      name:
        props.groomLabel !== undefined
          ? props.groomLabel.trim() || "Mempelai Pria"
          : groomFirstName,
    },
  ];

  const initialOwner: "bride" | "groom" = allMethods.some((m) => m.owner === "bride")
    ? "bride"
    : allMethods.some((m) => m.owner === "groom")
      ? "groom"
      : "bride";

  const [isRevealed, setIsRevealed] = useState(isEditorMode);
  const [selectedOwner, setSelectedOwner] = useState<"bride" | "groom" | null>(null);
  const activeOwner = selectedOwner ?? initialOwner;
  const setActiveOwner = useCallback((next: "bride" | "groom") => {
    setSelectedOwner(next);
  }, []);
  const [copied, setCopied] = useState<"bank" | "ewallet" | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyIdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (copyIdTimerRef.current) clearTimeout(copyIdTimerRef.current);
    };
  }, []);

  const methods = useMemo(
    () => allMethods.filter((m) => m.owner === activeOwner),
    [allMethods, activeOwner]
  );

  const bank = methods.find((m) => m.type === "bank");
  const ewallet = methods.find((m) => m.type === "ewallet");
  const ewalletLabels = methods
    .filter((m) => m.type === "ewallet")
    .map((m) => m.label)
    .join(" · ");

  const handleCopy = async (value: string, key: "bank" | "ewallet") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(null), 2500);
    } catch {
      setCopied(null);
    }
  };

  const copyValue = async (value: string, id: string) => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedId(id);
      if (copyIdTimerRef.current) clearTimeout(copyIdTimerRef.current);
      copyIdTimerRef.current = setTimeout(
        () => setCopiedId((curr) => (curr === id ? null : curr)),
        2200
      );
    } catch {
      setCopiedId(null);
    }
  };

  return {
    renderMode,
    isEditorMode,
    sectionLabel: props.sectionLabel ?? "Tanda Kasih",
    note: props.note ?? invitation.gift.note,
    revealedSubtitle:
      props.revealedSubtitle !== undefined
        ? props.revealedSubtitle.trim() || "Informasi rekening & tanda kasih."
        : "Jika berkenan memberikan tanda kasih, berikut rekening kami.",
    owners,
    isRevealed,
    setIsRevealed,
    activeOwner,
    setActiveOwner,
    copied,
    setCopied,
    copiedId,
    setCopiedId,
    bank,
    ewallet,
    ewalletLabels,
    ownerMethods: methods,
    allMethods,
    handleCopy,
    copyValue,
  };
}

export function useTemplateThemeControls() {
  const { currentTheme, setTheme, palette } = useTheme();
  return {
    currentTheme,
    setTheme: (next: ThemeName) => setTheme(next),
    palette,
    themeNames,
    themes,
  };
}

export function triggerPhotoBoothModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT));
  }
}

export function useMusicWidgetAudioProgress() {
  const music = useMusic();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = music.audioRef.current;
    if (!audio || !music.hasAudio) return;

    const syncTime = () => {
      setCurrentTime(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };

    syncTime();
    audio.addEventListener("timeupdate", syncTime);
    audio.addEventListener("loadedmetadata", syncTime);
    return () => {
      audio.removeEventListener("timeupdate", syncTime);
      audio.removeEventListener("loadedmetadata", syncTime);
    };
  }, [music.audioRef, music.hasAudio]);

  return { ...music, currentTime, duration };
}

export function scrollToGameSection(
  eventOrAnchor?: { currentTarget?: Element | null } | Element | null
) {
  const anchorEl =
    eventOrAnchor && "currentTarget" in eventOrAnchor
      ? eventOrAnchor.currentTarget ?? null
      : eventOrAnchor instanceof Element
        ? eventOrAnchor
        : null;
  scrollToInvitationTarget("game", anchorEl, {
    center: true,
    pauseAutoScroll: true,
  });
}
