"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { calculateTimeRemaining, type TimeRemaining } from "@/src/lib/countdown";
import { useGuestEvents } from "@/src/hooks/useGuestEvents";
import { useInvitationRuntime, type InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";
import { saveRSVPResponse } from "@/src/lib/rsvp-service";
import { saveWish, fetchWishes } from "@/src/lib/wishes-service";
import { getErrorMessage } from "@/src/lib/errors";
import { OPEN_PHOTOBOOTH_EVENT, PAUSE_AUTOSCROLL_EVENT } from "@/src/lib/floating-bar";
import { themes, themeNames, type ThemeName } from "@/src/data/theme";
import { useTheme } from "@/src/hooks/useTheme";
import {
  initialRSVPForm,
  ATTENDANCE_OPTIONS,
  type RSVPFormData,
} from "@/src/types/rsvp";
import type { EventAttendance } from "@/src/types/event";
import {
  buildMediaStyleCss,
  resolveFontFamilyCss,
} from "@/src/modules/invitations/styles";
import type {
  TemplateCoupleProps,
  TemplateDigitalGiftMethod,
  TemplateDigitalGiftProps,
  TemplateEventItem,
  TemplateEventsProps,
  TemplateGallerySectionItem,
  TemplateOpeningProps,
  TemplatePersonProfile,
  TemplateRsvpProps,
} from "./contracts";

export interface ResolvedCouplePerson {
  roleLabel: string;
  parentLabel: string;
  displayName: string;
  fullName: string;
  monogramInitial: string;
  parents: string[];
  photo: string;
  instagram?: string;
  mediaCss: ReturnType<typeof buildMediaStyleCss>;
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

function pickDisplayName(person: TemplatePersonProfile, fallback: string): string {
  return (
    person.displayName?.trim() ||
    person.shortName?.trim() ||
    person.name?.trim() ||
    fallback
  );
}

export function useResolvedCouple(props: TemplateCoupleProps) {
  const brideSrc = props.bride ?? invitation.couple.bride;
  const groomSrc = props.groom ?? invitation.couple.groom;

  const bride: ResolvedCouplePerson = {
    roleLabel: brideSrc.roleLabel ?? "Mempelai Wanita",
    parentLabel: brideSrc.parentLabel ?? "Putri dari",
    displayName: pickDisplayName(brideSrc, invitation.couple.bride.name),
    fullName: brideSrc.fullName?.trim() || brideSrc.name || invitation.couple.bride.fullName,
    monogramInitial: (brideSrc.monogramInitial || brideSrc.name || "A").charAt(0).toUpperCase(),
    parents: normalizeParents(brideSrc.parents),
    photo: brideSrc.photo || invitation.couple.bride.photo,
    instagram: brideSrc.socialLinks?.instagram || brideSrc.instagram,
    mediaCss: buildMediaStyleCss(brideSrc.mediaStyle),
  };

  const groom: ResolvedCouplePerson = {
    roleLabel: groomSrc.roleLabel ?? "Mempelai Pria",
    parentLabel: groomSrc.parentLabel ?? "Putra dari",
    displayName: pickDisplayName(groomSrc, invitation.couple.groom.name),
    fullName: groomSrc.fullName?.trim() || groomSrc.name || invitation.couple.groom.fullName,
    monogramInitial: (groomSrc.monogramInitial || groomSrc.name || "T").charAt(0).toUpperCase(),
    parents: normalizeParents(groomSrc.parents),
    photo: groomSrc.photo || invitation.couple.groom.photo,
    instagram: groomSrc.socialLinks?.instagram || groomSrc.instagram,
    mediaCss: buildMediaStyleCss(groomSrc.mediaStyle),
  };

  return {
    sectionLabel: props.sectionLabel ?? "Mempelai",
    layoutVariant: props.layoutVariant ?? "side-by-side",
    bride,
    groom,
  };
}

export function useResolvedOpening(props: TemplateOpeningProps) {
  const runtime = useInvitationRuntime();
  const renderMode: InvitationRenderMode =
    props.renderMode ?? runtime.renderMode ?? "published";
  const isEditor = renderMode === "editor";

  const cover = props.cover ?? {
    image: invitation.cover.image,
    label: invitation.cover.label,
    guestGreetingLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openHint: "Ketuk segel untuk membuka",
  };

  const brideRaw = props.bride ?? invitation.couple.bride;
  const groomRaw = props.groom ?? invitation.couple.groom;
  const brideName =
    brideRaw.displayName?.trim() ||
    brideRaw.name.split(" ").slice(-2).join(" ");
  const groomName = groomRaw.displayName?.trim() || groomRaw.name;
  const monogram =
    brideRaw.monogramInitial && groomRaw.monogramInitial
      ? `${brideRaw.monogramInitial}${groomRaw.monogramInitial}`.toUpperCase()
      : `${brideName.charAt(0)}${groomName.charAt(0)}`.toUpperCase();

  return {
    renderMode,
    isEditor,
    cover,
    brideHeading: brideName,
    groomHeading: groomName,
    monogram,
    displayDate: props.displayDate ?? invitation.wedding.displayDate,
    showGuestName: Boolean(
      props.guestName && props.guestName.trim() && props.guestName !== "Tamu"
    ),
    layoutVariant: cover.layoutVariant ?? "editorial",
    customFontCss: resolveFontFamilyCss(cover.fontFamily),
    customTextColor: cover.textColor,
    showCornerFrame: cover.showCornerFrame !== false,
    showFlourish: cover.showFlourish !== false,
    showMonogram: cover.showMonogram !== false,
    coverMediaCss: buildMediaStyleCss(cover.mediaStyle),
  };
}

const DEFAULT_TEMPLATE_EVENTS: TemplateEventItem[] = [
  {
    id: "akad",
    title: invitation.events.akad.title,
    dateISO: invitation.events.akad.dateISO,
    dayName: invitation.events.akad.dayName,
    times: [{ label: "Pukul", value: invitation.events.akad.time }],
    venue: invitation.events.akad.venue,
    address: invitation.events.akad.address,
    mapsUrl: invitation.events.akad.mapsUrl,
  },
  {
    id: "resepsi",
    title: invitation.events.resepsi.title,
    dateISO: invitation.events.resepsi.dateISO,
    dayName: invitation.events.resepsi.dayName,
    times: [
      { label: "Sesi 1", value: invitation.events.resepsi.time },
      { label: "Sesi 2", value: invitation.events.resepsi.time2 },
    ],
    venue: invitation.events.resepsi.venue,
    address: invitation.events.resepsi.address,
    mapsUrl: invitation.events.resepsi.mapsUrl,
  },
];

export function useResolvedEvents(props: TemplateEventsProps) {
  const { invitationSlug } = useInvitationRuntime();
  const { extraEvents, calendarHref: guestCalHref } = useGuestEvents();

  const baseItems = useMemo(
    () => (props.items?.length ? props.items : DEFAULT_TEMPLATE_EVENTS),
    [props.items]
  );

  const items = useMemo(() => {
    if (props.enableGuestExtraEvents === false || extraEvents.length === 0) {
      return baseItems;
    }
    const appended: TemplateEventItem[] = extraEvents.map((ev) => ({
      id: ev.id,
      title: ev.title,
      dateISO: ev.dateISO,
      dayName: ev.dayName,
      times: [{ label: "Waktu", value: ev.time }],
      venue: ev.venue,
      address: ev.address,
      mapsUrl: ev.mapsUrl,
    }));
    return [...baseItems, ...appended];
  }, [baseItems, extraEvents, props.enableGuestExtraEvents]);

  const calendarHref =
    props.calendarHref ??
    (props.enableGuestExtraEvents !== false ? guestCalHref : undefined) ??
    (invitationSlug ? `/i/${invitationSlug}/calendar.ics` : "/calendar.ics");

  return {
    sectionLabel: props.sectionLabel ?? "Acara",
    layoutVariant: props.layoutVariant ?? "split",
    items,
    calendarHref,
  };
}

export function useCountdownClock({
  dateISO = invitation.wedding.date,
  timezone = invitation.wedding.timezone,
}: {
  dateISO?: string;
  timezone?: string;
}) {
  const [timeRemaining, setTimeRemaining] = useState<TimeRemaining | null>(() =>
    calculateTimeRemaining(dateISO, timezone)
  );

  useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setTimeRemaining(calculateTimeRemaining(dateISO, timezone));
    }, 0);
    const timer = window.setInterval(() => {
      setTimeRemaining(calculateTimeRemaining(dateISO, timezone));
    }, 1000);
    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(timer);
    };
  }, [dateISO, timezone]);

  return timeRemaining;
}

