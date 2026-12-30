import type { CloudFile, FileKind } from '@/lib/cloud-files';
import type { CollectionAdapter } from '@/lib/sync/core/engine';
import type { KeyValue } from '@/lib/sync/core/ports';

/**
 * Folders of Cloud files. There is one for each kind of file, and people make their own. Every folder has a name and a
 * colour they can change. A file is in the folder of its kind unless it was moved into one of their own.
 * A record is only saved for a changed or added folder; it syncs like the files do (collection `documents`,
 * id `folder:<id>`). Shared by the phone and the website.
 */
export type FolderColor = 'green' | 'red' | 'blue' | 'orange' | 'pink' | 'purple' | 'teal' | 'yellow' | 'sand';

/** Front flap from top to bottom, and the back panel behind the papers. */
export const FOLDER_COLORS: Record<FolderColor, { label: string; front: [string, string]; back: string }> = {
  green: { label: 'Seznik green', front: ['#22CE70', '#00B451'], back: '#00843B' },
  red: { label: 'Red', front: ['#FF7163', '#EB3D30'], back: '#B0251A' },
  blue: { label: 'Blue', front: ['#5FA6FF', '#2C74F0'], back: '#1A50B5' },
  orange: { label: 'Orange', front: ['#FFAE57', '#FB8019'], back: '#C25A08' },
  pink: { label: 'Pink', front: ['#FF95BC', '#F25892'], back: '#BC3266' },
  purple: { label: 'Purple', front: ['#AE8CFF', '#7D50F0'], back: '#5630B5' },
  teal: { label: 'Teal', front: ['#40D8D2', '#10B1B5'], back: '#087B80' },
  yellow: { label: 'Yellow', front: ['#FFDC57', '#F9BE12'], back: '#C68D02' },
  sand: { label: 'Sand', front: ['#E5C688', '#D3AB6B'], back: '#B68E50' },
};
export const FOLDER_COLOR_NAMES = Object.keys(FOLDER_COLORS) as FolderColor[];

export type FolderRecord = { id: string; name: string; color: FolderColor; createdAt: number; updatedAt: number };
export type Folder = { id: string; label: string; color: FolderColor; /** What the note on the front says: PDF, WORD… */ note?: string; own: boolean };

const KIND_FOLDERS: { id: FileKind; label: string; note: string; color: FolderColor }[] = [
  { id: 'photo', label: 'Photos', note: 'PHOTO', color: 'pink' },
  { id: 'pdf', label: 'PDF', note: 'PDF', color: 'red' },
  { id: 'word', label: 'Word', note: 'WORD', color: 'blue' },
  { id: 'excel', label: 'Excel', note: 'EXCEL', color: 'green' },
  { id: 'slides', label: 'PowerPoint', note: 'PPT', color: 'orange' },
  { id: 'other', label: 'Other files', note: 'FILES', color: 'teal' },
];
const isKind = (id: string) => KIND_FOLDERS.some((f) => f.id === id);

/** What is written on a paper that sticks out of a folder. */
export const PAPER_MARKS: Record<FileKind, { text: string; color: string }> = {
  photo: { text: 'PHOTO', color: '#C2475C' },
  pdf: { text: 'PDF', color: '#D13B2A' },
  word: { text: 'WORD', color: '#2B62B8' },
  excel: { text: 'EXCEL', color: '#0B7A3B' },
  slides: { text: 'PPT', color: '#B95A14' },
  other: { text: 'FILE', color: '#5B6870' },
};

/**
 * The drawing, on a grid 180 wide and 175 high: the flap tips forward around its bottom edge and the papers rise and
 * fan out. `papers[n - 1]` holds the open pose of each paper when the folder shows n of them, back to front.
 */
export const FOLDER_ART = {
  width: 180,
  height: 175,
  back: 'M0 172V42q0-8 8-8H60q6 0 9 5l4 6q2 3 6 3H172q8 0 8 8V172q0 3-3 3H3q-3 0-3-3Z',
  paper: { x: 16, y: 58, width: 148, height: 104 },
  front: { y: 68, height: 107 },
  tilt: -38,
  papers: [
    [{ x: 0, y: -36, turn: 3 }],
    [{ x: -14, y: -34, turn: -7 }, { x: 14, y: -24, turn: 7 }],
    [{ x: -20, y: -26, turn: -10 }, { x: -2, y: -40, turn: 2 }, { x: 18, y: -22, turn: 10 }],
  ],
} as const;

export const MAX_FOLDER_NAME = 32;
export const cleanFolderName = (typed: string) => typed.replace(/\s+/g, ' ').trim().slice(0, MAX_FOLDER_NAME);

