"use client";

import { useState } from "react";
import { Download, EyeOff, ZoomIn, ZoomOut } from "lucide-react";
import { CornerFrame } from "@/src/components/ui/CornerFrame";
import { Flourish } from "@/src/components/ui/Flourish";
import { invitation } from "@/src/data/invitation";
import {
  RUNDOWN_SIDES,
  RUNDOWN_SIDE_LABELS,
  type RundownItem,
} from "@/src/types/rundown";

/**
 * Print-ready rundown sheet. Everything outside `.rundown-print-area` is
 * hidden by the print stylesheet in app/globals.css.
 */
export function RundownPreview({
  items,
  onClose,
}: {
  items: RundownItem[];
  onClose: () => void;
}) {
  const { groom, bride } = invitation.couple;
  const [zoom, setZoom] = useState(1);
  const changeZoom = (delta: number) =>
    setZoom((current) => Math.min(1.6, Math.max(0.8, +(current + delta).toFixed(1))));

  return (
    <div className="space-y-3">
      <div className="print:hidden flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="eyebrow">Preview rundown</p>
          <p className="text-[11px] font-body text-[var(--text-tertiary)] mt-1">
            Perbesar untuk membaca, lalu Export PDF → pilih “Save as PDF”.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center border border-[var(--border)]">
            <button
              type="button"
              onClick={() => changeZoom(-0.1)}
              disabled={zoom <= 0.8}
              title="Perkecil preview"
              aria-label="Perkecil preview"
              className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30 transition-colors"
            >
              <ZoomOut size={14} />
            </button>
            <span className="px-2 text-[11px] font-body text-[var(--text-secondary)] tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => changeZoom(0.1)}
              disabled={zoom >= 1.6}
              title="Perbesar preview"
              aria-label="Perbesar preview"
              className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30 transition-colors"
            >
              <ZoomIn size={14} />
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-body text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <EyeOff size={13} />
            Tutup preview
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-editorial-filled !w-auto !px-6 !py-2.5 inline-flex items-center gap-2"
          >
            <Download size={13} />
            Export PDF
          </button>
        </div>
      </div>

      <div
        className="rundown-print-area relative bg-[var(--bg-primary)] border border-[var(--border)] p-6 sm:p-10"
        style={{ zoom }}
      >
        <CornerFrame
          className="text-[var(--accent-muted)]"
          insetClassName="inset-3 sm:inset-5"
          markClassName="w-6 h-6 sm:w-8 sm:h-8"
        />
        <header className="text-center">
          <p className="eyebrow mb-4">The Wedding of</p>
          <h3 className="font-display text-[clamp(1.75rem,5vw,2.5rem)] leading-tight text-[var(--text-primary)]">
            {groom.name} <span className="italic text-[var(--accent)]">&</span> {bride.name}
          </h3>
          <Flourish className="mx-auto my-5" />
          <p className="eyebrow text-[var(--text-secondary)]">
            {invitation.wedding.displayDate}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)] mt-2">
            {invitation.events.akad.venue}
          </p>
        </header>

        <div className="mt-10">
          <div className="text-center mb-8">
            <p className="eyebrow !text-xs sm:!text-sm">Susunan Acara</p>
            <span aria-hidden="true" className="block mx-auto w-8 h-px bg-[var(--accent)] mt-4" />
          </div>

          <div className="grid gap-10 sm:grid-cols-2">
            {RUNDOWN_SIDES.map((side, sideIndex) => {
              const group = items.filter((item) => item.side === side);
              return (
                <section
                  key={side}
                  className={
                    sideIndex > 0
                      ? "sm:border-l sm:border-[var(--border-subtle)] sm:pl-8"
                      : ""
                  }
                >
                  <div className="text-center mb-5">
                    <p className="eyebrow !text-[11px] sm:!text-xs text-[var(--text-secondary)]">
                      {RUNDOWN_SIDE_LABELS[side]}
                    </p>
                    <span
                      aria-hidden="true"
                      className="block mx-auto w-6 h-px bg-[var(--accent)] mt-3"
                    />
                  </div>

                  {group.length === 0 ? (
                    <p className="text-center text-[11px] font-body text-[var(--text-tertiary)] py-8">
                      Belum ada item.
                    </p>
                  ) : (
                    <ol>
                      {group.map((item) => (
                        <li
                          key={item.id}
                          className="py-4 sm:py-5 border-b border-[var(--border-subtle)] last:border-b-0 break-inside-avoid"
                        >
                          <span className="font-display text-lg sm:text-xl leading-none text-[var(--accent)] whitespace-nowrap">
                            {item.time_label}
                          </span>
                          <p className="font-body text-base sm:text-lg leading-snug text-[var(--text-primary)] mt-2">
                            {item.title}
                          </p>
                          {item.note && (
                            <p className="font-body text-xs sm:text-sm leading-snug text-[var(--text-tertiary)] mt-1.5">
                              {item.note}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        <footer className="mt-10 text-center">
          <Flourish className="mx-auto mb-4 opacity-60" />
          <p className="font-display italic text-base text-[var(--text-secondary)]">
            Terima kasih atas kehadiran dan doa Anda.
          </p>
        </footer>
      </div>
    </div>
  );
}
