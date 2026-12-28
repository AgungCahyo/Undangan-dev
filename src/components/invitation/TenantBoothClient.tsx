"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { PhotoBoothModal } from "@/src/components/photobooth/PhotoBoothModal";
import {
  extractCoupleMonogram,
  resolvePhotoboothTheme,
} from "@/src/features/photobooth/presets/template-presets";
import {
  getSealBorderRadius,
  resolvePhotoboothModalChrome,
} from "@/src/features/photobooth/presets/modal-chrome";

interface TenantBoothClientProps {
  slug: string;
  invitationId?: string;
  guestName: string;
  coupleNames: string;
  displayDate: string;
  metaTitle: string;
  templateId?: string;
  templateVersion?: string;
}

export function TenantBoothClient({
  slug,
  invitationId,
  guestName,
  coupleNames,
  displayDate,
  metaTitle,
  templateId,
  templateVersion,
}: TenantBoothClientProps) {
  const router = useRouter();
  const theme = useMemo(
    () => resolvePhotoboothTheme({ templateId, templateVersion }),
    [templateId, templateVersion]
  );
  const chrome = useMemo(() => resolvePhotoboothModalChrome(theme), [theme]);
  const monogram = useMemo(
    () => extractCoupleMonogram(coupleNames),
    [coupleNames]
  );

  return (
    <div
      data-testid="tenant-booth-canvas"
      data-template-id={theme.templateId}
      data-composition-id={chrome.compositionId}
      className="flex min-h-[100dvh] w-full flex-col items-center justify-center p-6 text-center"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
      }}
    >
      <div aria-hidden className="flex flex-col items-center gap-3 opacity-80">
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
          {coupleNames}
        </p>
      </div>

      <PhotoBoothModal
        onClose={() => router.push(`/i/${encodeURIComponent(slug)}`)}
        guestName={guestName || "-"}
        coupleNames={coupleNames}
        displayDate={displayDate}
        metaTitle={metaTitle}
        invitationSlug={slug}
        invitationId={invitationId}
        templateId={templateId}
        templateVersion={templateVersion}
      />
    </div>
  );
}
