import { useSyncExternalStore } from 'react';

import { emitStorageWrite, onExternalWrite } from '~/lib/storageEvents';

/** A tiny localStorage-backed store with a React hook, for the cart and the jobs list. */
export function createStore<T>(key: string, initial: T) {
  const listeners = new Set<() => void>();
  let state: T = initial;
  const read = () => {
    try {
      const saved = localStorage.getItem(key);
      const value: unknown = saved ? JSON.parse(saved) : null;
      if (Array.isArray(initial)) state = Array.isArray(value) ? (value as T) : initial;
      else state = value ? { ...initial, ...(value as T) } : initial;
    } catch {
      // Corrupt or blocked storage: start fresh.
    }
  };
  read();
  // Another tab, or cloud sync, wrote this key: read it again (without writing it back).
  onExternalWrite((changed) => {
    if (changed !== key) return;
    read();
    listeners.forEach((listener) => listener());
  });
  return {
    get: () => state,
    set(next: T | ((previous: T) => T)) {
      state = typeof next === 'function' ? (next as (previous: T) => T)(state) : next;
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        // Full storage: keep it in memory for this visit.
      }
      listeners.forEach((listener) => listener());
      emitStorageWrite(key);
    },
    use(): T {
      return useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        () => state
      );
    },
  };
}
