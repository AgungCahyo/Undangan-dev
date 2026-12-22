"use client";

import { useEffect, useRef } from "react";

export interface SectionTabItem<T extends string> {
  key: T;
  label: string;
  count?: number;
}

interface SectionTabsProps<T extends string> {
  items: ReadonlyArray<SectionTabItem<T>>;
  activeKey: T;
  onChange: (key: T) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Shared editorial horizontal tab navigation used across personal dashboard,
 * reseller dashboard, platform admin, and invitation workspace.
 * Supports smooth mobile horizontal scrolling with active-tab auto-reveal.
 */
export function SectionTabs<T extends string>({
  items,
  activeKey,
  onChange,
  ariaLabel,
  className = "",
}: SectionTabsProps<T>) {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const el = activeRef.current;
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
    }
  }, [activeKey]);

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center gap-1 overflow-x-auto snap-x snap-mandatory border-b border-[var(--border-subtle)] -mx-4 px-4 sm:mx-0 sm:px-0 ${className}`}
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <button
            key={item.key}
            ref={isActive ? activeRef : null}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.key)}
            className={`snap-start whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] font-body text-xs sm:text-sm border-b-2 -mb-px transition-colors ${
              isActive
                ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border)]"
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" ? (
              <span
                className={`tabular-nums text-[11px] ${
                  isActive ? "text-[var(--accent)]" : "text-[var(--text-tertiary)]"
                }`}
              >
                ({item.count})
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
