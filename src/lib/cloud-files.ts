import type { FolderTag } from '@/components/icons/story';
import { fileGlyph, type FileGlyph } from '@/lib/convert/file-glyph';
import type { CollectionAdapter } from '@/lib/sync/core/engine';
import type { KeyValue } from '@/lib/sync/core/ports';
import { CLOUD_FILE_PREFIX, MAX_BLOB_BYTES } from '@/lib/sync/core/types';

/**
 * Cloud files (Plus): PDFs, documents, photos and other files a person keeps in their account. The LIST syncs like
 * bills and designs (collection `documents`, id `file:<id>`), so it is there offline and on every device. The file
 * itself is uploaded once when it is added and downloaded only when it is opened, so phones do not fill up.
 * Shared by the phone and the website; each passes its own storage.
 */
export type CloudFile = {
  id: string;
  name: string;
  type: string;
  size: number;
  addedAt: number;
  updatedAt: number;
  /** `cloud-file:b/<sha256>`: the sync engine reports it as used and leaves the download to us. */
  ref: string;
  /** Photos: a tiny JPEG as plain base64 (not a data: URL, which sync would upload as a picture of its own). */
  thumb?: string;
};

/** Kept in step with MAX_FILE in backend/server/routes/blobs.ts. */
export const MAX_FILE_BYTES = 16 * 1024 * 1024;
export const FILES_KEY = 'a4.files.v1';
const PREFIX = 'file:';

export type FileKind = 'photo' | 'pdf' | 'word' | 'excel' | 'slides' | 'other';
/** The folders. Every file goes into the one for its kind by itself; `tag` picks the sign on the folder. */
export const FOLDERS: { id: FileKind; label: string; tag: FolderTag }[] = [
  { id: 'photo', label: 'Photos', tag: 'PHOTO' },
  { id: 'pdf', label: 'PDF', tag: 'PDF' },
  { id: 'word', label: 'Word', tag: 'WORD' },
  { id: 'excel', label: 'Excel', tag: 'EXCEL' },
  { id: 'slides', label: 'PowerPoint', tag: 'PPT' },
  { id: 'other', label: 'Other files', tag: 'OTHER' },
];
const KIND_OF: Record<FileGlyph, FileKind> = {
  filePdf: 'pdf', fileWord: 'word', filePpt: 'slides', fileTxt: 'other', fileHtml: 'other', fileExcel: 'excel', fileCsv: 'excel', fileJpg: 'photo', fileZip: 'other', doc: 'other',
};
export const kindOfFile = (file: Pick<CloudFile, 'name' | 'type'>): FileKind => KIND_OF[fileGlyph(file.name, file.type)];

