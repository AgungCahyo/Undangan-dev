# 06 — Change Manifest (Living Log)

> **Status:** Unverified Non-Git Development Workspace (`/app/applet`)
> **Baseline Timestamp (UTC):** `20261228T030220Z`
> **External Backup Archive:** `/tmp/kalanikah-backup-20261228T030220Z/workspace-target-snapshot.tar.gz`
> **Backup SHA-256:** `d28aa505b83996fb67563fa521882949c0eb29080709f24af50c65df7ae2121b`

## Rollback Procedure
Restore any modified file from the verified backup archive:
```bash
tar -xzf /tmp/kalanikah-backup-20261228T030220Z/workspace-target-snapshot.tar.gz -C /app/applet <relative-path>
```

## Batch 1 — Contextual Publishing & Photobooth Batch A (Completed Locally)

| File | Before SHA-256 | After SHA-256 | Purpose |
| --- | --- | --- | --- |
| `src/components/dashboard/builder/BuilderPersonalizationStep.tsx` | `485fae939f1c498957b4cf6c7f40984d87eb027962287abf42dd897762803add` | `35cf2f51cb102cf282fac96ebfc9a727f6ea35a260fca73d1ab9f65564c20c99` | Contextual `/dashboard/[invitationId]/publish?addon=photobooth` link |
| `src/components/dashboard/builder/InvitationBuilder.tsx` | `4188343f38def477065231393c4f993f92f7a97d7a308d15025aef433704a7b0` | `c075db353f58c5e5ba2fcc27347fe1c0ded9a84543c9379c8b3f50c0b91c3887` | Contextual publish/add-on link & PhotoBooth draft status note in step 6 |
| `src/components/dashboard/operations/InvitationOperationsPanel.tsx` | `1d920026877f494e1d5299c7bfc0d195584ecfbf39891abf586e539121736ea8` | `a31a01400b5fd78a9ea70efc96efcc738c660c05ced7717bb0de95d9e2b340de` | Contextual link to invitation publish/add-on hub + natural Indonesian copy |
| `app/dashboard/[invitationId]/publish/page.tsx` | `f66d422e471a0e5a6098d0a59ddd07d5ee6407e036d33cacd27bc52f6bd8a1b2` | `79a374676241dcee0cbcbdf2b8fad54d916a2b4e9236d471b51bf4006347cf81` | Read `?addon=photobooth` & draft `features.photoBooth` flag |
| `src/components/dashboard/billing/PublishConfirmationClient.tsx` | `7799dff1cf10e6c70e21f9e2acaae1abd68d5b601370315ead41a8b9b6a3feef` | `2c6845eaa3f60ad81e8a86b27a59fef9abfe480e4aa47167c6619a2031dd6063` | Pre-select PhotoBooth add-on when requested & eligible (no auto-charge) |
| `src/components/business/ResellerPhotoAddonsPanel.tsx` | `f4a6573a9275e521924700fab6168f243ac4d084750734eb3532ca262049f727` | `83a7cc2f1a2b250c270f6dfc71e3960da4e499e7e17beb0ee2e04dba3d246394` | Locked single-invitation mode, live point balance callback & natural copy |
| `src/components/business/ResellerPublishPageClient.tsx` | `fae080272b3f577d9c259e11b2da76f9a429df654b3483a84236fc3cdcc776c4` | `6e2011d2ffaaa400fd2b5173f994abf2597a492b90829d32b8eba0fc16624890` | Inline invitation-scoped `ResellerPhotoAddonsPanel` + secondary balance link |
| `src/features/photobooth/types.ts` | `0d9a9f69dfb0591b8d5aa44be1dfe510cd162021fc641178bc41b0ebaa3b40f3` | `38641c176542e1d271265d4692e0b2e4a0bdbdbc985603a6aa6104d22c45457e` | `PhotoboothThemeResolutionSource` & optional `resolutionSource` field |
| `src/features/photobooth/presets/template-presets.ts` | `305f8a83da0602906ec80cf18d6a9ef745a1190c4f1627f5c419616a6915d427` | `fa52b21aa773adecfa9f6da00699fa46270551ed55a9af9b360320b772dc1360` | Explicit version-aware lookup (`exact-version`, `default-version`, `legacy-v1`, `fallback`) + `resolveEffectiveFrameId` |
| `src/features/photobooth/components/PhotoboothStudio.tsx` | `635b282b26543e4090ed43977c1903b7461bb850f9b06608b6b5be2916d7b4d` | `0df643978e7793da9a1b02135bd8005889254c3d41d33951705a572188395778` | Template-keyed frame selection prevents stale default frame on template switch |
| `src/features/photobooth/photobooth.test.ts` | `eecbad106acfa30791021266202212eb92195754baeecb3865f7b8cc04503c55` | `ba842ac9cb05ee35d068bdaf9d14d0ef4e7fcf4a2645112a3646f698cc878b21` | Unit tests for version provenance, archived v1, fallback & frame sync helper |

