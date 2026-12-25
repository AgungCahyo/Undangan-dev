"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  ChevronDown,
  ExternalLink,
  Gamepad2,
  Heart,
  Home,
  Images,
  LayoutGrid,
  Menu,
  MessageSquareHeart,
  Music,
  Pause,
  Play,
  Quote,
  Sparkles,
  Timer,
  Users,
  Volume2,
  VolumeX,
  X,
  CalendarDays,
  BookOpen,
  Gift,
  ClipboardCheck,
} from "lucide-react";
import { useMusic } from "@/src/context/MusicContext";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import {
  OPEN_PHOTOBOOTH_EVENT,
  prefersReducedMotion,
  resolveScrollContainer,
  scrollToInvitationTarget,
  SECTION_TYPE_NAV_LABEL,
  SECTION_TYPE_TARGET_ID,
} from "@/src/lib/floating-bar";
import type { TemplateFloatingBarNavSection } from "./contracts";

export interface FloatingBarDrawerTheme {
  /** Surface background of popover panel. */
  panelBg: string;
  /** Primary text color inside popover panel. */
  panelText: string;
  /** Secondary / muted label color inside popover panel. */
  panelMuted: string;
  /** Border CSS color. */
  borderColor: string;
  /** Accent CSS color for active indicator, sliders, and icons. */
  accentColor: string;
  /** Text color placed directly on `accentColor` background. */
  onAccentColor?: string;
  /** Border radius CSS string (e.g. "0px", "4px", "16px", "9999px"). */
  radius?: string;
  /** Optional custom box-shadow (e.g. offset shadow for The Celebration). */
  shadow?: string;
  /** Optional label font-family CSS string. */
  labelFont?: string;
}

const DEFAULT_FALLBACK_SECTIONS: TemplateFloatingBarNavSection[] = [
  { id: "cover", type: "cover", label: "Sampul", targetId: "top" },
  { id: "couple", type: "couple", label: "Mempelai", targetId: "couple" },
  { id: "events", type: "events", label: "Acara", targetId: "events" },
  { id: "gallery", type: "gallery", label: "Galeri", targetId: "gallery" },
  { id: "rsvp", type: "rsvp", label: "RSVP", targetId: "rsvp" },
  { id: "wishes", type: "wishes", label: "Ucapan", targetId: "wishes" },
  { id: "digital_gift", type: "digital_gift", label: "Hadiah", targetId: "gift" },
  { id: "catch_the_love", type: "catch_the_love", label: "Game", targetId: "game" },
];

function getSectionIcon(type: TemplateFloatingBarNavSection["type"]) {
  switch (type) {
    case "cover":
      return Home;
    case "couple":
      return Users;
    case "quote":
      return Quote;
    case "countdown":
      return Timer;
    case "events":
      return CalendarDays;
    case "story":
      return BookOpen;
    case "gallery":
      return Images;
    case "rsvp":
      return ClipboardCheck;
    case "wishes":
      return MessageSquareHeart;
    case "catch_the_love":
      return Gamepad2;
    case "digital_gift":
      return Gift;
    case "closing":
      return Heart;
    default:
      return Sparkles;
  }
}

export interface UseFloatingBarControllerOptions {
  sections?: TemplateFloatingBarNavSection[];
  photoWallHref?: string | null;
  showPhotoWall?: boolean;
  showGameButton?: boolean;
  showPhotoBooth?: boolean;
  showMusicButton?: boolean;
}

/**
 * Shared behavioral controller for every template's FloatingBar.
 * Handles dynamic section navigation, container-aware IntersectionObserver tracking,
 * music state & live volume control, Escape/outside close, reduced motion, and cleanup.
 */
