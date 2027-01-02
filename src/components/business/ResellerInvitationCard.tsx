"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  RotateCw,
  Send,
  Users,
} from "lucide-react";
import { formatIdDateShort } from "@/src/modules/reseller/format-id";
import { StatusText, type StatusTone } from "@/src/components/ui/primitives";
import type { SimpleResellerInvitation } from "./ResellerPointsPanel";
import {
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
} from "@/src/components/atelier/AtelierOrnaments";

export interface ResellerInvitationPreview {
  coverImage: string;
  coupleLabel: string;
  templateLabel: string;
  accentColor: string;
  templateId?: string;
  templateVersion?: string;
}

export interface ResellerInvitationItem extends SimpleResellerInvitation {
  hasUnpublishedChanges?: boolean;
  updatedAt?: string | null;
  preview?: ResellerInvitationPreview;
}

export type ResellerCardStatus = "active" | "expiring" | "expired" | "draft" | "other";

export function deriveResellerCardStatus(
  inv: Pick<ResellerInvitationItem, "status" | "isExpired" | "expiresAt">,
  referenceNowMs?: number
): { key: ResellerCardStatus; label: string; tone: StatusTone } {
  if (inv.isExpired) {
    return { key: "expired", label: "Kedaluwarsa", tone: "warning" };
  }
  if (inv.status === "published") {
    const expMs = inv.expiresAt ? Date.parse(inv.expiresAt) : NaN;
    const now = referenceNowMs ?? 0;
    if (now > 0 && !Number.isNaN(expMs)) {
      const daysLeft = (expMs - now) / (1000 * 60 * 60 * 24);
      if (daysLeft <= 14 && daysLeft > 0) {
        return { key: "expiring", label: "Segera berakhir", tone: "warning" };
      }
    }
    return { key: "active", label: "Aktif", tone: "success" };
  }
  if (inv.status === "draft") {
    return { key: "draft", label: "Draft", tone: "neutral" };
  }
  return { key: "other", label: inv.status, tone: "neutral" };
}

function getMonogram(title: string): string {
  const words = title
    .replace(/&/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && w.toLowerCase() !== "wedding" && w.toLowerCase() !== "weddings");
  if (words.length >= 2) {
    return `${words[0]![0] ?? ""}${words[1]![0] ?? ""}`.toUpperCase();
  }
  return (words[0] ?? title).slice(0, 2).toUpperCase() || "KN";
}

export function InvitationThumbnail({
  title,
  preview,
  size = "card",
}: {
  title: string;
  preview?: ResellerInvitationPreview;
  size?: "card" | "compact" | "hero";
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = preview?.coverImage?.trim() || "";
  const showImage = Boolean(src) && !imgFailed;
  const monogram = getMonogram(preview?.coupleLabel || title);

  const dims =
    size === "compact"
      ? "h-12 w-12 rounded-[10px]"
      : size === "hero"
        ? "h-20 w-20 sm:h-24 sm:w-24 rounded-[14px]"
        : "h-14 w-14 sm:h-[68px] sm:w-[68px] rounded-[12px]";

  return (
    <div
      className={`${dims} shrink-0 overflow-hidden bg-[var(--ws-soft)] relative flex items-center justify-center`}
      style={
        !showImage && preview?.accentColor
          ? { backgroundColor: `${preview.accentColor}1c` }
          : undefined
      }
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-[50%_24%]"
        />
      ) : (
        <span
          className="font-editorial-specimen font-semibold text-base sm:text-lg tracking-wide text-[var(--ws-primary)] select-none"
          aria-hidden="true"
        >
          {monogram}
        </span>
      )}
    </div>
  );
}

interface ResellerInvitationCardProps {
  invitation: ResellerInvitationItem;
  copied: boolean;
  hasActiveClientLink: boolean;
  clientSubmittedAt?: string | null;
  clientUpdatedAfterSubmit?: boolean;
  isSuspended: boolean;
  serverNowMs?: number;
  onOpenDetail: (inv: ResellerInvitationItem) => void;
  onCopyLink: (inv: ResellerInvitationItem) => void;
  onPublish: (inv: ResellerInvitationItem, mode: "publish" | "reactivate") => void;
}