## Batch 2 — Photobooth Batches B–D (15 Template-Native Compositions) & Inline Builder Preview

| File | Before SHA-256 | After SHA-256 | Purpose |
| --- | --- | --- | --- |
| `src/features/photobooth/types.ts` | `38641c176542e1d271265d4692e0b2e4a0bdbdbc985603a6aa6104d22c45457e` | `170968699d0084a33943948ea37a5395778d47a1da0fdf513230d8e3f3acaee2` | `PhotoboothCompositionId` union + composition metadata fields |
| `src/features/photobooth/presets/template-presets.ts` | `fa52b21aa773adecfa9f6da00699fa46270551ed55a9af9b360320b772dc1360` | `bd0a084e436ec38cebdd6a30e41f795ecb306c3dfb2fb475f76451d8b334486d` | Unique `compositionId`, `mastheadLabel`, and `compositionSummary` for all 15 templates |
| `src/features/photobooth/engine/frames.ts` | *(pre-edit in backup)* | `a750b2927f8c0b24f468234138d9f587c9187fef5705fdca94e18273bdd07a42` | 15 bespoke Canvas 2D stationery compositions + `resolveActiveCompositionId` |
| `src/features/photobooth/components/PhotoboothCamera.tsx` | *(pre-edit in backup)* | `35faccb73e7b34a1dbf744a049412b0c54113daf830896be1dece2a9e84d063e` | Live non-interactive overlay reflecting real `mastheadLabel` & framing cues |
| `src/components/dashboard/builder/BuilderPhotoboothPreview.tsx` | *(new file)* | `c41472851b427c1272e289e4d037d8a3fb223954fc1b5b6ab5e90618981db483` | Zero-camera, zero-upload inline Builder Photobooth specimen preview |
| `src/components/dashboard/builder/BuilderPersonalizationStep.tsx` | `35cf2f51cb102cf282fac96ebfc9a727f6ea35a260fca73d1ab9f65564c20c99` | `f10faeb8a7aae84031810ed76a439b4a5d440bc6fb356da9e09ca27e041d173a` | Mount `BuilderPhotoboothPreview` inside PhotoBooth Tamu card (`doc.wedding.date`) |
| `src/features/photobooth/photobooth.test.ts` | `ba842ac9cb05ee35d068bdaf9d14d0ef4e7fcf4a2645112a3646f698cc878b21` | `f733ffc12c0d614472c422139e36da9dc1552a7fdab4bd5f31db800dd988f7f5` | Tests verifying 15 unique compositions, override fallback, and preview privacy |

## Batch 3 — Photobooth Modal Shell & Inner UI Chrome Adaptation

| File | Before SHA-256 | After SHA-256 | Purpose |
| --- | --- | --- | --- |
| `src/features/photobooth/presets/modal-chrome.ts` | *(new file)* | `841e76bc5ef1b015dcc81a747395305c93515658d8f111a68ecfdd447dbc1fbf` | Template-native modal chrome tokens for all 15 `compositionId`s + `getSealBorderRadius` |
| `src/features/photobooth/components/PhotoboothStudio.tsx` | `0df643978e7793da9a1b02135bd8005889254c3d41d33951705a572188395778` | `5c0465eec71b9c4c90c58017a7550005b56738eb5b9c326a84a2166319253ee1` | Adaptive backdrop, desktop-only corner ornaments (all 8 ornament types), `rounded-none md:rounded-[var(--pb-dialog-radius)]`, monogram seal header, `eyebrowLabel`, button radius |
| `src/features/photobooth/components/PhotoboothPermissionState.tsx` | *(pre-edit in backup)* | `1e6571fe145f9a43cc231eee503116f498147322a5d16e0e30690fe626153619` | Template-shaped seal badge, `eyebrowLabel`, `themeName`, `compositionSummary`, adaptive CTA typography & radius |
| `src/features/photobooth/components/PhotoboothErrorState.tsx` | *(pre-edit in backup)* | `8db8d3ddf29b490e692dbb3116fcb2504565caffda3f4438d28c2315a3b3c2f2` | Seal-shaped alert badge + adaptive hint box and button border radii |
| `src/features/photobooth/components/PhotoboothFramePicker.tsx` | *(pre-edit in backup)* | `b1e019c5dce91a54f339e64e2757da654da3e77dd9e5282eddfefaa29b5350e9` | Template-specific mini SVG frame previews, `(Tema)` / `Tema` indicator, adaptive control radii |
| `src/features/photobooth/components/PhotoboothToolbar.tsx` | *(pre-edit in backup)* | `264150281cd12521aa6816299ea129c844075679b2f6f2015b715489ebc7f507` | Adaptive `controlBorderRadius` on gallery, timer, switch-camera, and desktop capture controls |
| `src/features/photobooth/components/PhotoboothResult.tsx` | *(pre-edit in backup)* | `1b0106c8f72012750aaf254284ecdd9503ae19cd2cb8e14efb7a882b66e6f21a` | Adaptive `controlBorderRadius` on wall submit, download, retake, and close buttons |
| `src/features/photobooth/photobooth.test.ts` | `f733ffc12c0d614472c422139e36da9dc1552a7fdab4bd5f31db800dd988f7f5` | `69809116db09228e46bee8ff8c8e95362649493005829ad517e561d19e76fd50` | Added test covering modal chrome tokens, eyebrows, ornaments, and radii across all 15 templates |