const TYPES: [RegExp, string][] = [
  [/\.pdf$/i, 'application/pdf'],
  [/\.jpe?g$/i, 'image/jpeg'],
  [/\.png$/i, 'image/png'],
  [/\.webp$/i, 'image/webp'],
  [/\.gif$/i, 'image/gif'],
  [/\.docx$/i, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  [/\.xlsx$/i, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  [/\.pptx$/i, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  [/\.doc$/i, 'application/msword'],
  [/\.xls$/i, 'application/vnd.ms-excel'],
  [/\.ppt$/i, 'application/vnd.ms-powerpoint'],
  [/\.csv$/i, 'text/csv'],
  [/\.(txt|md|log)$/i, 'text/plain'],
];

/** How the file is stored. Web pages, drawings and unknown kinds travel as plain bytes, so a browser never runs them. */
export function storedType(name: string, size: number): string {
  const type = TYPES.find(([ending]) => ending.test(name))?.[1] ?? 'application/octet-stream';
  return type.startsWith('image/') && size > MAX_BLOB_BYTES ? 'application/octet-stream' : type;
}

export const blobKeyOf = (file: CloudFile) => file.ref.slice(CLOUD_FILE_PREFIX.length);

export function sizeText(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** How many files are in each folder and how big they are together. */
export function folderTotals(files: CloudFile[]): Record<FileKind, { count: number; bytes: number }> {
  const out = Object.fromEntries(FOLDERS.map((f) => [f.id, { count: 0, bytes: 0 }])) as Record<FileKind, { count: number; bytes: number }>;
  for (const file of files) {
    const total = out[kindOfFile(file)];
    total.count += 1;
    total.bytes += file.size;
  }
  return out;
}

export type FileSort = 'new' | 'name' | 'size';
export function pickFiles(files: CloudFile[], kind: FileKind | 'all', words: string, sort: FileSort): CloudFile[] {
  const parts = words.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const out = files.filter((file) => (kind === 'all' || kindOfFile(file) === kind) && parts.every((part) => file.name.toLowerCase().includes(part)));
  return out.sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'size' ? b.size - a.size : b.addedAt - a.addedAt));
}

function isFile(value: unknown): value is CloudFile {
  const f = value as Partial<CloudFile> | null;
  return !!f && typeof f === 'object' && typeof f.name === 'string' && typeof f.ref === 'string' && f.ref.startsWith(CLOUD_FILE_PREFIX) && typeof f.size === 'number';
}

/** A new name keeps the file's own ending, so it still opens. */
export function renamed(old: string, typed: string): string {
  const ending = /\.[a-z0-9]{1,5}$/i.exec(old)?.[0] ?? '';
  const base = typed.replace(/[\\/:*?"<>|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!base) return old;
  return base.toLowerCase().endsWith(ending.toLowerCase()) ? base : base + ending;
}

export function createFileStore(kv: KeyValue, tell: { changed(id: string): void; deleted(id: string): void }) {
  let files: CloudFile[] = [];
  let ready: Promise<void> | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();
  const show = (next: CloudFile[]) => {
    files = next;
    for (const listener of listeners) listener();
  };
  const read = async () => {
    try {
      const saved: unknown = JSON.parse((await kv.get(FILES_KEY)) ?? '[]');
      show(Array.isArray(saved) ? saved.filter(isFile) : []);
    } catch {
      show([]);
    }
  };
  const load = () => (ready ??= read());
  /** One change at a time, each on top of the last one saved. */
  const change = (edit: (now: CloudFile[]) => CloudFile[]) => {
    const run = queue.then(async () => {
      await load();
      const next = edit(files);
      await kv.set(FILES_KEY, JSON.stringify(next));
      show(next);
    });
    queue = run.catch(() => undefined);
    return run;
  };
  const adapter: CollectionAdapter = {
    collection: 'documents',
    handles: (id) => id.startsWith(PREFIX),
    async list() {
      await load();
      return files.map((file) => PREFIX + file.id);
    },
    async read(id) {
      await load();
      return files.find((file) => PREFIX + file.id === id) ?? null;
    },
    async write(id, data) {
      if (!isFile(data)) return;
      const file: CloudFile = { ...data, id: id.slice(PREFIX.length) };
      await change((now) => [file, ...now.filter((x) => x.id !== file.id)]);
    },
    remove: (id) => change((now) => now.filter((file) => PREFIX + file.id !== id)),
    updatedAt: (_id, data) => (isFile(data) ? data.updatedAt : undefined),
    title: (data) => (isFile(data) ? data.name : undefined),
  };
  return {
    adapter,
    load,
    /** Another tab, or another account, changed the saved list. */
    reload: () => (ready = read()),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    get: () => files,
    async add(file: Omit<CloudFile, 'id' | 'addedAt' | 'updatedAt'>): Promise<CloudFile> {
      const at = Date.now();
      const saved: CloudFile = { ...file, id: `${at.toString(36)}${Math.random().toString(36).slice(2, 8)}`, addedAt: at, updatedAt: at };
      await change((now) => [saved, ...now]);
      tell.changed(PREFIX + saved.id);
      return saved;
    },
    async rename(id: string, typed: string) {
      await change((now) => now.map((file) => (file.id === id ? { ...file, name: renamed(file.name, typed), updatedAt: Date.now() } : file)));
      tell.changed(PREFIX + id);
    },
    async remove(id: string) {
      await change((now) => now.filter((file) => file.id !== id));
      tell.deleted(PREFIX + id);
    },
  };
}