export function foldersOf(records: FolderRecord[]): Folder[] {
  const saved = new Map(records.map((r) => [r.id, r]));
  return [
    ...KIND_FOLDERS.map((f) => ({ id: f.id, note: f.note, own: false, label: saved.get(f.id)?.name ?? f.label, color: saved.get(f.id)?.color ?? f.color })),
    ...records
      .filter((r) => !isKind(r.id))
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((r) => ({ id: r.id, label: r.name, color: r.color, own: true })),
  ];
}

/** Why a folder cannot have this name, or null. */
export function folderNameProblem(typed: string, folders: Folder[], self?: string): string | null {
  const name = cleanFolderName(typed);
  if (!name) return 'Type a name.';
  return folders.some((f) => f.id !== self && f.label.toLowerCase() === name.toLowerCase()) ? 'You already have a folder with this name.' : null;
}

/** The files of every folder, newest first. A file whose own folder was deleted is back in the folder of its kind. */
export function filesByFolder(files: CloudFile[], folders: Folder[], kindOf: (file: CloudFile) => FileKind): Record<string, CloudFile[]> {
  const out: Record<string, CloudFile[]> = Object.fromEntries(folders.map((f) => [f.id, []]));
  for (const file of files) (file.folder && !isKind(file.folder) && out[file.folder] ? out[file.folder] : out[kindOf(file)]).push(file);
  for (const list of Object.values(out)) list.sort((a, b) => b.addedAt - a.addedAt);
  return out;
}

const FOLDERS_KEY = 'a4.folders.v1';
export { FOLDERS_KEY };
const PREFIX = 'folder:';

function readRecord(value: unknown, id?: string): FolderRecord | null {
  const r = value as Partial<FolderRecord> | null;
  if (!r || typeof r !== 'object' || typeof r.name !== 'string') return null;
  const own = id ?? r.id;
  const name = cleanFolderName(r.name);
  if (typeof own !== 'string' || !own || !name) return null;
  const at = typeof r.updatedAt === 'number' ? r.updatedAt : 0;
  return { id: own, name, color: r.color && r.color in FOLDER_COLORS ? r.color : 'sand', createdAt: typeof r.createdAt === 'number' ? r.createdAt : at, updatedAt: at };
}

export function createFolderStore(kv: KeyValue, tell: { changed(id: string): void; deleted(id: string): void }) {
  let records: FolderRecord[] = [];
  let ready: Promise<void> | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();
  const show = (next: FolderRecord[]) => {
    records = next;
    for (const listener of listeners) listener();
  };
  const read = async () => {
    try {
      const saved: unknown = JSON.parse((await kv.get(FOLDERS_KEY)) ?? '[]');
      show(Array.isArray(saved) ? saved.map((r) => readRecord(r)).filter((r) => r !== null) : []);
    } catch {
      show([]);
    }
  };
  const load = () => (ready ??= read());
  const change = (edit: (now: FolderRecord[]) => FolderRecord[]) => {
    const run = queue.then(async () => {
      await load();
      const next = edit(records);
      await kv.set(FOLDERS_KEY, JSON.stringify(next));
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
      return records.map((r) => PREFIX + r.id);
    },
    async read(id) {
      await load();
      return records.find((r) => PREFIX + r.id === id) ?? null;
    },
    async write(id, data) {
      const record = readRecord(data, id.slice(PREFIX.length));
      if (record) await change((now) => [...now.filter((r) => r.id !== record.id), record]);
    },
    remove: (id) => change((now) => now.filter((r) => PREFIX + r.id !== id)),
    updatedAt: (_id, data) => readRecord(data)?.updatedAt,
    title: (data) => readRecord(data)?.name,
  };
  return {
    adapter,
    load,
    reload: () => (ready = read()),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    get: () => records,
    /** Adds a folder (no id) or changes the name and colour of one. Returns its id. */
    async save(folder: { id?: string; name: string; color: FolderColor }): Promise<string> {
      const at = Date.now();
      const id = folder.id ?? `${at.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      await change((now) => [
        ...now.filter((r) => r.id !== id),
        { id, name: cleanFolderName(folder.name), color: folder.color, createdAt: now.find((r) => r.id === id)?.createdAt ?? at, updatedAt: at },
      ]);
      tell.changed(PREFIX + id);
      return id;
    },
    /** Its files are kept: they go back to the folder of their kind. */
    async remove(id: string) {
      await change((now) => now.filter((r) => r.id !== id));
      tell.deleted(PREFIX + id);
    },
  };
}