## Batch 4 — Standalone `/booth`, Tenant Booth Canvas & Remaining Booth Controls

| File | Before SHA-256 | After SHA-256 | Purpose |
| --- | --- | --- | --- |
| `app/booth/page.tsx` | *(pre-edit in backup)* | `6155a111be4ab7e2e28ae81e561c7ebc030bfc3004318e29ce7991f47ac93ec4` | Support `?template=`, `?version=`/`?v=`, `?couple=`, `?date=` params + template-matched backdrop canvas |
| `src/components/invitation/TenantBoothClient.tsx` | *(pre-edit in backup)* | `f48157af71efb32f6e66616c0726139f5cd03b315c7a8b0c42496e9d4f09daf9` | Template-matched backdrop canvas behind `/i/[slug]/booth` modal portal |
| `src/features/photobooth/components/PhotoboothLayoutPicker.tsx` | *(pre-edit in backup)* | `95a0ec2c8175ca26deb8bd3e8b18a0f389ee7ae02ddbb76cbfc842246efda6a5` | Apply `chrome.controlBorderRadius` to layout grid cards and thumbnail tiles |
| `src/features/photobooth/components/PhotoboothFilterPicker.tsx` | *(pre-edit in backup)* | `b927a6d4e1e31ced24827ee06f8d29c5c5e9c899deeb999833d4296b6874682e` | Apply `chrome.controlBorderRadius` to filter grid cards and color swatches |
| `src/features/photobooth/components/PhotoboothSlotStrip.tsx` | *(pre-edit in backup)* | `9e77e3fb0a448ae0973f9bb55d603c9dd202fa3beab12fe3431ff54c9d95088b` | Apply `chrome.controlBorderRadius` to slot thumbnails and compose CTA button |
| `src/features/photobooth/components/PhotoboothCountdown.tsx` | *(pre-edit in backup)* | `8525229703154e375b7e91715cb083bf66e95a5bf107f923e8bd6d4866320401` | Apply template `sealShape`, `controlBorderRadius`, and `headingFont` to countdown overlay |
| `src/features/photobooth/components/PhotoboothStudio.tsx` | `5c0465eec71b9c4c90c58017a7550005b56738eb5b9c326a84a2166319253ee1` | `ad9552a3ac54dafdbffce6593fcbb65402d0d6a6bd07f573a6b86db39d816412` | Pass `sealShape`, `controlBorderRadius`, and `headingFont` to `PhotoboothCountdown` |
| `src/features/photobooth/photobooth.test.ts` | `69809116db09228e46bee8ff8c8e95362649493005829ad517e561d19e76fd50` | `538ce8c241785cd64822f24c90a905a0ccc28f6099c39b156ae8bea280dc248e` | Added test covering `/booth`, `TenantBoothClient`, pickers, slot strip, and countdown chrome |

