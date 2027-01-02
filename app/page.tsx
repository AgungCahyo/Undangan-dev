import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { FaqAccordion } from "@/src/components/public/FaqAccordion";
import { HeroStationeryDeck } from "@/src/components/public/HeroStationeryDeck";
import { TemplateMarqueeRibbon } from "@/src/components/public/TemplateMarqueeRibbon";
import { FeatureShowcaseTabs } from "@/src/components/public/FeatureShowcaseTabs";
import { buildPublicTemplateSummaries } from "@/src/modules/invitations/template-summaries";
import {
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORY_LABELS,
} from "@/src/modules/invitations/templates-catalog";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import { formatIdr, getBillingCycleLabel } from "@/src/modules/billing/packages-catalog";
import { themes } from "@/src/data/theme";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { BRAND_META_SUFFIX, BRAND_NAME, getSiteUrl } from "@/src/config/brand";

export const dynamic = "force-dynamic";

const homeDescription = `Buat undangan pernikahan digital yang berkarakter bersama ${BRAND_NAME}. Susun cerita, foto, musik, dan RSVP dengan tenang, lalu bagikan tautan personal lewat WhatsApp.`;

export const metadata: Metadata = {
  title: BRAND_META_SUFFIX,
  description: homeDescription,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: BRAND_META_SUFFIX,
    description: homeDescription,
    url: "/",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: BRAND_META_SUFFIX }],
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND_META_SUFFIX,
    description: homeDescription,
    images: ["/twitter-image"],
  },
};

const JOURNEY_STEPS = [
  {
    num: "01",
    title: "Pilih suasana favorit",
    description:
      "Jelajahi 15 koleksi desain kami yang berbeda karakter, dari botanik kaca hingga pendopo Nusantara. Lihat langsung contoh layar ponselnya.",
    stamp: "/images/templates/riviera-sun-emblem.webp",
  },
  {
    num: "02",
    title: "Rangkai kisah & foto",
    description:
      "Isi nama mempelai, jadwal acara, musik pengiring berlirik, serta galeri foto. Setiap perubahan tersimpan otomatis tanpa takut hilang.",
    stamp: "/images/templates/garden-specimen-stamp.webp",
  },
  {
    num: "03",
    title: "Terbitkan & sapa tamu",
    description:
      "Lunasi saat undangan benar-benar siap tayang, lalu bagikan tautan personal sesuai nama tamu langsung lewat WhatsApp.",
    stamp: "/images/templates/letter-postage-stamp.webp",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Apakah saya harus langsung membayar untuk mencoba?",
    a: "Tidak. Anda dapat memilih desain, mengisi cerita, menambah foto, dan memeriksa tampilannya secara gratis tanpa batas waktu. Pembayaran hanya dilakukan saat undangan siap ditayangkan.",
  },
  {
    q: "Apakah tamu bisa melihat sebelum saya selesai menyusun?",
    a: "Tidak. Semua perubahan Anda tersimpan pribadi sebagai draft dan baru tampil ke tamu setelah Anda menekan tombol Terbitkan.",
  },
  {
    q: "Berapa lama undangan aktif setelah diterbitkan?",
    a: "Paket Personal aktif 12 bulan sejak publikasi berhasil tanpa langganan bulanan otomatis. Untuk reseller dan WO, setiap publikasi memberi masa aktif 6 bulan.",
  },
  {
    q: "Bisakah saya mengganti desain atau foto setelah tayang?",
    a: "Bisa. Anda bebas mengganti desain template, foto, lagu, dan teks kapan saja selama masa aktif tanpa kehilangan data tamu maupun RSVP.",
  },
] as const;

