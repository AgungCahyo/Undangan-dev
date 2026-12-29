"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil } from "lucide-react";
import {
  RUNDOWN_SIDE_LABELS,
  type RundownItem,
  type RundownSide,
} from "@/src/types/rundown";
import { getErrorMessage } from "@/src/lib/errors";
import { ConfirmDialog, LoadingRows } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

interface InvitationRundownTabProps {
  invitationId: string;
  canEdit: boolean;
}

export function InvitationRundownTab({ invitationId, canEdit }: InvitationRundownTabProps) {
  const toast = useToast();
  const [items, setItems] = useState<RundownItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [side, setSide] = useState<RundownSide>("groom");
  const [timeLabel, setTimeLabel] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTimeLabel, setEditTimeLabel] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editSide, setEditSide] = useState<RundownSide>("groom");
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/rundown`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as {
          items?: RundownItem[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat rundown acara.");
        setItems(json.items ?? []);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, "Gagal memuat rundown acara."));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [invitationId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/rundown`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          side,
          time_label: timeLabel.trim(),
          title: title.trim(),
          note: note.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        item?: RundownItem;
        error?: string;
      };
      if (!res.ok || !json.item) throw new Error(json.error || "Gagal menambah agenda rundown.");
      setItems((prev) => [...prev, json.item!]);
      setTimeLabel("");
      setTitle("");
      setNote("");
      toast.success("Agenda rundown ditambahkan.");
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menambah agenda rundown.");
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (item: RundownItem) => {
    setEditingId(item.id);
    setEditSide(item.side);
    setEditTimeLabel(item.time_label);
    setEditTitle(item.title);
    setEditNote(item.note);
  };

  const handleSaveEdit = async (id: number) => {
    if (!canEdit) return;
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/rundown`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          side: editSide,
          time_label: editTimeLabel.trim(),
          title: editTitle.trim(),
          note: editNote.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        item?: RundownItem;
        error?: string;
      };
      if (!res.ok || !json.item) throw new Error(json.error || "Gagal memperbarui agenda.");
      setItems((prev) => prev.map((it) => (it.id === id ? json.item! : it)));
      setEditingId(null);
      toast.success("Agenda rundown diperbarui.");
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal memperbarui agenda.");
      setError(msg);
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!canEdit || !deleteTarget || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/rundown`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menghapus agenda.");
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      toast.success(`Agenda "${deleteTarget.title}" dihapus.`);
      setDeleteTarget(null);
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menghapus agenda.");
      setError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-6">
      {error && (
        <p
          role="alert"
          className="border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] px-4 py-3 font-body text-xs text-[var(--status-error)]"
        >
          {error}
        </p>
      )}

      {canEdit && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="ws-card p-5 sm:p-6 space-y-4"
        >
          <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Tambah Agenda Rundown</p>
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label className="font-body text-xs font-medium text-[var(--text-secondary)] block mb-1">Sesi</label>
              <select
                value={side}
                onChange={(e) => setSide(e.target.value as RundownSide)}
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              >
                <option value="groom">{RUNDOWN_SIDE_LABELS.groom}</option>
                <option value="bride">{RUNDOWN_SIDE_LABELS.bride}</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="font-body text-xs font-medium text-[var(--text-secondary)] block mb-1">Waktu</label>
              <input
                type="text"
                required
                maxLength={20}
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                placeholder="08:00 - 09:30"
                className="ws-input !text-base sm:!text-sm min-h-[44px] tabular-nums"
              />
            </div>
            <div className="sm:col-span-6">
              <label className="font-body text-xs font-medium text-[var(--text-secondary)] block mb-1">Judul Agenda</label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Akad Nikah & Ijab Kabul"
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              />
            </div>
            <div className="sm:col-span-12">
              <label className="font-body text-xs font-medium text-[var(--text-secondary)] block mb-1">Catatan (Opsional)</label>
              <input
                type="text"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="PIC, lokasi ruang, atau kebutuhan teknis."
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !timeLabel.trim() || !title.trim()}
              className="ws-btn-primary inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[44px] px-5 disabled:opacity-50"
            >
              <Plus size={14} />
              {submitting ? "Menyimpan..." : "Tambah Agenda"}
            </button>
          </div>
        </form>
      )}

      <div className="ws-card overflow-hidden divide-y divide-[var(--border-subtle)]">
        {loading ? (
          <div className="p-4 sm:p-5">
            <LoadingRows rows={3} />
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
            Belum ada agenda rundown untuk undangan ini.
          </p>
        ) : (
          (["groom", "bride"] as const).map((groupSide) => {
            const group = items.filter((it) => it.side === groupSide);
            if (group.length === 0) return null;
            return (
              <div key={groupSide} className="p-5 space-y-3">
                <p className="font-body text-xs font-semibold text-[var(--accent-text)]">
                  {RUNDOWN_SIDE_LABELS[groupSide]} ·{" "}
                  <span className="tabular-nums">{group.length}</span> agenda
                </p>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {group.map((item) => {
                    const isEditing = editingId === item.id;
                    return (
                      <div key={item.id} className="py-3 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-0.5 min-w-0">
                            <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                              {item.time_label}
                            </p>
                            <p className="font-body text-base font-semibold text-[var(--text-primary)]">
                              {item.title}
                            </p>
                            {item.note && (
                              <p className="font-body text-xs text-[var(--text-secondary)]">
                                {item.note}
                              </p>
                            )}
                          </div>
                          {canEdit && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  isEditing ? setEditingId(null) : startEdit(item)
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] min-h-[44px] sm:min-h-[34px] px-3 py-1 font-body text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
                              >
                                <Pencil size={11} />
                                {isEditing ? "Tutup" : "Edit"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({ id: item.id, title: item.title })
                                }
                                aria-label={`Hapus ${item.title}`}
                                className="rounded-lg border border-[var(--border-subtle)] min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:border-[var(--status-error)]/40"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditing && canEdit && (
                          <div className="grid gap-3 sm:grid-cols-12 pt-2 border-t border-[var(--border-subtle)]">
                            <div className="sm:col-span-3">
                              <select
                                value={editSide}
                                onChange={(e) => setEditSide(e.target.value as RundownSide)}
                                className="ws-input !text-base sm:!text-sm min-h-[44px] sm:min-h-[42px]"
                              >
                                <option value="groom">{RUNDOWN_SIDE_LABELS.groom}</option>
                                <option value="bride">{RUNDOWN_SIDE_LABELS.bride}</option>
                              </select>
                            </div>
                            <div className="sm:col-span-3">
                              <input
                                type="text"
                                value={editTimeLabel}
                                onChange={(e) => setEditTimeLabel(e.target.value)}
                                className="ws-input !text-base sm:!text-sm min-h-[44px] sm:min-h-[42px] tabular-nums"
                              />
                            </div>
                            <div className="sm:col-span-6">
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="ws-input !text-base sm:!text-sm min-h-[44px] sm:min-h-[42px]"
                              />
                            </div>
                            <div className="sm:col-span-12">
                              <input
                                type="text"
                                value={editNote}
                                onChange={(e) => setEditNote(e.target.value)}
                                placeholder="Catatan"
                                className="ws-input !text-base sm:!text-sm min-h-[44px] sm:min-h-[42px]"
                              />
                            </div>
                            <div className="sm:col-span-12 flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="ws-btn-secondary min-h-[44px] sm:min-h-[38px] px-4 text-xs"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleSaveEdit(item.id)}
                                className="ws-btn-primary min-h-[44px] sm:min-h-[38px] px-4 text-xs"
                              >
                                Simpan
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Hapus agenda "${deleteTarget.title}"?` : "Hapus agenda?"}
        description="Agenda rundown yang dihapus tidak dapat dikembalikan."
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        destructive
        busy={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDelete()}
      />
    </section>
  );
}
