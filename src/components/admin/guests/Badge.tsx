"use client";

import type { ReactNode } from "react";

const BADGE_TONES = {
  ok: "bg-emerald-100 text-emerald-700",
  warn: "bg-amber-100 text-amber-700",
  bad: "bg-red-100 text-red-700",
  accent: "bg-[var(--bg-secondary)] text-[var(--accent)]",
  muted: "bg-[var(--bg-secondary)] text-[var(--text-tertiary)]",
} as const;

export function Badge({ tone, children }: { tone: keyof typeof BADGE_TONES; children: ReactNode }) {
  return (
    <span
      className={`inline-block px-2 py-0.5 text-[10px] uppercase tracking-wider font-body whitespace-nowrap ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  );
}