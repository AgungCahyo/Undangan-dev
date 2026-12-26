import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import {
  DEFAULT_TEMPLATE_VERSIONS,
  makeTemplateVersionKey,
  TEMPLATE_VERSION_ENTRIES,
  type TemplateVersionEntry,
  type TemplateVersionStatus,
} from "@/src/templates/registry";
import type { TemplateId } from "@/src/templates/types";

export type PlatformFeatureKey =
  | "cover"
  | "opening"
  | "quote"
  | "couple"
  | "countdown"
  | "multipleEvents"
  | "loveStory"
  | "imageBreak"
  | "gallery"
  | "rsvp"
  | "wishes"
  | "gift"
  | "music"
  | "lyrics"
  | "miniGame"
  | "photobooth"
  | "photoWall"
  | "closing"
  | "floatingBar"
  | "footer";

export const PLATFORM_FEATURE_KEYS: readonly PlatformFeatureKey[] = [
  "cover",
  "opening",
  "quote",
  "couple",
  "countdown",
  "multipleEvents",
  "loveStory",
  "imageBreak",
  "gallery",
  "rsvp",
  "wishes",
  "gift",
  "music",
  "lyrics",
  "miniGame",
  "photobooth",
  "photoWall",
  "closing",
  "floatingBar",
  "footer",
];

export type FeatureUnavailableReason =
  | "template_unsupported"
  | "invitation_disabled"
  | "entitlement_required"
  | "preview_simulation"
  | "browser_unsupported"
  | "permission_required"
  | "environment_unavailable";

export interface ResolvedFeatureState {
  supported: boolean;
  enabled: boolean;
  entitled: boolean;
  modeAvailable: boolean;
  runtimeAvailable: boolean;
  visible: boolean;
  interactive: boolean;
  reason?: FeatureUnavailableReason;
}

export type TemplateFeatureCapabilities = Record<PlatformFeatureKey, boolean>;
export type TemplateCapabilityResolutionMap = Record<PlatformFeatureKey, ResolvedFeatureState>;

export interface TemplateManifest {
  id: TemplateId;
  version: string;
  versionKey: string;
  status: TemplateVersionStatus;
  isDefaultVersion: boolean;
  displayName: string;
  category: string;
  defaultTheme: string;
  namespace: string;
  archetype: string;
  supportsPersonal: boolean;
  supportsReseller: boolean;
  supportedFeatures: TemplateFeatureCapabilities;
  overrideKeys: string[];
}

export interface InvitationEntitlementFlags {
  photoBooth?: boolean;
  photoWall?: boolean;
  removeBranding?: boolean;
  customDomain?: boolean;
  canPublish?: boolean;
}

export interface RuntimeEnvironmentFlags {
  hasCameraSupport?: boolean;
  cameraPermissionDenied?: boolean;
  backendConfigured?: boolean;
  hasAudioAsset?: boolean;
  hasLyricsAsset?: boolean;
}

export interface ResolveTemplateCapabilitiesInput {
  templateId: string;
  templateVersion?: string;
  document?: InvitationDocumentV1;
  renderMode: InvitationRenderMode;
  entitlements?: InvitationEntitlementFlags | null;
  environment?: RuntimeEnvironmentFlags;
  bypassEntitlementInPreview?: boolean;
}

export const FULL_PLATFORM_CAPABILITIES: TemplateFeatureCapabilities = {
  cover: true,
  opening: true,
  quote: true,
  couple: true,
  countdown: true,
  multipleEvents: true,
  loveStory: true,
  imageBreak: true,
  gallery: true,
  rsvp: true,
  wishes: true,
  gift: true,
  music: true,
  lyrics: true,
  miniGame: true,
  photobooth: true,
  photoWall: true,
  closing: true,
  floatingBar: true,
  footer: true,
};

/** Archived v1 templates remain frozen; unified Phase 2F nav drawer was not retrofitted onto them. */
export const ARCHIVED_V1_CAPABILITIES: TemplateFeatureCapabilities = {
  ...FULL_PLATFORM_CAPABILITIES,
  floatingBar: false,
};

export const TEMPLATE_FEATURE_CAPABILITIES: Record<string, TemplateFeatureCapabilities> = {
  // 4 Renaissance v2 active defaults
  "botanical-sage@2.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "rose-terracotta@2.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "classic-burgundy@2.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "classic-signature@2.0.0": { ...FULL_PLATFORM_CAPABILITIES },

  // 3 ArchA v1 active templates
  "editorial-gold@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "minimal-ivory@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "coastal-navy@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },

  // 8 ArchB v1 active templates
  "the-heritage@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "the-magazine@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "the-garden@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "the-riviera@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "the-letter@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "the-atelier@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "the-noir@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },
  "the-celebration@1.0.0": { ...FULL_PLATFORM_CAPABILITIES },

  // 4 Archived v1 versions (frozen for pinned invitations)
  "botanical-sage@1.0.0": { ...ARCHIVED_V1_CAPABILITIES },
  "rose-terracotta@1.0.0": { ...ARCHIVED_V1_CAPABILITIES },
  "classic-burgundy@1.0.0": { ...ARCHIVED_V1_CAPABILITIES },
  "classic-signature@1.0.0": { ...ARCHIVED_V1_CAPABILITIES },
};