export interface RsvpFormErrors {
  name?: string;
  attendance?: string;
  guestCount?: string;
}

export function useRsvpFormController({
  guestName = "",
  mainEventTitle = "Akad Nikah & Resepsi",
  mainEventDateISO = invitation.wedding.date,
  mainEventDayName = invitation.events.akad.dayName,
  enableGuestExtraEvents = true,
}: TemplateRsvpProps) {
  const { invitationSlug, isPreview } = useInvitationRuntime();
  const { slug, extraEvents } = useGuestEvents();
  const rsvpEvents = useMemo(
    () => (enableGuestExtraEvents ? extraEvents.filter((e) => e.rsvp) : []),
    [enableGuestExtraEvents, extraEvents]
  );

  const [formData, setFormData] = useState<RSVPFormData>({
    ...initialRSVPForm,
    name: guestName,
  });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<RsvpFormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const setField = useCallback(
    (name: keyof RSVPFormData, value: string) => {
      setFormData((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    },
    []
  );

  const setEventResponse = useCallback(
    (eventId: string, next: EventAttendance | null) => {
      setFormData((prev) => {
        const nextMap = { ...prev.eventResponses };
        if (next === null) delete nextMap[eventId];
        else nextMap[eventId] = next;
        return { ...prev, eventResponses: nextMap };
      });
    },
    []
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const newErrors: RsvpFormErrors = {};
      if (!formData.name.trim()) newErrors.name = "Nama harus diisi";
      if (!formData.attendance) newErrors.attendance = "Pilih status kehadiran";
      if (
        formData.attendance === "attending" &&
        (!formData.guestCount || parseInt(formData.guestCount, 10) < 1)
      ) {
        newErrors.guestCount = "Jumlah tamu tidak valid";
      }
      setErrors(newErrors);
      if (Object.keys(newErrors).length > 0) return;

      if (isPreview) {
        setSubmitError("Mode pratinjau — konfirmasi tidak disimpan.");
        return;
      }

      setIsLoading(true);
      setSubmitError(null);
      try {
        const visibleIds = new Set(rsvpEvents.map((ev) => ev.id));
        const eventResponses = Object.fromEntries(
          Object.entries(formData.eventResponses).filter(([id]) => visibleIds.has(id))
        );
        await saveRSVPResponse({ ...formData, eventResponses }, slug, invitationSlug ?? "");
        setSubmitted(true);
        window.setTimeout(() => {
          setFormData(initialRSVPForm);
          setSubmitted(false);
        }, 6000);
      } catch (err) {
        setSubmitError(getErrorMessage(err, "Gagal menyimpan konfirmasi. Silakan coba lagi."));
      } finally {
        setIsLoading(false);
      }
    },
    [formData, invitationSlug, isPreview, rsvpEvents, slug]
  );

  return {
    formData,
    errors,
    submitted,
    isLoading,
    submitError,
    rsvpEvents,
    attendanceOptions: ATTENDANCE_OPTIONS,
    mainEventTitle,
    mainEventDateISO,
    mainEventDayName,
    setField,
    setEventResponse,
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

export function formatTemplateWishDate(date: string): string {
  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function useWishesWallController({ guestName = "" }: { guestName?: string }) {
  const { invitationSlug, isPreview } = useInvitationRuntime();
  const [wishes, setWishes] = useState<WishRecord[]>(() =>
    isPreview
      ? [
          {
            id: 1,
            name: "Nadia & Raka",
            message: "Semoga menjadi keluarga sakinah, mawaddah, warahmah selamanya.",
            date: "2026-08-18",
            isPinned: true,
          },
          {
            id: 2,
            name: "Keluarga Besar",
            message: "Selamat menempuh hidup baru, penuh berkah dan kebahagiaan.",
            date: "2026-08-19",
            isPinned: false,
          },
        ]
      : []
  );
  const [newWish, setNewWish] = useState("");
  const [newName, setNewName] = useState(guestName);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(!isPreview);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (isPreview) return;
    let cancelled = false;
    const loadWishes = async () => {
      try {
        setIsFetching(true);
        const result = await fetchWishes(invitationSlug);
        if (cancelled) return;
        if ("notConfigured" in result && result.notConfigured) {
          setUnavailable(true);
        } else if ("notFound" in result && result.notFound) {
          setWishes([]);
        } else if (result.success) {
          setWishes(result.data);
        }
      } catch {
        // silent fallback
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    };
    void loadWishes();
    return () => {
      cancelled = true;
    };
  }, [invitationSlug, isPreview]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!newName.trim() || !newWish.trim()) return;
      if (isPreview) {
        setSubmitError("Mode pratinjau — ucapan tidak disimpan ke server.");
        return;
      }
      setIsLoading(true);
      setSubmitError(null);
      try {
        const result = await saveWish(newName.trim(), newWish.trim(), invitationSlug ?? "");
        if ("notConfigured" in result && result.notConfigured) {
          setUnavailable(true);
          return;
        }
        if (result.success && result.data) {
          setWishes((prev) => [result.data, ...prev]);
          setNewWish("");
          setSubmitted(true);
          window.setTimeout(() => setSubmitted(false), 4000);
        }
      } catch (err) {
        setSubmitError(getErrorMessage(err, "Gagal mengirim ucapan. Silakan coba lagi."));
      } finally {
        setIsLoading(false);
      }
    },
    [invitationSlug, isPreview, newName, newWish]
  );

  return {
    wishes,
    pinnedWishes: wishes.filter((w) => w.isPinned),
    regularWishes: wishes.filter((w) => !w.isPinned),
    newWish,
    setNewWish,
    newName,
    setNewName,
    isLoading,
    isFetching: !isPreview && isFetching,
    submitError,
    submitted,
    unavailable,
    handleSubmit,
  };
}

export function useAutoScrollingWishTrack(scrollerRef: RefObject<HTMLDivElement | null>) {
  const pauseAutoSlideRef = useRef(false);

  useEffect(() => {
    let animationFrame = 0;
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
  }, [scrollerRef]);

  const pause = useCallback(() => {
    pauseAutoSlideRef.current = true;
  }, []);

  const resume = useCallback(() => {
    pauseAutoSlideRef.current = false;
  }, []);

  const scrollByCard = useCallback(
    (direction: 1 | -1) => {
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
    },
    [scrollerRef]
  );

  return useMemo(() => ({ pause, resume, scrollByCard }), [pause, resume, scrollByCard]);
}

export function useDigitalGiftController({
  brideLabel = "Mempelai Wanita",
  groomLabel = "Mempelai Pria",
  methods: methodsProp,
}: Pick<TemplateDigitalGiftProps, "brideLabel" | "groomLabel" | "methods">) {
  const allMethods: TemplateDigitalGiftMethod[] = useMemo(
    () => methodsProp ?? invitation.gift.methods,
    [methodsProp]
  );
  const [isRevealed, setIsRevealed] = useState(false);
  const [activeOwner, setActiveOwner] = useState<"bride" | "groom">("bride");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const ownerMethods = useMemo(
    () => allMethods.filter((m) => m.owner === activeOwner),
    [allMethods, activeOwner]
  );

  const copyValue = useCallback(async (value: string, id: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2200);
    } catch {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2200);
    }
  }, []);

  return {
    owners: [
      { id: "bride" as const, name: brideLabel },
      { id: "groom" as const, name: groomLabel },
    ],
    isRevealed,
    setIsRevealed,
    activeOwner,
    setActiveOwner,
    ownerMethods,
    allMethods,
    copiedId,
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

export function scrollToGameSection() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PAUSE_AUTOSCROLL_EVENT));
  const el = document.getElementById("game");
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

