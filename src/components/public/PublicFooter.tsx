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
        <span>{BRAND_NAME} — Platform Undangan Pernikahan Digital</span>
        <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/templates" className="hover:text-[var(--text-primary)] whitespace-nowrap">
            Template
          </Link>
          <Link href="/pricing" className="hover:text-[var(--text-primary)] whitespace-nowrap">
            Harga
          </Link>
          <Link href="/business" className="hover:text-[var(--text-primary)] whitespace-nowrap">
            Untuk Bisnis
          </Link>
          <Link
            href="/i/nadia-dimas"
            className="hover:text-[var(--text-primary)] whitespace-nowrap"
          >
            Contoh Undangan
          </Link>
          <Link href="/dashboard" className="hover:text-[var(--text-primary)] whitespace-nowrap">
            Masuk / Dashboard
          </Link>
        </nav>
      </div>
    </footer>
  );
}
