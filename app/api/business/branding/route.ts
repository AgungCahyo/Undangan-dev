import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { updateWorkspaceBranding } from "@/src/modules/whitelabel/supabase-whitelabel";

export const dynamic = "force-dynamic";

const brandingSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  displayName: z.string().trim().min(2, "Nama merek minimal 2 karakter.").max(80),
  logoUrl: z.string().trim().max(500).optional(),
  accentColor: z.string().trim().max(16).optional(),
  hidePlatformBadge: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = brandingSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Pengaturan merek tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = parsed.data.workspaceId
    ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
    : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const updated = await updateWorkspaceBranding(auth.ctx, targetWsId, {
    displayName: parsed.data.displayName,
    logoUrl: parsed.data.logoUrl,
    accentColor: parsed.data.accentColor,
    hidePlatformBadge: parsed.data.hidePlatformBadge,
  });
  if (!updated.ok) return fail(updated.error, updated.status);

  return NextResponse.json(
    { ok: true, branding: updated.data },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
