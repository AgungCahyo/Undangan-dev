"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, Check, Heart, Layers, Search, Sparkles, X } from "lucide-react";
import {
  CONTENT_CATEGORIES,
  COPY_PACKS,
  filterContentLibraryEntries,
  type ContentCategoryId,
  type ContentLibraryEntry,
  type CopyPack,
} from "@/src/modules/content-library/catalog";
import { acquireBodyScrollLock } from "@/src/features/photobooth/utils/scroll-lock";

const FAVORITES_STORAGE_KEY = "kalanikah.content-library.favorites.v1";

function readFavoriteIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    return new Set();
  }
}

function writeFavoriteIds(ids: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

interface ContentLibrarySheetProps {
  open: boolean;
  onClose: () => void;
  initialCategory?: ContentCategoryId | "all";
  initialTab?: "entries" | "packs";
  allowedCategories?: readonly ContentCategoryId[];
  showCopyPacks?: boolean;
  hasExistingText?: boolean;
  title?: string;
  subtitle?: string;
  onSelectEntry: (entry: ContentLibraryEntry) => void;
  onSelectCopyPack?: (pack: CopyPack) => void;
}

/**
 * Shared mobile-first bottom sheet / modal for the KalaNikah Content Library ("Pilih Kata-kata").
 * Safe for personal users, resellers, and invited partner links without exposing any internal billing data.
 */
export function ContentLibrarySheet(props: ContentLibrarySheetProps) {
  if (!props.open) return null;
  return <ContentLibrarySheetBody {...props} />;
}

function ContentLibrarySheetBody({
  open,
  onClose,
  initialCategory = "all",
  initialTab = "entries",
  allowedCategories,
  showCopyPacks = true,
  hasExistingText = false,
  title = "Pilih Kata-kata",
  subtitle = "Gunakan teks siap pakai sebagai titik awal, lalu ubah sesuka Anda.",
  onSelectEntry,
  onSelectCopyPack,
}: ContentLibrarySheetProps) {
  const [activeTab, setActiveTab] = useState<"entries" | "packs">(
    showCopyPacks ? initialTab : "entries"
  );
  const [category, setCategory] = useState<ContentCategoryId | "all">(initialCategory);
  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => readFavoriteIds());
  const [previewPack, setPreviewPack] = useState<CopyPack | null>(null);
  const [pendingApplyPack, setPendingApplyPack] = useState<CopyPack | null>(null);

  useEffect(() => {
    if (!open) return;
    const releaseScrollLock = acquireBodyScrollLock();
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      releaseScrollLock();
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  const visibleCategories = useMemo(() => {
    if (!allowedCategories || allowedCategories.length === 0) return CONTENT_CATEGORIES;
    const allowSet = new Set(allowedCategories);
    return CONTENT_CATEGORIES.filter((c) => allowSet.has(c.id));
  }, [allowedCategories]);

  const filteredEntries = useMemo(() => {
    const base = filterContentLibraryEntries({
      category,
      query,
      favoriteIds,
      onlyFavorites,
    });
    if (!allowedCategories || allowedCategories.length === 0) return base;
    const allowSet = new Set(allowedCategories);
    return base.filter((entry) => allowSet.has(entry.category));
  }, [category, query, favoriteIds, onlyFavorites, allowedCategories]);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      writeFavoriteIds(next);
      return next;
    });
  };

  const handleApplyPack = (pack: CopyPack) => {
    if (!onSelectCopyPack) return;
    if (hasExistingText && !pendingApplyPack) {
      setPendingApplyPack(pack);
      return;
    }
    onSelectCopyPack(pack);
    setPendingApplyPack(null);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="kn-workspace fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ws-card w-full max-w-2xl max-h-[88dvh] sm:max-h-[84dvh] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden bg-[var(--ws-surface)]">
        {/* Grab handle on mobile */}
        <div className="sm:hidden pt-2 flex justify-center shrink-0" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[var(--ws-border)]" />
        </div>
        {/* Header */}
        <div className="px-4 sm:px-5 pt-3 sm:pt-4 pb-3 border-b border-[var(--ws-border-subtle)] flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--ws-soft)] text-[var(--ws-accent)] shrink-0">
                <BookOpen size={16} aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold text-[var(--ws-text)] truncate">{title}</h2>
            </div>
            <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pilihan kata-kata"
            className="inline-flex items-center justify-center h-11 w-11 rounded-xl border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)] shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Mode switch */}
        {showCopyPacks && onSelectCopyPack && (
          <div className="px-4 sm:px-5 pt-3 shrink-0">
            <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-[var(--ws-soft)] p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("entries");
                  setPendingApplyPack(null);
                }}
                className={`min-h-[44px] sm:min-h-[40px] rounded-[9px] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  activeTab === "entries"
                    ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                    : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                }`}
              >
                <Sparkles size={14} aria-hidden="true" />
                Per Bagian
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("packs")}
                className={`min-h-[44px] sm:min-h-[40px] rounded-[9px] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  activeTab === "packs"
                    ? "bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-[var(--ws-shadow-sm)]"
                    : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                }`}
              >
                <Layers size={14} aria-hidden="true" />
                Paket Tulisan
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        {activeTab === "entries" ? (
          <>
            <div className="px-5 pt-3 pb-2 space-y-3 shrink-0 border-b border-[var(--ws-border-subtle)]">
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ws-text-muted)]"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari ayat, salam, doa, atau suasana..."
                    className="ws-input !pl-9 !text-base sm:!text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyFavorites((v) => !v)}
                  aria-pressed={onlyFavorites}
                  className={`min-h-[44px] px-3 rounded-[11px] border text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    onlyFavorites
                      ? "bg-[var(--ws-accent-soft)] border-[var(--ws-accent)] text-[var(--accent-text)]"
                      : "bg-[var(--ws-surface)] border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)]"
                  }`}
                >
                  <Heart
                    size={15}
                    className={onlyFavorites ? "fill-current" : ""}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">Favorit</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setCategory("all")}
                  className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    category === "all"
                      ? "bg-[var(--ws-primary)] text-white"
                      : "bg-[var(--ws-soft)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                  }`}
                >
                  Semua
                </button>
                {visibleCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      category === cat.id
                        ? "bg-[var(--ws-primary)] text-white"
                        : "bg-[var(--ws-soft)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    {cat.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3">
              {filteredEntries.length === 0 ? (
                <div className="ws-card-soft p-8 text-center space-y-2">
                  <p className="text-sm font-medium text-[var(--ws-text)]">
                    Belum ada kata-kata yang cocok
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Coba kata kunci lain atau tampilkan semua kategori.
                  </p>
                </div>
              ) : (
                filteredEntries.map((entry) => {
                  const isFav = favoriteIds.has(entry.id);
                  const categoryMeta = CONTENT_CATEGORIES.find((c) => c.id === entry.category);
                  return (
                    <article
                      key={entry.id}
                      className="rounded-2xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--ws-text-muted)]">
                            {categoryMeta?.shortLabel ?? entry.category}
                            {entry.recommended ? " · Rekomendasi" : ""}
                          </p>
                          <h3 className="text-sm font-semibold text-[var(--ws-text)] mt-0.5">
                            {entry.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(entry.id)}
                          aria-label={isFav ? "Hapus dari favorit" : "Simpan ke favorit"}
                          aria-pressed={isFav}
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl shrink-0 transition-colors ${
                            isFav
                              ? "text-[var(--accent-text)] bg-[var(--ws-accent-soft)]"
                              : "text-[var(--ws-text-muted)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)]"
                          }`}
                        >
                          <Heart
                            size={16}
                            className={isFav ? "fill-current" : ""}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <p className="text-sm text-[var(--ws-text)] leading-relaxed">
                        &ldquo;{entry.text}&rdquo;
                      </p>

                      {entry.source && (
                        <p className="text-xs text-[var(--ws-text-muted)]">
                          Sumber: <span className="font-medium">{entry.source}</span>
                          {entry.translationVersion ? ` · ${entry.translationVersion}` : ""}
                        </p>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectEntry(entry);
                            onClose();
                          }}
                          className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs"
                        >
                          <Check size={14} aria-hidden="true" />
                          Gunakan
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3">
              {COPY_PACKS.map((pack) => {
                const isExpanded = previewPack?.id === pack.id;
                const isPending = pendingApplyPack?.id === pack.id;
                return (
                  <article
                    key={pack.id}
                    className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                      isPending
                        ? "border-[var(--ws-primary)] bg-[var(--ws-accent-soft)]/50"
                        : "border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)]"
                    }`}
                  >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 max-w-md">
                      <h3 className="text-base font-semibold text-[var(--ws-text)]">{pack.name}</h3>
                      <p className="text-xs font-medium text-[var(--accent-text)]">
                        {pack.tagline}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                    {pack.description}
                  </p>

                  {!isExpanded ? (
                    <div className="rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border-subtle)] px-3.5 py-2.5 text-xs text-[var(--ws-text-secondary)] space-y-1">
                      <p className="line-clamp-2 leading-relaxed">
                        <span className="font-semibold text-[var(--ws-text)]">Pembukaan:</span>{" "}
                        &ldquo;{pack.entries.openingQuote.text}&rdquo;
                      </p>
                      <p className="line-clamp-1 text-[var(--ws-text-muted)]">
                        <span className="font-medium text-[var(--ws-text-secondary)]">Penutup:</span>{" "}
                        &ldquo;{pack.entries.closingMessage.text}&rdquo;
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border-subtle)] p-3.5 space-y-2.5 text-xs">
                      <div>
                        <p className="font-semibold text-[var(--ws-text)]">Pembukaan</p>
                        <p className="text-[var(--ws-text-secondary)] mt-0.5 leading-relaxed">
                          &ldquo;{pack.entries.openingQuote.text}&rdquo;
                        </p>
                        {pack.entries.openingQuote.source && (
                          <p className="text-[var(--ws-text-muted)] mt-0.5">
                            {pack.entries.openingQuote.source}
                            {pack.entries.openingQuote.translationVersion
                              ? ` · ${pack.entries.openingQuote.translationVersion}`
                              : ""}
                          </p>
                        )}
                      </div>
                      {pack.entries.eventIntro && (
                        <div className="pt-2 border-t border-[var(--ws-border-subtle)]">
                          <p className="font-semibold text-[var(--ws-text)]">Pengantar Acara</p>
                          <p className="text-[var(--ws-text-secondary)] mt-0.5 leading-relaxed">
                            &ldquo;{pack.entries.eventIntro.text}&rdquo;
                          </p>
                        </div>
                      )}
                      {pack.entries.storyIntro && (
                        <div className="pt-2 border-t border-[var(--ws-border-subtle)]">
                          <p className="font-semibold text-[var(--ws-text)]">Cerita Perjalanan</p>
                          <p className="text-[var(--ws-text-secondary)] mt-0.5 leading-relaxed">
                            &ldquo;{pack.entries.storyIntro.text}&rdquo;
                          </p>
                        </div>
                      )}
                      {pack.entries.thanksNote && (
                        <div className="pt-2 border-t border-[var(--ws-border-subtle)]">
                          <p className="font-semibold text-[var(--ws-text)]">Ucapan Terima Kasih</p>
                          <p className="text-[var(--ws-text-secondary)] mt-0.5 leading-relaxed">
                            &ldquo;{pack.entries.thanksNote.text}&rdquo;
                          </p>
                        </div>
                      )}
                      <div className="pt-2 border-t border-[var(--ws-border-subtle)]">
                        <p className="font-semibold text-[var(--ws-text)]">Penutup</p>
                        <p className="text-[var(--ws-text-secondary)] mt-0.5 leading-relaxed">
                          &ldquo;{pack.entries.closingMessage.text}&rdquo;
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewPack(isExpanded ? null : pack)}
                      className="min-h-[44px] text-xs font-medium text-[var(--ws-text-secondary)] underline underline-offset-4 hover:text-[var(--ws-text)]"
                    >
                      {isExpanded ? "Sembunyikan isi lengkap" : "Lihat isi lengkap"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPack(pack)}
                      className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs"
                    >
                      <Layers size={14} aria-hidden="true" />
                      Gunakan paket ini
                    </button>
                  </div>
                </article>
              );
            })}
            </div>

            {pendingApplyPack && (
              <footer
                data-testid="content-library-pack-confirm"
                className="shrink-0 border-t border-[var(--ws-accent)]/40 bg-[var(--ws-accent-soft)] px-4 sm:px-5 pt-3 space-y-2.5"
                style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">
                    Terapkan paket &ldquo;{pendingApplyPack.name}&rdquo;?
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)] leading-snug">
                    Hanya pembukaan, penutup, dan teks terkait yang berubah. Nama, tanggal, foto, dan tamu aman.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingApplyPack(null)}
                    className="ws-btn-secondary !min-h-[44px] !px-4 !text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPack(pendingApplyPack)}
                    className="ws-btn-primary !min-h-[44px] !px-4 !text-xs flex-1"
                  >
                    Ya, terapkan paket
                  </button>
                </div>
              </footer>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
