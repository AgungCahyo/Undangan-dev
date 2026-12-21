"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  Link2,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { STARTER_TEMPLATES, type StarterTemplateKey } from "@/src/modules/invitations/starter";
import { themes } from "@/src/data/theme";
import type {
  DashboardInvitationSummary,
  WorkspaceSummary,
} from "@/src/modules/invitations/supabase-repository";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import {
  EmptyState,
  InlineFeedback,
  StatusText,
  type StatusTone,
} from "@/src/components/ui/primitives";

interface DashboardClientProps {
  userEmail: string;
  workspaces: WorkspaceSummary[];
  initialInvitations: DashboardInvitationSummary[];
  schemaError?: string;
  initialTemplateKey?: StarterTemplateKey;
}

function slugifySuggestion(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function getInvitationStatus(inv: DashboardInvitationSummary): {
  label: string;
  tone: StatusTone;
  nextAction: string;
} {
  if (inv.status === "archived") {
    return {
      label: "Diarsipkan",
      tone: "neutral",
      nextAction: "Undangan tidak tayang publik; data tamu & riwayat tetap tersimpan",
    };
  }
  if (inv.status === "suspended") {
    return {
      label: "Ditangguhkan",
      tone: "error",
      nextAction: "Hubungi dukungan untuk informasi lebih lanjut",
    };
  }
  if (inv.status === "published" && inv.hasUnpublishedChanges) {
    return {
      label: "Terbit · Ada Perubahan Belum Terbit",
      tone: "warning",
      nextAction: "Tinjau perubahan draft & terbitkan ulang",
    };
  }
  if (inv.status === "published") {
    return {
      label: "Terbit",
      tone: "success",
      nextAction: "Siap dibagikan ke tamu & pantau RSVP",
    };
  }
  return {
    label: "Draft",
    tone: "neutral",
    nextAction: "Lengkapi desain & checklist untuk menerbitkan",
  };
}

export function DashboardClient({
  userEmail,
  workspaces,
  initialInvitations,
  schemaError,
  initialTemplateKey,
}: DashboardClientProps) {
  const router = useRouter();
  const [invitations, setInvitations] = useState<DashboardInvitationSummary[]>(initialInvitations);
  const [showCreate, setShowCreate] = useState(
    Boolean(initialTemplateKey) || (initialInvitations.length === 0 && !schemaError)
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft" | "archived">("all");
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [editingSlugId, setEditingSlugId] = useState<string | null>(null);
  const [slugDraft, setSlugDraft] = useState("");
  const [savingSlugId, setSavingSlugId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [starterKey, setStarterKey] = useState<StarterTemplateKey>(
    initialTemplateKey ?? "botanical-sage"
  );
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [weddingDate, setWeddingDate] = useState("2027-02-14");
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeWorkspace = workspaces[0];

  const stats = useMemo(() => {
    const active = invitations.filter((i) => i.status !== "archived");
    const published = active.filter((i) => i.status === "published").length;
    const draft = active.filter((i) => i.status === "draft").length;
    const archived = invitations.length - active.length;
    const pendingChanges = active.filter(
      (i) => i.status === "published" && i.hasUnpublishedChanges
    ).length;
    return { total: active.length, published, draft, archived, pendingChanges };
  }, [invitations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invitations.filter((inv) => {
      if (statusFilter === "all" && inv.status === "archived") return false;
      if (statusFilter === "published" && inv.status !== "published") return false;
      if (statusFilter === "draft" && inv.status !== "draft") return false;
      if (statusFilter === "archived" && inv.status !== "archived") return false;
      if (!q) return true;
      return (
        inv.title.toLowerCase().includes(q) ||
        inv.slug.toLowerCase().includes(q)
      );
    });
  }, [invitations, search, statusFilter]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifySuggestion(val));
    }
  };

  const handleCopyLink = async (inv: DashboardInvitationSummary) => {
    const url = `${window.location.origin}/i/${inv.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(inv.id);
      setTimeout(() => setCopiedId((prev) => (prev === inv.id ? null : prev)), 2200);
    } catch {
      setError(`Tidak dapat menyalin otomatis. Tautan publik Anda: ${url}`);
    }
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace?.id,
          slug: slug.trim().toLowerCase(),
          title: title.trim(),
          starterKey,
          brideName: brideName.trim() || undefined,
          groomName: groomName.trim() || undefined,
          weddingDate: weddingDate || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        invitation?: DashboardInvitationSummary;
        error?: string;
      };
      if (!res.ok || !json.invitation) {
        throw new Error(json.error || "Gagal membuat undangan.");
      }

      setInvitations((prev) => [json.invitation!, ...prev]);
      router.push(`/dashboard/${json.invitation.id}`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal membuat undangan baru."));
      setSubmitting(false);
    }
  };

  const handleArchive = async (inv: DashboardInvitationSummary) => {
    if (archivingId || inv.isLegacyRoot) return;
    setArchivingId(inv.id);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${inv.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive" }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengarsipkan undangan.");
      }
      setInvitations((prev) =>
        prev.map((item) => (item.id === inv.id ? { ...item, status: "archived" } : item))
      );
      setConfirmArchiveId(null);
      setNotice(`Undangan "${inv.title}" diarsipkan. Anda dapat memulihkannya kapan saja dari tab Diarsipkan.`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengarsipkan undangan."));
    } finally {
      setArchivingId(null);
    }
  };

  const handleRestore = async (inv: DashboardInvitationSummary) => {
    if (restoringId) return;
    setRestoringId(inv.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${inv.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore" }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Gagal memulihkan undangan.");
      }
      setInvitations((prev) =>
        prev.map((item) => (item.id === inv.id ? { ...item, status: "draft" } : item))
      );
      setNotice(`Undangan "${inv.title}" dipulihkan sebagai Draft.`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memulihkan undangan."));
    } finally {
      setRestoringId(null);
    }
  };

  const handleDuplicate = async (inv: DashboardInvitationSummary) => {
    if (duplicatingId) return;
    setDuplicatingId(inv.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${inv.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        invitation?: DashboardInvitationSummary;
        error?: string;
      };
      if (!res.ok || !json.invitation) {
        throw new Error(json.error || "Gagal menduplikasi undangan.");
      }
      setInvitations((prev) => [json.invitation!, ...prev]);
      setStatusFilter("all");
      setNotice(
        `Salinan draft "${json.invitation.title}" berhasil dibuat (/i/${json.invitation.slug}). Data tamu & paket tidak ikut disalin.`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menduplikasi undangan."));
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleSaveSlug = async (inv: DashboardInvitationSummary) => {
    const clean = slugDraft.trim().toLowerCase();
    if (!clean || savingSlugId) return;
    setSavingSlugId(inv.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${inv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: clean }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        slug?: string;
        previousSlug?: string;
        error?: string;
      };
      if (!res.ok || !json.slug) {
        throw new Error(json.error || "Gagal memperbarui alamat tautan.");
      }
      setInvitations((prev) =>
        prev.map((item) => (item.id === inv.id ? { ...item, slug: json.slug! } : item))
      );
      setEditingSlugId(null);
      setSlugDraft("");
      setNotice(
        inv.status === "published" && json.previousSlug && json.previousSlug !== json.slug
          ? `Alamat tautan diubah ke /i/${json.slug}. Tautan lama /i/${json.previousSlug} otomatis dialihkan.`
          : `Alamat tautan berhasil diubah ke /i/${json.slug}.`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memperbarui alamat tautan."));
    } finally {
      setSavingSlugId(null);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
    router.refresh();
  };

  const previewSlug = slug.trim().toLowerCase() || "nama-pasangan";

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/"
              className="font-display text-xl text-[var(--text-primary)] hover:text-[var(--accent)] whitespace-nowrap shrink-0"
            >
              {BRAND_NAME}
            </Link>
            <span aria-hidden="true" className="text-[var(--border)]">
              /
            </span>
            <div className="min-w-0">
              <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                {activeWorkspace?.name || "Ruang Kerja Undangan"}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-light text-[var(--text-primary)] leading-tight truncate">
                Dashboard
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/dashboard/billing" className="btn-editorial-sm min-h-[38px]">
              Paket & Tagihan
            </Link>
            <span className="font-body text-xs text-[var(--text-tertiary)] hidden md:inline max-w-[180px] truncate">
              {userEmail}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="btn-editorial-sm min-h-[38px]"
            >
              <LogOut size={13} strokeWidth={1.7} aria-hidden="true" />
              <span className="hidden sm:inline">{signingOut ? "Keluar..." : "Keluar"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
        {schemaError ? (
          <InlineFeedback kind="warning" message={`Konfigurasi database diperlukan: ${schemaError}`} />
        ) : (
          <>
            {/* Compact unboxed workspace summary strip */}
            <section
              aria-label="Ringkasan ruang kerja"
              className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-[var(--border-subtle)] pb-6"
            >
              <div>
                <p className="eyebrow text-[10px]">Total Undangan</p>
                <p className="font-display text-3xl text-[var(--text-primary)] tabular-nums mt-0.5">
                  {stats.total}
                </p>
              </div>
              <div>
                <p className="eyebrow text-[10px]">Terbit Publik</p>
                <p className="font-display text-3xl text-[var(--status-success)] tabular-nums mt-0.5">
                  {stats.published}
                </p>
              </div>
              <div>
                <p className="eyebrow text-[10px]">Draft</p>
                <p className="font-display text-3xl text-[var(--text-secondary)] tabular-nums mt-0.5">
                  {stats.draft}
                </p>
              </div>
              <div>
                <p className="eyebrow text-[10px]">Draft Belum Terbit</p>
                <p className="font-display text-3xl text-[var(--status-warning)] tabular-nums mt-0.5">
                  {stats.pendingChanges}
                </p>
              </div>
            </section>

            {/* Primary action bar */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                  Daftar Undangan Anda
                </h2>
                <p className="font-body text-sm text-[var(--text-secondary)]">
                  Suntingan tersimpan otomatis sebagai draft dan hanya tayang ke tamu setelah Anda
                  menekan Publikasikan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link href="/templates" className="btn-editorial-sm min-h-[40px]">
                  Galeri Template
                </Link>
                <button
                  type="button"
                  onClick={() => setShowCreate((prev) => !prev)}
                  className="btn-editorial-filled inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 !w-auto !py-2.5 !px-5 min-h-[40px]"
                >
                  <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
                  {showCreate ? "Tutup Form" : "Buat Undangan"}
                </button>
              </div>
            </div>

            {showCreate && (
              <section
                aria-label="Buat undangan baru"
                className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-7 space-y-6"
              >
                <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <div className="flex items-center gap-2 text-[var(--accent)]">
                    <Sparkles size={15} strokeWidth={1.7} aria-hidden="true" />
                    <p className="eyebrow !mb-0 text-[var(--accent)]">Undangan Baru dari Template</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    aria-label="Tutup form pembuatan undangan"
                    className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>

                <form onSubmit={handleCreate} className="space-y-6">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {STARTER_TEMPLATES.map((tpl) => {
                      const active = starterKey === tpl.key;
                      const palette = themes[tpl.theme];
                      return (
                        <button
                          key={tpl.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setStarterKey(tpl.key)}
                          className={`text-left border p-4 transition-colors ${
                            active
                              ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-display text-lg text-[var(--text-primary)]">
                              {tpl.label}
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-body text-[11px] text-[var(--text-tertiary)]">
                              <span
                                aria-hidden="true"
                                className="h-2.5 w-2.5 border border-[var(--border)]"
                                style={{ backgroundColor: palette.accent }}
                              />
                              {palette.label}
                            </span>
                          </div>
                          <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                            {tpl.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="create-title" className="eyebrow block mb-1.5">
                        Judul Undangan
                      </label>
                      <input
                        id="create-title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        placeholder="Mis. Rina & Bagas Wedding"
                        maxLength={120}
                        className="input-box"
                      />
                    </div>
                    <div>
                      <label htmlFor="create-slug" className="eyebrow block mb-1.5">
                        Alamat Tautan Undangan
                      </label>
                      <input
                        id="create-slug"
                        type="text"
                        required
                        value={slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          setSlug(e.target.value.toLowerCase());
                        }}
                        placeholder="rina-bagas"
                        maxLength={81}
                        className="input-box font-mono text-sm"
                      />
                      <p className="mt-1 font-mono text-[11px] text-[var(--text-tertiary)] truncate">
                        Pratinjau tautan: /i/{previewSlug}
                      </p>
                    </div>
                    <div>
                      <label htmlFor="create-bride" className="eyebrow block mb-1.5">
                        Nama Panggilan Mempelai Wanita
                      </label>
                      <input
                        id="create-bride"
                        type="text"
                        value={brideName}
                        onChange={(e) => setBrideName(e.target.value)}
                        placeholder="Rina"
                        maxLength={40}
                        className="input-box"
                      />
                    </div>
                    <div>
                      <label htmlFor="create-groom" className="eyebrow block mb-1.5">
                        Nama Panggilan Mempelai Pria
                      </label>
                      <input
                        id="create-groom"
                        type="text"
                        value={groomName}
                        onChange={(e) => setGroomName(e.target.value)}
                        placeholder="Bagas"
                        maxLength={40}
                        className="input-box"
                      />
                    </div>
                    <div>
                      <label htmlFor="create-date" className="eyebrow block mb-1.5">
                        Tanggal Acara Utama
                      </label>
                      <input
                        id="create-date"
                        type="date"
                        value={weddingDate}
                        onChange={(e) => setWeddingDate(e.target.value)}
                        className="input-box"
                      />
                    </div>
                  </div>

                  {error ? (
                    <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
                  ) : null}

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="btn-editorial-sm min-h-[40px]"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || !title.trim() || !slug.trim()}
                      className="btn-editorial-filled !w-auto !py-2.5 !px-6 min-h-[40px]"
                    >
                      {submitting ? "Membuat Draft..." : "Buat Draft Undangan"}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {notice && !showCreate ? (
              <InlineFeedback kind="success" message={notice} onDismiss={() => setNotice(null)} />
            ) : null}

            {error && !showCreate ? (
              <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
            ) : null}

            {/* Search & filter when invitations exist */}
            {invitations.length > 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status undangan">
                  {(
                    [
                      ["all", "Aktif"],
                      ["published", "Terbit"],
                      ["draft", "Draft"],
                      ...(stats.archived > 0 ? ([["archived", `Diarsipkan (${stats.archived})`]] as const) : []),
                    ] as ReadonlyArray<readonly ["all" | "published" | "draft" | "archived", string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={statusFilter === key}
                      onClick={() => setStatusFilter(key)}
                      className={`px-3 py-1.5 min-h-[36px] font-body text-xs border transition-colors ${
                        statusFilter === key
                          ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {invitations.length > 1 ? (
                  <div className="relative w-full sm:w-64">
                    <Search
                      size={14}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Cari judul atau slug..."
                      aria-label="Cari undangan"
                      className="input-box pl-9"
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {invitations.length === 0 ? (
              <EmptyState
                eyebrow="Mulai Pertama"
                title="Belum ada undangan di ruang kerja ini"
                description="Pilih salah satu template siap pakai di atas untuk menyusun draft undangan pernikahan Anda dalam hitungan menit."
                action={
                  <button
                    type="button"
                    onClick={() => setShowCreate(true)}
                    className="btn-editorial-filled !w-auto !py-2.5 !px-5 inline-flex items-center gap-2"
                  >
                    <Plus size={14} aria-hidden="true" />
                    Buat Undangan Pertama
                  </button>
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                title="Tidak ada undangan yang cocok"
                description="Ubah filter status atau kata kunci pencarian untuk melihat undangan lainnya."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("all");
                    }}
                    className="btn-editorial-sm"
                  >
                    Reset Filter
                  </button>
                }
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {filtered.map((inv) => {
                  const status = getInvitationStatus(inv);
                  const isCopied = copiedId === inv.id;
                  return (
                    <article
                      key={inv.id}
                      className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <StatusText tone={status.tone} label={status.label} />
                          <span className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">
                            {inv.isLegacyRoot ? "/agung-tika" : `/i/${inv.slug}`}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-display text-2xl text-[var(--text-primary)] leading-snug">
                            {inv.title}
                          </h3>
                          <p className="font-body text-xs text-[var(--text-secondary)] mt-1">
                            {inv.primaryEventDate ? `Tanggal: ${inv.primaryEventDate} · ` : ""}
                            {status.nextAction}
                          </p>
                        </div>

                        {editingSlugId === inv.id && !inv.isLegacyRoot ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void handleSaveSlug(inv);
                            }}
                            className="pt-2 space-y-2 border-t border-[var(--border-subtle)]"
                          >
                            <label
                              htmlFor={`slug-edit-${inv.id}`}
                              className="eyebrow block text-[10px]"
                            >
                              Alamat Tautan Baru (/i/...)
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                id={`slug-edit-${inv.id}`}
                                type="text"
                                value={slugDraft}
                                onChange={(e) => setSlugDraft(e.target.value.toLowerCase())}
                                maxLength={81}
                                placeholder="nama-pasangan"
                                className="input-box font-mono text-xs flex-1 min-w-[160px]"
                              />
                              <button
                                type="submit"
                                disabled={savingSlugId === inv.id || !slugDraft.trim()}
                                className="btn-editorial-filled !w-auto !py-2 !px-3 min-h-[36px] text-xs"
                              >
                                {savingSlugId === inv.id ? "Menyimpan..." : "Simpan"}
                              </button>
                              <button
                                type="button"
                                disabled={savingSlugId === inv.id}
                                onClick={() => {
                                  setEditingSlugId(null);
                                  setSlugDraft("");
                                }}
                                className="btn-editorial-sm min-h-[36px] !px-3 text-xs"
                              >
                                Batal
                              </button>
                            </div>
                            {inv.status === "published" ? (
                              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                                Tautan lama /i/{inv.slug} akan dialihkan otomatis ke tautan baru.
                              </p>
                            ) : null}
                          </form>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-[var(--border-subtle)]">
                        {inv.status === "archived" ? (
                          <button
                            type="button"
                            disabled={restoringId === inv.id}
                            onClick={() => void handleRestore(inv)}
                            className="btn-editorial-filled !w-auto !py-2 !px-4 inline-flex items-center gap-1.5 min-h-[38px]"
                          >
                            <RotateCcw size={13} strokeWidth={1.7} aria-hidden="true" />
                            {restoringId === inv.id ? "Memulihkan..." : "Pulihkan ke Draft"}
                          </button>
                        ) : (
                          <>
                            <Link
                              href={`/dashboard/${inv.id}`}
                              className="btn-editorial-filled !w-auto !py-2 !px-4 inline-flex items-center gap-1.5 min-h-[38px]"
                            >
                              <Pencil size={13} strokeWidth={1.7} aria-hidden="true" />
                              Edit Undangan
                            </Link>
                            <Link
                              href={`/dashboard/${inv.id}?tab=operations`}
                              className="btn-editorial-sm min-h-[38px]"
                            >
                              <Users size={13} strokeWidth={1.7} aria-hidden="true" />
                              Kelola Tamu
                            </Link>
                          </>
                        )}

                        {inv.status === "published" ? (
                          <>
                            <Link
                              href={`/i/${inv.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-editorial-sm min-h-[38px]"
                            >
                              <ExternalLink size={13} strokeWidth={1.7} aria-hidden="true" />
                              Pratinjau
                            </Link>
                            <button
                              type="button"
                              onClick={() => void handleCopyLink(inv)}
                              className="btn-editorial-sm min-h-[38px]"
                            >
                              {isCopied ? (
                                <>
                                  <Check size={13} className="text-[var(--status-success)]" aria-hidden="true" />
                                  Tersalin
                                </>
                              ) : (
                                <>
                                  <Copy size={13} aria-hidden="true" />
                                  Salin Link
                                </>
                              )}
                            </button>
                          </>
                        ) : inv.status === "draft" ? (
                          <Link
                            href={`/dashboard/${inv.id}?tab=publish`}
                            className="font-body text-xs text-[var(--accent)] underline underline-offset-4 hover:opacity-80 px-1 py-2"
                          >
                            Cek Publikasi
                          </Link>
                        ) : null}

                        <div className="ml-auto flex flex-wrap items-center gap-2">
                          {!inv.isLegacyRoot && inv.status !== "archived" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmArchiveId(null);
                                setEditingSlugId(editingSlugId === inv.id ? null : inv.id);
                                setSlugDraft(inv.slug);
                              }}
                              className="inline-flex items-center gap-1 font-body text-[11px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] px-1.5 py-2"
                            >
                              <Link2 size={12} strokeWidth={1.7} aria-hidden="true" />
                              Ubah Tautan
                            </button>
                          ) : null}

                          {inv.status !== "archived" ? (
                            <button
                              type="button"
                              disabled={duplicatingId === inv.id}
                              onClick={() => void handleDuplicate(inv)}
                              className="inline-flex items-center gap-1 font-body text-[11px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] px-1.5 py-2 disabled:opacity-60"
                            >
                              <CopyPlus size={12} strokeWidth={1.7} aria-hidden="true" />
                              {duplicatingId === inv.id ? "Menyalin..." : "Duplikasi"}
                            </button>
                          ) : null}

                          {!inv.isLegacyRoot && inv.status !== "archived" ? (
                            confirmArchiveId === inv.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={archivingId === inv.id}
                                  onClick={() => void handleArchive(inv)}
                                  className="px-2.5 py-1.5 min-h-[34px] border border-red-700 bg-red-700 text-white font-body text-[11px] font-medium hover:bg-red-800 disabled:opacity-60"
                                >
                                  {archivingId === inv.id ? "Mengarsipkan..." : "Ya, Arsipkan"}
                                </button>
                                <button
                                  type="button"
                                  disabled={archivingId === inv.id}
                                  onClick={() => setConfirmArchiveId(null)}
                                  className="btn-editorial-sm min-h-[34px] !px-2.5 text-[11px]"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmArchiveId(inv.id)}
                                className="inline-flex items-center gap-1 font-body text-[11px] text-[var(--text-tertiary)] hover:text-red-700 px-1.5 py-2"
                              >
                                <Archive size={12} strokeWidth={1.7} aria-hidden="true" />
                                Arsipkan
                              </button>
                            )
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
