import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import {
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORY_LABELS,
} from "@/src/modules/invitations/templates-catalog";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import { formatIdr, getBillingCycleLabel } from "@/src/modules/billing/packages-catalog";
import { themes } from "@/src/data/theme";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: BRAND_META_SUFFIX,
  description: `Buat undangan pernikahan digital yang berkarakter bersama ${BRAND_NAME}. Susun cerita, foto, musik, dan RSVP dengan tenang, lalu bagikan tautan personal lewat WhatsApp.`,
};

const CRAFT_PILLARS = [
  {
    index: "01",
    title: "Desain berkarakter, bukan cetakan seragam",
    description:
      "Setiap koleksi memiliki tipografi, proporsi, dan palet warna sendiri yang tetap terjaga saat Anda mengganti foto dan teks.",
  },
  {
    index: "02",
    title: "Musik latar dan lirik tersinkron",
    description:
      "Pilih lagu dari koleksi studio atau unggah MP3 pilihan Anda, lengkap dengan lirik yang berjalan mengikuti alunan musik.",
  },
  {
    index: "03",
    title: "Tautan personal siap kirim via WhatsApp",
    description:
      "Buat tautan berbeda untuk setiap nama tamu agar sapaan pembuka terasa hangat tanpa menulis pesan satu per satu.",
  },
  {
    index: "04",
    title: "Konfirmasi kehadiran dan ucapan langsung",
    description:
      "Pantau daftar tamu, kehadiran, serta doa yang masuk dari satu tempat—dan bebas perbarui detail acara kapan saja.",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01.",
    title: "Pilih desain",
    description:
      "Telusuri koleksi desain kami dan lihat contoh tampilannya di layar ponsel maupun desktop.",
  },
  {
    step: "02.",
    title: "Isi cerita dan foto",
    description:
      "Lengkapi nama mempelai, jadwal acara, galeri foto, serta musik. Perubahan tersimpan otomatis.",
  },
  {
    step: "03.",
    title: "Terbitkan dan bagikan",
    description:
      "Periksa hasil akhir bersama pasangan, lunasi saat siap tayang, lalu kirim tautan ke tamu.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Apakah saya harus langsung membayar untuk mencoba?",
    a: "Tidak. Anda dapat memilih desain, mengisi cerita, menambah foto, dan memeriksa tampilannya secara gratis. Pembayaran hanya dilakukan saat undangan siap ditayangkan.",
  },
  {
    q: "Apakah tamu bisa melihat sebelum saya selesai menyusun?",
    a: "Tidak. Perubahan Anda tersimpan pribadi dan baru tampil ke tamu setelah Anda menekan Terbitkan.",
  },
  {
    q: "Berapa lama undangan aktif setelah diterbitkan?",
    a: "Paket Personal aktif 12 bulan sejak publikasi berhasil tanpa langganan bulanan otomatis. Untuk reseller dan WO, setiap poin memberi masa aktif 6 bulan.",
  },
  {
    q: "Bisakah saya mengganti desain atau foto setelah tayang?",
    a: "Bisa. Anda bebas mengganti tema warna, foto, lagu, dan teks kapan saja selama masa aktif tanpa kehilangan data tamu maupun RSVP.",
  },
] as const;

