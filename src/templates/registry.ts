import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import type { ThemeName } from "@/src/data/theme";
import type {
  TemplateComponentOverrides,
  TemplateDesignSystem,
  TemplateId,
} from "./types";
import { botanicalSageTemplate } from "./botanical-sage";
import { botanicalSageComponents } from "./botanical-sage/components";
import { botanicalSageV2Template } from "./botanical-sage-v2";
import { botanicalSageV2Components } from "./botanical-sage-v2/components";
import { editorialGoldTemplate } from "./editorial-gold";
import { editorialGoldComponents } from "./editorial-gold/components";
import { minimalIvoryTemplate } from "./minimal-ivory";
import { minimalIvoryComponents } from "./minimal-ivory/components";
import { roseTerracottaTemplate } from "./rose-terracotta";
import { roseTerracottaComponents } from "./rose-terracotta/components";
import { roseTerracottaV2Template } from "./rose-terracotta-v2";
import { roseTerracottaV2Components } from "./rose-terracotta-v2/components";
import { coastalNavyTemplate } from "./coastal-navy";
import { coastalNavyComponents } from "./coastal-navy/components";
import { classicBurgundyTemplate } from "./classic-burgundy";
import { classicBurgundyComponents } from "./classic-burgundy/components";
import { classicBurgundyV2Template } from "./classic-burgundy-v2";
import { classicBurgundyV2Components } from "./classic-burgundy-v2/components";
import { classicSignatureTemplate } from "./classic-signature";
import { classicSignatureComponents } from "./classic-signature/components";
import { classicSignatureV2Template } from "./classic-signature-v2";
import { classicSignatureV2Components } from "./classic-signature-v2/components";
import { theHeritageTemplate } from "./the-heritage";
import { theHeritageComponents } from "./the-heritage/components";
import { theMagazineTemplate } from "./the-magazine";
import { theMagazineComponents } from "./the-magazine/components";
import { theGardenTemplate } from "./the-garden";
import { theGardenComponents } from "./the-garden/components";
import { theRivieraDesignSystem, theRivieraComponents } from "./the-riviera";
import { theLetterDesignSystem, theLetterComponents } from "./the-letter";
import { theAtelierDesignSystem, theAtelierComponents } from "./the-atelier";
import { theNoirDesignSystem, theNoirComponents } from "./the-noir";
import { theCelebrationDesignSystem, theCelebrationComponents } from "./the-celebration";

export type TemplateVersionStatus = "active" | "archived";

export interface TemplateVersionEntry {
  designSystem: TemplateDesignSystem;
  components: TemplateComponentOverrides;
  status: TemplateVersionStatus;
}

export interface TemplateVersionRegistryState {
  versions: Record<string, TemplateVersionEntry>;
  defaultVersions: Partial<Record<string, string>>;
}

export type TemplateResolutionResult =
  | {
      ok: true;
      designSystem: TemplateDesignSystem;
      components: TemplateComponentOverrides;
      resolvedId: string;
      resolvedVersion: string;
      isArchivedVersion: boolean;
      resolutionSource:
        | "pinned-version"
        | "default-version"
        | "theme-fallback"
        | "legacy-default";
    }
  | {
      ok: false;
      code:
        | "UNKNOWN_TEMPLATE_ID"
        | "UNKNOWN_TEMPLATE_VERSION"
        | "INVALID_VERSION_FORMAT";
      requestedId: string;
      requestedVersion?: string;
      message: string;
    };

export const TEMPLATE_VERSION_FORMAT_RE = /^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i;

export function makeTemplateVersionKey(id: string, version: string): string {
  return `${id.trim().toLowerCase()}@${version.trim()}`;
}

