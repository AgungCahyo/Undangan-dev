# Versioning Implementation Report — Phase 2A

## 1. Design Principles

- **Minimal, backward-compatible changes only.** No speculative CMS or DB rewrite.
- **Strict safe failure for rendering.** Unknown IDs, invalid semver formats, or unknown versions never silently fall back to an unrelated template in `DocumentRenderer`.
- **Backward compatibility preserved for legacy helpers.** `src/templates/templates.test.ts` (lines 160–165) expects `resolveTemplateDesignSystem()` to return `editorial-gold` for unknown IDs. Rather than breaking that contract, `resolveTemplateDesignSystem()` remains a compatibility wrapper while `DocumentRenderer` calls strict `resolveTemplateVersion(doc)`.
- **`classic-burgundy` v1 remains frozen at `1.0.0`.** No v2 redesign was created in Phase 2A.

---

## 2. Files Changed

| File | Summary of Change |
|---|---|
| `src/templates/types.ts` | Added optional `versionStatus?: "active" \| "archived"` and `catalogStatus?: "active" \| "archived"` fields to `TemplateDesignSystem`. |
| `src/templates/registry.ts` | Added `TEMPLATE_VERSION_ENTRIES` (keyed by `${id}@${version}`), `DEFAULT_TEMPLATE_VERSIONS`, `DEFAULT_TEMPLATE_VERSION_REGISTRY`, `TemplateVersionRegistryState`, `TemplateResolutionResult`, `makeTemplateVersionKey`, `getDefaultTemplateVersion`, `getCatalogVisibleTemplates`, `resolveTemplateVersion`, and `duplicateInvitationTemplateRef`. Added optional `version` + `registry` parameters to `getTemplateComponentOverrides()` and `applyTemplateToDocument()`. |
| `src/components/invitation/DocumentRenderer.tsx` | Replaced `resolveTemplateDesignSystem(doc)` with `resolveTemplateVersion(doc)` (lines 226–248) so editor, preview, and public rendering share the exact same resolver. Added explicit error panel (lines 274–290) with `data-kn-template-error`, `data-kn-requested-template`, and `data-kn-requested-version` attributes. |
| `supabase/migrations/046_template_version_semver_and_pinning.sql` | Additive migration adding `version_key`, `status`, `is_default`, `release_notes`, named check constraints, backfill, unique indexes, and updated RLS policy permitting reads of `archived` versions. *(Live DB verification pending.)* |
| `src/templates/phase2-foundation.test.ts` | Added unit test suite covering all 8 required version-resolution scenarios plus renderer parity/safe-failure. |

---

## 3. Explicit Failure Codes (`resolveTemplateVersion`)

| Code | Trigger | Renderer Behavior |
|---|---|---|
| `UNKNOWN_TEMPLATE_ID` | `document.template.id` is set but has no entry in registry | Renders explicit safe error panel (`data-kn-template-error="UNKNOWN_TEMPLATE_ID"`) |
| `INVALID_VERSION_FORMAT` | `document.template.version` fails `/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i` | Renders explicit safe error panel (`data-kn-template-error="INVALID_VERSION_FORMAT"`) |
| `UNKNOWN_TEMPLATE_VERSION` | `document.template.id` exists, but requested pinned version (or default) is missing | Renders explicit safe error panel (`data-kn-template-error="UNKNOWN_TEMPLATE_VERSION"`) |

*Legacy theme fallback (`THEME_FALLBACK_TEMPLATE_MAP` / `legacy-default`) applies **only** when `document.template.id` is absent — preserving invitations created before template metadata existed.*

---

## 4. Explicit Duplication Policy (`duplicateInvitationTemplateRef`)

When duplicating an invitation:
1. If the source document has explicit `(template.id, template.version)`, **preserve the exact pinned pair** (plus `variant` if present) so the duplicate renders identically to the source.
2. Otherwise resolve via `resolveTemplateVersion(sourceDoc, registry)` and pin the resolved `(id, version)`.
3. Changing template versions on a duplicate happens only when the user intentionally switches templates via `applyTemplateToDocument()`.

This aligns with the existing DB behavior in `duplicateWorkspaceInvitation` (`supabase-repository.ts:1314,1357`), which copies `source.template_id` and `source.template_version_id`.

---

## 5. Coverage of the 8 Required Version-Resolution Scenarios

All 8 scenarios are tested and passing in `src/templates/phase2-foundation.test.ts`:

1. Existing invitation pinned to `v1` resolves to `v1`.
2. Default version changed to `v2` → existing pinned invitation remains on `v1`.
3. New invitation (without pinned version) resolves to `v2`.
4. Editor mode resolves the exact same `(id, version)` as public renderer.
5. Archived `v1` remains renderable (`isArchivedVersion: true`) for existing invitations while hidden from `getCatalogVisibleTemplates()`.
6. Invalid version format or unknown version returns `ok: false` with explicit code — zero silent fallback.
7. Template switch (`applyTemplateToDocument`) intentionally updates `template.id` and pins the target template's default version (or explicit `options.version`).
8. Invitation duplication (`duplicateInvitationTemplateRef`) preserves source pinned `(id, version)`.

---

## 6. Known Follow-Ups (Deferred Out of Phase 2A)

- Syncing `invitations.template_id` and `invitations.template_version_id` inside `saveInvitationDraft` / `publishInvitationDraft` when a user switches templates (requires live Supabase integration test).
- Updating `InvitationBuilder`, `BuilderPhotosStep`, and `BuilderPersonalizationStep` metadata lookups to consume `resolveTemplateVersion` directly once UI error handling for builder chrome is designed.
- Wiring `getCatalogVisibleTemplates()` into dashboard catalog API/picker when the first v2 template ships in Phase 2B.
