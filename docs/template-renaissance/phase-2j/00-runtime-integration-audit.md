# Phase 2J — Section J0: Source Integrity & Runtime Call-Site Audit

## 1. Baseline Integrity & Workspace Discrepancies

- **Active templates**: 15 (`DEFAULT_TEMPLATE_VERSIONS` and `getCatalogVisibleTemplates()`).
- **Archived v1 versions**: 4 (`botanical-sage@1.0.0`, `rose-terracotta@1.0.0`, `classic-burgundy@1.0.0`, `classic-signature@1.0.0`).
- **Total versioned entries**: 19 (`TEMPLATE_VERSION_ENTRIES`).
- **Missing historical reports in workspace**: `docs/template-renaissance/` contains root audit documents plus `phase-2`, `phase-2b`, `phase-2c`, `phase-2d`, and `artifacts/`. Directories `plan-e-baseline/`, `phase-2g/`, `phase-2h/`, `phase-2i/`, and `phase-2i-r/` do **not** exist in this workspace snapshot.
- **Missing local image assets in workspace**:
  - `public/images/templates/balai-keraton/` is absent (breaks `pendopo-arch.jpg`, `silk-burgundy.jpg`, `bone-paper.jpg`, referenced by `src/modules/invitations/templates-catalog.ts:712,2166`, `src/modules/invitations/template-options.ts:36`, `src/templates/classic-burgundy-v2/styles.ts:69,90,101`, `src/templates/classic-burgundy-v2/components/BalaiOpening.tsx:17`, and `src/templates/classic-burgundy-v2/components/BalaiSectionsA.tsx:39`).
  - `public/images/templates/classic-signature-v2/` is absent (breaks `cotton-vellum.webp`, referenced by `src/templates/classic-signature-v2/components/SignatureV2Motifs.tsx:6` and `src/templates/classic-signature-v2/styles.ts:70,81`).
- **Note on baseline contract test**: `src/templates/baseline-contract.test.ts` is explicitly labeled a NEW Plan E replacement suite and is **not** recovery of the deleted Phase 2G test.
- **Git constraint**: No Git commands run, no repo initialized, no remotes/commits/pushes created.

## 2. Pre-Phase-2J vs Post-Phase-2J Call Sites

- Before Phase 2J, `resolveTemplateCapabilities()` and `normalizeInvitationRuntimeData()` had **0 production runtime call sites** (referenced only in unit tests).
- After Phase 2J:
  - `src/components/invitation/DocumentRenderer.tsx:289` calls `resolveTemplateCapabilities(...)` once per invitation render boundary.
  - `src/components/invitation/DocumentRenderer.tsx:301` calls `normalizeInvitationRuntimeData(doc, resolvedRenderMode)` once per invitation render boundary.
  - `src/components/invitation/InvitationShell.tsx:163` consumes `runtime.capabilities` (standalone fallback `resolveTemplateCapabilities(...)` only when mounted outside `DocumentRenderer`, e.g., legacy standalone route).

## 3. Feature Call-Site Matrix (20 Capability Keys)

