const DOMAIN_LABEL_RE = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const IPV4_RE = /^\d{1,3}(\.\d{1,3}){3}$/;

const RESERVED_DOMAINS = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "example.com",
  "example.org",
  "example.net",
]);

export type CustomDomainValidationResult =
  | { ok: true; domain: string }
  | { ok: false; error: string };

/**
 * Normalizes and validates a customer-supplied custom hostname for `/i/[slug]` mapping.
 * Rejects protocols, paths, ports, IP literals, wildcards, and reserved hostnames.
 */
export function normalizeAndValidateCustomDomain(raw: string): CustomDomainValidationResult {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");

  if (!cleaned) {
    return { ok: false, error: "Domain tidak boleh kosong." };
  }
  if (cleaned.includes(":") || cleaned.includes("*") || cleaned.includes(" ")) {
    return { ok: false, error: "Masukkan hostname murni tanpa port, wildcard, atau spasi." };
  }
  if (cleaned.length > 253) {
    return { ok: false, error: "Nama domain terlalu panjang." };
  }
  if (RESERVED_DOMAINS.has(cleaned) || IPV4_RE.test(cleaned)) {
    return { ok: false, error: "Domain tersebut tidak diizinkan." };
  }

  const labels = cleaned.split(".");
  if (labels.length < 2) {
    return { ok: false, error: "Gunakan domain lengkap, misalnya nadia-dimas.id." };
  }
  const tld = labels[labels.length - 1] ?? "";
  if (tld.length < 2 || !/^[a-z]{2,24}$/.test(tld)) {
    return { ok: false, error: "Ekstensi domain (TLD) tidak valid." };
  }
  if (!labels.every((label) => DOMAIN_LABEL_RE.test(label))) {
    return { ok: false, error: "Domain hanya boleh berisi huruf kecil, angka, dan tanda hubung." };
  }

  return { ok: true, domain: cleaned };
}

export function buildDomainVerificationRecordName(domain: string): string {
  return `_pxlb-verify.${domain}`;
}
