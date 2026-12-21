import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Lock, Users } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { MarginSimulatorClient } from "@/src/components/business/MarginSimulatorClient";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";

export const metadata: Metadata = {
  title: `Untuk Bisnis & Reseller — ${BRAND_META_SUFFIX}`,
  description: `Bangun layanan undangan pernikahan digital Anda di atas infrastruktur ${BRAND_NAME} dengan pengelolaan pelanggan, pesanan, dan tautan isi data yang terisolasi aman.`,
};

export default function BusinessLandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <PublicHeader active="business" />

      <main>
        {/* Hero */}
        <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24 grid gap-10 md:grid-cols-12 items-end">
            <div className="md:col-span-8 space-y-5">
              <p className="font-body text-xs tracking-[0.2em] uppercase text-[var(--accent)]">
                Program Reseller {BRAND_NAME}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-light leading-[1.08] tracking-tight text-[var(--text-primary)]">
                Kelola layanan undangan digital klien dari satu platform.
              </h1>
              <p className="font-body text-base md:text-lg text-[var(--text-secondary)] leading-relaxed max-w-[60ch]">
                Gunakan Visual Studio, enam sistem desain template, dan engine publikasi yang sama
                untuk menangani banyak pasangan pengantin—lengkap dengan pencatatan pelanggan,
                pesanan, dan tautan isi data draft yang terisolasi per undangan.
              </p>
            </div>
            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3 md:items-end">
              <Link
                href="/business/onboarding"
                className="btn-editorial-filled inline-flex items-center justify-center gap-2 !w-auto !py-3 !px-7 whitespace-nowrap"
              >
                Aktifkan Mode Reseller
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/business/dashboard"
                className="btn-editorial-sm inline-flex items-center justify-center min-h-[42px] !px-6 whitespace-nowrap"
              >
                Buka Dashboard Reseller
              </Link>
            </div>
          </div>
        </section>

        {/* Two Delivery Models */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
              Dua Pola Kerja
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
              Sesuaikan alur pengerjaan dengan gaya layanan Anda.
            </h2>
          </div>

          <div className="grid md:grid-cols-2 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
            <article className="p-8 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-body text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">
                  Model 1
                </span>
                <Users size={18} strokeWidth={1.5} className="text-[var(--text-tertiary)]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl md:text-3xl font-light">
                Reseller-Managed
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Layanan terima beres. Anda membuat undangan, menyusun tata letak dan galeri di
                Visual Studio, meninjau hasil akhir, lalu mempublikasikannya atas nama klien.
              </p>
              <ul className="space-y-2 font-body text-sm text-[var(--text-secondary)]">
                {[
                  "Kontrol penuh desain, tema, dan urutan bagian",
                  "Satu dashboard untuk memantau status seluruh pesanan klien",
                  "Pencatatan harga jual dan biaya platform terpisah dari tagihan sistem",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={15} className="text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="p-8 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-body text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">
                  Model 2
                </span>
                <Lock size={18} strokeWidth={1.5} className="text-[var(--text-tertiary)]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl md:text-3xl font-light">
                Customer-Assisted
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Bagikan tautan sementara khusus agar pasangan dapat langsung mengisi nama mempelai,
                tanggal acara, kutipan pembuka, dan pesan penutup pada draft undangan mereka.
              </p>
              <ul className="space-y-2 font-body text-sm text-[var(--text-secondary)]">
                {[
                  "Hanya membuka formulir isi data draft satu undangan terkait",
                  "Tanpa akses ke daftar tamu, tagihan, pesanan, maupun tombol publikasi",
                  "Memiliki masa berlaku dan dapat dicabut kapan saja dari dashboard",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={15} className="text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* Data Isolation Pillars */}
        <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-16 grid sm:grid-cols-3 gap-8">
            <div className="space-y-2">
              <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
                Isolasi Per Workspace
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Data pelanggan, pesanan, dan undangan bisnis Anda terkunci di workspace sendiri dan
                tidak dapat dibaca atau diubah lintas akun.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
                Hak Akses Per Undangan
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Setiap undangan memiliki status publikasi dan kuota fitur sendiri, sehingga pergantian
                template atau suntingan pada satu klien tidak memengaruhi klien lain.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
                Tanpa Kehilangan Data Lama
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Mengaktifkan mode Reseller memperbarui profil workspace Anda secara bertahap tanpa
                mengubah tautan publik atau draft yang sudah ada.
              </p>
            </div>
          </div>
        </section>

        {/* Example Margin Simulator */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
              Transparansi Skema
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
              Simulasikan skenario margin usaha Anda.
            </h2>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Tanpa biaya bulanan pada tahap awal. Biaya kredit prabayar platform: Basic Rp25.000
              dan Premium Rp45.000 per publikasi sukses (draft tidak mengurangi kredit). Anda bebas
              menentukan harga jual ke klien.
            </p>
          </div>
          <MarginSimulatorClient />
        </section>

        {/* FAQ */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 md:py-20 space-y-8">
            <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
              Pertanyaan Umum Program Reseller
            </h2>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {[
                {
                  q: "Apakah saya harus membuat akun baru untuk menjadi Reseller?",
                  a: "Tidak. Akun KalaNikah Anda saat ini dapat langsung ditingkatkan menjadi workspace Reseller melalui halaman aktivasi tanpa kehilangan draft maupun undangan aktif.",
                },
                {
                  q: "Apakah klien yang menerima tautan isi data bisa melihat pesanan lain?",
                  a: "Tidak. Tautan isi data hanya terikat pada satu undangan tertentu dan hanya mengizinkan pengisian data teks utama pada draft. Klien tidak dapat membuka dashboard, daftar tamu, maupun tombol publikasi.",
                },
                {
                  q: "Bagaimana skema biaya reseller dan dukungan domain khusus?",
                  a: "Reseller menggunakan kredit prabayar tanpa biaya bulanan (Basic Rp25.000 dan Premium Rp45.000 per publikasi berhasil). Layanan custom domain dan White Label ditagih terpisah dari paket publikasi dengan aktivasi maksimal 2 hari kerja setelah DNS valid.",
                },
              ].map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-body text-sm sm:text-base font-medium text-[var(--text-primary)]">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="text-lg font-light text-[var(--text-tertiary)] group-open:rotate-45 transition-transform"
                    >
                      +
                    </span>
                  </summary>
                  <p className="pt-3 font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[66ch]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>

            <div className="pt-4 flex flex-wrap gap-3">
              <Link
                href="/business/onboarding"
                className="btn-editorial-filled inline-flex items-center gap-2 !w-auto !py-3 !px-6"
              >
                Mulai Aktivasi Reseller
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
