# 08 — PhotoBooth & Catch the Love

## PhotoBooth (`src/components/PhotoBooth.tsx`, `src/hooks/useCamera.ts`)
- **Lazy loading (Phase 2H):** `PhotoBoothModal` is now dynamically imported via `next/dynamic(..., { ssr: false })`, preventing camera/canvas modal code from loading before user interaction.
- **No auto-camera:** Modal mounts only when `open === true` (via button click or published `?camera=open` deep-link).
- **Cleanup verified in source (`useCamera.ts`):** `stop()` calls `streamRef.current?.getTracks().forEach((t) => t.stop())` on unmount/switch; stale in-flight `getUserMedia` requests immediately stop their tracks. Handles insecure context (`unsupported`), permission denial (`denied`), and generic failure (`error`).
- **No heavy dependencies added:** Zero PixiJS, MediaPipe, or WebGL libraries introduced.

## Catch the Love (`src/components/CatchTheLove.tsx`)
- **Adapter migration (Phase 2H):** `loadBoard()` and `save()` now route through `resolveFeatureAdapter()`.
- **Editor safety:** `start()` returns early when `isEditorMode`; leaderboard never fetches in `editor` or `preview`.
- **Visibility-change pause (Phase 2H):** Added `document.addEventListener("visibilitychange", ...)` resetting directional inputs and delta timer when the tab hides/restores; cleaned up on stop/unmount alongside `cancelAnimationFrame(raf)` and key listeners.
