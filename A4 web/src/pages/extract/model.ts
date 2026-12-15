import type { OcrDoc } from '@/lib/ocr';
import { dataUrlToCanvas, DEFAULT_PREP, type Prep } from '~/lib/ocr/image';

/** One photographed / uploaded / PDF page. */
export type SourcePage = {
  id: string;
  name: string;
  /** The decoded page as a JPEG data URL. Null after a reload when it was too big to keep. */
  original: string | null;
  prep: Prep;
  /** The cleaned image that was read (boxes are in its pixels). */
  view: string | null;
  vw: number;
  vh: number;
  /** Index into doc.pages once read. */
  docPage: number | null;
  /** Adjusted since it was read: read it again to update the document. */
  dirty: boolean;
};

export type SavedWork = {
  version: 1;
  doc: OcrDoc | null;
  sources: SourcePage[];
  savedAt: number;
};

export const STORE_KEY = 'a4.extract.work';
/** Images are only autosaved while they fit in this budget (characters of data URLs). */
export const IMAGE_BUDGET = 1_500_000;
export const MAX_PAGES = 20;

export function newSource(name: string, original: string): SourcePage {
  return { id: `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, original, prep: { ...DEFAULT_PREP }, view: null, vw: 0, vh: 0, docPage: null, dirty: false };
}

/** Decoded originals, kept while the page is open so adjustments are instant. */
const decoded = new Map<string, Promise<HTMLCanvasElement>>();

export function originalCanvas(source: SourcePage) {
  if (!source.original) return null;
  const key = `${source.id}:${source.original.length}`;
  let canvas = decoded.get(key);
  if (!canvas) {
    canvas = dataUrlToCanvas(source.original);
    decoded.set(key, canvas);
  }
  return canvas;
}

export function forgetSource(id: string) {
  for (const key of decoded.keys()) if (key.startsWith(`${id}:`)) decoded.delete(key);
}

export function loadWork(): SavedWork | null {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedWork;
    return saved?.version === 1 ? saved : null;
  } catch {
    return null;
  }
}

/**
 * Saves the document and page settings. Images go in only while they fit the budget
 * (smallest first); otherwise the page is kept without its picture.
 */
export function saveWork(doc: OcrDoc | null, sources: SourcePage[], smallViews: Record<string, string>) {
  let budget = IMAGE_BUDGET;
  const slim = sources.map((source) => {
    const view = smallViews[source.id] ?? null;
    const keep = view && view.length <= budget;
    if (keep) budget -= view.length;
    // A kept picture is the cleaned page, so its adjustments are already applied.
    const read = source.docPage !== null && source.view !== null;
    const prep: Prep = keep && read ? { rotate: 0, gray: source.prep.gray, enhance: 'none', crop: null } : source.prep;
    return { ...source, prep, dirty: false, original: keep ? view : null, view: keep && read ? view : null };
  });
  const work: SavedWork = { version: 1, doc, sources: slim, savedAt: Date.now() };
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(work));
  } catch {
    // Storage full: keep the text, drop the pictures.
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ ...work, sources: slim.map((source) => ({ ...source, original: null, view: null })) }));
    } catch {
      /* nothing else to do */
    }
  }
}

export function clearWork() {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {
    /* ignore */
  }
}
