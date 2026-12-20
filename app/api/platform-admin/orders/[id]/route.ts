import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { platformAdminTransitionOrder } from "@/src/modules/billing/supabase-billing";

export const dynamic = "force-dynamic";

const patchOrderSchema = z.object({
  action: z.enum(["mark_paid", "mark_refunded", "mark_expired"]),
  note: z.string().trim().max(300).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID pesanan tidak valid.", 400);

  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = patchOrderSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail("Permintaan pembaruan pesanan tidak valid.", 400);
  }

  const res = await platformAdminTransitionOrder(
    auth.ctx.user.id,
    id,
    parsed.data.action,
    parsed.data.note
  );
  if (!res.ok) return fail(res.error, res.status);

  return NextResponse.json({ ok: true, order: res.data });
}