export const TEMPLATE_DESIGN_SYSTEMS: Record<TemplateId, TemplateDesignSystem> = {
  "botanical-sage": botanicalSageV2Template,
  "editorial-gold": editorialGoldTemplate,
  "minimal-ivory": minimalIvoryTemplate,
  "rose-terracotta": roseTerracottaV2Template,
  "coastal-navy": coastalNavyTemplate,
  "classic-burgundy": classicBurgundyV2Template,
  "classic-signature": classicSignatureV2Template,
  "the-heritage": theHeritageTemplate,
  "the-magazine": theMagazineTemplate,
  "the-garden": theGardenTemplate,
  "the-riviera": theRivieraDesignSystem,
  "the-letter": theLetterDesignSystem,
  "the-atelier": theAtelierDesignSystem,
  "the-noir": theNoirDesignSystem,
  "the-celebration": theCelebrationDesignSystem,
};

export const TEMPLATE_DESIGN_SYSTEM_LIST: readonly TemplateDesignSystem[] = [
  botanicalSageV2Template,
  editorialGoldTemplate,
  minimalIvoryTemplate,
  roseTerracottaV2Template,
  coastalNavyTemplate,
  classicBurgundyV2Template,
  classicSignatureV2Template,
  theHeritageTemplate,
  theMagazineTemplate,
  theGardenTemplate,
  theRivieraDesignSystem,
  theLetterDesignSystem,
  theAtelierDesignSystem,
  theNoirDesignSystem,
  theCelebrationDesignSystem,
];

const TEMPLATE_COMPONENT_BUNDLES: Record<TemplateId, TemplateComponentOverrides> = {
  "botanical-sage": botanicalSageV2Components,
  "editorial-gold": editorialGoldComponents,
  "minimal-ivory": minimalIvoryComponents,
  "rose-terracotta": roseTerracottaV2Components,
  "coastal-navy": coastalNavyComponents,
  "classic-burgundy": classicBurgundyV2Components,
  "classic-signature": classicSignatureV2Components,
  "the-heritage": theHeritageComponents,
  "the-magazine": theMagazineComponents,
  "the-garden": theGardenComponents,
  "the-riviera": theRivieraComponents,
  "the-letter": theLetterComponents,
  "the-atelier": theAtelierComponents,
  "the-noir": theNoirComponents,
  "the-celebration": theCelebrationComponents,
};

/**
 * Default semantic version per registered template slug.
 * Updating a slug's default version affects ONLY newly created invitations or
 * documents that explicitly switch templates; existing pinned invitations stay untouched.
 */
export const DEFAULT_TEMPLATE_VERSIONS: Record<TemplateId, string> = {
  "botanical-sage": botanicalSageV2Template.version,
  "editorial-gold": editorialGoldTemplate.version,
  "minimal-ivory": minimalIvoryTemplate.version,
  "rose-terracotta": roseTerracottaV2Template.version,
  "coastal-navy": coastalNavyTemplate.version,
  "classic-burgundy": classicBurgundyV2Template.version,
  "classic-signature": classicSignatureV2Template.version,
  "the-heritage": theHeritageTemplate.version,
  "the-magazine": theMagazineTemplate.version,
  "the-garden": theGardenTemplate.version,
  "the-riviera": theRivieraDesignSystem.version,
  "the-letter": theLetterDesignSystem.version,
  "the-atelier": theAtelierDesignSystem.version,
  "the-noir": theNoirDesignSystem.version,
  "the-celebration": theCelebrationDesignSystem.version,
};

/**
 * Versioned entry store keyed by `${id}@${version}`.
 * Allows multiple versions (e.g. `classic-burgundy@1.0.0` archived + `classic-burgundy@2.0.0` default)
 * to coexist safely in the same runtime.
 */
