"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { STARTER_TEMPLATES, type StarterTemplateKey } from "@/src/modules/invitations/starter";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";

interface OnboardingClientProps {
  initialFullName: string;
  initialWorkspaceName: string;
  initialTemplateKey: StarterTemplateKey;
  userEmail: string;
  hasExistingInvitations: boolean;
}

function slugifySuggestion(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function OnboardingClient({
  initialFullName,
  initialWorkspaceName,
  initialTemplateKey,
  userEmail,
  hasExistingInvitations,
}: OnboardingClientProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [workspaceName, setWorkspaceName] = useState(initialWorkspaceName);
  const [createFirst, setCreateFirst] = useState(!hasExistingInvitations);
  const [starterKey, setStarterKey] = useState<StarterTemplateKey>(initialTemplateKey);
  const [invitationTitle, setInvitationTitle] = useState("");
  const [invitationSlug, setInvitationSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [weddingDate, setWeddingDate] = useState("2027-06-20");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setInvitationTitle(val);
    if (!slugTouched) {
      setInvitationSlug(slugifySuggestion(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          workspaceName: workspaceName.trim(),
          createFirstInvitation: createFirst,
          starterKey,
          invitationTitle: createFirst ? invitationTitle.trim() : undefined,
          invitationSlug: createFirst ? invitationSlug.trim().toLowerCase() : undefined,
          brideName: createFirst ? brideName.trim() || undefined : undefined,
          groomName: createFirst ? groomName.trim() || undefined : undefined,
          weddingDate: createFirst ? weddingDate || undefined : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal menyimpan data onboarding.");
      }

      router.replace(json.redirectTo ?? "/dashboard");
      router.refresh();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyelesaikan onboarding."));
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] px-6 py-12 md:py-16">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
          <p className="eyebrow text-[var(--accent)]">{BRAND_NAME} · Onboarding</p>
          <h1 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
            Siapkan Profil & Ruang Kerja Anda
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Masuk sebagai {userEmail}. Lengkapi identitas singkat dan buat undangan pertama Anda
            tanpa kehilangan template pilihan.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-8">
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 md:p-8 space-y-5">
            <p className="eyebrow text-[var(--accent)]">01. Profil & Ruang Kerja</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="onboard-fullname" className="eyebrow block mb-2">
                  Nama Lengkap
                </label>
                <input
                  id="onboard-fullname"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-editorial"
                  disabled={loading}
                />
              </div>
              <div>
                <label htmlFor="onboard-workspace" className="eyebrow block mb-2">
                  Nama Ruang Kerja
                </label>
                <input
                  id="onboard-workspace"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="input-editorial"
                  disabled={loading}
                />
              </div>
            </div>
          </section>

          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 md:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow !mb-0 text-[var(--accent)]">02. Undangan Pertama</p>
              <label className="inline-flex items-center gap-2 font-body text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={createFirst}
                  onChange={(e) => setCreateFirst(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                  disabled={loading}
                />
                Buat draft undangan sekarang
              </label>
            </div>

            {createFirst && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {STARTER_TEMPLATES.map((tpl) => {
                    const active = starterKey === tpl.key;
                    return (
                      <button
                        key={tpl.key}
                        type="button"
                        onClick={() => setStarterKey(tpl.key)}
                        className={`text-left border p-3.5 transition-colors ${
                          active
                            ? "border-[var(--accent)] bg-[var(--bg-secondary)]"
                            : "border-[var(--border-subtle)] hover:border-[var(--border)]"
                        }`}
                      >
                        <p className="font-display text-lg text-[var(--text-primary)]">
                          {tpl.label}
                        </p>
                        <p className="font-body text-xs text-[var(--text-tertiary)] capitalize mt-0.5">
                          {tpl.category} · Tema {tpl.theme}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="onboard-title" className="eyebrow block mb-2">
                      Judul Undangan
                    </label>
                    <input
                      id="onboard-title"
                      type="text"
                      required={createFirst}
                      maxLength={120}
                      value={invitationTitle}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Mis. Rina & Bagas Wedding"
                      className="input-editorial"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-slug" className="eyebrow block mb-2">
                      Tautan Publik (/i/slug)
                    </label>
                    <input
                      id="onboard-slug"
                      type="text"
                      required={createFirst}
                      maxLength={81}
                      value={invitationSlug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setInvitationSlug(e.target.value.toLowerCase());
                      }}
                      placeholder="rina-bagas"
                      className="input-editorial font-mono text-sm"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-bride" className="eyebrow block mb-2">
                      Nama Panggilan Mempelai Wanita
                    </label>
                    <input
                      id="onboard-bride"
                      type="text"
                      maxLength={40}
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                      placeholder="Rina"
                      className="input-editorial"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-groom" className="eyebrow block mb-2">
                      Nama Panggilan Mempelai Pria
                    </label>
                    <input
                      id="onboard-groom"
                      type="text"
                      maxLength={40}
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                      placeholder="Bagas"
                      className="input-editorial"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-date" className="eyebrow block mb-2">
                      Tanggal Acara Utama
                    </label>
                    <input
                      id="onboard-date"
                      type="date"
                      value={weddingDate}
                      onChange={(e) => setWeddingDate(e.target.value)}
                      className="input-editorial"
                      disabled={loading}
                    />
                  </div>
                </div>
              </>
            )}
          </section>

          {error && (
            <p
              role="alert"
              className="text-xs font-body text-red-700 bg-red-50 border border-red-200 px-4 py-3"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/dashboard"
              className="font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
            >
              Lewati ke Dashboard
            </Link>
            <button
              type="submit"
              disabled={loading || fullName.trim().length < 2 || workspaceName.trim().length < 2}
              className="btn-editorial-filled !w-auto !px-7"
            >
              {loading
                ? "Menyiapkan..."
                : createFirst
                  ? "Simpan & Buka Visual Studio"
                  : "Simpan & Lanjut ke Dashboard"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
