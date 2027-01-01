"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeftRight,
  ChevronDown,
  CreditCard,
  Home,
  LayoutGrid,
  LogOut,
  Mail,
  Settings,
  Store,
  User,
} from "lucide-react";
import { BRAND_NAME } from "@/src/config/brand";
import { KalaNikahMark } from "@/src/components/brand/KalaNikahMark";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import { PRODUCT_COPY } from "@/src/config/product-copy";
import { useToast } from "@/src/components/ui/Toast";
import { MotionPopover } from "@/src/components/ui/motion-primitives";
import { MOTION_SPRING } from "@/src/lib/motion";

export type WorkspaceSection =
  | "invitations"
  | "templates"
  | "billing"
  | "account"
  | "business"
  | "home"
  | "points";

export interface WorkspaceHeaderProps {
  active?: WorkspaceSection;
  workspaceName?: string;
  userEmail?: string;
  tenantType?: "personal" | "reseller" | "whitelabel";
  canSwitchWorkspace?: boolean;
  /** Optional client-side navigation intercept for same-page workspace tabs */
  onNavigate?: (key: WorkspaceSection) => boolean;
}

interface NavItem {
  key: WorkspaceSection;
  matchKeys: readonly WorkspaceSection[];
  href: string;
  label: string;
  icon: React.ComponentType<{
    size?: number;
    strokeWidth?: number;
    className?: string;
    "aria-hidden"?: boolean;
  }>;
}

const PERSONAL_NAV: readonly NavItem[] = [
  {
    key: "invitations",
    matchKeys: ["invitations"],
    href: "/dashboard",
    label: "Undangan",
    icon: Mail,
  },
  {
    key: "templates",
    matchKeys: ["templates"],
    href: "/dashboard?view=templates",
    label: "Desain",
    icon: LayoutGrid,
  },
  {
    key: "billing",
    matchKeys: ["billing"],
    href: "/dashboard/billing",
    label: "Paket",
    icon: CreditCard,
  },
  {
    key: "account",
    matchKeys: ["account"],
    href: "/dashboard/account",
    label: "Akun",
    icon: User,
  },
];

function KalaPoinNavIcon({
  size = 18,
  strokeWidth = 1.75,
  className,
  "aria-hidden": ariaHidden = true,
}: {
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean;
}) {
  return (
    <KalaPoinIcon
      size={size}
      strokeWidth={strokeWidth}
      variant="current"
      className={className}
      aria-hidden={ariaHidden}
    />
  );
}

const RESELLER_NAV: readonly NavItem[] = [
  {
    key: "home",
    matchKeys: ["home", "business"],
    href: "/business/dashboard",
    label: "Beranda",
    icon: Home,
  },
  {
    key: "invitations",
    matchKeys: ["invitations"],
    href: "/business/dashboard?tab=invitations",
    label: "Undangan",
    icon: Mail,
  },
  {
    key: "points",
    matchKeys: ["points", "billing"],
    href: "/business/dashboard?tab=points",
    label: "KalaPoin",
    icon: KalaPoinNavIcon,
  },
  {
    key: "account",
    matchKeys: ["account"],
    href: "/dashboard/account?ctx=business",
    label: "Akun",
    icon: User,
  },
];

