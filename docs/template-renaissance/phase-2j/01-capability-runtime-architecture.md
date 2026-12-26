# Phase 2J — J1: Canonical Capability Runtime Architecture

## 1. Resolution Boundary

All invitation rendering paths flowing through `DocumentRenderer` (`src/components/invitation/DocumentRenderer.tsx`) now compute canonical runtime state **once per render boundary** via `useMemo`:

1. `resolveTemplateVersion(doc)` resolves `(templateId, templateVersion)` and reports `isArchivedVersion`.
2. `resolveTemplateCapabilities({ templateId, templateVersion, document: doc, renderMode, entitlements, environment })` produces the serializable `TemplateCapabilityResolutionMap` covering all 20 `PlatformFeatureKey` entries.
3. `normalizeInvitationRuntimeData(doc, resolvedRenderMode)` produces serializable `NormalizedInvitationRuntimeData` with `containsSyntheticData: false`.
4. Both are passed into `InvitationRuntimeProvider` (`src/context/InvitationRuntimeContext.tsx`) along with `templateVersion`, `isArchivedTemplateVersion`, and `entitlements`.

## 2. Separated Concerns

Each `ResolvedFeatureState` maintains distinct boolean flags and an optional `FeatureUnavailableReason`:

- `supported` — template version declares support (`TEMPLATE_FEATURE_CAPABILITIES`).
- `enabled` — invitation document configuration enables the feature/section and required assets exist (`hasAudioAsset`, `hasLyricsAsset`).
- `entitled` — caller/server `entitlements` permits the feature (with explicit preview bypass flag).
- `modeAvailable` — rendering mode allows interactive use (`editor` disables mutation/chrome interactions).
- `runtimeAvailable` — environment flags (`hasCameraSupport`, `cameraPermissionDenied`, `backendConfigured`).
- `visible` — `supported && entitled && enabled`.
- `interactive` — `visible && modeAvailable && runtimeAvailable && !(preview && mutationFeature)`.

## 3. Non-Escalation & Version Pinning

- In `src/templates/shared/capabilities.ts`, when `input.templateVersion !== undefined` and the exact `templateId@version` key is missing from `TEMPLATE_FEATURE_CAPABILITIES`, the resolver **no longer falls back** to `DEFAULT_TEMPLATE_VERSIONS`. Every feature resolves to `supported: false`, `visible: false`, `interactive: false`, `reason: "template_unsupported"`.
- Archived v1 versions (`botanical-sage@1.0.0`, `rose-terracotta@1.0.0`, `classic-burgundy@1.0.0`, `classic-signature@1.0.0`) remain pinned with `isArchivedTemplateVersion: true`.
- `InvitationShell` includes a standalone fallback calling `resolveTemplateCapabilities()` using `doc.template?.id` / `doc.template?.version` only when mounted outside `DocumentRenderer`.

## 4. Serialization Safety

All values placed in `InvitationRuntimeContext` (`templateVersion`, `isArchivedTemplateVersion`, `capabilities`, `runtimeData`, `entitlements`) are plain JSON-serializable objects, booleans, strings, or arrays — no functions or class instances cross the provider boundary.

## 5. Section Mapping Helper

Exported from `src/templates/shared/capabilities.ts`:
- `SECTION_TYPE_TO_FEATURE_KEY`
- `getFeatureStateForSectionType(capabilities, sectionType)`

Consumed by `DocumentRenderer` (filtering preview/published `renderedSections`), `navigation.ts` (`normalizeNavigationSections` and `buildInvitationNavigationRegistry`), and tests.
