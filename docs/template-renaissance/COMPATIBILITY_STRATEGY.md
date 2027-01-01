# KalaNikah Template Renaissance — Compatibility & Migration Strategy

**Audit Date:** 2026-12-24  
**Verified Persistence Architecture:**
- `InvitationDocumentV1` carries `template: { id, version }` (`src/modules/invitations/schema.ts`, `src/templates/registry.ts:153`).
- `resolveTemplateDesignSystem` resolves by: `1) explicit document.template.id` → `2) THEME_FALLBACK_TEMPLATE_MAP[document.theme.name]` → `3) editorialGoldTemplate` (`registry.ts:113–125`).
- Database tables exist in Supabase migrations: `public.templates`, `public.template_versions`, `public.tenant_template_settings` (used by reseller/white-label controls in `src/modules/whitelabel/supabase-whitelabel.ts`).
- `applyTemplateToDocument` safely swaps `template.id`/`version` while preserving 100% of couple names, events, story, gallery, RSVP, wishes, digital gifts, and per-section style overrides.

---

## 1. Non-Negotiable Safety Constraints

1. **Zero broken published URLs** (`/i/[slug]` or guest-personalized links).
2. **Zero silent visual mutation** of live paid/published customer invitations when a template is redesigned radically.
3. **Zero broken reseller catalogs** (`tenant_template_settings.template_key` holds canonical slugs, `custom_label`, `custom_price_idr`, `is_enabled`).
4. **Zero broken legacy drafts** saved without explicit `template.id` (handled via `THEME_FALLBACK_TEMPLATE_MAP`).

---

## 2. Evaluation of Strategies A–E

| Strategy | Description | Customer Safety | Engineering Cost | Catalog Cleanliness | Reseller Impact | Verdict |
|---|---|---|---|---|---|---|
| **A — In-Place Overwrite (`1.0.0`)** | Overwrite existing template code under the same ID & version `1.0.0`. | **DANGEROUS** — silently alters live customer weddings overnight! | Low | High | Breaks reseller expectations | **REJECT** for major redesigns (only safe for bugfixes like `botanical-sage` centering & `classic-signature` fade delay!). |
| **B — Versioned Coexistence (`1.0.0` + `2.0.0`)** | Keep `v1` frozen as snapshot for existing docs; route new invitations to `v2` (`template.version: "2.0.0"`), with opt-in "Upgrade Design" button in Visual Editor! | **EXCELLENT** — existing live weddings remain pixel-identical! | Medium (registry needs `(id, version)` map instead of flat `id` map) | High (clean single slug per design concept) | Minimal — reseller `template_key` stays valid! | **RECOMMENDED for `REFINE`/`REDESIGN` templates** (`classic-signature`, `botanical-sage`, `coastal-navy`, `minimal-ivory`)! |
| **C — Soft-Archive + New Canonical ID** | Freeze legacy slug in `hiddenFromCatalog` registry status (still renders live docs!) while introducing a **brand-new slug** for the reimagined concept. | **EXCELLENT** — zero risk to old docs! | Low (no multi-version registry refactor required immediately!) | High (no misleading old slug like `classic-burgundy` for Sogan/Gold Adat or `rose-terracotta` for `"Rose Gold"`) | Resellers can toggle old vs new cleanly | **RECOMMENDED for `REIMAGINE` & `ARCHIVE` templates** (`editorial-gold`, `rose-terracotta`, and radical Nusantara reimagination if palette diverges from burgundy!). |
| **D — Hard Delete / Merge** | Remove legacy IDs from `registry.ts` and redirect to another template. | **UNACCEPTABLE** — breaks live invitations & `tenant_template_settings` rows! | Low | Artificial | Destructive | **STRICTLY REJECT.** |
| **E — Automatic Force-Migration DB Script** | Run batch SQL updating all existing docs to new templates. | **UNACCEPTABLE** — risks destroying custom user colors, photos, and layouts! | High | High | Destructive | **STRICTLY REJECT.** |

---

## 3. Concrete Recommended Hybrid Policy (B + C)

1. **Bugfixes & Accessibility Fixes (In-Place `1.0.x`):**
   - Safe to apply directly to `1.0.0` when preserving layout intent:
     - `botanical-sage`: add `items-center` / `mx-auto` to desktop cover wrapper.
     - `classic-signature`: remove `opacity: 0` delay gate on cover first-paint.
     - `coastal-navy`: fix bottom cover label clipping at `900px`.
     - Global copy: template-level `defaultOpenHint` fallback so non-seal templates stop printing `"Ketuk segel untuk membuka"`.
2. **Design Refinements / Elevated Redesigns (Strategy B — Versioned `2.0.0`):**
   - Best for `classic-signature@2.0.0` (preserves beloved flagship ID), `botanical-sage@2.0.0`, `coastal-navy@2.0.0`, and `minimal-ivory@2.0.0`.
   - Upgrade `registry.ts` resolver to lookup `(id, version)` with fallback to `v1` for legacy docs and `latest` for new starters — leveraging the **`public.template_versions` table that already exists in Supabase**!
3. **Radical Reimaginations & Retired Clones (Strategy C — Soft-Archive + New Slug):**
   - Mark `editorial-gold` and `rose-terracotta` as `catalogStatus: "archived"` (still registered & renderable for existing invitations + reseller legacy support, simply hidden from new customer catalog picker).
   - For the **#1 Nusantara Adat Ceremonial** reimagination: either ship `classic-burgundy@2.0.0` (if preserving the royal maroon-gold palette!) **OR** launch a clean canonical slug (e.g., `the-kraton` / `nusantara-heritage`) while soft-archiving legacy `classic-burgundy` `1.0.0`. Recommend deciding slug explicitly after creative direction sign-off in `NEXT_TEMPLATE_CREATIVE_BRIEF.md`.
4. **Clean Up Legacy Seed Dependency Safely:**
   - Replace `editorial-gold`'s `document: agungTikaDocument` reference in `templates-catalog.ts:1778` with a clean neutral demo seed (e.g. `nadiaDimasDocument` clone), keeping `agung-tika` seed isolated strictly for backward-compatibility tests.
