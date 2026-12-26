# Phase 2J — J4: Shared Feature Adapter Integration

## 1. Adapter Architecture

`src/templates/shared/feature-adapters.ts` provides `resolveFeatureAdapter({ renderMode, isPreview, publishedHandlers })`, isolating mutation side effects from presentation:

- `createEditorReadOnlyAdapter()` — returns `{ ok: false, reason: "editor_readonly" }` and `status: "skipped"` for all reads/writes.
- `createPreviewSimulationAdapter()` — returns `{ ok: false, simulated: true, reason: "preview_simulation" }` and `status: "skipped"` with zero network writes.
- `createPublishedFeatureAdapter(handlers)` — delegates to `saveRSVPResponse`, `fetchWishes`, `saveWish`, `fetchLeaderboard`, and `submitScore` (injectable for contract testing).

## 2. Updated Consumers

- **`useRsvpController` (`src/templates/shared/hooks.tsx`)**: reads `capabilities?.rsvp`, blocks submit when `isEditorMode || isLoading || !rsvpAvailable` (double-submit guard + capability/environment gate).
- **`useWishesController` (`src/templates/shared/hooks.tsx`)**: reads `capabilities?.wishes`, computes `wishesUnavailableByCapability`, adds it to `useEffect` dependencies, prevents fetch/submit when unavailable, and exposes `unavailable: unavailable || wishesUnavailableByCapability`.
- **`src/components/RSVP.tsx`**: mirrors `capabilities?.rsvp` and `isLoading` double-submit guard.
- **`src/components/Wishes.tsx`**: mirrors `wishesUnavailableByCapability` across fetch, submit, `useEffect` dependencies, and unavailable UI fallback.
- **`src/components/CatchTheLove.tsx`**: reads `capabilities?.miniGame` and blocks `start()` when `!miniGameAvailable`.
- **`useDigitalGiftController` (`src/templates/shared/hooks.tsx`)**: preserves clipboard handling with `copyTimerRef` / `copyIdTimerRef` cleanup on unmount.
- **`InvitationShell.tsx` & `FloatingBarNav.tsx`**: gate music, lyrics, Photo Booth, and Photo Wall controls on canonical resolved capabilities.

## 3. Photobooth & Lyrics Safety (Inspected, Preserved)

- `src/components/PhotoBooth.tsx` lazy-loads `PhotoBoothModal.tsx` only when opened; verified `cameraCallsOnLoad: 0` across all 15 active templates in Playwright.
- `src/hooks/useSyncedLyrics.ts` and `src/components/LyricsRail.tsx` remain safe on missing/404 lyrics; `capabilities.ts` now also honors `env.hasAudioAsset` for `lyrics`.
