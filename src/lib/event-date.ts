/** "2026-12-04" → { day: 4, month: "Desember", year: 2026, isValid: true } (tanpa efek zona waktu). */
export function splitEventDate(dateISO: string): {
  day: number;
  month: string;
  year: number;
  isValid: boolean;
} {
  const clean = dateISO.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return { day: 0, month: "", year: 0, isValid: false };
  }
  const [year, m, day] = clean.split("-").map(Number);
  const check = new Date(year, m - 1, day);
  if (
    Number.isNaN(check.getTime()) ||
    check.getFullYear() !== year ||
    check.getMonth() !== m - 1 ||
    check.getDate() !== day
  ) {
    return { day: 0, month: "", year: 0, isValid: false };
  }
  const month = new Intl.DateTimeFormat("id-ID", { month: "long" }).format(
    new Date(year, m - 1, 1)
  );
  return { day, month, year, isValid: true };
}

/** "Jumat, 4 Desember 2026" (atau "" jika tanggal belum diatur). */
export function formatEventDate(dateISO: string, dayName?: string): string {
  const { day, month, year, isValid } = splitEventDate(dateISO);
  if (!isValid) return "";
  return `${dayName?.trim() ? `${dayName.trim()}, ` : ""}${day} ${month} ${year}`;
}