const MUTATION_FEATURES = new Set<PlatformFeatureKey>([
  "rsvp",
  "wishes",
  "miniGame",
  "photobooth",
  "photoWall",
]);

const EDITOR_NON_INTERACTIVE_FEATURES = new Set<PlatformFeatureKey>([
  "rsvp",
  "wishes",
  "miniGame",
  "photobooth",
  "photoWall",
  "lyrics",
  "floatingBar",
]);

function hasVisibleSection(
  doc: InvitationDocumentV1 | undefined,
  type: InvitationDocumentV1["sections"][number]["type"]
): boolean {
  if (!doc) return true;
  return doc.sections.some((section) => section.visible && section.type === type);
}

function isFeatureEnabledInDocument(
  key: PlatformFeatureKey,
  doc: InvitationDocumentV1 | undefined,
  env: RuntimeEnvironmentFlags
): boolean {
  if (!doc) return true;
  switch (key) {
    case "cover":
    case "opening":
    case "footer":
      return true;
    case "quote":
      return hasVisibleSection(doc, "quote");
    case "couple":
      return hasVisibleSection(doc, "couple");
    case "countdown":
      return hasVisibleSection(doc, "countdown");
    case "multipleEvents":
      return hasVisibleSection(doc, "events");
    case "loveStory":
      return hasVisibleSection(doc, "story");
    case "imageBreak":
      return hasVisibleSection(doc, "image_break");
    case "gallery":
      return hasVisibleSection(doc, "gallery");
    case "rsvp":
      return hasVisibleSection(doc, "rsvp");
    case "wishes":
      return hasVisibleSection(doc, "wishes");
    case "gift":
      return hasVisibleSection(doc, "digital_gift");
    case "miniGame":
      return hasVisibleSection(doc, "catch_the_love");
    case "closing":
      return hasVisibleSection(doc, "closing");
    case "floatingBar":
      return doc.features.floatingBar !== false;
    case "photobooth":
    case "photoWall":
      return Boolean(doc.features.photoBooth);
    case "music": {
      const hasAudio =
        env.hasAudioAsset !== undefined
          ? env.hasAudioAsset
          : Boolean(doc.audio?.src?.trim());
      return doc.features.backgroundMusic !== false && hasAudio;
    }
    case "lyrics": {
      const hasAudio =
        env.hasAudioAsset !== undefined
          ? env.hasAudioAsset
          : Boolean(doc.audio?.src?.trim());
      const musicOn = doc.features.backgroundMusic !== false && hasAudio;
      const hasLyrics =
        env.hasLyricsAsset !== undefined
          ? env.hasLyricsAsset
          : Boolean(doc.audio?.lyricsSrc?.trim() || doc.audio?.lyricsText?.trim());
      return musicOn && Boolean(doc.features.lyricsRail) && hasLyrics;
    }
    default:
      return true;
  }
}

function isFeatureEntitled(
  key: PlatformFeatureKey,
  entitlements: InvitationEntitlementFlags | null | undefined,
  renderMode: InvitationRenderMode,
  bypassInPreview: boolean
): boolean {
  if (renderMode === "preview" && bypassInPreview) return true;
  if (!entitlements) return true;
  if (key === "photobooth") return entitlements.photoBooth !== false;
  if (key === "photoWall") return entitlements.photoWall !== false;
  return true;
}

function checkRuntimeAvailability(
  key: PlatformFeatureKey,
  env: RuntimeEnvironmentFlags,
  renderMode: InvitationRenderMode
): { available: boolean; reason?: FeatureUnavailableReason } {
  if (key === "photobooth") {
    if (env.hasCameraSupport === false) {
      return { available: false, reason: "browser_unsupported" };
    }
    if (env.cameraPermissionDenied) {
      return { available: false, reason: "permission_required" };
    }
  }

  if (
    renderMode === "published" &&
    env.backendConfigured === false &&
    (key === "wishes" || key === "rsvp" || key === "photoWall")
  ) {
    return { available: false, reason: "environment_unavailable" };
  }

  return { available: true };
}

