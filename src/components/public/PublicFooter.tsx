import Link from "next/link";
import { BRAND_DOMAIN, BRAND_NAME } from "@/src/config/brand";
import { KalaNikahMark } from "@/src/components/brand/KalaNikahMark";

/**
 * Rich espresso-ink editorial footer anchoring all public marketing pages.
 */
export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative bg-[#1a1210] kn-paper-grain-dark text-[#f9f2e7] border-t border-[#3a2a24]">
      <div className="ed-container py-14 md:py-16">
        <div className="grid gap-10 md:grid-cols-12 items-start">
          <div className="md:col-span-5 space-y-4 max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 min-h-[44px] sm:min-h-0 font-display text-3xl font-medium tracking-[-0.02em] text-[#fdf8f1]"
            >
              <KalaNikahMark size={30} variant="light" />
              <span>{BRAND_NAME}</span>
            </Link>
            <p className="text-sm text-[#c7b6a4] leading-relaxed">
              Studio undangan pernikahan digital untuk merangkai kisah, jadwal acara, galeri foto,
              musik berlirik, dan daftar tamu dalam satu tautan yang hangat.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#e8c67c]">
              Jelajahi
            </p>
            <nav aria-label="Navigasi produk" className="flex flex-col items-start gap-1">
              <Link
                href="/templates"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[#d9cbb8] hover:text-white transition-colors whitespace-nowrap"
              >
                Koleksi Desain
              </Link>
              <Link
                href="/i/nadia-dimas"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[#d9cbb8] hover:text-white transition-colors whitespace-nowrap"
              >
                Contoh Undangan
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[#d9cbb8] hover:text-white transition-colors whitespace-nowrap"
              >
                Harga &amp; Paket
              </Link>
              <Link
                href="/business"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[#d9cbb8] hover:text-white transition-colors whitespace-nowrap"
              >
                Program Reseller &amp; WO
              </Link>
            </nav>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#e8c67c]">
              Akun &amp; Studio
            </p>
            <nav aria-label="Navigasi akun" className="flex flex-col items-start gap-1">
              <Link
                href="/register"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[#d9cbb8] hover:text-white transition-colors whitespace-nowrap"
              >
                Buat Undangan Gratis
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[#d9cbb8] hover:text-white transition-colors whitespace-nowrap"
              >
                Masuk ke Akun
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[#d9cbb8] hover:text-white transition-colors whitespace-nowrap"
              >
                Dashboard Undangan
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-12 pt-5 border-t border-[#3a2a24] flex flex-wrap items-center justify-between gap-2 text-xs text-[#b5a390]">
          <span>
            &copy; {year} {BRAND_NAME} ({BRAND_DOMAIN}). Dirancang untuk perayaan pernikahan di Indonesia.
          </span>
          <span>Coba gratis · Tanpa langganan bulanan</span>
        </div>
      </div>
    </footer>
  );
}
