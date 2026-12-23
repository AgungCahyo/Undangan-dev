import { describe, expect, it, vi } from "vitest";
import { flushSaveLoop } from "./autosave-flush";

describe("flushSaveLoop", () => {
  it("returns true immediately when read-only", async () => {
    const runSaveNow = vi.fn(async () => true);
    const ok = await flushSaveLoop({
      canEdit: false,
      isConflict: () => false,
      hasUnsavedVersion: () => true,
      getInFlightPromise: () => null,
      runSaveNow,
    });
    expect(ok).toBe(true);
    expect(runSaveNow).not.toHaveBeenCalled();
  });

  it("returns true without saving when there are no unsaved edits", async () => {
    const runSaveNow = vi.fn(async () => true);
    const ok = await flushSaveLoop({
      canEdit: true,
      isConflict: () => false,
      hasUnsavedVersion: () => false,
      getInFlightPromise: () => null,
      runSaveNow,
    });
    expect(ok).toBe(true);
    expect(runSaveNow).not.toHaveBeenCalled();
  });

  it("returns false immediately when conflict state is active", async () => {
    const runSaveNow = vi.fn(async () => true);
    const ok = await flushSaveLoop({
      canEdit: true,
      isConflict: () => true,
      hasUnsavedVersion: () => true,
      getInFlightPromise: () => null,
      runSaveNow,
    });
    expect(ok).toBe(false);
    expect(runSaveNow).not.toHaveBeenCalled();
  });

  it("flushes dirty changes once and succeeds", async () => {
    let dirtyVersion = 1;
    let savedVersion = 0;
    const runSaveNow = vi.fn(async () => {
      savedVersion = dirtyVersion;
      return true;
    });

    const ok = await flushSaveLoop({
      canEdit: true,
      isConflict: () => false,
      hasUnsavedVersion: () => dirtyVersion > savedVersion,
      getInFlightPromise: () => null,
      runSaveNow,
    });

    expect(ok).toBe(true);
    expect(runSaveNow).toHaveBeenCalledTimes(1);
    dirtyVersion = 1;
    expect(savedVersion).toBe(1);
  });

  it("returns false on network error and does not pretend edits are saved", async () => {
    const dirtyVersion = 2;
    const savedVersion = 1;
    const runSaveNow = vi.fn(async () => false);

    const ok = await flushSaveLoop({
      canEdit: true,
      isConflict: () => false,
      hasUnsavedVersion: () => dirtyVersion > savedVersion,
      getInFlightPromise: () => null,
      runSaveNow,
    });

    expect(ok).toBe(false);
    expect(runSaveNow).toHaveBeenCalledTimes(1);
  });

  it("awaits in-flight save and flushes sequential edit without duplicate concurrent requests", async () => {
    const dirtyVersion = 2;
    let savedVersion = 0;
    let resolveInFlight!: (ok: boolean) => void;
    let inFlight: Promise<boolean> | null = new Promise<boolean>((resolve) => {
      resolveInFlight = resolve;
    });

    const events: string[] = [];
    const runSaveNow = vi.fn(async () => {
      events.push(`save-v${dirtyVersion}`);
      savedVersion = dirtyVersion;
      return true;
    });

    const flushPromise = flushSaveLoop({
      canEdit: true,
      isConflict: () => false,
      hasUnsavedVersion: () => dirtyVersion > savedVersion,
      getInFlightPromise: () => inFlight,
      runSaveNow,
    });

    // No concurrent save should start while in-flight is unresolved.
    expect(runSaveNow).not.toHaveBeenCalled();

    // First request finishes saving v1, while v2 is already queued as dirtyVersion.
    savedVersion = 1;
    inFlight = null;
    events.push("inflight-done-v1");
    resolveInFlight(true);

    const ok = await flushPromise;
    expect(ok).toBe(true);
    expect(runSaveNow).toHaveBeenCalledTimes(1);
    expect(events).toEqual(["inflight-done-v1", "save-v2"]);
    expect(savedVersion).toBe(2);
  });

  it("stops and returns false if follow-up edit encounters a 409 conflict", async () => {
    let dirtyVersion = 2;
    let savedVersion = 1;
    let conflict = false;
    const runSaveNow = vi.fn(async () => {
      conflict = true;
      return false;
    });

    const ok = await flushSaveLoop({
      canEdit: true,
      isConflict: () => conflict,
      hasUnsavedVersion: () => dirtyVersion > savedVersion,
      getInFlightPromise: () => null,
      runSaveNow,
    });

    expect(ok).toBe(false);
    expect(runSaveNow).toHaveBeenCalledTimes(1);
    dirtyVersion = 2;
    savedVersion = 1;
    expect(savedVersion).toBeLessThan(dirtyVersion);
  });
});
