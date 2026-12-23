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
import {
  createResellerPointOrder,
  getResellerActivationSnapshot,
  getResellerPointSnapshot,
} from "@/src/modules/reseller/points";

export const dynamic = "force-dynamic";

const POINT_ORDER_RATE = {
  bucket: "reseller-point-order",
  limit: 20,
  windowMs: 60 * 60 * 1000,
};

const createOrderSchema = z.object({
  workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid.").optional(),
  packageId: z.string().regex(UUID_RE, "ID paket poin tidak valid."),
  clientRequestId: z
    .string()
    .trim()
    .min(6, "Kunci idempotensi tidak valid.")
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, "Format kunci idempotensi tidak valid."),
  paymentNote: z.string().trim().max(500).optional(),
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

  const url = new URL(req.url);
  const scope = url.searchParams.get("scope");
  const requested = url.searchParams.get("workspaceId");

  if (scope === "activation") {
    const personalWs =
      (requested && UUID_RE.test(requested)
        ? wsRes.data.find((w) => w.id === requested)
        : undefined) ??
      wsRes.data.find(
        (w) => !isApprovedResellerTenantType(w.tenantType ?? "personal") && w.role === "owner"
      ) ??
      wsRes.data.find((w) => w.role === "owner") ??
      wsRes.data[0];

    if (!personalWs) return fail("Workspace aktif tidak ditemukan.", 404);

    const activation = await getResellerActivationSnapshot(auth.ctx, personalWs.id);
    if (!activation.ok) return fail(activation.error, activation.status);

    return NextResponse.json(activation.data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  const targetWsId = selectResellerWorkspaceId(wsRes.data, requested);
  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const access = await requireApprovedResellerWorkspace(auth.ctx, targetWsId, {
    allowedRoles: ["owner", "editor", "viewer"],
    requireActive: false,
  });
  if (!access.ok) return fail(access.error, access.status);

  const snap = await getResellerPointSnapshot(auth.ctx, targetWsId);
  if (!snap.ok) return fail(snap.error, snap.status);

  return NextResponse.json(snap.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, POINT_ORDER_RATE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = createOrderSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan pembelian poin tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = selectResellerWorkspaceId(wsRes.data, parsed.data.workspaceId, [
    "owner",
    "editor",
  ]);
  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const res = await createResellerPointOrder(auth.ctx, {
    workspaceId: targetWsId,
    packageId: parsed.data.packageId,
    clientRequestId: parsed.data.clientRequestId,
    paymentNote: parsed.data.paymentNote,
  });

  if (!res.ok) return fail(res.error, res.status);

  return NextResponse.json(
    { ok: true, ...res.data },
    { status: res.data.duplicate ? 200 : 201 }
  );
}
