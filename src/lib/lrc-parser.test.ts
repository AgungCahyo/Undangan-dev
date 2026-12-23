import { describe, expect, it } from "vitest";
import {
  formatLrcTimestamp,
  parseLRC,
  parseLrcTimestamp,
  parsePlainOrLrcToStructuredLines,
  serializeStructuredLyricsToLrc,
  validateSyncedLyrics,
} from "./lrc-parser";

describe("lrc-parser & sync validation", () => {
  it("parses standard [MM:SS.xx], 3-part [HH:MM:SS.xx], and word-level <MM:SS.xx> LRC lines cleanly", () => {
    const raw = [
      "[ti:You and Me]",
      "[ar:KalaNikah]",
      "",
      "[00:07.50]What day is it",
      "[00:01:02.25]Hour mark lyric",
      "[00:12.00]<00:12.00>This <00:12.40>clock <00:12.80>never",
    ].join("\n");

    const parsed = parseLRC(raw);
    expect(parsed).toHaveLength(3);
    expect(parsed[0]).toEqual({ time: 7.5, text: "What day is it" });
    expect(parsed[1]?.time).toBe(12);
    expect(parsed[1]?.text).toBe("This clock never");
    expect(parsed[1]?.words).toEqual([
      { time: 12, text: "This" },
      { time: 12.4, text: "clock" },
      { time: 12.8, text: "never" },
    ]);
    expect(parsed[2]).toEqual({ time: 62.25, text: "Hour mark lyric" });
  });

  it("formats [MM:SS.xx] and parses flexible timestamp strings", () => {
    expect(formatLrcTimestamp(0)).toBe("[00:00.00]");
    expect(formatLrcTimestamp(75.5)).toBe("[01:15.50]");
    expect(formatLrcTimestamp(-4)).toBe("[00:00.00]");

    expect(parseLrcTimestamp("[01:15.50]")).toBe(75.5);
    expect(parseLrcTimestamp("02:05.25")).toBe(125.25);
    expect(parseLrcTimestamp("00:01:02.50")).toBe(62.5);
    expect(parseLrcTimestamp("14.35")).toBe(14.35);
    expect(parseLrcTimestamp("00:99.00")).toBeNull();
  });

  it("ignores blank lines and preserves timestamps during roundtrip serialization", () => {
    const structured = parsePlainOrLrcToStructuredLines(
      "\n[ti:Test]\n\n[00:05.00]Baris satu\n\nBaris dua\n[00:12.50]Baris tiga\n\n"
    );
    expect(structured).toHaveLength(3);
    expect(structured[0]?.timeSec).toBe(5);
    expect(structured[1]?.timeSec).toBeNull();
    expect(structured[2]?.timeSec).toBe(12.5);

    const lrc = serializeStructuredLyricsToLrc(structured, {
      title: "Lagu Cinta",
      artist: "Artis",
    });
    expect(lrc).toContain("[ti:Lagu Cinta]");
    expect(lrc).toContain("[00:05.00]Baris satu");
    expect(lrc).not.toContain("Baris dua");
    expect(lrc).toContain("[00:12.50]Baris tiga");
  });

  it("rejects negative timestamps, inverted timestamps, timestamps past duration, and missing timestamps on publish", () => {
    const negativeRes = validateSyncedLyrics(
      [{ id: "l1", text: "Halo", timeSec: -1 }],
      { durationSeconds: 180, requireAllTimestamps: false }
    );
    expect(negativeRes.valid).toBe(false);

    const invertedRes = validateSyncedLyrics(
      [
        { id: "l1", text: "Pertama", timeSec: 15 },
        { id: "l2", text: "Kedua", timeSec: 10 },
      ],
      { durationSeconds: 180, requireAllTimestamps: false }
    );
    expect(invertedRes.valid).toBe(false);
    expect(invertedRes.lineErrors.l2).toBeDefined();

    const exceedRes = validateSyncedLyrics(
      [{ id: "l1", text: "Terlalu jauh", timeSec: 200 }],
      { durationSeconds: 120, requireAllTimestamps: false }
    );
    expect(exceedRes.valid).toBe(false);

    const missingPublish = validateSyncedLyrics(
      [
        { id: "l1", text: "Sudah", timeSec: 5 },
        { id: "l2", text: "Belum", timeSec: null },
      ],
      { durationSeconds: 120, requireAllTimestamps: true }
    );
    expect(missingPublish.valid).toBe(false);
    expect(missingPublish.lineErrors.l2).toBeDefined();

    const validRes = validateSyncedLyrics(
      [
        { id: "l1", text: "Pertama", timeSec: 5 },
        { id: "l2", text: "Kedua", timeSec: 10.5 },
      ],
      { durationSeconds: 120, requireAllTimestamps: true }
    );
    expect(validRes.valid).toBe(true);
    expect(validRes.timedCount).toBe(2);
  });
});
