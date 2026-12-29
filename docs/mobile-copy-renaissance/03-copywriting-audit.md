# 03 — Copywriting Audit

Audit of user-facing Indonesian product language against MC7 terminology standards and tone rules (warm, clear, direct, mature, non-technical, consistent `"Anda"`).

## Codebase Pronoun & Consistency Scan (outside `src/templates/`)
- `"Anda"` string literals: **69**
- `"kamu"` / `"undanganmu"` / `"akunmu"` / `"tamumu"` / `"perangkatmu"` string literals: **9**
- Technical / English leaks found in template defaults & shared guest components (details below).

## Preferred Terminology Gaps

| Concept | MC7 Preferred Term | Current Drift Found | Locations |
|---|---|---|---|
| Personal billing summary | `Ringkasan pembayaran` | `Paket & Pembayaran` | `BillingClient.tsx` |
| Reseller balance | `Sisa poin` | `Poin tersedia` / `Saldo poin tersedia` | `ResellerPointsPanel.tsx`, `ResellerAdminTab.tsx` |
| Shared client workspace | `Persiapan undangan` | `Ruang persiapan undangan` | `CustomerAssistedEditorClient.tsx` |
| Autosave success | `Tersimpan` | `Tersimpan otomatis` | `CustomerAssistedEditorClient.tsx:1504` |
| Add-on label (personalization) | `Tambahan Opsional` (note baseline test conflict) | `Tambahan Opsional` in code vs `Add-on Opsional` asserted in `legacy-cleanup.test.ts:55` | `BuilderPersonalizationStep.tsx:1134`, `legacy-cleanup.test.ts:55` |
| Guest welcome eyebrow | Warm Indonesian | `PRESENTED FOR · ${greetingLabel}` (cinema variant) | `GuestExperienceWelcome.tsx:214` |
| Magazine open hint | Indonesian | `Open to read the full edition` | `src/templates/shared/default-copy.ts:49` |
| Couple section fallback | `Pasangan` | `Couple` | `src/components/Couple.tsx` |
| Gallery / AutoScroll aria-labels | Indonesian | `Open ...`, `Close gallery`, `Previous photo`, `Next photo`, `Pause auto scroll`, `Resume auto scroll` | `src/components/Gallery.tsx`, `src/components/AutoScroll.tsx` |
| Footer copyright / credit | Natural Indonesian while preserving attribution | `All rights reserved.` / `Made with ♡ by` | `src/components/Footer.tsx` |
| Photobooth timer unit | `3 dtk` (unambiguous) | `3d` | `PhotoboothToolbar.tsx` |
| Photobooth / Wall pronouns | Consistent `Anda` | `Nama kamu (opsional)`, `perangkatmu`, `kamu` | `PhotoboothResult.tsx`, `PhotoboothPermissionState.tsx` |
| Publish confirmation pronouns | Consistent `Anda` | Mixes `Anda` (lines 262, 757, 946) and `kamu` / `Undanganmu` (lines 463, 637) | `PublishConfirmationClient.tsx` |
| Platform Admin technical copy | Calm Indonesian operational wording | References `migrasi 033`, `migrasi 035`, `migrasi 036`, `migrasi 042`, `idempoten`, `fallback`, `Pending` | `ResellerAdminTab.tsx`, `MusicLibraryAdminTab.tsx` (acceptable for super-admin diagnostics, polish phrasing without dropping actionable info) |

## Issue Details

### C-01: English opening hint in `the-magazine`
- **Actual route:** `/i/[slug]` (when template = `the-magazine`), `/templates/the-magazine`
- **Actual rendered component:** `src/templates/shared/default-copy.ts:49`
- **User context:** Indonesian wedding guest opening invitation cover
- **Viewport:** All
- **Current problem:** `"Open to read the full edition"` is in English while 14 other templates use Indonesian.
- **Reproducible evidence:** `src/templates/shared/default-copy.ts:49`
- **Proposed change:** Update to `"Buka untuk membaca edisi lengkap"`.
- **Risk:** Low — check `src/templates/templates.test.ts` expectations if any assert exact copy.
- **Acceptance criteria:** All 15 templates default to natural Indonesian opening copy.

### C-02: Mixed `"Anda"` vs `"kamu"` in publishing & photobooth flows
- **Actual route:** `/dashboard/[id]/publish`, `/dashboard/billing`, `/i/[slug]/booth`
- **Actual rendered component:** `PublishConfirmationClient.tsx`, `BillingClient.tsx`, `PhotoboothResult.tsx`, `PhotoboothPermissionState.tsx`
- **User context:** Personal users paying for publication and guests using PhotoBooth
- **Viewport:** All
- **Current problem:** Shifts between formal `"Anda"` and casual `"kamu"` inside the same screen.
- **Reproducible evidence:** `PublishConfirmationClient.tsx:262,637,757`; `BillingClient.tsx` empty state.
- **Proposed change:** Standardize on warm, respectful `"Anda"` across actions, billing, errors, and instructions, keeping MC7 product title `"Undanganmu"` for the personal dashboard.
- **Risk:** Low.
- **Acceptance criteria:** Zero mixed `"Anda"`/`"kamu"` shifts within publishing, billing, or photobooth screens.

### C-03: Guest welcome cinema English prefix
- **Actual route:** `/i/[slug]?to=...` (`the-noir`)
- **Actual rendered component:** `src/components/invitation/GuestExperienceWelcome.tsx:214`
- **User context:** Guest opening `the-noir` invitation
- **Viewport:** All
- **Current problem:** `"PRESENTED FOR · ${greetingLabel}"` leaks English onto ordinary Indonesian guest welcome card.
- **Reproducible evidence:** `GuestExperienceWelcome.tsx:214`
- **Proposed change:** Replace with `"DIPERSEMBAHKAN UNTUK · ${greetingLabel}"` (keeps cinematic editorial identity in natural Indonesian).
- **Risk:** Low.
- **Acceptance criteria:** Guest welcome card greets guests in natural Indonesian across all 15 templates.

### C-04: Centralized product copy dictionary missing
- **Actual route:** Platform-wide
- **Actual rendered component:** Hardcoded strings scattered across dashboard, builder, guests, billing, reseller, client workspace
- **User context:** All users
- **Viewport:** All
- **Current problem:** Same concepts use multiple labels (`Paket & Pembayaran` vs `Ringkasan pembayaran`, `Poin tersedia` vs `Sisa poin`, `Tersimpan otomatis` vs `Tersimpan`).
- **Reproducible evidence:** MC0 grep audit across `src/components/`.
- **Proposed change:** Introduce `src/config/product-copy.ts` as single source of truth for MC7 labels and wire key surfaces to it.
- **Risk:** Low.
- **Acceptance criteria:** Core navigation, builder, guest, publishing, and reseller labels come from `src/config/product-copy.ts`.
