"use client";

import { useEffect } from "react";

export function usePhotoboothKeyboard(options: {
  enabled: boolean;
  canCapture: boolean;
  onClose: () => void;
  onCapture: () => void;
}) {
  const { enabled, canCapture, onClose, onCapture } = options;

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      // Allow Space/Enter to trigger capture only when focus isn't already on an interactive control.
      if ((event.key === " " || event.key === "Enter") && canCapture) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (
          tag === "button" ||
          tag === "a" ||
          tag === "input" ||
          tag === "select" ||
          tag === "textarea" ||
          target?.getAttribute("role") === "button" ||
          target?.getAttribute("role") === "tab"
        ) {
          return;
        }
        event.preventDefault();
        onCapture();
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [enabled, canCapture, onClose, onCapture]);
}
