"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, FileCode2, Printer, RotateCcw } from "lucide-react";
import { InlineFeedback, ModalDialog } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import { resolvePhotoboothTheme } from "@/src/features/photobooth/presets/template-presets";
import {
  DEFAULT_QR_HEADLINE,
  DEFAULT_QR_INSTRUCTION,
  QR_CARD_FORMATS,
  buildPhotoboothPublicUrl,
  buildQrFilename,
  canvasToPngBlob,
  downloadBlob,
  formatReadableBoothUrl,
  generateQrSvgMarkup,
  getQrCardDimensions,
  renderPhotoboothQrCardToCanvas,
  resolveQrPalette,
  type QrCardFormat,
} from "@/src/features/photobooth/utils/qr-card";

interface PhotoboothQrModalProps {
  open: boolean;
  onClose: () => void;
  invitationSlug: string;
  coupleNames?: string;
  displayDate?: string;
  templateId?: string;
  templateVersion?: string;
  invitationStatus?: string;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function PhotoboothQrModal({
  open,
  onClose,
  invitationSlug,
  coupleNames,
  displayDate,
  templateId,
  templateVersion,
  invitationStatus,
}: PhotoboothQrModalProps) {
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);

  const [format, setFormat] = useState<QrCardFormat>("poster-a5");
  const [headline, setHeadline] = useState(DEFAULT_QR_HEADLINE);
  const [instruction, setInstruction] = useState(DEFAULT_QR_INSTRUCTION);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"png" | "svg" | "print" | null>(null);
  const [copied, setCopied] = useState(false);

