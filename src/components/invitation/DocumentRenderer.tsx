"use client";

import {
  memo,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Trash2,
  Unlock,
} from "lucide-react";
import { themes } from "@/src/data/theme";
import { InvitationShell } from "./InvitationShell";
import {
  InvitationRuntimeProvider,
  resolveInvitationRenderMode,
  type InvitationRenderMode,
} from "@/src/context/InvitationRuntimeContext";
import {
  getSectionDefinition,
  renderRegisteredSection,
} from "@/src/modules/invitations/registry";
import {
  validateInvitationDocument,
  type InvitationDocumentV1,
} from "@/src/modules/invitations/schema";
import {
  buildDocumentSectionStylesheet,
  isSectionHiddenOnViewport,
  sectionHasOverlay,
  type EditorViewport,
} from "@/src/modules/invitations/styles";
import {
  resolveTemplateVersion,
} from "@/src/templates/registry";
import {
  getFeatureStateForSectionType,
  resolveTemplateCapabilities,
  type InvitationEntitlementFlags,
  type RuntimeEnvironmentFlags,
} from "@/src/templates/shared/capabilities";
import { normalizeInvitationRuntimeData } from "@/src/templates/shared/normalization";
import { buildTemplateStylesheet } from "@/src/templates/types";

export interface DocumentRendererQuickActions {
  onMoveUp?: (sectionId: string) => void;
  onMoveDown?: (sectionId: string) => void;
  onToggleVisibility?: (sectionId: string) => void;
  onToggleLock?: (sectionId: string) => void;
  onDuplicate?: (sectionId: string) => void;
  onDelete?: (sectionId: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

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
  /** Explicit rendering mode across editor canvas, interactive preview, and published invitation. */
  renderMode?: InvitationRenderMode;
  /** Public live rendering vs interactive visual editor canvas. */
  mode?: "public" | "editor";
  /** Active viewport when previewing responsive overrides in editor mode. */
  previewViewport?: EditorViewport;
  /** Currently selected section ID in editor mode. */
  selectedSectionId?: string | null;
  /** Triggered when a user clicks a section inside editor mode. */
  onSelectSection?: (sectionId: string) => void;
  /** Whether the cover is actively selected in editor mode. */
  isCoverSelected?: boolean;
  /** Triggered when a user clicks the cover inside editor mode. */
  onSelectCover?: () => void;
  /** Triggered when a user clicks the floating bar or floating music widget inside editor mode. */
  onSelectFloatingChrome?: (target: "music" | "features") => void;
  /** Selected element ID inside a custom section in editor mode. */
  selectedElementId?: string | null;
  /** Multi-selected element IDs inside a custom section in editor mode. */
  selectedElementIds?: string[];
  /** Triggered when a user selects an element inside a custom section. */
  onSelectElement?: (
    sectionId: string,
    elementId: string,
    additive: boolean
  ) => void;
  /** Triggered when a user finishes inline text editing on a custom text element. */
  onUpdateCustomText?: (
    sectionId: string,
    elementId: string,
    nextText: string
  ) => void;
  /** Triggered on right-click of a section in editor mode. */
  onContextMenuSection?: (e: MouseEvent, sectionId: string) => void;
  /** Triggered on right-click of a custom element in editor mode. */
  onContextMenuElement?: (
    e: MouseEvent,
    sectionId: string,
    elementId: string
  ) => void;
  /** Triggered when dragging the bottom resize handle to adjust minHeight. */
  onResizeSectionMinHeight?: (
    sectionId: string,
    nextMinHeight: number,
    commit?: boolean
  ) => void;
  /** Optional quick actions bar on selected section in editor mode. */
  quickActions?: DocumentRendererQuickActions;
  /** Bypass wax-seal Opening immediately (used by Visual Editor body view). */
  skipOpening?: boolean;
  /** Show hidden sections with a subtle indicator in editor mode. */
  showHiddenSections?: boolean;
  /** Render in preview mode without calling live guest APIs (e.g. template previews). */
  isPreview?: boolean;
  /** Keep cover/floating chrome contained inside a bounded preview container instead of full browser viewport. */
  containedInFrame?: boolean;
  /** Optional entitlement flags enforced at the canonical runtime boundary. */
  entitlements?: InvitationEntitlementFlags | null;
  /** Optional runtime environment flags (e.g. backend/camera/audio availability). */
  runtimeEnvironment?: RuntimeEnvironmentFlags;
}

const LEGACY_BARE_FONT_DEFAULTS = new Set([
  "Cormorant Garamond",
  "DM Sans",
]);

export function isEmptyOptionalGuestSection(
  section: InvitationDocumentV1["sections"][number]
): boolean {
  if (section.type === "story") {
    return !section.props.items.some(
      (item) =>
        item.title.trim().length > 0 ||
        item.description.trim().length > 0 ||
        item.date.trim().length > 0
    );
  }
  if (section.type === "gallery") {
    return !section.props.items.some((item) => item.src.trim().length > 0);
  }
  if (section.type === "digital_gift") {
    return !section.props.methods.some(
      (m) =>
        m.accountNumber.trim().length > 0 ||
        m.accountHolder.trim().length > 0 ||
        m.label.trim().length > 0
    );
  }
  return false;
}

function buildThemeStyle(doc: InvitationDocumentV1): CSSProperties {
  const palette = themes[doc.theme.name];
  const style: Record<string, string> = {};

  if (palette) {
    style["--background"] = palette.bgPrimary;
    style["--foreground"] = palette.textPrimary;
    style["--bg-primary"] = palette.bgPrimary;
    style["--bg-secondary"] = palette.bgSecondary;
    style["--bg-elevated"] = palette.bgElevated;
    style["--text-primary"] = palette.textPrimary;
    style["--text-secondary"] = palette.textSecondary;
    style["--text-tertiary"] = palette.textTertiary;
    style["--muted"] = palette.muted;
    style["--accent"] = palette.accent;
    style["--accent-muted"] = palette.accentMuted;
    style["--border"] = palette.border;
    style["--border-subtle"] = palette.borderSubtle;
    style["--overlay"] = palette.overlay;
  }

  // Only override the template's independent font system when the user has
  // explicitly customized a global font (skip legacy bare default strings).
  if (doc.theme.fonts?.display && !LEGACY_BARE_FONT_DEFAULTS.has(doc.theme.fonts.display)) {
    style["--font-display"] = doc.theme.fonts.display;
    style["--kn-tpl-font-display"] = doc.theme.fonts.display;
  }
  if (doc.theme.fonts?.body && !LEGACY_BARE_FONT_DEFAULTS.has(doc.theme.fonts.body)) {
    style["--font-body"] = doc.theme.fonts.body;
    style["--kn-tpl-font-body"] = doc.theme.fonts.body;
  }

  return style as CSSProperties;
}

/**
 * Shared renderer for any validated `InvitationDocumentV1`.
 * Used identically by templates, legacy invitations, drafts, `/i/[slug]`, and Visual Editor.
 */
function DocumentRendererInner({
  document: rawDocument,
  invitationSlug,
  invitationId,
  guestName,
  welcomeSection,
  photoBoothPlacement = "outside",
  autoOpenCamera = false,
  applyDocumentTheme = true,
  renderMode,
  mode = "public",
  previewViewport = "desktop",
  selectedSectionId,
  onSelectSection,
  isCoverSelected = false,
  onSelectCover,
  onSelectFloatingChrome,
  selectedElementId,
  selectedElementIds,
  onSelectElement,
  onUpdateCustomText,
  onContextMenuSection,
  onContextMenuElement,
  onResizeSectionMinHeight,
  quickActions,
  skipOpening = false,
  showHiddenSections = true,
  isPreview = false,
  containedInFrame = false,
  entitlements,
  runtimeEnvironment,
}: DocumentRendererProps) {
  const reactScopeId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resizeCleanupRef = useRef<(() => void) | null>(null);
  const [resizingHeightPx, setResizingHeightPx] = useState<{
    sectionId: string;
    height: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      resizeCleanupRef.current?.();
      resizeCleanupRef.current = null;
    };
  }, []);
  const validated = useMemo(
    () => validateInvitationDocument(rawDocument),
    [rawDocument]
  );

  const doc = validated.ok ? validated.document : null;
  const resolvedRenderMode = resolveInvitationRenderMode({
    renderMode,
    mode,
    isPreview,
  });
  const isEditor = resolvedRenderMode === "editor";
  const stylesheetMode = isEditor ? "editor" : "public";

  const templateResolution = useMemo(() => {
    if (!doc) return null;
    return resolveTemplateVersion(doc);
  }, [doc]);

  const activeTemplate =
    templateResolution && templateResolution.ok
      ? templateResolution.designSystem
      : null;

  const templateStylesheet = useMemo(() => {
    if (!activeTemplate) return "";
    return buildTemplateStylesheet(activeTemplate, {
      mode: stylesheetMode,
      previewViewport,
      renderMode: resolvedRenderMode,
    });
  }, [activeTemplate, stylesheetMode, previewViewport, resolvedRenderMode]);

  const templateOverrides =
    templateResolution && templateResolution.ok
      ? templateResolution.components
      : undefined;

  const scopedStylesheet = useMemo(() => {
    if (!doc) return "";
    return buildDocumentSectionStylesheet(doc, {
      scopeId: reactScopeId,
      mode: stylesheetMode,
      previewViewport,
    });
  }, [doc, reactScopeId, stylesheetMode, previewViewport]);

  const isArchivedTemplateVersion =
    templateResolution && templateResolution.ok
      ? templateResolution.isArchivedVersion
      : false;

  const displayDoc = useMemo(() => {
    if (!doc || isEditor) return doc;
    const filtered = doc.sections.filter((s) => !isEmptyOptionalGuestSection(s));
    return filtered.length === doc.sections.length
      ? doc
      : { ...doc, sections: filtered };
  }, [doc, isEditor]);

  const capabilities = useMemo(() => {
    if (!displayDoc || !activeTemplate) return undefined;
    return resolveTemplateCapabilities({
      templateId: activeTemplate.id,
      templateVersion: activeTemplate.version,
      document: displayDoc,
      renderMode: resolvedRenderMode,
      entitlements,
      environment: runtimeEnvironment,
    });
  }, [displayDoc, activeTemplate, resolvedRenderMode, entitlements, runtimeEnvironment]);

  const runtimeData = useMemo(() => {
    if (!displayDoc) return undefined;
    return normalizeInvitationRuntimeData(displayDoc, resolvedRenderMode);
  }, [displayDoc, resolvedRenderMode]);

  if (!doc) {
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

  if (templateResolution && !templateResolution.ok) {
    return (
      <section
        data-kn-template-error={templateResolution.code}
        data-kn-requested-template={templateResolution.requestedId}
        data-kn-requested-version={templateResolution.requestedVersion ?? ""}
        className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] px-6 py-16 text-center"
      >
        <div className="max-w-md space-y-3 border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
          <h1 className="font-display text-2xl text-[var(--text-primary)]">
            Versi template tidak tersedia
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            {templateResolution.message}
          </p>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Silakan hubungi pemilik undangan atau pilih ulang template di editor.
          </p>
        </div>
      </section>
    );
  }

  const renderedSections = isEditor
    ? showHiddenSections
      ? doc.sections
      : doc.sections.filter((s) => !isSectionHiddenOnViewport(s, previewViewport))
    : (displayDoc?.sections ?? doc.sections).filter((s) => {
        if (!s.visible) return false;
        const featureState = getFeatureStateForSectionType(capabilities, s.type);
        return featureState ? featureState.visible : true;
      });

  return (
    <InvitationRuntimeProvider
      invitationSlug={invitationSlug}
      invitationId={invitationId}
      templateId={activeTemplate?.id}
      templateVersion={activeTemplate?.version}
      isArchivedTemplateVersion={isArchivedTemplateVersion}
      metaTitle={doc.meta.title}
      coupleNames={doc.couple.displayPair}
      brideShortName={doc.couple.bride.shortName}
      groomShortName={doc.couple.groom.shortName}
      displayDate={doc.wedding.displayDate}
      renderMode={resolvedRenderMode}
      isPreview={resolvedRenderMode !== "published"}
      capabilities={capabilities}
      runtimeData={runtimeData}
      entitlements={entitlements}
    >
      <div
        data-inv-scope={reactScopeId}
        data-inv-render-mode={resolvedRenderMode}
        data-invitation-schema={doc.schemaVersion}
        data-invitation-theme={doc.theme.name}
        data-kn-template={activeTemplate?.id}
        data-kn-template-version={activeTemplate?.version}
        data-inv-viewport={isEditor || previewViewport !== "desktop" ? previewViewport : undefined}
        style={applyDocumentTheme ? buildThemeStyle(doc) : undefined}
        className={`${activeTemplate?.namespace ?? ""} bg-[var(--bg-primary)] text-[var(--text-primary)] ${
          containedInFrame ? "h-full min-h-full relative" : "min-h-screen"
        }`}
      >
        {templateStylesheet && (
          <style
            data-kn-template-style={activeTemplate?.id}
            data-kn-template-version={activeTemplate?.version}
            dangerouslySetInnerHTML={{ __html: templateStylesheet }}
          />
        )}
        {scopedStylesheet && (
          <style
            data-inv-override-style={reactScopeId}
            dangerouslySetInnerHTML={{ __html: scopedStylesheet }}
          />
        )}

        <InvitationShell
          document={displayDoc ?? doc}
          guestName={guestName}
          photoBoothPlacement={photoBoothPlacement}
          autoOpenCamera={autoOpenCamera}
          renderMode={resolvedRenderMode}
          skipOpening={skipOpening}
          isCoverSelected={isCoverSelected}
          onSelectCover={onSelectCover}
          onSelectFloatingChrome={onSelectFloatingChrome}
          templateOverrides={templateOverrides}
          containedInFrame={containedInFrame}
        >
          {welcomeSection}
          {renderedSections.map((section, idx) => {
            const isSelected = isEditor && selectedSectionId === section.id;
            const isLocked = Boolean(section.locked);
            const isHiddenNow = isSectionHiddenOnViewport(section, previewViewport);
            const isGloballyHidden = !section.visible;
            const hasOverlay = sectionHasOverlay(
              section,
              previewViewport
            );
            const def = getSectionDefinition(section.type);
            const isFirst = idx === 0;
            const isLast = idx === renderedSections.length - 1;
            const canEditActions = Boolean(isEditor && quickActions?.canEdit);

            return (
              <div
                key={section.id}
                data-section-id={section.id}
                data-inv-sec={section.id}
                data-section-type={section.type}
                onClickCapture={
                  isEditor
                    ? (e) => {
                        const target = e.target as HTMLElement | null;
                        if (
                          target?.closest("[data-editor-quickbar]") ||
                          target?.closest("[data-editor-resize-handle]")
                        ) {
                          return;
                        }
                        if (target?.closest("a")) {
                          e.preventDefault();
                        }
                        if (target?.closest("[data-custom-element-id]")) {
                          return;
                        }
                        onSelectSection?.(section.id);
                      }
                    : undefined
                }
                onContextMenu={
                  isEditor && onContextMenuSection
                    ? (e) => {
                        const target = e.target as HTMLElement | null;
                        if (target?.closest("[data-custom-element-id]")) {
                          return;
                        }
                        e.preventDefault();
                        onContextMenuSection(e, section.id);
                      }
                    : undefined
                }
                className={`relative ${
                  isEditor
                    ? `group cursor-pointer transition-shadow ${
                        isSelected
                          ? "ring-2 ring-[var(--accent)] ring-inset z-[2]"
                          : "hover:ring-1 hover:ring-[var(--accent)]/60 hover:ring-inset"
                      } ${isHiddenNow ? "opacity-45" : ""}`
                    : ""
                }`}
              >
                {hasOverlay && (
                  <div
                    data-inv-overlay=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0"
                  />
                )}

                {isEditor && (
                  <div
                    data-editor-quickbar=""
                    className={`absolute top-2 left-2 right-2 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none transition-opacity ${
                      isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 pointer-events-auto shadow-xs">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 font-body text-[10px] uppercase tracking-[0.12em] ${
                          isSelected
                            ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                            : "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border)]"
                        }`}
                      >
                        {isLocked && <Lock size={10} aria-hidden="true" />}
                        {def.label}
                      </span>
                      {isHiddenNow && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 font-body text-[10px] bg-amber-100 text-amber-900 border border-amber-300">
                          <EyeOff size={10} aria-hidden="true" />
                          {isGloballyHidden
                            ? "Tersembunyi"
                            : `Tersembunyi di ${previewViewport}`}
                        </span>
                      )}
                    </div>

                    {isSelected && canEditActions && quickActions && (
                      <div
                        className="inline-flex items-center bg-[var(--bg-elevated)] border border-[var(--border)] shadow-xs pointer-events-auto"
                        role="toolbar"
                        aria-label={`Aksi cepat ${def.label}`}
                      >
                        <button
                          type="button"
                          disabled={isFirst || isLocked}
                          onClick={(e) => {
                            e.stopPropagation();
                            quickActions.onMoveUp?.(section.id);
                          }}
                          title="Geser ke atas"
                          aria-label="Geser ke atas"
                          className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-35"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={isLast || isLocked}
                          onClick={(e) => {
                            e.stopPropagation();
                            quickActions.onMoveDown?.(section.id);
                          }}
                          title="Geser ke bawah"
                          aria-label="Geser ke bawah"
                          className="p-1.5 border-l border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-35"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            quickActions.onToggleVisibility?.(section.id);
                          }}
                          title={section.visible ? "Sembunyikan" : "Tampilkan"}
                          aria-label={section.visible ? "Sembunyikan bagian" : "Tampilkan bagian"}
                          className="p-1.5 border-l border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                        >
                          {section.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            quickActions.onToggleLock?.(section.id);
                          }}
                          title={isLocked ? "Buka kunci bagian" : "Kunci bagian"}
                          aria-label={isLocked ? "Buka kunci bagian" : "Kunci bagian"}
                          className={`p-1.5 border-l border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)] ${
                            isLocked
                              ? "text-amber-700"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            quickActions.onDuplicate?.(section.id);
                          }}
                          title="Duplikasi bagian (Ctrl/Cmd+D)"
                          aria-label="Duplikasi bagian"
                          className="p-1.5 border-l border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                        >
                          <Copy size={12} />
                        </button>
                        {quickActions.canDelete !== false && (
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={(e) => {
                              e.stopPropagation();
                              quickActions.onDelete?.(section.id);
                            }}
                            title={isLocked ? "Buka kunci untuk menghapus" : "Hapus bagian"}
                            aria-label="Hapus bagian"
                            className="p-1.5 border-l border-[var(--border-subtle)] text-[var(--text-tertiary)] hover:text-red-700 hover:bg-red-50 disabled:opacity-35"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {isEditor && isHiddenNow && (
                  <div className="pointer-events-none absolute inset-0 border border-dashed border-amber-500/70 z-10" />
                )}

                <div data-inv-content="" className="relative z-[1]">
                  {renderRegisteredSection(section, {
                    document: doc,
                    guestName,
                    renderMode: resolvedRenderMode,
                    templateOverrides,
                    editorCanvas: isEditor
                      ? {
                          isEditor: true,
                          selectedElementId:
                            selectedSectionId === section.id ? selectedElementId : null,
                          selectedElementIds:
                            selectedSectionId === section.id ? selectedElementIds : [],
                          onSelectElement,
                          onUpdateTextElement: onUpdateCustomText,
                          onElementContextMenu: onContextMenuElement,
                        }
                      : undefined,
                  })}
                </div>

                {isSelected &&
                  canEditActions &&
                  !isLocked &&
                  onResizeSectionMinHeight && (
                    <div
                      data-editor-resize-handle=""
                      role="separator"
                      aria-orientation="horizontal"
                      aria-label={`Ubah tinggi minimum ${def.label}`}
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const sectionEl = e.currentTarget.closest(
                          "[data-section-id]"
                        ) as HTMLElement | null;
                        const startHeight = sectionEl
                          ? Math.round(sectionEl.getBoundingClientRect().height)
                          : 240;
                        const startY = e.clientY;
                        let latestHeight = Math.max(32, Math.min(960, startHeight));
                        setResizingHeightPx({
                          sectionId: section.id,
                          height: latestHeight,
                        });

                        const handleMove = (ev: PointerEvent) => {
                          const delta = ev.clientY - startY;
                          latestHeight = Math.max(
                            32,
                            Math.min(960, Math.round(startHeight + delta))
                          );
                          setResizingHeightPx({
                            sectionId: section.id,
                            height: latestHeight,
                          });
                          onResizeSectionMinHeight(section.id, latestHeight, false);
                        };

                        const handleUp = () => {
                          window.removeEventListener("pointermove", handleMove);
                          window.removeEventListener("pointerup", handleUp);
                          resizeCleanupRef.current = null;
                          setResizingHeightPx(null);
                          onResizeSectionMinHeight(section.id, latestHeight, true);
                        };

                        resizeCleanupRef.current?.();
                        resizeCleanupRef.current = () => {
                          window.removeEventListener("pointermove", handleMove);
                          window.removeEventListener("pointerup", handleUp);
                        };
                        window.addEventListener("pointermove", handleMove);
                        window.addEventListener("pointerup", handleUp);
                      }}
                      className="absolute bottom-0 left-0 right-0 h-3 z-20 cursor-ns-resize flex items-center justify-center group/resize"
                    >
                      <span className="h-1 w-14 bg-[var(--accent)] opacity-75 group-hover/resize:opacity-100 group-hover/resize:w-20 transition-all shadow-xs" />
                      {resizingHeightPx?.sectionId === section.id && (
                        <span className="absolute -top-6 px-2 py-0.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-[10px]">
                          Tinggi min: {resizingHeightPx.height}px
                        </span>
                      )}
                    </div>
                  )}
              </div>
            );
          })}
        </InvitationShell>
      </div>
    </InvitationRuntimeProvider>
  );
}

export const DocumentRenderer = memo(DocumentRendererInner);
