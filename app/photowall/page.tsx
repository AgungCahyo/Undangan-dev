import type { Metadata } from "next";
import { PhotoWall } from "@/src/components/photobooth/PhotoWall";

export const metadata: Metadata = {
  title: "Photo Wall",
  robots: { index: false, follow: false },
};

export default async function PhotoWallPage({
  searchParams,
}: {
  searchParams: Promise<{
    template?: string;
    version?: string;
    v?: string;
    theme?: string;
    bride?: string;
    groom?: string;
    couple?: string;
    date?: string;
  }>;
}) {
  const params = await searchParams;
  const templateId = params.template?.trim() || undefined;
  const templateVersion = (params.version ?? params.v)?.trim() || undefined;
  const themeName = params.theme?.trim() || undefined;
  const displayDate = params.date?.trim() || undefined;

  let brideShortName = params.bride?.trim() || undefined;
  let groomShortName = params.groom?.trim() || undefined;
  if (!brideShortName && !groomShortName && params.couple?.trim()) {
    const parts = params.couple.split(/&|\bdan\b/i).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      brideShortName = parts[0];
      groomShortName = parts[1];
    } else if (parts.length === 1) {
      brideShortName = parts[0];
    }
  }

  return (
    <PhotoWall
      templateId={templateId}
      templateVersion={templateVersion}
      themeName={themeName}
      brideShortName={brideShortName}
      groomShortName={groomShortName}
      displayDate={displayDate}
    />
  );
}
