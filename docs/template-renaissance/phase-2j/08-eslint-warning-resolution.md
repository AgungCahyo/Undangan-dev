# Phase 2J — J8: ESLint Warning Resolution

## 1. Before vs After

- **Before Phase 2J**: `npm run lint` — 0 errors, **3 warnings**.
- **After Phase 2J**: `npm run lint` (`exit 0`) — 0 errors, **2 warnings**.

## 2. Resolved Warning

- `scripts/qa-and-artifacts-the-garden.mjs:1:36` — `@typescript-eslint/no-unused-vars` (`readFileSync`).
- **Fix**: removed the unused `readFileSync` import.

## 3. Remaining Warnings (Justified, Kept Without Broad Disables)

1. `src/components/e2e/BuilderE2EHarness.tsx:187:19` — `@next/next/no-img-element`.
   - Uses `resolvePreviewImageUrl(src, 384)` (line 188), which routes local `/images/**` and configured Supabase public URLs through `/_next/image?url=...&w=384&q=75`. Replacing with `<Image>` would double-proxy URLs; left as-is without `eslint-disable`.
2. `src/components/photobooth/PhotoWall.tsx:483:27` — `@next/next/no-img-element`.
   - Uses `resolvePreviewImageUrl(photoUrl(p.storage_path), 384)` (line 484) for the same reason.