## Verification Results (After Batch 4)
- **Vitest (focused):** `npx --no-install vitest run src/features/photobooth/photobooth.test.ts src/features/photobooth/wall-integration.test.ts` → **2 files passed, 27 tests passed** (19 in `photobooth.test.ts`, 8 in `wall-integration.test.ts`). Expected stderr: `Missing Supabase credentials`.
- **TypeScript:** `npx --no-install tsc --noEmit` → **exit 0 (`TSC_OK`)**.
- **ESLint (Batch 4 files):** `npx --no-install eslint ...` → **exit 0 (`ESLINT_OK`)**.
- **Not executed / unavailable in container:**
  - Live Supabase DB queries & RLS enforcement (missing credentials)
  - Live Midtrans Snap checkout / webhook verification (missing credentials)
  - Live reseller point deduction via `/api/business/points/addons` (missing credentials)
  - Playwright Chromium visual screenshot QA across all 15 templates (binary absent)
  - Real-device camera hardware & actual Canvas export inspection

## Remaining External-Environment Verification Only
- Visual browser screenshot review across all 15 rendered Photobooth modal states, `/booth`, `/i/[slug]/booth`, and outputs once Playwright Chromium / staging environment is available.
- Live authenticated end-to-end tests against Supabase, Midtrans Sandbox, and reseller point ledger.

## Batch 5 — Complete Guest Experience Theming (T0–T7)

- **Workspace Status**: Controlled non-Git development workspace `/app/applet`. Authoritative Git repo, Playwright Chromium, live Supabase, live Midtrans, and real-device camera unavailable.
- **T0 Documentation Created** (under `docs/guest-experience-theming/`):
  - `00-t0-photo-button-trace.md`
  - `01-guest-surface-inventory.md`
  - `02-template-theme-propagation-audit.md`
  - `03-completion-matrix.md`
- **Verification**:
  - `npx --no-install vitest run src/features/photobooth/photobooth.test.ts src/features/photobooth/wall-integration.test.ts src/lib/guest-experience-theme.test.ts`: **32/32 passed** (3 test files).
  - `npx --no-install tsc --noEmit`: **exit 0**.
  - `npx --no-install eslint <modified files>`: **0 errors** (2 existing `@next/next/no-img-element` warnings in `PhotoWall.tsx`).
- **Files Created / Modified & SHA-256**:
  - `04524228442af2aeff423e7a15d95e7d0d8ff947cfe2f2662d73346ce822c4b1` `src/lib/guest-experience-theme.ts`
  - `390aa7cebd6571beb184b0540af91edf604603e18c3567110e53c813570760c4` `src/lib/guest-experience-theme.test.ts`
  - `d9b5746848f4dc9fe869b24b225faf7a942f763445cd11fde4c1d52bb681b7ad` `src/components/invitation/GuestExperienceWelcome.tsx`
  - `668060c69b1b0f773868a68a8dfd4f8bb01dca5e1dbb2aeb9ced66490b3a6352` `src/components/invitation/DocumentGuestInvitationView.tsx`
  - `5e1a45c84bdd74042bb4d9356a2f5819f5303f8bf25a335f8163026ce779c415` `src/components/invitation/DocumentInvitationView.tsx`
  - `26991737a3a3a08882c46a181e2f5efc368dbedb762d2dbf4ac45cc3ce5d95a8` `src/components/invitation/LegacyRootGuestView.tsx`
  - `dde5a6b036d5d200a08059fa7ffd093b9a0b381ddfd043a4d509bd89300ceae5` `src/components/LyricsRail.tsx`
  - `ee3a77451aa16320fe6f2781cd0c04827e8c3b5c31ce0943441a2c043927240e` `src/components/ThemeSwitcher.tsx`
  - `e77a8e0e8a248957cd3bc8c33a03965977b9d58cd91c869209b51cbc7e4fbe56` `src/components/PhotoBooth.tsx`
  - `3f301eb36ae667b5e0095fbb1b17be73c66e556b95b4205ab1674d0fbe0bd6c` `src/components/photobooth/PhotoWall.tsx`
  - `8d774d550d08fb28f88c40771dec20fdbd13d97e7c83e4065bfb84e97d69e9b2` `src/components/CatchTheLove.tsx`
  - `43036504cc6e5af9bf952eaa49f0c82a05ad3d9f128806baf81d74d6b92b4f82` `src/templates/shared/hooks.tsx`
  - `722b189d7875227fdbc0a7a13c0f41372586a5e2daad9314b31b36936c298ee8` `src/features/photobooth/components/PhotoboothToolbar.tsx`
  - `83821e4a1cfa286f29161dad29eef38fdecf347fa9198279f08eb3526669464c` `src/features/photobooth/components/PhotoboothResult.tsx`
  - `c93809719f08701777012fd7200d9a447acc8ecc6615b5c79e24bfef30008896` `src/features/photobooth/components/PhotoboothPermissionState.tsx`
  - `e4c13b41d9a1150ecfce1790c45d16081cc20981d9a0c431bbd043fce8d5a751` `src/features/photobooth/components/PhotoboothErrorState.tsx`
  - `7eddd80300a9aa5903088569909cf9ff9d47ed36a50579c256e01878a12f7335` `src/features/photobooth/components/PhotoboothStudio.tsx`
  - `d9cd28e3273bbab20a013afcb6c8028b981d1a2fc77dc2b2e64cb28874c27b63` `app/booth/page.tsx`
  - `6e74a9695bdb172eed6df7894faf4804c14706f4a34120e78be342af26332293` `app/photowall/page.tsx`
  - `83db2de930d2a197577b48cd428f60f068b9b643f281f9f32c6028c47816fd35` `app/i/[slug]/page.tsx`
  - `c18de8ed599b6909982b79b7606ca3b1df299ba43740df957b604a1486a09177` `app/i/[slug]/[guest]/page.tsx`

