"use client";

import { useMemo, useState } from "react";
import { Eye, FileText, X } from "lucide-react";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { InvitationBuilder } from "@/src/components/dashboard/builder/InvitationBuilder";
import { stopAllActiveAudio } from "@/src/lib/audio-coordinator";
import {
  canRedo,
  canUndo,
  commitEditorHistory,
  createEditorHistory,
  redoEditorHistory,
  undoEditorHistory,
} from "@/src/modules/editor/history";
import { evaluatePublicationReadiness } from "@/src/modules/invitations/readiness";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

import type { BuilderStepId } from "@/src/components/dashboard/builder/builder-helpers";

const SAMPLE_LIBRARY_IMAGES = [
  "/assets/wedding/botanical-sage/cover.webp",
  "/assets/wedding/botanical-sage/bride.webp",
  "/assets/wedding/botanical-sage/groom.webp",
  "/assets/wedding/editorial-gold/cover.webp",
  "/assets/wedding/minimal-ivory/cover.webp",
  "/assets/wedding/rose-terracotta/cover.webp",
];

export function BuilderE2EHarness({
  initialDocument,
  tenantType = "personal",
  initialStep = "content",
}: {
  initialDocument: InvitationDocumentV1;
  tenantType?: "personal" | "reseller" | "whitelabel";
  initialStep?: BuilderStepId;
}) {
  const [history, setHistory] = useState(() => createEditorHistory(initialDocument));
  const [mode, setMode] = useState<"builder" | "preview" | "operations">("builder");
  const [isPublished, setIsPublished] = useState(false);
  const [pickerState, setPickerState] = useState<{
    currentUrl: string;
    onSelect: (url: string) => void;
  } | null>(null);

  const doc = history.present;
  const readiness = useMemo(
    () => evaluatePublicationReadiness(doc, "nadia-dimas"),
    [doc]
  );

  const update = (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => {
    setHistory((prev) =>
      commitEditorHistory(prev, updater(structuredClone(prev.present)), {
        coalesceKey,
        skipClone: true,
      })
    );
  };

  const openMode = (nextMode: "builder" | "preview" | "operations") => {
    stopAllActiveAudio({ resetTime: true });
    setMode(nextMode);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)]">
      {mode === "builder" ? (
        <InvitationBuilder
          invitationId="e2e-builder"
          invitationSlug="nadia-dimas"
          tenantType={tenantType}
          initialStep={initialStep}
          document={doc}
          canEdit
          isPublished={isPublished}
          hasUnpublishedChanges={!isPublished && history.past.length > 0}
          lifecycleLabel={isPublished ? "Terbit" : "Draft"}
          syncedLyricsEntitled
          miniGameEntitled
          photoBoothEntitled
          readiness={readiness}
          autosaveState="saved"
          dirty={false}
          publishing={false}
          canUndo={canUndo(history)}
          canRedo={canRedo(history)}
          onUndo={() => setHistory((prev) => undoEditorHistory(prev))}
          onRedo={() => setHistory((prev) => redoEditorHistory(prev))}
          onUpdateDocument={update}
          onPublish={async () => {
            if (readiness.ready) {
              setIsPublished(true);
            }
          }}
          onOpenOperations={() => openMode("operations")}
          onOpenMediaPicker={(currentUrl, onSelect) =>
            setPickerState({
              currentUrl,
              onSelect: (url) => {
                onSelect(url);
                setPickerState(null);
              },
            })
          }
        />
      ) : mode === "operations" ? (
        <div className="min-h-screen flex flex-col">
          <header className="border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 flex items-center justify-between gap-3">
            <span className="font-body text-xs font-medium">Operasional Tamu (E2E)</span>
            <button
              type="button"
              onClick={() => openMode("builder")}
              className="btn-editorial-sm inline-flex items-center gap-1.5"
            >
              <FileText size={13} />
              Kembali ke Builder
            </button>
          </header>
          <main className="p-8 text-center font-body text-sm text-[var(--text-secondary)]">
            Halaman operasional tamu aktif.
          </main>
        </div>
      ) : (
        <div className="min-h-screen flex flex-col bg-[var(--bg-secondary)]">
          <header className="sticky top-0 z-[60] border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Eye size={14} />
              <span className="font-body text-xs font-medium text-[var(--text-primary)]">
                Pratinjau Draft Penuh
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openMode("builder")}
                className="btn-editorial-sm inline-flex items-center gap-1.5"
              >
                <FileText size={13} />
                Kembali ke Editor
              </button>
            </div>
          </header>
          <div className="flex-1 flex flex-col">
            <DocumentRenderer
              document={doc}
              invitationSlug="nadia-dimas"
              invitationId="e2e-builder"
              guestName="Tamu Undangan"
              photoBoothPlacement="outside"
              renderMode="preview"
              isPreview
              applyDocumentTheme
            />
          </div>
        </div>
      )}

      {pickerState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pemilih Media Undangan"
          className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-xs overflow-y-auto p-4 sm:p-8 flex items-center justify-center"
        >
          <div className="w-full max-w-xl bg-[var(--bg-primary)] border border-[var(--border)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-[var(--text-primary)]">Koleksi Foto</h2>
              <button
                type="button"
                aria-label="Tutup koleksi foto"
                onClick={() => setPickerState(null)}
                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {SAMPLE_LIBRARY_IMAGES.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => pickerState.onSelect(src)}
                  className={`aspect-square border overflow-hidden ${
                    pickerState.currentUrl === src
                      ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]"
                      : "border-[var(--border-subtle)] hover:border-[var(--border)]"
                  }`}
                >
                  <img
                    src={resolvePreviewImageUrl(src, 384)}
                    alt={src}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
