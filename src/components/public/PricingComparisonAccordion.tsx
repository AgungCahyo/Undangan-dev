"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Minus } from "lucide-react";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REDUCED_TRANSITION,
  MOTION_SPRING,
} from "@/src/lib/motion";

export interface ComparisonPlanColumn {
  code: string;
  name: string;
  isFree: boolean;
  maxStorageMb: number;
}

export interface ComparisonFeatureRow {
  key: string;
  label: string;
  values: Record<string, boolean>;
}

export function PricingComparisonAccordion({
  plans,
  featureRows,
}: {
  plans: readonly ComparisonPlanColumn[];
  featureRows: readonly ComparisonFeatureRow[];
}) {
  const [open, setOpen] = useState(false);
  const prefersReduced = useReducedMotion();

  const staticRows: ReadonlyArray<{
    label: string;
    getValue: (plan: ComparisonPlanColumn) => string;
    highlight?: boolean;
  }> = [
    {
      label: "Masa aktif publikasi",
      getValue: (p) => (p.isFree ? "Draft gratis" : "12 bulan sejak terbit"),
    },
    {
      label: "Jumlah tamu & RSVP",
      getValue: (p) => (p.isFree ? "Bebas dicoba" : "Tidak dibatasi"),
    },
    {
      label: "Edit konten & ganti desain",
      getValue: () => "Gratis sepuasnya",
      highlight: true,
    },
    {
      label: "Penyimpanan foto & audio",
      getValue: (p) => `${p.maxStorageMb} MB`,
    },
  ];

  return (
    <div className="border-y border-[var(--ed-rule)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[60px] py-5 flex items-center justify-between gap-4 text-left hover:text-[var(--ed-primary)] transition-colors"
      >
        <div>
          <span className="font-display text-2xl sm:text-[26px] font-medium text-[var(--ed-ink)] block leading-tight">
            Rincian fitur &amp; perbandingan lengkap
          </span>
          <span className="text-xs text-[var(--ed-ink-muted)] mt-0.5 block">
            Bandingkan seluruh fitur, masa aktif, dan kapasitas penyimpanan tiap paket
          </span>
        </div>
        <motion.span
          aria-hidden="true"
          animate={{ rotate: open ? 45 : 0 }}
          transition={prefersReduced ? MOTION_REDUCED_TRANSITION : MOTION_SPRING.control}
          className="text-2xl font-light text-[var(--ed-accent)] shrink-0 inline-flex items-center justify-center w-8 h-8"
        >
          +
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={
              prefersReduced
                ? MOTION_REDUCED_TRANSITION
                : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis }
            }
            className="overflow-hidden border-t border-[var(--ed-rule)]"
          >
            {/* Mobile-first stacked comparison (no cramped horizontal table) */}
            <div className="md:hidden divide-y divide-[var(--ed-rule)] py-2">
              {staticRows.map((row) => (
                <div key={row.label} className="py-3.5 space-y-2">
                  <p className="text-xs font-medium text-[var(--ed-ink-muted)]">{row.label}</p>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    {plans.map((plan) => (
                      <div key={plan.code}>
                        <dt className="text-xs text-[var(--ed-ink-muted)]">{plan.name}</dt>
                        <dd
                          className={`mt-0.5 font-medium tabular-nums ${
                            row.highlight ? "text-[var(--status-success)]" : "text-[var(--ed-ink)]"
                          }`}
                        >
                          {row.getValue(plan)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
              {featureRows.map((row) => (
                <div key={row.key} className="py-3.5 space-y-2">
                  <p className="text-xs font-medium text-[var(--ed-ink-muted)]">{row.label}</p>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    {plans.map((plan) => {
                      const enabled = Boolean(row.values[plan.code]);
                      return (
                        <div key={plan.code} className="flex items-center gap-1.5">
                          <dt className="text-xs text-[var(--ed-ink-muted)]">{plan.name}:</dt>
                          <dd
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              enabled ? "text-[var(--status-success)]" : "text-[var(--ed-ink-muted)]"
                            }`}
                          >
                            {enabled ? (
                              <>
                                <Check size={13} aria-hidden="true" />
                                Ada
                              </>
                            ) : (
                              <>
                                <Minus size={13} aria-hidden="true" />
                                Terpisah
                              </>
                            )}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              ))}
            </div>

            {/* Desktop ledger table */}
            <div className="hidden md:block py-4 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--ed-rule-strong)]">
                    <th scope="col" className="py-3 pr-4 text-left font-semibold text-[var(--ed-ink)]">
                      Fitur / Kapasitas
                    </th>
                    {plans.map((plan) => (
                      <th
                        key={plan.code}
                        scope="col"
                        className="px-4 py-3 text-right font-semibold text-[var(--ed-ink)] whitespace-nowrap"
                      >
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ed-rule)]">
                  {staticRows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--ed-ink-soft)]">
                        {row.label}
                      </th>
                      {plans.map((plan) => (
                        <td
                          key={plan.code}
                          className={`px-4 py-3.5 text-right tabular-nums ${
                            row.highlight ? "font-medium text-[var(--status-success)]" : "text-[var(--ed-ink)]"
                          }`}
                        >
                          {row.getValue(plan)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {featureRows.map((row) => (
                    <tr key={row.key}>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--ed-ink-soft)]">
                        {row.label}
                      </th>
                      {plans.map((plan) => {
                        const enabled = Boolean(row.values[plan.code]);
                        return (
                          <td key={plan.code} className="px-4 py-3.5 text-right whitespace-nowrap">
                            <span
                              className={
                                enabled
                                  ? "font-medium text-[var(--status-success)]"
                                  : "text-[var(--ed-ink-muted)]"
                              }
                            >
                              {enabled ? "Tersedia" : "Tidak termasuk"}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
