import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import { runPublicationLifecycleScan } from "@/src/modules/billing/supabase-billing";

export const dynamic = "force-dynamic";

const lifecycleSchema = z.object({
  dryRun: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = lifecycleSchema.safeParse((await readJson<unknown>(req)) ?? {});
  if (!parsed.success) {
    return fail("Parameter lifecycle tidak valid.", 400);
  }

  const res = await runPublicationLifecycleScan({
    dryRun: parsed.data.dryRun,
    actorUserId: auth.ctx.user.id,
  });

  if (!res.ok) return fail(res.error, res.status);

  return NextResponse.json({ ok: true, ...res.data });
}
