import { NextResponse } from "next/server";
import { getPublishedTrackLyricsLrc } from "@/src/modules/music/supabase-music";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  const resolved = await getPublishedTrackLyricsLrc(id);
  if (!resolved) {
    return NextResponse.json(
      { error: "Lirik tidak tersedia atau belum diterbitkan." },
      { status: 404 }
    );
  }

  return new NextResponse(resolved.lrc, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=120, stale-while-revalidate=300",
    },
  });
}