function getInitials(name?: string, email?: string): string {
  const source = (name || email || "K").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function WorkspaceHeader({
  active = "invitations",
  workspaceName,
  userEmail,
  tenantType = "personal",
  canSwitchWorkspace = false,
  onNavigate,
}: WorkspaceHeaderProps) {
  const router = useRouter();
  const toast = useToast();
  const isReseller = tenantType !== "personal";
  const navItems = isReseller ? RESELLER_NAV : PERSONAL_NAV;
  const switchHref = isReseller ? "/dashboard" : "/business/dashboard";
  const switchLabel = isReseller ? PRODUCT_COPY.nav.switchToPersonal : PRODUCT_COPY.nav.switchToReseller;
  const homeHref = isReseller ? "/business/dashboard" : "/dashboard";
  const accountHref = isReseller ? "/dashboard/account?ctx=business" : "/dashboard/account";
  const businessProfileHref = "/business/dashboard?tab=profile";
  const displayName = workspaceName?.trim() || (isReseller ? "Studio Reseller" : "Ruang Personal");
  const initials = getInitials(workspaceName, userEmail);

  const [signingOut, setSigningOut] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const desktopTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        toast.error("Gagal keluar dari akun. Coba lagi.");
        setSigningOut(false);
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat keluar. Coba lagi.");
      setSigningOut(false);
    }
  };

  const handleItemClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: NavItem
  ) => {
    if (onNavigate && onNavigate(item.key)) {
      e.preventDefault();
    }
  };

  const renderMenuItems = (close: () => void) => (
    <div className="py-1.5 flex flex-col">
      {userEmail ? (
        <div className="px-3.5 py-2 border-b border-[var(--ws-border-subtle)] mb-1">
          <p className="text-xs font-semibold text-[var(--ws-text)] truncate">{displayName}</p>
          <p className="text-xs text-[var(--ws-text-muted)] truncate">{userEmail}</p>
        </div>
      ) : null}

      <Link
        href={accountHref}
        onClick={close}
        className="px-3.5 min-h-[44px] inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
      >
        <Settings size={15} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
        {PRODUCT_COPY.nav.accountSettings}
      </Link>

      {isReseller ? (
        <Link
          href={businessProfileHref}
          onClick={(e) => {
            close();
            if (onNavigate && onNavigate("business")) {
              e.preventDefault();
            }
          }}
          className="px-3.5 min-h-[44px] inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
        >
          <Store size={15} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
          {PRODUCT_COPY.nav.businessProfile}
        </Link>
      ) : null}

      {canSwitchWorkspace ? (
        <Link
          href={switchHref}
          onClick={close}
          className="px-3.5 min-h-[44px] inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
        >
          <ArrowLeftRight
            size={15}
            className="text-[var(--ws-text-muted)] shrink-0"
            aria-hidden="true"
          />
          {switchLabel}
        </Link>
      ) : null}

      <button
        type="button"
        disabled={signingOut}
        onClick={() => {
          close();
          void handleSignOut();
        }}
        className="mt-1 pt-1 border-t border-[var(--ws-border-subtle)] px-3.5 min-h-[44px] text-left inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium text-[var(--status-error)] hover:bg-[var(--status-error-bg)] transition-colors disabled:opacity-50"
      >
        <LogOut size={15} className="shrink-0" aria-hidden="true" />
        {signingOut ? "Keluar..." : PRODUCT_COPY.nav.signOut}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop fixed left sidebar (248px) */}
      <aside
        aria-label="Navigasi ruang kerja"
        className="hidden md:flex md:fixed md:inset-y-0 md:left-0 md:w-[248px] md:flex-col bg-[var(--ws-surface)] border-r border-[var(--ws-border-subtle)] z-30"
      >
        <div className="px-5 pt-6 pb-5 flex items-center gap-2.5">
          <Link
            href={homeHref}
            onClick={(e) => {
              if (onNavigate && onNavigate(isReseller ? "home" : "invitations")) {
                e.preventDefault();
              }
            }}
            className="inline-flex items-center gap-2.5 min-w-0 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ws-accent)] rounded-md"
          >
            <KalaNikahMark size={32} />
            <span className="flex flex-col min-w-0">
              <span className="font-editorial-specimen text-[22px] leading-none font-semibold tracking-[-0.01em] text-[var(--ws-primary)]">
                {BRAND_NAME}
              </span>
              <span className="mt-1 text-xs font-medium text-[var(--ws-text-muted)]">
                {isReseller ? "Studio Reseller" : "Ruang Personal"}
              </span>
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto" aria-label="Menu utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.matchKeys.includes(active);
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={(e) => handleItemClick(e, item)}
                aria-current={isActive ? "page" : undefined}
                className={`relative w-full min-h-[44px] px-3.5 rounded-[11px] inline-flex items-center gap-3 text-[14px] transition-colors ${
                  isActive
                    ? "text-[var(--ws-primary)] font-semibold"
                    : "text-[var(--ws-text-secondary)] hover:bg-[var(--ws-canvas)] hover:text-[var(--ws-text)] font-medium"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="ws-sidebar-active"
                    aria-hidden="true"
                    transition={MOTION_SPRING.tab}
                    className="absolute inset-0 rounded-[11px] bg-[var(--ws-soft)] -z-10"
                  />
                ) : null}
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.1 : 1.75}
                  className={isActive ? "text-[var(--ws-primary)] shrink-0" : "text-[var(--ws-text-muted)] shrink-0"}
                  aria-hidden={true}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--ws-border-subtle)] space-y-2">
          {canSwitchWorkspace ? (
            <Link
              href={switchHref}
              className="w-full min-h-[40px] px-3 rounded-[10px] inline-flex items-center gap-2.5 text-[12.5px] font-medium text-[var(--ws-text-secondary)] hover:bg-[var(--ws-canvas)] hover:text-[var(--ws-text)] transition-colors"
            >
              <ArrowLeftRight
                size={15}
                className="text-[var(--ws-text-muted)] shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{switchLabel}</span>
            </Link>
          ) : null}

          <div className="relative">
            <button
              ref={desktopTriggerRef}
              type="button"
              onClick={() => setDesktopMenuOpen((v) => !v)}
              aria-expanded={desktopMenuOpen}
              aria-haspopup="menu"
              aria-label="Menu akun"
              className="w-full min-h-[48px] px-2.5 py-2 rounded-[12px] flex items-center gap-2.5 hover:bg-[var(--ws-canvas)] transition-colors text-left active:scale-[0.99]"
            >
              <span
                aria-hidden="true"
                className="h-9 w-9 shrink-0 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-primary)] text-xs font-semibold inline-flex items-center justify-center"
              >
                {initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-[var(--ws-text)] truncate">
                  {displayName}
                </span>
                {userEmail ? (
                  <span className="block text-xs text-[var(--ws-text-muted)] truncate">
                    {userEmail}
                  </span>
                ) : null}
              </span>
              <ChevronDown
                size={15}
                className={`text-[var(--ws-text-muted)] shrink-0 transition-transform duration-200 ${
                  desktopMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            <MotionPopover
              open={desktopMenuOpen}
              onOpenChange={setDesktopMenuOpen}
              triggerRef={desktopTriggerRef}
              preferredSide="top"
              align="start"
              matchTriggerWidth
              role="menu"
              ariaLabel="Menu akun"
              zIndexClassName="z-[70]"
            >
              {renderMenuItems(() => setDesktopMenuOpen(false))}
            </MotionPopover>
          </div>
        </div>
      </aside>

      {/* Mobile slim top bar (56px) */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-[var(--ws-surface)]/95 backdrop-blur-sm border-b border-[var(--ws-border-subtle)] px-4 flex items-center justify-between gap-3">
        <Link
          href={homeHref}
          onClick={(e) => {
            if (onNavigate && onNavigate(isReseller ? "home" : "invitations")) {
              e.preventDefault();
            }
          }}
          className="inline-flex items-center gap-2 min-w-0"
        >
          <KalaNikahMark size={26} />
          <span className="inline-flex items-baseline gap-1.5 min-w-0">
            <span className="font-editorial-specimen text-[19px] leading-none font-semibold text-[var(--ws-primary)]">
              {BRAND_NAME}
            </span>
            <span className="text-xs font-medium text-[var(--ws-text-muted)] truncate">
              {isReseller ? "Reseller" : "Personal"}
            </span>
          </span>
        </Link>

        <div className="relative shrink-0">
          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-haspopup="menu"
            aria-label="Buka menu akun"
            className="h-11 min-w-[44px] px-2.5 rounded-[10px] inline-flex items-center gap-1.5 bg-[var(--ws-soft)] text-[var(--ws-primary)] text-xs font-semibold transition-transform active:scale-95"
          >
            <span>{initials}</span>
            <ChevronDown
              size={13}
              className={`transition-transform duration-200 ${mobileMenuOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          <MotionPopover
            open={mobileMenuOpen}
            onOpenChange={setMobileMenuOpen}
            triggerRef={mobileTriggerRef}
            preferredSide="bottom"
            align="end"
            width={240}
            role="menu"
            ariaLabel="Menu akun"
            zIndexClassName="z-[70]"
          >
            {renderMenuItems(() => setMobileMenuOpen(false))}
          </MotionPopover>
        </div>
      </header>

      {/* Mobile fixed 4-tab bottom navigation bar (64px + safe-area) */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--ws-surface)]/95 backdrop-blur-sm border-t border-[var(--ws-border-subtle)] pb-safe-ws"
      >
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.matchKeys.includes(active);
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={(e) => handleItemClick(e, item)}
                aria-current={isActive ? "page" : undefined}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive
                    ? "text-[var(--ws-primary)]"
                    : "text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]"
                }`}
              >
                <span className="relative h-7 w-12 rounded-[10px] inline-flex items-center justify-center">
                  {isActive ? (
                    <motion.span
                      layoutId="ws-bottomnav-active"
                      aria-hidden="true"
                      transition={MOTION_SPRING.tab}
                      className="absolute inset-0 rounded-[10px] bg-[var(--ws-soft)] -z-10"
                    />
                  ) : null}
                  <Icon
                    size={19}
                    strokeWidth={isActive ? 2.15 : 1.75}
                    aria-hidden={true}
                  />
                </span>
                <span className={`text-xs leading-none ${isActive ? "font-semibold" : "font-medium"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export function WorkspaceShell({
  children,
  ...headerProps
}: WorkspaceHeaderProps & { children: React.ReactNode }) {
  return (
    <div className="kn-workspace min-h-screen flex flex-col md:pl-[248px]">
      <WorkspaceHeader {...headerProps} />
      <div className="flex-1 min-w-0 flex flex-col pb-24 md:pb-8">{children}</div>
    </div>
  );
}
