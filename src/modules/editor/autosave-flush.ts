export interface FlushSaveLoopDeps {
  canEdit: boolean;
  isConflict: () => boolean;
  hasUnsavedVersion: () => boolean;
  getInFlightPromise: () => Promise<boolean> | null;
  runSaveNow: () => Promise<boolean>;
  maxRounds?: number;
}

/**
 * Flushes pending/in-flight autosaves sequentially without spawning duplicate
 * concurrent requests. Returns true only when the latest dirty version is
 * confirmed saved on the server.
 */
export async function flushSaveLoop(deps: FlushSaveLoopDeps): Promise<boolean> {
  if (!deps.canEdit) return true;
  if (deps.isConflict()) return false;

  const maxRounds = deps.maxRounds ?? 5;

  for (let round = 0; round < maxRounds; round += 1) {
    const inFlight = deps.getInFlightPromise();
    if (inFlight) {
      const inFlightOk = await inFlight;
      if (!inFlightOk || deps.isConflict()) return false;
      if (!deps.hasUnsavedVersion()) return true;
      continue;
    }

    if (deps.isConflict()) return false;
    if (!deps.hasUnsavedVersion()) return true;

    const ok = await deps.runSaveNow();
    if (!ok || deps.isConflict()) return false;
    if (!deps.hasUnsavedVersion()) return true;
  }

  return !deps.isConflict() && !deps.hasUnsavedVersion();
}
