import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import {
  deleteAdminMusicTrack,
  getAdminMusicTrackById,
  updateAdminMusicTrack,
} from "@/src/modules/music/supabase-music";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const jsonPatchSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  artist: z.string().trim().min(1).max(120).optional(),
  description: z.string().max(600).optional(),
  categories: z.array(z.string().trim().min(1).max(32)).max(10).optional(),
  mood: z.string().max(120).optional(),
  language: z.string().max(60).optional(),
  durationSeconds: z.number().min(0).max(7200).optional(),
  status: z.enum(["draft", "published", "inactive"]).optional(),
  lyricsStatus: z.enum(["none", "draft", "published"]).optional(),
  lyricsLrc: z.string().max(60_000).optional(),
  lyricsLines: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        text: z.string().max(500),
        timeSec: z.number().nullable(),
      })
    )
    .max(500)
    .optional(),
  removeCover: z.boolean().optional(),
});

export async function GET(_req: Request, { params }: RouteContext) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const { id } = await params;
  const res = await getAdminMusicTrackById(id);
  if (!res.ok) return fail(res.error, res.status);

  return NextResponse.json(
    { track: res.data },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const { id } = await params;
  const contentType = req.headers.get("content-type")?.toLowerCase() ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    if (!form) return fail("Payload multipart/form-data tidak valid.", 400);

    const audioFile = form.get("audioFile");
    const coverFile = form.get("coverFile");
    const removeCover = form.get("removeCover") === "true";

    const audioBuffer =
      audioFile instanceof File && audioFile.size > 0
        ? Buffer.from(await audioFile.arrayBuffer())
        : null;
    const coverBuffer =
      coverFile instanceof File && coverFile.size > 0
        ? Buffer.from(await coverFile.arrayBuffer())
        : null;

    const rawDuration = form.get("durationSeconds");
    const durationSeconds =
      typeof rawDuration === "string" && rawDuration.trim() !== "" && Number.isFinite(Number(rawDuration))
        ? Number(rawDuration)
        : undefined;

    const categoriesRaw = form.get("categories");
    let categories: string[] | undefined;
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

    const rawStatus = form.get("status");
    const status =
      rawStatus === "draft" || rawStatus === "published" || rawStatus === "inactive"
        ? rawStatus
        : undefined;

    const updated = await updateAdminMusicTrack(id, {
      actorId: auth.ctx.user.id,
      title: typeof form.get("title") === "string" ? String(form.get("title")) : undefined,
      artist: typeof form.get("artist") === "string" ? String(form.get("artist")) : undefined,
      description:
        typeof form.get("description") === "string" ? String(form.get("description")) : undefined,
      categories,
      mood: typeof form.get("mood") === "string" ? String(form.get("mood")) : undefined,
      language: typeof form.get("language") === "string" ? String(form.get("language")) : undefined,
      durationSeconds,
      status,
      audioBuffer,
      coverBuffer,
      removeCover,
    });

    if (!updated.ok) return fail(updated.error, updated.status);
    return NextResponse.json({ track: updated.data });
  }

  const parsed = jsonPatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data pembaruan lagu tidak valid.", 400);
  }

  const updated = await updateAdminMusicTrack(id, {
    actorId: auth.ctx.user.id,
    ...parsed.data,
  });

  if (!updated.ok) return fail(updated.error, updated.status);
  return NextResponse.json({ track: updated.data });
}

export async function DELETE(_req: Request, { params }: RouteContext) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const { id } = await params;
  const res = await deleteAdminMusicTrack(auth.ctx.user.id, id);
  if (!res.ok) {
    return NextResponse.json(
      { error: res.error, ...(res.usageCount !== undefined ? { usageCount: res.usageCount } : {}) },
      { status: res.status }
    );
  }

  return NextResponse.json({ ok: true, deletedId: res.data.deletedId });
}
