import type { InvitationDocumentV1, InvitationSection, InvitationSectionType, PersonData } from "./schema";

/**
 * Pure, index-safe display helpers for invitation documents.
 * Avoids brittle character offsets (`charAt(10)`) or hardcoded token splits.
 */

export function getCoupleMonogram(
  bride: Pick<PersonData, "monogramInitial" | "shortName" | "name">,
  groom: Pick<PersonData, "monogramInitial" | "shortName" | "name">
): string {
  const first = (bride.monogramInitial || bride.shortName || bride.name).trim().charAt(0).toUpperCase();
  const second = (groom.monogramInitial || groom.shortName || groom.name).trim().charAt(0).toUpperCase();
  return `${first}${second}`;
}

export function getPersonShortName(person: Pick<PersonData, "shortName" | "name">): string {
  return person.shortName.trim() || person.name.trim().split(/\s+/)[0] || "";
}

export function getVisibleSections(document: InvitationDocumentV1): InvitationSection[] {
  return document.sections.filter((section) => section.visible);
}

export function findSectionByType<T extends InvitationSectionType>(
  document: InvitationDocumentV1,
  type: T
): Extract<InvitationSection, { type: T }> | undefined {
  return document.sections.find(
    (section): section is Extract<InvitationSection, { type: T }> => section.type === type
  );
}
