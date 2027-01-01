# Catalog Integrity Report — Phase 2A

## 1. Verified Metadata Inconsistencies Fixed

| Issue | Files Updated | Change |
|---|---|---|
| `rose-terracotta` display naming (`"Rose Gold"` → `"Rose Terracotta"`) | `src/modules/invitations/templates-catalog.ts`, `src/modules/invitations/template-options.ts`, `src/templates/rose-terracotta/template.config.ts`, `src/templates/rose-terracotta/components/RoseOpening.tsx`, `tests/e2e/templates-independence.spec.ts`, `tests/e2e/floating-elements.spec.ts`, `tests/e2e/templates-comprehensive.spec.ts` | Display label updated to `"Rose Terracotta"` (highlight `"Tema Terracotta"`). **Did NOT rename** the `rose-gold` color palette label in `src/data/theme.ts` to protect palette compatibility. |
| `coastal-navy` classification (`"minimal"` → `"classic"`) | `src/modules/invitations/templates-catalog.ts`, `src/modules/invitations/template-options.ts`, `src/templates/coastal-navy/template.config.ts` | Reclassified from `minimal` → `classic` (`"Klasik"`). |
| Stale `agungTikaDocument` reference in catalog demo definitions | `src/modules/invitations/templates-catalog.ts` | Removed `import { agungTikaDocument } from "./seeds/agung-tika"`. Created `makeEditorialGoldCatalogDocument()` cloned from `nadiaDimasDocument` with neutral **Laras & Ardian** demo data and genuine seal `openHint`. Migrated `makeClassicBurgundyDocument()` and `makeClassicSignatureDocument()` off `agungTikaDocument` onto `nadiaDimasDocument` wrapped with `ensureCoreTemplateSections(...)` (preserving `digital_gift` and `#wishes` parity). |

### Protection of Legacy `agung-tika`
- `src/modules/invitations/seeds/agung-tika.ts` remains **completely intact** for legacy `/agung-tika`, `/agung-tika/[guest]`, and `/i/agung-tika` rendering and existing tests.
- Verified via `src/templates/phase2-foundation.test.ts` that `templates-catalog.ts` no longer references `agungTikaDocument`.

### Verification
- `src/templates/parity.test.ts` initially caught missing `digital_gift` and `#wishes` sections on `classic-burgundy` after migrating off `agungTikaDocument`. Fixed cleanly with `ensureCoreTemplateSections(...)`; full Vitest suite now passes (`41/41` files, `331/331` tests).

---

## 2. Proposed Six-Category Taxonomy Mapping (For Future Review — NOT Implemented)

Current catalog filtering remains untouched in Phase 2A. Below is the proposed mapping from current categories to a future 6-category taxonomy for Phase 3 review:

| Template Slug | Current Category | Proposed 6-Category Group | Notes |
|---|---|---|---|
| `classic-burgundy` | `classic` | Heritage & Keraton | Future target for Balai Keraton v2 |
| `classic-signature` | `classic` | Formal & Classic | Genuine wax-seal monogram cover |
| `coastal-navy` | `classic` *(updated from `minimal`)* | Formal & Classic | Framed coastal portrait composition |
| `the-heritage` | `classic` | Heritage & Keraton | Javanese/traditional heritage letter |
| `editorial-gold` | `editorial` | Editorial & Luxury | Genuine wax-seal editorial cover |
| `the-magazine` | `editorial` | Editorial & Luxury | Magazine masthead & print layout |
| `the-atelier` | `editorial` | Editorial & Luxury | Atelier lookbook / catalog layout |
| `minimal-ivory` | `minimal` | Minimal & Clean | Architectural ivory simplicity |
| `rose-terracotta` | `romantic` | Romantic & Warm | Warm terracotta palette *(renamed from Rose Gold)* |
| `the-letter` | `romantic` | Romantic & Warm | Genuine wax-seal love-letter envelope |
| `botanical-sage` | `botanical` | Botanical & Garden | Soft sage botanical framing |
| `the-garden` | `botanical` | Botanical & Garden | Open-air garden editorial |
| `the-riviera` | `destination` | Modern & Concept | Travel / postcard destination theme |
| `the-noir` | `editorial` / `modern` | Modern & Concept | 35mm cinema premiere concept |
| `the-celebration` | `modern` | Modern & Concept | Playful ticket-stub celebration pass |

---

## 3. Soft-Archive Design & Safety Status

- **No production templates were archived or deleted in Phase 2A.**
- **Mechanism added:**
  - `TemplateDesignSystem.catalogStatus?: "active" | "archived"` (hides a slug from the new-invitation catalog while keeping existing invitations 100% renderable).
  - `TemplateDesignSystem.versionStatus?: "active" | "archived"` (hides historical versions from `getCatalogVisibleTemplates()` while keeping pinned invitations renderable via `resolveTemplateVersion()`).
  - Migration `046` updates `template_versions_public_read_published` RLS to allow reading `status in ('published', 'archived')` for parent templates in `('published', 'archived')`.
- **Activation prerequisite:** Do not set any production template to `archived` until migration `046` is applied and verified in live staging Supabase.
