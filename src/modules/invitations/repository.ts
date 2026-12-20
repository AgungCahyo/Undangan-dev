import {
  validateInvitationDocument,
  type InvitationDocumentV1,
} from "./schema";
import { agungTikaDocument } from "./seeds/agung-tika";
import { nadiaDimasDocument } from "./seeds/nadia-dimas";

/**
 * Isolated invitation document persistence & versioning layer.
 * Enforces strict separation between `draftDocument` and `publishedDocument`:
 * editing a draft NEVER mutates the published snapshot until `publishDraft()` succeeds.
 *
 * The live Supabase schema (`001`–`003`) and migrations (`016`–`020`) are pending
 * verification in staging, so this module exposes the repository contract backed
 * by a deterministic in-memory adapter seeded with verified local documents.
 * A future `SupabaseInvitationRepository` can drop into this exact interface
 * without changing callers or renderer components.
 */

export type RevisionKind = "draft" | "published";

export interface InvitationRevisionRecord {
  version: number;
  kind: RevisionKind;
  label: string;
  createdAt: string;
  actor: string;
  document: InvitationDocumentV1;
}

export interface InvitationRecord {
  slug: string;
  isLegacyRoot: boolean;
  draftVersion: number;
  publishedVersion: number | null;
  draftDocument: InvitationDocumentV1;
  publishedDocument: InvitationDocumentV1 | null;
  updatedAt: string;
  publishedAt: string | null;
  revisions: InvitationRevisionRecord[];
}

export type RepositoryResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: "NOT_FOUND" | "VALIDATION_ERROR" | "NO_DRAFT" | "CONFLICT"; errors: string[] };

export interface InvitationRepository {
  listSlugs(): string[];
  getRecord(slug: string): InvitationRecord | null;
  getPublishedDocument(slug: string): InvitationDocumentV1 | null;
  getDraftDocument(slug: string): InvitationDocumentV1 | null;
  createDraft(
    slug: string,
    document: unknown,
    options?: { actor?: string; label?: string; isLegacyRoot?: boolean }
  ): RepositoryResult<InvitationRecord>;
  saveDraft(
    slug: string,
    document: unknown,
    options?: { actor?: string; label?: string; expectedDraftVersion?: number }
  ): RepositoryResult<InvitationRecord>;
  publishDraft(
    slug: string,
    options?: { actor?: string; label?: string }
  ): RepositoryResult<InvitationRecord>;
  revertDraftToRevision(
    slug: string,
    revisionVersion: number,
    options?: { actor?: string }
  ): RepositoryResult<InvitationRecord>;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function cloneDoc<T>(value: T): T {
  return structuredClone(value);
}

function cloneRecord(record: InvitationRecord): InvitationRecord {
  return {
    ...record,
    draftDocument: cloneDoc(record.draftDocument),
    publishedDocument: record.publishedDocument ? cloneDoc(record.publishedDocument) : null,
    revisions: record.revisions.map((rev) => ({
      ...rev,
      document: cloneDoc(rev.document),
    })),
  };
}

export class InMemoryInvitationRepository implements InvitationRepository {
  private readonly records = new Map<string, InvitationRecord>();

  constructor(
    initialSeeds: Array<{
      slug: string;
      document: InvitationDocumentV1;
      isLegacyRoot?: boolean;
      publishImmediately?: boolean;
    }> = []
  ) {
    for (const seed of initialSeeds) {
      const created = this.createDraft(seed.slug, seed.document, {
        actor: "seed",
        label: "Initial seed",
        isLegacyRoot: seed.isLegacyRoot ?? false,
      });
      if (created.ok && (seed.publishImmediately ?? true)) {
        this.publishDraft(seed.slug, { actor: "seed", label: "Initial publish" });
      }
    }
  }

  listSlugs(): string[] {
    return Array.from(this.records.keys());
  }

  getRecord(slug: string): InvitationRecord | null {
    const rec = this.records.get(slug);
    return rec ? cloneRecord(rec) : null;
  }

  getPublishedDocument(slug: string): InvitationDocumentV1 | null {
    const rec = this.records.get(slug);
    if (!rec?.publishedDocument) return null;
    return cloneDoc(rec.publishedDocument);
  }

  getDraftDocument(slug: string): InvitationDocumentV1 | null {
    const rec = this.records.get(slug);
    if (!rec) return null;
    return cloneDoc(rec.draftDocument);
  }

  createDraft(
    slug: string,
    document: unknown,
    options?: { actor?: string; label?: string; isLegacyRoot?: boolean }
  ): RepositoryResult<InvitationRecord> {
    if (!SLUG_RE.test(slug)) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        errors: ["Slug hanya boleh huruf kecil, angka, dan tanda hubung."],
      };
    }
    if (this.records.has(slug)) {
      return {
        ok: false,
        code: "CONFLICT",
        errors: [`Undangan dengan slug "${slug}" sudah ada.`],
      };
    }