export function resolveTemplateCapabilities(
  input: ResolveTemplateCapabilitiesInput
): TemplateCapabilityResolutionMap {
  const defaultVer = DEFAULT_TEMPLATE_VERSIONS[input.templateId as TemplateId] ?? "1.0.0";
  const version = input.templateVersion ?? defaultVer;
  const key = makeTemplateVersionKey(input.templateId, version);
  const declared =
    input.templateVersion !== undefined
      ? TEMPLATE_FEATURE_CAPABILITIES[key]
      : TEMPLATE_FEATURE_CAPABILITIES[key] ??
        TEMPLATE_FEATURE_CAPABILITIES[makeTemplateVersionKey(input.templateId, defaultVer)];

  const env = input.environment ?? {};
  const bypassInPreview = input.bypassEntitlementInPreview ?? true;
  const result = {} as TemplateCapabilityResolutionMap;

  for (const featureKey of PLATFORM_FEATURE_KEYS) {
    const supported = declared ? Boolean(declared[featureKey]) : false;
    const enabled = isFeatureEnabledInDocument(featureKey, input.document, env);
    const entitled = isFeatureEntitled(
      featureKey,
      input.entitlements,
      input.renderMode,
      bypassInPreview
    );
    const runtimeCheck = checkRuntimeAvailability(featureKey, env, input.renderMode);
    const runtimeAvailable = runtimeCheck.available;
    const modeAvailable =
      input.renderMode === "editor"
        ? !EDITOR_NON_INTERACTIVE_FEATURES.has(featureKey)
        : true;

    let reason: FeatureUnavailableReason | undefined;
    if (!supported) {
      reason = "template_unsupported";
    } else if (!entitled) {
      reason = "entitlement_required";
    } else if (!enabled) {
      reason = "invitation_disabled";
    } else if (!runtimeAvailable) {
      reason = runtimeCheck.reason ?? "environment_unavailable";
    } else if (input.renderMode === "preview" && MUTATION_FEATURES.has(featureKey)) {
      reason = "preview_simulation";
    } else if (!modeAvailable) {
      reason = "invitation_disabled";
    }

    const visible = supported && entitled && enabled;
    const interactive =
      visible &&
      modeAvailable &&
      runtimeAvailable &&
      !(input.renderMode === "preview" && MUTATION_FEATURES.has(featureKey));

    result[featureKey] = {
      supported,
      enabled,
      entitled,
      modeAvailable,
      runtimeAvailable,
      visible,
      interactive,
      ...(reason ? { reason } : {}),
    };
  }

  return result;
}

export function buildTemplateManifest(entry: TemplateVersionEntry): TemplateManifest {
  const { designSystem, components, status } = entry;
  const versionKey = makeTemplateVersionKey(designSystem.id, designSystem.version);
  const supportedFeatures =
    TEMPLATE_FEATURE_CAPABILITIES[versionKey] ??
    (status === "archived"
      ? { ...ARCHIVED_V1_CAPABILITIES }
      : { ...FULL_PLATFORM_CAPABILITIES });

  return {
    id: designSystem.id,
    version: designSystem.version,
    versionKey,
    status,
    isDefaultVersion: DEFAULT_TEMPLATE_VERSIONS[designSystem.id] === designSystem.version,
    displayName: designSystem.displayName,
    category: designSystem.category ?? "editorial",
    defaultTheme: designSystem.appearance.defaultTheme,
    namespace: designSystem.namespace,
    archetype: designSystem.archetype,
    supportsPersonal: true,
    supportsReseller: true,
    supportedFeatures,
    overrideKeys: Object.keys(components),
  };
}

export function buildAllTemplateManifests(): TemplateManifest[] {
  return Object.values(TEMPLATE_VERSION_ENTRIES).map(buildTemplateManifest);
}

export function findUnsupportedFeatures(
  templateId: string,
  templateVersion?: string
): PlatformFeatureKey[] {
  const defaultVer = DEFAULT_TEMPLATE_VERSIONS[templateId as TemplateId] ?? "1.0.0";
  const version = templateVersion ?? defaultVer;
  const key = makeTemplateVersionKey(templateId, version);
  const declared = TEMPLATE_FEATURE_CAPABILITIES[key];
  if (!declared) return [...PLATFORM_FEATURE_KEYS];
  return PLATFORM_FEATURE_KEYS.filter((feature) => !declared[feature]);
}

export const SECTION_TYPE_TO_FEATURE_KEY: Partial<
  Record<InvitationDocumentV1["sections"][number]["type"], PlatformFeatureKey>
> = {
  quote: "quote",
  couple: "couple",
  countdown: "countdown",
  events: "multipleEvents",
  story: "loveStory",
  image_break: "imageBreak",
  gallery: "gallery",
  rsvp: "rsvp",
  wishes: "wishes",
  digital_gift: "gift",
  catch_the_love: "miniGame",
  closing: "closing",
};

export function getFeatureStateForSectionType(
  capabilities: TemplateCapabilityResolutionMap | undefined,
  sectionType: string
): ResolvedFeatureState | undefined {
  if (!capabilities) return undefined;
  const featureKey =
    sectionType === "cover"
      ? "cover"
      : SECTION_TYPE_TO_FEATURE_KEY[
          sectionType as InvitationDocumentV1["sections"][number]["type"]
        ];
  return featureKey ? capabilities[featureKey] : undefined;
}
