"use client";

import { useState, type CSSProperties } from "react";
import { Eye, Globe, LayoutGrid } from "lucide-react";
import { DocumentInvitationView } from "@/src/components/invitation/DocumentInvitationView";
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
  guestName = "Tamu Undangan",
}: {
  initialDocument: InvitationDocumentV1;
  guestName?: string;
}) {
  const [history, setHistory] = useState(() => createEditorHistory(initialDocument));
  const [mode, setMode] = useState<"editor" | "preview" | "published">("editor");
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

  const openMode = (nextMode: "editor" | "preview" | "published") => {
    stopAllActiveAudio();
    setMode(nextMode);
  };

  if (mode === "published") {
    return (
      <div
        style={{ "--kn-preview-header-h": "49px" } as CSSProperties}
        className="min-h-screen flex flex-col bg-[var(--bg-secondary)]"
      >
        <header className="sticky top-0 z-[60] border-b border-[var(--border)] bg-[var(--bg-elevated)] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Globe size={14} className="shrink-0" />
            <span className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
              Hasil Terpublikasi
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="back-to-preview-btn"
              onClick={() => openMode("preview")}
              className="btn-editorial-sm inline-flex items-center gap-1 !px-2 sm:!px-3"
            >
              <Eye size={13} />
              <span>Pratinjau</span>
            </button>
            <button
              type="button"
              data-testid="exit-published-btn"
              onClick={() => openMode("editor")}
              className="btn-editorial-sm inline-flex items-center gap-1 !px-2 sm:!px-3"
            >
              <LayoutGrid size={13} />
              <span className="hidden sm:inline">Kembali ke Visual </span>
              <span>Studio</span>
            </button>
          </div>
        </header>
        <div className="flex-1 flex flex-col">
          <DocumentInvitationView
            document={doc}
            invitationSlug="e2e-studio"
            invitationId="e2e-studio"
            guestName={guestName}
            photoBoothPlacement="outside"
          />
        </div>
      </div>
    );
  }

  if (mode === "preview") {
    return (
      <div
        style={{ "--kn-preview-header-h": "49px" } as CSSProperties}
        className="min-h-screen flex flex-col bg-[var(--bg-secondary)]"
      >
        <header className="sticky top-0 z-[60] border-b border-[var(--border)] bg-[var(--bg-elevated)] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Eye size={14} className="shrink-0" />
            <span className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
              Pratinjau Draft
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="view-published-btn"
              onClick={() => openMode("published")}
              className="btn-editorial-sm inline-flex items-center gap-1 !px-2 sm:!px-3"
            >
              <Globe size={13} />
              <span className="hidden sm:inline">Lihat Hasil </span>
              <span>Terpublikasi</span>
            </button>
            <button
              type="button"
              data-testid="exit-preview-btn"
              onClick={() => openMode("editor")}
              className="btn-editorial-sm inline-flex items-center gap-1 !px-2 sm:!px-3"
            >
              <LayoutGrid size={13} />
              <span className="hidden sm:inline">Kembali ke Visual </span>
              <span>Studio</span>
            </button>
          </div>
        </header>
        <div className="flex-1 flex flex-col">
          <DocumentRenderer
            document={doc}
            invitationSlug="e2e-studio"
            invitationId="e2e-studio"
            guestName={guestName}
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
        onOpenMediaPicker={(_curr, onSelect) => {
          const override =
            typeof window !== "undefined"
              ? (window as unknown as { __knE2eNextMediaUrl?: string })
                  .__knE2eNextMediaUrl
              : undefined;
          onSelect(override || "/images/gallery-2.jpg");
        }}
      />
    </div>
  );
}
