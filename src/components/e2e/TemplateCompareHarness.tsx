"use client";

import { useMemo } from "react";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import {
  applyTemplateToDocument,
  isRegisteredTemplateId,
} from "@/src/templates/registry";
import type { TemplateId } from "@/src/templates/types";
import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";

interface TemplateCompareHarnessProps {
  templateId: string;
  baseDocument: InvitationDocumentV1;
  screen: "cover" | "content";
  renderMode: InvitationRenderMode;
  guestName?: string;
}

export function TemplateCompareHarness({
  templateId,
  baseDocument,
  screen,
  renderMode,
  guestName = "Rendra Pratama & Keluarga",
}: TemplateCompareHarnessProps) {
  const doc = useMemo(() => {
    const resolvedId: TemplateId = isRegisteredTemplateId(templateId)
      ? templateId
      : "editorial-gold";
    return applyTemplateToDocument(baseDocument, resolvedId, {
      syncThemePalette: true,
      resetGlobalFonts: true,
    });
  }, [baseDocument, templateId]);

  return (
    <div
      data-testid="template-compare-root"
      data-compare-template={doc.template?.id}
      data-compare-screen={screen}
      data-compare-mode={renderMode}
      className="min-h-screen bg-[var(--bg-primary)]"
    >
      <DocumentRenderer
        key={`${doc.template?.id}-${screen}-${renderMode}`}
        document={doc}
        invitationSlug="template-compare"
        guestName={guestName}
        photoBoothPlacement="outside"
        renderMode={renderMode}
        mode={renderMode === "editor" ? "editor" : "public"}
        skipOpening={screen === "content"}
        isPreview={renderMode !== "published"}
        applyDocumentTheme
      />
    </div>
  );
}
