# Template Copy & Schema Leakage Root-Cause Report

## 1. Root Cause of `"Ketuk segel untuk membuka"` Leakage

The seal-specific prompt leaked onto non-seal templates from **four distinct sources** — NOT CSS hiding or template hardcoding inside non-seal covers:

| # | Location | Previous Behavior | Fix Applied |
|---|---|---|---|
| 1 | `src/modules/invitations/schema.ts` | Zod default for `cover.openHint` was `"Ketuk segel untuk membuka"` | Changed `.default("Ketuk segel untuk membuka")` → `.default("")` |
| 2 | `src/modules/invitations/starter.ts` | Hardcoded fallback `base.cover.openHint \|\| "Ketuk segel untuk membuka"` | Replaced with `resolveTemplateOpenHint(designSystem.id, base.cover.openHint)` |
| 3 | `src/templates/shared/hooks.tsx` | `useResolvedOpening` fell back to `"Ketuk segel untuk membuka"` | Replaced with `resolveTemplateOpenHint(...)` |
| 4 | `src/modules/invitations/seeds/nadia-dimas.ts` & `src/modules/invitations/templates-catalog.ts` | `nadiaDimasDocument` seeded `"Ketuk segel untuk membuka undangan"`; non-seal demo docs for `rose-terracotta` and `classic-burgundy` hardcoded `"Ketuk segel untuk membuka"` | Cleared `nadia-dimas.ts` `cover.openHint` to `""`; updated `rose-terracotta` and `classic-burgundy` catalog demo docs to `"Buka Undangan"` |

---

## 2. Classification of `"THE CELEBRATION OF"`

- **Origin:** `src/modules/invitations/seeds/nadia-dimas.ts` (`cover.label: "THE CELEBRATION OF"`).
- **Classification:** **Document content** (NOT a shared template fallback, NOT a schema default, NOT hardcoded duplication inside templates).
- **Why it appeared on 15/15 covers during audit:** `/e2e/template-compare` feeds `nadiaDimasDocument` into every template.
- **Action taken:** **Intentionally retained untouched.** It is user/seed document content and is directly asserted by `tests/e2e/smoke.spec.ts` (line 65).

---

## 3. Template-Aware Default Copy Architecture

Created **`src/templates/shared/default-copy.ts`** as the single source of truth for opening hint defaults:

- `TEMPLATE_DEFAULT_COPY: Record<TemplateId, TemplateDefaultCopyConfig>`
- `NEUTRAL_OPEN_HINT_FALLBACK = "Buka Undangan"`
- `templateHasSealInteraction(templateId?)`
- `getTemplateDefaultOpenHint(templateId?)`
- `resolveTemplateOpenHint(templateId, explicitOpenHint)` — **preserves any non-empty user-customized `openHint` verbatim** and only supplies template defaults when blank/absent.

### Seal vs Non-Seal Matrix (All 15 Catalog Templates)

| Template ID | Has Genuine Seal? | Default `openHint` |
|---|---|---|
| `editorial-gold` | **Yes** | `Ketuk segel untuk membuka` |
| `classic-signature` | **Yes** | `Ketuk segel untuk membuka` |
| `the-letter` | **Yes** | `Ketuk segel lilin untuk membuka amplop` |
| `botanical-sage` | No | `Ketuk untuk membuka undangan` |
| `minimal-ivory` | No | `Ketuk untuk membuka` |
| `rose-terracotta` | No | `Buka Undangan` |
| `coastal-navy` | No | `Buka Undangan` |
| `classic-burgundy` | No | `Buka Undangan` |
| `the-heritage` | No | `Ketuk tombol di atas untuk membuka surat undangan` |
| `the-magazine` | No | `Open to read the full edition` |
| `the-garden` | No | `Ketuk untuk membuka lembaran undangan` |
| `the-riviera` | No | `Ketuk untuk membuka kartu perjalanan kami` |
| `the-atelier` | No | `Masuk untuk melihat katalog acara & cerita kami` |
| `the-noir` | No | `Ketuk untuk memulai pemutaran` |
| `the-celebration` | No | `Sobek tiket untuk masuk` |

*Legacy `src/components/Opening.tsx` (`agung-tika`) retains its original seal behavior and was left untouched.*

---

## 4. Verification & Parity

- **Before telemetry (`before-telemetry.json`):** `botanical-sage`, `coastal-navy`, and `the-noir` all rendered `"Ketuk segel untuk membuka undangan"`.
- **After telemetry (`after-telemetry.json`):**
  - `classic-signature`: `hasSegelText: true` (`"Ketuk segel untuk membuka"`)
  - `editorial-gold`: `hasSegelText: true` (`"Ketuk segel untuk membuka"`)
  - `the-letter`: `hasSegelText: true` (`"Ketuk segel lilin untuk membuka amplop"`)
  - `botanical-sage`: `hasSegelText: false` (`"Ketuk untuk membuka undangan"`)
  - `coastal-navy`: `hasSegelText: false` (`"Buka Undangan"`)
  - `the-noir`: `hasSegelText: false` (`"Ketuk untuk memulai pemutaran"`)
  - `the-celebration`: `hasSegelText: false` (`"Sobek tiket untuk masuk"`)
- **Automated unit tests (`src/templates/phase2-foundation.test.ts`):** Cover non-seal defaults, genuine seal defaults, custom text preservation, legacy documents without explicit copy, and editor/public parity (all passing inside `41/41` files, `331/331` tests).
- **Existing published invitations:** Unchanged. Non-blank `cover.openHint` values stored in existing documents are returned verbatim.
