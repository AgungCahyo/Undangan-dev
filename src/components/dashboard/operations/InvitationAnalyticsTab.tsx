"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { InvitationAnalyticsPayload } from "@/app/api/dashboard/invitations/[id]/analytics/route";
import { getErrorMessage } from "@/src/lib/errors";
import { LoadingRows, SummaryStripSkeleton } from "@/src/components/ui/primitives";

interface InvitationAnalyticsTabProps {
  invitationId: string;
}

export function InvitationAnalyticsTab({ invitationId }: InvitationAnalyticsTabProps) {
  const [data, setData] = useState<InvitationAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/analytics`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as InvitationAnalyticsPayload & {
          error?: string;
        };
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat analitik undangan.");
        setData(json);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, "Gagal memuat analitik undangan."));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [invitationId, refreshTick]);

  const handleRefresh = () => {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <SummaryStripSkeleton cols={4} />
        <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <LoadingRows rows={3} />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div
        role="alert"
        className="border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] p-6 font-body text-sm text-[var(--status-error)]"
      >
        {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Ringkasan Data Nyata</p>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Dihitung langsung dari tamu, RSVP, ucapan, foto, dan rundown milik undangan ini.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="ws-btn-secondary min-h-[44px] sm:min-h-[38px] px-3.5 inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Muat Ulang
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 ws-card overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        <div className="p-5">
          <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Tamu Dibuka</p>
          <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
            {data.guests.opened}/{data.guests.total}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums mt-1">
            {data.guests.openRatePct}% rasio buka · {data.guests.totalViews} tayangan
          </p>
        </div>
        <div className="p-5">
          <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Konfirmasi Hadir</p>
          <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
            {data.rsvp.totalPax} pax
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums mt-1">
            {data.rsvp.attending} hadir · {data.rsvp.notAttending} berhalangan
          </p>
        </div>
        <div className="p-5">
          <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">Ucapan &amp; Doa</p>
          <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
            {data.wishes.total}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums mt-1">
            {data.wishes.approved} tampil · {data.wishes.hidden} tersembunyi · {data.wishes.pinned} disematkan
          </p>
        </div>
        <div className="p-5">
          <p className="font-body text-xs font-medium text-[var(--text-tertiary)]">PhotoBooth &amp; Rundown</p>
          <p className="font-body text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
            {data.photos.total} foto
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums mt-1">
            {data.photos.approved} tayang · {data.rundown.available ? `${data.rundown.total} agenda` : "rundown belum dimigrasi"}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="ws-card p-6 space-y-4">
          <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Sebaran Kategori Tamu</p>
          {data.guests.byCategory.length === 0 ? (
            <p className="font-body text-sm text-[var(--text-secondary)]">
              Belum ada data tamu pada undangan ini.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {data.guests.byCategory.map((item) => (
                <li
                  key={item.label}
                  className="py-2.5 flex items-center justify-between gap-4 font-body text-sm"
                >
                  <span className="text-[var(--text-primary)]">{item.label}</span>
                  <span className="tabular-nums text-[var(--text-secondary)]">
                    {item.count} tamu
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ws-card p-6 space-y-4">
          <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Sebaran Pihak Keluarga</p>
          <ul className="divide-y divide-[var(--border-subtle)] font-body text-sm">
            <li className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-[var(--text-primary)]">Pihak Pria</span>
              <span className="tabular-nums text-[var(--text-secondary)]">
                {data.guests.bySide.groom} tamu
              </span>
            </li>
            <li className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-[var(--text-primary)]">Pihak Wanita</span>
              <span className="tabular-nums text-[var(--text-secondary)]">
                {data.guests.bySide.bride} tamu
              </span>
            </li>
            <li className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-[var(--text-primary)]">Belum ditentukan</span>
              <span className="tabular-nums text-[var(--text-secondary)]">
                {data.guests.bySide.unspecified} tamu
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
