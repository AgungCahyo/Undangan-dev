# Version Coexistence & Parity Report — `classic-signature` (`1.0.0` + `2.0.0`)

**Canonical Slug:** `classic-signature` (preserved unchanged — zero slug bifurcation)  
**Active Default Version:** `2.0.0` (`src/templates/classic-signature-v2/`, `namespace: kn-tpl-classic-signature-v2`)  
**Archived Pinned Version:** `1.0.0` (`src/templates/classic-signature/`, `namespace: kn-tpl-classic-signature`)

---

## 1. Coexistence & Resolution Behavior (`src/templates/registry.ts`)

1. **Archived `1.0.0` Preserved Intact:** All original files under `src/templates/classic-signature/` remain unmodified and registered in `TEMPLATE_VERSION_ENTRIES` with `versionStatus: "archived"` and `isDefault: false`. Existing customer invitations pinned to `document.template = { id: "classic-signature", version: "1.0.0" }` continue rendering cleanly through `resolveTemplateVersion("classic-signature", "1.0.0")` without layout regressions or visual mutation.
2. **New Invitations Default to `2.0.0`:** `classicSignatureV2Template` (`version: "2.0.0"`, `versionStatus: "active"`, `catalogStatus: "active"`) is the default entry returned by `getTemplateEntry("classic-signature")` and seeded inside `src/modules/invitations/templates-catalog.ts` (`makeClassicSignatureDocument()`), `src/modules/invitations/template-options.ts`, and `src/lib/catch-love-themes.ts`.
3. **Zero Style Bleed:** Both `kn-tpl-classic-signature` (`v1`) and `kn-tpl-classic-signature-v2` (`v2`) enforce 100% scoped CSS verified by `assertCssIsStrictlyScoped`.
4. **Rollback Safety:** Reverting default resolution back to `1.0.0` requires flipping the `active` / `default` pointer in `TEMPLATE_VERSION_ENTRIES` and `templates-catalog.ts` with zero schema migration or user-data rewrite.

---

## 2. Schema, Editor, Preview, and Published Parity

| Parity Axis | Verification Evidence |
|---|---|
| **Document Schema Compatibility** | Renders standard `InvitationDocumentV1` sections (`opening`, `quote`, `couple`, `countdown`, `events`, `story`, `gallery`, `rsvp`, `wishes`, `digital_gift`, `closing`) plus guest-tier extensions (`useGuestEvents()`, `TemplateSectionBackdrop`, `PhotoBooth` / `CatchTheLove`). |
| **Layout Variant Support** | Opening supports `asymmetric` (default), `centered` (Direction A), `editorial` (Direction C). Couple supports `side-by-side`, `portrait`, `editorial`. Events supports `cards`, `timeline`, `minimal`. Story supports `alternating`, `timeline`, `stacked`. Gallery supports `grid`, `masonry`, `carousel`. |
| **Photo-less / Blank Starter Safety** | Verified in unit tests (`phase2-foundation.test.ts` + `templates.test.ts`) and DOM inspection: empty cover photo gracefully falls back to `/images/templates/classic-signature-v2/atelier-still.jpg`; empty gallery/couple photos show tasteful French-Indonesian empty frames without broken `<img>` tags. |
| **Editor / Preview / Published Parity** | Tested live via `/e2e/template-compare?template=classic-signature&screen=content&mode=editor|preview|published`: identical 13 `data-kn-template-component` section identities, identical `data-kn-template-version="2.0.0"`, clean static layout in `editor` (`disableMotion={isEditorMode}` + audio suppressed), full interactive animations in `preview` & `published`. |
| **Database Deployment Note** | As in Phases 2B–2D, `.env.local` is absent in this local verification environment, so updating any live Supabase `template_versions` seed metadata for `classic-signature@2.0.0` executes on the deployment target where DB credentials reside. |
