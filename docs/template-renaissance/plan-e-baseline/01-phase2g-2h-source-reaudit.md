# Plan E — Phase 2G & 2H Actual Source Re-Audit

> Grounded strictly in actual source files inside `/app/applet`.  
> Distinguishes **declared** vs **imported** vs **called** vs **tested** vs **browser-verified** vs **live-verified**.

## 1. Shared Runtime Module Integration Matrix

| Capability / Module | Source Definition | Non-Test Production Consumers | Status | Notes |
|---|---|---|---|---|
| **Canonical Navigation** (`src/templates/shared/navigation.ts`) | `buildInvitationNavigationRegistry`, `normalizeNavigationSections`, `DEFAULT_FALLBACK_NAVIGATION` | `InvitationShell.tsx:20,203` (`buildInvitationNavigationRegistry`); `src/templates/shared/FloatingBarNav.tsx:39,127` (`normalizeNavigationSections`) | **DECLARED / IMPORTED / CALLED / TESTED** | Browser-verified via earlier JSON logs (`playwright-batch{1,2,3}.json`: `navCount: 12`, `dupTargets: 0`), **not** yet backed by valid post-2H screenshots (14/15 PNGs corrupt). |
| **Capability Resolver** (`src/templates/shared/capabilities.ts`) | `resolveTemplateCapabilities` (line 307); `capabilities:` metadata in all `19` `template.config.ts` files | **0 non-test callers** of `resolveTemplateCapabilities`. Direct `activeTemplate.capabilities?.{couple,events,story,gallery}Layouts` read only in `BuilderPersonalizationStep.tsx:243-245,612,630,648` and `BuilderPhotosStep.tsx:42` | **GAP — DECLARED ONLY (resolver unused at runtime)** | Builder reads raw `capabilities` fields directly; `resolveTemplateCapabilities()` is not wired into runtime rendering yet. |
| **Event Normalization** (`src/templates/shared/normalization.ts`) | `normalizeEventsList` (line 39; also called internally line 121) | `src/templates/shared/hooks.tsx:24,288` (`useResolvedEvents`) | **DECLARED / IMPORTED / CALLED / TESTED** | Template sections consuming `useResolvedEvents` / `useRsvpForm` / `useWishes` total 84 matches across `src/templates/`. |
| **Feature Adapters** (`src/templates/shared/feature-adapters.ts`) | `resolveFeatureAdapter` (line 218), `loadLeaderboard`, `submitGameScore`, RSVP/Wishes methods | `hooks.tsx:23,668,821`, `RSVP.tsx:8,109,166`, `Wishes.tsx:8,161,184,219,228`, `CatchTheLove.tsx:8,451,479,511` | **DECLARED / IMPORTED / CALLED / TESTED** | Mode guards active (`adapter.isPreview`, `adapter.isEditor`). Live Supabase persistence **NOT VERIFIED** (no `.env.local`). |
| **FloatingBar Chrome** (`src/components/FloatingBar.tsx` + `src/templates/shared/FloatingBarNav.tsx`) | `FloatingBarNavButton` & `useFloatingBarController` | `InvitationShell.tsx:12,223,239,356,465` | **DECLARED / IMPORTED / CALLED / TESTED** | Note: there is no `src/components/invitation/FloatingBarNav.tsx`; actual file is `src/templates/shared/FloatingBarNav.tsx` (617 lines). |
| **PhotoBooth Lazy Loading** (`src/components/PhotoBooth.tsx`) | `dynamic(() => import("@/src/components/photobooth/PhotoBoothModal"))` (lines 3, 8-11, 38) | `InvitationShell.tsx:162,421,432,509,514` (`!isEditorMode` guard) | **DECLARED / IMPORTED / CALLED** | `TenantBoothClient.tsx:4` imports `PhotoBoothModal` statically for standalone `/booth` (acceptable, separate route). |
| **Game Visibility & Camera Cleanup** | `CatchTheLove.tsx:638,645` (`visibilitychange` listener + cleanup); `PhotoWall.tsx:173,177`; `useCamera.ts:24,54` (`getTracks().forEach(t => t.stop())`) | Active hooks & components | **DECLARED / IMPORTED / CALLED** | Full interactive browser verification deferred until clean Playwright preflight run. |
| **Synchronized Lyrics** (`src/modules/invitations/music-library.ts`) | `CURATED_MUSIC_LIBRARY` (3 tracks) | `kalanikah-you-and-me` → `/audio/wedding3.mp3` + `/lyrics/wedding3.lrc` (`hasSyncedLyrics: true`); `wedding.mp3` & `wedding2.mp3` (`hasSyncedLyrics: false`, intentional instrumental) | **VERIFIED ON DISK & IN SOURCE** | `public/lyrics/wedding3.lrc` (`1,981` bytes) exists and is wired cleanly in `music-library.ts`, `supabase-music.ts`, `BuilderPersonalizationStep.tsx`, and `MusicStudioPanel.tsx`. |

## 2. Specific Defect Inspection Findings

1. **Balai Keraton (`classic-burgundy` v2) Missing Assets:** Referenced in:
   - `src/templates/classic-burgundy-v2/components/BalaiOpening.tsx:17` (`pendopo-arch.jpg`)
   - `src/templates/classic-burgundy-v2/components/BalaiSectionsA.tsx:39` (`pendopo-arch.jpg`)
   - `src/templates/classic-burgundy-v2/styles.ts:69` (`silk-burgundy.jpg`), `:90` & `:101` (`bone-paper.jpg`)
   - `src/modules/invitations/template-options.ts:36` (`pendopo-arch.jpg`)
   - `src/modules/invitations/templates-catalog.ts:712,2166` (`pendopo-arch.jpg`)
   - `src/templates/phase2-foundation.test.ts:386,409` (asserts string `"pendopo-arch.jpg"`, does **not** assert file existence on disk!)
2. **Opening Reduced-Motion Hydration Hypothesis:**
   - `src/components/Opening.tsx:86` calls `const reduceMotion = useReducedMotion();`.
   - Lines `144-152` switch `rootAnimate` between `{ opacity: ... }` and `{ clipPath: ... }` directly during render.
   - Because `useReducedMotion()` is `null`/falsy during SSR and `true` on clients with `reducedMotion: "reduce"`, this is a direct candidate cause for the hydration attribute mismatch recorded on 12/15 templates (to be confirmed & fixed in P0/P1, not modified during baseline audit).
3. **Phase 2G Missing Test & Docs:**
   - `src/templates/phase2g-contract.test.ts` (`51` tests previously) is **missing**.
   - `docs/template-renaissance/phase-2g/` is **missing**.
   - Current test suite has **6** test files under `src/templates/`: `parity.test.ts`, `phase2-foundation.test.ts` (`18` tests), `phase2f-completeness.test.ts` (`6` tests? note grep count `7` incl. match), `phase2h-rollout.test.ts` (`7` tests), `resilience.test.ts`, `templates.test.ts` — total across repo: **`43` files, `348` passing tests**.