export const TEMPLATE_VERSION_ENTRIES: Record<string, TemplateVersionEntry> = {
  ...Object.fromEntries(
    TEMPLATE_DESIGN_SYSTEM_LIST.map((designSystem) => [
      makeTemplateVersionKey(designSystem.id, designSystem.version),
      {
        designSystem,
        components: TEMPLATE_COMPONENT_BUNDLES[designSystem.id],
        status: designSystem.versionStatus ?? "active",
      },
    ])
  ),
  // Frozen historical v1 snapshots — kept permanently renderable for pinned customer invitations.
  [makeTemplateVersionKey(botanicalSageTemplate.id, botanicalSageTemplate.version)]: {
    designSystem: {
      ...botanicalSageTemplate,
      versionStatus: "archived",
    },
    components: botanicalSageComponents,
    status: "archived",
  },
  [makeTemplateVersionKey(classicBurgundyTemplate.id, classicBurgundyTemplate.version)]: {
    designSystem: {
      ...classicBurgundyTemplate,
      versionStatus: "archived",
    },
    components: classicBurgundyComponents,
    status: "archived",
  },
  [makeTemplateVersionKey(roseTerracottaTemplate.id, roseTerracottaTemplate.version)]: {
    designSystem: {
      ...roseTerracottaTemplate,
      versionStatus: "archived",
    },
    components: roseTerracottaComponents,
    status: "archived",
  },
  [makeTemplateVersionKey(classicSignatureTemplate.id, classicSignatureTemplate.version)]: {
    designSystem: {
      ...classicSignatureTemplate,
      versionStatus: "archived",
    },
    components: classicSignatureComponents,
    status: "archived",
  },
};

export const DEFAULT_TEMPLATE_VERSION_REGISTRY: TemplateVersionRegistryState = {
  versions: TEMPLATE_VERSION_ENTRIES,
  defaultVersions: DEFAULT_TEMPLATE_VERSIONS,
};

const THEME_FALLBACK_TEMPLATE_MAP: Partial<Record<ThemeName, TemplateId>> = {
  sage: "botanical-sage",
  gold: "editorial-gold",
  ivory: "minimal-ivory",
  "rose-gold": "rose-terracotta",
  navy: "coastal-navy",
  burgundy: "classic-burgundy",
};

export function isRegisteredTemplateId(id: string | undefined | null): id is TemplateId {
  if (!id) return false;
  return Object.prototype.hasOwnProperty.call(TEMPLATE_DESIGN_SYSTEMS, id);
}

export function getDefaultTemplateVersion(
  templateId: string,
  registry: TemplateVersionRegistryState = DEFAULT_TEMPLATE_VERSION_REGISTRY
): string | null {
  const normalized = templateId.trim().toLowerCase();
  const configured = registry.defaultVersions[normalized];
  if (!configured) return null;
  const entry = registry.versions[makeTemplateVersionKey(normalized, configured)];
  return entry ? configured : null;
}

export function getTemplateDesignSystemById(id: TemplateId): TemplateDesignSystem {
  return TEMPLATE_DESIGN_SYSTEMS[id];
}

/**
 * Returns only the configured default version for each non-archived catalog template.
 * Archived historical versions remain renderable via `resolveTemplateVersion` without
 * cluttering the new-invitation catalog picker.
 */
export function getCatalogVisibleTemplates(
  registry: TemplateVersionRegistryState = DEFAULT_TEMPLATE_VERSION_REGISTRY
): TemplateDesignSystem[] {
  const visible: TemplateDesignSystem[] = [];
  for (const [slug, defaultVersion] of Object.entries(registry.defaultVersions)) {
    if (!defaultVersion) continue;
    const entry = registry.versions[makeTemplateVersionKey(slug, defaultVersion)];
    if (!entry) continue;
    if (entry.designSystem.catalogStatus === "archived") continue;
    if (entry.status === "archived") continue;
    visible.push(entry.designSystem);
  }
  return visible;
}

/**
 * Strict, version-aware resolver shared by Editor, Preview, and Public renderers.
 * Guarantees:
 * - Pinned `(id, version)` pairs resolve identically across editor/preview/public.
 * - Archived historical versions remain renderable for existing invitations.
 * - Unknown template IDs, invalid version formats, and missing versions fail explicitly
 *   instead of silently falling back to an unrelated design.
 * - Legacy documents without `template.id` still resolve via `THEME_FALLBACK_TEMPLATE_MAP`.
 */
