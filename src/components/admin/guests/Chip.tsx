"use client";

import type { ReactNode } from "react";

export function Chip({
  active,
  onClick,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count?: number;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`px-3 py-1.5 text-xs font-body border transition-colors ${
        active
          ? "border-[var(--accent)] text-[var(--text-primary)] bg-[var(--bg-secondary)]"
          : "border-[var(--border)] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
      }`}
    >
      {children}
      {count !== undefined && <span className="ml-1.5 text-[var(--text-tertiary)]">{count}</span>}
    </button>
  );
}