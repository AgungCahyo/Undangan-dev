import {
  SECTION_TYPE_NAV_LABEL,
  SECTION_TYPE_TARGET_ID,
} from "@/src/lib/floating-bar";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import {
  getFeatureStateForSectionType,
  type TemplateCapabilityResolutionMap,
} from "./capabilities";
import type { TemplateFloatingBarNavSection } from "./contracts";

export const DEFAULT_FALLBACK_NAVIGATION: readonly TemplateFloatingBarNavSection[] = [
  { id: "cover", type: "cover", label: SECTION_TYPE_NAV_LABEL.cover, targetId: "top" },
  { id: "couple", type: "couple", label: SECTION_TYPE_NAV_LABEL.couple, targetId: "couple" },
  { id: "events", type: "events", label: SECTION_TYPE_NAV_LABEL.events, targetId: "events" },
  { id: "gallery", type: "gallery", label: SECTION_TYPE_NAV_LABEL.gallery, targetId: "gallery" },
  { id: "rsvp", type: "rsvp", label: SECTION_TYPE_NAV_LABEL.rsvp, targetId: "rsvp" },
  { id: "wishes", type: "wishes", label: SECTION_TYPE_NAV_LABEL.wishes, targetId: "wishes" },
  {
    id: "digital_gift",
    type: "digital_gift",
    label: SECTION_TYPE_NAV_LABEL.digital_gift,
    targetId: "gift",
  },
  {
    id: "catch_the_love",
    type: "catch_the_love",
    label: SECTION_TYPE_NAV_LABEL.catch_the_love,
    targetId: "game",
  },
];

export interface NavigationRegistryOptions {
  showGameButton?: boolean;
  excludeNonNavSections?: boolean;
  capabilities?: TemplateCapabilityResolutionMap;
}

export function normalizeNavigationSections(
  rawSections?: readonly TemplateFloatingBarNavSection[],
  options: NavigationRegistryOptions = {}
): TemplateFloatingBarNavSection[] {
  const { showGameButton = true, excludeNonNavSections = true, capabilities } = options;
  const source =
    rawSections && rawSections.length > 0
      ? rawSections
      : DEFAULT_FALLBACK_NAVIGATION;

  const seenTargets = new Set<string>();
  const seenIds = new Set<string>();
  const items: TemplateFloatingBarNavSection[] = [];

  if (!source.some((section) => section.targetId === "top")) {
    const coverState = getFeatureStateForSectionType(capabilities, "cover");
    if (!coverState || coverState.visible) {
      items.push({
        id: "cover",
        type: "cover",
        label: SECTION_TYPE_NAV_LABEL.cover,
        targetId: "top",
      });
      seenTargets.add("top");
      seenIds.add("cover");
    }
  }

  for (const section of source) {
    if (
      excludeNonNavSections &&
      (section.type === "image_break" || section.type === "custom")
    ) {
      continue;
    }
    if (!showGameButton && section.type === "catch_the_love") {
      continue;
    }
    const featureState = getFeatureStateForSectionType(capabilities, section.type);
    if (featureState && !featureState.visible) {
      continue;
    }
    const targetId =
      section.targetId || SECTION_TYPE_TARGET_ID[section.type] || section.id;
    if (!targetId || seenTargets.has(targetId)) continue;
    seenTargets.add(targetId);

    const baseId = section.id?.trim() || targetId;
    let uniqueId = baseId;
    let suffix = 2;
    while (seenIds.has(uniqueId)) {
      uniqueId = `${baseId}-${suffix}`;
      suffix += 1;
    }
    seenIds.add(uniqueId);

    items.push({
      id: uniqueId,
      type: section.type,
      label:
        section.label?.trim() ||
        SECTION_TYPE_NAV_LABEL[section.type] ||
        uniqueId,
      targetId,
    });
  }

  return items;
}

export function buildInvitationNavigationRegistry(
  doc: InvitationDocumentV1 | undefined,
  options: NavigationRegistryOptions = {}
): TemplateFloatingBarNavSection[] | undefined {
  if (!doc) return undefined;

  const { capabilities } = options;
  const hasVisibleGame = doc.sections.some(
    (section) => section.visible && section.type === "catch_the_love"
  );
  const gameAllowed = capabilities ? capabilities.miniGame.visible : hasVisibleGame;
  const raw: TemplateFloatingBarNavSection[] = doc.sections
    .filter((section) => {
      if (!section.visible) return false;
      const state = getFeatureStateForSectionType(capabilities, section.type);
      return state ? state.visible : true;
    })
    .map((section) => ({
      id: section.id,
      type: section.type,
      label:
        "sectionLabel" in section.props &&
        typeof section.props.sectionLabel === "string" &&
        section.props.sectionLabel.trim()
          ? section.props.sectionLabel.trim()
          : SECTION_TYPE_NAV_LABEL[section.type] ?? section.id,
      targetId: SECTION_TYPE_TARGET_ID[section.type] ?? section.id,
    }));

  return normalizeNavigationSections(raw, {
    ...options,
    showGameButton: options.showGameButton ?? gameAllowed,
  });
}
