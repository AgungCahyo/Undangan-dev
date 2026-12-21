"use client";

import { useEffect, useRef, useState } from "react";
import { PauseCircle, PlayCircle } from "lucide-react";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { BAR_BUTTON, PAUSE_AUTOSCROLL_EVENT } from "@/src/lib/floating-bar";

// Slow, readable pace — roughly 33px/sec at 60fps.
const SCROLL_SPEED = 0.55;

interface AutoScrollProps {
  /** Auto-scroll only runs once the invitation itself is open. */
  enabled: boolean;
}

/**
 * Auto-scrolls the page once the invitation is opened, with a floating
 * toggle so the guest can pause/resume at any time. Any manual scroll
 * (wheel or touch) pauses it automatically, the same way a guest
 * would expect — it never fights the reader's own input.
 */
export function AutoScroll({ enabled }: AutoScrollProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const active = enabled && !isEditorMode;
  const [isOn, setIsOn] = useState(true);
  const rafRef = useRef<number | null>(null);

  // The scroll loop itself
  useEffect(() => {
    if (!active || !isOn) return;

    const tick = () => {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      if (window.scrollY >= maxScroll - 2) {
        setIsOn(false);
        return;
      }

      window.scrollBy(0, SCROLL_SPEED);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, isOn]);

  // Hand control back to the guest the moment they scroll themselves
  useEffect(() => {
    if (!active || !isOn) return;

    const pause = () => setIsOn(false);

    window.addEventListener("wheel", pause, { passive: true });
    window.addEventListener("touchmove", pause, { passive: true });
    return () => {
      window.removeEventListener("wheel", pause);
      window.removeEventListener("touchmove", pause);
    };
  }, [active, isOn]);

  // Pihak lain (mini game) bisa menghentikan auto-scroll lewat event.
  useEffect(() => {
    if (isEditorMode) return;
    const pause = () => setIsOn(false);
    window.addEventListener(PAUSE_AUTOSCROLL_EVENT, pause);
    return () => window.removeEventListener(PAUSE_AUTOSCROLL_EVENT, pause);
  }, [isEditorMode]);

  if (!enabled) return null;

  return (
    <button
      type="button"
      onClick={() => setIsOn((prev) => !prev)}
      className={BAR_BUTTON}
      aria-label={isOn ? "Pause auto scroll" : "Resume auto scroll"}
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
