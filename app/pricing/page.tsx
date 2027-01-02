import type { Metadata } from "next";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { PricingComparisonAccordion } from "@/src/components/public/PricingComparisonAccordion";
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

const pricingTitle = `Harga & Paket | ${BRAND_META_SUFFIX}`;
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

const ADDON_ARTWORKS: Record<string, string> = {
  "addon-photobooth": "/images/templates/celebration-party-toast.webp",
  "addon-photowall": "/images/templates/celebration-cake.webp",
  "addon-photobooth-bundle": "/images/templates/celebration-bouquet.webp",
  "renewal-12m": "/images/templates/riviera-sun-emblem.webp",
};

function KeepsakeTicketPlan({ pkg }: { pkg: PackageCatalogItem }) {
  const isFree = pkg.priceIdr <= 0;
  const savings = isFree ? null : getCompareAtSavings(pkg.priceIdr, pkg.compareAtPriceIdr);

  const highlights = [
    "Jumlah tamu & tautan WhatsApp tidak dibatasi",
    "Bebas edit konten, foto & ganti desain selama masa aktif",
    ...FEATURE_ROWS.filter(
      (row) => row.alwaysIncluded || Boolean(pkg.entitlements[row.key])
    ).map((row) => row.label),
  ];

  return (
    <article className="relative rounded-[22px] bg-[#fffdf9] text-[#1e1512] border border-[#dfcfba] kn-print-shadow overflow-hidden">
      <div className="p-6 sm:p-9 grid gap-8 md:grid-cols-12 items-start">
        <div className="md:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <p className="ed-kicker text-[var(--ed-primary)]">Rekomendasi Utama · Sekali Bayar</p>
            <h2 className="font-display text-3xl sm:text-5xl text-[var(--ed-ink)] leading-tight">
              {pkg.name}
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--ed-ink-soft)] leading-relaxed max-w-lg">
              {pkg.tagline}
            </p>
          </div>

          <ul className="grid sm:grid-cols-2 gap-3 pt-2">
            {highlights.slice(0, 8).map((label) => (
              <li key={label} className="flex items-start gap-2.5 text-sm text-[var(--ed-ink)]">
                <Check
                  size={16}
                  strokeWidth={2.2}
                  className="mt-0.5 shrink-0 text-[var(--ed-forest)]"
                  aria-hidden="true"
                />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-5 rounded-[16px] bg-[var(--ed-linen)] border border-[#dccab0] p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              {savings ? (
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-sm text-[var(--ed-ink-muted)] line-through tabular-nums">
                    {formatIdr(savings.compareAtIdr)}
                  </span>
                  <span className="text-xs font-semibold text-[var(--ed-forest)] tabular-nums">
                    Hemat {savings.percentOff}%
                  </span>
                </div>
              ) : null}
              <p className="font-display text-4xl sm:text-5xl text-[var(--ed-primary)] tabular-nums leading-none">
                {formatIdr(pkg.priceIdr)}
              </p>
              <p className="text-xs text-[var(--ed-ink-muted)] mt-2">
                {getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/templates/letter-wax-seal.webp"
              alt=""
              aria-hidden="true"
              width={56}
              height={56}
              className="w-12 h-12 object-contain shrink-0 -rotate-12"
            />
          </div>

          <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-dashed border-[#c8b39a] text-xs tabular-nums">
            <div>
              <dt className="text-[var(--ed-ink-muted)]">Masa Aktif</dt>
              <dd className="font-display text-xl text-[var(--ed-ink)] mt-0.5">12 bulan</dd>
            </div>
            <div>
              <dt className="text-[var(--ed-ink-muted)]">Ruang Media</dt>
              <dd className="font-display text-xl text-[var(--ed-ink)] mt-0.5">
                {pkg.entitlements.maxStorageMb ?? 200} MB
              </dd>
            </div>
          </dl>

          <Link href="/templates" className="ed-btn-primary w-full justify-center">
            Pilih {pkg.name}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Perforated bottom stub */}
      <div className="relative flex items-center px-6 bg-[#fffdf9]">
        <span
          aria-hidden="true"
          className="absolute -left-3.5 h-7 w-7 rounded-full bg-[var(--ed-canvas)] border-r border-[#dfcfba]"
        />
        <div className="w-full kn-ticket-edge" />
        <span
          aria-hidden="true"
          className="absolute -right-3.5 h-7 w-7 rounded-full bg-[var(--ed-canvas)] border-l border-[#dfcfba]"
        />
      </div>

      <div className="px-6 sm:px-9 py-4 bg-[#f5ecdc] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[var(--ed-ink-soft)]">
        <span>
          Mengelola banyak undangan klien sebagai WO atau vendor? Lihat sistem KalaPoin prabayar.
        </span>
        <Link href="/business" className="ed-btn-link !min-h-[38px] text-xs sm:text-sm shrink-0">
          Program Reseller →
        </Link>
      </div>
    </article>
  );
}

export default async function PricingPage() {
  const { packages } = await listActivePackages(false);
  const visiblePackages = packages.filter((p) => isCustomerVisiblePackage(p));
  const plans = visiblePackages.filter((p) => p.kind === "plan");
  const freePlan = plans.find((p) => p.priceIdr <= 0) ?? null;
  const paidPlans = plans.filter((p) => p.priceIdr > 0);
  const addons = visiblePackages.filter((p) => p.kind === "addon");

  const comparisonColumns = plans.map((pkg) => ({
    code: pkg.code,
    name: pkg.name,
    isFree: pkg.priceIdr <= 0,
    maxStorageMb: pkg.entitlements.maxStorageMb ?? 25,
  }));

  const comparisonRows = FEATURE_ROWS.map((row) => ({
    key: row.key,
    label: row.label,
    values: Object.fromEntries(
      plans.map((pkg) => [
        pkg.code,
        Boolean(row.alwaysIncluded || pkg.entitlements[row.key]),
      ])
    ),
  }));

  return (
    <div className="kn-editorial kn-paper-grain min-h-screen bg-[var(--ed-canvas)] text-[var(--ed-ink)] flex flex-col">
      <PublicHeader active="pricing" />

      <main className="flex-1 overflow-x-clip">
        {/* Bold Botanical Forest Masthead (distinct from / and /templates) */}
        <section className="relative bg-[var(--ed-forest)] kn-paper-grain-dark text-[#f6f0e4] overflow-hidden">
          <div className="ed-container py-12 md:py-20 grid gap-8 md:grid-cols-12 items-end">
            <div className="md:col-span-8 space-y-3">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#e8c67c]">
                Harga Transparan · Tanpa Langganan Bulanan
              </p>
              <h1
                className="font-display leading-[1.04] tracking-[-0.025em] text-[#fdf8f1]"
                style={{ fontSize: "clamp(2.35rem, 4.8vw, 4rem)" }}
              >
                Rancang sepuasnya{" "}
                <em className="italic font-normal text-[#f2d28b]">gratis.</em> Bayar saat siap
                ditayangkan.
              </h1>
            </div>
            <div className="md:col-span-4 space-y-4">
              <p className="text-sm sm:text-[15px] text-[#c2d0c7] leading-relaxed">
                Satu akun bebas membuat banyak draft. Masa aktif 12 bulan sejak terbit tanpa
                pemotongan otomatis.
              </p>
              <Link
                href="/templates"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#f2d28b] text-[#1a1210] text-sm font-semibold hover:bg-[#f7e2b2] transition-colors whitespace-nowrap"
              >
                Mulai Pilih Desain
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <div className="ed-container py-12 md:py-16 space-y-14 md:space-y-20">
          {/* Free Draft Invitation Note */}
          {freePlan ? (
            <section
              aria-label="Draft gratis sebelum publikasi"
              className="rounded-[18px] bg-[var(--ed-marigold-soft)] border border-[#e3c78f] px-6 py-6 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-5 kn-stamp-shadow"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="ed-kicker text-[var(--ed-ink)]">{freePlan.name}</span>
                  <span className="font-display text-2xl text-[var(--ed-primary)] tabular-nums">
                    {formatIdr(freePlan.priceIdr)}
                  </span>
                </div>
                <p className="text-sm sm:text-[15px] text-[var(--ed-ink)] leading-relaxed">
                  {freePlan.tagline}
                </p>
                <p className="text-xs text-[var(--ed-ink-soft)]">
                  Buat banyak draft · Edit teks, foto, musik &amp; desain · Pratinjau tanpa batas waktu
                </p>
              </div>
              <Link href="/templates" className="ed-btn-secondary shrink-0">
                Coba Gratis
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </section>
          ) : null}

          {/* Keepsake Ticket Plans */}
          <section aria-label="Daftar paket publikasi" className="space-y-8">
            {paidPlans.map((pkg) => (
              <KeepsakeTicketPlan key={pkg.code} pkg={pkg} />
            ))}
          </section>

          {/* Animated Comparison Accordion */}
          {plans.length > 0 ? (
            <section id="detail-fitur" aria-label="Perbandingan fitur paket" className="scroll-mt-24">
              <PricingComparisonAccordion
                plans={comparisonColumns}
                featureRows={comparisonRows}
              />
            </section>
          ) : null}

          {/* Visual Add-ons Menu */}
          {addons.length > 0 ? (
            <section aria-label="Tambahan opsional" className="space-y-7">
              <div className="space-y-2 max-w-3xl">
                <p className="ed-kicker text-[var(--ed-primary)]">Pelengkap Acara</p>
                <h2 className="font-display text-3xl sm:text-4xl text-[var(--ed-ink)]">
                  Tambahan &amp; Perpanjangan Opsional
                </h2>
                <p className="text-sm sm:text-[15px] text-[var(--ed-ink-soft)] leading-relaxed">
                  Tambahkan keseruan kamera tamu PhotoBooth dan layar PhotoWall langsung di lokasi
                  resepsi (kuota bersama hingga 300 foto atau 250 MB).
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {addons.map((pkg) => {
                  const savings = getCompareAtSavings(pkg.priceIdr, pkg.compareAtPriceIdr);
                  const art = ADDON_ARTWORKS[pkg.code] ?? "/images/templates/riviera-sun-emblem.webp";
                  return (
                    <article
                      key={pkg.code}
                      className="rounded-[18px] bg-[#fffdf9] border border-[var(--ed-rule)] p-5 sm:p-6 flex gap-4 sm:gap-5 items-start kn-print-shadow"
                    >
                      <div className="w-20 sm:w-24 aspect-square rounded-[12px] overflow-hidden bg-[var(--ed-linen)] shrink-0 border border-[var(--ed-rule)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={art}
                          alt={pkg.name}
                          width={96}
                          height={96}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-display text-2xl text-[var(--ed-ink)] leading-tight">
                            {pkg.name}
                          </h3>
                          <span className="text-xs text-[var(--ed-ink-muted)]">Opsional</span>
                        </div>
                        <p className="text-sm text-[var(--ed-ink-soft)] leading-relaxed">
                          {pkg.tagline}
                        </p>
                        <div className="pt-2 flex flex-wrap items-end justify-between gap-3 border-t border-[var(--ed-rule)]">
                          <div>
                            {savings ? (
                              <span className="block text-xs text-[var(--ed-ink-muted)] tabular-nums">
                                <span className="line-through mr-1.5">
                                  {formatIdr(savings.compareAtIdr)}
                                </span>
                                <span className="font-semibold text-[var(--ed-forest)]">
                                  Hemat {savings.percentOff}%
                                </span>
                              </span>
                            ) : null}
                            <span className="font-display text-2xl sm:text-3xl text-[var(--ed-primary)] tabular-nums">
                              {formatIdr(pkg.priceIdr)}
                            </span>
                          </div>
                          <Link
                            href="/dashboard?view=invitations"
                            className="ed-btn-link !min-h-[38px] text-xs sm:text-sm"
                          >
                            Atur di Dashboard
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Three Warm Guarantees */}
          <section className="grid gap-6 md:grid-cols-3 pt-4">
            {[
              {
                num: "01.",
                title: "Aman Sebelum Tayang",
                desc: "Semua perubahan tersimpan otomatis sebagai draft pribadi sampai Anda siap menekan Terbitkan.",
              },
              {
                num: "02.",
                title: "Aktif Seketika",
                desc: "Fitur dan publikasi langsung terbuka begitu pembayaran terverifikasi otomatis.",
              },
              {
                num: "03.",
                title: "Lihat Contoh Nyata",
                desc: "Jelajahi 15 pilihan desain dan buka undangan contoh sebelum membuat akun.",
              },
            ].map((g) => (
              <div
                key={g.num}
                className="rounded-[16px] bg-[var(--ed-linen)] border border-[var(--ed-rule)] p-6 space-y-2"
              >
                <p className="font-display italic text-3xl text-[var(--ed-primary)] tabular-nums">
                  {g.num}
                </p>
                <h3 className="font-display text-xl text-[var(--ed-ink)]">{g.title}</h3>
                <p className="text-sm text-[var(--ed-ink-soft)] leading-relaxed">{g.desc}</p>
              </div>
            ))}
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
