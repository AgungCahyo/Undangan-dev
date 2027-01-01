"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Palette, Shuffle, X } from "lucide-react";
import {
  THEME_ROTATION_MINUTES,
  themeNames,
  themes,
} from "@/src/data/theme";
import { useTheme } from "@/src/hooks/useTheme";
import { BAR_BUTTON } from "@/src/lib/floating-bar";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
import { MOTION_REDUCED_TRANSITION, POPOVER_VARIANTS } from "@/src/lib/motion";

/** Isi panel: tombol "Otomatis" + kisi warna. Dipakai di bar tamu dan di admin. */
function ThemePanel() {
  const { currentTheme, mode, setTheme, setAuto, palette } = useTheme();
  const rotates = THEME_ROTATION_MINUTES > 0;

  return (
    <div>
      <div className="flex items-baseline justify-between mb-3">
        <p className="eyebrow">Tema</p>
        <p className="font-body text-[11px] text-[var(--text-tertiary)]">{palette.label}</p>
      </div>

      {rotates && (
        <button
          type="button"
          onClick={setAuto}
          aria-pressed={mode === "auto"}
          className={`flex items-center justify-between gap-3 border px-3 py-2.5 mb-4 text-left transition-colors w-full ${
            mode === "auto"
              ? "border-[var(--accent)] text-[var(--text-primary)]"
              : "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
          }`}
        >
          <span className="flex items-center gap-2 font-body text-xs">
            <Shuffle size={14} strokeWidth={1.5} />
            <span>Otomatis</span>
          </span>
        </button>
      )}

      <div className="grid grid-cols-5 sm:grid-cols-6 gap-1 justify-items-center">
        {themeNames.map((name) => {
          const selected = name === currentTheme;
          return (
            <button
              key={name}
              type="button"
              onClick={() => setTheme(name)}
              title={themes[name].label}
              aria-label={themes[name].label}
              aria-pressed={selected && mode === "manual"}
              className="flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-105"
            >
              <span
                className={`block h-8 w-8 rounded-full border ${
                  selected
                    ? "ring-1 ring-offset-2 ring-[var(--text-primary)] ring-offset-[var(--bg-primary)] border-transparent"
                    : "border-[var(--border)]"
                }`}
                style={{ backgroundColor: themes[name].accent }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Tombol palet untuk FloatingBar tamu; panelnya membuka ke atas. */
export function ThemeMenuButton() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const runtime = useInvitationRuntime();
  const guestTheme = resolveGuestExperienceTheme({
    templateId: runtime.templateId,
    templateVersion: runtime.templateVersion,
  });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={BAR_BUTTON}
        aria-label={open ? "Tutup pilihan tema" : "Pilih tema warna"}
        aria-expanded={open}
      >
        <Palette size={18} strokeWidth={1.5} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="theme-popover"
            role="dialog"
            aria-label="Pilihan tema"
            data-kn-theme-popover={guestTheme.templateId}
            custom="top"
            variants={POPOVER_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={prefersReduced ? MOTION_REDUCED_TRANSITION : undefined}
            style={{
              backgroundColor: guestTheme.surface,
              color: guestTheme.ink,
              borderColor: guestTheme.border,
              borderWidth: guestTheme.borderWidth,
              borderRadius: guestTheme.dialogRadius,
              fontFamily: guestTheme.fontBody,
              transformOrigin: "bottom center",
              boxShadow: guestTheme.hardShadow
                ? `5px 5px 0 ${guestTheme.ink}`
                : "0 12px 30px -14px rgba(0,0,0,0.35)",
            }}
            className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-[min(19rem,calc(100vw-2rem))] border p-4 z-50"
          >
            <ThemePanel />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Pojok kanan atas, hanya di /admin (untuk mencoba tema). Tamu memakai
 * ThemeMenuButton di FloatingBar.
 */
export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();

  if (!pathname?.startsWith("/admin")) return null;

  return (
    <div className="fixed top-4 right-4 z-[60] font-body">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-11 h-11 rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)]/95 text-[var(--text-primary)] flex items-center justify-center hover:border-[var(--accent)] hover:text-[var(--accent)] transition-all active:scale-95"
        aria-label={open ? "Tutup pilihan tema" : "Buka pilihan tema"}
        aria-expanded={open}
      >
        {open ? <X size={16} strokeWidth={1.5} /> : <Palette size={16} strokeWidth={1.5} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="admin-theme-popover"
            custom="bottom"
            variants={POPOVER_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={prefersReduced ? MOTION_REDUCED_TRANSITION : undefined}
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 mt-2 w-[min(19rem,calc(100vw-2rem))] rounded-[14px] border border-[var(--border)] bg-[var(--bg-primary)] p-4 shadow-[0_14px_36px_-14px_rgba(24,18,12,0.28)]"
          >
            <ThemePanel />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
