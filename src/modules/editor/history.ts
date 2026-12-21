export const MAX_HISTORY_STEPS = 50;
export const COALESCE_WINDOW_MS = 650;

export interface EditorHistoryState<T> {
  past: readonly T[];
  present: T;
  future: readonly T[];
  lastCoalesceKey: string | null;
  lastCommitAt: number;
}

export function createEditorHistory<T>(initial: T): EditorHistoryState<T> {
  return {
    past: [],
    present: structuredClone(initial),
    future: [],
    lastCoalesceKey: null,
    lastCommitAt: 0,
  };
}

export function canUndo<T>(state: EditorHistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedo<T>(state: EditorHistoryState<T>): boolean {
  return state.future.length > 0;
}

/**
 * Commits a new immutable snapshot into the 50-step history stack.
 * Edits sharing the same `coalesceKey` inside `COALESCE_WINDOW_MS` replace
 * `present` without pushing redundant keystroke frames onto `past`.
 */
export function commitEditorHistory<T>(
  state: EditorHistoryState<T>,
  nextPresent: T,
  options?: { coalesceKey?: string; now?: number; skipClone?: boolean }
): EditorHistoryState<T> {
  const now = options?.now ?? Date.now();
  const key = options?.coalesceKey ?? null;
  const clonedNext = options?.skipClone ? nextPresent : structuredClone(nextPresent);

  const shouldCoalesce =
    Boolean(key) &&
    key === state.lastCoalesceKey &&
    state.past.length > 0 &&
    now - state.lastCommitAt <= COALESCE_WINDOW_MS;

  if (shouldCoalesce) {
    return {
      past: state.past,
      present: clonedNext,
      future: [],
      lastCoalesceKey: key,
      lastCommitAt: now,
    };
  }

  const nextPast = [...state.past, state.present];
  const boundedPast =
    nextPast.length > MAX_HISTORY_STEPS
      ? nextPast.slice(nextPast.length - MAX_HISTORY_STEPS)
      : nextPast;

  return {
    past: boundedPast,
    present: clonedNext,
    future: [],
    lastCoalesceKey: key,
    lastCommitAt: now,
  };
}

export function undoEditorHistory<T>(
  state: EditorHistoryState<T>
): EditorHistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1]!;
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future].slice(0, MAX_HISTORY_STEPS),
    lastCoalesceKey: null,
    lastCommitAt: 0,
  };
}

export function redoEditorHistory<T>(
  state: EditorHistoryState<T>
): EditorHistoryState<T> {
  if (state.future.length === 0) return state;
  const [next, ...restFuture] = state.future;
  return {
    past: [...state.past, state.present].slice(-MAX_HISTORY_STEPS),
    present: next!,
    future: restFuture,
    lastCoalesceKey: null,
    lastCommitAt: 0,
  };
}

export function resetEditorHistory<T>(nextInitial: T): EditorHistoryState<T> {
  return createEditorHistory(nextInitial);
}
