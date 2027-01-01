# 01 — Baseline Manifest

> **Status:** Unverified Non-Git Development Workspace (`/app/applet`)
> **Baseline Timestamp (UTC):** `20261228T030220Z`

## 1. Key Package Versions (`package.json`)

| Package | Version |
| --- | --- |
| `next` | `16.3.1` |
| `react` / `react-dom` | `19.2.8` |
| `typescript` | `^5` |
| `tailwindcss` | `^4` |
| `@supabase/supabase-js` | `^2.112.3` |
| `@supabase/ssr` | `^0.12.7` |
| `zod` | `^4.6.7` |
| `motion` | `^13.1.0` |
| `gsap` | `^3.15.1` |
| `lucide-react` | `^1.31.0` |
| `vitest` | `^3.2.7` |
| `@playwright/test` | `^1.66.1` |
| `eslint` | `^9` |

## 2. NPM Scripts

- `dev`: `next dev -p 3000 -H 0.0.0.0`
- `build`: `next build`
- `start`: `next start`
- `lint`: `eslint`
- `test`: `vitest run`
- `test:e2e`: `playwright test`
- `test:e2e:list`: `playwright test --list`

## 3. Baseline Test & Tooling Status

- **Focused Photobooth Vitest baseline:**
  - Command: `npx --no-install vitest run src/features/photobooth/photobooth.test.ts src/features/photobooth/wall-integration.test.ts`
  - Result: **2 files passed, 21 tests passed** (13 in `photobooth.test.ts`, 8 in `wall-integration.test.ts`).
  - Expected stderr in container: `Missing Supabase credentials`.
- **Pre-existing unrelated test failures noted:** `p0-stability.test.ts` / `baseline-contract.test.ts` reference missing `public/images/templates/balai-keraton/`.
- **Previous Platform Renaissance W1–W9 baseline:** Already applied in `/app/applet` and verified with `tsc --noEmit`, `eslint`, and HTTP `200` route smoke checks. Preserved without overwriting prior docs under `docs/platform-renaissance/`.

## 4. Baseline File SHA-256 Hashes (Pre-Edit)

| SHA-256 | Path |
| --- | --- |
| `d6edb24f3fe68295a747059354592f0fecfeded61b4fe666038f6f58698c86e1` | `src/templates/registry.ts` |
| `0d9a9f69dfb0591b8d5aa44be1dfe510cd162021fc641178bc41b0ebaa3b40f3` | `src/features/photobooth/types.ts` |
| `305f8a83da0602906ec80cf18d6a9ef745a1190c4f1627f5c419616a6915d427` | `src/features/photobooth/presets/template-presets.ts` |
| `b54a0b392c997deb31199550ab9b5cbcec84407635dc1b3a26aca61875277622` | `src/features/photobooth/presets/frame-presets.ts` |
| `635b282b26543e4090ed43977c1903b7461bb850f9b06608b6b5be2916d7b4d` | `src/features/photobooth/components/PhotoboothStudio.tsx` |
| `eecbad106acfa30791021266202212eb92195754baeecb3865f7b8cc04503c55` | `src/features/photobooth/photobooth.test.ts` |
| `4188343f38def477065231393c4f993f92f7a97d7a308d15025aef433704a7b0` | `src/components/dashboard/builder/InvitationBuilder.tsx` |
| `485fae939f1c498957b4cf6c7f40984d87eb027962287abf42dd897762803add` | `src/components/dashboard/builder/BuilderPersonalizationStep.tsx` |
| `7799dff1cf10e6c70e21f9e2acaae1abd68d5b601370315ead41a8b9b6a3feef` | `src/components/dashboard/billing/PublishConfirmationClient.tsx` |
| `7152a68cd35a3057487c63a916b0a3fb8466c061be71b556bf44d47f0496633c` | `src/components/business/ResellerPublishDialog.tsx` |
| `fae080272b3f577d9c259e11b2da76f9a429df654b3483a84236fc3cdcc776c4` | `src/components/business/ResellerPublishPageClient.tsx` |
| `f4a6573a9275e521924700fab6168f243ac4d084750734eb3532ca262049f727` | `src/components/business/ResellerPhotoAddonsPanel.tsx` |
| `23f0fa8d67b067176c16ef520a96ee254a975b72215a9b742720b79341b96f71` | `src/components/business/BusinessDashboardClient.tsx` |
| `75aceb6a520fceeba4840b5e2f60d53bc9e9186b1a4d7b2b0db09d915f79939f` | `app/dashboard/[invitationId]/page.tsx` |
| `f66d422e471a0e5a6098d0a59ddd07d5ee6407e036d33cacd27bc52f6bd8a1b2` | `app/dashboard/[invitationId]/publish/page.tsx` |
