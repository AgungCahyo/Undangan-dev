"use client";

import type { CSSProperties, ReactNode } from "react";
import { themes } from "@/src/data/theme";
import { InvitationShell } from "./InvitationShell";
import { InvitationRuntimeProvider } from "@/src/context/InvitationRuntimeContext";
import {
  getSectionDefinition,
  renderRegisteredSection,
} from "@/src/modules/invitations/registry";
import {
  validateInvitationDocument,
  type InvitationDocumentV1,
} from "@/src/modules/invitations/schema";

export interface DocumentRendererProps {
  /** Canonical invitation document (validated again at render boundary). */
  document: InvitationDocumentV1 | unknown;
  /** Published or preview invitation slug used to scope interactive APIs. */
  invitationSlug?: string;
  /** Optional database UUID used to scope tenant Realtime and Storage paths. */
  invitationId?: string;
  guestName?: string;
  welcomeSection?: ReactNode;
  photoBoothPlacement?: "outside" | "inside";
  autoOpenCamera?: boolean;
  /**
   * Apply the document's palette as scoped CSS custom properties on the wrapper.
   * Keep true for `/i/[slug]` and previews so each invitation stays visually isolated.
   */
  applyDocumentTheme?: boolean;
  /** Public live rendering vs interactive visual editor canvas. */
  mode?: "public" | "editor";
  /** Currently selected section ID in editor mode. */
  selectedSectionId?: string | null;
  /** Triggered when a user clicks a section inside editor mode. */
  onSelectSection?: (sectionId: string) => void;
  /** Bypass wax-seal Opening immediately (used by Visual Editor body view). */
  skipOpening?: boolean;
}

function buildThemeStyle(doc: InvitationDocumentV1): CSSProperties {
  const palette = themes[doc.theme.name];
  if (!palette) return {};

  return {
    "--background": palette.bgPrimary,
    "--foreground": palette.textPrimary,
    "--bg-primary": palette.bgPrimary,
    "--bg-secondary": palette.bgSecondary,
    "--bg-elevated": palette.bgElevated,
    "--text-primary": palette.textPrimary,
    "--text-secondary": palette.textSecondary,
    "--text-tertiary": palette.textTertiary,
    "--muted": palette.muted,
    "--accent": palette.accent,
    "--accent-muted": palette.accentMuted,
    "--border": palette.border,
    "--border-subtle": palette.borderSubtle,
    "--overlay": palette.overlay,
  } as CSSProperties;
}

/**
 * Shared renderer for any validated `InvitationDocumentV1`.
 * Used identically by templates, legacy invitations, drafts, `/i/[slug]`, and Visual Editor.
 */
export function DocumentRenderer({
  document: rawDocument,
  invitationSlug,
  invitationId,
  guestName,
  welcomeSection,
  photoBoothPlacement = "outside",
  autoOpenCamera = false,
  applyDocumentTheme = true,
  mode = "public",
  selectedSectionId,
  onSelectSection,
  skipOpening = false,
}: DocumentRendererProps) {
  const validated = validateInvitationDocument(rawDocument);

  if (!validated.ok) {
    return (
      <section className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] px-6 py-16 text-center">
        <div className="max-w-md space-y-3">
          <h1 className="font-display text-2xl text-[var(--text-primary)]">
            Undangan tidak dapat ditampilkan
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Struktur dokumen undangan tidak valid. Silakan periksa kembali data undangan.
          </p>
        </div>
      </section>
    );
  }

  const doc = validated.document;
  const visibleSections = doc.sections.filter((section) => section.visible);
  const isEditor = mode === "editor";

  return (
    <InvitationRuntimeProvider
      invitationSlug={invitationSlug}
      invitationId={invitationId}
      metaTitle={doc.meta.title}
      coupleNames={doc.couple.displayPair}
      brideShortName={doc.couple.bride.shortName}
      groomShortName={doc.couple.groom.shortName}
      displayDate={doc.wedding.displayDate}
    >
      <div
        data-invitation-schema={doc.schemaVersion}
        data-invitation-theme={doc.theme.name}
        style={applyDocumentTheme ? buildThemeStyle(doc) : undefined}
        className="bg-[var(--bg-primary)] text-[var(--text-primary)] min-h-screen"
      >
        <InvitationShell
          document={doc}
          guestName={guestName}
          photoBoothPlacement={photoBoothPlacement}
          autoOpenCamera={autoOpenCamera}
          skipOpening={skipOpening}
          disableFloatingChrome={isEditor}
        >
          {welcomeSection}
          {visibleSections.map((section) => {
            const isSelected = isEditor && selectedSectionId === section.id;
            const def = getSectionDefinition(section.type);
            return (
              <div
                key={section.id}
                data-section-id={section.id}
                data-section-type={section.type}
                onClickCapture={
                  isEditor
                    ? (e) => {
                        const target = e.target as HTMLElement | null;
                        if (target?.closest("a")) {
                          e.preventDefault();
                        }
                        onSelectSection?.(section.id);
                      }
                    : undefined
                }
                className={
                  isEditor
                    ? `relative group cursor-pointer transition-shadow ${
                        isSelected
                          ? "ring-2 ring-[var(--accent)] ring-inset"
                          : "hover:ring-1 hover:ring-[var(--accent)]/60 hover:ring-inset"
                      }`
                    : undefined
                }
              >
                {isEditor && (
                  <div
                    className={`pointer-events-none absolute top-2 left-2 z-20 px-2 py-0.5 font-body text-[10px] uppercase tracking-[0.14em] transition-opacity ${
                      isSelected
                        ? "opacity-100 bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "opacity-0 group-hover:opacity-100 bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border)]"
                    }`}
                  >
                    {def.label}
                  </div>
                )}
                {renderRegisteredSection(section, { document: doc, guestName })}
              </div>
            );
          })}
        </InvitationShell>
      </div>
    </InvitationRuntimeProvider>
  );
}
