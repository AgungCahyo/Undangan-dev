"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, ExternalLink, LogOut, Pencil, Sparkles } from "lucide-react";
import { STARTER_TEMPLATES, type StarterTemplateKey } from "@/src/modules/invitations/starter";
import type {
  DashboardInvitationSummary,
  WorkspaceSummary,
} from "@/src/modules/invitations/supabase-repository";
import { getErrorMessage } from "@/src/lib/errors";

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

function statusBadge(inv: DashboardInvitationSummary) {
  if (inv.status === "published" && inv.hasUnpublishedChanges) {
    return {
      label: "Terbit · Draft Baru",
      cls: "border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-primary)]",
    };
  }
  if (inv.status === "published") {
    return {
      label: "Terbit",
      cls: "border-emerald-700/40 text-emerald-800 bg-emerald-50",
    };
  }
  return {
    label: "Draft",
    cls: "border-[var(--border)] text-[var(--text-secondary)] bg-[var(--bg-secondary)]",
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

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifySuggestion(val));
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

  const handleSignOut = async () => {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="max-w-5xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">{activeWorkspace?.name || "Ruang Kerja Undangan"}</p>
            <h1 className="font-display text-2xl md:text-3xl font-light text-[var(--text-primary)]">
              Dashboard Undangan
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-body text-xs text-[var(--text-tertiary)] hidden sm:inline">
              {userEmail}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-2 border border-[var(--border)] px-3.5 py-2 font-body text-xs uppercase tracking-[0.15em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
            >
              <LogOut size={13} strokeWidth={1.6} />
              {signingOut ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-10">
        {schemaError ? (
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)] p-6 space-y-2">
            <h2 className="font-display text-xl text-[var(--text-primary)]">
              Konfigurasi Database Diperlukan
            </h2>
            <p className="font-body text-sm text-[var(--text-secondary)]">{schemaError}</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl text-[var(--text-primary)]">
                  Daftar Undangan Anda
                </h2>
                <p className="font-body text-sm text-[var(--text-secondary)]">
                  Perubahan pada editor tersimpan sebagai draft hingga Anda menekan Publikasikan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/dashboard/billing"
                  className="btn-editorial whitespace-nowrap shrink-0 !w-auto"
                >
                  Paket & Tagihan
                </Link>
                <Link
                  href="/templates"
                  className="btn-editorial whitespace-nowrap shrink-0 !w-auto"
                >
                  Lihat Galeri Template
                </Link>
                <button
                  type="button"
                  onClick={() => setShowCreate((prev) => !prev)}
                  className="btn-editorial-filled inline-flex items-center gap-2 whitespace-nowrap shrink-0 !w-auto"
                >
                  <Plus size={15} strokeWidth={1.8} />
                  {showCreate ? "Tutup Form" : "Buat Undangan"}
                </button>
              </div>
            </div>

            {showCreate && (
              <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 md:p-8 space-y-6">
                <div className="flex items-center gap-2 text-[var(--accent)]">
                  <Sparkles size={16} strokeWidth={1.6} />
                  <p className="eyebrow !mb-0 text-[var(--accent)]">Undangan Baru dari Template</p>
                </div>

                <form onSubmit={handleCreate} className="space-y-6">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {STARTER_TEMPLATES.map((tpl) => {
                      const active = starterKey === tpl.key;
                      return (
                        <button
                          key={tpl.key}
                          type="button"
                          onClick={() => setStarterKey(tpl.key)}
                          className={`text-left border p-4 transition-colors ${
                            active
                              ? "border-[var(--accent)] bg-[var(--bg-secondary)]"
                              : "border-[var(--border-subtle)] hover:border-[var(--border)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-display text-lg text-[var(--text-primary)]">
                              {tpl.label}
                            </span>
                            <span className="font-body text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
                              {tpl.theme}
                            </span>
                          </div>
                          <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                            {tpl.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="create-title" className="eyebrow block mb-2">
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
                        className="input-editorial"
                      />
                    </div>
                    <div>
                      <label htmlFor="create-slug" className="eyebrow block mb-2">
                        Alamat Slug (/i/slug)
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
                        className="input-editorial font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="create-bride" className="eyebrow block mb-2">
                        Nama Panggilan Mempelai Wanita
                      </label>
                      <input
                        id="create-bride"
                        type="text"
                        value={brideName}
                        onChange={(e) => setBrideName(e.target.value)}
                        placeholder="Rina"
                        maxLength={40}
                        className="input-editorial"
                      />
                    </div>
                    <div>
                      <label htmlFor="create-groom" className="eyebrow block mb-2">
                        Nama Panggilan Mempelai Pria
                      </label>
                      <input
                        id="create-groom"
                        type="text"
                        value={groomName}
                        onChange={(e) => setGroomName(e.target.value)}
                        placeholder="Bagas"
                        maxLength={40}
                        className="input-editorial"
                      />
                    </div>
                    <div>
                      <label htmlFor="create-date" className="eyebrow block mb-2">
                        Tanggal Acara Utama
                      </label>
                      <input
                        id="create-date"
                        type="date"
                        value={weddingDate}
                        onChange={(e) => setWeddingDate(e.target.value)}
                        className="input-editorial"
                      />
                    </div>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-body text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                      {error}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="btn-editorial !w-auto"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || !title.trim() || !slug.trim()}
                      className="btn-editorial-filled !w-auto"
                    >
                      {submitting ? "Membuat Draft..." : "Buat Draft Undangan"}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {invitations.length === 0 ? (
              <div className="border border-dashed border-[var(--border)] p-12 text-center space-y-2">
                <p className="font-display text-xl text-[var(--text-primary)]">
                  Belum ada undangan di ruang kerja ini
                </p>
                <p className="font-body text-sm text-[var(--text-secondary)]">
                  Gunakan form di atas untuk memulai dari salah satu template siap pakai.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {invitations.map((inv) => {
                  const badge = statusBadge(inv);
                  return (
                    <article
                      key={inv.id}
                      className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 flex flex-col justify-between gap-6"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <span
                            className={`inline-block border px-2.5 py-1 font-body text-[10px] uppercase tracking-[0.16em] ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          {inv.isLegacyRoot && (
                            <span className="eyebrow">/agung-tika</span>
                          )}
                        </div>
                        <div>
                          <h3 className="font-display text-2xl text-[var(--text-primary)] leading-snug">
                            {inv.title}
                          </h3>
                          <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
                            /i/{inv.slug}
                            {inv.primaryEventDate ? ` · ${inv.primaryEventDate}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
                        <Link
                          href={`/dashboard/${inv.id}`}
                          className="btn-editorial inline-flex items-center gap-2 !w-auto"
                        >
                          <Pencil size={13} strokeWidth={1.6} />
                          Edit Draft
                        </Link>

                        {inv.status === "published" ? (
                          <Link
                            href={`/i/${inv.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1.5 font-body text-xs uppercase tracking-[0.16em] text-[var(--accent)] hover:underline"
                          >
                            Buka Undangan
                            <ExternalLink size={12} strokeWidth={1.8} />
                          </Link>
                        ) : (
                          <span className="font-body text-xs text-[var(--text-tertiary)]">
                            Belum dipublikasikan
                          </span>
                        )}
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
