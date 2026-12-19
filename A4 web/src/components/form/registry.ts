import { createContext, use, useSyncExternalStore } from 'react';

/**
 * The sections of the form on screen, for the jump bar. Sections register themselves (from an
 * effect, into this store, never into React state) and the bar reads them with
 * useSyncExternalStore, so typing in a field never re-renders the bar.
 */
export type SectionEntry = { id: string; title: string; done: boolean; el: HTMLElement | null };

export class SectionStore {
  private entries = new Map<string, SectionEntry>();
  private listeners = new Set<() => void>();
  private snapshot: SectionEntry[] = [];

  set(entry: SectionEntry) {
    const old = this.entries.get(entry.id);
    if (old && old.title === entry.title && old.done === entry.done && old.el === entry.el) return;
    this.entries.set(entry.id, entry);
    this.emit();
  }

  remove(id: string) {
    if (this.entries.delete(id)) this.emit();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  private emit() {
    // Page order, not registration order (optional sections mount later).
    this.snapshot = [...this.entries.values()].sort((a, b) => {
      if (!a.el || !b.el) return 0;
      return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    for (const listener of this.listeners) listener();
  }
}

export const SectionStoreContext = createContext<SectionStore | null>(null);

export function useSectionStore() {
  return use(SectionStoreContext);
}

const EMPTY: SectionEntry[] = [];
const noop = () => () => undefined;

export function useSections(store: SectionStore | null): SectionEntry[] {
  return useSyncExternalStore(store ? store.subscribe : noop, store ? store.getSnapshot : () => EMPTY, () => EMPTY);
}

/** "Your business" → "your-business", for section ids made from titles. */
export function slug(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
