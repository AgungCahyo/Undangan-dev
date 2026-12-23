import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import {
  detectImageMimeFromBytes,
  extensionForImageMime,
  MAX_MEDIA_BYTES,
} from "@/src/lib/validation/media";
import { canUseEditLinkScope } from "@/src/modules/reseller/share-token";
import {
  applyUploadedMediaToDraftViaEditToken,
  resolveInvitationByEditToken,
  type ShareMediaSlot,
} from "@/src/modules/reseller/supabase-reseller";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import { isApprovedResellerTenantType } from "@/src/server/reseller-auth";
import { resolveResellerEffectiveEntitlements } from "@/src/modules/reseller/point-helpers";

export const dynamic = "force-dynamic";

const BUCKET = "invitation-media";
const ALLOWED_SLOTS = new Set<ShareMediaSlot>(["cover", "bride", "groom", "gallery"]);

const UPLOAD_RATE_RULE = {
  bucket: "share-edit-media-upload",
  limit: 20,
  windowMs: 10 * 60 * 1000,
};

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

function publicMediaUrl(storagePath: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  return `${base}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}

type RouteContext = { params: Promise<{ token: string }> };

export async function POST(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, UPLOAD_RATE_RULE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "media")) {
    return fail("Tautan ini tidak memiliki izin untuk mengunggah foto.", 403);
  }

  const form = await req.formData().catch(() => null);
  if (!form) return fail("Payload unggahan foto tidak valid.", 400);

  const rawSlot = typeof form.get("slot") === "string" ? String(form.get("slot")).trim() : "";
  if (!ALLOWED_SLOTS.has(rawSlot as ShareMediaSlot)) {
    return fail("Tujuan foto tidak valid.", 400);
  }
  const slot = rawSlot as ShareMediaSlot;

  const file = form.get("file");
  if (!(file instanceof File)) {
    return fail("Pilih berkas foto terlebih dahulu.", 400);
  }
  if (file.size <= 0 || file.size > MAX_MEDIA_BYTES) {
    return fail("Ukuran foto maksimal 5 MB.", 400);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(bytes);
  if (!detectedMime) {
    return fail("Format foto harus JPG, PNG, atau WebP yang valid.", 400);
  }

  const db = serviceClient();
  if (!db) {
    return fail("Konfigurasi penyimpanan server belum tersedia.", 503);
  }

  const [{ data: invRow }, entRes, tenantType] = await Promise.all([
    db
      .from("invitations")
      .select("is_legacy_root")
      .eq("id", resolved.data.invitationId)
      .maybeSingle(),
    getInvitationEntitlements(
      db,
      resolved.data.invitationId,
      resolved.data.workspaceId
    ),
    getWorkspaceTenantType(db, resolved.data.workspaceId),
  ]);
  const isLegacyRoot = Boolean(invRow?.is_legacy_root);
  const resolvedEnt = isLegacyRoot
    ? (
        await getInvitationEntitlements(
          db,
          resolved.data.invitationId,
          resolved.data.workspaceId,
          { isLegacyRoot: true }
        )
      ).effective
    : entRes.effective;
  const effectiveEntitlements =
    !isLegacyRoot && isApprovedResellerTenantType(tenantType)
      ? resolveResellerEffectiveEntitlements(resolvedEnt)
      : resolvedEnt;

  const { data: usageRows } = await db
    .from("invitation_assets")
    .select("byte_size")
    .eq("invitation_id", resolved.data.invitationId);
  const usedBytes = (usageRows ?? []).reduce(
    (sum, r) => sum + Number((r as { byte_size?: unknown }).byte_size ?? 0),
    0
  );
  const maxStorageMb = Math.max(1, effectiveEntitlements.maxStorageMb ?? 25);
  const quotaBytes = maxStorageMb * 1024 * 1024;
  if (usedBytes + bytes.byteLength > quotaBytes) {
    return fail(
      `Batas penyimpanan media untuk undangan ini (${maxStorageMb} MB) sudah tercapai.`,
      403
    );
  }

  const ext = extensionForImageMime(detectedMime);
  const storagePath = `invitations/${resolved.data.invitationId}/share-${randomUUID()}.${ext}`;
  const publicUrl = publicMediaUrl(storagePath);
  if (!publicUrl) {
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
    console.error("[share/edit/media] Storage upload failed:", {
      invitationId: resolved.data.invitationId,
      storagePath,
      message: uploadErr.message,
    });
    return fail("Gagal mengunggah foto ke penyimpanan.", 500);
  }

  const altText =
    typeof form.get("altText") === "string"
      ? String(form.get("altText")).replace(/\s+/g, " ").trim().slice(0, 120)
      : `Foto ${slot}`;

  const { data: assetRow, error: assetErr } = await db
    .from("invitation_assets")
    .insert({
      workspace_id: resolved.data.workspaceId,
      invitation_id: resolved.data.invitationId,
      storage_path: storagePath,
      mime_type: detectedMime,
      byte_size: bytes.byteLength,
      alt_text: altText,
      created_by: null,
    })
    .select("id")
    .single();

  if (assetErr || !assetRow) {
    console.error("[share/edit/media] Failed to record invitation_assets metadata:", {
      invitationId: resolved.data.invitationId,
      storagePath,
      code: assetErr?.code,
      message: assetErr?.message,
    });
    const { error: cleanupErr } = await db.storage.from(BUCKET).remove([storagePath]);
    if (cleanupErr) {
      console.warn("[share/edit/media] Failed to remove orphaned storage file:", {
        storagePath,
        message: cleanupErr.message,
      });
    }
    return fail("Gagal menyimpan metadata foto.", 500);
  }

  const applied = await applyUploadedMediaToDraftViaEditToken(token, {
    slot,
    publicUrl,
    altText,
  });

  if (!applied.ok) {
    await db
      .from("invitation_assets")
      .delete()
      .eq("id", assetRow.id)
      .then(undefined, () => undefined);
    const { error: cleanupErr } = await db.storage.from(BUCKET).remove([storagePath]);
    if (cleanupErr) {
      console.warn("[share/edit/media] Failed to remove orphaned storage file:", {
        storagePath,
        message: cleanupErr.message,
      });
    }
    return fail(applied.error, applied.status);
  }

  return NextResponse.json(
    { ok: true, ...applied.data },
    { status: 201, headers: NO_INDEX_HEADERS }
  );
}
