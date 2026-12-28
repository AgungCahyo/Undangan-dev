"use client";

import { Suspense, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PhotoBoothModal } from "@/src/components/photobooth/PhotoBoothModal";
import {
  extractCoupleMonogram,
  resolvePhotoboothTheme,
} from "@/src/features/photobooth/presets/template-presets";
import {
  getSealBorderRadius,
  resolvePhotoboothModalChrome,
} from "@/src/features/photobooth/presets/modal-chrome";

function safeDecode(raw: string | null): string {
  if (!raw) return "";
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

/**
 * Direct photo booth entry — target of the on-site QR code.
 * Skips the invitation (opening, music, auto-scroll) and opens the camera
 * immediately. Closing the booth leads to the full invitation.
 *
 * Optional params:
 * - /booth?name=Budi or /booth?guest=Budi
 * - /booth?template=the-noir&version=1.0.0
 * - /booth?couple=Ayu%20%26%20Bima&date=12%20Desember%202026
 */
function BoothInner() {
  const router = useRouter();
  const params = useSearchParams();

  const guestName = safeDecode(params.get("name") ?? params.get("guest"));
  const templateId = safeDecode(params.get("template")) || undefined;
  const templateVersion =
    safeDecode(params.get("version") ?? params.get("v")) || undefined;
  const coupleNames = safeDecode(params.get("couple")) || undefined;
  const displayDate = safeDecode(params.get("date")) || undefined;

  const theme = useMemo(
    () => resolvePhotoboothTheme({ templateId, templateVersion }),
    [templateId, templateVersion]
  );
  const chrome = useMemo(() => resolvePhotoboothModalChrome(theme), [theme]);
  const monogram = useMemo(
    () => extractCoupleMonogram(coupleNames ?? "KalaNikah Moments"),
    [coupleNames]
  );

  return (
    <div
      data-testid="standalone-booth-canvas"
      data-template-id={theme.templateId}
      data-composition-id={chrome.compositionId}
      className="flex min-h-[100dvh] w-full flex-col items-center justify-center p-6 text-center"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
      }}
    >
      <div
        aria-hidden
        className="flex flex-col items-center gap-3 opacity-80"
      >
        <span
          className="flex h-12 w-12 items-center justify-center border text-xs font-semibold tracking-wider"
          style={{
            borderColor: theme.accentColor,
            backgroundColor: theme.accentSoftColor,
            color: theme.accentColor,
            borderRadius: getSealBorderRadius(chrome.sealShape),
            fontFamily: theme.headingFont,
          }}
        >
          {monogram}
        </span>
        <p
          className="text-[10px] font-medium uppercase tracking-[0.22em]"
          style={{ color: theme.accentColor }}
        >
          {chrome.eyebrowLabel}
        </p>
        <p
          className="text-lg font-medium"
          style={{ fontFamily: theme.headingFont }}
        >
          {coupleNames ?? "KalaNikah Photobooth Studio"}
        </p>
      </div>

      <PhotoBoothModal
        onClose={() => router.push("/")}
        guestName={guestName || "-"}
        coupleNames={coupleNames}
        displayDate={displayDate}
        templateId={templateId}
        templateVersion={templateVersion}
      />
    </div>
  );
}

export default function BoothPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-[100dvh] w-full"
          style={{ backgroundColor: "var(--bg-primary, #faf8f3)" }}
        />
      }
    >
      <BoothInner />
    </Suspense>
  );
}