export function resolveTemplateVersion(
  document: Pick<InvitationDocumentV1, "template" | "theme">,
  registry: TemplateVersionRegistryState = DEFAULT_TEMPLATE_VERSION_REGISTRY
): TemplateResolutionResult {
  const rawId = document.template?.id?.trim().toLowerCase();
  const rawVersion = document.template?.version?.trim();

  if (rawId) {
    const defaultVersion = registry.defaultVersions[rawId];
    const hasAnyVersionForSlug = Object.keys(registry.versions).some((key) =>
      key.startsWith(`${rawId}@`)
    );

    if (!defaultVersion && !hasAnyVersionForSlug) {
      return {
        ok: false,
        code: "UNKNOWN_TEMPLATE_ID",
        requestedId: rawId,
        requestedVersion: rawVersion,
        message: `Template "${rawId}" tidak terdaftar pada katalog desain.`,
      };
    }

    if (rawVersion) {
      if (!TEMPLATE_VERSION_FORMAT_RE.test(rawVersion)) {
        return {
          ok: false,
          code: "INVALID_VERSION_FORMAT",
          requestedId: rawId,
          requestedVersion: rawVersion,
          message: `Format versi template "${rawId}@${rawVersion}" tidak valid.`,
        };
      }

      const exactEntry = registry.versions[makeTemplateVersionKey(rawId, rawVersion)];
      if (!exactEntry) {
        return {
          ok: false,
          code: "UNKNOWN_TEMPLATE_VERSION",
          requestedId: rawId,
          requestedVersion: rawVersion,
          message: `Versi template "${rawId}@${rawVersion}" tidak ditemukan atau tidak tersedia.`,
        };
      }

      return {
        ok: true,
        designSystem: exactEntry.designSystem,
        components: exactEntry.components,
        resolvedId: rawId,
        resolvedVersion: exactEntry.designSystem.version,
        isArchivedVersion: exactEntry.status === "archived",
        resolutionSource: "pinned-version",
      };
    }

    if (defaultVersion) {
      const defEntry = registry.versions[makeTemplateVersionKey(rawId, defaultVersion)];
      if (defEntry) {
        return {
          ok: true,
          designSystem: defEntry.designSystem,
          components: defEntry.components,
          resolvedId: rawId,
          resolvedVersion: defEntry.designSystem.version,
          isArchivedVersion: defEntry.status === "archived",
          resolutionSource: "default-version",
        };
      }
    }

    return {
      ok: false,
      code: "UNKNOWN_TEMPLATE_VERSION",
      requestedId: rawId,
      message: `Versi default untuk template "${rawId}" tidak tersedia.`,
    };
  }

  // Legacy fallback strictly for documents created before `template` metadata existed.
  const fallbackFromTheme = THEME_FALLBACK_TEMPLATE_MAP[document.theme.name];
  if (fallbackFromTheme) {
    const fallbackVersion =
      getDefaultTemplateVersion(fallbackFromTheme, registry) ??
      TEMPLATE_DESIGN_SYSTEMS[fallbackFromTheme]?.version;
    const entry =
      fallbackVersion
        ? registry.versions[makeTemplateVersionKey(fallbackFromTheme, fallbackVersion)]
        : undefined;
    if (entry) {
      return {
        ok: true,
        designSystem: entry.designSystem,
        components: entry.components,
        resolvedId: fallbackFromTheme,
        resolvedVersion: entry.designSystem.version,
        isArchivedVersion: entry.status === "archived",
        resolutionSource: "theme-fallback",
      };
    }
  }

  const defaultLegacyVersion =
    getDefaultTemplateVersion("editorial-gold", registry) ??
    editorialGoldTemplate.version;
  const legacyEntry =
    registry.versions[makeTemplateVersionKey("editorial-gold", defaultLegacyVersion)] ?? {
      designSystem: editorialGoldTemplate,
      components: editorialGoldComponents,
      status: "active" as const,
    };

  return {
    ok: true,
    designSystem: legacyEntry.designSystem,
    components: legacyEntry.components,
    resolvedId: legacyEntry.designSystem.id,
    resolvedVersion: legacyEntry.designSystem.version,
    isArchivedVersion: legacyEntry.status === "archived",
    resolutionSource: "legacy-default",
  };
}

/**
 * Backward-compatible helper returning the resolved `TemplateDesignSystem`.
 * Note: for rendering invitations with safe failure on invalid versions, prefer
 * `resolveTemplateVersion` directly (used by `DocumentRenderer`).
 */
