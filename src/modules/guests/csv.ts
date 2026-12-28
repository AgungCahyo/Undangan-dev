import { normalizeIdPhone } from "@/src/lib/phone";
import { normalizeGuestNameKey } from "@/src/lib/guest-management";
import type { GuestRsvpMatch } from "@/src/lib/guest-management";
import { buildGuestSegment } from "@/src/lib/guest-token";
import type { UnifiedGuestRow } from "./types";
import { SHARE_STATE_LABELS } from "./types";

export function escapeCsvField(value: string | number | null | undefined): string {
  let str = String(value ?? "");
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r") || str.includes(";")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface ParsedCsvGuestRow {
  rowNumber: number;
  name: string;
  phone: string | null;
  category: string | null;
  side: "groom" | "bride" | null;
  relation: string | null;
  personal_note: string | null;
  companion_allowance: number | null;
}

export interface CsvGuestIssue {
  rowNumber: number;
  rawName: string;
  reason: string;
}

export interface CsvGuestImportPreview {
  delimiter: "," | ";";
  headers: string[];
  totalRows: number;
  validRows: ParsedCsvGuestRow[];
  duplicatesInFile: Array<{ rowNumber: number; name: string }>;
  duplicatesExisting: Array<{ rowNumber: number; name: string }>;
  issues: CsvGuestIssue[];
}

const MAX_IMPORT_ROWS = 500;

function stripBom(input: string): string {
  return input.replace(/^\uFEFF/, "");
}

