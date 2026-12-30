import type { CellStyle, Range, Sides } from './xlsx-model';
import { descendants, parseXml, type XmlElement } from './xml';
import { dirOf, resolvePath, type ZipFiles } from './zip';

/** Small pieces shared by the Excel readers (xlsx.ts, xlsx-rules.ts, xlsx-drawing.ts). */

export function columnIndex(letters: string) {
  let n = 0;
  for (let i = 0; i < letters.length; i += 1) n = n * 26 + (letters.charCodeAt(i) & 31);
  return n - 1;
}

/** "A1:C5", "$A$1", "$A:$C", "$1:$2" → 0-based range. */
export function parseRange(ref: string): Range | null {
  const m = /^\$?([A-Z]{1,3})?\$?(\d+)?(?::\$?([A-Z]{1,3})?\$?(\d+)?)?$/i.exec(ref.trim());
  if (!m || (!m[1] && !m[2])) return null;
  const two = ref.includes(':');
  const c1 = m[1] ? columnIndex(m[1]) : 0;
  const r1 = m[2] ? Number(m[2]) - 1 : 0;
  return { r1, c1, r2: m[4] ? Number(m[4]) - 1 : m[2] && !two ? r1 : 1048575, c2: m[3] ? columnIndex(m[3]) : m[1] && !two ? c1 : 16383 };
}

/** Excel's tint: negative darkens, positive moves towards white (close to its HLS rule for the colours in use). */
export function tint(hex: string, t: number) {
  const n = parseInt(hex, 16);
  return [16, 8, 0]
    .map((s) => {
      const c = (n >> s) & 255;
      return Math.round(t < 0 ? c * (1 + t) : c + (255 - c) * t).toString(16).padStart(2, '0');
    })
    .join('');
}

export type ColorReader = (el: XmlElement | undefined) => string | undefined;

export type PartStyle = Omit<Partial<CellStyle>, 'border'> & { border?: Sides };

export type Rels = Record<string, { target: string; type: string; external: boolean }>;

export async function readRels(files: ZipFiles, part: string): Promise<Rels> {
  const dir = dirOf(part);
  const text = await files.text(`${dir}${dir ? '/' : ''}_rels/${part.split('/').pop()}.rels`);
  const rels: Rels = {};
  if (text) {
    for (const r of descendants(parseXml(text), 'Relationship')) {
      const external = r.attrs.TargetMode === 'External';
      rels[r.attrs.Id ?? ''] = { external, target: external ? (r.attrs.Target ?? '') : resolvePath(dir, r.attrs.Target ?? ''), type: (r.attrs.Type ?? '').split('/').pop() ?? '' };
    }
  }
  return rels;
}