export function resolveTemplateDesignSystem(
  document: Pick<InvitationDocumentV1, "template" | "theme">
): TemplateDesignSystem {
  const result = resolveTemplateVersion(document);
  if (result.ok) {
    return result.designSystem;
  }
  const fallbackFromTheme = THEME_FALLBACK_TEMPLATE_MAP[document.theme.name];
  if (fallbackFromTheme) {
    return TEMPLATE_DESIGN_SYSTEMS[fallbackFromTheme];
  }
  return editorialGoldTemplate;
}

/**
 * Returns the complete independent 15-component React collection for the given
 * template ID (and optional pinned semantic version).
 */
export function getTemplateComponentOverrides(
  templateId: TemplateId,
  version?: string,
  registry: TemplateVersionRegistryState = DEFAULT_TEMPLATE_VERSION_REGISTRY
): TemplateComponentOverrides {
  if (version?.trim()) {
    const entry = registry.versions[makeTemplateVersionKey(templateId, version)];
    if (entry) {
      return entry.components;
    }
  }
  const defaultVersion = getDefaultTemplateVersion(templateId, registry);
  if (defaultVersion) {
    const entry = registry.versions[makeTemplateVersionKey(templateId, defaultVersion)];
    if (entry) {
      return entry.components;
    }
  }
  return TEMPLATE_COMPONENT_BUNDLES[templateId] ?? editorialGoldComponents;
}

/**
 * Explicitly defines template-version behavior when duplicating an invitation:
 * preserves the source invitation's exact pinned `(id, version)` so a duplicate
 * renders identically to its source until the user intentionally switches templates.
 */
export function duplicateInvitationTemplateRef(
  sourceDoc: Pick<InvitationDocumentV1, "template" | "theme">,
  registry: TemplateVersionRegistryState = DEFAULT_TEMPLATE_VERSION_REGISTRY
): NonNullable<InvitationDocumentV1["template"]> {
  if (sourceDoc.template?.id && sourceDoc.template?.version) {
    return {
      id: sourceDoc.template.id,
      version: sourceDoc.template.version,
      ...(sourceDoc.template.variant ? { variant: sourceDoc.template.variant } : {}),
    };
  }
  const resolved = resolveTemplateVersion(sourceDoc, registry);
  if (resolved.ok) {
    return {
      id: resolved.resolvedId,
      version: resolved.resolvedVersion,
    };
  }
  return {
    id: sourceDoc.template?.id ?? "editorial-gold",
    version: sourceDoc.template?.version ?? editorialGoldTemplate.version,
  };
}

/**
 * Safely switches an invitation document's independent template design system
 * while preserving 100% of couple content, events, story, gallery, RSVP, wishes,
 * and per-section Visual Studio style overrides.
 * Always pins the target template's configured default version (or explicit `options.version`).
 */
export function applyTemplateToDocument(
  doc: InvitationDocumentV1,
  targetTemplateId: TemplateId,
  options?: {
    syncThemePalette?: boolean;
    resetGlobalFonts?: boolean;
    version?: string;
    registry?: TemplateVersionRegistryState;
  }
): InvitationDocumentV1 {
  const registry = options?.registry ?? DEFAULT_TEMPLATE_VERSION_REGISTRY;
  const targetVersion =
    options?.version?.trim() ||
    getDefaultTemplateVersion(targetTemplateId, registry) ||
    TEMPLATE_DESIGN_SYSTEMS[targetTemplateId].version;
  const entry = registry.versions[makeTemplateVersionKey(targetTemplateId, targetVersion)];
  const target = entry?.designSystem ?? TEMPLATE_DESIGN_SYSTEMS[targetTemplateId];
  const syncThemePalette = options?.syncThemePalette ?? false;
  const resetGlobalFonts = options?.resetGlobalFonts ?? true;

  return {
    ...doc,
    template: {
      id: target.id,
      version: target.version,
    },
    theme: {
      ...doc.theme,
      name: syncThemePalette ? target.appearance.defaultTheme : doc.theme.name,
      fonts: resetGlobalFonts ? undefined : doc.theme.fonts,
    },
  };
}
