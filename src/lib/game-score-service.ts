export interface LeaderboardEntry {
  name: string;
  score: number;
}

export async function fetchLeaderboard(invitationSlug?: string): Promise<LeaderboardEntry[]> {
  const url = invitationSlug
    ? `/api/game-scores?invitation=${encodeURIComponent(invitationSlug)}`
    : "/api/game-scores";
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal memuat leaderboard.");
  const json = (await res.json()) as { scores: LeaderboardEntry[] };
  return json.scores;
}

export async function submitScore(name: string, score: number, invitationSlug?: string) {
  const res = await fetch("/api/game-scores", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name,
      score,
      ...(invitationSlug ? { invitationSlug } : {}),
    }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    error?: string;
    isNewBest?: boolean;
    scores?: LeaderboardEntry[];
  };
  if (!res.ok) throw new Error(json.error ?? "Gagal menyimpan skor.");
  return { isNewBest: Boolean(json.isNewBest), scores: json.scores ?? [] };
}
