import type { Metadata } from "next";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import {
  formatIdr,
  getBillingCycleLabel,
  getCompareAtSavings,
  isCustomerVisiblePackage,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";

export const dynamic = "force-dynamic";

const pricingTitle = `Harga & Paket — ${BRAND_META_SUFFIX}`;
const pricingDescription = `Bandingkan paket dan layanan tambahan undangan pernikahan digital ${BRAND_NAME}. Mulai susun gratis, lalu terbitkan saat undangan siap dibagikan.`;

export const metadata: Metadata = {
  title: pricingTitle,
  description: pricingDescription,
  alternates: {
    canonical: "/pricing",
  },
  openGraph: {
    title: pricingTitle,
    description: pricingDescription,
    url: "/pricing",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: pricingTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: pricingTitle,
    description: pricingDescription,
    images: ["/twitter-image"],
  },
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
      className={`ws-card min-w-0 flex flex-col p-5 md:p-8 ${
        pkg.isFeatured ? "border-[var(--ws-primary)]/30" : ""
      }`}
    >
      <div className="space-y-2 pb-4 sm:pb-5 border-b border-[var(--ws-border-subtle)]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] min-w-0">
            {pkg.name}
          </h2>
          {pkg.isFeatured && (
            <span className="text-xs font-medium text-[var(--accent-text)]">
              Rekomendasi
            </span>
          )}
        </div>
        <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed sm:min-h-[42px]">
          {pkg.tagline}
        </p>
      </div>

      <div className="py-4 sm:py-6 border-b border-[var(--ws-border-subtle)] flex flex-wrap items-baseline justify-between gap-4">
        <div>
          {(() => {
            const savings = isFree
              ? null
              : getCompareAtSavings(pkg.priceIdr, pkg.compareAtPriceIdr);
            return savings ? (
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="text-sm text-[var(--ws-text-muted)] line-through tabular-nums">
                  {formatIdr(savings.compareAtIdr)}
                </span>
                <span className="text-xs font-semibold text-[var(--status-success)] tabular-nums">
                  Hemat {savings.percentOff}%
                </span>
              </div>
            ) : null;
          })()}
          <p className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[var(--ws-text)] tabular-nums leading-none">
            {formatIdr(pkg.priceIdr)}
          </p>
          <p className="text-xs text-[var(--ws-text-muted)] mt-2">
            {isFree
              ? "Tanpa biaya · bayar per undangan saat siap terbit"
              : getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
          </p>
        </div>

        <dl className="flex items-center gap-5 text-xs text-[var(--ws-text-secondary)] tabular-nums">
          <div>
            <dt className="text-xs text-[var(--ws-text-muted)]">Masa Aktif</dt>
            <dd className="text-base font-semibold text-[var(--ws-text)] mt-0.5">
              {isFree ? "Draft" : "12 bln"}
            </dd>
          </div>
          <div className="border-l border-[var(--ws-border-subtle)] pl-5">
            <dt className="text-xs text-[var(--ws-text-muted)]">Media</dt>
            <dd className="text-base font-semibold text-[var(--ws-text)] mt-0.5">
              {pkg.entitlements.maxStorageMb ?? 25} MB
            </dd>
          </div>
        </dl>
      </div>

      <div className="py-4 sm:py-6 space-y-3 sm:space-y-4 flex-1">
        <ul className="space-y-2.5 sm:space-y-3">
          {highlights.slice(0, 7).map((label) => (
            <li
              key={label}
              className="flex items-start gap-2.5 text-sm text-[var(--ws-text)]"
            >
              <Check
                size={15}
                strokeWidth={2}
                className="mt-0.5 shrink-0 text-[var(--ws-accent)]"
                aria-hidden="true"
              />
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <a
          href="#detail-fitur"
          className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-xs font-medium text-[var(--ws-text-muted)] underline underline-offset-4 hover:text-[var(--ws-text)]"
        >
          Lihat detail perbandingan
        </a>
      </div>

      <Link
        href={ctaHref}
        className={`${
          pkg.isFeatured ? "ws-btn-primary" : "ws-btn-secondary"
        } w-full min-h-[46px] whitespace-nowrap`}
      >
        {ctaLabel}
        <ArrowRight size={14} strokeWidth={1.8} aria-hidden="true" />
      </Link>
    </article>
  );
}

function AddonLedgerRow({ pkg }: { pkg: PackageCatalogItem }) {
  const isRenewal = pkg.code === "renewal-12m";

  return (
    <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="space-y-1.5 max-w-2xl">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h3 className="text-lg sm:text-xl font-semibold text-[var(--ws-text)]">
            {pkg.name}
          </h3>
          <span className="text-xs font-medium text-[var(--accent-text)]">
            Opsional
          </span>
        </div>
        <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
          {pkg.tagline}
        </p>
        {isRenewal && (
          <p className="text-xs text-[var(--ws-text-muted)] leading-relaxed">
            Menambah 12 bulan masa aktif publikasi untuk undangan yang sudah pernah diterbitkan.
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
        <div className="md:text-right">
          {(() => {
            const savings = getCompareAtSavings(pkg.priceIdr, pkg.compareAtPriceIdr);
            return savings ? (
              <div className="flex flex-wrap items-center md:justify-end gap-2 mb-0.5">
                <span className="text-xs text-[var(--ws-text-muted)] line-through tabular-nums">
                  {formatIdr(savings.compareAtIdr)}
                </span>
                <span className="text-xs font-semibold text-[var(--status-success)] tabular-nums">
                  Hemat {savings.percentOff}%
                </span>
              </div>
            ) : null;
          })()}
          <p className="text-2xl font-semibold text-[var(--ws-text)] tabular-nums">
            {formatIdr(pkg.priceIdr)}
          </p>
          <p className="text-xs text-[var(--ws-text-muted)]">
            {getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
          </p>
        </div>
        <Link
          href="/dashboard?view=invitations"
          className="ws-btn-secondary min-h-[44px] w-full sm:w-auto justify-center whitespace-nowrap shrink-0"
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
    <div className="kn-workspace min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)] flex flex-col">
      <PublicHeader active="pricing" />

      {/* Warm Espresso Masthead */}
      <section className="bg-[var(--surface-ink)] text-[var(--surface-ink-fg)] border-b border-[var(--surface-ink-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-16 grid gap-5 md:gap-8 md:grid-cols-12 items-end">
          <div className="md:col-span-8 space-y-3">
            <p className="text-xs font-medium text-[var(--accent-muted)]">
              Harga transparan · Tanpa langganan bulanan
            </p>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--surface-ink-fg)]">
              Rancang gratis. Bayar per undangan saat siap ditayangkan.
            </h1>
          </div>
          <div className="md:col-span-4 space-y-3 sm:space-y-4">
            <p className="text-sm text-[var(--surface-ink-muted)] leading-relaxed">
              Satu akun bebas membuat banyak draft. Setiap undangan memiliki masa aktif 12 bulan
              sejak publikasi berhasil dan bebas diedit tanpa biaya ulang.
            </p>
            <Link
              href="/templates"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-[11px] bg-[var(--surface-ink-fg)] text-[var(--surface-ink)] text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Mulai Pilih Desain
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 md:py-14 space-y-8 md:space-y-12">
        {/* Soft free-draft banner */}
        {freePlan && (
          <section
            aria-label="Draft gratis sebelum publikasi"
            className="ws-card-soft p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
          >
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-xs font-semibold text-[var(--accent-text)]">
                  {freePlan.name}
                </span>
                <span className="text-lg font-semibold text-[var(--ws-text)] tabular-nums">
                  {formatIdr(freePlan.priceIdr)}
                </span>
              </div>
              <p className="text-sm text-[var(--ws-text)] leading-relaxed">
                {freePlan.tagline}
              </p>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Buat banyak draft · Edit teks, foto, musik &amp; desain · Pratinjau tampilan tamu tanpa batas waktu
              </p>
            </div>
            <Link
              href="/templates"
              className="ws-btn-secondary min-h-[44px] w-full sm:w-auto justify-center whitespace-nowrap shrink-0"
            >
              Coba Desain Gratis
              <ArrowRight size={14} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </section>
        )}

        <section aria-label="Daftar paket publikasi" className="space-y-5">
          <div
            className={
              paidPlans.length === 1
                ? "grid gap-6 max-w-2xl mx-auto"
                : "grid gap-6 md:grid-cols-2"
            }
          >
            {paidPlans.map((pkg) => (
              <PlanLedger key={pkg.code} pkg={pkg} />
            ))}
          </div>

          <div className="ws-card p-5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-[var(--ws-text-secondary)]">
            <span className="max-w-3xl leading-relaxed">
              Untuk Wedding Organizer, freelancer, atau vendor yang menerbitkan banyak undangan klien
              dengan sistem poin prabayar reseller (1 poin per publikasi atau aktivasi ulang 6 bulan,
              seluruh desain &amp; fitur standar terbuka).
            </span>
            <Link
              href="/business"
              className="inline-flex items-center min-h-[44px] sm:min-h-0 text-[var(--ws-text)] underline underline-offset-4 hover:text-[var(--accent-text)] font-medium whitespace-nowrap"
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
            <details className="group ws-card overflow-hidden">
              <summary className="cursor-pointer list-none min-h-[58px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-base sm:text-lg font-semibold text-[var(--ws-text)] hover:text-[var(--accent-text)] transition-colors">
                <span>Detail fitur &amp; perbandingan lengkap</span>
                <span
                  aria-hidden="true"
                  className="text-xl font-light text-[var(--ws-text-muted)] shrink-0 transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="border-t border-[var(--ws-border-subtle)] overflow-x-auto px-5 sm:px-6 pb-4">
                <table className="w-full min-w-[600px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--ws-border-subtle)]">
                      <th
                        scope="col"
                        className="py-3.5 pr-4 text-left font-semibold text-[var(--ws-text)]"
                      >
                        Fitur / Kapasitas
                      </th>
                      {plans.map((pkg) => (
                        <th
                          key={pkg.code}
                          scope="col"
                          className="px-4 py-3.5 text-right font-semibold text-[var(--ws-text)] whitespace-nowrap"
                        >
                          {pkg.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ws-border-subtle)]">
                    <tr>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--ws-text-secondary)]">
                        Masa aktif publikasi
                      </th>
                      {plans.map((pkg) => (
                        <td key={pkg.code} className="px-4 py-3.5 text-right tabular-nums text-[var(--ws-text)]">
                          {pkg.priceIdr <= 0 ? "Draft gratis" : "12 bulan sejak terbit"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--ws-text-secondary)]">
                        Jumlah tamu &amp; RSVP
                      </th>
                      {plans.map((pkg) => (
                        <td key={pkg.code} className="px-4 py-3.5 text-right text-[var(--ws-text)]">
                          {pkg.priceIdr <= 0 ? "Bebas dicoba di draft" : "Tidak dibatasi"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--ws-text-secondary)]">
                        Edit konten &amp; ganti desain selama masa aktif
                      </th>
                      {plans.map((pkg) => (
                        <td key={pkg.code} className="px-4 py-3.5 text-right text-[var(--status-success)] font-medium">
                          Gratis sepuasnya
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--ws-text-secondary)]">
                        Penyimpanan foto &amp; audio
                      </th>
                      {plans.map((pkg) => (
                        <td key={pkg.code} className="px-4 py-3.5 text-right tabular-nums text-[var(--ws-text)]">
                          {pkg.entitlements.maxStorageMb ?? 25} MB
                        </td>
                      ))}
                    </tr>
                    {FEATURE_ROWS.map((row) => (
                      <tr key={row.key}>
                        <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--ws-text-secondary)]">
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
                                    : "text-[var(--ws-text-muted)]"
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
            <div className="space-y-1.5 max-w-3xl">
              <p className="text-xs font-medium text-[var(--accent-text)]">
                Opsional
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                Tambahan &amp; Perpanjangan Opsional
              </h2>
              <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                Semua undangan Personal sudah termasuk tautan KalaNikah dengan keterangan halus
                &ldquo;Made with KalaNikah&rdquo;. Layanan tambahan PhotoBooth dan PhotoWall
                memiliki ruang simpan terpisah hingga 300 foto (250 MB, maksimal 2 MB per foto), dan
                foto PhotoBooth otomatis tampil di layar PhotoWall.
              </p>
            </div>
            <div className="ws-card overflow-hidden divide-y divide-[var(--ws-border-subtle)]">
              {addons.map((pkg) => (
                <AddonLedgerRow key={pkg.code} pkg={pkg} />
              ))}
            </div>
          </section>
        )}

        <section className="grid gap-5 md:grid-cols-3 pt-2">
          <div className="ws-card p-6 space-y-2">
            <p className="text-xs font-semibold text-[var(--accent-text)] tabular-nums">01</p>
            <h3 className="text-lg font-semibold text-[var(--ws-text)]">
              Aman Sebelum Ditayangkan
            </h3>
            <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
              Setiap perubahan tersimpan otomatis dan belum terlihat oleh tamu sampai Anda menekan
              tombol Terbitkan.
            </p>
          </div>
          <div className="ws-card p-6 space-y-2">
            <p className="text-xs font-semibold text-[var(--accent-text)] tabular-nums">02</p>
            <h3 className="text-lg font-semibold text-[var(--ws-text)]">
              Pembayaran Terverifikasi
            </h3>
            <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
              Fitur berbayar langsung terbuka setelah pembayaran Anda berhasil dikonfirmasi.
            </p>
          </div>
          <div className="ws-card p-6 space-y-2">
            <p className="text-xs font-semibold text-[var(--accent-text)] tabular-nums">03</p>
            <h3 className="text-lg font-semibold text-[var(--ws-text)]">
              Lihat Contoh Langsung
            </h3>
            <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
              Coba buka undangan contoh atau telusuri semua pilihan desain sebelum membuat akun.
            </p>
            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                href="/templates"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-xs font-medium text-[var(--ws-text)] underline underline-offset-4 hover:text-[var(--accent-text)]"
              >
                Lihat Desain
              </Link>
              <Link
                href="/i/nadia-dimas"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-xs font-medium text-[var(--ws-text)] underline underline-offset-4 hover:text-[var(--accent-text)]"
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