export default async function KalaNikahHomePage() {
  const { packages } = await listActivePackages(false);
  const plans = packages.filter((p) => p.kind === "plan");
  const freePlan = plans.find((pkg) => pkg.priceIdr <= 0);
  const paidPlan = plans.find((pkg) => pkg.priceIdr > 0) ?? null;

  const summaries = buildPublicTemplateSummaries();
  const leadTemplate =
    TEMPLATE_CATALOG.find((t) => t.slug === "editorial-gold") ?? TEMPLATE_CATALOG[0]!;
  const sideTemplates = [
    TEMPLATE_CATALOG.find((t) => t.slug === "the-letter"),
    TEMPLATE_CATALOG.find((t) => t.slug === "classic-burgundy"),
  ].filter((t): t is (typeof TEMPLATE_CATALOG)[number] => Boolean(t));

  const leadPalette = themes[leadTemplate.theme];
  const siteUrl = getSiteUrl();
  const minPaidPrice = paidPlan ? paidPlan.priceIdr : 0;

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: BRAND_NAME,
        url: siteUrl,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        inLanguage: "id-ID",
        description: homeDescription,
        offers: {
          "@type": "Offer",
          priceCurrency: "IDR",
          price: minPaidPrice > 0 ? minPaidPrice : 0,
          availability: "https://schema.org/InStock",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="kn-editorial kn-paper-grain min-h-screen bg-[var(--ed-canvas)] text-[var(--ed-ink)] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <PublicHeader active="home" />

      <main className="flex-1 overflow-x-clip">
        {/* 1. EXPRESSIVE ATELIER HERO with interactive tilted stationery deck */}
        <section className="relative ed-container pt-8 pb-14 md:pt-14 md:pb-24">
          <div className="grid gap-10 lg:gap-12 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="ed-kicker text-[var(--ed-primary)]">
                Studio Undangan Pernikahan Digital · Indonesia
              </p>

              <h1
                className="font-display font-medium leading-[1.02] tracking-[-0.03em] text-[var(--ed-ink)]"
                style={{ fontSize: "clamp(2.5rem, 5.2vw, 4.5rem)" }}
              >
                Undangan yang terasa{" "}
                <em className="italic text-[var(--ed-primary)] font-normal">personal</em> sejak
                amplop pertama dibuka.
              </h1>

              <p className="text-base sm:text-[17px] text-[var(--ed-ink-soft)] leading-relaxed max-w-[46ch]">
                Bukan cetakan seragam. Susun cerita cinta, galeri foto, lagu berlirik, dan tautan
                WhatsApp untuk tiap tamu di ruang kerja yang hangat dan mudah diikuti siapa saja.
              </p>

              <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <Link href="/templates" className="ed-btn-primary justify-center px-7">
                  Mulai Buat Gratis
                  <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
                </Link>
                <Link href="/i/nadia-dimas" className="ed-btn-secondary justify-center px-6">
                  Lihat Contoh Live
                  <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden="true" />
                </Link>
              </div>

              <div className="pt-5 border-t border-[var(--ed-rule)] grid grid-cols-3 gap-4 max-w-md">
                <div>
                  <p className="font-display text-2xl sm:text-3xl text-[var(--ed-ink)] tabular-nums leading-none">
                    {TEMPLATE_CATALOG.length}
                  </p>
                  <p className="text-xs text-[var(--ed-ink-muted)] mt-1">Desain siap pakai</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl text-[var(--ed-primary)] tabular-nums leading-none">
                    Rp0
                  </p>
                  <p className="text-xs text-[var(--ed-ink-muted)] mt-1">Susun draft gratis</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl text-[var(--ed-forest)] tabular-nums leading-none">
                    12 bln
                  </p>
                  <p className="text-xs text-[var(--ed-ink-muted)] mt-1">Masa aktif tayang</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroStationeryDeck />
            </div>
          </div>
        </section>

        {/* 2. KINETIC LOOKBOOK MARQUEE on warm linen band */}
        <section className="border-y border-[var(--ed-rule)] bg-[var(--ed-linen)] py-10 md:py-12">
          <div className="ed-container flex flex-wrap items-end justify-between gap-4 mb-5">
            <div className="space-y-1">
              <p className="ed-kicker text-[var(--ed-forest)]">15 Dunia Visual Berbeda</p>
              <h2 className="font-display text-2xl sm:text-3xl text-[var(--ed-ink)]">
                Dari stationery Prancis hingga pendopo Nusantara.
              </h2>
            </div>
            <Link href="/templates" className="ed-btn-link">
              Jelajahi seluruh katalog
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <TemplateMarqueeRibbon items={summaries} />
        </section>

        {/* 3. ASYMMETRIC MAGAZINE SPREAD: Featured Editions */}
        <section className="ed-container py-16 md:py-24 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <p className="ed-kicker text-[var(--ed-primary)]">Pilihan Kurator</p>
              <h2
                className="font-display leading-[1.06] text-[var(--ed-ink)]"
                style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)" }}
              >
                Rancangan yang punya{" "}
                <em className="italic font-normal text-[var(--ed-accent)]">jiwa</em> dan detail
                cetakan nyata.
              </h2>
            </div>
            <p className="text-sm sm:text-[15px] text-[var(--ed-ink-soft)] max-w-sm leading-relaxed">
              Setiap tema membawa tipografi, tekstur kertas, dan ornamen tersendiri. Data dan foto
              Anda tetap utuh saat berpindah desain.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 items-start">
            {/* Hero arch-framed specimen */}
            <article className="lg:col-span-7 group">
              <Link
                href={`/templates/${leadTemplate.slug}`}
                className="block relative aspect-[4/3] sm:aspect-[5/4] overflow-hidden kn-arch bg-[var(--ed-linen)] border-[6px] border-[#fffdf9] kn-print-shadow"
                style={{ backgroundColor: leadPalette.bgSecondary }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl(leadTemplate.previewImage, 828)}
                  alt={`Sampul desain ${leadTemplate.label}`}
                  width={828}
                  height={621}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.04]"
                />
              </Link>
              <div className="pt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-lg">
                  <div className="flex items-center gap-2 text-xs text-[var(--ed-ink-muted)]">
                    <span>Edisi Unggulan · {TEMPLATE_CATEGORY_LABELS[leadTemplate.category]}</span>
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span
                        className="h-3 w-3 rounded-full border border-[var(--ed-rule-strong)]"
                        style={{ backgroundColor: leadPalette.bgPrimary }}
                      />
                      <span
                        className="h-3 w-3 rounded-full border border-[var(--ed-rule-strong)]"
                        style={{ backgroundColor: leadPalette.accent }}
                      />
                    </span>
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl text-[var(--ed-ink)]">
                    {leadTemplate.label}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-[var(--ed-ink-soft)] leading-relaxed">
                    {leadTemplate.description}
                  </p>
                </div>
                <Link
                  href={`/dashboard?template=${encodeURIComponent(leadTemplate.slug)}`}
                  className="ed-btn-primary shrink-0"
                >
                  Pakai Desain Ini
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* Stacked tilted postcard pair */}
            <div className="lg:col-span-5 space-y-6 lg:pt-8">
              {sideTemplates.map((item, idx) => {
                const palette = themes[item.theme];
                return (
                  <article
                    key={item.slug}
                    className={`rounded-[16px] bg-[#fffdf9] border border-[var(--ed-rule)] p-4 sm:p-5 flex gap-4 items-center kn-print-shadow transition-transform duration-200 hover:-translate-y-1 ${
                      idx === 0 ? "sm:rotate-[1deg]" : "sm:-rotate-[1deg]"
                    } hover:rotate-0`}
                  >
                    <Link
                      href={`/templates/${item.slug}`}
                      className="w-24 sm:w-28 aspect-[3/4] shrink-0 overflow-hidden rounded-[10px] block"
                      style={{ backgroundColor: palette.bgSecondary }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolvePreviewImageUrl(item.previewImage, 384)}
                        alt={`Sampul desain ${item.label}`}
                        width={384}
                        height={512}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-xs text-[var(--ed-ink-muted)]">
                        {TEMPLATE_CATEGORY_LABELS[item.category]} · {palette.label}
                      </p>
                      <h3 className="font-display text-2xl text-[var(--ed-ink)] leading-snug">
                        {item.label}
                      </h3>
                      <p className="text-sm text-[var(--ed-ink-soft)] line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                      <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
                        <Link
                          href={`/templates/${item.slug}`}
                          className="text-[var(--ed-ink)] underline underline-offset-4 hover:text-[var(--ed-primary)] min-h-[36px] inline-flex items-center"
                        >
                          Lihat contoh
                        </Link>
                        <Link
                          href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
                          className="text-[var(--ed-primary)] hover:underline min-h-[36px] inline-flex items-center"
                        >
                          Pakai desain →
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}

              <div className="rounded-[16px] bg-[var(--ed-marigold-soft)] border border-[#e3c78f] p-5 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/templates/riviera-lemon-branch.webp"
                  alt=""
                  aria-hidden="true"
                  width={72}
                  height={72}
                  className="w-14 h-14 object-contain shrink-0 mix-blend-multiply"
                />
                <div className="space-y-1">
                  <p className="font-display text-lg text-[var(--ed-ink)] leading-tight">
                    Bisa ganti desain kapan saja
                  </p>
                  <p className="text-xs text-[var(--ed-ink-soft)] leading-relaxed">
                    Semua teks, foto, musik, dan daftar tamu otomatis berpindah rapi ke tema baru.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. DEEP BOTANICAL FOREST CHAPTER: Interactive Feature Showcase */}
        <section className="relative bg-[var(--ed-forest)] kn-paper-grain-dark text-[var(--ed-forest-fg)] overflow-hidden">
          <div className="ed-container py-16 md:py-24 space-y-10 md:space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 max-w-4xl">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#e8c67c]">
                  Dirancang untuk Tamu &amp; Pasangan
                </p>
                <h2
                  className="font-display leading-[1.06] text-[var(--ed-forest-fg)]"
                  style={{ fontSize: "clamp(2rem, 4vw, 3.35rem)" }}
                >
                  Lebih dari sekadar halaman digital. Ini{" "}
                  <em className="italic font-normal text-[#f2d28b]">pengalaman</em> untuk tamu Anda.
                </h2>
              </div>
            </div>

            <FeatureShowcaseTabs />
          </div>
        </section>

        {/* 5. PLAYFUL TACTILE 3-STEP JOURNEY on warm linen */}
        <section className="bg-[var(--ed-linen)] border-b border-[var(--ed-rule)]">
          <div className="ed-container py-16 md:py-24 space-y-12">
            <div className="max-w-2xl space-y-2">
              <p className="ed-kicker text-[var(--ed-primary)]">Alur yang Ramah</p>
              <h2
                className="font-display leading-[1.08] text-[var(--ed-ink)]"
                style={{ fontSize: "clamp(2rem, 3.8vw, 3rem)" }}
              >
                Tiga langkah santai, bahkan bagi yang baru pertama kali mencoba.
              </h2>
            </div>

            <ol className="grid gap-6 md:grid-cols-3 items-stretch">
              {JOURNEY_STEPS.map((step, idx) => (
                <li
                  key={step.num}
                  className={`relative rounded-[18px] bg-[#fffdf9] border border-[var(--ed-rule)] p-6 sm:p-7 flex flex-col justify-between gap-6 kn-print-shadow ${
                    idx === 1 ? "md:-translate-y-4" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-display italic text-5xl text-[var(--ed-primary)] leading-none tabular-nums">
                      {step.num}.
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={step.stamp}
                      alt=""
                      aria-hidden="true"
                      width={64}
                      height={64}
                      loading="lazy"
                      className="w-12 h-12 object-contain opacity-90 rounded-[6px] rotate-6 mix-blend-multiply"
                    />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display text-2xl text-[var(--ed-ink)] leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[var(--ed-ink-soft)] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. VELVET CLARET CHAPTER: Keepsake Ticket Pricing */}
        <section className="relative bg-[var(--ed-primary)] kn-paper-grain-dark text-[#fdf8f1] overflow-hidden">
          <div className="ed-container py-16 md:py-24 grid gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#f0cfa0]">
                Harga Jujur &amp; Terbuka
              </p>
              <h2
                className="font-display leading-[1.06] text-[#fdf8f1]"
                style={{ fontSize: "clamp(2.1rem, 4vw, 3.35rem)" }}
              >
                Rangkai sepuasnya gratis. Bayar sekali saat siap{" "}
                <em className="italic font-normal text-[#f2d28b]">dibagikan.</em>
              </h2>
              <p className="text-[15px] text-[#ecdcd9] leading-relaxed">
                Tidak ada langganan bulanan atau kejutan biaya di akhir. Untuk Wedding Organizer dan
                freelancer, tersedia sistem KalaPoin prabayar mulai Rp20.000 per undangan.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-full border border-[#fdf8f1]/40 text-sm font-semibold text-[#fdf8f1] hover:bg-white/10 transition-colors"
                >
                  Lihat rincian &amp; add-on
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link
                  href="/business"
                  className="text-sm font-medium text-[#f2d28b] underline underline-offset-4 hover:text-white min-h-[44px] inline-flex items-center"
                >
                  Program Reseller →
                </Link>
              </div>
            </div>

            {/* Perforated Keepsake Ticket */}
            <div className="lg:col-span-7 relative">
              <div className="relative rounded-[20px] bg-[#fbf6ed] text-[#1e1512] kn-print-shadow overflow-hidden">
                <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                  <div className="space-y-2 max-w-md">
                    <p className="ed-kicker text-[var(--ed-forest)]">
                      {freePlan ? `${freePlan.name} · ` : ""}Tiket Publikasi Undangan
                    </p>
                    <h3 className="font-display text-3xl sm:text-4xl text-[var(--ed-ink)]">
                      {paidPlan ? paidPlan.name : "Paket Personal"}
                    </h3>
                    <p className="text-sm text-[var(--ed-ink-soft)] leading-relaxed">
                      Semua 15 desain standar, musik latar &amp; lirik tersinkron, tamu &amp; RSVP
                      tanpa batas, 200 MB media, bebas edit 12 bulan.
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="text-xs text-[var(--ed-ink-muted)] line-through tabular-nums">
                      Rp 129.000
                    </p>
                    <p className="font-display text-4xl sm:text-5xl text-[var(--ed-primary)] tabular-nums leading-none mt-1">
                      {paidPlan ? formatIdr(paidPlan.priceIdr) : "Rp 79.000"}
                    </p>
                    <p className="text-xs text-[var(--ed-ink-muted)] mt-1.5">
                      {paidPlan
                        ? getBillingCycleLabel(paidPlan.billingCycle, paidPlan.kind, paidPlan.code)
                        : "aktif 12 bulan sejak terbit"}
                    </p>
                  </div>
                </div>

                {/* Perforated dashed line with punch notches */}
                <div className="relative flex items-center px-6">
                  <span
                    aria-hidden="true"
                    className="absolute -left-3.5 h-7 w-7 rounded-full bg-[var(--ed-primary)]"
                  />
                  <div className="w-full kn-ticket-edge" />
                  <span
                    aria-hidden="true"
                    className="absolute -right-3.5 h-7 w-7 rounded-full bg-[var(--ed-primary)]"
                  />
                </div>

                <div className="px-6 sm:px-8 py-5 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#f5ecdc]">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/templates/letter-wax-seal.webp"
                      alt=""
                      aria-hidden="true"
                      width={44}
                      height={44}
                      className="w-10 h-10 object-contain shrink-0"
                    />
                    <span className="text-xs text-[var(--ed-ink-soft)]">
                      Draft &amp; pratinjau gratis selamanya sebelum terbit.
                    </span>
                  </div>
                  <Link href="/templates" className="ed-btn-primary shrink-0">
                    Mulai Buat Gratis
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ & EDITORIAL CLOSING POSTCARD */}
        <section className="ed-container py-16 md:py-24 grid gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4 space-y-2.5">
            <p className="ed-kicker text-[var(--ed-forest)]">Pertanyaan Umum</p>
            <h2 className="font-display text-3xl sm:text-4xl leading-[1.08] text-[var(--ed-ink)]">
              Hal yang paling sering ditanyakan.
            </h2>
            <p className="text-sm text-[var(--ed-ink-soft)] leading-relaxed">
              Semuanya dijelaskan apa adanya agar Anda bisa menyusun undangan dengan tenang.
            </p>
          </div>
          <div className="lg:col-span-8">
            <FaqAccordion items={FAQ_ITEMS} variant="editorial" />
          </div>
        </section>

        <section className="ed-container pb-16 md:pb-24">
          <div className="relative rounded-[24px] bg-[var(--ed-blush)] border border-[#d8bcae] p-6 sm:p-10 md:p-12 overflow-hidden grid gap-8 md:grid-cols-12 items-center kn-print-shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/templates/heritage-floral-spray.png"
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none hidden md:block absolute -right-10 -bottom-10 w-64 opacity-25 mix-blend-multiply"
            />
            <div className="md:col-span-5">
              <div className="aspect-[4/3] overflow-hidden kn-arch border-[5px] border-[#fffdf9] kn-print-shadow bg-[var(--ed-linen)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl("/assets/wedding/rose-terracotta/moment-wide.webp", 640)}
                  alt="Suasana hangat perayaan pernikahan"
                  width={640}
                  height={480}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="md:col-span-7 relative z-10 space-y-4">
              <p className="ed-kicker text-[var(--ed-primary)]">Hari Baik Dimulai di Sini</p>
              <h2
                className="font-display leading-[1.06] text-[var(--ed-ink)]"
                style={{ fontSize: "clamp(2rem, 3.8vw, 3.1rem)" }}
              >
                Siap merangkai undangan yang akan disimpan lama oleh tamu Anda?
              </h2>
              <p className="text-sm sm:text-base text-[var(--ed-ink-soft)] max-w-lg leading-relaxed">
                Pilih desain yang paling dekat dengan cerita kalian, lalu susun pelan-pelan bersama
                pasangan hari ini.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link href="/templates" className="ed-btn-primary px-7">
                  Pilih Desain Pertama
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link href="/i/nadia-dimas" className="ed-btn-secondary px-6">
                  Coba Buka Contoh
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
