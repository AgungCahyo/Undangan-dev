# 17 — Archived Version Safety

All 4 archived v1 versions remain frozen, renderable, and pinned via `resolveTemplateVersion()` (`src/templates/registry.ts`):

- `botanical-sage@1.0.0` (`isArchivedVersion: true`, `resolutionSource: "pinned-version"`)
- `rose-terracotta@1.0.0` (`isArchivedVersion: true`, `resolutionSource: "pinned-version"`)
- `classic-burgundy@1.0.0` (`isArchivedVersion: true`, `resolutionSource: "pinned-version"`)
- `classic-signature@1.0.0` (`isArchivedVersion: true`, `resolutionSource: "pinned-version"`)

Verified in `src/templates/phase2h-rollout.test.ts`. No archived visual implementations were rewritten and no existing customer invitations are silently migrated to v2.
