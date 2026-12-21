import type { Metadata } from "next";
import Link from "next/link";
import { Check, Minus, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import {
  formatIdr,
  getBillingCycleLabel,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Harga & Paket — ${BRAND_META_SUFFIX}`,
  description: `Bandingkan paket dan add-on undangan pernikahan digital ${BRAND_NAME}. Mulai susun draft gratis, lalu terbitkan saat undangan siap dibagikan.`,
};

const FEATURE_ROWS: ReadonlyArray<{
  key:
    | "canPublish"
    | "backgroundMusic"
    | "syncedLyrics"
    | "miniGame"
    | "photoBooth"
    | "photoWall"
    | "whatsappBlast"
    | "removeBranding"
    | "premiumTemplates"
    | "customDomain";
  label: string;
}> = [
  { key: "canPublish", label: "Publikasi tautan publik (/i/slug)" },
  { key: "backgroundMusic", label: "Musik latar & unggah audio kustom" },
  { key: "syncedLyrics", label: "Lirik musik tersinkron (Lyrics Rail)" },
  { key: "miniGame", label: "Mini Game Catch the Love" },
  { key: "photoBooth", label: "PhotoBooth tamu di venue" },
  { key: "photoWall", label: "Layar PhotoWall realtime" },
  { key: "whatsappBlast", label: "Kirim massal WhatsApp" },
  { key: "removeBranding", label: `Hapus watermark ${BRAND_NAME}` },
  { key: "premiumTemplates", label: "Akses seluruh template premium" },
  { key: "customDomain", label: "Domain pribadi (custom domain)" },
];

function PlanCard({ pkg }: { pkg: PackageCatalogItem }) {
  const isFree = pkg.priceIdr <= 0;
  const ctaHref = isFree ? "/templates" : "/login?next=%2Fdashboard%2Fbilling";
  const ctaLabel = isFree ? "Mulai Draft Gratis" : `Pilih ${pkg.name}`;

  return (
    <article
      className={`flex flex-col border bg-[var(--bg-elevated)] p-6 md:p-8 ${
        pkg.isFeatured ? "border-[var(--text-primary)]" : "border-[var(--border)]"
      }`}
    >
      <div className="space-y-2 pb-6 border-b border-[var(--border-subtle)]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-3xl text-[var(--text-primary)]">{pkg.name}</h2>
          {pkg.isFeatured && (
            <span className="eyebrow text-[var(--accent)] whitespace-nowrap shrink-0">
              Paling Populer
            </span>
          )}
        </div>
        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed min-h-[40px]">
          {pkg.tagline}
        </p>
      </div>

      <div className="py-6 border-b border-[var(--border-subtle)]">
        <p className="font-display text-4xl text-[var(--text-primary)] tabular-nums">
          {formatIdr(pkg.priceIdr)}
        </p>
        <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
          {isFree ? "Tanpa batas waktu menyusun konsep" : getBillingCycleLabel(pkg.billingCycle)}
        </p>
      </div>

      <dl className="py-5 border-b border-[var(--border-subtle)] grid grid-cols-3 gap-3 text-center">
        <div>
          <dt className="eyebrow text-[10px]">Undangan</dt>
          <dd className="font-display text-2xl text-[var(--text-primary)] tabular-nums mt-0.5">
            {pkg.entitlements.maxInvitations ?? 1}
          </dd>
        </div>
        <div className="border-x border-[var(--border-subtle)]">
          <dt className="eyebrow text-[10px]">Tamu</dt>
          <dd className="font-display text-2xl text-[var(--text-primary)] tabular-nums mt-0.5">
            {pkg.entitlements.maxGuests ?? 25}
          </dd>
        </div>
        <div>
          <dt className="eyebrow text-[10px]">Media</dt>
          <dd className="font-display text-2xl text-[var(--text-primary)] tabular-nums mt-0.5">
            {pkg.entitlements.maxStorageMb ?? 25} MB
          </dd>
        </div>
      </dl>

      <ul className="py-6 space-y-3 flex-1">
        {FEATURE_ROWS.map((row) => {
          const enabled = Boolean(pkg.entitlements[row.key]);
          return (
            <li
              key={row.key}
              className={`flex items-start gap-2.5 font-body text-sm ${
                enabled ? "text-[var(--text-primary)]" : "text-[var(--text-tertiary)]"
              }`}
            >
              {enabled ? (
                <Check size={15} strokeWidth={1.8} className="mt-0.5 shrink-0 text-[var(--accent)]" />
              ) : (
                <Minus size={15} strokeWidth={1.6} className="mt-0.5 shrink-0 opacity-50" />
              )}
              <span>{row.label}</span>
            </li>
          );
        })}
      </ul>

      <Link
        href={ctaHref}
        className={`${
          pkg.isFeatured ? "btn-editorial-filled" : "btn-editorial"
        } inline-flex items-center justify-center gap-2 whitespace-nowrap`}
      >
        {ctaLabel}
        <ArrowRight size={14} strokeWidth={1.6} />
      </Link>
    </article>
  );
}

function AddonRow({ pkg }: { pkg: PackageCatalogItem }) {
  const highlights: string[] = [];
  if (pkg.entitlements.syncedLyrics) highlights.push("Lirik musik tersinkron");
  if (pkg.entitlements.miniGame) highlights.push("Mini Game Catch the Love");
  if (pkg.entitlements.photoBooth) highlights.push("PhotoBooth tamu");
  if (pkg.entitlements.photoWall) highlights.push("PhotoWall realtime");
  if (pkg.entitlements.whatsappBlast) highlights.push("WhatsApp blast");
  if (pkg.entitlements.removeBranding) highlights.push(`Hapus watermark ${BRAND_NAME}`);
  if (pkg.entitlements.premiumTemplates) highlights.push("Template premium");
  if (pkg.entitlements.customDomain) highlights.push("Custom domain pribadi");
  if (pkg.entitlements.maxStorageMb) {
    highlights.push(`Kapasitas media hingga ${pkg.entitlements.maxStorageMb} MB`);
  }
  if (pkg.entitlements.maxGuests) {
    highlights.push(`Kuota tamu hingga ${pkg.entitlements.maxGuests}`);
  }

  return (
    <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="space-y-2 max-w-2xl">
        <div className="flex flex-wrap items-baseline gap-3">
          <h3 className="font-display text-2xl text-[var(--text-primary)]">{pkg.name}</h3>
          <span className="eyebrow text-[var(--accent)]">Add-on</span>
        </div>
        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
          {pkg.tagline}
        </p>
        {highlights.length > 0 && (
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Termasuk: {highlights.join(" · ")}
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
        <div className="md:text-right">
          <p className="font-display text-3xl text-[var(--text-primary)] tabular-nums">
            {formatIdr(pkg.priceIdr)}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            {getBillingCycleLabel(pkg.billingCycle)}
          </p>
        </div>
        <Link
          href="/login?next=%2Fdashboard%2Fbilling"
          className="btn-editorial !w-auto !py-2 !px-4 whitespace-nowrap shrink-0"
        >
          Tambah Add-on
        </Link>
      </div>
    </div>
  );
}

export default async function PricingPage() {
  const { packages } = await listActivePackages(false);
  const plans = packages.filter((p) => p.kind === "plan");
  const addons = packages.filter((p) => p.kind === "addon");

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <PublicHeader active="pricing" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 md:py-16 space-y-16">
        <section className="max-w-2xl space-y-4">
          <p className="eyebrow text-[var(--accent)]">Harga Transparan</p>
          <h1 className="font-display text-4xl md:text-5xl font-light tracking-tight leading-[1.1]">
            Susun draft gratis, bayar hanya saat siap terbit.
          </h1>
          <p className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed">
            Setiap paket dirancang terpisah dari proses penyuntingan. Anda dapat mencoba Visual
            Studio, menata jadwal acara, dan menguji tampilan sebelum memilih paket publikasi.
          </p>
        </section>

        <section aria-label="Daftar paket undangan" className="grid gap-6 md:grid-cols-3">
          {plans.map((pkg) => (
            <PlanCard key={pkg.code} pkg={pkg} />
          ))}
        </section>

        {/* Side-by-side comparison matrix */}
        {plans.length > 0 && (
          <section aria-label="Perbandingan fitur dan kuota paket" className="space-y-4">
            <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
              <p className="eyebrow text-[var(--accent)]">Matriks Perbandingan</p>
              <h2 className="font-display text-3xl text-[var(--text-primary)]">
                Bandingkan Batas & Fitur Setiap Paket
              </h2>
            </div>

            <div className="overflow-x-auto border border-[var(--border)] bg-[var(--bg-elevated)]">
              <table className="w-full min-w-[600px] border-collapse font-body text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-secondary)]">
                    <th scope="col" className="px-4 py-3 text-left font-medium text-[var(--text-primary)]">
                      Fitur / Kuota
                    </th>
                    {plans.map((pkg) => (
                      <th
                        key={pkg.code}
                        scope="col"
                        className="px-4 py-3 text-right font-medium text-[var(--text-primary)] whitespace-nowrap"
                      >
                        {pkg.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-normal text-[var(--text-secondary)]">
                      Undangan aktif
                    </th>
                    {plans.map((pkg) => (
                      <td key={pkg.code} className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
                        {pkg.entitlements.maxInvitations ?? 1}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-normal text-[var(--text-secondary)]">
                      Kuota tamu terdaftar
                    </th>
                    {plans.map((pkg) => (
                      <td key={pkg.code} className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
                        {(pkg.entitlements.maxGuests ?? 25).toLocaleString("id-ID")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-normal text-[var(--text-secondary)]">
                      Penyimpanan media
                    </th>
                    {plans.map((pkg) => (
                      <td key={pkg.code} className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
                        {pkg.entitlements.maxStorageMb ?? 25} MB
                      </td>
                    ))}
                  </tr>
                  {FEATURE_ROWS.map((row) => (
                    <tr key={row.key}>
                      <th scope="row" className="px-4 py-3 text-left font-normal text-[var(--text-secondary)]">
                        {row.label}
                      </th>
                      {plans.map((pkg) => {
                        const enabled = Boolean(pkg.entitlements[row.key]);
                        return (
                          <td key={pkg.code} className="px-4 py-3 text-right whitespace-nowrap">
                            <span
                              className={
                                enabled
                                  ? "font-medium text-[var(--status-success)]"
                                  : "text-[var(--text-tertiary)]"
                              }
                            >
                              {enabled ? "Tersedia" : "Tidak termasuk"}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {addons.length > 0 && (
          <section aria-label="Daftar add-on opsional" className="space-y-6">
            <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
              <p className="eyebrow text-[var(--accent)]">Opsional</p>
              <h2 className="font-display text-3xl text-[var(--text-primary)]">
                Add-on Acara & Domain
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Lengkapi paket aktif Anda sesuai kebutuhan hari perayaan.
              </p>
            </div>
            <div className="space-y-4">
              {addons.map((pkg) => (
                <AddonRow key={pkg.code} pkg={pkg} />
              ))}
            </div>
          </section>
        )}

        <section className="border-t border-[var(--border-subtle)] pt-10 grid gap-8 md:grid-cols-3">
          <div className="space-y-2">
            <h3 className="font-display text-2xl text-[var(--text-primary)]">
              Draft Terpisah dari Publikasi
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Perubahan di Visual Studio disimpan sebagai draft hingga Anda selesai memeriksa
              checklist kesiapan dan menekan tombol Publikasikan.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-2xl text-[var(--text-primary)]">
              Verifikasi Pembayaran Aman
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Fitur berbayar hanya diaktifkan setelah pembayaran terverifikasi otomatis oleh sistem
              atau oleh administrator platform yang berwenang.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-2xl text-[var(--text-primary)]">
              Lihat Contoh Langsung
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Coba pengalaman tamu pada undangan contoh atau telusuri seluruh pilihan template
              sebelum membuat akun.
            </p>
            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                href="/templates"
                className="font-body text-xs uppercase tracking-[0.16em] text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
              >
                Lihat Template
              </Link>
              <Link
                href="/i/nadia-dimas"
                className="font-body text-xs uppercase tracking-[0.16em] text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
              >
                Buka Contoh
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 font-body text-xs text-[var(--text-tertiary)]">
          <span>{BRAND_NAME} — Platform Undangan Pernikahan Digital</span>
          <div className="flex items-center gap-5">
            <Link href="/templates" className="hover:text-[var(--text-primary)]">
              Template
            </Link>
            <Link href="/i/nadia-dimas" className="hover:text-[var(--text-primary)]">
              Contoh
            </Link>
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Masuk
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
