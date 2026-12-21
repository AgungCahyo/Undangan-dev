import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import { GAME } from "@/src/lib/catch-love";

/**
 * Leaderboard "Catch the Love".
 *  GET  → 50 skor terbaik (UI menampilkannya dalam daftar yang bisa di-scroll).
 *  POST → simpan skor terbaik per nama (hanya naik, tidak pernah turun).
 * Validasi sederhana supaya skor mustahil (mis. 99999) ditolak.
 */
export const dynamic = "force-dynamic";

const SCORE_READ_RULE = {
  bucket: "game-scores-read",
  limit: 60,
  windowMs: 60 * 1000,
};

const SCORE_WRITE_RULE = {
  bucket: "game-scores-write",
  limit: 20,
  windowMs: 10 * 60 * 1000,
};

const TOP_N = 50;
// Batas teoretis: interval spawn minimum 0.32 dtk selama durasi maksimum
// (termasuk semua tambahan waktu).
const MAX_RED = Math.ceil(GAME.MAX_DURATION / 0.32) + 2;
const MAX_SCORE = MAX_RED * GAME.RED_POINTS;

const cleanName = (v: unknown) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 40) : "";

async function ensureMiniGameEntitled(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  invitationId: string | null
): Promise<boolean> {
  if (!invitationId) return true;
  const { data: inv } = await db
    .from("invitations")
    .select("workspace_id, is_legacy_root")
    .eq("id", invitationId)
    .maybeSingle();

  if (!inv || inv.is_legacy_root) return true;

  const ent = await getInvitationEntitlements(db, invitationId, String(inv.workspace_id), {
    isLegacyRoot: false,
  });
  return ent.effective.miniGame;
}

async function topScores(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  invitationId: string | null
) {
  let query = db
    .from("game_scores")
    .select("name, score")
    .order("score", { ascending: false })
    .order("updated_at", { ascending: true })
    .limit(TOP_N);

  if (invitationId) {
    query = query.eq("invitation_id", invitationId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function GET(req: Request) {
  const limited = enforceRateLimit(req, SCORE_READ_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("Leaderboard belum aktif.", 500);

  const slug = readInvitationSlugParam(req);
  const scope = await resolveInvitationScope(db, {
    slug: slug || undefined,
    requirePublished: Boolean(slug),
  });
  if (!scope.ok) return fail(scope.error, scope.status);

  if (!(await ensureMiniGameEntitled(db, scope.invitationId))) {
    return fail("Mini Game Catch the Love memerlukan paket Premium aktif.", 403);
  }

  try {
    return NextResponse.json({ scores: await topScores(db, scope.invitationId) });
  } catch (e) {
    console.error("Error loading leaderboard:", e);
    return fail("Gagal memuat leaderboard.", 500);
  }
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, SCORE_WRITE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("Leaderboard belum aktif.", 500);

  const body = (await req.json().catch(() => ({}))) as {
    name?: unknown;
    score?: unknown;
    invitationSlug?: unknown;
  };
  const name = cleanName(body.name);
  const score = Number(body.score);
  if (!name) return fail("Nama tidak valid.", 400);
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE || score % 5 !== 0) {
    return fail("Skor tidak valid.", 400);
  }

  const rawSlug =
    readInvitationSlugParam(req) ||
    (typeof body.invitationSlug === "string" ? body.invitationSlug.trim() : "");
  const scope = await resolveInvitationScope(db, {
    slug: rawSlug || undefined,
    requirePublished: Boolean(rawSlug),
  });
  if (!scope.ok) return fail(scope.error, scope.status);

  if (!(await ensureMiniGameEntitled(db, scope.invitationId))) {
    return fail("Mini Game Catch the Love memerlukan paket Premium aktif.", 403);
  }

  const nameKey = name.toLowerCase();
  try {
    let readQuery = db
      .from("game_scores")
      .select("score, plays")
      .eq("name_key", nameKey);
    if (scope.invitationId) {
      readQuery = readQuery.eq("invitation_id", scope.invitationId);
    }
    const { data: prev, error: readErr } = await readQuery.maybeSingle();
    if (readErr) throw readErr;

    const isNewBest = !prev || score > prev.score;
    let writeErr;
    if (prev) {
      let updQuery = db
        .from("game_scores")
        .update({
          name,
          plays: prev.plays + 1,
          ...(isNewBest ? { score, updated_at: new Date().toISOString() } : {}),
        })
        .eq("name_key", nameKey);
      if (scope.invitationId) {
        updQuery = updQuery.eq("invitation_id", scope.invitationId);
      }
      ({ error: writeErr } = await updQuery);
    } else {
      const insertRow: Record<string, unknown> = { name_key: nameKey, name, score };
      if (scope.invitationId) insertRow.invitation_id = scope.invitationId;
      ({ error: writeErr } = await db.from("game_scores").insert(insertRow));
    }
    if (writeErr) throw writeErr;

    return NextResponse.json({
      success: true,
      isNewBest,
      scores: await topScores(db, scope.invitationId),
    });
  } catch (e) {
    console.error("Error saving score:", e);
    return fail("Gagal menyimpan skor. Silakan coba lagi.", 500);
  }
}
