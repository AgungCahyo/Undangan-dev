import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { platformAdminManageInvitation } from "@/src/modules/billing/supabase-billing";

export const dynamic = "force-dynamic";

const manageSchema = z.object({
  action: z.enum(["suspend", "restore_draft", "grant_premium"]),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = manageSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail("Aksi moderasi undangan tidak valid.", 400);
  }

  const res = await platformAdminManageInvitation(auth.ctx.user.id, id, parsed.data.action);
  if (!res.ok) return fail(res.error, res.status);

  return NextResponse.json({ ok: true, ...res.data });
}
