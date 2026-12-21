import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { adminTopupResellerCredit } from "@/src/modules/reseller/credits";

export const dynamic = "force-dynamic";

const adminTopupSchema = z.object({
  workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid."),
  amountIdr: z.number().int().positive(),
  referenceId: z.string().trim().min(4).max(100),
  note: z.string().trim().min(3, "Catatan verifikasi wajib diisi.").max(400),
});

export async function POST(req: Request) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = adminTopupSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data top-up tidak valid.", 400);
  }

  const res = await adminTopupResellerCredit({
    workspaceId: parsed.data.workspaceId,
    amountIdr: parsed.data.amountIdr,
    referenceId: parsed.data.referenceId,
    note: parsed.data.note,
    actorUserId: auth.ctx.user.id,
  });

  if (!res.ok) return fail(res.error, res.status);

  return NextResponse.json({ ok: true, ...res.data });
}
