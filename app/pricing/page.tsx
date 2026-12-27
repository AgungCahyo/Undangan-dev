import type { Metadata } from "next";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import {
  formatIdr,
  getBillingCycleLabel,
  isCustomerVisiblePackage,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Harga & Paket — ${BRAND_META_SUFFIX}`,
  description: `Bandingkan paket dan layanan tambahan undangan pernikahan digital ${BRAND_NAME}. Mulai susun gratis, lalu terbitkan saat undangan siap dibagikan.`,
};

const FEATURE_ROWS: ReadonlyArray<{
  key:
    | "canPublish"
    | "backgroundMusic"
    | "syncedLyrics"
    | "miniGame"
    | "photoBooth"
    | "photoWall"
    | "premiumTemplates";
  label: string;
  alwaysIncluded?: boolean;
}> = [
  { key: "canPublish", label: "Terbitkan undangan online (tautan KalaNikah)" },
  {
    key: "premiumTemplates",
    label: "Semua template desain standar (termasuk Editorial Gold)",
    alwaysIncluded: true,
  },
  {
    key: "backgroundMusic",
    label: "Musik latar (koleksi & unggah MP3 sendiri)",
    alwaysIncluded: true,
  },
  {
    key: "syncedLyrics",
    label: "Lirik lagu tersinkronisasi",
    alwaysIncluded: true,
  },
  {
    key: "miniGame",
    label: "Mini Game interaktif Catch the Love",
    alwaysIncluded: true,
  },
  { key: "photoBooth", label: "PhotoBooth tamu di lokasi acara (tambahan)" },
  { key: "photoWall", label: "Layar PhotoWall langsung di lokasi acara (tambahan)" },
];

function PlanCard({ pkg }: { pkg: PackageCatalogItem }) {
  const isFree = pkg.priceIdr <= 0;
  const ctaHref = "/templates";
  const ctaLabel = isFree ? "Mulai Buat Gratis" : `Pilih ${pkg.name}`;

  const highlights = isFree
    ? [
        "Buat banyak draft undangan gratis",
        "Ubah teks, foto, musik, lirik & desain sepuasnya",
        "Pratinjau tampilan tamu sebelum membayar",
      ]
    : [
        "Jumlah tamu & link tamu tidak dibatasi",
        "Bebas edit konten, foto & ganti template selama masa aktif",
        ...FEATURE_ROWS.filter(
          (row) => row.alwaysIncluded || Boolean(pkg.entitlements[row.key])
        ).map((row) => row.label),
      ];

  return (
    <article
      className={`min-w-0 flex flex-col border bg-[var(--bg-elevated)] p-6 md:p-7 lg:p-8 ${
        pkg.isFeatured ? "border-[var(--text-primary)]" : "border-[var(--border)]"
      }`}
    >
      <div className="space-y-2 pb-6 border-b border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <h2 className="font-display text-3xl text-[var(--text-primary)] min-w-0">{pkg.name}</h2>
          {pkg.isFeatured && (
            <span className="eyebrow text-[var(--accent)] pt-1.5 leading-tight">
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
          {isFree ? "Tanpa biaya · bayar per undangan saat siap terbit" : getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
        </p>
      </div>

      <dl className="py-5 border-b border-[var(--border-subtle)] grid grid-cols-2 gap-3 text-center">
        <div>
          <dt className="eyebrow text-[10px]">Masa Aktif</dt>
          <dd className="font-display text-2xl text-[var(--text-primary)] tabular-nums mt-0.5">
            {isFree ? "Draft" : "12 bln"}
          </dd>
        </div>
        <div className="border-l border-[var(--border-subtle)]">
          <dt className="eyebrow text-[10px]">Media Foto &amp; Lagu</dt>
          <dd className="font-display text-2xl text-[var(--text-primary)] tabular-nums mt-0.5">
            {pkg.entitlements.maxStorageMb ?? 25} MB
          </dd>
        </div>
      </dl>

      <div className="py-5 space-y-3 flex-1">
        <ul className="space-y-2.5">
          {highlights.slice(0, 7).map((label) => (
            <li
              key={label}
              className="flex items-start gap-2.5 font-body text-sm text-[var(--text-primary)]"
            >
              <Check size={15} strokeWidth={1.8} className="mt-0.5 shrink-0 text-[var(--accent)]" />
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <a
          href="#detail-fitur"
          className="inline-flex items-center min-h-[36px] font-body text-xs text-[var(--text-tertiary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
        >
          Lihat detail fitur
        </a>
      </div>

      <Link
        href={ctaHref}
        className={`${
          pkg.isFeatured ? "btn-editorial-filled" : "btn-editorial"
        } inline-flex items-center justify-center gap-2 min-h-[46px] !py-3 whitespace-nowrap`}
      >
        {ctaLabel}
        <ArrowRight size={14} strokeWidth={1.6} />
      </Link>
    </article>
  );
}

function AddonRow({ pkg }: { pkg: PackageCatalogItem }) {
  const isCustomDomain = pkg.code === "addon-custom-domain";
  const isRenewal = pkg.code === "renewal-12m";

  return (
    <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="space-y-2 max-w-2xl">
        <div className="flex flex-wrap items-baseline gap-3">
          <h3 className="font-display text-2xl text-[var(--text-primary)]">{pkg.name}</h3>
          <span className="eyebrow text-[var(--accent)]">Opsional</span>
        </div>
        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
          {pkg.tagline}
        </p>
        {isCustomDomain && (
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Setiap undangan sudah termasuk tautan KalaNikah (contoh: /i/nama-pasangan). Jika ingin
            memakai alamat website sendiri, layanan domain dapat ditambahkan terpisah dengan masa
            aktif 1 tahun.
          </p>
        )}
        {isRenewal && (
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Menambah 12 bulan masa aktif publikasi untuk undangan yang sudah pernah diterbitkan.
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
        <div className="md:text-right">
          <p className="font-display text-3xl text-[var(--text-primary)] tabular-nums">
            {formatIdr(pkg.priceIdr)}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            {getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
          </p>
        </div>
        <Link
          href="/dashboard?view=invitations"
          className="btn-editorial !w-auto min-h-[44px] !py-2.5 !px-4 inline-flex items-center justify-center whitespace-nowrap shrink-0"
        >
          Kelola di Undangan Saya
        </Link>
      </div>
    </div>
  );
}

export default async function PricingPage() {
  const { packages } = await listActivePackages(false);
  const visiblePackages = packages.filter((p) => isCustomerVisiblePackage(p));
  const plans = visiblePackages.filter((p) => p.kind === "plan");
  const freePlan = plans.find((p) => p.priceIdr <= 0) ?? null;
  const paidPlans = plans.filter((p) => p.priceIdr > 0);
  const addons = visiblePackages.filter((p) => p.kind === "addon");

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <PublicHeader active="pricing" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 md:py-16 space-y-14 sm:space-y-16">
        <section className="max-w-2xl space-y-4">
          <p className="eyebrow text-[var(--accent)]">Harga Transparan</p>
          <h1 className="font-display text-4xl md:text-5xl font-light tracking-tight leading-[1.1]">
            Coba &amp; rancang gratis. Bayar per undangan saat siap dibagikan.
          </h1>
          <p className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed">
            Satu akun bebas membuat banyak draft undangan. Setiap undangan memiliki paket dan
            masa aktif sendiri selama 12 bulan sejak publikasi berhasil, serta bebas diedit selama
            masa aktif tanpa membayar ulang.
          </p>
        </section>

        {freePlan && (
          <section
            aria-label="Draft gratis sebelum publikasi"
            className="border border-[var(--border)] bg-[var(--bg-secondary)] p-6 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5"
          >
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="eyebrow text-[var(--accent)]">{freePlan.name}</span>
                <span className="font-display text-2xl text-[var(--text-primary)] tabular-nums">
                  {formatIdr(freePlan.priceIdr)}
                </span>
              </div>
              <p className="font-body text-sm text-[var(--text-primary)] leading-relaxed">
                {freePlan.tagline}
              </p>
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Buat banyak draft · Edit teks, foto, musik &amp; desain · Pratinjau tampilan tamu tanpa batas waktu
              </p>
            </div>
            <Link
              href="/templates"
              className="btn-editorial !w-auto min-h-[44px] !px-5 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              Mulai Buat Gratis
              <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </section>
        )}

        <section
          aria-label="Daftar paket publikasi"
          className="space-y-4"
        >
          <div
            className={
              paidPlans.length === 1
                ? "grid gap-6 max-w-2xl mx-auto"
                : "grid gap-6 md:grid-cols-2"
            }
          >
            {paidPlans.map((pkg) => (
              <PlanCard key={pkg.code} pkg={pkg} />
            ))}
          </div>
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-4 flex flex-wrap items-center justify-between gap-3 font-body text-xs text-[var(--text-secondary)]">
            <span>
              Untuk Wedding Organizer, freelancer, atau vendor yang menerbitkan banyak undangan klien
              dengan sistem poin prabayar reseller (1 poin per publikasi atau aktivasi ulang 6 bulan,
              seluruh template &amp; fitur standar terbuka).
            </span>
            <Link
              href="/business"
              className="text-[var(--accent)] underline underline-offset-4 hover:opacity-80 font-medium whitespace-nowrap"
            >
              Pelajari Program Reseller &rarr;
            </Link>
          </div>
        </section>

        {/* Collapsible detailed comparison */}
        {plans.length > 0 && (
          <section
            id="detail-fitur"
            aria-label="Perbandingan fitur paket"
            className="scroll-mt-24"
          >
            <details className="group border border-[var(--border)] bg-[var(--bg-elevated)]">
              <summary className="cursor-pointer list-none min-h-[52px] px-5 py-3.5 flex items-center justify-between gap-4 font-body text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/50 transition-colors">
                <span>Lihat detail fitur &amp; perbandingan lengkap</span>
                <span
                  aria-hidden="true"
                  className="font-body text-lg font-light text-[var(--text-tertiary)] shrink-0 transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="border-t border-[var(--border-subtle)] overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse font-body text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-secondary)]">
                    <th scope="col" className="px-4 py-3 text-left font-medium text-[var(--text-primary)]">
                      Fitur / Kapasitas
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
                      Masa aktif publikasi
                    </th>
                    {plans.map((pkg) => (
                      <td key={pkg.code} className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
                        {pkg.priceIdr <= 0 ? "Draft gratis" : "12 bulan sejak terbit"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-normal text-[var(--text-secondary)]">
                      Jumlah tamu &amp; RSVP
                    </th>
                    {plans.map((pkg) => (
                      <td key={pkg.code} className="px-4 py-3 text-right text-[var(--text-primary)]">
                        {pkg.priceIdr <= 0 ? "Bebas dicoba di draft" : "Tidak dibatasi"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-normal text-[var(--text-secondary)]">
                      Edit konten &amp; ganti template selama masa aktif
                    </th>
                    {plans.map((pkg) => (
                      <td key={pkg.code} className="px-4 py-3 text-right text-[var(--status-success)] font-medium">
                        Gratis sepuasnya
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-normal text-[var(--text-secondary)]">
                      Penyimpanan foto &amp; audio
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
                        const enabled = row.alwaysIncluded || Boolean(pkg.entitlements[row.key]);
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
            </details>
          </section>
        )}

        {addons.length > 0 && (
          <section aria-label="Tambahan opsional" className="space-y-6">
            <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
              <p className="eyebrow text-[var(--accent)]">Opsional</p>
              <h2 className="font-display text-3xl text-[var(--text-primary)]">
                Tambahan &amp; Perpanjangan Opsional
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Semua undangan Personal sudah termasuk tautan KalaNikah dengan keterangan halus
                &ldquo;Made with KalaNikah&rdquo;. Layanan tambahan PhotoBooth dan PhotoWall
                memiliki ruang simpan terpisah hingga 300 foto (250 MB, maksimal 2 MB per foto), dan
                foto PhotoBooth otomatis tampil di layar PhotoWall.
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
              Aman Sebelum Ditayangkan
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Setiap perubahan tersimpan otomatis dan belum terlihat oleh tamu sampai Anda menekan
              tombol Tayangkan.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-2xl text-[var(--text-primary)]">
              Pembayaran Terverifikasi
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Fitur berbayar langsung terbuka setelah pembayaran Anda berhasil dikonfirmasi.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-2xl text-[var(--text-primary)]">
              Lihat Contoh Langsung
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Coba buka undangan contoh atau telusuri semua pilihan desain sebelum membuat akun.
            </p>
            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                href="/templates"
                className="inline-flex items-center min-h-[36px] font-body text-xs uppercase tracking-[0.16em] text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
              >
                Lihat Desain
              </Link>
              <Link
                href="/i/nadia-dimas"
                className="inline-flex items-center min-h-[36px] font-body text-xs uppercase tracking-[0.16em] text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
              >
                Buka Contoh
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
