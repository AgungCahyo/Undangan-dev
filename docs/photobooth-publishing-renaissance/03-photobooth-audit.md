# 03 — Photobooth Engine & Architecture Audit

> **Status:** Unverified Non-Git Development Workspace (`/app/applet`)

## 1. Shared Engine Topology
- `src/features/photobooth/engine/`: `camera.ts`, `capture.ts`, `compositor.ts`, `export.ts`, `filters.ts`, `frames.ts`, `wall-upload.ts`
- `src/features/photobooth/presets/`: `filter-presets.ts`, `frame-presets.ts`, `layout-presets.ts`, `template-presets.ts`
- `src/features/photobooth/hooks/`: camera, capture, keyboard, performance hooks
- `src/features/photobooth/components/`: 11 components including `PhotoboothStudio.tsx` and `PhotoboothCamera.tsx`
- Callers of `resolvePhotoboothTheme`: `PhotoboothStudio.tsx` and `photobooth.test.ts`

## 2. Bugs & Gaps Identified in Baseline

### A. Version Stripping in `resolvePhotoboothTheme()`
- Baseline implementation (`template-presets.ts:342-349`) stripped `@version` (`baseId = normalizedId.replace(/@.*$/, "")`) and echoed `templateVersion` without inspecting archived `v1` vs active `v2` versions.
- **Impact:** Pinned legacy `1.0.0` invitations and active `2.0.0` invitations could not declare distinct Photobooth theme metadata or version provenance (`resolutionSource`).
- **Batch A fix:** Explicit version-aware lookup with `resolutionSource` (`"exact-version" | "default-version" | "legacy-v1" | "fallback"`), keeping `templateId`, `templateVersion`, and all existing fields backward compatible.

### B. Stale `frameId` State on Template Switch
- Baseline implementation (`PhotoboothStudio.tsx:107`) initialized `useState<PhotoboothFrameId>(theme.defaultFrame)` only once on mount.
- **Impact:** If `templateId` or `templateVersion` changed while `PhotoboothStudio` stayed mounted, `frameId` stayed locked to the previous template's default frame.
- **Batch A fix:** Track template key (`${theme.templateId}@${theme.templateVersion}`) and whether the guest manually overrode the frame; automatically synchronize `frameId` to `theme.defaultFrame` when template changes unless manually overridden, without resetting the camera stream or causing render loops.

### C. Visual Differentiation Across All 15 Templates (Implemented in Batch 2)
- All 15 registered templates now define a unique `compositionId`, `mastheadLabel`, and `compositionSummary`, rendered by pure procedural Canvas 2D geometry inside the single shared `src/features/photobooth/engine/frames.ts` engine (zero external image assets).
- Manual frame overrides continue to fall back cleanly to the selected generic frame family via `resolveActiveCompositionId`.
- Live camera overlay (`PhotoboothCamera.tsx`) reflects each template's real masthead and framing cues, and `BuilderPhotoboothPreview.tsx` provides a zero-camera, zero-upload inline specimen preview directly inside the Builder before payment or publishing.
- **Honest verification limit:** Unit tests confirm all 15 unique mappings, fallback rules, and privacy invariants; actual Canvas raster screenshot QA across all 15 templates requires Playwright Chromium or a real browser/device environment.

## 3. Preserved Privacy, Security & Architecture Invariants
Checked by `src/features/photobooth/photobooth.test.ts`:
- Lazy-loaded via `next/dynamic` with `ssr: false`
- No `localStorage` photo persistence
- No direct `uploadPhoto` or `supabase.storage` inside `PhotoboothStudio.tsx`
- Explicit `submitPhotoboothToWall` with `wallSubmitLockRef` and unchecked `wallConsent` default
- No auto-`getUserMedia` call on mount; `visibilitychange` + `stopMediaStream` cleanup present
- No `/images/templates/` paths inside `engine/frames.ts`
- Portal rendering, `acquireBodyScrollLock()`, `AnimatePresence`, `safe-area-inset-top`, `100dvh`, `md:w-[min(94vw,960px)]`, and `key="photobooth-live-video"` preserved.
