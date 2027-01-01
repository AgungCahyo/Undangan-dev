"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Menu, X } from "lucide-react";
import { BRAND_NAME } from "@/src/config/brand";
import { KalaNikahMark } from "@/src/components/brand/KalaNikahMark";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REDUCED_TRANSITION,
} from "@/src/lib/motion";

interface PublicHeaderProps {
  active?: "home" | "templates" | "pricing" | "business";
}

type HeaderSessionState = "guest" | "personal" | "reseller" | "admin";

const NAV_LINKS = [
  { href: "/templates", label: "Desain", key: "templates" as const },
  { href: "/i/nadia-dimas", label: "Contoh", key: undefined },
  { href: "/pricing", label: "Harga", key: "pricing" as const },
  { href: "/business", label: "Reseller", key: "business" as const },
];

/**
 * Standalone public website navigation bar strictly separated from the
 * customer dashboard, platform administration, and guest invitation pages.
 * Keeps public pages statically cacheable by resolving minimal session state
 * client-side against GET /api/auth/session without blocking SSR.
 */
export function PublicHeader({ active }: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionState, setSessionState] = useState<HeaderSessionState>("guest");
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();

    void fetch("/api/auth/session", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            role?: "personal" | "reseller" | "admin";
          } | null
        ) => {
          if (!mounted || !data?.authenticated || !data.role) return;
          // Admin operational access stays intentionally isolated from customer header CTAs.
          setSessionState(data.role);
        }
      )
      .catch(() => {
        // Keep neutral guest CTA if offline or aborted.
      });

    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const primaryCta =
    sessionState === "personal"
      ? { href: "/dashboard", label: "Dashboard" }
      : sessionState === "reseller"
        ? { href: "/business/dashboard", label: "Dashboard Reseller" }
        : { href: "/login", label: "Masuk" };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]/95 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 min-h-[44px] text-lg font-semibold tracking-[-0.025em] text-[var(--ws-text)] whitespace-nowrap shrink-0"
        >
          <KalaNikahMark size={28} />
          <span>{BRAND_NAME}</span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-1 text-sm text-[var(--ws-text-secondary)]"
        >
          {NAV_LINKS.map((link) => {
            const isActive = Boolean(link.key && active === link.key);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={`whitespace-nowrap shrink-0 rounded-[10px] px-3 py-2 transition-colors ${
                  isActive
                    ? "bg-[var(--ws-soft)] text-[var(--ws-text)] font-medium"
                    : "hover:bg-[var(--ws-soft)]/60 hover:text-[var(--ws-text)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={primaryCta.href}
            className="hidden sm:inline-flex ws-btn-primary !min-h-[40px] !px-4 !text-sm whitespace-nowrap shrink-0"
          >
            {primaryCta.label}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-nav"
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="md:hidden inline-flex items-center justify-center h-11 w-11 rounded-[11px] border border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen ? (
          <motion.nav
            key="public-mobile-nav"
            id="public-mobile-nav"
            aria-label="Navigasi seluler"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={
              prefersReduced
                ? MOTION_REDUCED_TRANSITION
                : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.emphasis }
            }
            className="md:hidden border-t border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-4 py-4 space-y-1 shadow-[var(--ws-shadow-card)]"
          >
            {NAV_LINKS.map((link) => {
              const isActive = Boolean(link.key && active === link.key);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center min-h-[44px] px-3 rounded-[11px] text-sm transition-colors ${
                    isActive
                      ? "bg-[var(--ws-soft)] text-[var(--ws-text)] font-medium"
                      : "text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)]/60 hover:text-[var(--ws-text)]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {sessionState === "personal" || sessionState === "reseller" ? (
              <div className="pt-3">
                <Link
                  href={primaryCta.href}
                  onClick={() => setMenuOpen(false)}
                  className="ws-btn-primary w-full min-h-[44px]"
                >
                  {primaryCta.label}
                </Link>
              </div>
            ) : (
              <div className="pt-3 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="ws-btn-secondary w-full min-h-[44px]"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="ws-btn-primary w-full min-h-[44px]"
                >
                  Daftar Gratis
                </Link>
              </div>
            )}
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
