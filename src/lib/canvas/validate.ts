/**
 * Designs arrive from the cloud, the other platform, older app versions and AI apps: before the
 * editor opens one, make sure it has the shape the editor relies on, or say it is damaged.
 */
import { newPage } from './pages';
import type { Doc, El, Page } from './types';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const TYPES = new Set(['text', 'shape', 'image', 'code', 'draw', 'svg']);

export class DamagedDesignError extends Error {
  constructor(message = 'This design is damaged and cannot be opened.') {
    super(message);
    this.name = 'DamagedDesignError';
  }
}

function cleanEl(raw: unknown): El | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !TYPES.has(String(raw.type))) return null;
  const w = num(raw.w, 0);
  const h = num(raw.h, 0);
  if (!(w > 0) || !(h > 0)) return null;
  return { ...(raw as unknown as El), x: num(raw.x, 0), y: num(raw.y, 0), w, h, rot: num(raw.rot, 0), opacity: num(raw.opacity, 1) };
}

function cleanPage(raw: unknown): Page | null {
  if (!isObj(raw)) return null;
  const base = newPage(typeof raw.bg === 'string' ? raw.bg : '#FFFFFF');
  const elements = Array.isArray(raw.elements) ? raw.elements.map(cleanEl).filter((el): el is El => el !== null) : [];
  return { ...base, ...(raw as Partial<Page>), id: typeof raw.id === 'string' ? raw.id : base.id, elements };
}

/**
 * A design safe to open: numbers are numbers, every page has an element list, broken elements are
 * dropped and a design with no pages gets one blank page. Throws DamagedDesignError when it is not
 * a design at all.
 */
export function sanitizeDoc(raw: unknown): Doc {
  if (!isObj(raw) || typeof raw.id !== 'string') throw new DamagedDesignError();
  const w = num(raw.w, 210);
  const h = num(raw.h, 297);
  if (!(w > 0 && h > 0)) throw new DamagedDesignError();
  const pages = Array.isArray(raw.pages) ? raw.pages.map(cleanPage).filter((p): p is Page => p !== null) : [];
  return {
    ...(raw as unknown as Doc),
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : 'Untitled design',
    w,
    h,
    presetId: typeof raw.presetId === 'string' ? raw.presetId : 'custom',
    pages: pages.length ? pages : [newPage()],
    createdAt: num(raw.createdAt, Date.now()),
    updatedAt: num(raw.updatedAt, 0),
  };
}

/** Design ids are used in file names on the phone: only plain ids are accepted from links. */
export function isSafeDocId(id: string) {
  return /^[A-Za-z0-9_-]{1,80}$/.test(id);
}
