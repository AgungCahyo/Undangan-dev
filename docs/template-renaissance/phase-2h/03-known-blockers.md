# 03 — Known Blockers (Baseline & Post-Rollout)

| Blocker | Severity | Status | Evidence |
|---|---|---|---|
| Missing `public/images/templates/balai-keraton/` assets | High (visual) | Open | 404/400 on `silk-burgundy.jpg`, `bone-paper.jpg`, `pendopo-arch.jpg` in `classic-burgundy@2.0.0`. |
| Missing `.env.local` Supabase credentials | High (env) | Open | Live RSVP/Wishes/PhotoWall/Game writes cannot be verified in this sandbox. |
| `npm run build` TypeScript phase hangs in 4 GB RAM sandbox | Medium (CI) | `BLOCKED` | `✓ Compiled successfully in 30.8s`, then stalled at `Running TypeScript ...` (`RPC::DEADLINE_EXCEEDED`). |
| React hydration warning with `reducedMotion: "reduce"` | Low-Medium | Open | Pre-existing `AnimatePresence` / `useReducedMotion()` mismatch on Opening cover in dev mode. |
| Next.js dev overlay (`nextjs-portal`) intercepts mobile Playwright clicks | Low (dev-only) | Noted | Only affects dev overlay badge on `390x844`; DOM click confirms `navCount: 12` on all 15 templates. |
