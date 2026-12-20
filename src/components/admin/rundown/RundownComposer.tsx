"use client";

import { useState, type FormEvent } from "react";
import { Check, Loader2 } from "lucide-react";
import {
  formatRundownTime,
  normalizeRundownInput,
  parseRundownTime,
} from "@/src/lib/rundown-input";
import {
  RUNDOWN_LIMITS,
  RUNDOWN_SIDES,
  RUNDOWN_SIDE_LABELS,
  type RundownItemInput,
  type RundownSide,
} from "@/src/types/rundown";

export function RundownComposer({
  initial,
  submitLabel,
  busy,
  onError,
  onSubmit,
  onCancel,
}: {
  initial?: RundownItemInput;
  submitLabel: string;
  busy: boolean;
  onError: (message: string) => void;
  onSubmit: (value: RundownItemInput) => void;
  onCancel?: () => void;
}) {
  const [side, setSide] = useState<RundownSide>(initial?.side ?? "groom");
  const initialTime = parseRundownTime(initial?.time_label ?? "");
  const [start, setStart] = useState(initialTime.start);
  const [end, setEnd] = useState(initialTime.end);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [note, setNote] = useState(initial?.note ?? "");

  const canSubmit = Boolean(start && end && title.trim());

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = normalizeRundownInput({
      side,
      time_label: formatRundownTime(start, end),
      title,
      note,
    });
    if (!parsed.ok) {
      onError(parsed.error);
      return;
    }
    onSubmit(parsed.value);
  };

  return (
    <form onSubmit={handleSubmit} className="border border-[var(--border)] p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">{onCancel ? "Ubah item rundown" : "Tambah item rundown"}</p>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="text-[11px] font-body text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            Batal
          </button>
        )}
      </div>

      <div>
        <p className="eyebrow mb-2">Sesi</p>
        <div className="flex flex-wrap gap-2">
          {RUNDOWN_SIDES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setSide(option)}
              aria-pressed={side === option}
              disabled={busy}
              className={`px-3 py-1.5 text-xs font-body border transition-colors disabled:opacity-40 ${
                side === option
                  ? "border-[var(--accent)] text-[var(--text-primary)] bg-[var(--bg-secondary)]"
                  : "border-[var(--border)] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {RUNDOWN_SIDE_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div>
          <p className="eyebrow block mb-1">Jam (mulai – selesai)</p>
          <div className="flex items-center gap-2">
            <input
              id="rundown-start"
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              aria-label="Jam mulai"
              disabled={busy}
              className="input-editorial !py-2 min-w-0 flex-1"
            />
            <span aria-hidden="true" className="text-[var(--text-tertiary)] text-sm">
              –
            </span>
            <input
              id="rundown-end"
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              aria-label="Jam selesai"
              disabled={busy}
              className="input-editorial !py-2 min-w-0 flex-1"
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="rundown-title" className="eyebrow block mb-1">
            Kegiatan
          </label>
          <input
            id="rundown-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={RUNDOWN_LIMITS.title}
            placeholder="Mis. Akad Nikah"
            disabled={busy}
            autoComplete="off"
            className="input-editorial !py-2"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="rundown-note" className="eyebrow block mb-1">
            Catatan (opsional)
          </label>
          <input
            id="rundown-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={RUNDOWN_LIMITS.note}
            placeholder="Mis. Gedung serbaguna, lantai 2"
            disabled={busy}
            className="input-editorial !py-2"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={!canSubmit || busy}
        className="btn-editorial-filled !w-auto !px-8 !py-3 inline-flex items-center gap-2"
      >
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        {submitLabel}
      </button>
    </form>
  );
}
