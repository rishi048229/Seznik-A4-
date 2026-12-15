import type { Collection } from './core/types';

/**
 * The only thing the local stores import from the sync code. They call these after saving or
 * deleting a record; the sync manager listens. If nothing is listening (Offline mode, tests) the
 * calls cost nothing and do nothing.
 */
type Notifier = {
  changed(collection: Collection, id: string): void;
  deleted(collection: Collection, id: string): void;
};

let target: Notifier | null = null;

export function setSyncNotifier(next: Notifier | null) {
  target = next;
}

export function notifyLocalChange(collection: Collection, id: string) {
  try {
    target?.changed(collection, id);
  } catch {
    // Sync must never break saving.
  }
}

export function notifyLocalDelete(collection: Collection, id: string) {
  try {
    target?.deleted(collection, id);
  } catch {
    // Sync must never break deleting.
  }
}
