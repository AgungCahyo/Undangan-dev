"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Globe,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DOMAIN_KIND_LABELS,
  DOMAIN_STATUS_LABELS,
  isSafeBrandingLogoUrl,
  isValidHexColor,
  type DomainKind,
  type PartnerCatalogItem,
} from "@/src/modules/whitelabel/domain-helpers";
import type {
  WorkspaceDomainRow,
  WorkspaceWhiteLabelData,
} from "@/src/modules/whitelabel/supabase-whitelabel";
import { StatusText } from "@/src/components/ui/primitives";

interface WhiteLabelSettingsPanelProps {
  workspaceId: string;
  tenantType: "personal" | "reseller" | "whitelabel";
}

type SelectableDomainKind = Exclude<DomainKind, "platform">;

interface EditableCatalogRow {
  templateKey: PartnerCatalogItem["key"];
  defaultLabel: string;
  isEnabled: boolean;
  customLabel: string;
  customPriceText: string;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusTone(status: WorkspaceDomainRow["status"]): "success" | "warning" | "neutral" {
  if (status === "active") return "success";
  if (status === "pending_verification") return "warning";
  return "neutral";
}

export function WhiteLabelSettingsPanel({
  workspaceId,
  tenantType,
}: WhiteLabelSettingsPanelProps) {
  const [loading, setLoading] = useState(true);
  const [schemaReady, setSchemaReady] = useState(true);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [domains, setDomains] = useState<WorkspaceDomainRow[]>([]);

  // Domain registration state
  const [newHostname, setNewHostname] = useState("");
  const [newKind, setNewKind] = useState<SelectableDomainKind>("white_label");
  const [registering, setRegistering] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Branding state
  const [displayName, setDisplayName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [accentColor, setAccentColor] = useState("");
  const [hidePlatformBadge, setHidePlatformBadge] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [removingLogo, setRemovingLogo] = useState(false);

  // Catalog state
  const [catalogRows, setCatalogRows] = useState<EditableCatalogRow[]>([]);
  const [savingCatalog, setSavingCatalog] = useState(false);

  const isPersonal = tenantType === "personal";
  const canHideBadge = tenantType === "whitelabel";

  function applyLoadedData(payload: WorkspaceWhiteLabelData) {
    setSchemaReady(payload.schemaReady);
    setDomains(payload.domains);
    setDisplayName(payload.branding.displayName);
    setLogoUrl(payload.branding.logoUrl);
    setAccentColor(payload.branding.accentColor);
    setHidePlatformBadge(payload.branding.hidePlatformBadge);

    const settingByKey = new Map(payload.templateSettings.map((s) => [s.templateKey, s]));
    setCatalogRows(
      payload.catalogPreview.map((item) => {
        const raw = settingByKey.get(item.key);
        return {
          templateKey: item.key,
          defaultLabel: item.label,
          isEnabled: item.isEnabled,
          customLabel: raw?.customLabel ?? "",
          customPriceText:
            raw?.customPriceIdr === null || raw?.customPriceIdr === undefined
              ? ""
              : String(raw.customPriceIdr),
        };
      })
    );
  }

  async function loadSettings() {
    setLoading(true);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/business/domains?workspaceId=${encodeURIComponent(workspaceId)}`,
        { cache: "no-store" }
      );
      const json = (await res.json().catch(() => ({}))) as Partial<WorkspaceWhiteLabelData> & {
        error?: string;
      };
      if (!res.ok || !json.workspaceId) {
        setNotice({ tone: "error", text: json.error ?? "Gagal memuat pengaturan domain & merek." });
        return;
      }
      applyLoadedData(json as WorkspaceWhiteLabelData);
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const res = await fetch(
          `/api/business/domains?workspaceId=${encodeURIComponent(workspaceId)}`,
          { cache: "no-store" }
        );
        const json = (await res.json().catch(() => ({}))) as Partial<WorkspaceWhiteLabelData> & {
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !json.workspaceId) {
          setNotice({ tone: "error", text: json.error ?? "Gagal memuat pengaturan domain & merek." });
          return;
        }
        applyLoadedData(json as WorkspaceWhiteLabelData);
      } catch {
        if (active) {
          setNotice({ tone: "error", text: "Gagal terhubung ke server." });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitial();
    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setNotice({ tone: "error", text: "Gagal menyalin otomatis. Silakan salin teks secara manual." });
    }
  }

  async function handleRegisterDomain(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    const trimmed = newHostname.trim();
    if (trimmed.length < 3) {
      setNotice({ tone: "error", text: "Masukkan nama domain yang valid, misalnya undangan.brandanda.com." });
      return;
    }

    setRegistering(true);
    try {
      const res = await fetch("/api/business/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, hostname: trimmed, kind: newKind }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        domain?: WorkspaceDomainRow;
      };
      if (!res.ok || !json.domain) {
        setNotice({ tone: "error", text: json.error ?? "Gagal mendaftarkan domain." });
        return;
      }
      setDomains((prev) => [json.domain!, ...prev]);
      setNewHostname("");
      setNotice({
        tone: "ok",
        text: `Domain ${json.domain.hostname} ditambahkan. Pasang record DNS TXT di bawah untuk verifikasi kepemilikan.`,
      });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setRegistering(false);
    }
  }

  async function handleVerifyDomain(domainId: string) {
    setNotice(null);
    setVerifyingId(domainId);
    try {
      const res = await fetch("/api/business/domains", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, domainId }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        domain?: WorkspaceDomainRow;
      };
      if (!res.ok || !json.domain) {
        setNotice({ tone: "error", text: json.error ?? "Gagal memeriksa verifikasi DNS." });
        return;
      }
      setDomains((prev) => prev.map((d) => (d.id === domainId ? json.domain! : d)));
      if (json.domain.status === "active") {
        setNotice({
          tone: "ok",
          text: `Domain ${json.domain.hostname} berhasil diverifikasi dan sekarang aktif.`,
        });
      } else {
        setNotice({
          tone: "error",
          text: json.domain.failureReason ?? "Record DNS TXT belum cocok. Silakan coba lagi setelah propagasi.",
        });
      }
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setVerifyingId(null);
    }
  }

  async function handleDeleteDomain(domainId: string) {
    setNotice(null);
    setDeletingId(domainId);
    try {
      const res = await fetch("/api/business/domains", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, domainId }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setNotice({ tone: "error", text: json.error ?? "Gagal menghapus domain." });
        return;
      }
      setDomains((prev) => prev.filter((d) => d.id !== domainId));
      setConfirmDeleteId(null);
      setNotice({ tone: "ok", text: "Domain berhasil dihapus dari akun bisnis Anda." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSaveBranding(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (displayName.trim().length < 2) {
      setNotice({ tone: "error", text: "Nama merek minimal 2 karakter." });
      return;
    }
    if (!isSafeBrandingLogoUrl(logoUrl)) {
      setNotice({ tone: "error", text: "URL logo harus diawali http:// atau https://." });
      return;
    }
    if (!isValidHexColor(accentColor)) {
      setNotice({ tone: "error", text: "Warna aksen harus berformat hex 6 digit, misalnya #6F5E4F." });
      return;
    }

    setSavingBranding(true);
    try {
      const res = await fetch("/api/business/branding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          displayName: displayName.trim(),
          logoUrl: logoUrl.trim(),
          accentColor: accentColor.trim(),
          hidePlatformBadge: canHideBadge ? hidePlatformBadge : false,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        branding?: WorkspaceWhiteLabelData["branding"];
      };
      if (!res.ok || !json.branding) {
        setNotice({ tone: "error", text: json.error ?? "Gagal menyimpan identitas merek." });
        return;
      }
      setDisplayName(json.branding.displayName);
      setLogoUrl(json.branding.logoUrl);
      setAccentColor(json.branding.accentColor);
      setHidePlatformBadge(json.branding.hidePlatformBadge);
      setNotice({ tone: "ok", text: "Identitas merek berhasil diperbarui." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSavingBranding(false);
    }
  }

  async function handleLogoFileSelected(file: File | null) {
    if (!file) return;
    setNotice(null);
    if (file.size > 2 * 1024 * 1024) {
      setNotice({ tone: "error", text: "Ukuran logo maksimal 2 MB." });
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("workspaceId", workspaceId);
      formData.append("file", file);
      const res = await fetch("/api/business/branding/logo", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; logoUrl?: string };
      if (!res.ok || !json.logoUrl) {
        setNotice({ tone: "error", text: json.error ?? "Gagal mengunggah logo." });
        return;
      }
      setLogoUrl(json.logoUrl);
      setNotice({ tone: "ok", text: "Logo merek berhasil diunggah." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleRemoveLogo() {
    setNotice(null);
    setRemovingLogo(true);
    try {
      const res = await fetch(
        `/api/business/branding/logo?workspaceId=${encodeURIComponent(workspaceId)}`,
        { method: "DELETE" }
      );
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setNotice({ tone: "error", text: json.error ?? "Gagal menghapus logo." });
        return;
      }
      setLogoUrl("");
      setNotice({ tone: "ok", text: "Logo merek berhasil dihapus." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setRemovingLogo(false);
    }
  }

  function moveCatalogRow(index: number, delta: -1 | 1) {
    setCatalogRows((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function updateCatalogRow(index: number, patch: Partial<EditableCatalogRow>) {
    setCatalogRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  async function handleSaveCatalog(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (catalogRows.length === 0) return;

    const items = catalogRows.map((row, idx) => {
      const rawPrice = row.customPriceText.trim();
      const parsedPrice = rawPrice === "" ? null : Math.max(0, Math.round(Number(rawPrice)));
      return {
        templateKey: row.templateKey,
        isEnabled: row.isEnabled,
        displayOrder: idx,
        customLabel: row.customLabel.trim() || null,
        customPriceIdr: parsedPrice !== null && Number.isFinite(parsedPrice) ? parsedPrice : null,
      };
    });

    setSavingCatalog(true);
    try {
      const res = await fetch("/api/business/template-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, items }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setNotice({ tone: "error", text: json.error ?? "Gagal menyimpan pengaturan katalog." });
        return;
      }
      setNotice({ tone: "ok", text: "Katalog desain partner berhasil disimpan." });
    } catch {
      setNotice({ tone: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSavingCatalog(false);
    }
  }

  if (loading) {
    return (
      <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 font-body text-sm text-[var(--text-secondary)]">
        Memuat pengaturan domain &amp; branding...
      </div>
    );
  }

  const trimmedLogo = logoUrl.trim();
  const safeLogoPreview = trimmedLogo && isSafeBrandingLogoUrl(trimmedLogo) ? trimmedLogo : null;
  const safeAccentPreview = accentColor.trim() && isValidHexColor(accentColor) ? accentColor.trim() : "";

  return (
    <div className="space-y-8">
      {!schemaReady ? (
        <div className="border border-amber-300 bg-amber-50 p-5 font-body text-sm text-amber-900 space-y-1.5">
          <p className="font-medium">Skema domain white-label &amp; katalog partner belum aktif.</p>
          <p>
            Jalankan migrasi{" "}
            <code className="font-mono text-xs">028_whitelabel_domains_and_catalog.sql</code> di
            Supabase untuk mengaktifkan verifikasi domain kustom dan katalog desain partner.
          </p>
        </div>
      ) : null}

      {isPersonal ? (
        <div className="ws-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-body text-xs font-semibold text-[var(--accent-text)]">
              Khusus Akun Mitra
            </p>
            <p className="font-body text-sm text-[var(--text-primary)]">
              Aktifkan profil bisnis terlebih dahulu sebelum mendaftarkan domain kustom.
            </p>
          </div>
          <Link
            href="/business/onboarding"
            className="ws-btn-primary inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 px-5 min-h-[44px]"
          >
            Aktifkan Akun Mitra
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {notice ? (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 font-body text-sm flex items-center justify-between gap-3 ${
            notice.tone === "error"
              ? "border-red-300 bg-red-50 text-red-800"
              : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-body text-xs font-medium underline shrink-0"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {/* SECTION 1: Domain Kustom */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleRegisterDomain}
          className="lg:col-span-4 ws-card p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="font-body text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Tambah Domain Kustom
            </h2>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Gunakan domain atau subdomain usaha Anda sendiri. Verifikasi dilakukan melalui DNS TXT.
            </p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="wl-hostname"
              className="block font-body text-xs font-medium text-[var(--text-secondary)]"
            >
              Nama Domain *
            </label>
            <input
              id="wl-hostname"
              type="text"
              required
              maxLength={253}
              value={newHostname}
              onChange={(e) => setNewHostname(e.target.value)}
              placeholder="undangan.studiousaha.com"
              className="ws-input !text-base sm:!text-sm min-h-[44px]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="wl-kind"
              className="block font-body text-xs font-medium text-[var(--text-secondary)]"
            >
              Peruntukan Domain
            </label>
            <select
              id="wl-kind"
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as SelectableDomainKind)}
              className="ws-input !text-base sm:!text-sm min-h-[44px]"
            >
              <option value="white_label">{DOMAIN_KIND_LABELS.white_label}</option>
              <option value="reseller">{DOMAIN_KIND_LABELS.reseller}</option>
              <option value="custom">{DOMAIN_KIND_LABELS.custom}</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={registering || !schemaReady || isPersonal}
            className="ws-btn-primary w-full min-h-[44px] inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Globe size={14} aria-hidden="true" />
            {registering ? "Mendaftarkan..." : "Daftarkan Domain"}
          </button>
        </form>

        <div className="lg:col-span-8 ws-card overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <h2 className="font-body text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Domain Terdaftar ({domains.length})
            </h2>
            <button
              type="button"
              onClick={loadSettings}
              className="ws-btn-secondary inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs"
            >
              <RefreshCw size={12} aria-hidden="true" />
              Muat Ulang
            </button>
          </div>

          {domains.length === 0 ? (
            <p className="p-6 font-body text-sm text-[var(--text-secondary)]">
              Belum ada domain kustom terdaftar. Tambahkan domain pertama Anda untuk mengaktifkan
              katalog bermerek sendiri.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {domains.map((dom) => {
                const confirming = confirmDeleteId === dom.id;
                return (
                  <div key={dom.id} className="px-6 py-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="font-body text-base font-medium text-[var(--text-primary)] break-all">
                          {dom.hostname}
                        </p>
                        <p className="font-body text-xs text-[var(--text-secondary)]">
                          {DOMAIN_KIND_LABELS[dom.kind]}
                          {dom.verifiedAt
                            ? ` · Terverifikasi ${formatDateTime(dom.verifiedAt)}`
                            : dom.lastCheckedAt
                              ? ` · Terakhir dicek ${formatDateTime(dom.lastCheckedAt)}`
                              : ""}
                        </p>
                      </div>
                      <StatusText
                        tone={statusTone(dom.status)}
                        label={DOMAIN_STATUS_LABELS[dom.status]}
                        className="self-start sm:self-center shrink-0"
                      />
                    </div>

                    {dom.status !== "active" && dom.verificationRecordValue ? (
                      <div className="border border-[var(--border)] bg-[var(--bg-primary)] p-4 space-y-2.5">
                        <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                          Tambahkan record DNS TXT berikut di panel domain Anda:
                        </p>
                        <div className="space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <span className="font-body text-xs uppercase tracking-[0.1em] text-[var(--text-tertiary)] sm:w-20 shrink-0">
                              Host / Name
                            </span>
                            <code className="flex-1 min-w-0 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] break-all">
                              {dom.verificationRecordName}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopy(dom.verificationRecordName, `name-${dom.id}`)}
                              className="min-h-[44px] sm:min-h-[36px] border border-[var(--border)] px-3 py-1 font-body text-xs inline-flex items-center justify-center gap-1 shrink-0"
                            >
                              {copiedKey === `name-${dom.id}` ? <Check size={12} /> : <Copy size={12} />}
                              {copiedKey === `name-${dom.id}` ? "Disalin" : "Salin"}
                            </button>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <span className="font-body text-xs uppercase tracking-[0.1em] text-[var(--text-tertiary)] sm:w-20 shrink-0">
                              Nilai / Value
                            </span>
                            <code className="flex-1 min-w-0 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] break-all">
                              {dom.verificationRecordValue}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopy(dom.verificationRecordValue!, `val-${dom.id}`)}
                              className="min-h-[44px] sm:min-h-[36px] border border-[var(--border)] px-3 py-1 font-body text-xs inline-flex items-center justify-center gap-1 shrink-0"
                            >
                              {copiedKey === `val-${dom.id}` ? <Check size={12} /> : <Copy size={12} />}
                              {copiedKey === `val-${dom.id}` ? "Disalin" : "Salin"}
                            </button>
                          </div>
                        </div>
                        {dom.failureReason ? (
                          <p className="font-body text-xs text-red-700">{dom.failureReason}</p>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2.5">
                      {dom.status !== "active" ? (
                        <button
                          type="button"
                          disabled={verifyingId === dom.id}
                          onClick={() => handleVerifyDomain(dom.id)}
                          className="min-h-[44px] sm:min-h-[36px] border border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] px-3.5 py-1.5 font-body text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <RefreshCw
                            size={12}
                            className={verifyingId === dom.id ? "animate-spin" : ""}
                            aria-hidden="true"
                          />
                          {verifyingId === dom.id ? "Memeriksa DNS..." : "Verifikasi DNS"}
                        </button>
                      ) : (
                        <Link
                          href={`/tenant/${encodeURIComponent(dom.hostname)}`}
                          className="min-h-[44px] sm:min-h-[36px] border border-[var(--border)] px-3.5 py-1.5 font-body text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:bg-[var(--bg-primary)]"
                        >
                          <ExternalLink size={12} aria-hidden="true" />
                          Pratinjau Katalog Merek
                        </Link>
                      )}

                      {confirming ? (
                        <>
                          <span className="font-body text-xs text-red-700">Hapus domain ini?</span>
                          <button
                            type="button"
                            disabled={deletingId === dom.id}
                            onClick={() => handleDeleteDomain(dom.id)}
                            className="min-h-[44px] sm:min-h-[36px] border border-red-700 bg-red-700 text-white px-3 py-1 font-body text-xs"
                          >
                            {deletingId === dom.id ? "Menghapus..." : "Ya, Hapus"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[44px] sm:min-h-[36px] border border-[var(--border)] px-3 py-1 font-body text-xs text-[var(--text-secondary)]"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(dom.id)}
                          className="min-h-[44px] sm:min-h-[36px] px-2.5 inline-flex items-center gap-1 font-body text-xs text-red-700 hover:underline"
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Identitas Merek */}
      <form
        onSubmit={handleSaveBranding}
        className="ws-card p-6 sm:p-8 space-y-5"
      >
        <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="font-body text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Identitas Merek
          </h2>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Ditampilkan pada halaman katalog domain kustom dan metadata undangan yang dibuka melalui
            domain aktif Anda.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label
              htmlFor="wl-brand-name"
              className="block font-body text-xs text-[var(--text-secondary)]"
            >
              Nama Merek *
            </label>
            <input
              id="wl-brand-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Contoh: Studio Bahagia"
              className="w-full min-h-[44px] sm:min-h-[40px] border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body !text-base sm:!text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="wl-accent"
              className="block font-body text-xs text-[var(--text-secondary)]"
            >
              Warna Aksen (Hex 6 digit)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="wl-accent"
                type="text"
                maxLength={7}
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                placeholder="#6F5E4F"
                className="flex-1 min-h-[44px] sm:min-h-[40px] border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-mono !text-base sm:!text-sm text-[var(--text-primary)]"
              />
              {safeAccentPreview ? (
                <span
                  aria-label={`Pratinjau warna ${safeAccentPreview}`}
                  className="h-10 w-10 border border-[var(--border)] shrink-0"
                  style={{ backgroundColor: safeAccentPreview }}
                />
              ) : null}
            </div>
          </div>

          <div className="space-y-2.5 sm:col-span-2">
            <label
              htmlFor="wl-logo-url"
              className="block font-body text-xs text-[var(--text-secondary)]"
            >
              Logo Merek (PNG/JPG/WebP maks 2 MB, atau masukkan URL https://)
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="wl-logo-file"
                className={`min-h-[44px] sm:min-h-[40px] border border-[var(--border)] bg-[var(--bg-primary)] px-4 py-2 font-body text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--bg-elevated)] ${
                  uploadingLogo ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                <Upload size={13} aria-hidden="true" />
                {uploadingLogo ? "Mengunggah..." : "Unggah Logo"}
              </label>
              <input
                id="wl-logo-file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={uploadingLogo}
                onChange={(e) => {
                  const chosen = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  void handleLogoFileSelected(chosen);
                }}
              />
              {logoUrl ? (
                <button
                  type="button"
                  disabled={removingLogo}
                  onClick={() => void handleRemoveLogo()}
                  className="min-h-[44px] sm:min-h-[40px] px-3 font-body text-xs text-red-700 inline-flex items-center gap-1 hover:underline disabled:opacity-60"
                >
                  <Trash2 size={12} aria-hidden="true" />
                  {removingLogo ? "Menghapus..." : "Hapus Logo"}
                </button>
              ) : null}
            </div>
            <input
              id="wl-logo-url"
              type="url"
              maxLength={500}
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://cdn.studiousaha.com/logo.png"
              className="w-full min-h-[44px] sm:min-h-[40px] border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body !text-base sm:!text-sm text-[var(--text-primary)]"
            />
            {safeLogoPreview ? (
              <div className="pt-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={safeLogoPreview}
                  alt={`Logo ${displayName || "merek"}`}
                  className="max-h-12 w-auto object-contain border border-[var(--border-subtle)] bg-white p-1.5"
                />
              </div>
            ) : null}
          </div>
        </div>

        <label className="flex items-start gap-3 font-body text-sm text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={canHideBadge ? hidePlatformBadge : false}
            disabled={!canHideBadge}
            onChange={(e) => setHidePlatformBadge(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[var(--text-primary)] disabled:opacity-50"
          />
          <span className="space-y-0.5">
            <span className="block">Sembunyikan kredit platform di katalog merek sendiri</span>
            <span className="block text-xs text-[var(--text-secondary)]">
              {canHideBadge
                ? "Aktif untuk akun Merek & Domain Sendiri (White-Label)."
                : "Hanya tersedia untuk akun berstatus White-Label."}
            </span>
          </span>
        </label>

        <button
          type="submit"
          disabled={savingBranding}
          className="ws-btn-primary px-6 min-h-[44px] disabled:opacity-60"
        >
          {savingBranding ? "Menyimpan..." : "Simpan Identitas Merek"}
        </button>
      </form>

      {/* SECTION 3: Katalog Desain Partner */}
      <form
        onSubmit={handleSaveCatalog}
        className="ws-card overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-body text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Katalog Desain Partner
            </h2>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Pilih desain yang tampil di halaman katalog merek Anda, ubah urutannya, atau atur nama
              dan harga jual versi Anda.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingCatalog || !schemaReady}
            className="ws-btn-primary px-5 min-h-[44px] sm:min-h-[42px] shrink-0 disabled:opacity-60"
          >
            {savingCatalog ? "Menyimpan..." : "Simpan Katalog"}
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {catalogRows.map((row, idx) => (
            <div
              key={row.templateKey}
              className="px-6 py-4 grid lg:grid-cols-12 gap-3 lg:gap-4 items-center"
            >
              <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                <input
                  id={`tpl-enabled-${row.templateKey}`}
                  type="checkbox"
                  checked={row.isEnabled}
                  onChange={(e) => updateCatalogRow(idx, { isEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[var(--text-primary)] shrink-0"
                />
                <label
                  htmlFor={`tpl-enabled-${row.templateKey}`}
                  className="min-w-0 cursor-pointer"
                >
                  <span className="block font-body text-sm font-medium text-[var(--text-primary)] truncate">
                    {row.defaultLabel}
                  </span>
                  <span className="block font-mono text-xs text-[var(--text-tertiary)] truncate">
                    {row.templateKey}
                  </span>
                </label>
              </div>

              <div className="lg:col-span-3 space-y-1">
                <label className="block font-body text-xs text-[var(--text-secondary)] lg:sr-only">
                  Nama Kustom
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={row.customLabel}
                  onChange={(e) => updateCatalogRow(idx, { customLabel: e.target.value })}
                  placeholder={`Label: ${row.defaultLabel}`}
                  className="w-full min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-body !text-base sm:!text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="lg:col-span-3 space-y-1">
                <label className="block font-body text-xs text-[var(--text-secondary)] lg:sr-only">
                  Harga Jual (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500000000}
                  step={1000}
                  value={row.customPriceText}
                  onChange={(e) => updateCatalogRow(idx, { customPriceText: e.target.value })}
                  placeholder="Harga jual (opsional)"
                  className="w-full min-h-[44px] sm:min-h-[38px] border border-[var(--border)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-body !text-base sm:!text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="lg:col-span-2 flex items-center lg:justify-end gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveCatalogRow(idx, -1)}
                  aria-label={`Naikkan ${row.defaultLabel}`}
                  className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] border border-[var(--border)] inline-flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-40"
                >
                  <ArrowUp size={13} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === catalogRows.length - 1}
                  onClick={() => moveCatalogRow(idx, 1)}
                  aria-label={`Turunkan ${row.defaultLabel}`}
                  className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] border border-[var(--border)] inline-flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-40"
                >
                  <ArrowDown size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </form>
    </div>
  );
}