export function useFloatingBarController(options: UseFloatingBarControllerOptions = {}) {
  const runtime = useInvitationRuntime();
  const music = useMusic();
  const wrapRef = useRef<HTMLDivElement>(null);
  const lastNonZeroVolumeRef = useRef(music.volume > 0 ? music.volume : 0.75);

  const [navOpen, setNavOpen] = useState(false);
  const [activeTargetId, setActiveTargetId] = useState<string>("top");
  const [photoWallPreviewNote, setPhotoWallPreviewNote] = useState(false);

  const isEditorMode = runtime.renderMode === "editor";
  const isPreview = runtime.isPreview;

  useEffect(() => {
    if (music.volume > 0) {
      lastNonZeroVolumeRef.current = music.volume;
    }
  }, [music.volume]);

  const navItems = useMemo<TemplateFloatingBarNavSection[]>(() => {
    const raw =
      options.sections && options.sections.length > 0
        ? options.sections
        : DEFAULT_FALLBACK_SECTIONS;
    const seen = new Set<string>();
    const items: TemplateFloatingBarNavSection[] = [];

    if (!raw.some((s) => s.targetId === "top")) {
      items.push({
        id: "cover",
        type: "cover",
        label: SECTION_TYPE_NAV_LABEL.cover,
        targetId: "top",
      });
      seen.add("top");
    }

    for (const item of raw) {
      const targetId = item.targetId || SECTION_TYPE_TARGET_ID[item.type] || item.id;
      if (!targetId || seen.has(targetId)) continue;
      if (item.type === "image_break") continue;
      if (options.showGameButton === false && item.type === "catch_the_love") continue;
      seen.add(targetId);
      items.push({
        id: item.id,
        type: item.type,
        label: item.label || SECTION_TYPE_NAV_LABEL[item.type] || item.id,
        targetId,
      });
    }

    return items;
  }, [options.sections, options.showGameButton]);

  useEffect(() => {
    if (isEditorMode || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return;
    }

    const scrollRoot = resolveScrollContainer(wrapRef.current);
    const ratios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const id = el.id;
          if (!id) continue;
          ratios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }

        const scrollTop = scrollRoot ? scrollRoot.scrollTop : window.scrollY;
        if (scrollTop < 120) {
          setActiveTargetId("top");
          return;
        }

        let bestId = "";
        let bestRatio = 0;
        for (const [id, ratio] of ratios.entries()) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId && bestRatio > 0.05) {
          setActiveTargetId(bestId);
        }
      },
      {
        root: scrollRoot,
        rootMargin: "-15% 0px -45% 0px",
        threshold: [0, 0.15, 0.35, 0.6, 0.85],
      }
    );

    for (const item of navItems) {
      if (item.targetId === "top") continue;
      const scopeRoot: ParentNode = scrollRoot ?? document;
      const el =
        scopeRoot.querySelector<HTMLElement>(`#${CSS.escape(item.targetId)}`) ??
        document.getElementById(item.targetId);
      if (el) {
        observer.observe(el);
      }
    }

    const onScrollTopCheck = () => {
      const top = scrollRoot ? scrollRoot.scrollTop : window.scrollY;
      if (top < 120) {
        setActiveTargetId("top");
      }
    };
    const scrollHost: EventTarget = scrollRoot ?? window;
    scrollHost.addEventListener("scroll", onScrollTopCheck, { passive: true });

    return () => {
      observer.disconnect();
      scrollHost.removeEventListener("scroll", onScrollTopCheck);
    };
  }, [navItems, isEditorMode]);

  useEffect(() => {
    if (!navOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setNavOpen(false);
        setPhotoWallPreviewNote(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNavOpen(false);
        setPhotoWallPreviewNote(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [navOpen]);

  const navigateTo = useCallback(
    (targetId: string, opts?: { center?: boolean }) => {
      if (isEditorMode) return;
      setActiveTargetId(targetId);
      setNavOpen(false);
      setPhotoWallPreviewNote(false);
      scrollToInvitationTarget(targetId, wrapRef.current, {
        center: opts?.center ?? targetId === "game",
        pauseAutoScroll: true,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    },
    [isEditorMode]
  );

  const toggleMute = useCallback(() => {
    if (music.volume > 0) {
      lastNonZeroVolumeRef.current = music.volume;
      music.setLiveVolume(0);
    } else {
      music.setLiveVolume(lastNonZeroVolumeRef.current > 0 ? lastNonZeroVolumeRef.current : 0.75);
    }
  }, [music]);

  const openPhotoBooth = useCallback(() => {
    if (isEditorMode) return;
    setNavOpen(false);
    window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT));
  }, [isEditorMode]);

  return {
    wrapRef,
    navOpen,
    setNavOpen,
    toggleNav: () => {
      setPhotoWallPreviewNote(false);
      setNavOpen((prev) => !prev);
    },
    closeNav: () => {
      setNavOpen(false);
      setPhotoWallPreviewNote(false);
    },
    navItems,
    activeTargetId,
    navigateTo,
    openPhotoBooth,
    music,
    toggleMute,
    isEditorMode,
    isPreview,
    photoWallPreviewNote,
    setPhotoWallPreviewNote,
  };
}

export interface FloatingBarNavButtonProps {
  sections?: TemplateFloatingBarNavSection[];
  photoWallHref?: string | null;
  showPhotoWall?: boolean;
  showGameButton?: boolean;
  showPhotoBooth?: boolean;
  showMusicButton?: boolean;
  theme: FloatingBarDrawerTheme;
  triggerClassName?: string;
  triggerLabel?: string;
  iconVariant?: "menu" | "grid";
  labelClassName?: string;
  showActiveDot?: boolean;
}

/**
 * Theme-adaptive navigation, music volume/state, and PhotoWall drawer button
 * embedded inside each template's unique FloatingBar silhouette.
 */
export function FloatingBarNavButton({
  sections,
  photoWallHref,
  showPhotoWall = false,
  showGameButton = true,
  showPhotoBooth = false,
  showMusicButton = true,
  theme,
  triggerClassName,
  triggerLabel,
  iconVariant = "menu",
  labelClassName = "",
  showActiveDot = true,
}: FloatingBarNavButtonProps) {
  const {
    wrapRef,
    navOpen,
    toggleNav,
    closeNav,
    navItems,
    activeTargetId,
    navigateTo,
    openPhotoBooth,
    music,
    toggleMute,
    isPreview,
    photoWallPreviewNote,
    setPhotoWallPreviewNote,
  } = useFloatingBarController({
    sections,
    photoWallHref,
    showPhotoWall,
    showGameButton,
    showPhotoBooth,
    showMusicButton,
  });

  const activeItem = navItems.find((i) => i.targetId === activeTargetId);
  const TriggerIcon = navOpen ? X : iconVariant === "grid" ? LayoutGrid : Menu;
  const radius = theme.radius ?? "0px";
  const onAccent = theme.onAccentColor ?? theme.panelBg;

  const showMusicControls =
    music.hasAudio && (showMusicButton || music.isPlaying || isPreview);
  const hasPhotoWallAction = Boolean(showPhotoWall || photoWallHref);

  return (
    <div ref={wrapRef} className="flex items-center shrink-0">
      <button
        type="button"
        onClick={toggleNav}
        aria-label={navOpen ? "Tutup menu navigasi undangan" : "Buka menu navigasi undangan"}
        aria-expanded={navOpen}
        aria-haspopup="dialog"
        data-kn-floating-nav-trigger="true"
        data-kn-active-section={activeTargetId}
        className={
          triggerClassName ??
          "h-11 min-w-[44px] px-2.5 md:w-12 md:h-12 flex items-center justify-center gap-1.5 text-current hover:opacity-85 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current"
        }
      >
        <span className="relative inline-flex items-center justify-center">
          <TriggerIcon size={17} strokeWidth={1.7} aria-hidden="true" />
          {showActiveDot && !navOpen && activeItem && activeItem.targetId !== "top" && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-1 h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: theme.accentColor }}
            />
          )}
        </span>
        {triggerLabel ? (
          <span className={`hidden sm:inline ${labelClassName}`}>{triggerLabel}</span>
        ) : null}
      </button>

      {navOpen && (
        <div
          role="dialog"
          aria-label="Navigasi dan kontrol undangan"
          data-kn-floating-nav-panel="true"
          className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-[min(19rem,calc(100vw-1.5rem))] max-h-[min(72vh,460px)] flex flex-col overflow-hidden border p-3.5 z-50 text-left"
          style={{
            backgroundColor: theme.panelBg,
            color: theme.panelText,
            borderColor: theme.borderColor,
            borderRadius: radius,
            boxShadow: theme.shadow ?? "0 18px 42px -18px rgba(0, 0, 0, 0.45)",
            fontFamily: theme.labelFont,
          }}
        >
          <div
            className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b shrink-0"
            style={{ borderColor: `color-mix(in srgb, ${theme.borderColor} 55%, transparent)` }}
          >
            <div className="min-w-0">
              <p
                className="text-[10px] uppercase tracking-[0.18em] leading-none"
                style={{ color: theme.panelMuted }}
              >
                Navigasi
              </p>
              {activeItem && (
                <p
                  className="text-xs font-medium truncate mt-1"
                  style={{ color: theme.panelText }}
                  data-kn-active-section-label="true"
                >
                  {activeItem.label}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={closeNav}
              aria-label="Tutup panel navigasi"
              className="h-9 w-9 min-h-[36px] min-w-[36px] flex items-center justify-center border shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
              style={{
                borderColor: `color-mix(in srgb, ${theme.borderColor} 60%, transparent)`,
                color: theme.panelText,
                borderRadius: radius,
              }}
            >
              <ChevronDown size={15} aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Bagian undangan"
            className="grid grid-cols-2 gap-1.5 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5"
          >
            {navItems.map((item) => {
              const Icon = getSectionIcon(item.type);
              const isActive = activeTargetId === item.targetId;
              return (
                <button
                  key={`${item.id}-${item.targetId}`}
                  type="button"
                  onClick={() => navigateTo(item.targetId)}
                  aria-current={isActive ? "location" : undefined}
                  data-kn-nav-target={item.targetId}
                  className="min-h-[44px] px-2.5 py-2 flex items-center gap-2 text-left text-xs border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive ? theme.accentColor : "transparent",
                    color: isActive ? onAccent : theme.panelText,
                    borderColor: isActive
                      ? theme.accentColor
                      : `color-mix(in srgb, ${theme.borderColor} 40%, transparent)`,
                    borderRadius: radius,
                  }}
                >
                  <Icon size={14} strokeWidth={1.65} className="shrink-0" aria-hidden="true" />
                  <span className="truncate font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {showMusicControls && (
            <div
              className="mt-3 pt-3 border-t space-y-2 shrink-0"
              style={{ borderColor: `color-mix(in srgb, ${theme.borderColor} 55%, transparent)` }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Music
                    size={12}
                    style={{ color: theme.accentColor }}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <span
                    className="text-[11px] font-medium truncate"
                    style={{ color: theme.panelText }}
                  >
                    {music.trackTitle}
                  </span>
                </div>
                <span
                  className="text-[10px] uppercase tracking-[0.12em] shrink-0"
                  style={{ color: music.isPlaying ? theme.accentColor : theme.panelMuted }}
                  data-kn-music-state={music.isPlaying ? "playing" : "paused"}
                >
                  {music.isPlaying ? "Memutar" : "Jeda"}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={music.toggleMusic}
                  aria-label={
                    music.isPlaying ? `Jeda ${music.trackTitle}` : `Putar ${music.trackTitle}`
                  }
                  aria-pressed={music.isPlaying}
                  className="h-9 min-h-[36px] min-w-[36px] px-2.5 inline-flex items-center justify-center border shrink-0 cursor-pointer"
                  style={{
                    borderColor: theme.accentColor,
                    backgroundColor: music.isPlaying ? theme.accentColor : "transparent",
                    color: music.isPlaying ? onAccent : theme.panelText,
                    borderRadius: radius,
                  }}
                >
                  {music.isPlaying ? (
                    <Pause size={14} aria-hidden="true" />
                  ) : (
                    <Play size={14} aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={music.volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
                  className="h-9 w-9 min-h-[36px] min-w-[36px] inline-flex items-center justify-center border shrink-0 cursor-pointer"
                  style={{
                    borderColor: `color-mix(in srgb, ${theme.borderColor} 55%, transparent)`,
                    color: theme.panelText,
                    borderRadius: radius,
                  }}
                >
                  {music.volume === 0 ? (
                    <VolumeX size={14} aria-hidden="true" />
                  ) : (
                    <Volume2 size={14} aria-hidden="true" />
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(music.volume * 100)}
                  onChange={(e) => music.setLiveVolume(Number(e.target.value) / 100)}
                  aria-label="Volume musik latar"
                  data-kn-volume-slider="true"
                  className="flex-1 min-w-0 h-2 cursor-pointer"
                  style={{ accentColor: theme.accentColor }}
                />

                <span
                  className="text-[10px] tabular-nums w-8 text-right shrink-0"
                  style={{ color: theme.panelMuted }}
                >
                  {Math.round(music.volume * 100)}%
                </span>
              </div>
            </div>
          )}

          {(showPhotoBooth || hasPhotoWallAction) && (
            <div
              className="mt-3 pt-3 border-t flex flex-wrap gap-1.5 shrink-0"
              style={{ borderColor: `color-mix(in srgb, ${theme.borderColor} 55%, transparent)` }}
            >
              {showPhotoBooth && (
                <button
                  type="button"
                  onClick={openPhotoBooth}
                  className="flex-1 min-w-[110px] min-h-[40px] px-3 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium border cursor-pointer"
                  style={{
                    borderColor: theme.accentColor,
                    backgroundColor: theme.accentColor,
                    color: onAccent,
                    borderRadius: radius,
                  }}
                >
                  <Camera size={13} aria-hidden="true" />
                  Photo Booth
                </button>
              )}

              {hasPhotoWallAction &&
                (photoWallHref && !isPreview ? (
                  <a
                    href={photoWallHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[110px] min-h-[40px] px-3 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium border"
                    style={{
                      borderColor: `color-mix(in srgb, ${theme.borderColor} 65%, transparent)`,
                      color: theme.panelText,
                      borderRadius: radius,
                    }}
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    Photo Wall
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhotoWallPreviewNote(true)}
                    className="flex-1 min-w-[110px] min-h-[40px] px-3 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium border cursor-pointer"
                    style={{
                      borderColor: `color-mix(in srgb, ${theme.borderColor} 65%, transparent)`,
                      color: theme.panelText,
                      borderRadius: radius,
                    }}
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    Photo Wall
                  </button>
                ))}
            </div>
          )}

          {photoWallPreviewNote && (
            <p
              className="mt-2 text-[10px] leading-snug"
              style={{ color: theme.panelMuted }}
              role="status"
            >
              Mode pratinjau — layar Live Photo Wall aktif pada tautan undangan terbitan.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
