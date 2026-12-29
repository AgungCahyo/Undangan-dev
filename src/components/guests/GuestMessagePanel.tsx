"use client";

import { useRef, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import {
  DEFAULT_INVITATION_MESSAGE_TEMPLATE,
  MESSAGE_PLACEHOLDERS,
  renderGuestInvitationMessage,
} from "@/src/modules/guests/message-template";
import { getErrorMessage } from "@/src/lib/errors";

interface GuestMessagePanelProps {
  template: string;
  canEdit: boolean;
  schemaSupportsExtended: boolean;
  coupleDisplay: string;
  eventDateDisplay: string;
  sampleGuestName: string;
  sampleInviteUrl: string;
  onSaveTemplate: (nextTemplate: string) => Promise<void>;
}

export function GuestMessagePanel({
  template,
  canEdit,
  schemaSupportsExtended,
  coupleDisplay,
  eventDateDisplay,
  sampleGuestName,
  sampleInviteUrl,
  onSaveTemplate,
}: GuestMessagePanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [draft, setDraft] = useState(template);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const isDirty = draft !== template;
  const previewText = renderGuestInvitationMessage({
    template: draft,
    guestName: sampleGuestName,
    coupleDisplay,
    eventDateDisplay,
    inviteUrl: sampleInviteUrl,
  });

  const handleInsertPlaceholder = (placeholder: string) => {
    const el = textareaRef.current;
    if (!el || !canEdit || !schemaSupportsExtended) return;
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + placeholder + draft.slice(end);
    setDraft(next);
    setFeedback(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + placeholder.length, start + placeholder.length);
    });
  };

  const handleSave = async () => {
    if (saving || !canEdit) return;
    setSaving(true);
    setFeedback(null);
    try {
      await onSaveTemplate(draft);
      setFeedback({ kind: "ok", text: "Template pesan undangan berhasil disimpan." });
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal menyimpan template pesan.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="ws-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Template Pesan Undangan</p>
            <p className="font-body text-xs text-[var(--text-secondary)] mt-0.5">
              Satu template berlaku untuk seluruh tamu pada undangan ini dan tetap tersimpan saat
              desain diubah.
            </p>
          </div>
          {!schemaSupportsExtended && (
            <span className="font-body text-xs text-[var(--status-warning)]">
              Mode baca-saja sementara
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="font-body text-xs text-[var(--text-tertiary)]">Sisipkan data otomatis:</p>
          <div className="flex flex-wrap gap-2">
            {MESSAGE_PLACEHOLDERS.map((item) => (
              <button
                key={item.key}
                type="button"
                disabled={!canEdit || !schemaSupportsExtended}
                onClick={() => handleInsertPlaceholder(item.key)}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-1.5 min-h-[44px] sm:min-h-[36px] font-mono text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:opacity-50"
              >
                {item.key}
              </button>
            ))}
          </div>
        </div>

        <textarea
          ref={textareaRef}
          rows={11}
          maxLength={2000}
          readOnly={!canEdit || !schemaSupportsExtended}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setFeedback(null);
          }}
          className="ws-input resize-y font-body !text-base sm:!text-sm leading-relaxed"
        />

        <div className="flex items-center justify-between gap-3 text-xs font-body text-[var(--text-tertiary)]">
          <span className="tabular-nums">{draft.length} / 2000 karakter</span>
          {canEdit && schemaSupportsExtended && (
            <button
              type="button"
              onClick={() => {
                setDraft(DEFAULT_INVITATION_MESSAGE_TEMPLATE);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            >
              <RotateCcw size={12} aria-hidden="true" />
              Gunakan Bawaan
            </button>
          )}
        </div>

        {feedback && (
          <p
            role={feedback.kind === "err" ? "alert" : "status"}
            className={`rounded-xl font-body text-xs border px-3 py-2 ${
              feedback.kind === "err"
                ? "border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]"
                : "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {canEdit && (
          <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={saving || !isDirty || !schemaSupportsExtended}
              onClick={() => void handleSave()}
              className="ws-btn-primary px-5 min-h-[44px] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save size={14} aria-hidden="true" />
              {saving ? "Menyimpan..." : "Simpan Template"}
            </button>
          </div>
        )}
      </div>

      <div className="ws-card p-5 sm:p-6 space-y-4">
        <div>
          <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Pratinjau Pesan WhatsApp</p>
          <p className="font-body text-xs text-[var(--text-secondary)] mt-0.5">
            Contoh tampilan untuk tamu <strong className="font-medium text-[var(--text-primary)]">{sampleGuestName}</strong>.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 whitespace-pre-wrap break-words font-body text-sm leading-relaxed text-[var(--text-primary)]">
          {previewText}
        </div>
        <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
          Pengiriman dilakukan secara manual melalui tautan WhatsApp (<span className="font-mono">wa.me</span>) dari perangkat Anda. Sistem tidak mengirim pesan otomatis dan tidak mencatat status terkirim tanpa konfirmasi Anda.
        </p>
      </div>
    </div>
  );
}
