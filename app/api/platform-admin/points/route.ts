import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  adminAdjustOrGrantResellerPoints,
  adminProcessResellerPointOrder,
  adminUpsertResellerAddonConfig,
  adminUpsertResellerPointPackage,
  listResellerAddonConfigs,
  listResellerPointAdminData,
} from "@/src/modules/reseller/points";

export const dynamic = "force-dynamic";

const adminPointsActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert_package"),
    id: z.string().regex(UUID_RE, "ID paket tidak valid.").optional(),
    code: z
      .string()
      .trim()
      .min(2)
      .max(49)
      .regex(/^[a-z0-9][a-z0-9_-]{1,48}$/, "Kode paket harus huruf kecil/angka/tanda hubung."),
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(300).optional(),
    points: z.number().int().min(1).max(100_000_000),
    priceIdr: z.number().int().min(0),
    compareAtPriceIdr: z.number().int().min(0).max(100_000_000).nullable().optional(),
    isActive: z.boolean(),
    sortOrder: z.number().int().min(0).max(9999).optional(),
  }),
  z.object({
    action: z.literal("process_order"),
    orderId: z.string().regex(UUID_RE, "ID pesanan tidak valid."),
    decision: z.enum(["approve_paid", "cancel"]),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("adjust_points"),
    workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid."),
    mode: z.enum(["grant", "deduct", "legacy_migration"]),
    points: z.number().int().min(1).max(100_000_000),
    referenceId: z.string().trim().min(4).max(100),
    note: z.string().trim().min(3, "Catatan wajib diisi.").max(400),
  }),
  z.object({
    action: z.literal("upsert_addon_config"),
    code: z.enum(["photobooth", "photowall", "photobooth_bundle"]),
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(300).optional(),
    pointCost: z.number().int().min(0).max(50_000_000),
    isActive: z.boolean(),
  }),
]);

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const [data, addonRes] = await Promise.all([
    listResellerPointAdminData(),
    listResellerAddonConfigs({ includeInactive: true }),
  ]);
  return NextResponse.json(
    { ...data, addonConfigs: addonRes.addons, addonSchemaReady: addonRes.schemaReady },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = adminPointsActionSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan admin poin tidak valid.", 400);
  }

  const body = parsed.data;

  if (body.action === "upsert_package") {
    const res = await adminUpsertResellerPointPackage(auth.ctx.user.id, {
      id: body.id,
      code: body.code,
      name: body.name,
      description: body.description,
      points: body.points,
      priceIdr: body.priceIdr,
      compareAtPriceIdr: body.compareAtPriceIdr,
      isActive: body.isActive,
      sortOrder: body.sortOrder,
    });
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json({ ok: true, package: res.data });
  }

  if (body.action === "process_order") {
    const res = await adminProcessResellerPointOrder(auth.ctx.user.id, {
      orderId: body.orderId,
      action: body.decision,
      note: body.note,
    });
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json({ ok: true, ...res.data });
  }

  if (body.action === "upsert_addon_config") {
    const res = await adminUpsertResellerAddonConfig(auth.ctx.user.id, {
      code: body.code,
      name: body.name,
      description: body.description,
      pointCost: body.pointCost,
      isActive: body.isActive,
    });
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json({ ok: true, addonConfig: res.data });
  }

  const res = await adminAdjustOrGrantResellerPoints({
    workspaceId: body.workspaceId,
    action: body.mode,
    points: body.points,
    referenceId: body.referenceId,
    note: body.note,
    actorUserId: auth.ctx.user.id,
  });
  if (!res.ok) return fail(res.error, res.status);
  return NextResponse.json({ ok: true, ...res.data });
}
