/** Reads the part strings of glyphs.ts (format described there). Shared by the phone app and the website. */

export type GlyphKind = 'line' | 'accent' | 'fill' | 'body' | 'ink' | 'red' | 'redFill' | 'faint';
export type GlyphRun = 'spin' | 'pulse' | 'feed';
export type GlyphPlace = { x: number; y: number; turn: number; sx: number; sy: number };

export type GlyphPart = {
  kind: GlyphKind;
  d: string;
  /** States the part shows in; undefined = always. */
  shows?: string[];
  /** Where it sits per state ("*" = every state). */
  places?: Record<string, GlyphPlace>;
  origin: [number, number];
  run?: GlyphRun;
  /** States in which `run` plays; undefined = always. */
  runsIn?: string[];
};

export type ParsedGlyph = { parts: GlyphPart[]; initial?: string; states: string[] };

export const REST: GlyphPlace = { x: 0, y: 0, turn: 0, sx: 1, sy: 1 };

const KINDS: Record<string, GlyphKind> = { a: 'accent', f: 'fill', b: 'body', i: 'ink', r: 'red', q: 'redFill', t: 'faint' };
const PART = /^([afbirqt]?)(?:\[([^\]]*)\])?(?:\{([^}]*)\})?(?:~(\w+)(?:\[([^\]]*)\])?)?(?:\(([^)]*)\))?:(.*)$/;

const n = (value: number) => Math.round(value * 1000) / 1000;

export function shapePath(shape: string): string {
  if (shape[0] === 'O') {
    const [cx, cy, r] = shape.slice(1).split(' ').map(Number);
    return `M${n(cx - r)} ${cy}a${r} ${r} 0 1 1 ${n(2 * r)} 0a${r} ${r} 0 1 1 ${n(-2 * r)} 0z`;
  }
  if (shape[0] === 'R') {
    const [x, y, w, h, r] = shape.slice(1).split(' ').map(Number);
    const a = `a${r} ${r} 0 0 1`;
    return `M${n(x + r)} ${y}h${n(w - 2 * r)}${a} ${r} ${r}v${n(h - 2 * r)}${a} ${-r} ${r}h${n(2 * r - w)}${a} ${-r} ${-r}v${n(2 * r - h)}${a} ${r} ${-r}z`;
  }
  return shape;
}

function placesOf(source: string): Record<string, GlyphPlace> {
  const out: Record<string, GlyphPlace> = {};
  for (const entry of source.split(';')) {
    const [state, values] = entry.split(':');
    const [x = 0, y = 0, turn = 0, sx = 1, sy = sx] = values.split(' ').map(Number);
    out[state] = { x, y, turn, sx, sy };
  }
  return out;
}

const cache = new Map<string, ParsedGlyph>();

export function parseGlyph(source: string): ParsedGlyph {
  const known = cache.get(source);
  if (known) return known;
  const out: ParsedGlyph = { parts: [], states: [] };
  const seen = new Set<string>();
  for (const chunk of source.split('|')) {
    if (chunk[0] === '=') {
      out.initial = chunk.slice(1);
      seen.add(out.initial);
      continue;
    }
    const match = PART.exec(chunk);
    const [, kind = '', shows, places, run, runsIn, origin, shapes = chunk] = match ?? [];
    const part: GlyphPart = {
      kind: KINDS[kind] ?? 'line',
      d: shapes.split(';').map(shapePath).join(''),
      shows: shows?.split(' '),
      places: places ? placesOf(places) : undefined,
      origin: origin ? (origin.split(' ').map(Number) as [number, number]) : [12, 12],
      run: run as GlyphRun | undefined,
      runsIn: runsIn?.split(' '),
    };
    for (const state of [...(part.shows ?? []), ...(part.runsIn ?? []), ...Object.keys(part.places ?? {})]) if (state !== '*') seen.add(state);
    out.parts.push(part);
  }
  out.states = [...seen];
  cache.set(source, out);
  return out;
}

/** The state to draw: the one asked for when the glyph has it, else `on` when active, else its first one. */
export function glyphState(glyph: ParsedGlyph, state: string | undefined, active: boolean | undefined): string | undefined {
  if (state !== undefined && glyph.states.includes(state)) return state;
  if (active && glyph.states.includes('on')) return 'on';
  return glyph.initial;
}

export const partShows = (part: GlyphPart, state: string | undefined) => !part.shows || (state !== undefined && part.shows.includes(state));
export const partRuns = (part: GlyphPart, state: string | undefined) => Boolean(part.run) && (!part.runsIn || (state !== undefined && part.runsIn.includes(state)));
export const partPlace = (part: GlyphPart, state: string | undefined): GlyphPlace => part.places?.[state ?? ''] ?? part.places?.['*'] ?? REST;

const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/** Longest subpath, rounded up. Only used as a dash long enough to hide or draw the whole line. */
export function pathReach(d: string): number {
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let length = 0;
  let longest = 0;
  for (const [, letter, tail] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const upper = letter.toUpperCase();
    const relative = letter !== upper;
    // Arc flags may be glued to the next number ("0 0 1-2"), which this pattern also splits.
    const values = (tail.match(/-?(?:\d+\.\d+|\.\d+|\d+)/g) ?? []).map(Number);
    const size = ARGS[upper] ?? 0;
    for (let i = 0; i === 0 || (size > 0 && i + size <= values.length); i += size || 1) {
      const px = x;
      const py = y;
      if (upper === 'Z') {
        x = sx;
        y = sy;
      } else if (upper === 'H') x = values[i] + (relative ? px : 0);
      else if (upper === 'V') y = values[i] + (relative ? py : 0);
      else {
        x = values[i + size - 2] + (relative ? px : 0);
        y = values[i + size - 1] + (relative ? py : 0);
      }
      if (upper === 'M' && i === 0) {
        sx = x;
        sy = y;
        length = 0;
        continue;
      }
      const chord = Math.hypot(x - px, y - py);
      // Curves are longer than their chord; an arc's length follows from its radius and angle.
      if (upper === 'A') {
        const turn = 2 * Math.asin(Math.min(1, chord / (2 * values[i])));
        length += values[i] * (values[i + 3] ? 2 * Math.PI - turn : turn);
      }
      else length += upper === 'C' || upper === 'S' || upper === 'Q' ? chord * 1.4 : chord;
      longest = Math.max(longest, length);
    }
  }
  return Math.ceil(longest) + 2;
}