export default async function KalaNikahHomePage() {
  const { packages } = await listActivePackages(false);
  const plans = packages.filter((p) => p.kind === "plan");
  const freePlan = plans.find((pkg) => pkg.priceIdr <= 0);
  const paidPlans = plans.filter((pkg) => pkg.priceIdr > 0);

  const leadTemplate = TEMPLATE_CATALOG.find((t) => t.slug === "editorial-gold") ?? TEMPLATE_CATALOG[0]!;
  const secondaryTemplates = [
    TEMPLATE_CATALOG.find((t) => t.slug === "the-letter"),
    TEMPLATE_CATALOG.find((t) => t.slug === "botanical-sage"),
  ].filter((t): t is (typeof TEMPLATE_CATALOG)[number] => Boolean(t) && t?.slug !== leadTemplate.slug);

  const stripSlugs = new Set([leadTemplate.slug, ...secondaryTemplates.map((t) => t.slug)]);
  const stripTemplates = TEMPLATE_CATALOG.filter((t) => !stripSlugs.has(t.slug)).slice(0, 4);

  const leadPalette = themes[leadTemplate.theme];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <PublicHeader active="home" />

      <main className="flex-1">
        {/* 1. Hero — Editorial Studio Masthead */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-16 md:pb-20">
          <div className="grid gap-10 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="font-body text-xs font-medium tracking-[0.06em] text-[var(--accent-text)]">
                Studio Undangan Pernikahan Digital
              </p>
              <h1
                className="font-display font-light tracking-tight leading-[1.05] text-[var(--text-primary)] max-w-xl"
                style={{
                  fontSize: "clamp(2.5rem, 4.8vw, 4rem)",
                  textWrap: "balance",
                }}
              >
                Rangkai undangan pernikahan yang terasa personal sejak pandangan pertama.
              </h1>
              <p className="font-body text-base text-[var(--text-secondary)] leading-relaxed max-w-[50ch]">
                Setiap pasangan membawa cerita yang berbeda. Susun undangan gratis bersama pasangan,
                lengkapi foto dan musik pilihan, lalu bagikan saat semuanya terasa tepat.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href="/templates"
                  className="btn-editorial-filled inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 !w-auto !py-3 !px-7 min-h-[48px]"
                >
                  Mulai Buat Gratis
                  <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                </Link>
                <Link
                  href="/i/nadia-dimas"
                  className="btn-editorial-sm min-h-[48px] !px-5 whitespace-nowrap shrink-0"
                >
                  Lihat Contoh Live
                </Link>
              </div>
              <p className="pt-5 border-t border-[var(--border-subtle)] font-body text-xs text-[var(--text-tertiary)] max-w-lg">
                Coba gratis tanpa batas waktu · Tanpa langganan bulanan · Aktif 12 bulan sejak tayang
              </p>
            </div>

            <div className="lg:col-span-6 grid grid-cols-12 gap-3 sm:gap-4 items-stretch min-h-[340px] lg:min-h-[500px]">
              <div className="col-span-8 relative overflow-hidden rounded-[var(--radius-surface)] bg-[var(--bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl("/images/gallery-0.jpg", 828)}
                  alt="Contoh tampilan undangan pernikahan digital KalaNikah"
                  width={828}
                  height={1242}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5 sm:p-6 text-white">
                  <p className="font-body text-xs opacity-85">
                    Contoh Langsung · Botanical Sage
                  </p>
                  <p className="font-display italic text-3xl sm:text-4xl leading-tight mt-0.5">
                    Nadia &amp; Dimas
                  </p>
                  <Link
                    href="/i/nadia-dimas"
                    className="mt-2 inline-flex items-center min-h-[36px] font-body text-xs underline underline-offset-4 hover:opacity-80 w-fit whitespace-nowrap"
                  >
                    Buka undangan contoh
                  </Link>
                </div>
              </div>

              <div className="col-span-4 grid grid-rows-2 gap-3 sm:gap-4">
                <Link
                  href="/templates/editorial-gold"
                  className="group relative overflow-hidden rounded-[var(--radius-control)] bg-[var(--bg-secondary)] block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl("/images/templates/thumb-editorial-gold.jpg", 384)}
                    alt="Pratinjau desain Editorial Gold"
                    width={384}
                    height={560}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 py-2.5 text-white">
                    <span className="font-body text-[11px] leading-tight block truncate">
                      Editorial Gold
                    </span>
                  </div>
                </Link>
                <Link
                  href="/templates/the-letter"
                  className="group relative overflow-hidden rounded-[var(--radius-control)] bg-[var(--bg-secondary)] block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl("/images/templates/thumb-the-letter.jpg", 384)}
                    alt="Pratinjau desain The Letter"
                    width={384}
                    height={560}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 py-2.5 text-white">
                    <span className="font-body text-[11px] leading-tight block truncate">
                      The Letter
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Curated Lookbook — Asymmetric 3-Tier Editorial Hierarchy */}
        <section
          id="templates"
          className="border-t border-[var(--border)] bg-[var(--bg-elevated)]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 space-y-12">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
              <div className="space-y-1.5 max-w-xl">
                <p className="font-body text-xs tracking-[0.14em] text-[var(--accent)]">
                  Koleksi Pilihan
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                  Setiap desain dirancang dengan karakter tersendiri.
                </h2>
              </div>
              <Link
                href="/templates"
                className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap shrink-0"
              >
                Jelajahi {TEMPLATE_CATALOG.length} desain
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {/* Lead Edition + 2 Stacked Secondary Editions */}
            <div className="grid gap-10 lg:grid-cols-12 items-start">
              <article className="lg:col-span-7 group space-y-5">
                <Link
                  href={`/templates/${leadTemplate.slug}`}
                  className="block relative aspect-[4/3] overflow-hidden bg-[var(--bg-secondary)]"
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
                    className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </Link>
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-body text-xs text-[var(--text-tertiary)]">
                    <span>
                      Edisi Unggulan · {TEMPLATE_CATEGORY_LABELS[leadTemplate.category]} · {leadPalette.label}
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0" aria-hidden="true">
                      <span
                        className="h-3 w-3 border border-[var(--border)]"
                        style={{ backgroundColor: leadPalette.bgPrimary }}
                      />
                      <span
                        className="h-3 w-3 border border-[var(--border)]"
                        style={{ backgroundColor: leadPalette.accent }}
                      />
                    </span>
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)] leading-tight">
                    {leadTemplate.label}
                  </h3>
                  <p className="font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-[58ch]">
                    {leadTemplate.description}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <Link
                      href={`/dashboard?template=${encodeURIComponent(leadTemplate.slug)}`}
                      className="btn-editorial-filled !w-auto !py-2.5 !px-6 min-h-[44px] inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Pilih Desain Ini
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/templates/${leadTemplate.slug}`}
                      className="inline-flex items-center min-h-[44px] font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap"
                    >
                      Lihat pratinjau penuh
                    </Link>
                  </div>
                </div>
              </article>

              <div className="lg:col-span-5 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                {secondaryTemplates.map((item) => {
                  const palette = themes[item.theme];
                  return (
                    <article key={item.slug} className="group py-6 flex gap-4 sm:gap-5 items-start">
                      <Link
                        href={`/templates/${item.slug}`}
                        className="w-28 sm:w-32 aspect-[3/4] shrink-0 overflow-hidden bg-[var(--bg-secondary)] block"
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
                          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </Link>
                      <div className="min-w-0 flex-1 space-y-2">
                        <p className="font-body text-xs text-[var(--text-tertiary)]">
                          {TEMPLATE_CATEGORY_LABELS[item.category]} · {palette.label}
                        </p>
                        <h3 className="font-display text-2xl font-light text-[var(--text-primary)] leading-snug">
                          {item.label}
                        </h3>
                        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                        <div className="pt-1 flex flex-wrap items-center gap-4 font-body text-xs">
                          <Link
                            href={`/templates/${item.slug}`}
                            className="inline-flex items-center min-h-[36px] text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap"
                          >
                            Lihat contoh
                          </Link>
                          <Link
                            href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
                            className="inline-flex items-center min-h-[36px] text-[var(--accent)] font-medium hover:underline whitespace-nowrap"
                          >
                            Pakai desain
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}

                <div className="py-6 space-y-2">
                  <p className="font-display italic text-xl text-[var(--text-primary)]">
                    Belum yakin memilih?
                  </p>
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                    Semua data yang Anda isi tetap aman saat mengganti desain kapan saja di dalam studio.
                  </p>
                </div>
              </div>
            </div>

            {/* Quiet Gallery Strip — Additional Editions */}
            {stripTemplates.length > 0 ? (
              <div className="pt-8 border-t border-[var(--border-subtle)] space-y-5">
                <p className="font-body text-xs tracking-[0.12em] text-[var(--text-tertiary)]">
                  Lainnya dari koleksi kami
                </p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                  {stripTemplates.map((item) => {
                    const palette = themes[item.theme];
                    return (
                      <Link
                        key={item.slug}
                        href={`/templates/${item.slug}`}
                        className="group block space-y-2.5"
                      >
                        <div
                          className="aspect-[4/3] overflow-hidden bg-[var(--bg-secondary)]"
                          style={{ backgroundColor: palette.bgSecondary }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={resolvePreviewImageUrl(item.previewImage, 640)}
                            alt={`Desain ${item.label}`}
                            width={640}
                            height={480}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-xl font-light text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                            {item.label}
                          </span>
                          <span className="font-body text-[11px] text-[var(--text-tertiary)] shrink-0">
                            {TEMPLATE_CATEGORY_LABELS[item.category]}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* 3. Espresso-Ink Craft Band — Intentional Contrast Breaking Cream Monotony */}
        <section className="bg-[var(--surface-ink)] text-[var(--surface-ink-fg)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24 grid gap-12 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3 max-w-xl">
                <p className="font-body text-xs tracking-[0.16em] text-[var(--accent-muted)]">
                  Dirancang dengan Teliti
                </p>
                <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-light leading-[1.1] text-[var(--surface-ink-fg)]">
                  Detail kecil yang membuat undangan terasa hidup.
                </h2>
              </div>

              <div className="divide-y divide-[var(--surface-ink-border)] border-t border-b border-[var(--surface-ink-border)]">
                {CRAFT_PILLARS.map((item) => (
                  <div key={item.index} className="py-5 grid sm:grid-cols-12 gap-2 sm:gap-4 items-baseline">
                    <span className="sm:col-span-1 font-display text-lg text-[var(--accent-muted)] tabular-nums">
                      {item.index}
                    </span>
                    <h3 className="sm:col-span-4 font-display text-xl font-light text-[var(--surface-ink-fg)]">
                      {item.title}
                    </h3>
                    <p className="sm:col-span-7 font-body text-sm text-[var(--surface-ink-muted)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <figure className="space-y-3">
                <div className="aspect-[4/5] overflow-hidden bg-[var(--surface-ink-border)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl("/images/gallery-2.jpg", 750)}
                    alt="Momen pasangan pada pratinjau undangan KalaNikah"
                    width={750}
                    height={938}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="font-body text-xs text-[var(--surface-ink-muted)]">
                  Galeri foto, kutipan pembuka, dan cerita perjalanan pasangan terbingkai rapi di setiap ukuran layar.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 4. How It Works — Warm Linen Editorial Rhythm */}
        <section className="bg-[var(--surface-linen)] border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 space-y-10">
            <div className="max-w-xl space-y-1.5">
              <p className="font-body text-xs tracking-[0.14em] text-[var(--accent)]">
                Alur Pembuatan
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Tiga langkah tenang sampai siap dibagikan.
              </h2>
            </div>

            <ol className="grid gap-8 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <li key={item.step} className="border-t border-[var(--text-primary)]/20 pt-5 space-y-2.5">
                  <p className="font-display text-2xl font-light text-[var(--accent)] tabular-nums">
                    {item.step}
                  </p>
                  <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. Pricing — Clean Hairline-Ruled Ledger (No Nested Boxes) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
            <div className="space-y-1.5 max-w-xl">
              <p className="font-body text-xs tracking-[0.14em] text-[var(--accent)]">
                Harga Transparan
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Susun gratis. Bayar saat siap ditayangkan.
              </h2>
            </div>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap shrink-0"
            >
              Bandingkan rincian paket
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 items-start">
            {freePlan ? (
              <div className="lg:col-span-5 border-t border-[var(--border)] pt-6 space-y-4">
                <p className="font-body text-xs tracking-[0.12em] text-[var(--text-tertiary)]">
                  Sebelum Terbit
                </p>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-3xl font-light text-[var(--text-primary)]">
                    {freePlan.name}
                  </h3>
                  <span className="font-display text-2xl font-light text-[var(--text-primary)] tabular-nums">
                    {formatIdr(freePlan.priceIdr)}
                  </span>
                </div>
                <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                  Buat konsep undangan, unggah foto, pilih lagu, dan lihat pratinjau tampilan tamu
                  tanpa batas waktu sebelum memutuskan menerbitkan.
                </p>
                <Link
                  href="/templates"
                  className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
                >
                  Mulai Buat Gratis
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            ) : null}

            <div className={`${freePlan ? "lg:col-span-7" : "lg:col-span-12"} space-y-6`}>
              {paidPlans.map((pkg) => (
                <article
                  key={pkg.code}
                  className="border-t-2 border-[var(--text-primary)] pt-6 space-y-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <div>
                      <p className="font-body text-xs tracking-[0.12em] text-[var(--accent)]">
                        Siap Dibagikan ke Tamu
                      </p>
                      <h3 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)] mt-1">
                        {pkg.name}
                      </h3>
                    </div>
                    <div className="sm:text-right">
                      <p className="font-display text-4xl sm:text-5xl font-light text-[var(--text-primary)] tabular-nums">
                        {formatIdr(pkg.priceIdr)}
                      </p>
                      <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
                        {getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
                      </p>
                    </div>
                  </div>
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[60ch]">
                    Mencakup seluruh desain standar, musik latar, lirik tersinkron, daftar tamu &amp;
                    RSVP tak terbatas, ruang simpan media 200 MB, serta bebas edit selama masa aktif.
                    Layanan PhotoBooth, PhotoWall, dan domain sendiri tersedia terpisah bila dibutuhkan.
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href="/templates"
                      className="btn-editorial-filled !w-auto !py-3 !px-7 min-h-[46px] inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      Mulai dengan {pkg.name}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <Link
                      href="/business"
                      className="font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
                    >
                      Kelola banyak undangan klien (Reseller / WO) →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Short FAQ — Quiet Hairline Accordion */}
        <section id="faq" className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 md:py-20 space-y-8">
            <div className="space-y-1.5 max-w-xl">
              <p className="font-body text-xs tracking-[0.14em] text-[var(--accent)]">
                Pertanyaan Umum
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Hal yang sering ditanyakan.
              </h2>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 min-h-[52px] font-body text-sm sm:text-base font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="font-body text-xl font-light text-[var(--text-tertiary)] shrink-0 transition-transform duration-200 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="pb-5 font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[66ch]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Closing Editorial Invitation */}
        <section className="border-t border-[var(--border)] bg-[var(--bg-primary)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 grid gap-10 md:grid-cols-12 items-center">
            <div className="md:col-span-4 hidden md:block">
              <div className="aspect-[4/3] overflow-hidden bg-[var(--bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl("/images/gallery-4.jpg", 640)}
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
            <div className="md:col-span-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-light text-[var(--text-primary)] leading-tight">
                  Siap merangkai undangan untuk hari baik Anda?
                </h2>
                <p className="font-body text-sm sm:text-base text-[var(--text-secondary)]">
                  Pilih satu desain yang paling dekat dengan cerita Anda dan mulai gratis hari ini.
                </p>
              </div>
              <Link
                href="/templates"
                className="btn-editorial-filled inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 !w-auto !py-3 !px-7 min-h-[48px]"
              >
                Mulai Buat Gratis
                <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
