"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil } from "lucide-react";
import {
  RUNDOWN_SIDE_LABELS,
  type RundownItem,
  type RundownSide,
} from "@/src/types/rundown";
import { getErrorMessage } from "@/src/lib/errors";

interface InvitationRundownTabProps {
  invitationId: string;
  canEdit: boolean;
}

export function InvitationRundownTab({ invitationId, canEdit }: InvitationRundownTabProps) {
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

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
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menambah agenda rundown."));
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
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memperbarui agenda."));
    }
  };

  const handleDelete = async (id: number) => {
    if (!canEdit) return;
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/rundown`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menghapus agenda.");
      setItems((prev) => prev.filter((it) => it.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menghapus agenda."));
    }
  };

  return (
    <section className="space-y-6">
      {error && (
        <p
          role="alert"
          className="border border-red-200 bg-red-50 px-4 py-3 font-body text-xs text-red-700"
        >
          {error}
        </p>
      )}

      {canEdit && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
        >
          <p className="eyebrow text-[var(--accent)]">Tambah Agenda Rundown</p>
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label className="eyebrow block mb-1">Sesi</label>
              <select
                value={side}
                onChange={(e) => setSide(e.target.value as RundownSide)}
                className="input-editorial"
              >
                <option value="groom">{RUNDOWN_SIDE_LABELS.groom}</option>
                <option value="bride">{RUNDOWN_SIDE_LABELS.bride}</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="eyebrow block mb-1">Waktu</label>
              <input
                type="text"
                required
                maxLength={20}
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                placeholder="08:00 - 09:30"
                className="input-editorial tabular-nums"
              />
            </div>
            <div className="sm:col-span-6">
              <label className="eyebrow block mb-1">Judul Agenda</label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Akad Nikah & Ijab Kabul"
                className="input-editorial"
              />
            </div>
            <div className="sm:col-span-12">
              <label className="eyebrow block mb-1">Catatan (Opsional)</label>
              <input
                type="text"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="PIC, lokasi ruang, atau kebutuhan teknis."
                className="input-editorial"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !timeLabel.trim() || !title.trim()}
              className="btn-editorial-filled inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
            >
              <Plus size={14} />
              {submitting ? "Menyimpan..." : "Tambah Agenda"}
            </button>
          </div>
        </form>
      )}

      <div className="border border-[var(--border)] bg-[var(--bg-elevated)] divide-y divide-[var(--border-subtle)]">
        {loading ? (
          <p className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
            Memuat rundown acara...
          </p>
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
                <p className="eyebrow text-[var(--accent)]">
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
                            <p className="font-display text-xl text-[var(--text-primary)]">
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
                                className="inline-flex items-center gap-1 border border-[var(--border-subtle)] px-2.5 py-1 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
                              >
                                <Pencil size={11} />
                                {isEditing ? "Tutup" : "Edit"}
                              </button>
                              {confirmDeleteId === item.id ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(item.id)}
                                  className="border border-red-600 bg-red-600 px-2.5 py-1 font-body text-xs text-white whitespace-nowrap"
                                >
                                  Konfirmasi Hapus
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  aria-label={`Hapus ${item.title}`}
                                  className="border border-[var(--border-subtle)] p-1.5 text-[var(--text-tertiary)] hover:text-red-700"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {isEditing && canEdit && (
                          <div className="grid gap-3 sm:grid-cols-12 pt-2 border-t border-[var(--border-subtle)]">
                            <div className="sm:col-span-3">
                              <select
                                value={editSide}
                                onChange={(e) => setEditSide(e.target.value as RundownSide)}
                                className="input-editorial"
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
                                className="input-editorial tabular-nums"
                              />
                            </div>
                            <div className="sm:col-span-6">
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="input-editorial"
                              />
                            </div>
                            <div className="sm:col-span-12">
                              <input
                                type="text"
                                value={editNote}
                                onChange={(e) => setEditNote(e.target.value)}
                                placeholder="Catatan"
                                className="input-editorial"
                              />
                            </div>
                            <div className="sm:col-span-12 flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="btn-editorial !w-auto !py-1.5 !px-3.5"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleSaveEdit(item.id)}
                                className="btn-editorial-filled !w-auto !py-1.5 !px-4"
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
    </section>
  );
}
