"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  ImageOff,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
} from "lucide-react";
import { groomFirstName, brideNickname } from "@/src/data/couple";
import { invitation } from "@/src/data/invitation";
import { isSupabaseConfigured } from "@/src/lib/supabase";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { acquireBodyScrollLock } from "@/src/features/photobooth/utils/scroll-lock";
import {
  PhotoWallFetchError,
  fetchApprovedPhotos,
  photoFileName,
  photoUrl,
  subscribePhotos,
  type PhotoRecord,
} from "@/src/lib/photobooth/photo-service";
import {
  resolvePhotoWallTemplate,
  type PhotoWallOrnamentKind,
  type PhotoWallTemplateConfig,
} from "./photowall-theme";

const SPOT_MS = 7000;
const FRESH_MS = 12000;
const POLL_SUBSCRIBED_MS = 60000;
const POLL_FALLBACK_MS = 20000;
const FOLLOW_HOLD_MS = 8000;
const IDLE_MS = 3000;
const SWIPE_THRESHOLD_PX = 48;

const { wedding, maker: staticMaker } = invitation;

const byNewest = (a: PhotoRecord, b: PhotoRecord) =>
  b.created_at.localeCompare(a.created_at);

export interface PhotoWallProps {
  invitationSlug?: string;
  invitationId?: string;
  brideShortName?: string;
  groomShortName?: string;
  displayDate?: string;
  specialCredit?: string;
  maker?: { name: string; url?: string } | null;
  templateId?: string | null;
  templateVersion?: string | null;
  themeName?: string | null;
  customFonts?: { display?: string; body?: string } | null;
  photoBoothEnabled?: boolean;
}

