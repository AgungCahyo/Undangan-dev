import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { PHOTO_AUTO_APPROVE_KEY, readBoolSetting } from "@/src/server/app-settings";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
import { validatePhotoSubmissionPath } from "@/src/lib/validation/public-inputs";
import { PHOTO_COLUMNS } from "@/src/types/photo";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import {
  deriveResellerInvitationLifecycle,
  resolveResellerEffectiveEntitlements,
} from "@/src/modules/reseller/point-helpers";
import {
  evaluatePublicationLifecycle,
  isPublicationExpiryEnforced,
} from "@/src/modules/billing/publication-lifecycle";
import {
  MAX_PHOTOBOOTH_BYTES,
  MAX_PHOTOBOOTH_PHOTOS,
  MAX_PHOTOBOOTH_TOTAL_BYTES,
} from "@/src/lib/validation/media";

/**
 * Guest photo registration. Verifies the uploaded file actually exists in
 * Supabase Storage before recording metadata, enforces strict path rules
 * (supporting both legacy `{uuid}.jpg` and tenant-prefixed paths), and always
 * determines moderation status on the server.
 */
export const dynamic = "force-dynamic";

const BUCKET = "photobooth";
const COLUMNS = PHOTO_COLUMNS;
const SUBMIT_RATE_RULE = {
  bucket: "photobooth-submit",
  limit: 10,
  windowMs: 10 * 60 * 1000,
};

