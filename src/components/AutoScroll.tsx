"use client";

import { useEffect, useRef, useState } from "react";
import { PauseCircle, PlayCircle } from "lucide-react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import {
  BAR_BUTTON,
  PAUSE_AUTOSCROLL_EVENT,
  prefersReducedMotion,
  resolveScrollContainer,
} from "@/src/lib/floating-bar";

// Slow, readable pace — roughly 33px/sec at 60fps.
const SCROLL_SPEED = 0.55;

interface AutoScrollProps {
  /** Auto-scroll only runs once the invitation itself is open. */
  enabled: boolean;
}

/**
 * Container-aware auto-scroll toggle. Starts paused in editor, preview, and
 * reduced-motion environments so users stay in full control.
 */
export function AutoScroll({ enabled }: AutoScrollProps) {
  const { renderMode = "published", isPreview } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const active = enabled && !isEditorMode;
  const [isOn, setIsOn] = useState(
    () => renderMode === "published" && !isPreview && !prefersReducedMotion()
  );
  const btnRef = useRef<HTMLButtonElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active || !isOn) return;

    const container = resolveScrollContainer(btnRef.current);

    const tick = () => {
      if (container) {
        const maxScroll = container.scrollHeight - container.clientHeight;
        if (container.scrollTop >= maxScroll - 2) {
          setIsOn(false);
          return;
        }
        container.scrollTop += SCROLL_SPEED;
      } else {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (window.scrollY >= maxScroll - 2) {
          setIsOn(false);
          return;
        }
        window.scrollBy(0, SCROLL_SPEED);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, isOn]);

  useEffect(() => {
    if (!active || !isOn) return;

    const container = resolveScrollContainer(btnRef.current);
    const pause = () => setIsOn(false);

    window.addEventListener("wheel", pause, { passive: true });
    window.addEventListener("touchmove", pause, { passive: true });
    container?.addEventListener("wheel", pause, { passive: true });
    container?.addEventListener("touchmove", pause, { passive: true });
    return () => {
      window.removeEventListener("wheel", pause);
      window.removeEventListener("touchmove", pause);
      container?.removeEventListener("wheel", pause);
      container?.removeEventListener("touchmove", pause);
    };
  }, [active, isOn]);

  useEffect(() => {
    if (isEditorMode) return;
    const pause = () => setIsOn(false);
    window.addEventListener(PAUSE_AUTOSCROLL_EVENT, pause);
    return () => window.removeEventListener(PAUSE_AUTOSCROLL_EVENT, pause);
  }, [isEditorMode]);

  if (!enabled) return null;

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={() => setIsOn((prev) => !prev)}
      className={BAR_BUTTON}
      aria-label={isOn ? "Jeda gulir otomatis" : "Lanjutkan gulir otomatis"}
      aria-pressed={isOn}
    >
      {isOn ? (
        <PauseCircle size={18} strokeWidth={1.5} />
      ) : (
        <PlayCircle size={18} strokeWidth={1.5} />
      )}
    </button>
  );
}
