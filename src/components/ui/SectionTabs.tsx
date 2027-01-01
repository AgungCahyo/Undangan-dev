"use client";

import { useEffect, useId, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MOTION_REDUCED_TRANSITION, MOTION_SPRING } from "@/src/lib/motion";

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
 * Supports smooth mobile horizontal scrolling, active-tab auto-reveal,
 * shared-layout animated underline indicator, and keyboard Arrow/Home/End navigation.
 */
export function SectionTabs<T extends string>({
  items,
  activeKey,
  onChange,
  ariaLabel,
  className = "",
}: SectionTabsProps<T>) {
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const indicatorId = useId();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const el = activeRef.current;
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({
        inline: "nearest",
        block: "nearest",
        behavior: prefersReduced ? "auto" : "smooth",
      });
    }
  }, [activeKey, prefersReduced]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length === 0) return;
    let nextIndex = -1;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % items.length;
    else if (e.key === "ArrowLeft") nextIndex = (index - 1 + items.length) % items.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = items.length - 1;
    if (nextIndex < 0) return;
    e.preventDefault();
    const nextItem = items[nextIndex];
    if (!nextItem) return;
    onChange(nextItem.key);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center gap-1 overflow-x-auto snap-x snap-mandatory border-b border-[var(--border-subtle)] -mx-4 px-4 sm:mx-0 sm:px-0 ${className}`}
    >
      {items.map((item, idx) => {
        const isActive = item.key === activeKey;
        return (
          <button
            key={item.key}
            ref={(el) => {
              tabRefs.current[idx] = el;
              if (isActive) activeRef.current = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.key)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative snap-start whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] font-body text-xs sm:text-sm -mb-px transition-colors active:scale-[0.985] ${
              isActive
                ? "text-[var(--text-primary)] font-medium"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" ? (
              <span
                className={`tabular-nums text-[11px] transition-colors ${
                  isActive ? "text-[var(--accent)]" : "text-[var(--text-tertiary)]"
                }`}
              >
                ({item.count})
              </span>
            ) : null}
            {isActive ? (
              <motion.span
                layoutId={`kn-tab-indicator-${indicatorId}`}
                aria-hidden="true"
                transition={prefersReduced ? MOTION_REDUCED_TRANSITION : MOTION_SPRING.tab}
                className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-[var(--text-primary)]"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
