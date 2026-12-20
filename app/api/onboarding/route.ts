import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { isSameOriginRequest } from "@/src/server/origin";
import { onboardingInputSchema } from "@/src/lib/validation/auth-inputs";
import {
  createWorkspaceInvitation,
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import { TEMPLATE_KEYS, type StarterTemplateKey } from "@/src/modules/invitations/starter";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = onboardingInputSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data onboarding tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok || wsRes.data.length === 0) {
    return fail(wsRes.ok ? "Workspace tidak tersedia." : wsRes.error, wsRes.ok ? 500 : wsRes.status);
  }

  const activeWs = wsRes.data[0]!;

  // Update customer display name safely (never touches platform_role).
  await auth.ctx.supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("id", auth.ctx.user.id);

  await auth.ctx.supabase.auth
    .updateUser({ data: { full_name: parsed.data.fullName } })
    .catch(() => undefined);

  if (activeWs.role === "owner" && activeWs.name !== parsed.data.workspaceName) {
    await auth.ctx.supabase
      .from("workspaces")
      .update({ name: parsed.data.workspaceName })
      .eq("id", activeWs.id);
  }

  let redirectTo = "/dashboard";

  if (
    parsed.data.createFirstInvitation &&
    parsed.data.invitationTitle &&
    parsed.data.invitationSlug
  ) {
    const slug = parsed.data.invitationSlug.trim().toLowerCase();

    // Idempotency: if this workspace already has an invitation with the same slug, reuse it.
    const existingList = await listUserInvitations(auth.ctx.supabase);
    const existingSame = existingList.ok
      ? existingList.data.find((inv) => inv.workspaceId === activeWs.id && inv.slug === slug)
      : undefined;

    if (existingSame) {
      redirectTo = `/dashboard/${existingSame.id}`;
    } else {
      const candidateKey = parsed.data.starterKey as StarterTemplateKey | undefined;
      const starterKey: StarterTemplateKey =
        candidateKey && (TEMPLATE_KEYS as readonly string[]).includes(candidateKey)
          ? candidateKey
          : TEMPLATE_KEYS[0];

      const created = await createWorkspaceInvitation(auth.ctx, {
        workspaceId: activeWs.id,
        slug,
        title: parsed.data.invitationTitle.trim(),
        starterKey,
        brideName: parsed.data.brideName || undefined,
        groomName: parsed.data.groomName || undefined,
        weddingDate: parsed.data.weddingDate || undefined,
      });

      if (!created.ok) {
        return fail(created.error, created.status);
      }
      redirectTo = `/dashboard/${created.data.id}`;
    }
  }

  return NextResponse.json(
    {
      ok: true,
      workspaceId: activeWs.id,
      redirectTo,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
