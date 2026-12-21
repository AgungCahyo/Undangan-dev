import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { activateResellerProfile } from "@/src/modules/reseller/supabase-reseller";

export const dynamic = "force-dynamic";

const ONBOARD_RATE_RULE = {
  bucket: "business-onboarding",
  limit: 10,
  windowMs: 60 * 60 * 1000,
};

const onboardingSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  businessName: z.string().trim().min(2, "Nama bisnis wajib diisi.").max(120),
  city: z.string().trim().max(80).optional(),
  whatsapp: z.string().trim().max(30).optional(),
  email: z.string().trim().email("Format email bisnis tidak valid.").or(z.literal("")).optional(),
  description: z.string().trim().max(400).optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Gunakan format warna hex (mis. #6B7A5E).")
    .optional(),
});

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, ONBOARD_RATE_RULE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = onboardingSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data profil bisnis tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId
      ? wsRes.data.find((w) => w.id === parsed.data.workspaceId && w.role === "owner")?.id
      : wsRes.data.find((w) => w.role === "owner")?.id;

  if (!targetWsId) {
    return fail("Hanya pemilik workspace yang dapat mengaktifkan akun bisnis.", 403);
  }

  const result = await activateResellerProfile(auth.ctx, targetWsId, {
    businessName: parsed.data.businessName,
    city: parsed.data.city,
    whatsapp: parsed.data.whatsapp,
    email: parsed.data.email,
    description: parsed.data.description,
    accentColor: parsed.data.accentColor,
  });

  if (!result.ok) return fail(result.error, result.status);
  return NextResponse.json({ ok: true, ...result.data });
}
