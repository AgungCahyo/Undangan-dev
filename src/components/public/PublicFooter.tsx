import Link from "next/link";
import { BRAND_NAME } from "@/src/config/brand";

/**
 * Shared quiet footer for public marketing pages (/, /templates, /pricing, /business).
 * Replaces mismatched inline footers across pages with one consistent link set.
 */
export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-6 font-body text-xs text-[var(--text-tertiary)]">
        <span>{BRAND_NAME} — Undangan Pernikahan Digital</span>
        <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link href="/templates" className="inline-flex items-center min-h-[36px] hover:text-[var(--text-primary)] whitespace-nowrap">
            Desain
          </Link>
          <Link href="/pricing" className="inline-flex items-center min-h-[36px] hover:text-[var(--text-primary)] whitespace-nowrap">
            Harga
          </Link>
          <Link
            href="/i/nadia-dimas"
            className="inline-flex items-center min-h-[36px] hover:text-[var(--text-primary)] whitespace-nowrap"
          >
            Contoh Undangan
          </Link>
          <Link href="/business" className="inline-flex items-center min-h-[36px] hover:text-[var(--text-primary)] whitespace-nowrap">
            Untuk WO &amp; Jasa Undangan
          </Link>
          <Link href="/dashboard" className="inline-flex items-center min-h-[36px] hover:text-[var(--text-primary)] whitespace-nowrap">
            Masuk
          </Link>
        </nav>
      </div>
    </footer>
  );
}