export function resolveGalleryRatioClass(
  aspect?: TemplateGallerySectionItem["aspect"]
): string {
  if (aspect === "tall" || aspect === "portrait") return "aspect-[3/4]";
  if (aspect === "wide" || aspect === "landscape") return "aspect-[16/10]";
  return "aspect-square";
}

export function TemplateGalleryLightbox({
  items,
  selectedIndex,
  onSelectIndex,
}: {
  items: TemplateGallerySectionItem[];
  selectedIndex: number | null;
  onSelectIndex: (next: number | null) => void;
}) {
  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSelectIndex(null);
      else if (e.key === "ArrowLeft") {
        onSelectIndex((selectedIndex - 1 + items.length) % items.length);
      } else if (e.key === "ArrowRight") {
        onSelectIndex((selectedIndex + 1) % items.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [items.length, onSelectIndex, selectedIndex]);

  if (selectedIndex === null || !items[selectedIndex]) return null;
  const active = items[selectedIndex]!;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau foto ${selectedIndex + 1} dari ${items.length}`}
      onClick={() => onSelectIndex(null)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col items-center gap-4"
      >
        <div className="flex w-full items-center justify-between gap-4 text-white">
          <span className="font-body text-xs tracking-widest uppercase tabular-nums opacity-80">
            {selectedIndex + 1} / {items.length}
          </span>
          <button
            type="button"
            onClick={() => onSelectIndex(null)}
            aria-label="Tutup galeri"
            className="inline-flex h-10 w-10 items-center justify-center border border-white/25 bg-black/40 text-white hover:bg-white/15"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative flex w-full flex-1 items-center justify-center overflow-hidden bg-black/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={active.src}
            alt={active.alt}
            referrerPolicy="no-referrer"
            className="max-h-[70vh] w-auto max-w-full object-contain"
          />
        </div>

        <div className="flex w-full items-center justify-between gap-3 text-white">
          <button
            type="button"
            onClick={() =>
              onSelectIndex((selectedIndex - 1 + items.length) % items.length)
            }
            aria-label="Foto sebelumnya"
            className="inline-flex min-h-[40px] items-center gap-1.5 border border-white/25 bg-black/40 px-3 py-1.5 font-body text-xs hover:bg-white/15"
          >
            <ChevronLeft size={15} />
            <span>Sebelumnya</span>
          </button>
          <p className="font-body text-xs text-white/80 truncate text-center flex-1">
            {active.alt}
          </p>
          <button
            type="button"
            onClick={() => onSelectIndex((selectedIndex + 1) % items.length)}
            aria-label="Foto berikutnya"
            className="inline-flex min-h-[40px] items-center gap-1.5 border border-white/25 bg-black/40 px-3 py-1.5 font-body text-xs hover:bg-white/15"
          >
            <span>Berikutnya</span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
