import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import {
  listActivePackages,
  platformAdminUpdatePackage,
} from "@/src/modules/billing/supabase-billing";

export const dynamic = "force-dynamic";

const updatePackageSchema = z.object({
  code: z.string().trim().regex(/^[a-z0-9][a-z0-9_-]{1,50}$/, "Kode paket tidak valid."),
  name: z.string().trim().min(1).max(120).optional(),
  tagline: z.string().trim().max(240).optional(),
  priceIdr: z.number().int().min(0).max(100_000_000).optional(),
  compareAtPriceIdr: z.number().int().min(0).max(100_000_000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const result = await listActivePackages(true);
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(req: Request) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = updatePackageSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data paket tidak valid.", 400);
  }

  const res = await platformAdminUpdatePackage(auth.ctx.user.id, parsed.data.code, {
    name: parsed.data.name,
    tagline: parsed.data.tagline,
    priceIdr: parsed.data.priceIdr,
    compareAtPriceIdr: parsed.data.compareAtPriceIdr,
    isActive: parsed.data.isActive,
  });
  if (!res.ok) return fail(res.error, res.status);

  return NextResponse.json({ ok: true, package: res.data });
}