  const theme = useMemo(
    () => resolvePhotoboothTheme({ templateId, templateVersion }),
    [templateId, templateVersion]
  );
  const qrPalette = useMemo(() => resolveQrPalette(theme), [theme]);
  const formatMeta = useMemo(() => getQrCardDimensions(format), [format]);
  const publicUrl = useMemo(
    () => buildPhotoboothPublicUrl(invitationSlug),
    [invitationSlug]
  );
  const shortUrl = useMemo(() => formatReadableBoothUrl(publicUrl), [publicUrl]);
  const isPublished = !invitationStatus || invitationStatus === "published";

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      setRendering(true);
      setRenderError(null);
      void renderPhotoboothQrCardToCanvas(canvas, {
        invitationSlug,
        coupleNames,
        displayDate,
        templateId,
        templateVersion,
        format,
        headline,
        instruction,
      })
        .catch((err) => {
          if (cancelled) return;
          setRenderError(
            err instanceof Error ? err.message : "Gagal membuat pratinjau QR PhotoBooth."
          );
        })
        .finally(() => {
          if (!cancelled) setRendering(false);
        });
    }, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, invitationSlug, coupleNames, displayDate, templateId, templateVersion, format, headline, instruction]);

  useEffect(() => {
    return () => {
      if (printFrameRef.current && printFrameRef.current.parentNode) {
        printFrameRef.current.parentNode.removeChild(printFrameRef.current);
        printFrameRef.current = null;
      }
    };
  }, []);

  const ensureRenderedCanvas = useCallback(async (): Promise<HTMLCanvasElement> => {
    const canvas = canvasRef.current;
    if (!canvas) {
      throw new Error("Pratinjau QR belum siap.");
    }
    await renderPhotoboothQrCardToCanvas(canvas, {
      invitationSlug,
      coupleNames,
      displayDate,
      templateId,
      templateVersion,
      format,
      headline,
      instruction,
    });
    return canvas;
  }, [invitationSlug, coupleNames, displayDate, templateId, templateVersion, format, headline, instruction]);

  const handleDownloadPng = async () => {
    setBusyAction("png");
    try {
      const canvas = await ensureRenderedCanvas();
      const blob = await canvasToPngBlob(canvas);
      downloadBlob(blob, buildQrFilename(invitationSlug, format, "png"));
      toast.success(`QR PhotoBooth (${formatMeta.shortLabel}) berhasil diunduh.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunduh gambar QR.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadSvg = async () => {
    setBusyAction("svg");
    try {
      const svgMarkup = await generateQrSvgMarkup(publicUrl, {
        darkColor: qrPalette.qrDarkColor,
        lightColor: qrPalette.qrLightColor,
        margin: 2,
        width: 1024,
      });
      const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
      downloadBlob(blob, buildQrFilename(invitationSlug, format, "svg"));
      toast.success("File vektor QR (SVG) berhasil diunduh.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunduh file SVG.");
    } finally {
      setBusyAction(null);
    }
  };

  const handlePrint = async () => {
    setBusyAction("print");
    try {
      const canvas = await ensureRenderedCanvas();
      const dataUrl = canvas.toDataURL("image/png");

      if (printFrameRef.current?.parentNode) {
        printFrameRef.current.parentNode.removeChild(printFrameRef.current);
      }

      const iframe = document.createElement("iframe");
      iframe.setAttribute("aria-hidden", "true");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.style.opacity = "0";
      iframe.style.pointerEvents = "none";

      const titleText = escapeHtmlAttr(`QR PhotoBooth - ${coupleNames || invitationSlug}`);
      iframe.srcdoc = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${titleText}</title>
<style>
  @page { size: ${formatMeta.pageCssSize}; margin: 0; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
  }
  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
</style>
</head>
<body>
  <img src="${dataUrl}" alt="${titleText}" />
</body>
</html>`;

      printFrameRef.current = iframe;

      await new Promise<void>((resolve) => {
        iframe.onload = () => {
          window.setTimeout(() => {
            try {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
            } catch {
              toast.error("Cetak otomatis tidak tersedia di browser ini. Silakan unduh PNG lalu cetak.");
            }
            resolve();
          }, 150);
        };
        document.body.appendChild(iframe);
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyiapkan halaman cetak.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      toast.success("Link PhotoBooth berhasil disalin.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Tidak dapat menyalin link secara otomatis.");
    }
  };

  const hasCustomText =
    headline.trim() !== DEFAULT_QR_HEADLINE ||
    instruction.trim() !== DEFAULT_QR_INSTRUCTION;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="lg"
      eyebrow={`Tema: ${theme.themeName}`}
      title="QR Code PhotoBooth Siap Cetak"
      description="Desain otomatis mengikuti tampilan template undangan Anda. Unduh PNG resolusi tinggi untuk cetak langsung atau SVG untuk kebutuhan percetakan."
    >
      <div className="space-y-5">
        {!isPublished ? (
          <InlineFeedback
            kind="info"
            message="Undangan belum diterbitkan. Terbitkan undangan agar kode QR ini dapat dibuka oleh tamu saat dipindai."
          />
        ) : null}

        <div className="grid gap-5 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-start">
          {/* Live Preview */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 sm:p-4 flex flex-col items-center gap-2.5">
            <div
              className={`relative w-full overflow-hidden rounded-lg shadow-sm border border-[var(--border-subtle)] bg-white ${
                format === "poster-a5" ? "max-w-[260px] sm:max-w-[280px]" : "max-w-[280px]"
              }`}
            >
              <canvas
                ref={canvasRef}
                className="block w-full h-auto"
                aria-label={`Pratinjau kartu QR PhotoBooth tema ${theme.themeName}`}
              />
              {rendering ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/15 backdrop-blur-[1px]">
                  <span className="rounded-md bg-[var(--bg-primary)]/95 px-3 py-1.5 font-body text-xs font-medium text-[var(--text-primary)] shadow-sm">
                    Menyesuaikan desain...
                  </span>
                </div>
              ) : null}
            </div>
            <p className="font-body text-[11px] text-[var(--text-tertiary)] text-center tabular-nums">
              {formatMeta.label} · {formatMeta.width}×{formatMeta.height} px · {formatMeta.printSizeLabel}
            </p>
            {renderError ? (
              <p className="font-body text-xs text-[var(--status-error)] text-center">
                {renderError}
              </p>
            ) : null}
          </div>

          {/* Controls */}
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                Ukuran Cetak
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.values(QR_CARD_FORMATS)).map((item) => {
                  const active = format === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFormat(item.id)}
                      className={`min-h-[44px] rounded-lg border px-3 py-2 text-left transition-colors ${
                        active
                          ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--border)]"
                      }`}
                    >
                      <span className="block font-body text-xs font-semibold leading-tight">
                        {item.shortLabel}
                      </span>
                      <span
                        className={`block font-body text-[11px] mt-0.5 tabular-nums ${
                          active ? "opacity-80" : "text-[var(--text-tertiary)]"
                        }`}
                      >
                        {item.printSizeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                  Teks Kartu
                </p>
                {hasCustomText ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHeadline(DEFAULT_QR_HEADLINE);
                      setInstruction(DEFAULT_QR_INSTRUCTION);
                    }}
                    className="inline-flex items-center gap-1 font-body text-[11px] font-medium text-[var(--accent-text)] hover:underline"
                  >
                    <RotateCcw size={11} />
                    Reset default
                  </button>
                ) : null}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="pb-qr-headline"
                  className="block font-body text-[11px] text-[var(--text-secondary)]"
                >
                  Judul Utama
                </label>
                <input
                  id="pb-qr-headline"
                  type="text"
                  maxLength={40}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder={DEFAULT_QR_HEADLINE}
                  className="w-full min-h-[42px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-text)]/30"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="pb-qr-instruction"
                  className="block font-body text-[11px] text-[var(--text-secondary)]"
                >
                  Petunjuk untuk Tamu
                </label>
                <textarea
                  id="pb-qr-instruction"
                  rows={2}
                  maxLength={120}
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  placeholder={DEFAULT_QR_INSTRUCTION}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-text)]/30 resize-none"
                />
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                  Tujuan QR PhotoBooth
                </p>
                <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
                  {shortUrl}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="min-h-[36px] shrink-0 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border)]"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Tersalin" : "Salin"}
              </button>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                disabled={busyAction !== null || Boolean(renderError)}
                className="ws-btn-primary w-full min-h-[44px] inline-flex items-center justify-center gap-2 text-sm disabled:opacity-60"
              >
                <Download size={16} />
                {busyAction === "png" ? "Menyiapkan PNG..." : "Unduh PNG (Siap Cetak)"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handlePrint()}
                  disabled={busyAction !== null || Boolean(renderError)}
                  className="ws-btn-secondary min-h-[44px] inline-flex items-center justify-center gap-1.5 text-xs disabled:opacity-60"
                >
                  <Printer size={14} />
                  {busyAction === "print" ? "Menyiapkan..." : "Cetak Langsung"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadSvg()}
                  disabled={busyAction !== null}
                  className="ws-btn-secondary min-h-[44px] inline-flex items-center justify-center gap-1.5 text-xs disabled:opacity-60"
                >
                  <FileCode2 size={14} />
                  {busyAction === "svg" ? "Membuat SVG..." : "Unduh QR (SVG)"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
