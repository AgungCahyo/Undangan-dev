import { NextResponse } from "next/server";
import { fail, readJson, requireAffected } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isModerationStatus } from "@/src/types/moderation";
import { PHOTO_COLUMNS } from "@/src/types/photo";
import { UUID_RE } from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

const BUCKET = "photobooth";

type RouteContext = { params: Promise<{ id: string }> };

function publicStorageUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base) return "";
  return `${base}/storage/v1/object/public/${BUCKET}/${path}`;
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { data, error } = await auth.ctx.supabase
    .from("photobooth_photos")
    .select(PHOTO_COLUMNS)
    .eq("invitation_id", id)
    .order("created_at", { ascending: false });

  if (error) return fail("Gagal memuat galeri PhotoBooth.", 500);

  const photos = (data ?? []).map((p) => ({
    ...p,
    publicUrl: publicStorageUrl(p.storage_path as string),
  }));

  return NextResponse.json(
    { photos },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { photoId, status } = await readJson<{ photoId?: unknown; status?: unknown }>(req);
  if (typeof photoId !== "string" || !UUID_RE.test(photoId) || !isModerationStatus(status)) {
    return fail("Permintaan moderasi foto tidak valid.", 400);
  }

  const { data, error } = await auth.ctx.supabase
    .from("photobooth_photos")
    .update({ status })
    .eq("invitation_id", id)
    .eq("id", photoId)
    .select("id");

  if (error) return fail("Gagal memperbarui status foto.", 500);
  const notFound = requireAffected(data, "Foto tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { photoId } = await readJson<{ photoId?: unknown }>(req);
  if (typeof photoId !== "string" || !UUID_RE.test(photoId)) {
    return fail("ID foto tidak valid.", 400);
  }

  const { data, error } = await auth.ctx.supabase
    .from("photobooth_photos")
    .delete()
    .eq("invitation_id", id)
    .eq("id", photoId)
    .select("storage_path");

  if (error) return fail("Gagal menghapus foto.", 500);
  const notFound = requireAffected(data, "Foto tidak ditemukan.");
  if (notFound) return notFound;

  const storagePath = (data?.[0] as { storage_path?: string } | undefined)?.storage_path;
  if (storagePath) {
    // Tenant paths (`invitations/<id>/photos/...`) satisfy RLS storage delete;
    // legacy flat files use serviceClient fallback only after row ownership succeeded.
    if (storagePath.startsWith(`invitations/${id}/`)) {
      await auth.ctx.supabase.storage.from(BUCKET).remove([storagePath]).catch(() => undefined);
    } else {
      const adminDb = serviceClient();
      await adminDb?.storage.from(BUCKET).remove([storagePath]).catch(() => undefined);
    }
  }

  return NextResponse.json({ ok: true });
}
