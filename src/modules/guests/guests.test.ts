import { describe, expect, it } from "vitest";
import {
  buildGuestImportTemplateCsv,
  buildGuestsExportCsv,
  escapeCsvField,
  parseCsvMatrix,
  parseGuestCsvImport,
} from "./csv";
import {
  DEFAULT_INVITATION_MESSAGE_TEMPLATE,
  buildGuestInviteUrl,
  buildManualWhatsAppUrl,
  renderGuestInvitationMessage,
} from "./message-template";
import {
  allocateUniqueGuestSlug,
  buildBaseGuestSlug,
  classifyGuestBatchDuplicates,
} from "./slug";
import {
  DEFAULT_INVITATION_RSVP_SETTINGS,
  normalizeRsvpSettings,
  normalizeShareState,
  type UnifiedGuestRow,
} from "./types";
import {
  canUseEditLinkScope,
  formatEditLinkScopeSummary,
  hasAnyGuestScope,
  sanitizeEditLinkScopes,
} from "@/src/modules/reseller/edit-link-scopes";
import type { GuestRsvpMatch } from "@/src/lib/guest-management";

describe("guests/csv", () => {
  it("neutralizes spreadsheet formulas and escapes quotes/delimiters", () => {
    expect(escapeCsvField("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvField("+628123456")).toBe("'+628123456");
    expect(escapeCsvField("@cmd")).toBe("'@cmd");
    expect(escapeCsvField("Budi, Santoso")).toBe('"Budi, Santoso"');
    expect(escapeCsvField('Siti "Rahma"')).toBe('"Siti ""Rahma"""');
    expect(escapeCsvField(42)).toBe("42");
  });

  it("parses UTF-8 BOM and Indonesian Excel semicolon-delimited CSV", () => {
    const raw =
      '\uFEFFNama;Nomor WA;Grup;Pihak;Kuota Tamu\r\n' +
      'Budi Santoso;081234567890;Keluarga;pria;2\r\n' +
      '"Siti; Rahma";081298765432;Sahabat;wanita;3';
    const matrix = parseCsvMatrix(raw);
    expect(matrix.delimiter).toBe(";");
    expect(matrix.rows).toHaveLength(3);

    const preview = parseGuestCsvImport(raw, ["Budi Santoso"]);
    expect(preview.delimiter).toBe(";");
    expect(preview.issues).toHaveLength(0);
    expect(preview.validRows).toHaveLength(2);
    expect(preview.validRows[0]).toMatchObject({
      name: "Budi Santoso",
      phone: "6281234567890",
      category: "Keluarga",
      side: "groom",
      companion_allowance: 2,
    });
    expect(preview.validRows[1]).toMatchObject({
      name: "Siti; Rahma",
      side: "bride",
      companion_allowance: 3,
    });
    expect(preview.duplicatesExisting).toEqual([{ rowNumber: 2, name: "Budi Santoso" }]);
  });

  it("flags invalid phone numbers, unknown sides, bad quotas, and duplicates in file", () => {
    const raw = [
      "Nama,No HP,Pihak,Kuota",
      "Rina,123,wanita,2",
      "Dimas,081234567890,other,2",
      "Eko,081234567891,pria,99",
      "Fajar,081234567892,pria,2",
      "fajar,081234567893,pria,1",
    ].join("\n");
    const preview = parseGuestCsvImport(raw);
    expect(preview.issues).toHaveLength(3);
    expect(preview.validRows).toHaveLength(2);
    expect(preview.duplicatesInFile).toEqual([{ rowNumber: 6, name: "fajar" }]);
  });

  it("builds template CSV and formula-safe guest export CSV", () => {
    const tpl = buildGuestImportTemplateCsv();
    expect(tpl.startsWith("\uFEFF")).toBe(true);
    expect(tpl).toContain("Budi Santoso");

    const guest: UnifiedGuestRow = {
      id: "g-1",
      slug: "Budi%20Santoso",
      name: "=Budi Santoso",
      phone: "6281234567890",
      relation: "Sahabat",
      personal_note: null,
      is_featured: false,
      category: "VIP",
      side: "groom",
      companion_allowance: 2,
      share_state: "copied",
      copied_at: "2026-12-01T00:00:00Z",
      shared_at: null,
      attended_at: null,
      views: 3,
      first_viewed_at: null,
      last_viewed_at: null,
      access_token: null,
      qr_token: null,
      created_at: "2026-12-01T00:00:00Z",
    };

    const rsvpBySlug: Record<string, GuestRsvpMatch> = {
      "Budi%20Santoso": {
        rsvpId: "r-1",
        status: "attending",
        guestCount: 2,
        message: "Selamat!",
        respondedAt: "2026-12-02T00:00:00Z",
      },
    };

    const exported = buildGuestsExportCsv({
      guests: [guest],
      rsvpBySlug,
      invitationSlug: "rina-dimas",
      baseUrl: "https://example.test",
    });
    expect(exported.startsWith("\uFEFF")).toBe(true);
    expect(exported).toContain("'=Budi Santoso");
    expect(exported).toContain("Tautan disalin");
    expect(exported).toContain("https://example.test/i/rina-dimas/Budi%20Santoso");
  });
});

describe("guests/message-template", () => {
  it("renders placeholders, legacy aliases, and strips empty optional lines", () => {
    const url = buildGuestInviteUrl({
      baseUrl: "https://example.test/",
      invitationSlug: "rina-dimas",
      guestSlug: "Budi%20Santoso",
      accessToken: "abc123",
    });
    expect(url).toBe("https://example.test/i/rina-dimas/Budi%20Santoso~abc123");

    const rendered = renderGuestInvitationMessage({
      template: "Halo {nama}\nTanggal acara: {tanggal_acara}\n{catatan}\n{link_undangan}",
      guestName: "Budi Santoso",
      coupleDisplay: "Rina & Dimas",
      eventDateDisplay: "",
      inviteUrl: url,
      personalNote: "",
    });
    expect(rendered).toBe(`Halo Budi Santoso\n${url}`);

    const defaultMsg = renderGuestInvitationMessage({
      template: DEFAULT_INVITATION_MESSAGE_TEMPLATE,
      guestName: "Siti",
      coupleDisplay: "Rina & Dimas",
      eventDateDisplay: "12 Januari 2027",
      inviteUrl: url,
    });
    expect(defaultMsg).toContain("Siti");
    expect(defaultMsg).toContain("Rina & Dimas");
    expect(defaultMsg).toContain("12 Januari 2027");
    expect(defaultMsg).toContain(url);
  });

  it("builds manual wa.me URLs with or without Indonesian phone normalization", () => {
    const withPhone = buildManualWhatsAppUrl({ phone: "0812-3456-7890", message: "Halo Budi" });
    expect(withPhone).toBe("https://wa.me/6281234567890?text=Halo%20Budi");

    const withoutPhone = buildManualWhatsAppUrl({ phone: null, message: "Halo" });
    expect(withoutPhone).toBe("https://wa.me/?text=Halo");
  });
});

describe("guests/slug", () => {
  it("allocates collision-free slugs with -2/-3 suffixes", () => {
    expect(buildBaseGuestSlug("Budi  Santoso")).toBe("Budi%20Santoso");
    const existing = new Set<string>(["Budi%20Santoso"]);
    expect(allocateUniqueGuestSlug("Budi Santoso", existing)).toBe("Budi%20Santoso-2");
    expect(allocateUniqueGuestSlug("Budi Santoso", existing)).toBe("Budi%20Santoso-3");

    const longName = "A ".repeat(55) + "End";
    const longSlug = allocateUniqueGuestSlug(longName, new Set());
    expect(longSlug.length).toBeLessThanOrEqual(200);
    expect(() => decodeURIComponent(longSlug)).not.toThrow();
  });

  it("classifies existing and in-batch duplicate guest names", () => {
    const res = classifyGuestBatchDuplicates(
      ["Budi Santoso", "Siti Rahma", "siti  rahma"],
      ["budi santoso"]
    );
    expect(res.existingMatches).toEqual(["Budi Santoso"]);
    expect(res.batchDuplicates).toEqual(["siti  rahma"]);
  });
});

describe("reseller/edit-link-scopes", () => {
  it("strips privileged/unknown scopes and auto-implies guests_read", () => {
    expect(sanitizeEditLinkScopes(["admin", "billing", "guests_write"])).toEqual([
      "guests_write",
      "guests_read",
    ]);
    expect(sanitizeEditLinkScopes(["invalid"])).toEqual(["content"]);
    expect(canUseEditLinkScope(["guests_share"], "guests_read")).toBe(true);
    expect(canUseEditLinkScope(["guests_share"], "guests_delete")).toBe(false);
    expect(hasAnyGuestScope(["content", "media"])).toBe(false);
    expect(hasAnyGuestScope(["rsvp_read"])).toBe(true);
    expect(formatEditLinkScopeSummary(["content", "media", "guests_write", "rsvp_read"])).toBe(
      "Teks & Foto · Tamu (kelola) · RSVP"
    );
  });
});

describe("guests/types normalizers", () => {
  it("normalizes share state and RSVP settings safely", () => {
    expect(normalizeShareState("marked_shared")).toBe("marked_shared");
    expect(normalizeShareState("delivered")).toBe("not_shared");
    expect(normalizeRsvpSettings(null)).toEqual(DEFAULT_INVITATION_RSVP_SETTINGS);
    expect(
      normalizeRsvpSettings({
        isOpen: false,
        allowChanges: false,
        deadlineDate: "2027-01-10",
        deadlineNote: " Konfirmasi H-7 ",
        maxGuestsPerResponse: 99,
      })
    ).toEqual({
      isOpen: false,
      allowChanges: false,
      deadlineDate: "2027-01-10",
      deadlineNote: "Konfirmasi H-7",
      maxGuestsPerResponse: DEFAULT_INVITATION_RSVP_SETTINGS.maxGuestsPerResponse,
    });
  });
});
