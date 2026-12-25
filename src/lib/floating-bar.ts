import { WINDOW_EVENTS } from "@/src/constants/events";
import type { InvitationSectionType } from "@/src/modules/invitations/schema";

/**
 * Shared look for every button inside a floating bar.
 * Uses `text-current` so dark toolbars (e.g. Classic Signature v2, Balai Keraton v2,
 * Botanical Sage v2, Rose Terracotta v2, The Noir, The Atelier) keep high contrast.
 */
export const BAR_BUTTON =
  "w-11 h-11 md:w-12 md:h-12 min-w-[44px] min-h-[44px] flex items-center justify-center text-current hover:opacity-80 transition-opacity duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current";

/** The PhotoBooth section listens for this to open the booth modal. */
export const OPEN_PHOTOBOOTH_EVENT = WINDOW_EVENTS.PHOTOBOOTH_OPEN;

/** Game/aksi lain menyuruh auto-scroll berhenti (mis. saat mini game dimulai). */
export const PAUSE_AUTOSCROLL_EVENT = WINDOW_EVENTS.AUTOSCROLL_PAUSE;

/** Canonical DOM target IDs for every navigable invitation section type. */
export const SECTION_TYPE_TARGET_ID: Record<InvitationSectionType | "cover", string> = {
  cover: "top",
  quote: "quote",
  couple: "couple",
  countdown: "countdown",
  events: "events",
  story: "story",
  image_break: "image-break",
  gallery: "gallery",
  rsvp: "rsvp",
  wishes: "wishes",
  catch_the_love: "game",
  digital_gift: "gift",
  closing: "closing",
  custom: "custom",
};

/** Short human-readable Indonesian navigation labels for the FloatingBar drawer. */
export const SECTION_TYPE_NAV_LABEL: Record<InvitationSectionType | "cover", string> = {
  cover: "Sampul",
  quote: "Kutipan",
  couple: "Mempelai",
  countdown: "Hitung Mundur",
  events: "Acara",
  story: "Kisah",
  image_break: "Foto",
  gallery: "Galeri",
  rsvp: "RSVP",
  wishes: "Ucapan",
  catch_the_love: "Game",
  digital_gift: "Hadiah",
  closing: "Penutup",
  custom: "Bagian",
};

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Finds the active vertical scroll container enclosing `anchorEl` (used inside
 * Preview modal / Builder device frames). Returns `null` when the invitation
 * scrolls on the outer `window` (full-page preview & published route).
 */
export function resolveScrollContainer(anchorEl?: Element | null): HTMLElement | null {
  if (typeof window === "undefined") return null;

  let cur: HTMLElement | null = anchorEl instanceof HTMLElement ? anchorEl : null;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const style = window.getComputedStyle(cur);
    const overflowY = style.overflowY;
    const isScrollable =
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      cur.scrollHeight > cur.clientHeight + 2;
    if (isScrollable) {
      return cur;
    }
    cur = cur.parentElement;
  }

  // Fallback check if rendered inside a contained preview shell whose height
  // hasn't finished expanding yet
  const containedRoot = anchorEl?.closest?.('[data-inv-contained="true"]');
  if (containedRoot) {
    let parent: HTMLElement | null = containedRoot.parentElement;
    while (parent && parent !== document.body && parent !== document.documentElement) {
      const oy = window.getComputedStyle(parent).overflowY;
      if (
        (oy === "auto" || oy === "scroll" || oy === "overlay") &&
        parent.scrollHeight > parent.clientHeight + 2
      ) {
        return parent;
      }
      parent = parent.parentElement;
    }
  }

  return null;
}

export interface ScrollToTargetOptions {
  /** Center the target vertically inside the scroll viewport (useful for mini game). */
  center?: boolean;
  /** Pause AutoScroll when navigating explicitly. */
  pauseAutoScroll?: boolean;
  /** Override scroll behavior; defaults to respecting prefers-reduced-motion. */
  behavior?: ScrollBehavior;
}

/**
 * Container-aware navigation helper that scrolls smoothly to any section ID
 * inside EITHER the contained Preview scroll frame OR the outer `window`.
 */
export function scrollToInvitationTarget(
  targetId: string,
  anchorEl?: Element | null,
  options: ScrollToTargetOptions = {}
): boolean {
  if (typeof window === "undefined") return false;

  const { center = false, pauseAutoScroll = true } = options;
  const behavior: ScrollBehavior =
    options.behavior ?? (prefersReducedMotion() ? "auto" : "smooth");

  if (pauseAutoScroll) {
    window.dispatchEvent(new Event(PAUSE_AUTOSCROLL_EVENT));
  }

  const container = resolveScrollContainer(anchorEl);

  if (targetId === "top") {
    if (container) {
      container.scrollTo({ top: 0, behavior });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
    return true;
  }

  const scope: ParentNode = container ?? document;
  const target =
    scope.querySelector<HTMLElement>(`#${CSS.escape(targetId)}`) ??
    document.getElementById(targetId);

  if (!target) return false;

  if (container) {
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const offsetInside = targetRect.top - containerRect.top + container.scrollTop;
    const nextTop = center
      ? offsetInside + targetRect.height / 2 - container.clientHeight / 2
      : offsetInside - 24;
    container.scrollTo({ top: Math.max(0, nextTop), behavior });
  } else {
    const targetRect = target.getBoundingClientRect();
    const nextTop = center
      ? window.scrollY + targetRect.top + targetRect.height / 2 - window.innerHeight / 2
      : window.scrollY + targetRect.top - 24;
    window.scrollTo({ top: Math.max(0, nextTop), behavior });
  }

  return true;
}
