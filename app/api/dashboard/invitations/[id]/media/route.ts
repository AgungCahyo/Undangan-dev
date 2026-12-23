import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { fail, readJson, requireAffected } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  CURATED_STUDIO_MEDIA,
  detectAudioMimeFromBytes,
  detectImageMimeFromBytes,
  extensionForAudioMime,
  extensionForImageMime,
  isAudioMime,
  MAX_AUDIO_BYTES,
  MAX_MEDIA_BYTES,
} from "@/src/lib/validation/media";
import { CURATED_MUSIC_LIBRARY } from "@/src/modules/invitations/music-library";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import { isApprovedResellerTenantType } from "@/src/server/reseller-auth";
import { resolveResellerEffectiveEntitlements } from "@/src/modules/reseller/point-helpers";

export const dynamic = "force-dynamic";

const BUCKET = "invitation-media";

const UPLOAD_RATE_RULE = {
  bucket: "dashboard-media-upload",
  limit: 40,
  windowMs: 60 * 60 * 1000,
};

type RouteContext = { params: Promise<{ id: string }> };

function publicMediaUrl(storagePath: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base) return "";
  return `${base}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { data, error } = await auth.ctx.supabase
    .from("invitation_assets")
    .select("id, storage_path, mime_type, byte_size, alt_text, created_at")
    .eq("invitation_id", id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return fail("Gagal memuat perpustakaan media.", 500);
  }

  const allAssets = (data ?? []).map((row) => ({
    id: row.id as string,
    storagePath: row.storage_path as string,
    mimeType: row.mime_type as string,
    byteSize: Number(row.byte_size ?? 0),
    altText: (row.alt_text as string) || "",
    createdAt: row.created_at as string,
    publicUrl: publicMediaUrl(row.storage_path as string),
  }));

  return NextResponse.json(
    {
      assets: allAssets.filter((a) => !isAudioMime(a.mimeType)),
      audioAssets: allAssets.filter((a) => isAudioMime(a.mimeType)),
      presets: CURATED_STUDIO_MEDIA,
      musicPresets: CURATED_MUSIC_LIBRARY,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, UPLOAD_RATE_RULE);
  if (limited) return limited;

  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const form = await req.formData().catch(() => null);
  if (!form) return fail("Payload multipart/form-data tidak valid.", 400);

  const file = form.get("file");
  const rawKind = form.get("kind");
  const rawAlt = form.get("altText");
  const altText =
    typeof rawAlt === "string" ? rawAlt.replace(/\s+/g, " ").trim().slice(0, 160) : "";

  if (!(file instanceof File)) {
    return fail("Berkas media wajib dilampirkan.", 400);
  }

  const wantsAudio = rawKind === "audio" || file.type.toLowerCase().startsWith("audio/");

  const { data: invRow, error: invErr } = await auth.ctx.supabase
    .from("invitations")
    .select("workspace_id, is_legacy_root")
    .eq("id", id)
    .maybeSingle();

  if (invErr) {
    console.error("[dashboard/media POST invitations]", {
      invitationId: id,
      code: invErr.code,
      message: invErr.message,
    });
    if (invErr.code === "42501" || /permission denied/i.test(invErr.message ?? "")) {
      return fail("Anda tidak memiliki izin mengunggah media untuk undangan ini.", 403);
    }
    return fail("Gagal memverifikasi kepemilikan undangan.", 500);
  }
  if (!invRow?.workspace_id) {
    return fail("Undangan tidak ditemukan.", 404);
  }

  const entRes = await getInvitationEntitlements(
    auth.ctx.supabase,
    id,
    String(invRow.workspace_id),
    {
      isLegacyRoot: Boolean(invRow.is_legacy_root),
    }
  );

  const maxAllowedBytes = wantsAudio ? MAX_AUDIO_BYTES : MAX_MEDIA_BYTES;
  if (file.size <= 0 || file.size > maxAllowedBytes) {
    return fail(
      wantsAudio
        ? "Ukuran berkas audio harus antara 1 byte hingga 10 MB."
        : "Ukuran gambar harus di antara 1 byte hingga 5 MB.",
      400
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let detectedMime: string | null = null;
  let storageFolder = "media";
  let ext = "";

  if (wantsAudio) {
    const audioMime = detectAudioMimeFromBytes(buffer);
    if (!audioMime) {
      return fail(
        "Format berkas audio harus berupa MP3, M4A, WAV, atau OGG yang valid.",
        400
      );
    }
    detectedMime = audioMime;
    storageFolder = "audio";
    ext = extensionForAudioMime(audioMime);
  } else {
    const imageMime = detectImageMimeFromBytes(buffer);
    if (!imageMime) {
      return fail(
        "Format berkas harus berupa gambar JPEG, PNG, atau WEBP yang valid.",
        400
      );
    }
    detectedMime = imageMime;
    storageFolder = "media";
    ext = extensionForImageMime(imageMime);
  }

  const tenantType = await getWorkspaceTenantType(auth.ctx.supabase, String(invRow.workspace_id));
  const isResellerTenant =
    isApprovedResellerTenantType(tenantType) && !Boolean(invRow.is_legacy_root);
  const effectiveEntitlements = isResellerTenant
    ? resolveResellerEffectiveEntitlements(entRes.effective)
    : entRes.effective;

  // Enforce per-invitation storage limit for both images and audio
  const { data: usageRows } = await auth.ctx.supabase
    .from("invitation_assets")
    .select("byte_size")
    .eq("invitation_id", id);
  const usedBytes = (usageRows ?? []).reduce((sum, r) => sum + Number(r.byte_size ?? 0), 0);
  const maxStorageMb = Math.max(1, effectiveEntitlements.maxStorageMb ?? 25);
  const quotaBytes = maxStorageMb * 1024 * 1024;
  if (usedBytes + buffer.length > quotaBytes) {
    return fail(
      `Batas penyimpanan media untuk undangan ini (${maxStorageMb} MB) sudah tercapai.`,
      403
    );
  }

  const storagePath = `invitations/${id}/${storageFolder}/${randomUUID()}.${ext}`;

  const { error: uploadErr } = await auth.ctx.supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, {
      contentType: detectedMime,
      upsert: false,
      cacheControl: "31536000",
    });

  if (uploadErr) {
    const msg = uploadErr.message?.toLowerCase() ?? "";
    console.error("[dashboard/media POST storage.upload]", {
      invitationId: id,
      storagePath,
      message: uploadErr.message,
    });
    if (msg.includes("bucket") && msg.includes("not found")) {
      return fail(
        "Bucket storage 'invitation-media' belum aktif. Jalankan migrasi 021 & 024 terlebih dahulu.",
        503
      );
    }
    if (msg.includes("mime") || msg.includes("type")) {
      return fail(
        "Tipe berkas audio belum diizinkan pada storage. Jalankan migrasi 024 terlebih dahulu.",
        503
      );
    }
    if (msg.includes("permission denied") || msg.includes("row-level security")) {
      return fail("Anda tidak memiliki izin mengunggah media ke undangan ini.", 403);
    }
    return fail(
      wantsAudio ? "Gagal mengunggah audio ke storage." : "Gagal mengunggah gambar ke storage.",
      500
    );
  }

  const { data: assetRow, error: assetErr } = await auth.ctx.supabase
    .from("invitation_assets")
    .insert({
      workspace_id: invRow.workspace_id,
      invitation_id: id,
      storage_path: storagePath,
      mime_type: detectedMime,
      byte_size: buffer.length,
      alt_text: altText || (wantsAudio ? file.name.replace(/\.[^.]+$/, "").slice(0, 120) : ""),
      created_by: auth.ctx.user.id,
    })
    .select("id, storage_path, mime_type, byte_size, alt_text, created_at")
    .single();

  if (assetErr || !assetRow) {
    console.error("[dashboard/media POST invitation_assets]", {
      invitationId: id,
      storagePath,
      code: assetErr?.code,
      message: assetErr?.message,
    });
    const { error: cleanupErr } = await auth.ctx.supabase.storage
      .from(BUCKET)
      .remove([storagePath]);
    if (cleanupErr) {
      console.warn("[dashboard/media POST cleanup]", {
        invitationId: id,
        storagePath,
        message: cleanupErr.message,
      });
    }
    return fail("Gagal mencatat metadata media.", 500);
  }

  return NextResponse.json(
    {
      asset: {
        id: assetRow.id as string,
        storagePath: assetRow.storage_path as string,
        mimeType: assetRow.mime_type as string,
        byteSize: Number(assetRow.byte_size ?? buffer.length),
        altText: (assetRow.alt_text as string) || "",
        createdAt: assetRow.created_at as string,
        publicUrl: publicMediaUrl(assetRow.storage_path as string),
      },
    },
    { status: 201 }
  );
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { assetId } = await readJson<{ assetId?: unknown }>(req);
  if (typeof assetId !== "string" || !UUID_RE.test(assetId)) {
    return fail("ID media tidak valid.", 400);
  }

  const { data, error } = await auth.ctx.supabase
    .from("invitation_assets")
    .delete()
    .eq("invitation_id", id)
    .eq("id", assetId)
    .select("storage_path");

  if (error) return fail("Gagal menghapus media.", 500);
  const notFound = requireAffected(data, "Media tidak ditemukan.");
  if (notFound) return notFound;

  const storagePath = (data?.[0] as { storage_path?: string } | undefined)?.storage_path;
  if (storagePath && storagePath.startsWith(`invitations/${id}/`)) {
    const { error: removeErr } = await auth.ctx.supabase.storage
      .from(BUCKET)
      .remove([storagePath]);
    if (removeErr) {
      console.warn("[dashboard/media DELETE storage.remove]", {
        invitationId: id,
        storagePath,
        message: removeErr.message,
      });
    }
  }

  return NextResponse.json({ ok: true });
}
