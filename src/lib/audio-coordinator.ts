/**
 * Coordinates HTMLAudioElement playback across MusicProvider and MusicStudioPanel
 * so no two audio instances ever overlap or continue playing after exit.
 */

type AudioStopCallback = () => void;

interface ActiveAudioEntry {
  audio: HTMLAudioElement;
  onPreempt?: AudioStopCallback;
}

let activeEntry: ActiveAudioEntry | null = null;

function stopEntry(entry: ActiveAudioEntry, resetTime = false) {
  try {
    entry.audio.pause();
    if (resetTime) {
      entry.audio.currentTime = 0;
    }
  } catch {
    // Ignore pause/seek errors in headless/unready elements
  }
  try {
    entry.onPreempt?.();
  } catch {
    // Ignore listener cleanup errors
  }
}

export function claimActiveAudio(
  audio: HTMLAudioElement,
  onPreempt?: AudioStopCallback
): void {
  if (activeEntry && activeEntry.audio !== audio) {
    stopEntry(activeEntry);
  }
  activeEntry = { audio, onPreempt };
}

export function releaseActiveAudio(audio: HTMLAudioElement | null | undefined): void {
  if (!audio) return;
  if (activeEntry?.audio === audio) {
    activeEntry = null;
  }
}

export function stopAllActiveAudio(options?: { resetTime?: boolean }): void {
  const entry = activeEntry;
  activeEntry = null;
  if (entry) {
    stopEntry(entry, options?.resetTime ?? false);
  }
}

export function getActiveAudioElement(): HTMLAudioElement | null {
  return activeEntry?.audio ?? null;
}
