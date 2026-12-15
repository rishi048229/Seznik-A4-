export type History<T> = { past: T[]; present: T; future: T[]; key: string };

const LIMIT = 80;

export function makeHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], key: '' };
}

/**
 * A new state. Edits with the same `key` that follow each other (typing, nudging a slider) share
 * one undo step.
 */
export function commit<T>(history: History<T>, next: T, key = ''): History<T> {
  if (next === history.present) return history;
  const merge = key !== '' && key === history.key;
  return {
    past: merge ? history.past : [...history.past, history.present].slice(-LIMIT),
    present: next,
    future: [],
    key,
  };
}

export function undo<T>(history: History<T>): History<T> {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future], key: '' };
}

export function redo<T>(history: History<T>): History<T> {
  if (history.future.length === 0) return history;
  const [next, ...rest] = history.future;
  return { past: [...history.past, history.present], present: next, future: rest, key: '' };
}

export const canUndo = (history: History<unknown>) => history.past.length > 0;
export const canRedo = (history: History<unknown>) => history.future.length > 0;
