import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  createResellerOrder,
  getResellerOverview,
  updateResellerOrder,
} from "@/src/modules/reseller/supabase-reseller";

export const dynamic = "force-dynamic";

const createOrderSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  customerId: z.string().regex(UUID_RE, "Pilih pelanggan terlebih dahulu."),
  invitationId: z.string().regex(UUID_RE).nullable().optional(),
  sellPriceIdr: z.number().int().min(0).max(500_000_000),
  platformCostIdr: z.number().int().min(0).max(500_000_000).default(0),
  notes: z.string().trim().max(1000).optional(),
});

const patchOrderSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  orderId: z.string().regex(UUID_RE),
  orderStatus: z
    .enum([
      "draft_order",
      "waiting_data",
      "review",
      "ready_to_publish",
      "published",
      "completed",
      "cancelled",
    ])
    .optional(),
  customerPaymentStatus: z.enum(["unpaid", "paid", "refunded"]).optional(),
  invitationId: z.string().regex(UUID_RE).nullable().optional(),
});

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const requested = new URL(req.url).searchParams.get("workspaceId");
  const targetWsId =
    requested && UUID_RE.test(requested)
      ? wsRes.data.find((w) => w.id === requested)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const overview = await getResellerOverview(auth.ctx, targetWsId);
  if (!overview.ok) return fail(overview.error, overview.status);

  return NextResponse.json(
    { orders: overview.data.orders },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = createOrderSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data pesanan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId
      ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const created = await createResellerOrder(auth.ctx, targetWsId, {
    customerId: parsed.data.customerId,
    invitationId: parsed.data.invitationId ?? null,
    sellPriceIdr: parsed.data.sellPriceIdr,
    platformCostIdr: parsed.data.platformCostIdr,
    notes: parsed.data.notes,
  });

  if (!created.ok) return fail(created.error, created.status);
  return NextResponse.json({ ok: true, order: created.data }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = patchOrderSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Perubahan pesanan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId
      ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const updated = await updateResellerOrder(auth.ctx, targetWsId, parsed.data.orderId, {
    orderStatus: parsed.data.orderStatus,
    customerPaymentStatus: parsed.data.customerPaymentStatus,
    invitationId: parsed.data.invitationId,
  });

  if (!updated.ok) return fail(updated.error, updated.status);
  return NextResponse.json({ ok: true, order: updated.data });
}
