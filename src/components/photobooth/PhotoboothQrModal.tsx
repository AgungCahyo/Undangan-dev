"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, Printer, QrCode, RotateCcw } from "lucide-react";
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
  generateQrPngBlob,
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
  const [busyAction, setBusyAction] = useState<"png" | "qr-png" | "print" | null>(null);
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

  const handleDownloadQrOnlyPng = async () => {
    setBusyAction("qr-png");
    try {
      const blob = await generateQrPngBlob(publicUrl, {
        darkColor: qrPalette.qrDarkColor,
        lightColor: qrPalette.qrLightColor,
        margin: 2,
        width: 1200,
      });
      downloadBlob(blob, buildQrFilename(invitationSlug, format, "png", "qr-polos"));
      toast.success("QR polos beresolusi tinggi (PNG) berhasil diunduh.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunduh QR polos PNG.");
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
      description="Desain otomatis menggunakan artwork asli template undangan Anda. Unduh PNG resolusi tinggi untuk cetak langsung atau QR polos PNG untuk kebutuhan desain percetakan."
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
          <div className="rounded-[20px] border border-[#dcc8ad] bg-[#f4ebdc] p-3.5 sm:p-4 flex flex-col items-center gap-2.5">
            <div
              className={`relative w-full overflow-hidden rounded-[14px] shadow-sm border border-[#cbb495] bg-[#fffdf9] ${
                format === "poster-a5" ? "max-w-[260px] sm:max-w-[280px]" : "max-w-[280px]"
              }`}
            >
              <canvas
                ref={canvasRef}
                className="block w-full h-auto"
                aria-label={`Pratinjau kartu QR PhotoBooth tema ${theme.themeName}`}
              />
              {rendering ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                  <span className="rounded-full bg-[#fffdf9]/95 border border-[#d8c6ae] px-3.5 py-1.5 font-body text-xs font-medium text-[#1e1512] shadow-sm">
                    Menyesuaikan desain...
                  </span>
                </div>
              ) : null}
            </div>
            <p className="font-body text-xs text-[#6c5b50] text-center tabular-nums">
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
              <p className="font-body text-xs font-semibold text-[#1e1512]">
                Ukuran Cetak
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.values(QR_CARD_FORMATS)).map((item) => {
                  const active = format === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFormat(item.id)}
                      className={`min-h-[44px] rounded-[14px] border px-3 py-2 text-left transition-all ${
                        active
                          ? "border-[#5c1f24] bg-[#5c1f24] text-[#fdf8f1] shadow-[0_6px_14px_-8px_rgba(92,31,36,0.55)]"
                          : "border-[#d8c6ae] bg-[#fffdf9] text-[#1e1512] hover:bg-[#f2e8d7]"
                      }`}
                    >
                      <span className="block font-body text-xs font-semibold leading-tight">
                        {item.shortLabel}
                      </span>
                      <span
                        className={`block font-body text-xs mt-0.5 tabular-nums ${
                          active ? "text-[#f2dec5]" : "text-[#6c5b50]"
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
                <p className="font-body text-xs font-semibold text-[#1e1512]">
                  Teks Kartu
                </p>
                {hasCustomText ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHeadline(DEFAULT_QR_HEADLINE);
                      setInstruction(DEFAULT_QR_INSTRUCTION);
                    }}
                    className="inline-flex items-center gap-1 font-body text-xs font-semibold text-[#7a4f1b] hover:underline"
                  >
                    <RotateCcw size={11} />
                    Reset default
                  </button>
                ) : null}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="pb-qr-headline"
                  className="block font-body text-xs text-[#4a3d35]"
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
                  className="ws-input"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="pb-qr-instruction"
                  className="block font-body text-xs text-[#4a3d35]"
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
                  className="ws-input !min-h-[68px] resize-none"
                />
              </div>
            </div>

            <div className="rounded-[14px] border border-[#dcc8ad] bg-[#faf4ea] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-body text-xs text-[#6c5b50]">
                  Tujuan QR PhotoBooth
                </p>
                <p className="font-body text-xs font-medium text-[#1e1512] truncate">
                  {shortUrl}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="ws-btn-secondary !min-h-[38px] !px-3 !text-xs shrink-0"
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
                  onClick={() => void handleDownloadQrOnlyPng()}
                  disabled={busyAction !== null}
                  className="ws-btn-secondary min-h-[44px] inline-flex items-center justify-center gap-1.5 text-xs disabled:opacity-60"
                >
                  <QrCode size={14} />
                  {busyAction === "qr-png" ? "Membuat QR..." : "Unduh QR Polos (PNG)"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
