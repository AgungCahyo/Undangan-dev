# 07 — Feature Adapter Completion

`src/templates/shared/feature-adapters.ts` provides a single mode-aware boundary (`editor` read-only / `preview` safe simulation / `published` live delegation) for:

| Feature | Adapter Integration | Mode Safety |
|---|---|---|
| RSVP (`useRsvpController` + `RSVP.tsx`) | Wired via `resolveFeatureAdapter()` | Zero editor/preview writes |
| Wishes (`useWishesController` + `Wishes.tsx`) | Wired via `resolveFeatureAdapter()` | Zero editor/preview reads/writes; stale state hidden |
| Catch the Love (`CatchTheLove.tsx`) | Wired via `resolveFeatureAdapter()` | Zero editor/preview leaderboard calls; editor `start()` blocked |
| Floating Navigation (`navigation.ts`) | Shared pure builder/normalizer | Deduplicated, hidden-section-safe |
| Event Normalization (`normalization.ts`) | Wired into `useResolvedEvents()` | Non-mutating, zero published fabrication |
| PhotoBooth (`PhotoBooth.tsx` + `useCamera.ts`) | Lazy `next/dynamic` + camera track cleanup | No auto-camera on mount; tracks stopped on unmount |
| Music & Lyrics (`MusicContext.tsx`) | Editor audio disabled; `claimActiveAudio` | Single active playback; visibility pause |

No unnecessary new abstraction layers were introduced for purely presentational features (`gallery`, `digitalGift`, `closing`, `quote`).
