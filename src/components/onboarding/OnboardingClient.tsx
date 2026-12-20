"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { STARTER_TEMPLATES, type StarterTemplateKey } from "@/src/modules/invitations/starter";
import { themes } from "@/src/data/theme";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { InlineFeedback } from "@/src/components/ui/primitives";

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

const ONBOARDING_STEPS = [
  { key: "account", label: "Akun", done: true },
  { key: "profile", label: "Profil & Workspace", done: false },
  { key: "template", label: "Template & Draft", done: false },
  { key: "studio", label: "Visual Studio", done: false },
];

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

  const profileDone = fullName.trim().length >= 2 && workspaceName.trim().length >= 2;
  const previewSlug = invitationSlug.trim().toLowerCase() || "nama-pasangan";

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 sm:px-6 py-10 md:py-14">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-4 border-b border-[var(--border-subtle)] pb-6">
          <div className="space-y-2">
            <p className="eyebrow text-[var(--accent)]">{BRAND_NAME} · Panduan Awal</p>
            <h1 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
              Siapkan Profil & Ruang Kerja Anda
            </h1>
            <p className="font-body text-sm text-[var(--text-secondary)]">
              Masuk sebagai <span className="font-medium text-[var(--text-primary)]">{userEmail}</span>.
              Lengkapi identitas singkat dan buat undangan pertama Anda — Anda dapat melewati
              langkah undangan dan melanjutkannya kapan saja dari Dashboard.
            </p>
          </div>

          <ol aria-label="Tahapan penyiapan akun" className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {ONBOARDING_STEPS.map((step, idx) => {
              const completed =
                step.done ||
                (step.key === "profile" && profileDone) ||
                (step.key === "template" && (!createFirst || invitationTitle.trim().length > 0));
              return (
                <li
                  key={step.key}
                  className={`border-t-2 pt-2 font-body text-xs flex items-center gap-1.5 ${
                    completed
                      ? "border-[var(--accent)] text-[var(--text-primary)]"
                      : "border-[var(--border)] text-[var(--text-tertiary)]"
                  }`}
                >
                  {completed ? (
                    <Check size={13} aria-hidden="true" className="text-[var(--accent)] shrink-0" />
                  ) : (
                    <span className="tabular-nums shrink-0">{idx + 1}.</span>
                  )}
                  <span className="truncate">{step.label}</span>
                </li>
              );
            })}
          </ol>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-7 space-y-5">
            <p className="eyebrow text-[var(--accent)]">01. Profil & Ruang Kerja</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="onboard-fullname" className="eyebrow block mb-1.5">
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
                  className="input-box"
                  disabled={loading}
                />
              </div>
              <div>
                <label htmlFor="onboard-workspace" className="eyebrow block mb-1.5">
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
                  className="input-box"
                  disabled={loading}
                />
                <p className="mt-1 font-body text-[11px] text-[var(--text-tertiary)]">
                  Dipakai untuk mengelompokkan undangan, tamu, dan paket Anda.
                </p>
              </div>
            </div>
          </section>

          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow !mb-0 text-[var(--accent)]">02. Undangan Pertama</p>
              <label className="inline-flex items-center gap-2 font-body text-xs text-[var(--text-secondary)] cursor-pointer min-h-[36px]">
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
                <div className="space-y-2">
                  <p className="font-body text-xs text-[var(--text-secondary)]">
                    Pilih desain awal (seluruh warna, font, dan foto tetap bisa diubah nanti):
                  </p>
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
                          className={`text-left border p-3.5 transition-colors min-h-[68px] ${
                            active
                              ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-display text-lg text-[var(--text-primary)]">
                              {tpl.label}
                            </p>
                            <span
                              aria-hidden="true"
                              className="h-3 w-3 border border-[var(--border)] shrink-0"
                              style={{ backgroundColor: palette.accent }}
                            />
                          </div>
                          <p className="font-body text-xs text-[var(--text-tertiary)] capitalize mt-0.5">
                            {tpl.category} · {palette.label}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="onboard-title" className="eyebrow block mb-1.5">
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
                      className="input-box"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-slug" className="eyebrow block mb-1.5">
                      Tautan Publik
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
                      className="input-box font-mono text-sm"
                      disabled={loading}
                    />
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-tertiary)] truncate">
                      Pratinjau: /i/{previewSlug}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="onboard-bride" className="eyebrow block mb-1.5">
                      Panggilan Mempelai Wanita
                    </label>
                    <input
                      id="onboard-bride"
                      type="text"
                      maxLength={40}
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                      placeholder="Rina"
                      className="input-box"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-groom" className="eyebrow block mb-1.5">
                      Panggilan Mempelai Pria
                    </label>
                    <input
                      id="onboard-groom"
                      type="text"
                      maxLength={40}
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                      placeholder="Bagas"
                      className="input-box"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-date" className="eyebrow block mb-1.5">
                      Tanggal Acara Utama
                    </label>
                    <input
                      id="onboard-date"
                      type="date"
                      value={weddingDate}
                      onChange={(e) => setWeddingDate(e.target.value)}
                      className="input-box"
                      disabled={loading}
                    />
                  </div>
                </div>
              </>
            )}
          </section>

          {error ? <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} /> : null}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <Link
              href="/dashboard"
              className="font-body text-xs text-center sm:text-left text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] py-2"
            >
              Lewati ke Dashboard (lanjutkan nanti)
            </Link>
            <button
              type="submit"
              disabled={loading || !profileDone}
              className="btn-editorial-filled !w-full sm:!w-auto !px-7 min-h-[44px]"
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
