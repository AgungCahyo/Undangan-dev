import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { TEMPLATE_KEYS, type StarterTemplateKey } from "@/src/modules/invitations/templates-catalog";
import {
  getWorkspaceWhiteLabelData,
  saveTenantTemplateSettings,
} from "@/src/modules/whitelabel/supabase-whitelabel";

export const dynamic = "force-dynamic";

const templateItemSchema = z.object({
  templateKey: z.enum(TEMPLATE_KEYS as [StarterTemplateKey, ...StarterTemplateKey[]]),
  isEnabled: z.boolean(),
  displayOrder: z.number().int().min(0).max(1000),
  customLabel: z.string().trim().max(80).nullable().optional(),
  customPriceIdr: z.number().int().min(0).max(500_000_000).nullable().optional(),
});

const putSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  items: z.array(templateItemSchema).min(1).max(20),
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

  const result = await getWorkspaceWhiteLabelData(auth.ctx, targetWsId);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(
    {
      schemaReady: result.data.schemaReady,
      templateSettings: result.data.templateSettings,
      catalogPreview: result.data.catalogPreview,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PUT(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = putSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Pengaturan katalog desain tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = parsed.data.workspaceId
    ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
    : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const saved = await saveTenantTemplateSettings(
    auth.ctx,
    targetWsId,
    parsed.data.items.map((item) => ({
      templateKey: item.templateKey,
      isEnabled: item.isEnabled,
      displayOrder: item.displayOrder,
      customLabel: item.customLabel ?? null,
      customPriceIdr: item.customPriceIdr ?? null,
    }))
  );
  if (!saved.ok) return fail(saved.error, saved.status);

  return NextResponse.json(
    { ok: true, templateSettings: saved.data },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
