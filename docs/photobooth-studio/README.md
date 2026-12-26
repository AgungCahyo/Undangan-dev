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
- **Photo Wall Integration (`IMPLEMENTED — LIVE VERIFICATION PENDING`)**: Opt-in submission wired through `src/features/photobooth/engine/wall-upload.ts` and existing `uploadPhoto` (`src/lib/photobooth/photo-service.ts`) → `POST /api/photobooth/submit`.
  - **Privacy & Mode Rules**: Zero automatic server uploads and zero `localStorage` photo storage. Explicit unchecked consent checkbox required. `editor` and `preview` simulate cleanly (`0` mutations). `published` gates on Supabase configuration, capability, and entitlement.
  - **Format Parity**: Local **Unduh Foto** stays PNG; Photo Wall uploads convert via `convertResultToUploadJpegBlob()` to `image/jpeg` ≤ 2 MB (`MAX_PHOTOBOOTH_BYTES`) matching Storage bucket policy.
  - **Retry & Cleanup Safety**: Uses a stable `wallSubmissionIdRef` UUID per composed photo result so retrying after a network drop reuses the same Storage path and primary key (`23505`/`409` treated as `already-sent` with zero duplicates). Client-side Storage removal is skipped on ambiguous network exceptions, `409`, and `>= 502` responses so an authenticated owner/moderator cannot accidentally delete a committed DB row's object; server-side `cleanupUploadedPhoto` remains authoritative for pre-commit validation/DB failures.

## Verification Results

- **TypeScript (`npx tsc --noEmit`)**: PASS (0 errors).
- **ESLint (`npm run lint`)**: PASS (0 errors, 2 pre-existing unrelated `@next/next/no-img-element` warnings in `BuilderE2EHarness.tsx` and `PhotoWall.tsx`).
- **Vitest (`src/features/photobooth/` + `src/templates/phase2j-runtime.test.ts`)**: PASS (covers filter/frame/layout/studio privacy, mode gating, consent, JPEG contract, `pending`/`approved` mapping, idempotent `submissionId` retry, `409` handling, and cleanup safety).
- **Playwright Browser Verification (`scripts/photobooth-playwright-verify.mjs` & `scripts/photobooth-wall-e2e.mjs`)**:
  - Verified with Chromium fake media stream (`--use-fake-device-for-media-stream`, NOT physical mobile camera hardware).
  - Preview/Editor simulation, `0px` horizontal overflow (`320px`/`390px`/`1280px`), retry without retake, double-click deduplication, and independent Download verified.
  - Published network flow tested via **browser-intercepted mocks** only (not live DB writes).
- **Production Build (`next build`)**: `BLOCKED_ENVIRONMENT` — not executed in this shared dev-server container due to previously observed memory/CPU timeout causing container rollback.

## Known Limitations

- Real physical iOS Safari / Android Chrome / in-app WebView camera optics, rear-camera autofocus, and OS permission sheets cannot be verified inside headless Linux Chromium.
- **Live Supabase staging upload & moderation verification is pending**: No `.env.local` or identified disposable staging database/admin moderation session is available in this environment, so no test writes were executed against the connected Supabase instance.
- `anon` has no `DELETE` policy on `storage.objects` (`043_fix_photo_upload_permissions.sql`), so server-side `cleanupUploadedPhoto` in `POST /api/photobooth/submit` is the authoritative orphan cleanup on pre-commit failures.
- Pre-existing missing unrelated assets (`balai-keraton/pendopo-arch.jpg`) remain outside scope.