async function cleanupUploadedPhoto(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  storagePath: string
) {
  try {
    const { error } = await db.storage.from(BUCKET).remove([storagePath]);
    if (error) {
      console.warn("[photobooth/submit] Failed to clean up rejected storage object:", {
        storagePath,
        message: error.message,
      });
    }
  } catch (err) {
    console.warn("[photobooth/submit] Exception during rejected storage cleanup:", {
      storagePath,
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, SUBMIT_RATE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("SUPABASE_SERVICE_ROLE_KEY belum diset di server.", 500);

  const body = await readJson<{
    id?: unknown;
    guest_name?: unknown;
    storage_path?: unknown;
    invitationSlug?: unknown;
  }>(req);

  const pathCheck = validatePhotoSubmissionPath(body.id, body.storage_path);
  if (!pathCheck.ok) {
    return fail(pathCheck.error, 400);
  }

  const guest_name =
    typeof body.guest_name === "string"
      ? body.guest_name.replace(/\s+/g, " ").trim().slice(0, 60) || "Tamu"
      : "Tamu";

  // Verify the file actually exists in Storage before registering a DB row.
  const folder =
    pathCheck.kind === "tenant" ? `invitations/${pathCheck.invitationId}/photos` : "";
  const fileName = `${pathCheck.id}.jpg`;
  const { data: listed, error: listErr } = await db.storage
    .from(BUCKET)
    .list(folder, { search: fileName, limit: 10 });
  if (listErr) {
    console.warn("[photobooth/submit] Storage list check failed:", {
      folder,
      fileName,
      message: listErr.message,
    });
    return fail("Gagal memverifikasi file foto di penyimpanan. Silakan coba lagi.", 502);
  }
  const listedItem = listed?.find((item) => item.name === fileName);
  if (!listedItem) {
    return fail("File foto belum ditemukan di penyimpanan.", 400);
  }
  const rawMetaSize = (listedItem as { metadata?: { size?: unknown } }).metadata?.size;
  const parsedSize =
    typeof rawMetaSize === "number" && Number.isFinite(rawMetaSize) ? rawMetaSize : null;
  if (parsedSize !== null && parsedSize > MAX_PHOTOBOOTH_BYTES) {
    await cleanupUploadedPhoto(db, pathCheck.storagePath);
    return fail("Ukuran foto PhotoBooth maksimal 2 MB.", 413);
  }
  const fileBytes =
    parsedSize !== null && parsedSize > 0 ? Math.min(parsedSize, MAX_PHOTOBOOTH_BYTES) : null;

  // Admin can switch on auto-approve; any read problem falls back to manual review.
  const autoApprove = (await readBoolSetting(db, PHOTO_AUTO_APPROVE_KEY)).value;

  const rawSlug =
    readInvitationSlugParam(req) ||
    (typeof body.invitationSlug === "string" ? body.invitationSlug.trim() : "");

  const insertRow: Record<string, unknown> = {
    id: pathCheck.id,
    guest_name,
    storage_path: pathCheck.storagePath,
    consent: true,
    status: autoApprove ? "approved" : "pending",
  };
  if (pathCheck.kind === "tenant") {
    insertRow.invitation_id = pathCheck.invitationId;
  } else {
    const scope = await resolveInvitationScope(db, {
      slug: rawSlug || undefined,
      requirePublished: Boolean(rawSlug),
    });
    if (!scope.ok) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail(scope.error, scope.status);
    }
    if (scope.invitationId) insertRow.invitation_id = scope.invitationId;
  }

  const targetInvitationId = insertRow.invitation_id as string | undefined;
  if (targetInvitationId) {
    const { data: invRow, error: invErr } = await db
      .from("invitations")
      .select("id, workspace_id, status, is_legacy_root, expires_at, grace_ends_at")
      .eq("id", targetInvitationId)
      .maybeSingle();
    if (invErr) {
      console.error("[photobooth/submit] Failed to query target invitation:", {
        invitationId: targetInvitationId,
        code: invErr.code,
        message: invErr.message,
      });
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail("Gagal memverifikasi undangan tujuan.", 500);
    }
    if (!invRow || (!invRow.is_legacy_root && invRow.status !== "published")) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail("Undangan belum aktif atau tidak ditemukan.", 404);
    }

    const tenantType = await getWorkspaceTenantType(db, String(invRow.workspace_id));
    const isResellerTenant =
      (tenantType === "reseller" || tenantType === "whitelabel") && !invRow.is_legacy_root;

    if (isResellerTenant) {
      const life = deriveResellerInvitationLifecycle({
        status: String(invRow.status),
        isLegacyRoot: false,
        expiresAt: invRow.expires_at ? String(invRow.expires_at) : null,
      });
      if (!life.isPubliclyAccessible) {
        await cleanupUploadedPhoto(db, pathCheck.storagePath);
        return fail("Masa aktif undangan telah berakhir.", 403);
      }
    } else if (isPublicationExpiryEnforced()) {
      const life = evaluatePublicationLifecycle({
        status: String(invRow.status),
        isLegacyRoot: Boolean(invRow.is_legacy_root),
        expiresAt: invRow.expires_at ? String(invRow.expires_at) : null,
        graceEndsAt: invRow.grace_ends_at ? String(invRow.grace_ends_at) : null,
      });
      if (!life.isPubliclyAccessible) {
        await cleanupUploadedPhoto(db, pathCheck.storagePath);
        return fail("Masa aktif undangan telah berakhir.", 403);
      }
    }

    const entRes = await getInvitationEntitlements(
      db,
      String(invRow.id),
      String(invRow.workspace_id),
      { isLegacyRoot: Boolean(invRow.is_legacy_root) }
    );
    const effective = isResellerTenant
      ? resolveResellerEffectiveEntitlements(entRes.effective)
      : entRes.effective;
    if (!effective.photoBooth) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail("Add-on PhotoBooth belum aktif untuk undangan ini.", 403);
    }

    const maxPhotos = invRow.is_legacy_root
      ? 1000
      : (effective.maxPhotoBoothPhotos ?? MAX_PHOTOBOOTH_PHOTOS);
    const maxPhotoBytes = invRow.is_legacy_root
      ? 2000 * 1024 * 1024
      : typeof effective.maxPhotoBoothMb === "number"
        ? effective.maxPhotoBoothMb * 1024 * 1024
        : MAX_PHOTOBOOTH_TOTAL_BYTES;

    const { data: photoRows, count: existingPhotoCount } = await db
      .from("photobooth_photos")
      .select("byte_size", { count: "exact" })
      .eq("invitation_id", targetInvitationId);

    const rowCount = Array.isArray(photoRows) ? photoRows.length : 0;
    const resolvedPhotoCount =
      typeof existingPhotoCount === "number" ? existingPhotoCount : rowCount;
    if (
      (typeof existingPhotoCount === "number" && existingPhotoCount >= maxPhotos) ||
      resolvedPhotoCount >= maxPhotos
    ) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail(
        `Batas jumlah foto PhotoBooth untuk undangan ini (${maxPhotos} foto) telah tercapai.`,
        429
      );
    }

    const usedPhotoBytes = Array.isArray(photoRows)
      ? photoRows.reduce(
          (sum, row) => sum + Number((row as { byte_size?: unknown }).byte_size ?? 0),
          0
        )
      : 0;
    if (usedPhotoBytes + (fileBytes ?? 0) > maxPhotoBytes) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail(
        `Batas penyimpanan PhotoBooth untuk undangan ini (${Math.round(
          maxPhotoBytes / (1024 * 1024)
        )} MB) telah tercapai.`,
        429
      );
    }
  }

  if (fileBytes !== null) {
    insertRow.byte_size = fileBytes;
  }

  let { data, error } = await db
    .from("photobooth_photos")
    .insert(insertRow)
    .select(COLUMNS);

  if (error?.code === "42703" && "byte_size" in insertRow) {
    const fallbackRow = { ...insertRow };
    delete fallbackRow.byte_size;
    const retry = await db
      .from("photobooth_photos")
      .insert(fallbackRow)
      .select(COLUMNS);
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    if (error.code === "23505") {
      return fail("Foto sudah terdaftar.", 409);
    }
    console.error("[photobooth/submit] Failed to insert photobooth_photos row:", {
      invitationId: targetInvitationId ?? null,
      code: error.code,
      message: error.message,
    });
    await cleanupUploadedPhoto(db, pathCheck.storagePath);
    return fail("Foto gagal dicatat. Silakan coba lagi.", 500);
  }
  if (!data?.length) {
    await cleanupUploadedPhoto(db, pathCheck.storagePath);
    return fail("Foto gagal dicatat. Silakan coba lagi.", 500);
  }
  return NextResponse.json({ photo: data[0] });
}
