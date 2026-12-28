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
    label: "Semua desain standar (termasuk Editorial Gold)",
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

function PlanLedger({ pkg }: { pkg: PackageCatalogItem }) {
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
        "Jumlah tamu & tautan tamu tidak dibatasi",
        "Bebas edit konten, foto & ganti desain selama masa aktif",
        ...FEATURE_ROWS.filter(
          (row) => row.alwaysIncluded || Boolean(pkg.entitlements[row.key])
        ).map((row) => row.label),
      ];

  return (
    <article
      className={`min-w-0 flex flex-col bg-[var(--bg-elevated)] border-x border-b border-[var(--border)] p-7 md:p-9 ${
        pkg.isFeatured
          ? "border-t-2 border-t-[var(--surface-ink)]"
          : "border-t border-t-[var(--border)]"
      }`}
    >
      <div className="space-y-2 pb-6 border-b border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)] min-w-0">
            {pkg.name}
          </h2>
          {pkg.isFeatured && (
            <span className="font-body text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">
              Rekomendasi
            </span>
          )}
        </div>
        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed min-h-[42px]">
          {pkg.tagline}
        </p>
      </div>

      <div className="py-7 border-b border-[var(--border-subtle)] flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="font-display text-4xl sm:text-5xl font-light text-[var(--text-primary)] tabular-nums leading-none">
            {formatIdr(pkg.priceIdr)}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)] mt-2">
            {isFree
              ? "Tanpa biaya · bayar per undangan saat siap terbit"
              : getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
          </p>
        </div>

        <dl className="flex items-center gap-5 font-body text-xs text-[var(--text-secondary)] tabular-nums">
          <div>
            <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
              Masa Aktif
            </dt>
            <dd className="font-display text-xl font-light text-[var(--text-primary)] mt-0.5">
              {isFree ? "Draft" : "12 bln"}
            </dd>
          </div>
          <div className="border-l border-[var(--border-subtle)] pl-5">
            <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
              Media
            </dt>
            <dd className="font-display text-xl font-light text-[var(--text-primary)] mt-0.5">
              {pkg.entitlements.maxStorageMb ?? 25} MB
            </dd>
          </div>
        </dl>
      </div>

      <div className="py-6 space-y-4 flex-1">
        <ul className="space-y-3">
          {highlights.slice(0, 7).map((label) => (
            <li
              key={label}
              className="flex items-start gap-2.5 font-body text-sm text-[var(--text-primary)]"
            >
              <Check
                size={15}
                strokeWidth={1.7}
                className="mt-0.5 shrink-0 text-[var(--accent)]"
                aria-hidden="true"
              />
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <a
          href="#detail-fitur"
          className="inline-flex items-center min-h-[36px] font-body text-xs text-[var(--text-tertiary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
        >
          Lihat detail perbandingan
        </a>
      </div>

      <Link
        href={ctaHref}
        className={`${
          pkg.isFeatured ? "btn-editorial-filled" : "btn-editorial"
        } inline-flex items-center justify-center gap-2 min-h-[48px] !py-3 whitespace-nowrap`}
      >
        {ctaLabel}
        <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
      </Link>
    </article>
  );
}

function AddonLedgerRow({ pkg }: { pkg: PackageCatalogItem }) {
  const isCustomDomain = pkg.code === "addon-custom-domain";
  const isRenewal = pkg.code === "renewal-12m";

  return (
    <div className="py-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="space-y-2 max-w-2xl">
        <div className="flex flex-wrap items-baseline gap-3">
          <h3 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
            {pkg.name}
          </h3>
          <span className="font-body text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">
            Opsional
          </span>
        </div>
        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
          {pkg.tagline}
        </p>
        {isCustomDomain && (
          <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
            Setiap undangan sudah termasuk tautan KalaNikah (contoh: /i/nama-pasangan). Jika ingin
            memakai alamat website sendiri, layanan domain dapat ditambahkan terpisah dengan masa
            aktif 1 tahun.
          </p>
        )}
        {isRenewal && (
          <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
            Menambah 12 bulan masa aktif publikasi untuk undangan yang sudah pernah diterbitkan.
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
        <div className="md:text-right">
          <p className="font-display text-3xl font-light text-[var(--text-primary)] tabular-nums">
            {formatIdr(pkg.priceIdr)}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            {getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
          </p>
        </div>
        <Link
          href="/dashboard?view=invitations"
          className="btn-editorial !w-auto min-h-[44px] !py-2.5 !px-5 inline-flex items-center justify-center whitespace-nowrap shrink-0"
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

      {/* Espresso-ink editorial masthead */}
      <section className="bg-[var(--surface-ink)] text-[var(--surface-ink-fg)] border-b border-[var(--surface-ink-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid gap-8 md:grid-cols-12 items-end">
          <div className="md:col-span-8 space-y-3">
            <p className="font-body text-[11px] uppercase tracking-[0.22em] text-[var(--surface-ink-muted)]">
              Harga Transparan · Tanpa Langganan Bulanan
            </p>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-light leading-[1.06] tracking-[-0.015em] text-[var(--surface-ink-fg)]">
              Rancang gratis. Bayar per undangan saat siap ditayangkan.
            </h1>
          </div>
          <div className="md:col-span-4 space-y-4">
            <p className="font-body text-sm text-[var(--surface-ink-muted)] leading-relaxed">
              Satu akun bebas membuat banyak draft. Setiap undangan memiliki masa aktif 12 bulan
              sejak publikasi berhasil dan bebas diedit tanpa biaya ulang.
            </p>
            <Link
              href="/templates"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 bg-[var(--surface-ink-fg)] text-[var(--surface-ink)] font-body text-xs uppercase tracking-[0.14em] font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Mulai Pilih Desain
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Warm linen free-draft ribbon */}
      {freePlan && (
        <section
          aria-label="Draft gratis sebelum publikasi"
          className="bg-[var(--surface-linen)] border-b border-[var(--border)]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-body text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">
                  {freePlan.name}
                </span>
                <span className="font-display text-2xl font-light text-[var(--text-primary)] tabular-nums">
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
              Coba Desain Gratis
              <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-16">
        <section aria-label="Daftar paket publikasi" className="space-y-6">
          <div
            className={
              paidPlans.length === 1
                ? "grid gap-8 max-w-2xl mx-auto"
                : "grid gap-8 md:grid-cols-2"
            }
          >
            {paidPlans.map((pkg) => (
              <PlanLedger key={pkg.code} pkg={pkg} />
            ))}
          </div>

          <div className="border-t border-b border-[var(--border)] py-5 flex flex-wrap items-center justify-between gap-4 font-body text-xs sm:text-sm text-[var(--text-secondary)]">
            <span className="max-w-3xl leading-relaxed">
              Untuk Wedding Organizer, freelancer, atau vendor yang menerbitkan banyak undangan klien
              dengan sistem poin prabayar reseller (1 poin per publikasi atau aktivasi ulang 6 bulan,
              seluruh desain &amp; fitur standar terbuka).
            </span>
            <Link
              href="/business"
              className="text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] font-medium whitespace-nowrap"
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
            <details className="group border-y border-[var(--border)]">
              <summary className="cursor-pointer list-none min-h-[56px] py-4 flex items-center justify-between gap-4 font-display text-2xl font-light text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors">
                <span>Detail fitur &amp; perbandingan lengkap</span>
                <span
                  aria-hidden="true"
                  className="font-body text-xl font-light text-[var(--text-tertiary)] shrink-0 transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="border-t border-[var(--border-subtle)] overflow-x-auto pb-4">
                <table className="w-full min-w-[600px] border-collapse font-body text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)]">
                      <th
                        scope="col"
                        className="py-3.5 pr-4 text-left font-medium text-[var(--text-primary)]"
                      >
                        Fitur / Kapasitas
                      </th>
                      {plans.map((pkg) => (
                        <th
                          key={pkg.code}
                          scope="col"
                          className="px-4 py-3.5 text-right font-medium text-[var(--text-primary)] whitespace-nowrap"
                        >
                          {pkg.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    <tr>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--text-secondary)]">
                        Masa aktif publikasi
                      </th>
                      {plans.map((pkg) => (
                        <td key={pkg.code} className="px-4 py-3.5 text-right tabular-nums text-[var(--text-primary)]">
                          {pkg.priceIdr <= 0 ? "Draft gratis" : "12 bulan sejak terbit"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--text-secondary)]">
                        Jumlah tamu &amp; RSVP
                      </th>
                      {plans.map((pkg) => (
                        <td key={pkg.code} className="px-4 py-3.5 text-right text-[var(--text-primary)]">
                          {pkg.priceIdr <= 0 ? "Bebas dicoba di draft" : "Tidak dibatasi"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--text-secondary)]">
                        Edit konten &amp; ganti desain selama masa aktif
                      </th>
                      {plans.map((pkg) => (
                        <td key={pkg.code} className="px-4 py-3.5 text-right text-[var(--status-success)] font-medium">
                          Gratis sepuasnya
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--text-secondary)]">
                        Penyimpanan foto &amp; audio
                      </th>
                      {plans.map((pkg) => (
                        <td key={pkg.code} className="px-4 py-3.5 text-right tabular-nums text-[var(--text-primary)]">
                          {pkg.entitlements.maxStorageMb ?? 25} MB
                        </td>
                      ))}
                    </tr>
                    {FEATURE_ROWS.map((row) => (
                      <tr key={row.key}>
                        <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--text-secondary)]">
                          {row.label}
                        </th>
                        {plans.map((pkg) => {
                          const enabled = row.alwaysIncluded || Boolean(pkg.entitlements[row.key]);
                          return (
                            <td key={pkg.code} className="px-4 py-3.5 text-right whitespace-nowrap">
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
          <section aria-label="Tambahan opsional" className="space-y-4">
            <div className="space-y-2 border-b border-[var(--border)] pb-5 max-w-3xl">
              <p className="font-body text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                Opsional
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
                Tambahan &amp; Perpanjangan Opsional
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Semua undangan Personal sudah termasuk tautan KalaNikah dengan keterangan halus
                &ldquo;Made with KalaNikah&rdquo;. Layanan tambahan PhotoBooth dan PhotoWall
                memiliki ruang simpan terpisah hingga 300 foto (250 MB, maksimal 2 MB per foto), dan
                foto PhotoBooth otomatis tampil di layar PhotoWall.
              </p>
            </div>
            <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
              {addons.map((pkg) => (
                <AddonLedgerRow key={pkg.code} pkg={pkg} />
              ))}
            </div>
          </section>
        )}

        <section className="grid gap-10 md:grid-cols-3 pt-4">
          <div className="space-y-2">
            <p className="font-mono text-xs text-[var(--accent)]">01</p>
            <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Aman Sebelum Ditayangkan
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Setiap perubahan tersimpan otomatis dan belum terlihat oleh tamu sampai Anda menekan
              tombol Terbitkan.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-mono text-xs text-[var(--accent)]">02</p>
            <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Pembayaran Terverifikasi
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Fitur berbayar langsung terbuka setelah pembayaran Anda berhasil dikonfirmasi.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-mono text-xs text-[var(--accent)]">03</p>
            <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">
              Lihat Contoh Langsung
            </h3>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Coba buka undangan contoh atau telusuri semua pilihan desain sebelum membuat akun.
            </p>
            <div className="pt-2 flex flex-wrap gap-5">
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
