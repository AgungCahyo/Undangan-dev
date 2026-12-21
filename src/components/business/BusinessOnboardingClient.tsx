"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface BusinessOnboardingClientProps {
  workspaceId: string;
  initialBusinessName: string;
  initialTenantType: "personal" | "reseller" | "whitelabel";
  initialCity: string;
  initialWhatsapp: string;
  initialEmail: string;
  initialDescription: string;
  initialAccentColor: string;
  canManage: boolean;
}

export function BusinessOnboardingClient({
  workspaceId,
  initialBusinessName,
  initialTenantType,
  initialCity,
  initialWhatsapp,
  initialEmail,
  initialDescription,
  initialAccentColor,
  canManage,
}: BusinessOnboardingClientProps) {
  const router = useRouter();
  const [businessName, setBusinessName] = useState(initialBusinessName);
  const [city, setCity] = useState(initialCity);
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp);
  const [email, setEmail] = useState(initialEmail);
  const [description, setDescription] = useState(initialDescription);
  const [accentColor, setAccentColor] = useState(initialAccentColor || "#6B7A5E");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAlreadyBusiness = initialTenantType !== "personal";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (businessName.trim().length < 2) {
      setError("Nama bisnis minimal 2 karakter.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/business/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          businessName: businessName.trim(),
          city: city.trim() || undefined,
          whatsapp: whatsapp.trim() || undefined,
          email: email.trim() || "",
          description: description.trim() || undefined,
          accentColor: /^#[0-9a-fA-F]{6}$/.test(accentColor.trim())
            ? accentColor.trim()
            : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Gagal mengaktifkan profil bisnis reseller.");
        setSaving(false);
        return;
      }
      router.push("/business/dashboard");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan. Silakan coba lagi.");
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      <div className="mb-8 space-y-2">
        <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
          Aktivasi Workspace Bisnis
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
          {isAlreadyBusiness ? "Perbarui Profil Bisnis Reseller" : "Aktifkan Mode Reseller"}
        </h1>
        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
          Seluruh undangan, daftar tamu, dan pesanan Anda tetap berada di dalam satu workspace
          yang terisolasi aman. Anda tidak kehilangan undangan yang sudah dibuat sebelumnya.
        </p>
      </div>

      {!canManage ? (
        <div className="border border-amber-300 bg-amber-50 p-5 font-body text-sm text-amber-900 space-y-3">
          <p>Hanya pemilik workspace yang dapat mengaktifkan atau mengubah profil bisnis ini.</p>
          <Link href="/dashboard" className="btn-editorial-sm inline-flex">
            Kembali ke Dashboard
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-5"
        >
          {error ? (
            <div
              role="alert"
              className="border border-red-300 bg-red-50 px-4 py-3 font-body text-sm text-red-800"
            >
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="biz-name"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Nama Usaha / Studio *
            </label>
            <input
              id="biz-name"
              type="text"
              required
              maxLength={120}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Contoh: Studio Cerita Bahagia"
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="biz-city"
                className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
              >
                Kota Operasional
              </label>
              <input
                id="biz-city"
                type="text"
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bandung / Jakarta"
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="biz-wa"
                className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
              >
                WhatsApp Bisnis
              </label>
              <input
                id="biz-wa"
                type="tel"
                maxLength={30}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="biz-email"
                className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
              >
                Email Bisnis
              </label>
              <input
                id="biz-email"
                type="email"
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="halo@studiokamu.id"
                className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="biz-accent"
                className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
              >
                Warna Aksen Identitas
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="biz-accent-picker"
                  type="color"
                  aria-label="Pilih warna aksen"
                  value={/^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#6B7A5E"}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-10 w-12 border border-[var(--border)] bg-transparent p-0.5 cursor-pointer"
                />
                <input
                  id="biz-accent"
                  type="text"
                  maxLength={7}
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="flex-1 border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="biz-desc"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Deskripsi Singkat Layanan
            </label>
            <textarea
              id="biz-desc"
              rows={3}
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Layanan pembuatan undangan digital elegan untuk pasangan di seluruh Indonesia."
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <Link
              href={isAlreadyBusiness ? "/business/dashboard" : "/business"}
              className="font-body text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="btn-editorial-filled inline-flex items-center justify-center gap-2 !w-auto !py-2.5 !px-6 disabled:opacity-60"
            >
              {saving
                ? "Menyimpan..."
                : isAlreadyBusiness
                  ? "Simpan & Buka Dashboard"
                  : "Aktifkan Workspace Reseller"}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
