import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";

export const dynamic = "force-dynamic";

const DEFERRED_MSG = "Fitur branding lanjutan / white-label belum diaktifkan pada versi sistem reseller ini.";

async function deny() {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;
  return fail(DEFERRED_MSG, 403);
}

export const PATCH = deny;
