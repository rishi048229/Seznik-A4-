import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

import { notifyLocalChange, notifyLocalDelete } from '@/lib/sync/hooks';

import { EMPTY_DETAILS, MY_DETAILS_KEY, parseDetails, type MyDetails } from './my-details';
import { summaryOf } from './ops';
import { isSafeDocId } from './validate';
import type { Doc, DocSummary } from './types';
import { uid } from './types';

const INDEX_KEY = 'a4.canvas.index';

function folder(name: string) {
  const dir = new Directory(Paths.document, name);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

export async function loadIndex(): Promise<DocSummary[]> {
  try {
    const raw = await AsyncStorage.getItem(INDEX_KEY);
    return raw ? (JSON.parse(raw) as DocSummary[]) : [];
  } catch {
    return [];
  }
}

async function writeIndex(list: DocSummary[]) {
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(list));
}

export async function saveDoc(doc: Doc) {
  const next = { ...doc, updatedAt: Date.now() };
  const file = new File(folder('canvas'), `${doc.id}.json`);
  file.write(JSON.stringify(next));
  const list = await loadIndex();
  await writeIndex([summaryOf(next), ...list.filter((item) => item.id !== doc.id)]);
  notifyLocalChange('designs', doc.id);
  return next;
}

export async function loadDoc(id: string): Promise<Doc | null> {
  // The id comes from links too: never let it reach outside the canvas folder.
  if (!isSafeDocId(id)) return null;
  try {
    const file = new File(folder('canvas'), `${id}.json`);
    if (!file.exists) return null;
    return JSON.parse(await file.text()) as Doc;
  } catch {
    return null;
  }
}

export async function deleteDoc(id: string) {
  try {
    const file = new File(folder('canvas'), `${id}.json`);
    if (file.exists) file.delete();
  } catch {
    // Already gone.
  }
  const list = await loadIndex();
  await writeIndex(list.filter((item) => item.id !== id));
  notifyLocalDelete('designs', id);
}

/** Cloud sync: saves a design exactly as received (keeps its updatedAt) and does not notify sync. */
export async function putDocFromSync(doc: Doc) {
  const file = new File(folder('canvas'), `${doc.id}.json`);
  file.write(JSON.stringify(doc));
  const list = await loadIndex();
  await writeIndex([summaryOf(doc), ...list.filter((item) => item.id !== doc.id)].sort((a, b) => b.updatedAt - a.updatedAt));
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

/** Cloud sync: removes a design without notifying. */
export async function removeDocFromSync(id: string) {
  try {
    const file = new File(folder('canvas'), `${id}.json`);
    if (file.exists) file.delete();
  } catch {
    // Already gone.
  }
  const list = await loadIndex();
  await writeIndex(list.filter((item) => item.id !== id));
}

export async function duplicateDoc(id: string) {
  const doc = await loadDoc(id);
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

/** Keeps a picked photo: gallery URIs can vanish from the cache, so copy it into the app. */
export function keepMedia(uri: string): string {
  try {
    const ext = (uri.split('?')[0].split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 4) || 'jpg';
    const dest = new File(folder('canvas-media'), `${uid('m')}.${ext}`);
    new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

/** The "My details" profile used to fill blanks in templates. Kept on this phone only. */
export async function loadMyDetails(): Promise<MyDetails> {
  const raw = await AsyncStorage.getItem(MY_DETAILS_KEY).catch(() => null);
  return raw ? parseDetails(raw) : { ...EMPTY_DETAILS };
}

export async function saveMyDetails(details: MyDetails) {
  await AsyncStorage.setItem(MY_DETAILS_KEY, JSON.stringify(details)).catch(() => undefined);
}
