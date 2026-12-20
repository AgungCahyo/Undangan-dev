"use client";

import type { CSSProperties, ReactNode } from "react";
import { themes } from "@/src/data/theme";
import { InvitationShell } from "./InvitationShell";
import { InvitationRuntimeProvider } from "@/src/context/InvitationRuntimeContext";
import { renderRegisteredSection } from "@/src/modules/invitations/registry";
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
 * Used identically by templates, legacy invitations, drafts, and `/i/[slug]`.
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
        >
          {welcomeSection}
          {visibleSections.map((section) => (
            <div key={section.id} data-section-id={section.id} data-section-type={section.type}>
              {renderRegisteredSection(section, { document: doc, guestName })}
            </div>
          ))}
        </InvitationShell>
      </div>
    </InvitationRuntimeProvider>
  );
}
