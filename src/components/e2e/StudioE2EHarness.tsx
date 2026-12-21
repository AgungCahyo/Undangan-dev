"use client";

import { useState } from "react";
import { Eye, LayoutGrid } from "lucide-react";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { VisualEditorStudio } from "@/src/components/dashboard/editor/VisualEditorStudio";
import { stopAllActiveAudio } from "@/src/lib/audio-coordinator";
import {
  canRedo,
  canUndo,
  commitEditorHistory,
  createEditorHistory,
  redoEditorHistory,
  undoEditorHistory,
} from "@/src/modules/editor/history";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export function StudioE2EHarness({
  initialDocument,
}: {
  initialDocument: InvitationDocumentV1;
}) {
  const [history, setHistory] = useState(() => createEditorHistory(initialDocument));
  const [mode, setMode] = useState<"editor" | "preview">("editor");
  const doc = history.present;

  const commit = (nextDoc: InvitationDocumentV1, coalesceKey?: string) => {
    setHistory((prev) => commitEditorHistory(prev, nextDoc, { coalesceKey }));
  };

  const update = (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => {
    commit(updater(structuredClone(history.present)), coalesceKey);
  };

  const openMode = (nextMode: "editor" | "preview") => {
    stopAllActiveAudio();
    setMode(nextMode);
  };

  if (mode === "preview") {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--bg-secondary)]">
        <header className="sticky top-0 z-[60] border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Eye size={14} />
            <span className="font-body text-xs font-medium text-[var(--text-primary)]">
              Pratinjau Draft Penuh
            </span>
          </div>
          <button
            type="button"
            data-testid="exit-preview-btn"
            onClick={() => openMode("editor")}
            className="btn-editorial-sm inline-flex items-center gap-1.5"
          >
            <LayoutGrid size={13} />
            Kembali ke Visual Studio
          </button>
        </header>
        <div className="flex-1 flex flex-col">
          <DocumentRenderer
            document={doc}
            invitationSlug="e2e-studio"
            invitationId="e2e-studio"
            guestName="Tamu Undangan"
            photoBoothPlacement="outside"
            renderMode="preview"
            isPreview
            applyDocumentTheme
          />
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[var(--bg-secondary)]">
      <VisualEditorStudio
        document={doc}
        invitationSlug="e2e-studio"
        invitationId="e2e-studio"
        canEdit
        entitlements={{
          maxInvitations: 5,
          maxGuests: 500,
          maxStorageMb: 500,
          canPublish: true,
          photoBooth: true,
          photoWall: true,
          whatsappBlast: true,
          removeBranding: true,
          premiumTemplates: true,
          customDomain: true,
          backgroundMusic: true,
          syncedLyrics: true,
          miniGame: true,
        }}
        canUndo={canUndo(history)}
        canRedo={canRedo(history)}
        undoCount={history.past.length}
        autosaveState="saved"
        dirty={false}
        saving={false}
        workspaceChrome={{
          title: doc.meta.title,
          slug: "e2e-studio",
          lifecycleLabel: "Draft",
          hasUnpublishedChanges: false,
          isPublished: false,
          readinessReady: true,
          readinessMissingCount: 0,
          showReadiness: false,
          publishing: false,
          onToggleReadiness: () => {},
          onOpenViewMode: (target) => {
            if (target === "preview") openMode("preview");
          },
          onPublish: () => {},
        }}
        onUndo={() => setHistory((prev) => undoEditorHistory(prev))}
        onRedo={() => setHistory((prev) => redoEditorHistory(prev))}
        onUpdateDocument={update}
        onCommitDocument={commit}
        onOpenMediaPicker={(_curr, onSelect) =>
          onSelect("/images/gallery-2.jpg")
        }
      />
    </div>
  );
}