export function ResellerInvitationCard({
  invitation: inv,
  copied,
  hasActiveClientLink,
  clientSubmittedAt,
  clientUpdatedAfterSubmit = false,
  isSuspended,
  serverNowMs,
  onOpenDetail,
  onCopyLink,
  onPublish,
}: ResellerInvitationCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const status = deriveResellerCardStatus(inv, serverNowMs);
  const isLive = status.key === "active" || status.key === "expiring";
  const eventLabel = inv.primaryEventDate ? formatIdDateShort(inv.primaryEventDate) : null;
  const expiryLabel = inv.expiresAt ? formatIdDateShort(inv.expiresAt) : null;

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <article className="relative overflow-hidden ws-card-elevated p-4 sm:p-5 flex flex-col gap-3.5 transition-all duration-200 hover:-translate-y-0.5 group/card">
      <AtelierPaperWash variant="vellum" className="opacity-20 mix-blend-multiply" />
      <AtelierCornerOrnament
        variant="deco"
        position="tr"
        className="w-12 opacity-0 group-hover/card:opacity-35 transition-opacity duration-300"
      />
      {/* Top row: Matted specimen thumbnail + Title & Inline Metadata + Status */}
      <div className="relative z-10 flex items-start gap-3.5 min-w-0">
        <button
          type="button"
          onClick={() => onOpenDetail(inv)}
          className="shrink-0 p-1.5 rounded-[14px] bg-[#faf3e8] border border-[#d6c2a5] shadow-[0_6px_14px_-10px_rgba(32,20,18,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ws-accent)] transition-transform duration-200 group-hover/card:-rotate-1"
          aria-label={`Buka detail ${inv.title}`}
        >
          <InvitationThumbnail title={inv.title} preview={inv.preview} />
        </button>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={() => onOpenDetail(inv)}
              className="text-left min-w-0 group"
            >
              <h3 className="font-display text-lg sm:text-xl font-medium leading-snug text-[var(--ws-text)] group-hover:text-[var(--ws-primary)] transition-colors line-clamp-2">
                {inv.title}
              </h3>
            </button>
            <StatusText tone={status.tone} label={status.label} />
          </div>

          <p className="font-mono text-xs text-[var(--ws-text-muted)] truncate">/i/{inv.slug}</p>

          <p className="text-xs text-[var(--ws-text-secondary)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
            {eventLabel ? <span>Acara {eventLabel}</span> : null}
            {eventLabel && expiryLabel && (isLive || status.key === "expired") ? (
              <span aria-hidden="true" className="text-[var(--ws-text-muted)]">·</span>
            ) : null}
            {expiryLabel && isLive ? (
              <span>Aktif s.d. {expiryLabel}</span>
            ) : expiryLabel && status.key === "expired" ? (
              <span>Berakhir {expiryLabel}</span>
            ) : null}
            {!eventLabel && status.key === "draft" ? (
              <span>{inv.preview?.templateLabel || "Belum diterbitkan"}</span>
            ) : null}
            {clientSubmittedAt ? (
              <>
                <span aria-hidden="true" className="text-[var(--ws-text-muted)]">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    clientUpdatedAfterSubmit
                      ? "text-[var(--status-warning)]"
                      : "text-[var(--status-success)]"
                  }`}
                >
                  <Check size={12} aria-hidden="true" />
                  {clientUpdatedAfterSubmit
                    ? "Diperbarui setelah diserahkan"
                    : "Klien selesai mengisi"}
                </span>
              </>
            ) : hasActiveClientLink ? (
              <>
                <span aria-hidden="true" className="text-[var(--ws-text-muted)]">·</span>
                <span className="text-[var(--ws-accent)] font-medium">Tautan client aktif</span>
              </>
            ) : null}
            {inv.hasUnpublishedChanges ? (
              <>
                <span aria-hidden="true" className="text-[var(--ws-text-muted)]">·</span>
                <span className="text-[var(--status-warning)] font-medium">Ada perubahan belum tayang</span>
              </>
            ) : null}
          </p>
        </div>
      </div>

      {/* Bottom row: Filigree separator + Direct operational actions */}
      <AtelierDivider variant="filigree" widthClass="w-20" className="relative z-10 -my-1 opacity-70" />
      <div className="relative z-10 flex flex-wrap items-center gap-2 pt-1">
        {isLive ? (
          <>
            <button
              type="button"
              onClick={() => onOpenDetail(inv)}
              className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-[13px]"
            >
              Detail
            </button>
            <Link
              href={`/dashboard/${inv.id}`}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-[13px]"
            >
              <Pencil size={14} aria-hidden="true" />
              Edit
            </Link>
            <button
              type="button"
              onClick={() => onCopyLink(inv)}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-[13px]"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-[var(--status-success)]" aria-hidden="true" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" />
                  Salin tautan
                </>
              )}
            </button>
            <Link
              href={`/dashboard/${inv.id}?tab=operations`}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-[13px] hidden sm:inline-flex"
            >
              <Users size={14} aria-hidden="true" />
              Tamu
            </Link>
          </>
        ) : status.key === "expired" ? (
          <>
            <button
              type="button"
              disabled={isSuspended}
              onClick={() => onPublish(inv, "reactivate")}
              className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-[13px]"
            >
              <RotateCw size={14} aria-hidden="true" />
              Aktifkan ulang
            </button>
            <button
              type="button"
              onClick={() => onOpenDetail(inv)}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-[13px]"
            >
              Detail
            </button>
            <Link
              href={`/dashboard/${inv.id}`}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-[13px]"
            >
              <Pencil size={14} aria-hidden="true" />
              Edit
            </Link>
          </>
        ) : (
          <>
            <Link
              href={`/dashboard/${inv.id}`}
              className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-[13px]"
            >
              <Pencil size={14} aria-hidden="true" />
              Lanjutkan edit
            </Link>
            <button
              type="button"
              disabled={isSuspended}
              onClick={() => onPublish(inv, "publish")}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-[13px]"
            >
              <Send size={14} aria-hidden="true" />
              Terbitkan
            </button>
            <button
              type="button"
              onClick={() => onOpenDetail(inv)}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-[13px]"
            >
              Detail
            </button>
          </>
        )}

        <div ref={menuRef} className="relative ml-auto">
          <button
            type="button"
            aria-label={`Menu lainnya untuk ${inv.title}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="ws-btn-soft !min-h-[44px] sm:!min-h-[40px] !min-w-[44px] sm:!w-10 !px-0"
          >
            <MoreHorizontal size={16} aria-hidden="true" />
          </button>
          {menuOpen ? (
            <div
              role="menu"
              className="absolute right-0 bottom-full mb-1.5 w-52 rounded-[13px] border border-[var(--ws-border)] bg-[var(--ws-surface)] shadow-[var(--ws-shadow-popover)] py-1.5 z-20 flex flex-col"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenDetail(inv);
                }}
                className="px-3.5 min-h-[44px] sm:min-h-[40px] text-left text-[13px] font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] inline-flex items-center gap-2.5"
              >
                Ringkasan &amp; tautan client
              </button>
              <Link
                href={`/dashboard/${inv.id}?tab=operations`}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="px-3.5 min-h-[44px] sm:min-h-[40px] text-[13px] font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] inline-flex items-center gap-2.5 sm:hidden"
              >
                <Users size={14} className="text-[var(--ws-text-muted)]" aria-hidden="true" />
                Daftar tamu &amp; RSVP
              </Link>
              {isLive ? (
                <Link
                  href={`/i/${inv.slug}`}
                  role="menuitem"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="px-3.5 min-h-[44px] sm:min-h-[40px] text-[13px] font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] inline-flex items-center gap-2.5"
                >
                  <ExternalLink size={14} className="text-[var(--ws-text-muted)]" aria-hidden="true" />
                  Pratinjau publik
                </Link>
              ) : null}
              <Link
                href={`/dashboard/${inv.id}/publish`}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="px-3.5 min-h-[44px] sm:min-h-[40px] text-[13px] font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] inline-flex items-center gap-2.5"
              >
                Publikasi &amp; masa aktif
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