    const validated = validateInvitationDocument(document);
    if (!validated.ok) {
      return { ok: false, code: "VALIDATION_ERROR", errors: validated.errors };
    }

    const now = new Date().toISOString();
    const record: InvitationRecord = {
      slug,
      isLegacyRoot: options?.isLegacyRoot ?? false,
      draftVersion: 1,
      publishedVersion: null,
      draftDocument: cloneDoc(validated.document),
      publishedDocument: null,
      updatedAt: now,
      publishedAt: null,
      revisions: [
        {
          version: 1,
          kind: "draft",
          label: options?.label ?? "Draft v1",
          createdAt: now,
          actor: options?.actor ?? "system",
          document: cloneDoc(validated.document),
        },
      ],
    };

    this.records.set(slug, record);
    return { ok: true, data: cloneRecord(record) };
  }

  saveDraft(
    slug: string,
    document: unknown,
    options?: { actor?: string; label?: string; expectedDraftVersion?: number }
  ): RepositoryResult<InvitationRecord> {
    const rec = this.records.get(slug);
    if (!rec) {
      return { ok: false, code: "NOT_FOUND", errors: ["Undangan tidak ditemukan."] };
    }
    if (
      options?.expectedDraftVersion !== undefined &&
      rec.draftVersion !== options.expectedDraftVersion
    ) {
      return {
        ok: false,
        code: "CONFLICT",
        errors: [
          `Versi draft tidak cocok (diharapkan v${options.expectedDraftVersion}, saat ini v${rec.draftVersion}).`,
        ],
      };
    }

    const validated = validateInvitationDocument(document);
    if (!validated.ok) {
      return { ok: false, code: "VALIDATION_ERROR", errors: validated.errors };
    }

    const nextVersion = rec.revisions.length + 1;
    const now = new Date().toISOString();

    // Update ONLY draft state — publishedDocument remains untouched.
    rec.draftVersion = nextVersion;
    rec.draftDocument = cloneDoc(validated.document);
    rec.updatedAt = now;
    rec.revisions.push({
      version: nextVersion,
      kind: "draft",
      label: options?.label ?? `Draft v${nextVersion}`,
      createdAt: now,
      actor: options?.actor ?? "system",
      document: cloneDoc(validated.document),
    });

    return { ok: true, data: cloneRecord(rec) };
  }

  publishDraft(
    slug: string,
    options?: { actor?: string; label?: string }
  ): RepositoryResult<InvitationRecord> {
    const rec = this.records.get(slug);
    if (!rec) {
      return { ok: false, code: "NOT_FOUND", errors: ["Undangan tidak ditemukan."] };
    }

    const validated = validateInvitationDocument(rec.draftDocument);
    if (!validated.ok) {
      return { ok: false, code: "VALIDATION_ERROR", errors: validated.errors };
    }

    const nextRevisionVersion = rec.revisions.length + 1;
    const nextPublishedVersion = (rec.publishedVersion ?? 0) + 1;
    const now = new Date().toISOString();

    rec.publishedVersion = nextPublishedVersion;
    rec.publishedDocument = cloneDoc(validated.document);
    rec.publishedAt = now;
    rec.updatedAt = now;
    rec.revisions.push({
      version: nextRevisionVersion,
      kind: "published",
      label: options?.label ?? `Published v${nextPublishedVersion}`,
      createdAt: now,
      actor: options?.actor ?? "system",
      document: cloneDoc(validated.document),
    });

    return { ok: true, data: cloneRecord(rec) };
  }

  revertDraftToRevision(
    slug: string,
    revisionVersion: number,
    options?: { actor?: string }
  ): RepositoryResult<InvitationRecord> {
    const rec = this.records.get(slug);
    if (!rec) {
      return { ok: false, code: "NOT_FOUND", errors: ["Undangan tidak ditemukan."] };
    }
    const target = rec.revisions.find((rev) => rev.version === revisionVersion);
    if (!target) {
      return {
        ok: false,
        code: "NOT_FOUND",
        errors: [`Revisi v${revisionVersion} tidak ditemukan.`],
      };
    }

    return this.saveDraft(slug, target.document, {
      actor: options?.actor ?? "system",
      label: `Revert draft to v${revisionVersion}`,
    });
  }
}

export function createSeededInvitationRepository(): InMemoryInvitationRepository {
  return new InMemoryInvitationRepository([
    {
      slug: "agung-tika",
      document: agungTikaDocument,
      isLegacyRoot: true,
      publishImmediately: true,
    },
    {
      slug: "nadia-dimas",
      document: nadiaDimasDocument,
      isLegacyRoot: false,
      publishImmediately: true,
    },
  ]);
}

/** Shared server-side repository instance backed by verified seed documents. */
export const invitationRepository: InvitationRepository = createSeededInvitationRepository();