function detectDelimiter(headerLine: string): "," | ";" {
  let inQuotes = false;
  let commas = 0;
  let semis = 0;
  for (let i = 0; i < headerLine.length; i++) {
    const ch = headerLine[i];
    if (ch === '"') {
      if (inQuotes && headerLine[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes) {
      if (ch === ",") commas++;
      else if (ch === ";") semis++;
    }
  }
  return semis > commas ? ";" : ",";
}

export function parseCsvMatrix(raw: string, forcedDelimiter?: "," | ";"): {
  delimiter: "," | ";";
  rows: string[][];
} {
  const text = stripBom(raw);
  const firstBreak = text.search(/\r?\n/);
  const firstLine = firstBreak === -1 ? text : text.slice(0, firstBreak);
  const delimiter = forcedDelimiter ?? detectDelimiter(firstLine);

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\r") {
      // Ignored; LF terminates row.
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return {
    delimiter,
    rows: rows.filter((r) => r.some((cell) => cell.length > 0)),
  };
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseSideValue(raw: string): "groom" | "bride" | null {
  const norm = raw.trim().toLowerCase();
  if (!norm) return null;
  if (["groom", "pria", "mempelai pria", "cowok", "laki-laki", "pihak pria"].includes(norm)) {
    return "groom";
  }
  if (["bride", "wanita", "mempelai wanita", "cewek", "perempuan", "pihak wanita"].includes(norm)) {
    return "bride";
  }
  return null;
}

const NAME_HEADERS = new Set(["nama", "namatamu", "name", "guest", "guestname", "fullname"]);
const PHONE_HEADERS = new Set(["phone", "hp", "nohp", "whatsapp", "nowa", "telepon", "telp", "nomor", "nomorwa"]);
const CATEGORY_HEADERS = new Set(["kategori", "category", "grup", "group", "kelompok"]);
const SIDE_HEADERS = new Set(["pihak", "side", "keluarga"]);
const RELATION_HEADERS = new Set(["relasi", "relation", "sapaan", "hubungan"]);
const NOTE_HEADERS = new Set(["catatan", "note", "personalnote", "pesan"]);
const COMPANION_HEADERS = new Set(["kuota", "jumlah", "companion", "maxguest", "maxtamu", "kuotatamu", "allowance"]);

export function parseGuestCsvImport(
  rawCsv: string,
  existingNames: readonly string[] = []
): CsvGuestImportPreview {
  const { delimiter, rows } = parseCsvMatrix(rawCsv);
  if (rows.length === 0) {
    return {
      delimiter,
      headers: [],
      totalRows: 0,
      validRows: [],
      duplicatesInFile: [],
      duplicatesExisting: [],
      issues: [],
    };
  }

  const firstRowNormalized = rows[0].map(normalizeHeader);
  const nameColCandidate = firstRowNormalized.findIndex((h) => NAME_HEADERS.has(h));
  const hasHeader =
    nameColCandidate !== -1 ||
    firstRowNormalized.some(
      (h) =>
        PHONE_HEADERS.has(h) ||
        CATEGORY_HEADERS.has(h) ||
        SIDE_HEADERS.has(h) ||
        RELATION_HEADERS.has(h) ||
        NOTE_HEADERS.has(h) ||
        COMPANION_HEADERS.has(h)
    );

  const headers = hasHeader ? rows[0] : ["Nama"];
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const colIdx = {
    name: hasHeader ? (nameColCandidate !== -1 ? nameColCandidate : 0) : 0,
    phone: hasHeader ? firstRowNormalized.findIndex((h) => PHONE_HEADERS.has(h)) : -1,
    category: hasHeader ? firstRowNormalized.findIndex((h) => CATEGORY_HEADERS.has(h)) : -1,
    side: hasHeader ? firstRowNormalized.findIndex((h) => SIDE_HEADERS.has(h)) : -1,
    relation: hasHeader ? firstRowNormalized.findIndex((h) => RELATION_HEADERS.has(h)) : -1,
    note: hasHeader ? firstRowNormalized.findIndex((h) => NOTE_HEADERS.has(h)) : -1,
    companion: hasHeader ? firstRowNormalized.findIndex((h) => COMPANION_HEADERS.has(h)) : -1,
  };

  const existingSet = new Set(existingNames.map(normalizeGuestNameKey).filter(Boolean));
  const seenInFile = new Set<string>();
  const validRows: ParsedCsvGuestRow[] = [];
  const duplicatesInFile: Array<{ rowNumber: number; name: string }> = [];
  const duplicatesExisting: Array<{ rowNumber: number; name: string }> = [];
  const issues: CsvGuestIssue[] = [];

  for (let i = 0; i < dataRows.length; i++) {
    const rowNumber = hasHeader ? i + 2 : i + 1;
    if (i >= MAX_IMPORT_ROWS) {
      issues.push({
        rowNumber,
        rawName: dataRows[i][colIdx.name] ?? "",
        reason: `Batas maksimal impor per proses adalah ${MAX_IMPORT_ROWS} baris.`,
      });
      break;
    }

    const cols = dataRows[i];
    const cleanName = (cols[colIdx.name] ?? "").replace(/\s+/g, " ").trim();
    if (!cleanName) {
      issues.push({ rowNumber, rawName: "", reason: "Nama tamu kosong." });
      continue;
    }
    if (cleanName.length > 120) {
      issues.push({ rowNumber, rawName: cleanName.slice(0, 40), reason: "Nama lebih dari 120 karakter." });
      continue;
    }

    const rawPhone = colIdx.phone >= 0 ? (cols[colIdx.phone] ?? "").trim() : "";
    let phone: string | null = null;
    if (rawPhone) {
      const normalized = normalizeIdPhone(rawPhone);
      if (!normalized) {
        issues.push({
          rowNumber,
          rawName: cleanName,
          reason: `Nomor WhatsApp tidak valid: "${rawPhone}".`,
        });
        continue;
      }
      phone = normalized;
    }

    const rawSide = colIdx.side >= 0 ? (cols[colIdx.side] ?? "").trim() : "";
    const side = parseSideValue(rawSide);
    if (rawSide && !side) {
      issues.push({
        rowNumber,
        rawName: cleanName,
        reason: `Nilai pihak keluarga tidak dikenal: "${rawSide}" (gunakan pria/wanita).`,
      });
      continue;
    }

    const rawComp = colIdx.companion >= 0 ? (cols[colIdx.companion] ?? "").trim() : "";
    let companion_allowance: number | null = null;
    if (rawComp) {
      const num = Number(rawComp);
      if (!Number.isInteger(num) || num < 1 || num > 20) {
        issues.push({
          rowNumber,
          rawName: cleanName,
          reason: `Kuota tamu tidak valid: "${rawComp}" (harus angka 1–20).`,
        });
        continue;
      }
      companion_allowance = num;
    }

    const nameKey = normalizeGuestNameKey(cleanName);
    if (seenInFile.has(nameKey)) {
      duplicatesInFile.push({ rowNumber, name: cleanName });
    } else {
      seenInFile.add(nameKey);
    }
    if (existingSet.has(nameKey)) {
      duplicatesExisting.push({ rowNumber, name: cleanName });
    }

    const category = colIdx.category >= 0 ? (cols[colIdx.category] ?? "").trim().slice(0, 60) || null : null;
    const relation = colIdx.relation >= 0 ? (cols[colIdx.relation] ?? "").trim().slice(0, 120) || null : null;
    const personal_note = colIdx.note >= 0 ? (cols[colIdx.note] ?? "").trim().slice(0, 500) || null : null;

    validRows.push({
      rowNumber,
      name: cleanName,
      phone,
      category,
      side,
      relation,
      personal_note,
      companion_allowance,
    });
  }

  return {
    delimiter,
    headers,
    totalRows: dataRows.length,
    validRows,
    duplicatesInFile,
    duplicatesExisting,
    issues,
  };
}

export function buildGuestImportTemplateCsv(): string {
  const header = ["Nama", "Nomor WA", "Grup", "Pihak", "Relasi", "Kuota Tamu", "Catatan"];
  const samples = [
    ["Budi Santoso", "081234567890", "Keluarga", "pria", "Paman dari Kudus", "2", ""],
    ["Siti Rahma & Pasangan", "081298765432", "Sahabat", "wanita", "Teman Kuliah", "2", "Terima kasih selalu mendukung kami"],
  ];
  const lines = [header, ...samples].map((cols) => cols.map(escapeCsvField).join(","));
  return "\uFEFF" + lines.join("\r\n");
}

export function buildGuestsExportCsv(input: {
  guests: UnifiedGuestRow[];
  rsvpBySlug: Record<string, GuestRsvpMatch>;
  invitationSlug: string;
  baseUrl: string;
}): string {
  const cleanBase = input.baseUrl.replace(/\/$/, "");
  const headers = [
    "Nama Tamu",
    "Nomor WA",
    "Grup / Kategori",
    "Pihak",
    "Relasi",
    "Kuota Tamu",
    "Status Berbagi",
    "Jumlah Dibuka",
    "Status RSVP",
    "Jumlah RSVP",
    "Pesan RSVP",
    "Check-in Aktual",
    "Tautan Undangan",
  ];

  const rows = input.guests.map((g) => {
    const rsvp = input.rsvpBySlug[g.slug];
    const rsvpLabel =
      rsvp?.status === "attending"
        ? "Hadir"
        : rsvp?.status === "not_attending"
          ? "Tidak Hadir"
          : "Belum Konfirmasi";
    const segment = buildGuestSegment(g.slug, g.access_token);
    const link = cleanBase ? `${cleanBase}/i/${input.invitationSlug}/${segment}` : `/i/${input.invitationSlug}/${segment}`;
    const sideLabel = g.side === "groom" ? "Pihak Pria" : g.side === "bride" ? "Pihak Wanita" : "";

    return [
      escapeCsvField(g.name),
      escapeCsvField(g.phone ?? ""),
      escapeCsvField(g.category ?? ""),
      escapeCsvField(sideLabel),
      escapeCsvField(g.relation ?? ""),
      escapeCsvField(g.companion_allowance ?? ""),
      escapeCsvField(SHARE_STATE_LABELS[g.share_state] ?? "Belum dibagikan"),
      escapeCsvField(g.views),
      escapeCsvField(rsvpLabel),
      escapeCsvField(rsvp?.status === "attending" ? rsvp.guestCount : 0),
      escapeCsvField(rsvp?.message ?? ""),
      escapeCsvField(g.attended_at ? "Sudah hadir" : "Belum"),
      escapeCsvField(link),
    ].join(",");
  });

  return "\uFEFF" + [headers.map(escapeCsvField).join(","), ...rows].join("\r\n");
}
