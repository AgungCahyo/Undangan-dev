import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  isApprovedResellerTenantType,
  requireApprovedResellerWorkspace,
} from "@/src/server/reseller-auth";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import {
  getResellerPointSnapshot,
  listResellerAddonConfigs,
  purchaseResellerInvitationAddon,
} from "@/src/modules/reseller/points";

export const dynamic = "force-dynamic";

const ADDON_PURCHASE_RATE = {
  bucket: "reseller-addon-purchase",
  limit: 20,
  windowMs: 60 * 60 * 1000,
};

const purchaseAddonSchema = z.object({
  workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid.").optional(),
  invitationId: z.string().regex(UUID_RE, "ID undangan tidak valid."),
  addonCode: z.enum(["photobooth", "photowall", "photobooth_bundle"]),
  clientRequestId: z
    .string()
    .trim()
    .min(6, "Kunci idempotensi tidak valid.")
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, "Format kunci idempotensi tidak valid."),
});

function selectResellerWorkspaceId(
  workspaces: Array<{ id: string; role: string; tenantType?: string }>,
  requestedId: string | null | undefined,
  allowedRoles?: readonly string[]
): string | undefined {
  if (requestedId && UUID_RE.test(requestedId)) {
    const match = workspaces.find((w) => w.id === requestedId);
    if (!match) return undefined;
    if (allowedRoles && !allowedRoles.includes(match.role)) return undefined;
    return match.id;
  }

  const preferred = workspaces.find(
    (w) =>
      isApprovedResellerTenantType(w.tenantType ?? "personal") &&
      (!allowedRoles || allowedRoles.includes(w.role))
  );
  if (preferred) return preferred.id;

  return workspaces.find((w) => !allowedRoles || allowedRoles.includes(w.role))?.id;
}

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const sp = new URL(req.url).searchParams;
  const targetWsId = selectResellerWorkspaceId(wsRes.data, sp.get("workspaceId"));
  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const access = await requireApprovedResellerWorkspace(auth.ctx, targetWsId, {
    allowedRoles: ["owner", "editor", "viewer"],
    requireActive: false,
  });
  if (!access.ok) return fail(access.error, access.status);

  const invitationId = sp.get("invitationId");
  const validInvId = invitationId && UUID_RE.test(invitationId) ? invitationId : null;

  const [addonsRes, snapRes, entRes] = await Promise.all([
    listResellerAddonConfigs({ includeInactive: false }),
    getResellerPointSnapshot(auth.ctx, targetWsId, 10),
    validInvId
      ? getInvitationEntitlements(auth.ctx.supabase, validInvId, targetWsId)
      : Promise.resolve(null),
  ]);

  return NextResponse.json(
    {
      schemaReady: addonsRes.schemaReady,
      addons: addonsRes.addons,
      availablePoints: snapRes.ok ? snapRes.data.availablePoints : 0,
      balancePoints: snapRes.ok ? snapRes.data.balancePoints : 0,
      invitationId: validInvId,
      entitlements: entRes
        ? {
            photoBooth: Boolean(entRes.effective.photoBooth),
            photoWall: Boolean(entRes.effective.photoWall),
          }
        : null,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, ADDON_PURCHASE_RATE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = purchaseAddonSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan add-on tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = selectResellerWorkspaceId(wsRes.data, parsed.data.workspaceId, [
    "owner",
    "editor",
  ]);
  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const res = await purchaseResellerInvitationAddon(auth.ctx, {
    workspaceId: targetWsId,
    invitationId: parsed.data.invitationId,
    addonCode: parsed.data.addonCode,
    clientRequestId: parsed.data.clientRequestId,
  });

  if (!res.ok) return fail(res.error, res.status);

  return NextResponse.json(
    { ok: true, ...res.data },
    { status: res.data.duplicate ? 200 : 201 }
  );
}
