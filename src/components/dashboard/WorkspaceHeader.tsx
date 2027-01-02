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
import {
  AtelierBotanicalSprig,
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
  AtelierWaxSeal,
} from "@/src/components/atelier/AtelierOrnaments";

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
    <div className="flex flex-col bg-[#fffdf9] rounded-[18px] overflow-hidden">
      {userEmail ? (
        <div className="relative px-4 py-3.5 bg-[#faf3e8] border-b border-[#e5d5be] overflow-hidden">
          <AtelierPaperWash variant="vellum" className="opacity-35 mix-blend-multiply" />
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <AtelierWaxSeal variant="gold" size="sm" className="scale-90 -ml-1 shrink-0">
              <span className="text-[10px] font-bold text-[#3b1c12]">{initials}</span>
            </AtelierWaxSeal>
            <div className="min-w-0">
              <p className="font-display text-[15px] font-medium text-[#1e1512] truncate leading-tight">
                {displayName}
              </p>
              <p className="text-xs text-[#6c5b50] truncate mt-0.5">{userEmail}</p>
            </div>
          </div>
        </div>
      ) : null}
      <div className="p-1.5 flex flex-col gap-0.5">
        <Link
          href={accountHref}
          onClick={close}
          className="px-3 min-h-[44px] rounded-[12px] inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium text-[#1e1512] hover:bg-[#f4ebdc] transition-colors"
        >
          <Settings size={15} className="text-[#6c5b50] shrink-0" aria-hidden="true" />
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
            className="px-3 min-h-[44px] rounded-[12px] inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium text-[#1e1512] hover:bg-[#f4ebdc] transition-colors"
          >
            <Store size={15} className="text-[#6c5b50] shrink-0" aria-hidden="true" />
            {PRODUCT_COPY.nav.businessProfile}
          </Link>
        ) : null}

        {canSwitchWorkspace ? (
          <Link
            href={switchHref}
            onClick={close}
            className="px-3 min-h-[44px] rounded-[12px] inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium text-[#1e1512] hover:bg-[#f4ebdc] transition-colors"
          >
            <ArrowLeftRight
              size={15}
              className="text-[#6c5b50] shrink-0"
              aria-hidden="true"
            />
            {switchLabel}
          </Link>
        ) : null}

        <div className="my-1 border-t border-[#e7d8c3]" aria-hidden="true" />

        <button
          type="button"
          disabled={signingOut}
          onClick={() => {
            close();
            void handleSignOut();
          }}
          className="px-3 min-h-[44px] rounded-[12px] text-left inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium text-[#991b1b] hover:bg-[#fef2f2] transition-colors disabled:opacity-50"
        >
          <LogOut size={15} className="shrink-0" aria-hidden="true" />
          {signingOut ? "Keluar..." : PRODUCT_COPY.nav.signOut}
        </button>
      </div>
    </div>
  );

  const sidebarBg = isReseller
    ? "bg-[#1c1312] border-[#332421] kn-paper-grain-dark"
    : "bg-[#193229] border-[#27473b] kn-paper-grain-dark";
  const activeNavBg = isReseller
    ? "bg-[#e8c67c]/16 border border-[#e8c67c]/30"
    : "bg-[#e8c67c]/18 border border-[#e8c67c]/30";
  const kickerColor = "text-[#e8c67c]";

  return (
    <>
      {/* Desktop fixed left atelier bookbinding spine (256px) */}
      <aside
        aria-label="Navigasi ruang kerja"
        className={`hidden md:flex md:fixed md:inset-y-0 md:left-0 md:w-[252px] md:flex-col border-r text-[#f8f2e7] z-30 overflow-hidden ${sidebarBg}`}
      >
        <AtelierCornerOrnament
          variant={isReseller ? "ukiran" : "deco"}
          position="tr"
          className={isReseller ? "w-24 opacity-20 mix-blend-screen" : "w-24 opacity-20 mix-blend-screen"}
        />
        <AtelierCornerOrnament
          variant={isReseller ? "ukiran" : "deco"}
          position="bl"
          className="w-24 opacity-15 mix-blend-screen"
        />

        <div className="relative z-10 px-5 pt-6 pb-3 flex items-center gap-2.5">
          <Link
            href={homeHref}
            onClick={(e) => {
              if (onNavigate && onNavigate(isReseller ? "home" : "invitations")) {
                e.preventDefault();
              }
            }}
            className="inline-flex items-center gap-2.5 min-w-0 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8c67c] rounded-md"
          >
            <KalaNikahMark size={30} />
            <span className="font-display text-[24px] leading-none font-medium tracking-[-0.02em] text-[#f9f2e7] whitespace-nowrap">
              {BRAND_NAME}
            </span>
          </Link>
        </div>

        <div className="relative z-10 px-5 pb-3 space-y-2.5">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${kickerColor}`}
          >
            {isReseller ? "Studio Reseller" : "Ruang Personal"}
          </span>
          <AtelierDivider
            variant={isReseller ? "kawung" : "ribbon"}
            tone="light"
            widthClass={isReseller ? "w-24" : "w-20"}
          />
        </div>

        <nav className="relative z-10 flex-1 px-3 space-y-1.5 overflow-y-auto" aria-label="Menu utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.matchKeys.includes(active);
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={(e) => handleItemClick(e, item)}
                aria-current={isActive ? "page" : undefined}
                className={`relative w-full min-h-[46px] px-4 rounded-full inline-flex items-center gap-3 text-[14px] transition-colors ${
                  isActive
                    ? "text-[#fdf6e8] font-semibold"
                    : "text-[#d5cec2] hover:bg-white/[0.07] hover:text-[#fdf6e8] font-medium"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="ws-sidebar-active"
                    aria-hidden="true"
                    transition={MOTION_SPRING.tab}
                    className={`absolute inset-0 rounded-full -z-10 ${activeNavBg}`}
                  />
                ) : null}
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.15 : 1.75}
                  className={isActive ? "text-[#e8c67c] shrink-0" : "text-[#c3bdb1] shrink-0"}
                  aria-hidden={true}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="relative z-10 p-3.5 border-t border-[#e8c67c]/18 space-y-2">
          {canSwitchWorkspace ? (
            <Link
              href={switchHref}
              className="w-full min-h-[42px] px-3.5 rounded-full inline-flex items-center gap-2.5 text-[12.5px] font-medium text-[#e3dacb] bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 transition-colors"
            >
              <ArrowLeftRight
                size={15}
                className="text-[#e8c67c] shrink-0"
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
              className="w-full min-h-[54px] px-2.5 py-2 rounded-[16px] flex items-center gap-2.5 bg-white/[0.05] hover:bg-white/[0.1] border border-[#e8c67c]/20 transition-colors text-left active:scale-[0.99]"
            >
              <AtelierWaxSeal variant="gold" size="sm" className="-my-1">
                <span className="text-[11px] font-bold text-[#3a1c12]">{initials}</span>
              </AtelierWaxSeal>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-[#f9f2e7] truncate">
                  {displayName}
                </span>
                {userEmail ? (
                  <span className="block text-xs text-[#c7c0b4] truncate">
                    {userEmail}
                  </span>
                ) : null}
              </span>
              <ChevronDown
                size={15}
                className={`text-[#d5cec2] shrink-0 transition-transform duration-200 ${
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

      {/* Mobile slim atelier top bar (54px) */}
      <header
        className={`md:hidden sticky top-0 z-30 h-[54px] border-b border-[#e8c67c]/20 px-4 flex items-center justify-between gap-3 text-[#f9f2e7] overflow-visible ${sidebarBg}`}
      >
        <Link
          href={homeHref}
          onClick={(e) => {
            if (onNavigate && onNavigate(isReseller ? "home" : "invitations")) {
              e.preventDefault();
            }
          }}
          className="inline-flex items-center gap-2 min-w-0 shrink-0 whitespace-nowrap"
        >
          <KalaNikahMark size={24} />
          <span className="font-display text-[21px] leading-none font-medium tracking-[-0.02em] text-[#f9f2e7] whitespace-nowrap">
            {BRAND_NAME}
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
            className="min-h-[44px] min-w-[44px] px-1 inline-flex items-center gap-1 transition-transform active:scale-95"
          >
            <AtelierWaxSeal variant="gold" size="sm" className="!h-9 !w-9">
              <span className="text-[10px] font-bold text-[#3a1c12]">{initials}</span>
            </AtelierWaxSeal>
            <ChevronDown
              size={13}
              className={`text-[#e8c67c] transition-transform duration-200 ${mobileMenuOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          <MotionPopover
            open={mobileMenuOpen}
            onOpenChange={setMobileMenuOpen}
            triggerRef={mobileTriggerRef}
            preferredSide="bottom"
            align="end"
            width={248}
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
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#fffdf9]/95 backdrop-blur-md border-t border-[#d8c6ae] rounded-t-[20px] pb-safe-ws shadow-[0_-10px_28px_-16px_rgba(30,21,18,0.22)]"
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
                <span className="relative h-7 w-12 rounded-full inline-flex items-center justify-center">
                  {isActive ? (
                    <motion.span
                      layoutId="ws-bottomnav-active"
                      aria-hidden="true"
                      transition={MOTION_SPRING.tab}
                      className="absolute inset-0 rounded-full bg-[var(--ws-soft)] -z-10"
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
  const isReseller = (headerProps.tenantType ?? "personal") !== "personal";
  return (
    <div className="kn-workspace relative min-h-screen flex flex-col md:pl-[252px] overflow-x-clip">
      <AtelierPaperWash variant="cotton" className="opacity-[0.14] mix-blend-multiply fixed inset-0 pointer-events-none" />
      <AtelierBotanicalSprig
        variant={isReseller ? "olive" : "eucalyptus"}
        className="hidden xl:block fixed -bottom-8 -right-8 w-44 opacity-[0.16] pointer-events-none z-0"
      />
      <WorkspaceHeader {...headerProps} />
      <div className="relative z-10 flex-1 min-w-0 flex flex-col pb-24 md:pb-12">{children}</div>
    </div>
  );
}
