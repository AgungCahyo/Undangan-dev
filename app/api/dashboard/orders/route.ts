import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  createWorkspaceOrder,
  getInvitationEntitlements,
  listActivePackages,
  listWorkspaceOrders,
} from "@/src/modules/billing/supabase-billing";
import { isBillingEnforcementEnabled, mergeEntitlements } from "@/src/modules/billing/entitlements";
import { isCustomerVisiblePackage } from "@/src/modules/billing/packages-catalog";

export const dynamic = "force-dynamic";

const CREATE_ORDER_RATE = {
  bucket: "dashboard-create-order",
  limit: 20,
  windowMs: 60 * 60 * 1000,
};

const createOrderSchema = z.object({
  workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid.").optional(),
  packageCode: z.string().trim().min(1).max(60),
  addonPackageCodes: z.array(z.string().trim().min(1).max(60)).max(3).optional(),
  invitationId: z.string().regex(UUID_RE).nullable().optional(),
  paymentNote: z.string().trim().max(300).optional(),
});

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const searchParams = new URL(req.url).searchParams;
  const requestedWs = searchParams.get("workspaceId");
  const requestedInvId = searchParams.get("invitationId");
  const targetWs =
    wsRes.data.find((w) => w.id === requestedWs) ?? wsRes.data[0] ?? null;

  if (!targetWs) {
    return fail("Workspace aktif tidak ditemukan.", 404);
  }

  const validInvId = requestedInvId && UUID_RE.test(requestedInvId) ? requestedInvId : null;

  const [packagesRes, entitlementsRes, ordersRes] = await Promise.all([
    listActivePackages(false),
    validInvId
      ? getInvitationEntitlements(auth.ctx.supabase, validInvId, targetWs.id)
      : Promise.resolve({
          effective: mergeEntitlements([]),
          grants: [],
          schemaReady: true,
        }),
    listWorkspaceOrders(auth.ctx.supabase, targetWs.id),
  ]);

  return NextResponse.json(
    {
      workspace: targetWs,
      invitationId: validInvId,
      enforcementEnabled: isBillingEnforcementEnabled(),
      schemaReady: entitlementsRes.schemaReady && ordersRes.schemaReady,
      packages: packagesRes.packages.filter(isCustomerVisiblePackage),
      entitlements: entitlementsRes.effective,
      grants: entitlementsRes.grants,
      orders: ordersRes.orders,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, CREATE_ORDER_RATE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = createOrderSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data pesanan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId ??
    wsRes.data.find((w) => w.role === "owner" || w.role === "editor")?.id ??
    wsRes.data[0]?.id;

  if (!targetWsId) {
    return fail("Workspace aktif tidak ditemukan.", 400);
  }

  const result = await createWorkspaceOrder(auth.ctx, {
    workspaceId: targetWsId,
    packageCode: parsed.data.packageCode,
    addonPackageCodes: parsed.data.addonPackageCodes,
    invitationId: parsed.data.invitationId ?? null,
    paymentNote: parsed.data.paymentNote,
  });

  if (!result.ok) {
    return fail(result.error, result.status);
  }

  return NextResponse.json(
    { ok: true, order: result.data.order, reused: result.data.reused },
    { status: result.data.reused ? 200 : 201 }
  );
}
