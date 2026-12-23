"use client";

import { useState, useEffect, useCallback, startTransition } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  fetchRundownItems,
  createRundownItem,
  updateRundownItem,
  deleteRundownItem,
  reorderRundownItems,
} from "@/src/lib/rundown-service";
import {
  RUNDOWN_SIDES,
  RUNDOWN_SIDE_LABELS,
  type RundownItem,
  type RundownItemInput,
  type RundownSide,
} from "@/src/types/rundown";
import { getErrorMessage } from "@/src/lib/errors";
import { RundownComposer } from "./RundownComposer";
import { RundownPreview } from "./RundownPreview";
import { ConfirmDialog } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

export function RundownManagement() {
  const toast = useToast();
  const [items, setItems] = useState<RundownItem[]>([]);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<RundownItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<RundownItem | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setItems(await fetchRundownItems());
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat rundown acara."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    startTransition(() => {
      load();
    });
  }, [load]);

  const handleAdd = async (value: RundownItemInput) => {
    setBusy("add");
    setError(null);
    setNotice(null);
    try {
      const item = await createRundownItem(value);
      setItems((prev) => [...prev, item]);
      setNotice("Item rundown ditambahkan.");
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menambah item rundown."));
    } finally {
      setBusy(null);
    }
  };

  const handleSaveEdit = async (id: number, value: RundownItemInput) => {
    setBusy(`edit-${id}`);
    setError(null);
    setNotice(null);
    try {
      await updateRundownItem(id, value);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...value } : item))
      );
      setEditingItem(null);
      setNotice("Item rundown diperbarui.");
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyimpan item rundown."));
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = (item: RundownItem) => {
    setConfirmDeleteItem(item);
  };

  const confirmDelete = async () => {
    const item = confirmDeleteItem;
    if (!item) return;
    setBusy(`delete-${item.id}`);
    setError(null);
    setNotice(null);
    try {
      await deleteRundownItem(item.id);
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      if (editingItem?.id === item.id) setEditingItem(null);
      setNotice("Item rundown dihapus.");
      toast.success("Item rundown berhasil dihapus.");
      setConfirmDeleteItem(null);
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menghapus item rundown.");
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(null);
    }
  };

  const handleMove = async (side: RundownSide, index: number, direction: -1 | 1) => {
    const group = items.filter((item) => item.side === side);
    const target = index + direction;
    if (target < 0 || target >= group.length || busy !== null) return;
    const id = group[index].id;
    const ids = group.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];

    setBusy(`move-${id}`);
    setError(null);
    setNotice(null);
    try {
      await reorderRundownItems(ids);
      setItems((prev) =>
        prev.map((item) => {
          const position = ids.indexOf(item.id);
          return position >= 0 ? { ...item, sort_order: position } : item;
        })
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengubah urutan rundown."));
    } finally {
      setBusy(null);
    }
  };

  const showComposerError = (message: string) => {
    setError(message);
    setNotice(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-xl text-[var(--text-primary)]">Rundown Acara</h2>
          <p className="text-xs font-body text-[var(--text-tertiary)] mt-1">
            Pilih sesi (pria/wanita), jam lewat time picker, lalu ketik kegiatannya.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setShowPreview((current) => !current)}
            disabled={items.length === 0}
            title={items.length === 0 ? "Tambahkan item dulu" : "Lihat preview & export PDF"}
            className="inline-flex items-center gap-1.5 text-xs font-body text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-40"
          >
            <Eye size={13} />
            {showPreview ? "Sembunyikan Preview" : "Preview & PDF"}
          </button>
          <button
            type="button"
            onClick={load}
            disabled={busy !== null}
            className="inline-flex items-center gap-1.5 text-xs font-body text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50"
          >
            <RefreshCw size={13} />
            Muat ulang
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-red-50 text-red-700 text-sm font-body">
          <AlertCircle size={16} className="shrink-0" />
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 text-emerald-700 text-sm font-body">
          <Check size={16} className="shrink-0" />
          {notice}
        </div>
      )}

      {showPreview && !isLoading && (
        <RundownPreview items={items} onClose={() => setShowPreview(false)} />
      )}

      {editingItem ? (
        <RundownComposer
          key={`edit-${editingItem.id}`}
          initial={editingItem}
          submitLabel="Simpan perubahan"
          busy={busy === `edit-${editingItem.id}`}
          onError={showComposerError}
          onSubmit={(value) => handleSaveEdit(editingItem.id, value)}
          onCancel={() => setEditingItem(null)}
        />
      ) : (
        <RundownComposer
          key="new"
          submitLabel="Tambah ke rundown"
          busy={busy === "add"}
          onError={showComposerError}
          onSubmit={handleAdd}
        />
      )}

      {isLoading ? (
        <p className="text-center text-sm text-[var(--text-tertiary)] font-body py-12">
          Memuat rundown acara...
        </p>
      ) : items.length === 0 ? (
        <p className="text-center text-sm text-[var(--text-tertiary)] font-body py-12">
          Belum ada item rundown. Isi jam dan kegiatan di atas untuk menambah yang pertama.
        </p>
      ) : (
        <div className="space-y-8">
          {RUNDOWN_SIDES.map((side) => {
            const group = items.filter((item) => item.side === side);
            return (
              <section key={side} className="space-y-3">
                <div className="flex items-center gap-3">
                  <p className="eyebrow whitespace-nowrap">{RUNDOWN_SIDE_LABELS[side]}</p>
                  <span aria-hidden="true" className="h-px flex-1 bg-[var(--border)]" />
                  <span className="text-[11px] font-body text-[var(--text-tertiary)]">
                    {group.length} item
                  </span>
                </div>

                {group.length === 0 ? (
                  <p className="text-center text-xs font-body text-[var(--text-tertiary)] py-6 border border-dashed border-[var(--border)]">
                    Belum ada item di sesi ini.
                  </p>
                ) : (
                  <ol className="space-y-3">
                    {group.map((item, index) => (
                      <li
                        key={item.id}
                        className={`border border-[var(--border)] p-4 sm:p-5 ${
                          editingItem?.id === item.id ? "bg-[var(--bg-secondary)]" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="shrink-0 flex items-center justify-center w-8 h-8 border border-[var(--border)] text-xs font-body text-[var(--text-tertiary)]">
                            {index + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-3 flex-wrap">
                              <span className="font-display text-base text-[var(--accent)] whitespace-nowrap">
                                {item.time_label}
                              </span>
                              <span className="text-sm font-body text-[var(--text-primary)]">
                                {item.title}
                              </span>
                            </div>
                            {item.note && (
                              <p className="text-xs font-body text-[var(--text-tertiary)] mt-1">
                                {item.note}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMove(side, index, -1)}
                              disabled={index === 0 || busy !== null}
                              title="Pindah ke atas"
                              aria-label={`Pindahkan ${item.title} ke atas`}
                              className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30 transition-colors"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(side, index, 1)}
                              disabled={index === group.length - 1 || busy !== null}
                              title="Pindah ke bawah"
                              aria-label={`Pindahkan ${item.title} ke bawah`}
                              className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30 transition-colors"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item);
                                setError(null);
                                setNotice(null);
                              }}
                              disabled={busy !== null}
                              title="Ubah"
                              aria-label={`Ubah ${item.title}`}
                              className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30 transition-colors"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              disabled={busy !== null}
                              title="Hapus"
                              aria-label={`Hapus ${item.title}`}
                              className="p-1.5 text-red-500 hover:text-red-700 disabled:opacity-30 transition-colors"
                            >
                              {busy === `delete-${item.id}` ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Trash2 size={14} />
                              )}
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteItem !== null}
        title="Hapus item rundown?"
        description={`Item "${confirmDeleteItem?.title ?? ""}" akan dihapus secara permanen dari susunan acara.`}
        confirmLabel="Hapus Item"
        destructive
        busy={confirmDeleteItem !== null && busy === `delete-${confirmDeleteItem.id}`}
        onCancel={() => setConfirmDeleteItem(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
