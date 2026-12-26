# KalaNikah Photobooth Studio

Client-side, local-first wedding Photobooth Studio integrated into KalaNikah's existing invitation runtime, template capability system, and FloatingBar navigation.

## Architecture

- **Lazy Entry Point**: `src/components/PhotoBooth.tsx` dynamically loads `src/components/photobooth/PhotoBoothModal.tsx` with `ssr: false` only when triggered via `OPEN_PHOTOBOOTH_EVENT` or published `?camera=open` deep links. Zero camera/studio code executes in the initial invitation bundle.
- **Modular Feature Package (`src/features/photobooth/`)**:
  - `types.ts`: Strict TypeScript domain contracts and discriminated `PhotoboothStatus` union.
  - `presets/`:
    - `filter-presets.ts`: 8 real filters (`original`, `soft-wedding`, `warm-film`, `cool-editorial`, `black-white`, `vintage-fade`, `rose-blush`, `golden-hour`) sharing one parameter-to-CSS filter builder for live preview & Canvas 2D export parity.
    - `frame-presets.ts`: 6 procedural vector frames (`clean-minimal`, `classic-monogram`, `botanical-floral`, `editorial-magazine`, `romantic-terracotta`, `heritage-ornamental`) using zero external image assets and dynamic couple/date/monogram metadata.
    - `layout-presets.ts`: 4 layouts (`single` 1200×1600, `photostrip` 4-shot vertical 1200×2400, `duo` 2-shot 1200×1600, `collage` 2×2 1600×2000) with typed slot coordinates.
    - `template-presets.ts`: Theme token resolver covering all 15 active templates and versioned archived keys (`@1.0.0`).
  - `engine/`: Pure TypeScript (no React) camera environment/constraint/error helpers, cover-crop math, mirror & filter Canvas 2D renderer (with software pixel fallback when `ctx.filter` is unavailable), procedural frame painter, async compositor (PNG baseline + automatic JPEG fallback if oversized), filename sanitizer (`kalanikah-photobooth-<slug>-<timestamp>.png`), delayed-revoke Blob downloader, and optional Web Share API helper.
  - `hooks/`: User-initiated `usePhotoboothCamera` (request generation guard, constraint fallback list, `visibilitychange` track cleanup), cancelable `usePhotoboothCapture` (concurrency guard, 3-2-1 countdown, inter-shot delay, per-slot retake), `usePhotoboothPerformance`, and `usePhotoboothKeyboard` (`Escape` close with focus return).
  - `components/`: Accessible, responsive (`100dvh`, `env(safe-area-inset-bottom)`, ≥44px controls, 64px shutter) Studio UI using a single `<video>` stream and lightweight swatch/SVG pickers.

## Dependencies

- **Reused**: Native Web Camera API (`getUserMedia`), CSS Filter + Canvas 2D, `motion`, `lucide-react`, Next.js `dynamic(..., { ssr: false })`.
- **Not Added**: PixiJS, Three.js, WebGL shaders, or MediaPipe were deliberately skipped to keep bundle weight minimal, ensure broad mobile Safari/Android WebView stability, and avoid unnecessary runtime complexity.

## Modes & Integration

- **Published & Preview**: Full interactive camera studio triggered via the existing FloatingBar (`OPEN_PHOTOBOOTH_EVENT`). Respects `resolveTemplateCapabilities`, `InvitationRuntimeContext`, and `InvitationShell`. `capabilities.ts` no longer blocks client-side `photobooth` when `backendConfigured === false` (while `photoWall`, `rsvp`, and `wishes` continue requiring backend).
- **Editor Mode**: Clicking the Photobooth button inside the editor floating bar selects `features` in the inspector and opens the studio in an explicitly labeled **Simulasi Editor** mode (`0` camera permission requests). `?camera=open` remains published-only.
- **Privacy Baseline**: Zero automatic server uploads and zero `localStorage` photo storage. Result and permission screens explicitly state: *"Foto diproses langsung di perangkatmu dan tidak otomatis diunggah."* Existing `PhotoWall.tsx` and `photo-service.ts` remain untouched for dashboard/admin compatibility.

## Verification Results

- **TypeScript (`npx tsc --noEmit`)**: PASS (0 errors).
- **ESLint (`npm run lint`)**: PASS (0 errors, 2 pre-existing unrelated `@next/next/no-img-element` warnings in `BuilderE2EHarness.tsx` and `PhotoWall.tsx`).
- **Vitest (`src/features/photobooth/photobooth.test.ts` + full suite)**:
  - New Photobooth unit/contract tests: 11/11 PASS.
  - Phase 2J runtime contract tests: 7/7 PASS.
  - Full suite: 45/47 files, 373/376 tests PASS (3 pre-existing missing `public/images/templates/balai-keraton/pendopo-arch.jpg` failures in `baseline-contract.test.ts` and `p0-stability.test.ts`).
- **Playwright Browser Verification (`scripts/photobooth-playwright-verify.mjs`)**:
  - Verified with Chromium fake media stream (`--use-fake-device-for-media-stream`, NOT physical mobile camera hardware).
  - PASS: no `getUserMedia` on load or before user click; live stream ready (`1280×960`); 8 filters, 6 frames, 4 layouts; single capture PNG (`1056×1408`) + download filename validation; live frame switch without retake; 4-shot photostrip (`1056×2112`) & 2×2 collage (`1408×1760`); `Escape` close stops active tracks (`1/1`); `NotAllowedError` fallback UI; `0px` horizontal overflow at `320px`, `390px`, `1280px`; `0` console/hydration/page errors; `0` mutating upload requests; editor simulation makes `0` camera calls.
  - Screenshots saved in `docs/photobooth-studio/evidence/` (18 files + `summary.json`).
- **Production Build (`next build`)**: `BLOCKED_ENVIRONMENT` — not executed in this shared dev-server container due to previously observed memory/CPU timeout causing container rollback.

## Known Limitations

- Real physical iOS Safari / Android Chrome / in-app WebView camera optics, rear-camera autofocus, and OS permission sheets cannot be verified inside headless Linux Chromium.
- Existing `PhotoWall` cloud upload flow remains decoupled from this local-first studio baseline by design.
- Pre-existing missing unrelated assets (`balai-keraton/pendopo-arch.jpg`) remain outside scope.
