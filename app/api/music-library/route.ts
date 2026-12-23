import { NextResponse } from "next/server";
import { listPublishedMusicLibraryTracks } from "@/src/modules/music/supabase-music";

export const dynamic = "force-dynamic";

export async function GET() {
  const tracks = await listPublishedMusicLibraryTracks();
  return NextResponse.json(
    { tracks },
    {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
      },
    }
  );
}
