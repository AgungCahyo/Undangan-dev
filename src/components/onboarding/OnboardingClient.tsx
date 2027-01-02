"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { StarterTemplateKey } from "@/src/modules/invitations/starter";
import { STARTER_TEMPLATE_OPTIONS } from "@/src/modules/invitations/template-options";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { getErrorMessage } from "@/src/lib/errors";
import { BRAND_NAME } from "@/src/config/brand";
import { KalaNikahMark } from "@/src/components/brand/KalaNikahMark";
import { InlineFeedback } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

interface OnboardingClientProps {
  initialTemplateKey: StarterTemplateKey;
  hasPreselectedTemplate?: boolean;
  hasExistingInvitations: boolean;
}

export function OnboardingClient({
  initialTemplateKey,
  hasPreselectedTemplate = false,
  hasExistingInvitations,
}: OnboardingClientProps) {
  const router = useRouter();
  const toast = useToast();
  const submittingRef = useRef(false);

  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedTemplate =
    STARTER_TEMPLATE_OPTIONS.find((tpl) => tpl.key === initialTemplateKey) ??
    STARTER_TEMPLATE_OPTIONS[0]!;

  const canSubmit = brideName.trim().length >= 1 && groomName.trim().length >= 1;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || submittingRef.current) return;

    const cleanBride = brideName.trim();
    const cleanGroom = groomName.trim();
    if (!cleanBride) {
      setError("Isi nama panggilan mempelai wanita terlebih dahulu.");
      return;
    }
    if (!cleanGroom) {
      setError("Isi nama panggilan mempelai pria terlebih dahulu.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          createFirstInvitation: true,
          starterKey: initialTemplateKey,
          brideName: cleanBride,
          groomName: cleanGroom,
          weddingDate: weddingDate.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Belum bisa menyiapkan undangan. Silakan coba lagi.");
      }

      toast.success("Undangan sudah siap dilengkapi.");
      router.replace(json.redirectTo ?? "/dashboard");
      router.refresh();
    } catch (err) {
      const msg = getErrorMessage(err, "Belum bisa menyiapkan undangan. Silakan coba lagi.");
      setError(msg);
      toast.error(msg);
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <main className="kn-editorial kn-paper-grain min-h-dvh bg-[var(--ed-canvas)] text-[var(--ed-ink)] px-5 sm:px-6 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
      <div className="w-full max-w-md mx-auto space-y-7">
        <header className="space-y-2.5 text-center sm:text-left">
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] font-display text-2xl font-medium tracking-[-0.02em] text-[var(--ed-ink)] hover:text-[var(--ed-primary)] transition-colors"
          >
            <KalaNikahMark size={24} />
            <span>{BRAND_NAME}</span>
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-medium leading-[1.1] tracking-[-0.02em] text-[var(--ed-ink)] text-balance">
            Mari mulai menyiapkan undangan kalian.
          </h1>
          <p className="text-[15px] leading-relaxed text-[var(--ed-ink-soft)]">
            Cukup isi nama panggilan dan perkiraan tanggal. Cerita, foto, dan acara bisa dilengkapi kapan saja.
          </p>
        </header>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <section className="border-y border-[var(--ed-rule)] py-6 space-y-5">
            {hasPreselectedTemplate ? (
              <div className="flex items-center gap-3.5 pb-5 border-b border-[var(--ed-rule)]">
                <div className="w-16 aspect-[4/3] shrink-0 overflow-hidden rounded-[6px] bg-[var(--ed-linen)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl(selectedTemplate.previewImage, 256)}
                    alt={`Desain ${selectedTemplate.label}`}
                    width={96}
                    height={72}
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_22%]"
                  />
                </div>
                <div className="min-w-0">
                  <p className="ed-kicker">Desain pilihan</p>
                  <p className="font-display text-xl font-medium text-[var(--ed-ink)] leading-snug truncate">
                    {selectedTemplate.label}
                  </p>
                </div>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="onboard-bride"
                className="block text-xs font-medium text-[var(--ed-ink-soft)] mb-1.5"
              >
                Nama panggilan mempelai wanita
              </label>
              <input
                id="onboard-bride"
                name="brideName"
                type="text"
                autoComplete="given-name"
                required
                maxLength={40}
                value={brideName}
                onChange={(e) => setBrideName(e.target.value)}
                placeholder="Mis. Nadia"
                className="ed-input min-h-[48px]"
                disabled={loading}
              />
            </div>

            <div>
              <label
                htmlFor="onboard-groom"
                className="block text-xs font-medium text-[var(--ed-ink-soft)] mb-1.5"
              >
                Nama panggilan mempelai pria
              </label>
              <input
                id="onboard-groom"
                name="groomName"
                type="text"
                required
                maxLength={40}
                value={groomName}
                onChange={(e) => setGroomName(e.target.value)}
                placeholder="Mis. Dimas"
                className="ed-input min-h-[48px]"
                disabled={loading}
              />
            </div>

            <div>
              <label
                htmlFor="onboard-date"
                className="block text-xs font-medium text-[var(--ed-ink-soft)] mb-1.5"
              >
                Tanggal pernikahan{" "}
                <span className="font-normal text-[var(--ed-ink-muted)]">(opsional)</span>
              </label>
              <input
                id="onboard-date"
                name="weddingDate"
                type="date"
                value={weddingDate}
                onChange={(e) => setWeddingDate(e.target.value)}
                className="ed-input w-full max-w-full min-w-0 min-h-[48px]"
                disabled={loading}
              />
            </div>

            {error ? (
              <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
            ) : null}

            <div className="pt-1 space-y-2.5">
              <button
                type="submit"
                disabled={loading || !canSubmit}
                className="ed-btn-primary w-full min-h-[48px] justify-center"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                    <span>Menyiapkan undangan...</span>
                  </>
                ) : (
                  "Mulai buat undangan"
                )}
              </button>
              <p className="text-center text-xs text-[var(--ed-ink-muted)]">
                Gratis menyusun draft. Anda baru membayar saat siap menerbitkan.
              </p>
            </div>
          </section>

          {hasExistingInvitations ? (
            <div className="text-center">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center min-h-[44px] px-3 text-xs text-[var(--ed-ink-soft)] underline underline-offset-4 hover:text-[var(--ed-ink)]"
              >
                Kembali ke undangan saya
              </Link>
            </div>
          ) : null}
        </form>
      </div>
    </main>
  );
}
