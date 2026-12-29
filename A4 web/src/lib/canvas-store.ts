import { useEffect, useState } from 'react';

import { notifyLocalChange, notifyLocalDelete } from '@/lib/sync/hooks';

import { summaryOf } from '@/lib/canvas/ops';
import type { Doc, DocSummary } from '@/lib/canvas/types';
import { uid } from '@/lib/canvas/types';
import { canvasDbName } from '~/lib/sync/owner';

/**
 * Where Canvas designs live on the web: this browser's IndexedDB (designs carry their photos as
 * data: URLs, which are too big for localStorage). Everything goes through `CanvasStore`, so a
 * cloud-sync backend can replace `localCanvasStore` later without touching the editor or the hub.
 */
export interface CanvasStore {
  loadIndex(): Promise<DocSummary[]>;
  loadDoc(id: string): Promise<Doc | null>;
  /** Saves the design and returns it with its new `updatedAt`. */
  saveDoc(doc: Doc): Promise<Doc>;
  /** Saves the design exactly as given (cloud sync: keeps the other device's `updatedAt`). */
  putDoc(doc: Doc): Promise<void>;
  deleteDoc(id: string): Promise<void>;
}

const DOCS = 'docs';
const INDEX = 'index';

let dbPromise: Promise<IDBDatabase> | null = null;
let openName = '';

function openDb() {
  // Each account on a shared browser has its own designs (lib/sync/owner.ts).
  const name = canvasDbName();
  if (name !== openName) {
    openName = name;
    dbPromise = null;
    memoryDocs.clear();
  }
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DOCS)) db.createObjectStore(DOCS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(INDEX)) db.createObjectStore(INDEX, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

function done<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Private windows and locked-down browsers can refuse IndexedDB: designs then live for this visit only. */
const memoryDocs = new Map<string, Doc>();

export const localCanvasStore: CanvasStore = {
  async loadIndex() {
    try {
      const db = await openDb();
      const rows = await done(db.transaction(INDEX).objectStore(INDEX).getAll() as IDBRequest<DocSummary[]>);
      return rows.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch {
      return [...memoryDocs.values()].map(summaryOf).sort((a, b) => b.updatedAt - a.updatedAt);
    }
  },
  async loadDoc(id) {
    try {
      const db = await openDb();
      return ((await done(db.transaction(DOCS).objectStore(DOCS).get(id))) as Doc | undefined) ?? memoryDocs.get(id) ?? null;
    } catch {
      return memoryDocs.get(id) ?? null;
    }
  },
  async saveDoc(doc) {
    const next = { ...doc, updatedAt: Date.now() };
    await localCanvasStore.putDoc(next);
    return next;
  },
  async putDoc(next) {
    let db: IDBDatabase;
    try {
      db = await openDb();
    } catch {
      memoryDocs.set(next.id, next);
      return;
    }
    try {
      const tx = db.transaction([DOCS, INDEX], 'readwrite');
      tx.objectStore(DOCS).put(next);
      tx.objectStore(INDEX).put(summaryOf(next));
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      memoryDocs.delete(next.id);
    } catch (error) {
      // The storage is there but refused the write (full): keep it for this visit, and say that it was not saved.
      memoryDocs.set(next.id, next);
      throw error;
    }
  },
  async deleteDoc(id) {
    memoryDocs.delete(id);
    try {
      const db = await openDb();
      const tx = db.transaction([DOCS, INDEX], 'readwrite');
      tx.objectStore(DOCS).delete(id);
      tx.objectStore(INDEX).delete(id);
      await new Promise<void>((resolve) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } catch {
      // Nothing stored.
    }
  },
};

let store: CanvasStore = localCanvasStore;
const listeners = new Set<() => void>();

/** Swap the backend (cloud sync) and tell open lists to reload. */
export function setCanvasStore(next: CanvasStore) {
  store = next;
  notify();
}

function notify() {
  listeners.forEach((listener) => listener());
}

export const loadDoc = (id: string) => store.loadDoc(id);

export async function saveDoc(doc: Doc) {
  const saved = await store.saveDoc(doc);
  notify();
  notifyLocalChange('designs', saved.id);
  return saved;
}

export async function deleteDoc(id: string) {
  await store.deleteDoc(id);
  notify();
  notifyLocalDelete('designs', id);
}

/** Cloud sync: a design that arrived from another device. Saved as it is; sync is not told. */
export async function putDocFromSync(doc: Doc) {
  await store.putDoc(doc);
  notify();
  remoteListeners.forEach((listener) => listener(doc));
}

const remoteListeners = new Set<(doc: Doc) => void>();

/** An open editor hears about a newer copy of a design that came from another device. */
export function onRemoteDoc(listener: (doc: Doc) => void) {
  remoteListeners.add(listener);
  return () => {
    remoteListeners.delete(listener);
  };
}

/** Cloud sync: a design deleted on another device. Sync is not told. */
export async function removeDocFromSync(id: string) {
  await store.deleteDoc(id);
  notify();
}

/** Keeps the other device's version as its own design, so a clash never loses work. */
export async function saveConflictCopy(doc: Doc, from = 'other device') {
  const copy: Doc = {
    ...doc,
    id: uid('d'),
    name: `${doc.name} (from ${from})`,
    pages: doc.pages.map((page) => ({ ...page, id: uid('p'), elements: page.elements.map((el) => ({ ...el, id: uid() })) })),
    createdAt: Date.now(),
  };
  return saveDoc(copy);
}

/** Open lists reload (another tab or cloud sync changed the saved designs). */
export const refreshCanvasLists = () => notify();

export const loadCanvasIndex = () => store.loadIndex();

export async function renameDoc(id: string, name: string) {
  const doc = await store.loadDoc(id);
  if (doc) await saveDoc({ ...doc, name: name.trim() || 'Untitled design' });
}

export async function duplicateDoc(id: string) {
  const doc = await store.loadDoc(id);
  if (!doc) return null;
  const copy: Doc = {
    ...doc,
    id: uid('d'),
    name: `${doc.name} copy`,
    pages: doc.pages.map((page) => ({ ...page, id: uid('p'), elements: page.elements.map((el) => ({ ...el, id: uid() })) })),
    createdAt: Date.now(),
  };
  return saveDoc(copy);
}

/** The saved designs, newest first, kept up to date as they change. */
export function useCanvasIndex() {
  const [list, setList] = useState<DocSummary[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => void store.loadIndex().then((rows) => alive && setList(rows));
    load();
    listeners.add(load);
    return () => {
      alive = false;
      listeners.delete(load);
    };
  }, []);
  return list;
}