| Feature | Manifest | Resolver | Editor | Preview | Published | Navigation | Runtime adapter | Current gap (Post-2J) |
|---|---|---|---|---|---|---|---|---|
| `cover` | Yes | Yes | `DocumentRenderer` / `InvitationShell` | Same | Same | `targetId="top"` | N/A (section) | `VERIFIED` |
| `opening` | Yes | Yes | `InvitationShell` | Same | Same | N/A | N/A (shell gate) | `VERIFIED` |
| `quote` | Yes | Yes | `DocumentRenderer` | Filtered by capability | Filtered by capability | Nav drawer item | N/A (section) | `VERIFIED` |
| `couple` | Yes | Yes | `DocumentRenderer` | Filtered by capability | Filtered by capability | Nav drawer item | N/A (section) | `VERIFIED` |
| `countdown` | Yes | Yes | `DocumentRenderer` | Filtered by capability | Filtered by capability | Nav drawer item | N/A (section) | `VERIFIED` |
| `multipleEvents` | Yes | Yes | `DocumentRenderer` | `useResolvedEvents` (no synthetic fallback) | `useResolvedEvents` | Nav drawer item | `normalizeEventsList` | `VERIFIED` |
| `loveStory` | Yes | Yes | `DocumentRenderer` | Filtered by capability | Filtered by capability | Nav drawer item | N/A (section) | `VERIFIED` |
| `imageBreak` | Yes | Yes | `DocumentRenderer` | Filtered by capability | Filtered by capability | Excluded by design | N/A (decorator) | `VERIFIED` |
| `gallery` | Yes | Yes | `DocumentRenderer` | Filtered by capability | Filtered by capability | Nav drawer item | N/A (section) | `VERIFIED` |
| `rsvp` | Yes | Yes | Read-only adapter | Simulated (no write) | Delegated service | Nav drawer item | `resolveFeatureAdapter` + capability check | `DATA_DEPENDENCY` (live Supabase staging unverified) |
| `wishes` | Yes | Yes | Read-only adapter | Simulated (no write) | Delegated service | Nav drawer item | `resolveFeatureAdapter` + capability check | `DATA_DEPENDENCY` (live Supabase staging unverified) |
| `gift` | Yes | Yes | `useDigitalGiftController` | Same | Same | Nav drawer item | Clipboard + timer cleanup | `VERIFIED` |
| `music` | Yes | Yes | No audio/autoplay | Respects `capabilities.music.visible` | Respects `capabilities.music.visible` | Drawer audio controls | `MusicProvider` | `VERIFIED` |
| `lyrics` | Yes | Yes | Disabled (`!isEditorMode`) | Respects `env.hasAudioAsset` + `lyrics` | Respects `env.hasAudioAsset` + `lyrics` | N/A | `useSyncedLyrics` / `LyricsRail` | `VERIFIED` |
| `miniGame` | Yes | Yes | `start()` blocked | Simulated score (no write) | Delegated score service | Nav drawer item (if visible) | `CatchTheLove` + `resolveFeatureAdapter` | `DATA_DEPENDENCY` (live leaderboard unverified) |
| `photobooth` | Yes | Yes | Unmounted | Capability-gated (`visible && runtimeAvailable`) | Capability-gated | Drawer action | `PhotoBooth` lazy modal | `DATA_DEPENDENCY` (live upload/service key unverified) |
| `photoWall` | Yes | Yes | Hidden/guarded | Preview notice only | External `/i/[slug]/wall` | Drawer action | `capabilities.photoWall.visible` | `DATA_DEPENDENCY` (live staging unverified) |
| `closing` | Yes | Yes | `DocumentRenderer` | Filtered by capability | Filtered by capability | Nav drawer item | N/A (section) | `VERIFIED` |
| `floatingBar` | Yes | Yes | Click-captured inspector | `FloatingBarNav` | `FloatingBarNav` (legacy bars preserved on archived v1) | Action container | `normalizeNavigationSections` | `TEMPLATE_SPECIFIC_OVERRIDE` (intentional frozen archived v1 legacy bars) |
| `footer` | Yes | Yes | `InvitationShell` | Same | Same | N/A | N/A (shell chrome) | `VERIFIED` |

## 4. Priority Gaps Addressed in Phase 2J

1. **P0 — Wire `resolveTemplateCapabilities()` & `normalizeInvitationRuntimeData()` into `DocumentRenderer` and consume in `InvitationShell`, `FloatingBarNav`, `RSVP`, `Wishes`, `CatchTheLove`, and `shared/hooks.tsx`.** (Completed.)
2. **P0 — Prevent silent capability escalation when an explicit unknown `templateVersion` is passed.** (Completed in `capabilities.ts`.)
3. **P0 — Remove synthetic preview event fallback (`"Akad Nikah & Resepsi"`) in `useResolvedEvents`.** (Completed in `shared/hooks.tsx`.)
4. **P1 — Restore focus to nav trigger on `Escape` and close-button click in `FloatingBarNav`.** (Completed.)
5. **P1 — Pause/cancel `CatchTheLove` RAF loop on `document.hidden`, skip `draw()` when offscreen, clean up gift copy timers & resize drag listeners.** (Completed.)
6. **P2 — Fix duplicate React key hazard (`EventDetails.tsx:75`) and unused import ESLint warning (`scripts/qa-and-artifacts-the-garden.mjs:1`).** (Completed.)