## Batch 6 — Root-Cause Polarity & Palette Fix (Celebration Screenshots)

- **Root Cause Confirmed from Real Screenshots**: `src/features/photobooth/presets/template-presets.ts` had hardcoded `isDarkTheme: true` and muted dark-brown/peach palettes for 10 light templates (notably `the-celebration`: `#1D1412` / `#C87D64` / white text, causing the broken white offset shadow behind the permission card and invisible white overlay text on bright backgrounds).
- **Fixed**:
  - Aligned all 15 templates in `src/features/photobooth/presets/template-presets.ts` with real invitation polarities, palettes, and `var(--font-*)` font stacks (`the-celebration`: `#FFF6E0` buttercream, `#FFFDF7` surface, `#1C1815` ink, `#E03E1A` coral, `#FFC928` marigold soft tint, `Unbounded` / `Chivo`, `isDarkTheme: false`; `editorial-gold`, `botanical-sage`, `minimal-ivory`, `rose-terracotta`, `classic-signature`, `the-heritage`, `the-magazine`, `the-garden`, `the-riviera`, `the-letter`, `the-atelier` all light; only `coastal-navy`, `classic-burgundy`, `the-noir` dark).
  - Upgraded `PhotoboothCamera.tsx` with dedicated `celebration-confetti-arch` high-contrast poster live overlay (marigold dashed frame, coral top badge pill, crisp cream/espresso bottom caption strip) plus dark scrim pill caption readability fallback for all other templates.
  - Updated `PhotoboothStudio.tsx` header/close button, `PhotoboothPermissionState.tsx` marigold badge seal, `PhotoboothToolbar.tsx` shutter button, and `engine/frames.ts` exported Canvas 2D frame for `the-celebration`.
  - Added polarity & Celebration palette/font regression test in `src/features/photobooth/photobooth.test.ts`.
- **Verification**:
  - `npx --no-install vitest run src/features/photobooth/photobooth.test.ts src/features/photobooth/wall-integration.test.ts src/lib/guest-experience-theme.test.ts`: **33/33 passed**.
  - `npx --no-install tsc --noEmit`: **exit 0**.
  - `npx --no-install eslint` on modified files: **0 errors, 0 warnings**.
- **Files Modified & SHA-256**:
  - `adb7d2055b4d8c14a0a8858b4bec2a9d3ff67b89ae8fa75ceec9c376201372ef` `src/features/photobooth/presets/template-presets.ts`
  - `64a7dd406c91a11fa0f91e861c8166137b4a16f71345c97765f09968669f91d5` `src/features/photobooth/components/PhotoboothCamera.tsx`
  - `8d296b6bbc8a8aeafd5d34847d7cc1357400c89d09c213fa97192012cc901549` `src/features/photobooth/components/PhotoboothStudio.tsx`
  - `c799000039d533a484b8c010832a3078e5b447c3a32c74a6d4998291cf3f6cb6` `src/features/photobooth/components/PhotoboothToolbar.tsx`
  - `56ceb9899a67bd284db4a9eccb82cc6038a3b926289359c31ab948cfaf924851` `src/features/photobooth/components/PhotoboothPermissionState.tsx`
  - `d084ba0b1ff354e852736d4725bf16f1a773036c514d74aea4b3f7399c5add77` `src/features/photobooth/engine/frames.ts`
  - `9c4c2c4766c13143adc04318b8958a142e20e2045191656239b5ea9718cac812` `src/features/photobooth/photobooth.test.ts`
