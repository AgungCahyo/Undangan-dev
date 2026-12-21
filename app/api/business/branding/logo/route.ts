import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  detectImageMimeFromBytes,
  extensionForImageMime,
} from "@/src/lib/validation/media";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { extractManagedBrandingPath } from "@/src/modules/whitelabel/domain-helpers";

export const dynamic = "force-dynamic";

const BUCKET = "invitation-media";
const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

const LOGO_UPLOAD_RATE_RULE = {
  bucket: "business-logo-upload",
  limit: 15,
  windowMs: 10 * 60 * 1000,
};

function publicBrandingUrl(storagePath: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  return `${base}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}

async function resolveOwnerWorkspace(
  auth: NonNullable<Awaited<ReturnType<typeof requireUser>>["ctx"]>,
  requestedWorkspaceId: string | null
): Promise<{ ok: true; workspaceId: string } | { ok: false; status: number; error: string }> {
  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok) return { ok: false, status: wsRes.status, error: wsRes.error };

  const targetWsId =
    requestedWorkspaceId && UUID_RE.test(requestedWorkspaceId)
      ? wsRes.data.find((w) => w.id === requestedWorkspaceId)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) {
    return { ok: false, status: 403, error: "Workspace aktif tidak ditemukan." };
  }

  const { data: mem, error: memErr } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", targetWsId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (memErr || !mem || mem.role !== "owner") {
    return { ok: false, status: 403, error: "Hanya pemilik akun bisnis yang dapat mengubah logo." };
  }

  return { ok: true, workspaceId: targetWsId };
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const limited = enforceRateLimit(req, LOGO_UPLOAD_RATE_RULE, auth.ctx.user.id);
  if (limited) return limited;

  const form = await req.formData().catch(() => null);
  if (!form) return fail("Payload unggahan logo tidak valid.", 400);

  const requestedWsId = typeof form.get("workspaceId") === "string" ? String(form.get("workspaceId")) : null;
  const owner = await resolveOwnerWorkspace(auth.ctx, requestedWsId);
  if (!owner.ok) return fail(owner.error, owner.status);

  const file = form.get("file");
  if (!(file instanceof File)) {
    return fail("Pilih berkas gambar logo terlebih dahulu.", 400);
  }
  if (file.size <= 0 || file.size > MAX_LOGO_BYTES) {
    return fail("Ukuran logo maksimal 2 MB.", 400);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(bytes);
  if (!detectedMime) {
    return fail("Format logo harus PNG, JPG, atau WebP yang valid.", 400);
  }

  const db = serviceClient();
  if (!db) {
    return fail("Konfigurasi penyimpanan server belum tersedia.", 503);
  }

  const { data: wsRow, error: wsErr } = await db
    .from("workspaces")
    .select("id, status, branding")
    .eq("id", owner.workspaceId)
    .maybeSingle();

  if (wsErr || !wsRow || wsRow.status === "suspended") {
    return fail("Workspace tidak aktif atau tidak ditemukan.", 403);
  }

  const ext = extensionForImageMime(detectedMime);
  const storagePath = `tenants/${owner.workspaceId}/branding/logo-${randomUUID()}.${ext}`;
  const logoUrl = publicBrandingUrl(storagePath);
  if (!logoUrl) {
    return fail("Konfigurasi URL penyimpanan publik belum tersedia.", 503);
  }

  const { error: uploadErr } = await db.storage
    .from(BUCKET)
    .upload(storagePath, bytes, {
      contentType: detectedMime,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadErr) {
    return fail("Gagal mengunggah logo ke penyimpanan.", 500);
  }

  const currentBranding =
    wsRow.branding && typeof wsRow.branding === "object"
      ? (wsRow.branding as Record<string, unknown>)
      : {};
  const previousLogoUrl = typeof currentBranding.logoUrl === "string" ? currentBranding.logoUrl : "";

  const nextBranding = { ...currentBranding, logoUrl };
  const { error: updateErr } = await db
    .from("workspaces")
    .update({ branding: nextBranding, updated_at: new Date().toISOString() })
    .eq("id", owner.workspaceId);

  if (updateErr) {
    await db.storage.from(BUCKET).remove([storagePath]).catch(() => undefined);
    return fail("Gagal menyimpan URL logo ke profil merek.", 500);
  }

  const oldManagedPath = extractManagedBrandingPath(previousLogoUrl, owner.workspaceId);
  if (oldManagedPath && oldManagedPath !== storagePath) {
    await db.storage.from(BUCKET).remove([oldManagedPath]).catch(() => undefined);
  }

  return NextResponse.json(
    { ok: true, logoUrl },
    { status: 201, headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const limited = enforceRateLimit(req, LOGO_UPLOAD_RATE_RULE, auth.ctx.user.id);
  if (limited) return limited;

  const requestedWsId = new URL(req.url).searchParams.get("workspaceId");
  const owner = await resolveOwnerWorkspace(auth.ctx, requestedWsId);
  if (!owner.ok) return fail(owner.error, owner.status);

  const db = serviceClient();
  if (!db) {
    return fail("Konfigurasi penyimpanan server belum tersedia.", 503);
  }

  const { data: wsRow, error: wsErr } = await db
    .from("workspaces")
    .select("id, status, branding")
    .eq("id", owner.workspaceId)
    .maybeSingle();

  if (wsErr || !wsRow || wsRow.status === "suspended") {
    return fail("Workspace tidak aktif atau tidak ditemukan.", 403);
  }

  const currentBranding =
    wsRow.branding && typeof wsRow.branding === "object"
      ? { ...(wsRow.branding as Record<string, unknown>) }
      : {};
  const previousLogoUrl = typeof currentBranding.logoUrl === "string" ? currentBranding.logoUrl : "";
  delete currentBranding.logoUrl;

  const { error: updateErr } = await db
    .from("workspaces")
    .update({ branding: currentBranding, updated_at: new Date().toISOString() })
    .eq("id", owner.workspaceId);

  if (updateErr) {
    return fail("Gagal menghapus logo dari profil merek.", 500);
  }

  const oldManagedPath = extractManagedBrandingPath(previousLogoUrl, owner.workspaceId);
  if (oldManagedPath) {
    await db.storage.from(BUCKET).remove([oldManagedPath]).catch(() => undefined);
  }

  return NextResponse.json(
    { ok: true, logoUrl: "" },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
