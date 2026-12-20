import { parseGuestLines, type ParsedGuest } from "@/src/lib/guest-input";
import { toGuestCategory, type GuestCategory } from "@/src/lib/guest-category";

export interface GeneratePlan {
  parsed: ParsedGuest[];
  /** Baris input yang tidak bisa dibaca; bila tidak kosong, generate harus dibatalkan. */
  invalid: string[];
  names: string[];
  /** Nama yang sudah terdaftar dengan kategori lain (slug = nama, jadi akan bentrok). */
  clashes: string[];
  /** Slug yang belum ada di DB: hanya tamu baru yang menerima kategori/pihak pilihan admin. */
  freshSlugs: string[];
  /** Nomor WA yang berbeda dari yang tersimpan; yang sama dilewati agar status "terkirim" tidak ter-reset. */
  contacts: { slug: string; phone: string }[];
}

/**
 * Keputusan murni di balik "Generate link": tidak menyentuh state, jaringan, maupun DOM.
 * `existing` = guest_links yang sudah tersimpan (by slug); `savedContacts` = kontak WA tersimpan.
 */
export function planGenerate(
  rawInput: string,
  newCategory: GuestCategory,
  existing: Record<string, { category?: unknown } | undefined>,
  savedContacts: readonly { slug: string; phone: string | null }[],
): GeneratePlan {
  const { guests: parsed, invalid } = parseGuestLines(rawInput);
  const names = parsed.map((g) => g.name);

  const clashes = names.filter((n) => {
    const record = existing[encodeURIComponent(n)];
    return record && toGuestCategory(record.category) !== newCategory;
  });

  const freshSlugs = names.map((n) => encodeURIComponent(n)).filter((slug) => !existing[slug]);

  const savedPhones = new Map(savedContacts.map((r) => [r.slug, r.phone]));
  const contacts = parsed
    .filter((g) => g.phone && g.phone !== savedPhones.get(encodeURIComponent(g.name)))
    .map((g) => ({ slug: encodeURIComponent(g.name), phone: g.phone as string }));

  return { parsed, invalid, names, clashes, freshSlugs, contacts };
}
