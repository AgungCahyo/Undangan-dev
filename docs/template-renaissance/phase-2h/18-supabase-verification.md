# 18 — Supabase Verification Status

- **Status:** `NOT VERIFIED` (environment-blocked).
- **Cause:** `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` is absent in this sandbox (only `.env.example` exists).
- **Safety:** Zero production records were modified; zero schema migrations were executed.
- **Coverage via test doubles:** `InvitationFeatureAdapter` (`editor` / `preview` / `published`) verified with pure Vitest spies across RSVP, Wishes, and CatchTheLove leaderboard/scores (`phase2h-rollout.test.ts`), alongside existing repository & permission unit suites (`43/43` test files passed).
- **Required staging check:** Run authenticated RSVP, Wishes, PhotoBooth upload, PhotoWall live feed, and tenant-isolation checks against a staging Supabase project before production release.
