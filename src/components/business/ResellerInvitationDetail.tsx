"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  MessageCircle,
  Pencil,
  QrCode,
  RotateCw,
  Send,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import {
  deriveShareLinkHandoffState,
  formatEditLinkScopeSummary,
} from "@/src/modules/reseller/edit-link-scopes";
import {
  formatIdDateShort,
  formatIdDateTimeShort,
} from "@/src/modules/reseller/format-id";
import {
  RESELLER_PUBLISH_POINT_COST,
  RESELLER_REACTIVATION_POINT_COST,
  formatPoints,
} from "@/src/modules/reseller/point-helpers";
import type { InvitationEditLinkSummary } from "@/src/modules/reseller/supabase-reseller";
import { BRAND_DEFAULT_URL } from "@/src/config/brand";
import { StatusText } from "@/src/components/ui/primitives";
import { PhotoboothQrModal } from "@/src/components/photobooth/PhotoboothQrModal";
import {
  InvitationThumbnail,
  deriveResellerCardStatus,
  type ResellerInvitationItem,
} from "./ResellerInvitationCard";

function buildClientLinkWhatsAppShareUrl(input: {
  invitationTitle: string;
  linkLabel: string;
  fullUrl: string;
}): string {
  const message = [
    `Halo Kak, berikut tautan ${input.linkLabel.toLowerCase()} untuk undangan *${input.invitationTitle}*:`,
    "",
    input.fullUrl,
    "",
    "Silakan dibuka langsung dari HP tanpa perlu membuat akun. Jika sudah selesai mengisi, klik tombol *Selesai & Serahkan* di bagian atas ya.",
  ].join("\n");
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

interface ResellerInvitationDetailProps {
  invitation: ResellerInvitationItem;
  editLinks: InvitationEditLinkSummary[];
  copiedId: string | null;
  copiedShareLinkId?: string | null;
  isSuspended: boolean;
  revokingLinkId: string | null;
  serverNowMs?: number;
  onBack: () => void;
  onCopyPublicLink: (inv: ResellerInvitationItem) => void;
  onCopyShareLink?: (link: InvitationEditLinkSummary) => void;
  onOpenCreateLink: (inv: ResellerInvitationItem) => void;
  onRevokeLink: (link: InvitationEditLinkSummary) => void;
  onPublish: (inv: ResellerInvitationItem, mode: "publish" | "reactivate") => void;
}

export function ResellerInvitationDetail({
  invitation: inv,
  editLinks,
  copiedId,
  copiedShareLinkId = null,
  isSuspended,
  revokingLinkId,
  serverNowMs,
  onBack,
  onCopyPublicLink,
  onCopyShareLink,
  onOpenCreateLink,
  onRevokeLink,
  onPublish,
}: ResellerInvitationDetailProps) {
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => BRAND_DEFAULT_URL
  );
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const status = deriveResellerCardStatus(inv, serverNowMs);
  const isLive = status.key === "active" || status.key === "expiring";
  const isCopied = copiedId === inv.id;
  const publicPath = `/i/${inv.slug}`;
  const fullPublicDisplay = `${origin.replace(/^https?:\/\//i, "").replace(/\/+$/, "")}${publicPath}`;

  const projectLinks = editLinks.filter((l) => l.invitationId === inv.id);
  const activeLinks = projectLinks.filter((l) => l.active);
  const eventDateLabel = inv.primaryEventDate ? formatIdDateShort(inv.primaryEventDate) : null;
  const expiryLabel = inv.expiresAt ? formatIdDateShort(inv.expiresAt) : null;
  const publishedLabel = inv.publishedAt ? formatIdDateShort(inv.publishedAt) : null;
  const updatedLabel = inv.updatedAt ? formatIdDateTimeShort(inv.updatedAt) : null;
  const hasPhotoBooth = Boolean(inv.addons?.photoBooth);

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-2 -ml-2 rounded-[10px] text-sm font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Kembali ke daftar undangan
        </button>
      </div>

      {/* Unified header plate */}
      <section className="ws-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5">
          <InvitationThumbnail title={inv.title} preview={inv.preview} size="hero" />

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusText tone={status.tone} label={status.label} />
              {inv.preview?.templateLabel ? (
                <span className="text-xs font-medium text-[var(--ws-text-muted)]">
                  {inv.preview.templateLabel}
                </span>
              ) : null}
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] break-words">
              {inv.title}
            </h1>

            <p className="text-xs sm:text-sm text-[var(--ws-text-secondary)] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
              {eventDateLabel ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={14} className="text-[var(--ws-text-muted)]" aria-hidden="true" />
                  Acara {eventDateLabel}
                </span>
              ) : (
                <span>Tanggal acara belum diisi</span>
              )}
              {expiryLabel && (isLive || status.key === "expired") ? (
                <>
                  <span aria-hidden="true" className="text-[var(--ws-text-muted)]">·</span>
                  <span>
                    {status.key === "expired"
                      ? `Berakhir ${expiryLabel}`
                      : `Aktif s.d. ${expiryLabel}`}
                  </span>
                </>
              ) : null}
              {inv.hasUnpublishedChanges ? (
                <>
                  <span aria-hidden="true" className="text-[var(--ws-text-muted)]">·</span>
                  <span className="text-[var(--status-warning)] font-medium">
                    Perubahan draft belum tayang
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        {/* Public link copy bar */}
        <div className="rounded-[12px] bg-[var(--ws-canvas)] border border-[var(--ws-border-subtle)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[var(--ws-text-muted)]">Tautan publik</p>
            <p className="font-mono text-xs sm:text-[13px] text-[var(--ws-text)] truncate">
              {fullPublicDisplay}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onCopyPublicLink(inv)}
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[38px] !px-3.5 !text-xs"
            >
              {isCopied ? (
                <>
                  <Check size={13} className="text-[var(--status-success)]" aria-hidden="true" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  Salin tautan
                </>
              )}
            </button>
            {isLive ? (
              <Link
                href={publicPath}
                target="_blank"
                rel="noopener noreferrer"
                className="ws-btn-soft !min-h-[44px] sm:!min-h-[38px] !px-3 !text-xs"
                aria-label={`Buka pratinjau ${inv.title}`}
              >
                <ExternalLink size={13} aria-hidden="true" />
                <span className="hidden sm:inline">Pratinjau</span>
              </Link>
            ) : null}
          </div>
        </div>

        {/* Primary quick actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href={`/dashboard/${inv.id}`} className="ws-btn-primary">
            <Pencil size={15} aria-hidden="true" />
            Isi &amp; edit data
          </Link>

          {!isLive ? (
            <button
              type="button"
              disabled={isSuspended}
              onClick={() => onPublish(inv, status.key === "expired" ? "reactivate" : "publish")}
              className="ws-btn-secondary"
            >
              {status.key === "expired" ? (
                <>
                  <RotateCw size={15} aria-hidden="true" />
                  Aktifkan ulang ({formatPoints(RESELLER_REACTIVATION_POINT_COST)})
                </>
              ) : (
                <>
                  <Send size={15} aria-hidden="true" />
                  Terbitkan ({formatPoints(RESELLER_PUBLISH_POINT_COST)})
                </>
              )}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onOpenCreateLink(inv)}
            className="ws-btn-secondary"
          >
            <Link2 size={15} aria-hidden="true" />
            Buat tautan client
          </button>

          {hasPhotoBooth ? (
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="ws-btn-secondary"
            >
              <QrCode size={15} aria-hidden="true" />
              QR PhotoBooth
            </button>
          ) : null}
        </div>
      </section>

      {/* Main grid: Management sections + Client links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Management checklist / hubs */}
          <section className="ws-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--ws-border-subtle)]">
              <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">
                Kelola undangan ini
              </h2>
            </div>
            <div className="divide-y divide-[var(--ws-border-subtle)]">
              <Link
                href={`/dashboard/${inv.id}`}
                className="px-5 py-4 flex items-center gap-3.5 hover:bg-[var(--ws-canvas)] transition-colors"
              >
                <span className="h-9 w-9 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-primary)] inline-flex items-center justify-center shrink-0">
                  <Pencil size={16} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">Data pernikahan</p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Ubah nama pasangan, jadwal acara, galeri, musik, dan template.
                  </p>
                </div>
                <ChevronRight size={16} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
              </Link>

              <Link
                href={`/dashboard/${inv.id}?tab=operations`}
                className="px-5 py-4 flex items-center gap-3.5 hover:bg-[var(--ws-canvas)] transition-colors"
              >
                <span className="h-9 w-9 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-primary)] inline-flex items-center justify-center shrink-0">
                  <Users size={16} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">Daftar tamu &amp; RSVP</p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Kelola daftar undangan tamu, tautan personal, dan ucapan kehadiran.
                  </p>
                </div>
                <ChevronRight size={16} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
              </Link>

              <Link
                href={`/dashboard/${inv.id}/publish`}
                className="px-5 py-4 flex items-center gap-3.5 hover:bg-[var(--ws-canvas)] transition-colors"
              >
                <span className="h-9 w-9 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-primary)] inline-flex items-center justify-center shrink-0">
                  <Send size={16} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">Publikasi &amp; masa aktif</p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    {expiryLabel && isLive
                      ? `Aktif hingga ${expiryLabel} · Edit gratis selama masa aktif.`
                      : status.key === "expired"
                        ? `Masa aktif berakhir. Aktifkan ulang (${formatPoints(RESELLER_REACTIVATION_POINT_COST)}) untuk 6 bulan baru.`
                        : `Periksa kesiapan konten dan terbitkan dengan ${formatPoints(RESELLER_PUBLISH_POINT_COST)}.`}
                  </p>
                </div>
                <ChevronRight size={16} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
              </Link>

              <Link
                href={`/dashboard/${inv.id}/publish#layanan-tambahan`}
                className="px-5 py-4 flex items-center gap-3.5 hover:bg-[var(--ws-canvas)] transition-colors"
              >
                <span className="h-9 w-9 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-accent)] inline-flex items-center justify-center shrink-0">
                  <Sparkles size={16} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">Layanan tambahan</p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    {inv.addons?.photoBooth || inv.addons?.photoWall
                      ? [
                          inv.addons?.photoBooth ? "PhotoBooth aktif" : null,
                          inv.addons?.photoWall ? "PhotoWall aktif" : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : "Aktifkan PhotoBooth atau PhotoWall untuk undangan ini."}
                  </p>
                </div>
                <ChevronRight size={16} className="text-[var(--ws-text-muted)] shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* Project-scoped activity */}
          <section className="ws-card p-5 space-y-3.5">
            <h2 className="text-[15px] font-semibold text-[var(--ws-text)] flex items-center gap-2">
              <Clock size={16} className="text-[var(--ws-text-muted)]" aria-hidden="true" />
              Aktivitas undangan
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-[11px] bg-[var(--ws-canvas)] p-3 space-y-0.5">
                <dt className="text-[var(--ws-text-muted)]">Pembaruan terakhir</dt>
                <dd className="font-medium text-[var(--ws-text)] tabular-nums">
                  {updatedLabel ?? "—"}
                </dd>
              </div>
              <div className="rounded-[11px] bg-[var(--ws-canvas)] p-3 space-y-0.5">
                <dt className="text-[var(--ws-text-muted)]">Pertama diterbitkan</dt>
                <dd className="font-medium text-[var(--ws-text)] tabular-nums">
                  {publishedLabel ?? "Belum diterbitkan"}
                </dd>
              </div>
              <div className="rounded-[11px] bg-[var(--ws-canvas)] p-3 space-y-0.5">
                <dt className="text-[var(--ws-text-muted)]">Masa aktif berakhir</dt>
                <dd className="font-medium text-[var(--ws-text)] tabular-nums">
                  {expiryLabel ?? "—"}
                </dd>
              </div>
              <div className="rounded-[11px] bg-[var(--ws-canvas)] p-3 space-y-0.5">
                <dt className="text-[var(--ws-text-muted)]">Aktivasi ulang</dt>
                <dd className="font-medium text-[var(--ws-text)] tabular-nums">
                  {(inv.renewalCount ?? 0) > 0 ? `${inv.renewalCount} kali` : "Belum pernah"}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Project-scoped client links */}
        <section className="lg:col-span-5 ws-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <h2 className="text-[15px] font-semibold text-[var(--ws-text)]">
                Tautan isi data client
              </h2>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                {activeLinks.length > 0
                  ? `${activeLinks.length} tautan aktif. Dapat disalin atau dikirim ulang kapan saja.`
                  : "Kirim tautan khusus agar pasangan dapat melengkapi data sendiri."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenCreateLink(inv)}
              className="ws-btn-soft !min-h-[44px] sm:!min-h-[38px] !px-3 !text-xs shrink-0"
            >
              <Link2 size={13} aria-hidden="true" />
              Buat
            </button>
          </div>

          {projectLinks.length === 0 ? (
            <div className="rounded-[12px] bg-[var(--ws-canvas)] border border-[var(--ws-border-subtle)] p-4 text-center space-y-2">
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Belum ada tautan isi data untuk undangan ini.
              </p>
              <button
                type="button"
                onClick={() => onOpenCreateLink(inv)}
                className="inline-flex items-center min-h-[44px] sm:min-h-0 px-2 text-xs font-semibold text-[var(--ws-primary)] underline underline-offset-4"
              >
                Buat tautan pertama
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--ws-border-subtle)]">
              {projectLinks.map((link) => {
                const fullShareUrl =
                  link.active && link.sharePath
                    ? `${origin.replace(/\/+$/, "")}${link.sharePath}`
                    : null;
                const isShareCopied = copiedShareLinkId === link.id;
                return (
                  <li key={link.id} className="py-3.5 first:pt-1 last:pb-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--ws-text)] truncate">
                          {link.label}
                        </p>
                        <p className="text-xs text-[var(--ws-text-secondary)]">
                          {formatEditLinkScopeSummary(link.scopes)}
                        </p>
                      </div>
                      <StatusText
                        tone={link.active ? "success" : "neutral"}
                        label={link.active ? "Aktif" : link.revokedAt ? "Dicabut" : "Berakhir"}
                      />
                    </div>

                    {link.active && fullShareUrl ? (
                      <div className="rounded-[10px] bg-[var(--ws-canvas)] border border-[var(--ws-border-subtle)] p-2.5 space-y-2">
                        <p className="font-mono text-[11px] text-[var(--ws-text-secondary)] truncate">
                          {fullShareUrl.replace(/^https?:\/\//i, "")}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onCopyShareLink?.(link)}
                            className="ws-btn-secondary !min-h-[38px] sm:!min-h-[34px] !px-2.5 !text-xs flex-1 sm:flex-none"
                          >
                            {isShareCopied ? (
                              <>
                                <Check size={12} className="text-[var(--status-success)]" aria-hidden="true" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy size={12} aria-hidden="true" />
                                Salin link
                              </>
                            )}
                          </button>
                          <a
                            href={buildClientLinkWhatsAppShareUrl({
                              invitationTitle: inv.title,
                              linkLabel: link.label,
                              fullUrl: fullShareUrl,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ws-btn-soft !min-h-[38px] sm:!min-h-[34px] !px-2.5 !text-xs inline-flex items-center gap-1.5"
                          >
                            <MessageCircle size={12} aria-hidden="true" />
                            Kirim WA
                          </a>
                          <a
                            href={link.sharePath ?? "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ws-btn-soft !min-h-[38px] sm:!min-h-[34px] !px-2.5 !text-xs inline-flex items-center gap-1"
                            aria-label={`Buka tautan ${link.label}`}
                          >
                            <ExternalLink size={12} aria-hidden="true" />
                            Buka
                          </a>
                        </div>
                      </div>
                    ) : link.active ? (
                      <p className="text-[11px] text-[var(--ws-text-muted)] rounded-[9px] bg-[var(--ws-canvas)] border border-[var(--ws-border-subtle)] px-2.5 py-2">
                        Tautan lama dibuat sebelum fitur simpan tautan aktif. Buat tautan baru bila ingin menyalin atau mengirim ulang.
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ws-text-muted)] tabular-nums">
                      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>
                          {link.expiryMode === "event_plus_30"
                            ? `Acara +30h (s.d. ${formatIdDateShort(link.expiresAt)})`
                            : `Berakhir ${formatIdDateShort(link.expiresAt)}`}
                          {link.lastUsedAt
                            ? ` · Dibuka ${formatIdDateTimeShort(link.lastUsedAt)}`
                            : " · Belum dibuka"}
                        </span>
                        {(() => {
                          const handoffState = deriveShareLinkHandoffState(
                            link.submittedAt,
                            link.lastUsedAt
                          );
                          if (handoffState === "none" || !link.submittedAt) return null;
                          const isUpdated = handoffState === "updated_after_submit";
                          return (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${
                                  isUpdated
                                    ? "text-[var(--status-warning)]"
                                    : "text-[var(--status-success)]"
                                }`}
                              >
                                <Check size={12} aria-hidden="true" />
                                {isUpdated
                                  ? `Diperbarui setelah diserahkan (${formatIdDateTimeShort(link.lastUsedAt ?? link.submittedAt)})`
                                  : `Klien selesai mengisi (${formatIdDateTimeShort(link.submittedAt)})`}
                              </span>
                            </>
                          );
                        })()}
                      </span>
                      {link.active ? (
                        <button
                          type="button"
                          disabled={revokingLinkId === link.id}
                          onClick={() => onRevokeLink(link)}
                          className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-1 text-xs font-medium text-[var(--status-error)] hover:underline disabled:opacity-50"
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          {revokingLinkId === link.id ? "Mencabut..." : "Cabut"}
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {hasPhotoBooth ? (
        <PhotoboothQrModal
          open={qrModalOpen}
          onClose={() => setQrModalOpen(false)}
          invitationSlug={inv.slug}
          coupleNames={inv.preview?.coupleLabel || inv.title}
          displayDate={eventDateLabel ?? undefined}
          templateId={inv.preview?.templateId}
          templateVersion={inv.preview?.templateVersion}
          invitationStatus={inv.status}
        />
      ) : null}
    </div>
  );
}

