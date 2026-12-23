import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import {
  createAdminMusicTrack,
  listAdminMusicTracks,
} from "@/src/modules/music/supabase-music";
import type { MusicTrackStatus } from "@/src/modules/music/music-types";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  try {
    const result = await listAdminMusicTracks();
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return fail("Gagal memuat Music Library.", 500);
  }
}

export async function POST(req: Request) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const form = await req.formData().catch(() => null);
  if (!form) {
    return fail("Payload multipart/form-data tidak valid.", 400);
  }

  const audioFile = form.get("audioFile");
  if (!(audioFile instanceof File)) {
    return fail("Berkas audio wajib diunggah.", 400);
  }

  const coverFile = form.get("coverFile");
  const title = typeof form.get("title") === "string" ? String(form.get("title")) : "";
  const artist = typeof form.get("artist") === "string" ? String(form.get("artist")) : "";
  const description =
    typeof form.get("description") === "string" ? String(form.get("description")) : "";
  const mood = typeof form.get("mood") === "string" ? String(form.get("mood")) : "";
  const language =
    typeof form.get("language") === "string" ? String(form.get("language")) : "Indonesia";
  const rawDuration = Number(form.get("durationSeconds") ?? 0);
  const rawStatus = typeof form.get("status") === "string" ? String(form.get("status")) : "draft";
  const status: MusicTrackStatus =
    rawStatus === "published" || rawStatus === "inactive" ? rawStatus : "draft";
  const initialLyricsRaw =
    typeof form.get("initialLyrics") === "string" ? String(form.get("initialLyrics")) : "";

  const categoriesRaw = form.get("categories");
  let categories: string[] = [];
  if (typeof categoriesRaw === "string" && categoriesRaw.trim()) {
    try {
      const parsed = JSON.parse(categoriesRaw) as unknown;
      if (Array.isArray(parsed)) {
        categories = parsed.filter((c): c is string => typeof c === "string");
      }
    } catch {
      categories = categoriesRaw.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }

  const audioBuffer = Buffer.from(await audioFile.arrayBuffer());
  const coverBuffer =
    coverFile instanceof File && coverFile.size > 0
      ? Buffer.from(await coverFile.arrayBuffer())
      : null;

  const created = await createAdminMusicTrack({
    actorId: auth.ctx.user.id,
    title,
    artist,
    description,
    categories,
    mood,
    language,
    durationSeconds: Number.isFinite(rawDuration) ? rawDuration : 0,
    status,
    audioBuffer,
    coverBuffer,
    initialLyricsRaw,
  });

  if (!created.ok) {
    return fail(created.error, created.status);
  }

  return NextResponse.json({ track: created.data }, { status: 201 });
}
