import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";

export const dynamic = "force-dynamic";

const DEFERRED_MSG = "Fitur kurasi katalog template reseller belum diaktifkan pada versi sistem reseller ini.";

async function deny() {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;
  return fail(DEFERRED_MSG, 403);
}

export const GET = deny;
export const PUT = deny;