export function PhotoWall({
  invitationSlug,
  invitationId,
  brideShortName = brideNickname,
  groomShortName = groomFirstName,
  displayDate = wedding.displayDate,
  specialCredit = "Sachi Portrait · Novel Rumah Jahit",
  maker,
  templateId,
  templateVersion,
  themeName,
  customFonts,
  photoBoothEnabled,
}: PhotoWallProps = {}) {
  const theme = useMemo(
    () =>
      resolvePhotoWallTemplate({
        templateId,
        templateVersion,
        themeName,
        customFonts,
      }),
    [templateId, templateVersion, themeName, customFonts],
  );

  const coupleDisplay = `${brideShortName} & ${groomShortName}`;
  const resolvedMaker = invitationSlug
    ? (maker ?? null)
    : maker !== undefined
      ? maker
      : staticMaker;

  const showBoothCta = Boolean(invitationSlug && photoBoothEnabled !== false);
  const boothHref = invitationSlug ? `/i/${invitationSlug}/booth` : undefined;
  const invitationHref = invitationSlug ? `/i/${invitationSlug}` : undefined;

  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notConfigured, setNotConfigured] = useState(!isSupabaseConfigured);
  const [realtimeStatus, setRealtimeStatus] = useState<
    "SUBSCRIBED" | "TIMED_OUT" | "CHANNEL_ERROR" | "CLOSED" | "CONNECTING"
  >("CONNECTING");
  const [spotId, setSpotId] = useState<string | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, true>>({});
  const [idle, setIdle] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const photosRef = useRef<PhotoRecord[]>([]);
  const gridRef = useRef<HTMLDivElement>(null);
  const holdUntil = useRef(0);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  const markImageFailed = useCallback((id: string) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  /* ----------------------------- data + realtime ---------------------------- */

  const reconcile = useCallback(
    async (manual = false) => {
      if (!isSupabaseConfigured) {
        setNotConfigured(true);
        setLoaded(true);
        return;
      }
      if (manual) setIsRefreshing(true);
      try {
        const fresh = await fetchApprovedPhotos(120, invitationSlug);
        setPhotos(fresh);
        setFetchError(null);
        setNotConfigured(false);
      } catch (err) {
        if (err instanceof PhotoWallFetchError) {
          if (err.notConfigured) {
            setNotConfigured(true);
            setFetchError(null);
          } else {
            setFetchError(err.message);
          }
        } else {
          setFetchError("Gagal memuat foto dari Photo Wall. Silakan coba lagi.");
        }
      } finally {
        setLoaded(true);
        if (manual) setIsRefreshing(false);
      }
    },
    [invitationSlug],
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const first = setTimeout(() => void reconcile(false), 0);

    const unsubscribe = subscribePhotos({
      invitationId,
      onStatusChange: (status) => setRealtimeStatus(status),
      onUpsert: (photo, isNew) => {
        setPhotos((prev) =>
          [photo, ...prev.filter((p) => p.id !== photo.id)].sort(byNewest),
        );
        setFailedImages((prev) => {
          if (!prev[photo.id]) return prev;
          const next = { ...prev };
          delete next[photo.id];
          return next;
        });
        if (isNew) {
          setSpotId(photo.id);
          setFreshId(photo.id);
        }
      },
      onRemove: (id) => {
        setPhotos((prev) => prev.filter((p) => p.id !== id));
        setLightboxId((curr) => (curr === id ? null : curr));
      },
    });

    return () => {
      clearTimeout(first);
      unsubscribe();
    };
  }, [reconcile, invitationId]);

  useEffect(() => {
    if (!isSupabaseConfigured || notConfigured) return;
    const intervalMs =
      realtimeStatus === "SUBSCRIBED" ? POLL_SUBSCRIBED_MS : POLL_FALLBACK_MS;
    const poll = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      void reconcile(false);
    }, intervalMs);
    return () => clearInterval(poll);
  }, [reconcile, realtimeStatus, notConfigured]);

  /* ------------------------------- spotlight ------------------------------- */

  const spotIndex = useMemo(
    () => (spotId ? photos.findIndex((p) => p.id === spotId) : -1),
    [photos, spotId],
  );
  const spot = photos[spotIndex >= 0 ? spotIndex : 0];

  useEffect(() => {
    if (photos.length < 2 || !spot || lightboxId) return;
    const delay = spot.id === freshId ? FRESH_MS : SPOT_MS;
    const timer = setTimeout(() => {
      const list = photosRef.current;
      const i = list.findIndex((p) => p.id === spot.id);
      const next = list[(i + 1) % list.length];
      if (next) setSpotId(next.id);
    }, delay);
    return () => clearTimeout(timer);
  }, [spot, freshId, photos.length, lightboxId]);

  /* ------------------- grid follows the spotlight in order ------------------ */

  useEffect(() => {
    const box = gridRef.current;
    if (!box || !spot || lightboxId) return;
    if (box.scrollHeight <= box.clientHeight + 4) return;
    if (Date.now() < holdUntil.current) return;
    const el = box.querySelector<HTMLElement>(`[data-photo-id="${spot.id}"]`);
    if (!el) return;
    const b = box.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    const delta = e.top - b.top - (box.clientHeight - e.height) / 2;
    box.scrollBy({ top: delta, behavior: "smooth" });
  }, [spot, lightboxId]);

  const holdFollow = () => {
    holdUntil.current = Date.now() + FOLLOW_HOLD_MS;
  };

  /* -------------------------------- lightbox -------------------------------- */

  const openLightbox = useCallback(
    (id: string, trigger?: HTMLElement | null) => {
      if (trigger) {
        lastTriggerRef.current = trigger;
      } else if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
        lastTriggerRef.current = document.activeElement;
      }
      setSpotId(id);
      setLightboxId(id);
    },
    [],
  );

  const closeLightbox = useCallback(() => {
    setLightboxId(null);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;
    if (trigger && trigger.isConnected) {
      requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  const lightboxIndex = useMemo(
    () => (lightboxId ? photos.findIndex((p) => p.id === lightboxId) : -1),
    [photos, lightboxId],
  );
  const lightboxPhoto = lightboxIndex >= 0 ? photos[lightboxIndex] : null;

  const stepLightbox = useCallback(
    (direction: -1 | 1) => {
      if (photos.length < 2 || lightboxIndex < 0) return;
      const nextIndex = (lightboxIndex + direction + photos.length) % photos.length;
      const next = photos[nextIndex];
      if (next) {
        setLightboxId(next.id);
        setSpotId(next.id);
      }
    },
    [photos, lightboxIndex],
  );

  /* ----------------------- fullscreen + keep screen awake ------------------- */

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === "f" && !lightboxId) {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);

    let lock: WakeLockSentinel | null = null;
    const acquire = async () => {
      try {
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {
        /* unsupported or denied */
      }
    };
    void acquire();
    const onVisible = () =>
      document.visibilityState === "visible" && void acquire();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
    };
  }, [toggleFullscreen, lightboxId]);

  useEffect(() => {
    if (lightboxId) {
      return;
    }
    let timer = setTimeout(() => setIdle(true), IDLE_MS);
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), IDLE_MS);
    };
    const events = ["mousemove", "keydown", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, wake));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [lightboxId]);

  /* ----------------------------------- UI ---------------------------------- */

  const isDark = theme.polarity === "dark";
  const spotDelay = spot && spot.id === freshId ? FRESH_MS : SPOT_MS;
  const spotUrl = spot ? photoUrl(spot.storage_path) : "";
  const spotFailed = spot ? Boolean(failedImages[spot.id]) : false;

  const isInitialLoading = !notConfigured && !loaded;
  const isErrorOnly = !notConfigured && loaded && Boolean(fetchError) && photos.length === 0;
  const isEmpty = !notConfigured && loaded && !fetchError && photos.length === 0;

  return (
    <main
      data-kn-photowall-template={theme.templateId}
      data-kn-photowall-polarity={theme.polarity}
      style={{ ...theme.cssVars, ...theme.backgroundStyle }}
      className={`relative min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden text-[var(--pw-ink)] font-[family-name:var(--pw-font-body)] flex flex-col isolate overflow-x-clip ${
        idle && !lightboxId && photos.length > 0 ? "lg:cursor-none" : ""
      }`}
    >
      {/* Ambient backdrop tinted with current spotlight photo */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
        <AnimatePresence mode="sync">
          {spot && !spotFailed && (
            <motion.img
              key={spot.id}
              src={spotUrl}
              alt=""
              initial={{ opacity: 0 }}
              animate={{ opacity: isDark ? 0.32 : 0.24 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.6, ease: "easeInOut" }}
              onError={() => markImageFailed(spot.id)}
              className="absolute inset-0 w-full h-full object-cover scale-125 blur-[76px] saturate-[1.15]"
            />
          )}
        </AnimatePresence>
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? `linear-gradient(180deg, var(--pw-overlay-tint) 0%, rgba(0,0,0,0.58) 55%, var(--pw-overlay-tint) 100%)`
              : `linear-gradient(180deg, var(--pw-overlay-tint) 0%, rgba(255,255,255,0.22) 50%, var(--pw-overlay-tint) 100%)`,
          }}
        />
      </div>

      {/* Template-specific outer frame ornament */}
      <OuterFrameOrnament theme={theme} />

      {/* Non-blocking refresh error banner when cached photos remain visible */}
      {fetchError && photos.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="relative z-20 mx-4 mt-3 sm:mx-6 lg:mx-[3.4vw] flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface)]/95 px-3.5 py-2 text-xs text-[var(--pw-ink-soft)] shadow-sm backdrop-blur-sm"
        >
          <span className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-[var(--pw-accent)]" />
            <span className="truncate">{fetchError}</span>
          </span>
          <button
            type="button"
            onClick={() => void reconcile(true)}
            disabled={isRefreshing}
            className={`inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1 text-xs font-medium transition disabled:opacity-60 ${theme.buttonSecondaryClass}`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Coba Lagi
          </button>
        </div>
      )}

      {notConfigured ? (
        <CenteredPanel theme={theme}>
          <div className={`w-16 h-16 mx-auto mb-6 flex items-center justify-center text-[var(--pw-accent)] ${theme.badgeClass}`}>
            <Camera size={26} strokeWidth={1.3} />
          </div>
          <p className={`${EYEBROW} text-[var(--pw-accent)] mb-3`}>
            {theme.copy.eyebrow}
          </p>
          <h1 className="font-[family-name:var(--pw-font-names)] text-3xl sm:text-5xl text-[var(--pw-ink)] mb-4 break-words">
            {coupleDisplay}
          </h1>
          <p className="text-base sm:text-lg font-[family-name:var(--pw-font-display)] italic text-[var(--pw-ink)] mb-2">
            Photo Wall belum aktif saat ini
          </p>
          <p className="text-sm text-[var(--pw-ink-soft)] max-w-md mx-auto">
            Silakan kembali beberapa saat lagi atau hubungi pengelola undangan.
          </p>
          {invitationHref && (
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href={invitationHref}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 px-5 text-sm transition ${theme.buttonSecondaryClass}`}
              >
                {theme.copy.invitationCta}
              </Link>
            </div>
          )}
        </CenteredPanel>
      ) : isInitialLoading ? (
        <LoadingSkeleton theme={theme} coupleDisplay={coupleDisplay} displayDate={displayDate} />
      ) : isErrorOnly ? (
        <CenteredPanel theme={theme}>
          <div className={`w-16 h-16 mx-auto mb-6 flex items-center justify-center text-[var(--pw-accent)] ${theme.badgeClass}`}>
            <AlertCircle size={28} strokeWidth={1.3} />
          </div>
          <p className={`${EYEBROW} text-[var(--pw-accent)] mb-3`}>
            {coupleDisplay}
          </p>
          <h1 className="font-[family-name:var(--pw-font-display)] text-2xl sm:text-4xl text-[var(--pw-ink)] mb-3">
            Tidak dapat memuat foto
          </h1>
          <p className="text-sm sm:text-base text-[var(--pw-ink-soft)] max-w-md mx-auto mb-7">
            {fetchError}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void reconcile(true)}
              disabled={isRefreshing}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 px-6 text-sm transition disabled:opacity-60 ${theme.buttonClass}`}
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              {isRefreshing ? "Memuat..." : "Muat Ulang"}
            </button>
            {invitationHref && (
              <Link
                href={invitationHref}
                className={`inline-flex min-h-[44px] items-center justify-center px-5 text-sm transition ${theme.buttonSecondaryClass}`}
              >
                {theme.copy.invitationCta}
              </Link>
            )}
          </div>
        </CenteredPanel>
      ) : isEmpty ? (
        <CenteredPanel theme={theme}>
          <div className={`w-20 h-20 mx-auto mb-7 flex items-center justify-center text-[var(--pw-accent)] ${theme.badgeClass}`}>
            <Camera size={30} strokeWidth={1.2} />
          </div>
          <p className={`${EYEBROW} text-[var(--pw-accent)] mb-3`}>
            {theme.copy.eyebrow}
          </p>
          <h1 className="font-[family-name:var(--pw-font-names)] text-4xl sm:text-6xl text-[var(--pw-ink)] leading-[1.08] mb-4 break-words">
            {coupleDisplay}
          </h1>
          <div className="flex justify-center mb-5">
            <HeaderOrnament kind={theme.ornamentKind} />
          </div>
          <p className="font-[family-name:var(--pw-font-display)] italic text-xl sm:text-2xl text-[var(--pw-ink)] mb-2">
            {theme.copy.emptyTitle}
          </p>
          <p className="text-sm sm:text-base text-[var(--pw-ink-soft)] max-w-md mx-auto leading-relaxed">
            {theme.copy.emptySubtitle}
          </p>
          {(showBoothCta || invitationHref) && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {showBoothCta && boothHref && (
                <Link
                  href={boothHref}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 px-6 text-sm transition ${theme.buttonClass}`}
                >
                  <Camera className="w-4 h-4" />
                  {theme.copy.boothCta}
                </Link>
              )}
              {invitationHref && (
                <Link
                  href={invitationHref}
                  className={`inline-flex min-h-[44px] items-center justify-center px-5 text-sm transition ${theme.buttonSecondaryClass}`}
                >
                  {theme.copy.invitationCta}
                </Link>
              )}
            </div>
          )}
        </CenteredPanel>
      ) : (
        <div className="relative flex-1 min-h-0 flex flex-col lg:flex-row items-stretch gap-8 sm:gap-10 lg:gap-[2.8vw] px-4 pt-6 pb-[max(5rem,env(safe-area-inset-bottom))] sm:px-8 lg:px-[3.4vw] lg:py-[4vh]">
          {/* ───────── Left: couple & active credit ───────── */}
          <aside className="lg:w-[23vw] lg:max-w-[360px] lg:shrink-0 flex flex-col justify-between text-center lg:text-left min-w-0">
            <div>
              <p className={`${EYEBROW} text-[var(--pw-accent)]`}>
                {theme.copy.eyebrow}
              </p>

              <h1 className="font-[family-name:var(--pw-font-names)] text-[clamp(2.5rem,5vw,5.4rem)] leading-[1.03] mt-3 lg:mt-[1.8vh] text-[var(--pw-ink)] break-words">
                {brideShortName}
                <span className="block text-[0.52em] leading-none text-[var(--pw-accent)] my-1.5">
                  &amp;
                </span>
                {groomShortName}
              </h1>

              <div className="mt-4 lg:mt-[2.6vh] flex justify-center lg:justify-start">
                <HeaderOrnament kind={theme.ornamentKind} />
              </div>

              <p className={`${EYEBROW} mt-4 lg:mt-[2.2vh] text-[var(--pw-ink-soft)]`}>
                {displayDate}
              </p>
            </div>

            {/* Who took the current photo */}
            <div className="my-7 lg:my-0 min-h-[72px] lg:min-h-[9vh]">
              <AnimatePresence mode="wait">
                {spot && (
                  <motion.div
                    key={spot.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.45 }}
                  >
                    <p className={`${EYEBROW} text-[var(--pw-accent)]`}>
                      {theme.copy.capturedByLabel}
                    </p>
                    <p className="font-[family-name:var(--pw-font-display)] capitalize italic text-[clamp(1.5rem,2.4vw,3rem)] leading-tight mt-2 text-[var(--pw-ink)] break-words">
                      {spot.guest_name}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div>
              <p className="font-[family-name:var(--pw-font-display)] italic text-[clamp(1rem,1.25vw,1.65rem)] leading-snug text-[var(--pw-ink-soft)] whitespace-pre-line">
                {theme.copy.tagline}
              </p>

              <div className="mt-5 lg:mt-[2.4vh] flex items-end gap-3.5 justify-center lg:justify-start">
                <span className="font-[family-name:var(--pw-font-display)] tabular-nums text-[clamp(2.2rem,3.4vw,4.2rem)] leading-none text-[var(--pw-accent)]">
                  {String(photos.length).padStart(2, "0")}
                </span>
                <span className={`${EYEBROW} pb-1 text-[var(--pw-ink-soft)] whitespace-pre-line text-left`}>
                  {theme.copy.countLabel}
                </span>
              </div>

              {(showBoothCta || invitationHref) && (
                <div className="mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-2.5 lg:hidden">
                  {showBoothCta && boothHref && (
                    <Link
                      href={boothHref}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-2 px-4 text-xs transition ${theme.buttonClass}`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {theme.copy.boothCta}
                    </Link>
                  )}
                  {invitationHref && (
                    <Link
                      href={invitationHref}
                      className={`inline-flex min-h-[44px] items-center justify-center px-4 text-xs transition ${theme.buttonSecondaryClass}`}
                    >
                      {theme.copy.invitationCta}
                    </Link>
                  )}
                </div>
              )}

              {resolvedMaker && (
                <footer className="shrink-0 mt-5 lg:mt-[2vh] pt-4 lg:pt-[1.8vh] border-t border-[var(--pw-border)] flex flex-wrap items-baseline justify-center lg:justify-start gap-x-2 gap-y-1">
                  <span className={`${EYEBROW} text-[var(--pw-ink-muted)]`}>
                    Dibuat oleh
                  </span>
                  <span className="font-[family-name:var(--pw-font-display)] italic text-base lg:text-[clamp(0.95rem,1.15vw,1.4rem)] text-[var(--pw-ink-soft)]">
                    {resolvedMaker.url ? (
                      <a
                        href={resolvedMaker.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[var(--pw-accent)] transition-colors"
                      >
                        {resolvedMaker.name}
                      </a>
                    ) : (
                      resolvedMaker.name
                    )}
                  </span>
                </footer>
              )}
            </div>
          </aside>

          {/* ───────── Center: spotlight photo ───────── */}
          <section className="flex items-center justify-center lg:shrink-0 min-w-0">
            <div
              className={`relative w-[min(90vw,440px)] lg:w-auto lg:h-full max-h-[72dvh] lg:max-h-none aspect-[3/4] ${theme.spotlightOuterClass}`}
            >
              {theme.frameKind === "cinema" && (
                <>
                  <CinemaSprockets side="left" />
                  <CinemaSprockets side="right" />
                </>
              )}
              {theme.frameKind === "postcard" && (
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 right-4 z-10 rounded-sm border border-[var(--pw-accent)]/60 bg-[var(--pw-surface)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--pw-accent)] shadow-sm"
                >
                  Pos Udara
                </span>
              )}

              <button
                type="button"
                onClick={(e) => spot && openLightbox(spot.id, e.currentTarget)}
                aria-label={
                  spot
                    ? `Perbesar foto oleh ${spot.guest_name}`
                    : "Perbesar foto"
                }
                className={`group relative block w-full h-full overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pw-surface)] ${theme.spotlightInnerClass}`}
              >
                <AnimatePresence mode="popLayout">
                  {spot && !spotFailed ? (
                    <motion.img
                      key={spot.id}
                      src={spotUrl}
                      alt={`Foto oleh ${spot.guest_name}`}
                      initial={{ opacity: 0, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1.07 }}
                      exit={{ opacity: 0 }}
                      onError={() => markImageFailed(spot.id)}
                      transition={{
                        opacity: { duration: 1, ease: "easeInOut" },
                        scale: {
                          duration: spotDelay / 1000 + 1.5,
                          ease: "linear",
                        },
                      }}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--pw-surface)] text-[var(--pw-ink-muted)] p-6 text-center">
                      <ImageOff className="w-8 h-8 opacity-70" />
                      <span className="text-xs">Foto tidak dapat dimuat</span>
                    </div>
                  )}
                </AnimatePresence>

                <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_90px_rgba(0,0,0,0.22)]" />

                {spot && spot.id === freshId && (
                  <motion.span
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                    className={`absolute top-3 left-3 px-3 py-1.5 text-[10px] tracking-[0.2em] uppercase ${theme.badgeClass}`}
                  >
                    {theme.copy.freshBadge}
                  </motion.span>
                )}

                <span
                  aria-hidden="true"
                  className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity"
                >
                  <Expand className="w-4 h-4" />
                </span>

                {photos.length > 1 && spot && !lightboxId && (
                  <motion.div
                    key={spot.id}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: spotDelay / 1000, ease: "linear" }}
                    className="absolute bottom-0 left-0 h-[3px] w-full origin-left bg-[var(--pw-accent)]"
                  />
                )}
              </button>
            </div>
          </section>

          {/* ───────── Right: recent moments gallery ───────── */}
          <section className="flex-1 min-w-0 min-h-0 flex flex-col">
            <div className="flex items-end justify-between gap-3 mb-4 lg:mb-[2.2vh]">
              <div className="min-w-0">
                <p className={`${EYEBROW} text-[var(--pw-accent)]`}>
                  {theme.copy.galleryEyebrow}
                </p>
                <h2 className="font-[family-name:var(--pw-font-display)] text-[clamp(1.7rem,2.6vw,3.3rem)] leading-[1.08] mt-1.5 text-[var(--pw-ink)] break-words">
                  {theme.copy.galleryTitle}
                </h2>
              </div>
              <span className="hidden sm:block h-px flex-1 mx-3 mb-2 bg-gradient-to-r from-[var(--pw-accent)]/45 to-transparent" />
              <button
                type="button"
                onClick={() => void reconcile(true)}
                disabled={isRefreshing}
                aria-label="Muat ulang galeri foto"
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center transition disabled:opacity-60 ${theme.buttonSecondaryClass}`}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div
              ref={gridRef}
              onWheel={holdFollow}
              onTouchStart={holdFollow}
              onPointerDown={holdFollow}
              className="flex-1 min-h-0 max-h-[68dvh] lg:max-h-none overflow-y-auto overscroll-contain [scrollbar-width:thin] px-1 py-2"
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 gap-3 sm:gap-3.5 lg:gap-[1.1vw] content-start">
                <AnimatePresence initial={false}>
                  {photos.map((p, index) => {
                    const active = spot?.id === p.id;
                    const rotations = [-2.5, 1.8, -1.2, 2.4, -1.8, 1.3];
                    const rotation = theme.showTilt
                      ? rotations[index % rotations.length]
                      : 0;
                    const failed = Boolean(failedImages[p.id]);
                    const idxLabel = String(index + 1).padStart(2, "0");

                    return (
                      <motion.button
                        key={p.id}
                        data-photo-id={p.id}
                        layout={photos.length <= 24}
                        type="button"
                        onClick={(e) => {
                          if (active) {
                            openLightbox(p.id, e.currentTarget);
                          } else {
                            setSpotId(p.id);
                          }
                        }}
                        initial={{ opacity: 0, scale: 0.9, rotate: rotation * 1.2 }}
                        animate={{
                          opacity: active ? 1 : 0.88,
                          scale: active ? 1.02 : 1,
                          rotate: active ? 0 : rotation,
                          zIndex: active ? 10 : 1,
                        }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        whileHover={{
                          scale: 1.05,
                          rotate: 0,
                          zIndex: 20,
                          transition: { duration: 0.25 },
                        }}
                        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
                        aria-label={`Lihat foto oleh ${p.guest_name}${active ? " (ketuk lagi untuk perbesar)" : ""}`}
                        aria-pressed={active}
                        className={`relative text-left transition-shadow duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-accent)] ${theme.cardClass} ${
                          active ? theme.cardActiveClass : ""
                        }`}
                      >
                        <div className={`relative aspect-[3/4] w-full overflow-hidden bg-[var(--pw-ink)]/5 ${theme.galleryCardStyle === "soft-rounded" ? "rounded-t-[1.5rem] rounded-b-sm" : theme.galleryCardStyle === "poster-ticket" ? "rounded-lg" : ""}`}>
                          {!failed ? (
                            <img
                              src={resolvePreviewImageUrl(photoUrl(p.storage_path), 384)}
                              alt=""
                              loading="lazy"
                              onError={() => markImageFailed(p.id)}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center text-[var(--pw-ink-muted)]">
                              <ImageOff className="w-5 h-5 opacity-60" />
                            </div>
                          )}

                          {theme.showIndexNumbers && (
                            <span className="absolute top-1.5 right-1.5 bg-[var(--pw-surface)]/92 px-1.5 py-0.5 font-mono text-[9px] font-medium text-[var(--pw-ink)] border border-[var(--pw-border)]">
                              {idxLabel}
                            </span>
                          )}

                          {index === 0 && p.id === freshId && (
                            <span
                              className={`absolute top-1.5 left-1.5 px-2 py-0.5 text-[9px] tracking-[0.16em] uppercase ${theme.badgeClass}`}
                            >
                              Baru
                            </span>
                          )}
                        </div>

                        {(theme.galleryCardStyle === "tilted-polaroid" ||
                          theme.galleryCardStyle === "postcard-stamp" ||
                          theme.galleryCardStyle === "poster-ticket") && (
                          <p className="mt-1.5 px-0.5 text-[10px] font-medium text-[var(--pw-ink-soft)] truncate">
                            {p.guest_name}
                          </p>
                        )}
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>

            {!invitationSlug && specialCredit && (
              <footer className="shrink-0 mt-5 lg:mt-[2vh] pt-4 lg:pt-[1.8vh] border-t border-[var(--pw-border)] flex flex-wrap items-baseline justify-center lg:justify-start gap-x-3 gap-y-1">
                <span className={`${EYEBROW} text-[var(--pw-ink-muted)]`}>
                  Terima Kasih
                </span>
                <span className="font-[family-name:var(--pw-font-display)] italic text-base lg:text-[clamp(0.95rem,1.2vw,1.5rem)] text-[var(--pw-ink-soft)]">
                  {specialCredit}
                </span>
              </footer>
            )}
          </section>
        </div>
      )}

      {/* Fullscreen venue toggle */}
      <button
        type="button"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? "Keluar layar penuh (F)" : "Layar penuh (F)"}
        className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-20 w-11 h-11 flex items-center justify-center transition-all duration-300 ${theme.buttonSecondaryClass} ${
          idle && !lightboxId && photos.length > 0
            ? "lg:opacity-0 lg:pointer-events-none"
            : "opacity-100"
        }`}
      >
        {isFullscreen ? (
          <Minimize2 size={17} strokeWidth={1.6} />
        ) : (
          <Maximize2 size={17} strokeWidth={1.6} />
        )}
      </button>

      {/* Lightbox modal */}
      <AnimatePresence>
        {lightboxPhoto && (
          <PhotoLightbox
            photo={lightboxPhoto}
            index={lightboxIndex}
            total={photos.length}
            theme={theme}
            imageFailed={Boolean(failedImages[lightboxPhoto.id])}
            onImageError={() => markImageFailed(lightboxPhoto.id)}
            onClose={closeLightbox}
            onPrev={() => stepLightbox(-1)}
            onNext={() => stepLightbox(1)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

const EYEBROW = "text-[clamp(10px,0.72vw,13px)] tracking-[0.26em] uppercase";

function CenteredPanel({
  theme,
  children,
}: {
  theme: PhotoWallTemplateConfig;
  children: React.ReactNode;
}) {
  return (
    <div
      data-testid="photowall-centered-state"
      className="relative flex-1 flex items-center justify-center px-6 py-16 text-center"
    >
      <div
        className={`w-full max-w-xl px-6 py-10 sm:px-10 sm:py-12 ${
          theme.frameKind === "poster"
            ? "rounded-2xl border-2 border-[var(--pw-ink)] bg-[var(--pw-surface)] shadow-[6px_6px_0_var(--pw-ink)]"
            : theme.frameKind === "double-rule"
              ? "border-2 border-double border-[var(--pw-frame-border)] bg-[var(--pw-surface)]/94"
              : theme.frameKind === "sharp-grid" || theme.frameKind === "cinema"
                ? "border border-[var(--pw-frame-border)] bg-[var(--pw-surface)]/96"
                : theme.frameKind === "postcard"
                  ? "rounded-md border border-dashed border-[var(--pw-frame-border)] bg-[var(--pw-surface)]/96"
                  : theme.frameKind === "arch"
                    ? "rounded-t-[4rem] rounded-b-xl border border-[var(--pw-frame-border)] bg-[var(--pw-surface)]/92 pt-14"
                    : "border border-[var(--pw-border)] bg-[var(--pw-surface)]/92 backdrop-blur-sm"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function LoadingSkeleton({
  theme,
  coupleDisplay,
  displayDate,
}: {
  theme: PhotoWallTemplateConfig;
  coupleDisplay: string;
  displayDate: string;
}) {
  return (
    <div
      role="status"
      aria-label="Memuat Photo Wall"
      className="relative flex-1 min-h-0 flex flex-col lg:flex-row items-stretch gap-8 lg:gap-[2.8vw] px-4 py-8 sm:px-8 lg:px-[3.4vw] lg:py-[4vh]"
    >
      <div className="lg:w-[23vw] lg:max-w-[360px] flex flex-col justify-between items-center lg:items-start text-center lg:text-left">
        <div>
          <p className={`${EYEBROW} text-[var(--pw-accent)]`}>{theme.copy.eyebrow}</p>
          <p className="font-[family-name:var(--pw-font-names)] text-4xl sm:text-5xl text-[var(--pw-ink)] mt-3">
            {coupleDisplay}
          </p>
          <p className={`${EYEBROW} text-[var(--pw-ink-soft)] mt-3`}>{displayDate}</p>
        </div>
        <div className="mt-6 h-5 w-40 rounded bg-[var(--pw-ink)]/10 animate-pulse" />
      </div>

      <div className="flex items-center justify-center lg:shrink-0">
        <div
          className={`w-[min(86vw,420px)] lg:w-[min(32vw,420px)] aspect-[3/4] ${theme.spotlightOuterClass}`}
        >
          <div className="w-full h-full bg-[var(--pw-ink)]/10 animate-pulse" />
        </div>
      </div>

      <div className="flex-1 min-w-0 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className={`aspect-[3/4] bg-[var(--pw-ink)]/10 animate-pulse ${theme.cardClass}`}
          />
        ))}
      </div>
    </div>
  );
}

function OuterFrameOrnament({ theme }: { theme: PhotoWallTemplateConfig }) {
  if (theme.ornamentKind === "masthead-bar") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-x-[2vw] top-[1.2vh] h-[3px] bg-[var(--pw-ink)]"
      />
    );
  }
  if (theme.ornamentKind === "double-corner") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-[1.2vh] border-2 border-double border-[var(--pw-frame-border)]"
      />
    );
  }
  if (theme.ornamentKind === "poster-burst") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-[1vh] rounded-2xl border-2 border-[var(--pw-ink)]"
      />
    );
  }
  if (theme.ornamentKind === "cinema-perforation") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-[1.4vh] border border-[var(--pw-accent)]/30"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden lg:block absolute inset-[1.4vh] border border-[var(--pw-border)]"
    />
  );
}

function HeaderOrnament({ kind }: { kind: PhotoWallOrnamentKind }) {
  switch (kind) {
    case "double-corner":
      return (
        <div className="flex items-center gap-2.5" aria-hidden="true">
          <span className="h-[3px] w-10 border-y border-[var(--pw-accent)]/70" />
          <span className="h-2 w-2 rotate-45 border border-[var(--pw-accent)]" />
          <span className="h-[3px] w-10 border-y border-[var(--pw-accent)]/70" />
        </div>
      );
    case "botanical-sprig":
      return (
        <div className="flex items-center gap-2 text-[var(--pw-accent)]" aria-hidden="true">
          <span className="h-px w-8 bg-[var(--pw-accent)]/60" />
          <svg width="20" height="12" viewBox="0 0 20 12" fill="none">
            <path
              d="M1 10C5 3 11 2 19 2C15 8 9 10 1 10Z"
              stroke="currentColor"
              strokeWidth="1.2"
              fill="currentColor"
              fillOpacity="0.18"
            />
          </svg>
          <span className="h-px w-8 bg-[var(--pw-accent)]/60" />
        </div>
      );
    case "masthead-bar":
      return <span className="block h-[2px] w-16 bg-[var(--pw-ink)]" aria-hidden="true" />;
    case "minimal-bar":
      return <span className="block h-px w-12 bg-[var(--pw-accent)]" aria-hidden="true" />;
    case "poster-burst":
      return (
        <div className="flex items-center gap-2" aria-hidden="true">
          <span className="h-1 w-8 rounded-full bg-[var(--pw-ink)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--pw-accent)] border border-[var(--pw-ink)]" />
          <span className="h-1 w-8 rounded-full bg-[var(--pw-ink)]" />
        </div>
      );
    case "cinema-perforation":
      return (
        <div className="flex items-center gap-2" aria-hidden="true">
          <span className="h-px w-8 bg-[var(--pw-accent)]/60" />
          <span className="h-1.5 w-3 border border-[var(--pw-accent)]/80" />
          <span className="h-px w-8 bg-[var(--pw-accent)]/60" />
        </div>
      );
    case "wave-dot":
      return (
        <div className="flex items-center gap-1.5 text-[var(--pw-accent)]" aria-hidden="true">
          <span className="h-1 w-1 rounded-full bg-current" />
          <span className="h-px w-10 bg-current/60" />
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span className="h-px w-10 bg-current/60" />
          <span className="h-1 w-1 rounded-full bg-current" />
        </div>
      );
    case "wax-dot":
      return (
        <div className="flex items-center gap-2.5" aria-hidden="true">
          <span className="h-px w-9 bg-[var(--pw-accent)]/60" />
          <span className="h-3 w-3 rounded-full bg-[var(--pw-accent)] ring-2 ring-[var(--pw-accent)]/25" />
          <span className="h-px w-9 bg-[var(--pw-accent)]/60" />
        </div>
      );
    case "diamond-rule":
    default:
      return (
        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="h-px w-10 bg-[var(--pw-accent)]/70" />
          <span className="h-1.5 w-1.5 rotate-45 bg-[var(--pw-accent)]" />
          <span className="h-px w-10 bg-[var(--pw-accent)]/70" />
        </div>
      );
  }
}

function CinemaSprockets({ side }: { side: "left" | "right" }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none hidden sm:flex absolute top-3 bottom-3 flex-col justify-between ${
        side === "left" ? "left-0.5" : "right-0.5"
      }`}
    >
      {Array.from({ length: 7 }).map((_, i) => (
        <span
          key={i}
          className="block h-2.5 w-1.5 rounded-[1px] border border-[var(--pw-accent)]/35 bg-black/70"
        />
      ))}
    </div>
  );
}

function PhotoLightbox({
  photo,
  index,
  total,
  theme,
  imageFailed,
  onImageError,
  onClose,
  onPrev,
  onNext,
}: {
  photo: PhotoRecord;
  index: number;
  total: number;
  theme: PhotoWallTemplateConfig;
  imageFailed: boolean;
  onImageError: () => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const release = acquireBodyScrollLock();
    requestAnimationFrame(() => closeBtnRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && total > 1) {
        e.preventDefault();
        onPrev();
      } else if (e.key === "ArrowRight" && total > 1) {
        e.preventDefault();
        onNext();
      } else if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      release();
    };
  }, [onClose, onPrev, onNext, total]);

  const fullUrl = photoUrl(photo.storage_path);
  const downloadHref = photoUrl(photo.storage_path, photoFileName(photo));

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Foto oleh ${photo.guest_name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-3 sm:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md ${theme.lightboxBackdropClass}`}
      onClick={onClose}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || total < 2) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) >= SWIPE_THRESHOLD_PX) {
          if (delta > 0) onPrev();
          else onNext();
        }
      }}
    >
      {/* Top toolbar */}
      <div
        className="w-full max-w-4xl flex items-center justify-between gap-3 mb-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/75">
            {index + 1} / {total}
          </p>
          <p className="font-[family-name:var(--pw-font-display)] italic text-lg sm:text-xl text-white truncate">
            {photo.guest_name}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {downloadHref && (
            <a
              href={downloadHref}
              download={photoFileName(photo)}
              aria-label="Unduh foto"
              className={`inline-flex h-11 w-11 items-center justify-center transition ${theme.buttonSecondaryClass}`}
            >
              <Download className="w-4 h-4" />
            </a>
          )}
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau foto"
            className={`inline-flex h-11 w-11 items-center justify-center transition ${theme.buttonSecondaryClass}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main image area */}
      <div
        className="relative flex w-full max-w-4xl flex-1 min-h-0 items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={onPrev}
            aria-label="Foto sebelumnya"
            className={`hidden sm:inline-flex mr-3 h-12 w-12 shrink-0 items-center justify-center transition ${theme.buttonSecondaryClass}`}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <div
          className={`relative max-h-[72dvh] max-w-full overflow-hidden ${theme.lightboxFrameClass}`}
        >
          {!imageFailed && fullUrl ? (
            <img
              src={fullUrl}
              alt={`Foto oleh ${photo.guest_name}`}
              onError={onImageError}
              className="max-h-[68dvh] max-w-[min(86vw,680px)] w-auto h-auto object-contain block"
            />
          ) : (
            <div className="flex h-64 w-64 flex-col items-center justify-center gap-2 text-[var(--pw-ink-muted)]">
              <ImageOff className="w-8 h-8 opacity-70" />
              <span className="text-xs">Foto tidak dapat dimuat</span>
            </div>
          )}
        </div>

        {total > 1 && (
          <button
            type="button"
            onClick={onNext}
            aria-label="Foto berikutnya"
            className={`hidden sm:inline-flex ml-3 h-12 w-12 shrink-0 items-center justify-center transition ${theme.buttonSecondaryClass}`}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Mobile prev/next controls */}
      {total > 1 && (
        <div
          className="mt-3 flex sm:hidden items-center justify-center gap-4"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onPrev}
            aria-label="Foto sebelumnya"
            className={`inline-flex h-11 min-w-[112px] items-center justify-center gap-1 px-4 text-xs font-medium transition ${theme.buttonSecondaryClass}`}
          >
            <ChevronLeft className="w-4 h-4" />
            Sebelumnya
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Foto berikutnya"
            className={`inline-flex h-11 min-w-[112px] items-center justify-center gap-1 px-4 text-xs font-medium transition ${theme.buttonSecondaryClass}`}
          >
            Berikutnya
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </motion.div>
  );
}
