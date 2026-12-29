# 05 — RSVP & Wishes Universal Rollout

## Rollout Scope

- **All 15 active templates** already use `useRsvpController` and `useWishesController` (`src/templates/shared/hooks.tsx`).
- **Legacy/fallback components** (`src/components/RSVP.tsx` and `src/components/Wishes.tsx`) were upgraded in Phase 2H to also use `resolveFeatureAdapter()` — closing the missing `renderMode === "editor"` read-only guard.
- **Stale state isolation:** `activeWishes` in both `useWishesController` and `Wishes.tsx` evaluates to `[]` whenever `adapter.isPreview || adapter.isEditor`, preventing stale published wishes from leaking across mode transitions.

## Verification

- **Unit tests (`phase2h-rollout.test.ts`):** Verified `editor` never calls backend handlers, `preview` returns `{ ok: false, simulated: true }` without invoking published handlers, and `published` delegates cleanly.
- **Browser simulation:** Confirmed `"preview_guard_shown"` for BOTH RSVP and Wishes forms on `classic-signature` and `the-noir` at `390x844`.
- **Live DB writes:** `NOT VERIFIED` (no `.env.local`).
