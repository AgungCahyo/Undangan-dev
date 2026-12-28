"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import type { StarterTemplateKey } from "@/src/modules/invitations/starter";
import { STARTER_TEMPLATE_OPTIONS } from "@/src/modules/invitations/template-options";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { InlineFeedback } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

interface OnboardingClientProps {
  initialFullName: string;
  initialWorkspaceName: string;
  initialTemplateKey: StarterTemplateKey;
  hasPreselectedTemplate?: boolean;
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
  hasPreselectedTemplate = false,
  userEmail,
  hasExistingInvitations,
}: OnboardingClientProps) {
  const router = useRouter();
  const toast = useToast();
  const [fullName, setFullName] = useState(initialFullName);
  const [createFirst, setCreateFirst] = useState(!hasExistingInvitations);
  const [starterKey, setStarterKey] = useState<StarterTemplateKey>(initialTemplateKey);
  const [showTemplatePicker, setShowTemplatePicker] = useState(!hasPreselectedTemplate);
  const [invitationTitle, setInvitationTitle] = useState("");
  const [invitationSlug, setInvitationSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [weddingDate, setWeddingDate] = useState("2027-06-20");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedTemplate =
    STARTER_TEMPLATE_OPTIONS.find((tpl) => tpl.key === starterKey) ?? STARTER_TEMPLATE_OPTIONS[0]!;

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

    const derivedWorkspaceName = fullName.trim() || initialWorkspaceName || "Akun Saya";

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          workspaceName: derivedWorkspaceName,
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
        throw new Error(json.error || "Gagal menyimpan profil Anda.");
      }

      toast.success(
        createFirst
          ? "Undangan pertama siap diisi."
          : "Profil Anda berhasil disimpan."
      );
      router.replace(json.redirectTo ?? "/dashboard");
      router.refresh();
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menyelesaikan persiapan awal.");
      setError(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  const profileDone = fullName.trim().length >= 2;
  const previewSlug = invitationSlug.trim().toLowerCase() || "nama-pasangan";

  return (
    <main className="kn-workspace min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)] px-4 sm:px-6 py-10 md:py-14">
      <div className="max-w-2xl mx-auto space-y-6">
        <header className="space-y-2 border-b border-[var(--ws-border-subtle)] pb-5">
          <p className="text-xs font-medium text-[var(--accent-text)]">{BRAND_NAME}</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
            Mulai Undangan Pertama Anda
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)]">
            Masuk sebagai <span className="font-medium text-[var(--ws-text)]">{userEmail}</span>.
            Isi beberapa info dasar di bawah—semuanya tetap bisa diubah nanti.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="ws-card p-5 sm:p-7 space-y-5">
            <div>
              <label htmlFor="onboard-fullname" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                Nama Lengkap Anda
              </label>
              <input
                id="onboard-fullname"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Mis. Nadia Putri"
                className="ws-input !text-base sm:!text-sm"
                disabled={loading}
              />
            </div>

            {createFirst && (
              <>
                <div className="border-t border-[var(--ws-border-subtle)] pt-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 aspect-[4/3] shrink-0 overflow-hidden rounded-lg border border-[var(--ws-border-subtle)] bg-[var(--ws-soft)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolvePreviewImageUrl(selectedTemplate.previewImage, 384)}
                          alt={`Pratinjau ${selectedTemplate.label}`}
                          width={320}
                          height={240}
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_22%]"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--accent-text)]">Desain Terpilih</p>
                        <p className="text-base font-semibold text-[var(--ws-text)] leading-tight truncate">
                          {selectedTemplate.label}
                        </p>
                        <p className="text-xs text-[var(--ws-text-muted)]">
                          {selectedTemplate.categoryLabel}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTemplatePicker((v) => !v)}
                      className="inline-flex items-center min-h-[36px] font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
                    >
                      {showTemplatePicker ? "Tutup pilihan" : "Ganti desain"}
                    </button>
                  </div>

                  {showTemplatePicker && (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                      {STARTER_TEMPLATE_OPTIONS.map((tpl) => {
                        const active = starterKey === tpl.key;
                        return (
                          <button
                            key={tpl.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setStarterKey(tpl.key);
                              setShowTemplatePicker(false);
                            }}
                            className={`text-left rounded-xl border overflow-hidden transition-colors ${
                              active
                                ? "border-[var(--ws-primary)] bg-[var(--ws-soft)] ring-1 ring-[var(--ws-primary)]"
                                : "border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] hover:border-[var(--ws-border)]"
                            }`}
                          >
                            <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--ws-soft)] border-b border-[var(--ws-border-subtle)] relative">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={resolvePreviewImageUrl(tpl.previewImage, 640)}
                                alt={`Pratinjau ${tpl.label}`}
                                width={640}
                                height={480}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-[50%_22%]"
                              />
                              {active ? (
                                <span className="absolute top-2 right-2 rounded-lg bg-[var(--ws-primary)] text-white p-1">
                                  <Check size={12} aria-hidden="true" />
                                </span>
                              ) : null}
                            </div>
                            <div className="p-2.5">
                              <p className="text-sm font-semibold text-[var(--ws-text)] leading-snug truncate">
                                {tpl.label}
                              </p>
                              <p className="text-xs text-[var(--ws-text-muted)]">
                                {tpl.categoryLabel}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 border-t border-[var(--ws-border-subtle)] pt-5">
                  <div>
                    <label htmlFor="onboard-title" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                      Judul Undangan
                    </label>
                    <input
                      id="onboard-title"
                      type="text"
                      required={createFirst}
                      maxLength={120}
                      value={invitationTitle}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Mis. Rina & Bagas"
                      className="ws-input !text-base sm:!text-sm"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-slug" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                      Alamat Link Undangan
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
                      className="ws-input !text-base sm:!text-sm font-mono"
                      disabled={loading}
                    />
                    <p className="mt-1 font-mono text-[11px] text-[var(--ws-text-muted)] truncate">
                      Link Anda: /i/{previewSlug}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="onboard-bride" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                      Panggilan Mempelai Wanita
                    </label>
                    <input
                      id="onboard-bride"
                      type="text"
                      maxLength={40}
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                      placeholder="Rina"
                      className="ws-input !text-base sm:!text-sm"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-groom" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                      Panggilan Mempelai Pria
                    </label>
                    <input
                      id="onboard-groom"
                      type="text"
                      maxLength={40}
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                      placeholder="Bagas"
                      className="ws-input !text-base sm:!text-sm"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-date" className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1.5">
                      Tanggal Acara Utama
                    </label>
                    <input
                      id="onboard-date"
                      type="date"
                      value={weddingDate}
                      onChange={(e) => setWeddingDate(e.target.value)}
                      className="ws-input !text-base sm:!text-sm"
                      disabled={loading}
                    />
                  </div>
                </div>
              </>
            )}

            <label className="inline-flex items-center gap-2 font-body text-xs text-[var(--text-secondary)] cursor-pointer min-h-[36px] pt-1">
              <input
                type="checkbox"
                checked={createFirst}
                onChange={(e) => setCreateFirst(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
                disabled={loading}
              />
              Langsung buat undangan pertama sekarang
            </label>
          </section>

          {error ? <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} /> : null}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center sm:justify-start min-h-[40px] font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
            >
              Nanti saja, buka Undangan Saya
            </Link>
            <button
              type="submit"
              disabled={loading || !profileDone}
              className="ws-btn-primary !w-full sm:!w-auto !px-7 !min-h-[46px]"
            >
              {loading
                ? "Menyiapkan..."
                : createFirst
                  ? "Lanjut Isi Undangan"
                  : "Buka Undangan Saya"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
