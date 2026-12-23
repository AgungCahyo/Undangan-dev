/**
 * Parser, serializer, and validator for the .lrc lyric format:
 *   [MM:SS.xx]Some lyric line
 * Also supports 3-part timestamps ([HH:MM:SS.xx]) and enhanced LRC
 * inline word timestamps (<MM:SS.xx>word) without breaking standard line sync.
 */

export interface LyricWordToken {
  time: number;
  text: string;
}

export interface LyricLine {
  /** Seconds from the start of the track */
  time: number;
  text: string;
  /** Optional inline word-level tokens parsed from `<MM:SS.xx>` enhanced LRC tags */
  words?: LyricWordToken[];
}

export interface StructuredLyricLine {
  id: string;
  text: string;
  timeSec: number | null;
}

export interface SyncedLyricsValidationResult {
  valid: boolean;
  errors: string[];
  lineErrors: Record<string, string>;
  timedCount: number;
  totalCount: number;
}

const TIME_TAG_3 = /\[(\d{1,2}):(\d{2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const TIME_TAG_2 = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const WORD_TAG_RE = /<(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?>/g;
const META_TAG_RE = /^\[[a-zA-Z]+:[^\]]*\]$/;

function parseTagTime(
  parts: RegExpExecArray | RegExpMatchArray,
  isThreePart: boolean
): number {
  if (isThreePart) {
    const hours = Number(parts[1]);
    const minutes = Number(parts[2]);
    const seconds = Number(parts[3]);
    const fraction = parts[4] ? Number(`0.${parts[4]}`) : 0;
    return Number((hours * 3600 + minutes * 60 + seconds + fraction).toFixed(3));
  }
  const minutes = Number(parts[1]);
  const seconds = Number(parts[2]);
  const fraction = parts[3] ? Number(`0.${parts[3]}`) : 0;
  return Number((minutes * 60 + seconds + fraction).toFixed(3));
}

function parseWordTokens(lineWithoutLineTags: string): {
  cleanText: string;
  words?: LyricWordToken[];
} {
  const matches = [...lineWithoutLineTags.matchAll(WORD_TAG_RE)];
  if (matches.length === 0) {
    return { cleanText: lineWithoutLineTags.trim() };
  }

  const words: LyricWordToken[] = [];
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i]!;
    const start = (cur.index ?? 0) + cur[0].length;
    const end = i + 1 < matches.length ? (matches[i + 1]!.index ?? lineWithoutLineTags.length) : lineWithoutLineTags.length;
    const chunk = lineWithoutLineTags.slice(start, end).trim();
    if (!chunk) continue;
    words.push({
      time: parseTagTime(cur, false),
      text: chunk,
    });
  }

  const cleanText = lineWithoutLineTags.replace(WORD_TAG_RE, "").replace(/\s+/g, " ").trim();
  return {
    cleanText,
    words: words.length > 0 ? words : undefined,
  };
}

export function parseLRC(content: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const rawLine of content.split(/\r?\n/)) {
    // Try 3-part timestamp first: [HH:MM:SS] or [HH:MM:SS.fff]
    let tags = [...rawLine.matchAll(TIME_TAG_3)];
    let isThreePart = true;

    if (tags.length === 0) {
      // Fallback to 2-part timestamp: [MM:SS] or [MM:SS.fff]
      tags = [...rawLine.matchAll(TIME_TAG_2)];
      isThreePart = false;
    }

    if (tags.length === 0) continue;

    const tagRegex = isThreePart ? TIME_TAG_3 : TIME_TAG_2;
    const stripped = rawLine.replace(tagRegex, "").trim();
    if (!stripped) continue;

    const { cleanText, words } = parseWordTokens(stripped);
    if (!cleanText) continue;

    for (const tag of tags) {
      lines.push({
        time: parseTagTime(tag, isThreePart),
        text: cleanText,
        ...(words ? { words } : {}),
      });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

/**
 * Formats seconds into standard `[MM:SS.xx]` LRC timestamp (default 2 decimal digits).
 */
export function formatLrcTimestamp(
  seconds: number,
  decimals: 1 | 2 = 2
): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const factor = decimals === 1 ? 10 : 100;
  const totalUnits = Math.round(safe * factor);
  const totalWholeSeconds = Math.floor(totalUnits / factor);
  const fracUnits = totalUnits % factor;
  const mins = Math.floor(totalWholeSeconds / 60);
  const secs = totalWholeSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const fracStr = decimals === 1 ? String(fracUnits) : pad(fracUnits);
  return `[${pad(mins)}:${pad(secs)}.${fracStr}]`;
}

/**
 * Formats seconds without brackets (`MM:SS.xx`) for compact numeric inputs and displays.
 */
export function formatPlainTimestamp(seconds: number): string {
  return formatLrcTimestamp(seconds, 2).slice(1, -1);
}

/**
 * Parses `[MM:SS.xx]`, `MM:SS.xx`, `HH:MM:SS.xx`, or numeric seconds string.
 */
export function parseLrcTimestamp(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const normalized = trimmed.startsWith("[") && trimmed.endsWith("]")
    ? trimmed.slice(1, -1).trim()
    : trimmed;

  const three = /^(\d{1,2}):(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?$/.exec(normalized);
  if (three) {
    const h = Number(three[1]);
    const m = Number(three[2]);
    const s = Number(three[3]);
    if (m >= 60 || s >= 60) return null;
    const f = three[4] ? Number(`0.${three[4]}`) : 0;
    return Number((h * 3600 + m * 60 + s + f).toFixed(2));
  }

  const two = /^(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?$/.exec(normalized);
  if (two) {
    const m = Number(two[1]);
    const s = Number(two[2]);
    if (s >= 60) return null;
    const f = two[3] ? Number(`0.${two[3]}`) : 0;
    return Number((m * 60 + s + f).toFixed(2));
  }

  if (/^\d+(?:\.\d+)?$/.test(normalized)) {
    const sec = Number(normalized);
    return Number.isFinite(sec) && sec >= 0 ? Number(sec.toFixed(2)) : null;
  }

  return null;
}

export function createLyricLineId(index: number): string {
  return `line-${index + 1}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Converts either plain multi-line lyrics text OR existing .lrc content
 * into structured lines while ignoring metadata tags and blank lines.
 */
export function parsePlainOrLrcToStructuredLines(
  rawInput: string
): StructuredLyricLine[] {
  const result: StructuredLyricLine[] = [];
  const rawLines = rawInput.split(/\r?\n/);

  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i]!.trim();
    if (!trimmed) continue;

    let tags = [...trimmed.matchAll(TIME_TAG_3)];
    let isThreePart = true;
    if (tags.length === 0) {
      tags = [...trimmed.matchAll(TIME_TAG_2)];
      isThreePart = false;
    }

    if (tags.length > 0) {
      const tagRegex = isThreePart ? TIME_TAG_3 : TIME_TAG_2;
      const text = trimmed.replace(tagRegex, "").trim();
      if (!text) continue;
      for (const tag of tags) {
        result.push({
          id: createLyricLineId(result.length),
          text,
          timeSec: Number(parseTagTime(tag, isThreePart).toFixed(2)),
        });
      }
      continue;
    }

    if (META_TAG_RE.test(trimmed)) continue;

    result.push({
      id: createLyricLineId(result.length),
      text: trimmed,
      timeSec: null,
    });
  }

  return result;
}

export function serializeStructuredLyricsToLrc(
  lines: readonly StructuredLyricLine[],
  meta?: { title?: string; artist?: string }
): string {
  const header: string[] = [];
  if (meta?.title?.trim()) {
    header.push(`[ti:${meta.title.replace(/[\r\n\]]/g, " ").trim()}]`);
  }
  if (meta?.artist?.trim()) {
    header.push(`[ar:${meta.artist.replace(/[\r\n\]]/g, " ").trim()}]`);
  }

  const timedRows = lines
    .filter((l) => l.text.trim().length > 0 && l.timeSec !== null && Number.isFinite(l.timeSec))
    .map((l) => `${formatLrcTimestamp(l.timeSec!, 2)}${l.text.trim()}`);

  if (timedRows.length === 0) return "";
  return [...header, ...timedRows].join("\n");
}

/**
 * Validates structured lyric timestamps before saving/publishing:
 * - Non-empty text check when timed
 * - No negative timestamps
 * - Must not exceed audio duration (when duration > 0)
 * - Must be monotonically ascending (prevents inverted / colliding sync state)
 */
export function validateSyncedLyrics(
  lines: readonly StructuredLyricLine[],
  options?: {
    durationSeconds?: number;
    requireAllTimestamps?: boolean;
  }
): SyncedLyricsValidationResult {
  const nonEmptyLines = lines.filter((l) => l.text.trim().length > 0);
  const errors: string[] = [];
  const lineErrors: Record<string, string> = {};
  const maxDuration =
    options?.durationSeconds && options.durationSeconds > 0
      ? options.durationSeconds + 0.05
      : null;

  let timedCount = 0;
  let lastTime = -1;
  let lastLineIdx = -1;

  for (let i = 0; i < nonEmptyLines.length; i++) {
    const line = nonEmptyLines[i]!;
    if (line.timeSec === null || !Number.isFinite(line.timeSec)) {
      if (options?.requireAllTimestamps) {
        const msg = `Baris ${i + 1} belum memiliki timestamp.`;
        lineErrors[line.id] = msg;
        errors.push(msg);
      }
      continue;
    }

    timedCount++;

    if (line.timeSec < 0) {
      const msg = `Baris ${i + 1} memiliki waktu negatif.`;
      lineErrors[line.id] = msg;
      errors.push(msg);
      continue;
    }

    if (maxDuration !== null && line.timeSec > maxDuration) {
      const msg = `Baris ${i + 1} (${formatPlainTimestamp(line.timeSec)}) melebihi durasi audio (${formatPlainTimestamp(options!.durationSeconds!)}).`;
      lineErrors[line.id] = msg;
      errors.push(msg);
      continue;
    }

    if (lastTime >= 0 && line.timeSec <= lastTime) {
      const msg = `Baris ${i + 1} (${formatPlainTimestamp(line.timeSec)}) harus lebih besar dari baris ${lastLineIdx + 1} (${formatPlainTimestamp(lastTime)}).`;
      lineErrors[line.id] = msg;
      errors.push(msg);
      continue;
    }

    lastTime = line.timeSec;
    lastLineIdx = i;
  }

  if (options?.requireAllTimestamps && timedCount === 0) {
    errors.push("Minimal satu baris lirik harus diberi timestamp sebelum diterbitkan.");
  }

  return {
    valid: errors.length === 0,
    errors,
    lineErrors,
    timedCount,
    totalCount: nonEmptyLines.length,
  };
}
