import {
  CW,
  Ci,
  Ln,
  ML,
  MB,
  MR,
  PW,
  Pa,
  Rc,
  T,
  bool,
  emptyPage,
  fitText,
  heartPath,
  lines,
  n,
  num,
  oneOf,
  pageTitle,
  ri,
  rng,
  shuffle,
  starPoints,
  str,
  textWidth,
  type Rng,
  type Values,
  nameRow,
  poly,
  footerNote,
} from '@/lib/printables/sheet';

/**
 * Puzzles and games for the Kids corner: mazes, word searches, dot-to-dot, bingo, board games and
 * word games. A seed makes a puzzle repeatable; shuffling gives a new one.
 */

// ---------------------------------------------------------------------------
// Maze (recursive backtracker, so every maze has exactly one route)

type Maze = { cols: number; rows: number; walls: { n: boolean; e: boolean; s: boolean; w: boolean }[] };

function carve(cols: number, rows: number, r: Rng): Maze {
  const walls = Array.from({ length: cols * rows }, () => ({ n: true, e: true, s: true, w: true }));
  const seen = new Array<boolean>(cols * rows).fill(false);
  const stack = [0];
  seen[0] = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    const options: [number, 'n' | 'e' | 's' | 'w', 's' | 'w' | 'n' | 'e'][] = [];
    if (cy > 0 && !seen[cur - cols]) options.push([cur - cols, 'n', 's']);
    if (cx < cols - 1 && !seen[cur + 1]) options.push([cur + 1, 'e', 'w']);
    if (cy < rows - 1 && !seen[cur + cols]) options.push([cur + cols, 's', 'n']);
    if (cx > 0 && !seen[cur - 1]) options.push([cur - 1, 'w', 'e']);
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const [next, a, b] = oneOf(options, r);
    walls[cur][a] = false;
    walls[next][b] = false;
    seen[next] = true;
    stack.push(next);
  }
  return { cols, rows, walls };
}

function solve(maze: Maze): number[] {
  const { cols, rows, walls } = maze;
  const prev = new Array<number>(cols * rows).fill(-1);
  const queue = [0];
  prev[0] = 0;
  while (queue.length) {
    const cur = queue.shift() as number;
    if (cur === cols * rows - 1) break;
    const w = walls[cur];
    const nb: number[] = [];
    if (!w.n) nb.push(cur - cols);
    if (!w.e) nb.push(cur + 1);
    if (!w.s) nb.push(cur + cols);
    if (!w.w) nb.push(cur - 1);
    for (const x of nb) {
      if (prev[x] === -1) {
        prev[x] = cur;
        queue.push(x);
      }
    }
  }
  const path: number[] = [];
  for (let c = cols * rows - 1; c !== 0; c = prev[c]) path.push(c);
  path.push(0);
  return path.reverse();
}

const MAZE_SIZES: Record<string, [number, number]> = { easy: [9, 12], medium: [14, 19], hard: [19, 26], expert: [24, 32] };

export function mazeSheets(v: Values): string[] {
  const size = str(v, 'size', 'medium');
  const sheets = Math.round(num(v, 'sheets', 1, 1, 4));
  const [cols, rows] = MAZE_SIZES[size] ?? MAZE_SIZES.medium;
  const seed = num(v, 'seed', 1);
  const pages: string[] = [];
  const keys: string[] = [];
  const title = str(v, 'title', 'Find the way out!') || 'Find the way out!';
  for (let s = 0; s < sheets; s += 1) {
    const maze = carve(cols, rows, rng(seed + s * 7919));
    const t = pageTitle(title);
    const top = t.y + 8;
    const cell = Math.floor(Math.min(CW / cols, (MB - top - 6) / rows) * 10) / 10;
    const w = cell * cols;
    const x0 = (PW - w) / 2;
    const y0 = top;
    const sw = size === 'expert' ? 0.45 : 0.6;
    // Each wall is drawn once: top and left edges of the maze, then every cell's south and east wall.
    // The entrance (top of the first cell) and exit (bottom of the last cell) are left open.
    let d = '';
    maze.walls.forEach((wall, i) => {
      const x = x0 + (i % cols) * cell;
      const y = y0 + Math.floor(i / cols) * cell;
      if (i < cols && i !== 0) d += `M${n(x)} ${n(y)}H${n(x + cell)}`;
      if (i % cols === 0) d += `M${n(x)} ${n(y)}V${n(y + cell)}`;
      if (wall.s && i !== cols * rows - 1) d += `M${n(x)} ${n(y + cell)}H${n(x + cell)}`;
      if (wall.e) d += `M${n(x + cell)} ${n(y)}V${n(y + cell)}`;
    });
    let svg = t.svg + Pa(d, { sw });
    svg += T('START', x0 + cell / 2, y0 - 2, 3.4, { anchor: 'middle', weight: 800 });
    svg += T('FINISH', x0 + w - cell / 2, y0 + rows * cell + 5, 3.4, { anchor: 'middle', weight: 800 });
    pages.push(svg);
    if (bool(v, 'key', true)) {
      const path = solve(maze);
      const pts = path.map((c) => `${n(x0 + (c % cols) * cell + cell / 2)} ${n(y0 + Math.floor(c / cols) * cell + cell / 2)}`);
      const kt = pageTitle(`${title} · the way`);
      keys.push(kt.svg + Pa(d, { sw }) + Pa(`M${pts.join('L')}`, { sw: Math.max(1, cell * 0.14) }));
    }
  }
  return [...pages, ...keys];
}

// ---------------------------------------------------------------------------
// Word search

type Placed = { word: string; cells: [number, number][] };

const DIRS: Record<string, [number, number][]> = {
  easy: [[1, 0], [0, 1]],
  medium: [[1, 0], [0, 1], [1, 1], [1, -1]],
  hard: [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]],
};

export function cleanWord(word: string) {
  return word.toUpperCase().replace(/[^A-Z]/g, '');
}

export function wordSearchSheets(v: Values): string[] {
  const size = Math.round(num(v, 'grid', 12, 8, 18));
  const level = str(v, 'level', 'medium');
  const seed = num(v, 'seed', 1);
  const r = rng(seed);
  const words = Array.from(new Set(str(v, 'words', '').split(/[\n,;]+/).map(cleanWord).filter((w) => w.length >= 3 && w.length <= size)))
    .sort((a, b) => b.length - a.length)
    .slice(0, 24);
  if (words.length === 0) return [pageTitle('Word search').svg + emptyPage('Type some words (3+ letters, A to Z)')];
  const grid: string[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => ''));
  const placed: Placed[] = [];
  const dirs = DIRS[level] ?? DIRS.medium;
  for (const word of words) {
    for (let attempt = 0; attempt < 300; attempt += 1) {
      const [dx, dy] = oneOf(dirs, r);
      const x = ri(r, 0, size - 1);
      const y = ri(r, 0, size - 1);
      const ex = x + dx * (word.length - 1);
      const ey = y + dy * (word.length - 1);
      if (ex < 0 || ex >= size || ey < 0 || ey >= size) continue;
      let ok = true;
      for (let k = 0; k < word.length; k += 1) {
        const c = grid[y + dy * k][x + dx * k];
        if (c && c !== word[k]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      const cells: [number, number][] = [];
      for (let k = 0; k < word.length; k += 1) {
        grid[y + dy * k][x + dx * k] = word[k];
        cells.push([x + dx * k, y + dy * k]);
      }
      placed.push({ word, cells });
      break;
    }
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (!grid[y][x]) grid[y][x] = letters[Math.floor(r() * 26)];

  const title = str(v, 'title', 'Word search') || 'Word search';
  const draw = (key: boolean) => {
    const t = pageTitle(key ? `${title} · answers` : title);
    let svg = t.svg;
    const cell = Math.min(CW / size, 11);
    const gw = cell * size;
    const x0 = (PW - gw) / 2;
    const y0 = t.y + 2;
    svg += Rc(x0, y0, gw, gw, { sw: 0.7 });
    const inKey = new Set<string>();
    if (key) placed.forEach((p) => p.cells.forEach(([x, y]) => inKey.add(`${x},${y}`)));
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const hit = inKey.has(`${x},${y}`);
        if (hit) svg += Rc(x0 + x * cell + 0.5, y0 + y * cell + 0.5, cell - 1, cell - 1, { sw: 0.8, r: cell * 0.3 });
        svg += T(grid[y][x], x0 + x * cell + cell / 2, y0 + y * cell + cell / 2 + cell * 0.18, cell * 0.55, { anchor: 'middle', weight: hit ? 900 : 700 });
      }
    }
    const listTop = y0 + gw + 9;
    svg += T('Find these words:', ML, listTop, 4.2, { weight: 800 });
    const cols = 4;
    const colW = CW / cols;
    const fit = Math.max(1, Math.floor((MB - listTop - 4) / 6.5));
    placed.forEach((p, i) => {
      const col = Math.floor(i / fit);
      const row = i % fit;
      if (col >= cols) return;
      const x = ML + col * colW;
      const y = listTop + 7 + row * 6.5;
      svg += Rc(x, y - 3.4, 3.6, 3.6, { sw: 0.35, r: 0.5 });
      svg += T(p.word, x + 6, y, 4);
    });
    return svg;
  };
  const pages = [draw(false)];
  if (bool(v, 'key', true)) pages.push(draw(true));
  return pages;
}

// ---------------------------------------------------------------------------
// Dot to dot

type Pt = [number, number];

const SHAPES: Record<string, Pt[]> = {
  house: [[50, 4], [96, 46], [80, 46], [80, 96], [58, 96], [58, 66], [42, 66], [42, 96], [20, 96], [20, 46], [4, 46]],
  fish: [[4, 50], [22, 34], [45, 26], [68, 32], [82, 46], [96, 26], [96, 74], [82, 54], [68, 68], [45, 74], [22, 66]],
  rocket: [[50, 3], [62, 20], [66, 48], [66, 72], [82, 92], [66, 88], [60, 98], [40, 98], [34, 88], [18, 92], [34, 72], [34, 48], [38, 20]],
  tree: [[50, 3], [72, 30], [60, 30], [84, 58], [64, 58], [92, 86], [56, 86], [56, 98], [44, 98], [44, 86], [8, 86], [36, 58], [16, 58], [40, 30], [28, 30]],
  boat: [[50, 4], [50, 58], [88, 58], [50, 4], [46, 8], [46, 58], [12, 58], [46, 8], [4, 64], [20, 90], [80, 90], [96, 64], [4, 64]],
  cat: [[18, 4], [34, 28], [66, 28], [82, 4], [92, 40], [86, 70], [70, 90], [50, 96], [30, 90], [14, 70], [8, 40]],
};

export const DOT_SHAPES = ['star', 'heart', 'house', 'fish', 'rocket', 'tree', 'cat'] as const;

function subdivide(points: Pt[], count: number): Pt[] {
  const pts = points.map((p) => [...p] as Pt);
  // Add dots along the longest edges until there are enough, so corners always stay dots.
  while (pts.length < count) {
    let best = 0;
    let len = 0;
    for (let i = 0; i < pts.length; i += 1) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const l = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (l > len) {
        len = l;
        best = i;
      }
    }
    const a = pts[best];
    const b = pts[(best + 1) % pts.length];
    pts.splice(best + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  return pts;
}

/** Points at equal distances along a closed curve, so dots never bunch up at its corners. */
function evenDots(curve: Pt[], count: number): Pt[] {
  const at = [0];
  for (let i = 1; i < curve.length; i += 1) at.push(at[i - 1] + Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]));
  const total = at[at.length - 1];
  return Array.from({ length: count }, (_, k) => curve[Math.max(0, at.findIndex((d) => d >= (k * total) / count))]);
}

function shapePoints(shape: string, count: number): Pt[] {
  if (shape === 'star') return subdivide(starPoints(50, 54, 48, 0.42, 5).map(([x, y]) => [x, y] as Pt), count);
  if (shape === 'heart') {
    const curve = Array.from({ length: 721 }, (_, i): Pt => {
      const t = (i / 720) * Math.PI * 2;
      return [50 + 3 * 16 * Math.pow(Math.sin(t), 3) * 0.95, 46 - 3 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.95];
    });
    return evenDots(curve, count);
  }
  return subdivide(SHAPES[shape] ?? SHAPES.house, count);
}

export function dotToDotSheets(v: Values): string[] {
  const shape = str(v, 'shape', 'star');
  const count = Math.round(num(v, 'dots', 30, 10, 80));
  const list = shape === 'all' ? [...DOT_SHAPES] : [shape];
  return list.map((s) => {
    const pts = shapePoints(s, count);
    const t = pageTitle(`Join the dots · 1 to ${pts.length}`, 'Start at 1 and draw a line to 2, then 3 … then colour it in!');
    const size = Math.min(CW, MB - t.y - 10);
    const x0 = (PW - size) / 2;
    const y0 = t.y + 4;
    const sc = size / 100;
    let svg = t.svg;
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const labelSize = pts.length > 50 ? 2.8 : 3.6;
    pts.forEach(([px, py], i) => {
      const X = x0 + px * sc;
      const Y = y0 + py * sc;
      svg += Ci(X, Y, 0.95, { fill: '#000', sw: 0 });
      const dx = px - cx;
      const dy = py - cy;
      const d = Math.hypot(dx, dy) || 1;
      const off = 3.3;
      svg += T(String(i + 1), X + (dx / d) * off, Y + (dy / d) * off + labelSize * 0.35, labelSize, { anchor: 'middle', weight: 700 });
    });
    return svg;
  });
}

// ---------------------------------------------------------------------------
// Bingo

export function bingoSheets(v: Values): string[] {
  const mode = str(v, 'mode', 'numbers');
  const sizeN = Math.round(num(v, 'size', 5, 3, 5));
  const pagesN = Math.round(num(v, 'pages', 1, 1, 6));
  const r = rng(num(v, 'seed', 1));
  const words = lines(str(v, 'words', '')).flatMap((l) => l.split(/[,;]/)).map((w) => w.trim()).filter(Boolean);
  const title = str(v, 'title', 'BINGO') || 'BINGO';
  const cellsNeeded = sizeN * sizeN - (sizeN % 2 === 1 ? 1 : 0);
  if (mode === 'words' && words.length < cellsNeeded) {
    return [pageTitle(title).svg + emptyPage(`Add at least ${cellsNeeded} words, one per line`)];
  }
  const perPage = 4;
  const cw = CW / 2;
  const ch = (MB - 14) / 2;
  const pages: string[] = [];
  for (let p = 0; p < pagesN; p += 1) {
    let svg = '';
    for (let c = 0; c < perPage; c += 1) {
      const x = ML + (c % 2) * cw + 2;
      const y = 14 + Math.floor(c / 2) * ch;
      const w = cw - 4;
      const g = Math.min(w / sizeN, (ch - 26) / sizeN);
      const gw = g * sizeN;
      const gx = x + (w - gw) / 2;
      svg += fitText(title, x + w / 2, y + 9, w - 4, 9, { anchor: 'middle', weight: 900, minSize: 3 });
      const gy = y + 14;
      let pool: (string | number)[];
      if (mode === 'words') pool = shuffle(words, r).slice(0, cellsNeeded);
      else pool = [];
      const cols: (string | number)[][] = [];
      if (mode === 'numbers') {
        const span = sizeN === 5 ? 15 : sizeN === 4 ? 12 : 9;
        for (let col = 0; col < sizeN; col += 1) {
          const nums = shuffle(Array.from({ length: span }, (_, k) => col * span + k + 1), r).slice(0, sizeN);
          cols.push(nums);
        }
      }
      for (let row = 0; row < sizeN; row += 1) {
        for (let col = 0; col < sizeN; col += 1) {
          const X = gx + col * g;
          const Y = gy + row * g;
          svg += Rc(X, Y, g, g, { sw: 0.5 });
          const free = sizeN % 2 === 1 && row === (sizeN - 1) / 2 && col === (sizeN - 1) / 2;
          if (free) {
            svg += Rc(X + 0.8, Y + 0.8, g - 1.6, g - 1.6, { fill: '#000', sw: 0 });
            svg += T('FREE', X + g / 2, Y + g / 2 + 1.4, Math.min(4.6, g * 0.3), { anchor: 'middle', weight: 900, fill: '#fff' });
            continue;
          }
          let label: string;
          if (mode === 'numbers') label = String(cols[col][row]);
          else {
            const idx = row * sizeN + col - (sizeN % 2 === 1 && row * sizeN + col > (sizeN * sizeN - 1) / 2 ? 1 : 0);
            label = String(pool[idx] ?? '');
          }
          const lines2 = mode === 'words' ? wrapWords(label, g - 2, Math.min(4, g * 0.3)) : [label];
          const fs = mode === 'numbers' ? Math.min(8, g * 0.46) : Math.min(4, g * 0.3);
          lines2.forEach((ln, k) => {
            svg += T(ln, X + g / 2, Y + g / 2 + fs * 0.35 + (k - (lines2.length - 1) / 2) * fs * 1.15, fs, { anchor: 'middle', weight: 700 });
          });
        }
      }
    }
    svg += Ln(ML, 14 + ch - 3, MR, 14 + ch - 3, 0.3, '2 2') + Ln(ML + cw, 14, ML + cw, MB, 0.3, '2 2');
    pages.push(svg);
  }
  if (mode === 'numbers' && bool(v, 'caller', true)) {
    const t = pageTitle('Bingo caller sheet', 'Tick each number as you call it');
    let svg = t.svg;
    const letters = ['B', 'I', 'N', 'G', 'O'];
    const span = sizeN === 5 ? 15 : sizeN === 4 ? 12 : 9;
    const colW = CW / sizeN;
    for (let col = 0; col < sizeN; col += 1) {
      svg += T(letters[col % 5], ML + col * colW + colW / 2, t.y + 9, 9, { anchor: 'middle', weight: 900 });
      for (let k = 0; k < span; k += 1) {
        const X = ML + col * colW + colW / 2 - 8;
        const Y = t.y + 18 + k * 14;
        svg += Ci(X + 8, Y + 4, 5.4, { sw: 0.4 });
        svg += T(String(col * span + k + 1), X + 8, Y + 5.8, 5, { anchor: 'middle', weight: 700 });
      }
    }
    pages.push(svg);
  }
  return pages;
}

function wrapWords(text: string, maxW: number, size: number): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (textWidth(next, size, true) > maxW && line) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line) out.push(line);
  return out.slice(0, 3).map((l) => (textWidth(l, size, true) > maxW ? `${l.slice(0, Math.max(2, Math.floor(maxW / (size * 0.58))))}…` : l));
}

// ---------------------------------------------------------------------------
// Board games

function snakesAndLadders(r: Rng, count: number) {
  // Returns [from, to] pairs. Ladders go up, snakes go down, no square used twice.
  const used = new Set<number>([1, 100]);
  const pairs: { ladder: boolean; a: number; b: number }[] = [];
  const pick = (ladder: boolean) => {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const lo = ri(r, 2, 88);
      const hi = lo + ri(r, 12, 40);
      if (hi > 99 || Math.floor((lo - 1) / 10) === Math.floor((hi - 1) / 10)) continue;
      if (used.has(lo) || used.has(hi)) continue;
      used.add(lo);
      used.add(hi);
      pairs.push({ ladder, a: ladder ? lo : hi, b: ladder ? hi : lo });
      return;
    }
  };
  for (let i = 0; i < count; i += 1) {
    pick(true);
    pick(false);
  }
  return pairs;
}

export function boardGameSheets(v: Values): string[] {
  const game = str(v, 'game', 'tictactoe');
  const r = rng(num(v, 'seed', 1));
  if (game === 'tictactoe') {
    const t = pageTitle('Tic-tac-toe', 'Two players: X and O. Three in a row wins!');
    let svg = t.svg;
    const cols = 3;
    const rows = 4;
    const cw = CW / cols;
    const ch = (MB - t.y) / rows;
    for (let i = 0; i < cols * rows; i += 1) {
      const s = Math.min(cw, ch) - 10;
      const x = ML + (i % cols) * cw + (cw - s) / 2;
      const y = t.y + Math.floor(i / cols) * ch + (ch - s) / 2;
      svg += Ln(x + s / 3, y, x + s / 3, y + s, 1) + Ln(x + (2 * s) / 3, y, x + (2 * s) / 3, y + s, 1);
      svg += Ln(x, y + s / 3, x + s, y + s / 3, 1) + Ln(x, y + (2 * s) / 3, x + s, y + (2 * s) / 3, 1);
    }
    return [svg];
  }
  if (game === 'dots') {
    const t = pageTitle('Dots and boxes', 'Take turns to join two dots. Close a box to claim it and write your letter inside.');
    let svg = t.svg;
    const grid = 6;
    const cw = CW / 2;
    const ch = (MB - t.y) / 2;
    for (let g = 0; g < 4; g += 1) {
      const s = Math.min(cw, ch) - 12;
      const gap = s / (grid - 1);
      const x = ML + (g % 2) * cw + (cw - s) / 2;
      const y = t.y + Math.floor(g / 2) * ch + (ch - s) / 2;
      for (let a = 0; a < grid; a += 1) for (let b = 0; b < grid; b += 1) svg += Ci(x + a * gap, y + b * gap, 1.1, { fill: '#000', sw: 0 });
    }
    return [svg];
  }
  if (game === 'battleship') {
    const t = pageTitle('Sea battle', 'Hide your ships in the top grid. Mark your shots in the bottom grid.');
    let svg = t.svg;
    const size = 10;
    const cell = Math.min(CW / (size + 1), (MB - t.y - 24) / (2 * (size + 1)));
    ['My ships', 'My shots'].forEach((label, g) => {
      const x0 = (PW - cell * (size + 1)) / 2;
      const y0 = t.y + 4 + g * (cell * (size + 1) + 12);
      svg += T(label, x0, y0 - 1, 4, { weight: 800 });
      for (let a = 0; a <= size; a += 1) {
        for (let b = 0; b <= size; b += 1) {
          const x = x0 + a * cell;
          const y = y0 + 2 + b * cell;
          if (a === 0 && b === 0) continue;
          if (a === 0 || b === 0) {
            svg += T(a === 0 ? String(b) : 'ABCDEFGHIJ'[a - 1], x + cell / 2, y + cell * 0.68, cell * 0.5, { anchor: 'middle', weight: 800 });
          } else svg += Rc(x, y, cell, cell, { sw: 0.4 });
        }
      }
    });
    svg += footerNote('Ships: 1×5, 1×4, 2×3, 1×2 squares. Call a square like “B7”.');
    return [svg];
  }
  // Snakes and ladders
  const t = pageTitle('Snakes and ladders', 'Roll a dice. Ladders take you up, snakes slide you down. First to 100 wins!');
  const cell = Math.min(CW / 10, (MB - t.y - 8) / 10);
  const x0 = (PW - cell * 10) / 2;
  const y0 = t.y + 3;
  let svg = t.svg;
  const centre = (sq: number): Pt => {
    const row = Math.floor((sq - 1) / 10);
    const colRaw = (sq - 1) % 10;
    const col = row % 2 === 0 ? colRaw : 9 - colRaw;
    return [x0 + col * cell + cell / 2, y0 + (9 - row) * cell + cell / 2];
  };
  for (let sq = 1; sq <= 100; sq += 1) {
    const [cx, cy] = centre(sq);
    const hit = sq === 100 || sq === 1;
    svg += Rc(cx - cell / 2, cy - cell / 2, cell, cell, { sw: 0.45, fill: hit ? '#000' : 'none' });
    svg += T(String(sq), cx - cell / 2 + 1.2, cy - cell / 2 + 3.6, 3.2, { weight: 700, fill: hit ? '#fff' : '#000' });
  }
  const board = snakesAndLadders(r, 5);
  for (const p of board) {
    const [ax, ay] = centre(p.a);
    const [bx, by] = centre(p.b);
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    if (p.ladder) {
      const off = cell * 0.13;
      svg += Ln(ax + nx * off, ay + ny * off, bx + nx * off, by + ny * off, 0.9) + Ln(ax - nx * off, ay - ny * off, bx - nx * off, by - ny * off, 0.9);
      const rungs = Math.max(2, Math.floor(len / (cell * 0.45)));
      for (let k = 1; k < rungs; k += 1) {
        const f = k / rungs;
        svg += Ln(ax + dx * f + nx * off, ay + dy * f + ny * off, ax + dx * f - nx * off, ay + dy * f - ny * off, 0.6);
      }
    } else {
      // Snake: head at a (the higher square), tail at b, wavy body.
      const waves = Math.max(2, Math.round(len / (cell * 1.4)));
      let d = `M${n(ax)} ${n(ay)}`;
      for (let k = 1; k <= waves * 2; k += 1) {
        const f = k / (waves * 2);
        const sign = k % 2 === 0 ? -1 : 1;
        const mx = ax + dx * (f - 0.5 / (waves * 2)) + nx * cell * 0.34 * sign;
        const my = ay + dy * (f - 0.5 / (waves * 2)) + ny * cell * 0.34 * sign;
        d += `Q${n(mx)} ${n(my)} ${n(ax + dx * f)} ${n(ay + dy * f)}`;
      }
      svg += Pa(d, { sw: 1.6 });
      svg += Ci(ax, ay, 1.9, { fill: '#000', sw: 0 });
      svg += Ci(ax - nx * 0.5, ay - ny * 0.5, 0.5, { fill: '#fff', sw: 0 });
    }
  }
  return [svg];
}

// ---------------------------------------------------------------------------
// Word games: scramble, missing letters, copy and write practice

export function wordGameSheets(v: Values): string[] {
  const mode = str(v, 'mode', 'scramble');
  const r = rng(num(v, 'seed', 1));
  const words = lines(str(v, 'words', '')).flatMap((l) => l.split(/[,;]/)).map((w) => w.trim().slice(0, 14)).filter(Boolean).slice(0, 80);
  const titles: Record<string, string> = {
    scramble: 'Unscramble the words',
    missing: 'Fill in the missing letters',
    copy: 'Trace the word, then write it',
    write: 'Look, cover, write, check',
  };
  if (words.length === 0) return [pageTitle(titles[mode] ?? 'Word game').svg + emptyPage('Type some words, one per line')];
  const rowH = mode === 'write' ? 17 : mode === 'copy' ? 15 : 14;
  const first = pageTitle(titles[mode] ?? 'Word game');
  const top = first.y + (bool(v, 'name', true) ? 9 : 1);
  const perPage = Math.max(1, Math.floor((MB - top) / rowH));
  const pages: string[] = [];
  const key: string[] = [];
  for (let s = 0; s < words.length; s += perPage) {
    const t = pageTitle(titles[mode] ?? 'Word game');
    let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
    words.slice(s, s + perPage).forEach((word, i) => {
      const y = top + i * rowH + 8;
      svg += T(`${s + i + 1}.`, ML, y, 3.6, { weight: 700 });
      if (mode === 'scramble') {
        const letters = word.replace(/\s+/g, '').split('');
        let sc = letters.length > 1 ? shuffle(letters, r) : letters;
        if (letters.length > 2) for (let g = 0; g < 8 && sc.join('') === letters.join(''); g += 1) sc = shuffle(letters, r);
        svg += T(sc.join(' ').toUpperCase(), ML + 10, y, 6.2, { weight: 800, spacing: 1 });
        svg += Ln(ML + 92, y + 0.8, MR, y + 0.8, 0.4);
        key.push(`${s + i + 1}. ${word}`);
      } else if (mode === 'missing') {
        const chars = [...word];
        const idx = chars.map((_, k) => k).filter((k) => chars[k] !== ' ');
        const hide = new Set(shuffle(idx, r).slice(0, Math.max(1, Math.round(idx.length * 0.45))));
        const bw = Math.min(9, (CW - 12) / chars.length);
        chars.forEach((ch, k) => {
          if (ch === ' ') return;
          const x = ML + 10 + k * (bw + 0.8);
          svg += Rc(x, y - 6.6, bw, 8.6, { sw: 0.4, r: 1 });
          if (!hide.has(k)) svg += T(ch.toUpperCase(), x + bw / 2, y, Math.min(6, bw * 0.7), { anchor: 'middle', weight: 800 });
        });
        key.push(`${s + i + 1}. ${word}`);
      } else if (mode === 'copy') {
        svg += T(word, ML + 10, y, 7.5, { weight: 800, fill: 'none', stroke: 0.35, dash: '0.6 0.8' });
        if (ML + 10 + textWidth(word, 7.5, true) * 2 + 8 < MR) svg += T(word, ML + 10 + textWidth(word, 7.5, true) + 8, y, 7.5, { weight: 800, fill: 'none', stroke: 0.35, dash: '0.6 0.8' });
        svg += Ln(ML + 10, y + 5, MR, y + 5, 0.35) + Ln(ML + 10, y + 1.2, MR, y + 1.2, 0.2, '1 2');
      } else {
        svg += T(word, ML + 10, y, 6.5, { weight: 800 });
        for (let k = 0; k < 3; k += 1) svg += Ln(ML + 55 + k * 41, y + 0.8, ML + 55 + k * 41 + 36, y + 0.8, 0.4);
      }
    });
    pages.push(svg);
  }
  if ((mode === 'scramble' || mode === 'missing') && bool(v, 'key', true)) {
    const k = pageTitle('Answers');
    let ks = k.svg;
    key.forEach((line, i) => {
      ks += T(line, ML + (i % 3) * (CW / 3), k.y + 6 + Math.floor(i / 3) * 8, 4.4, { weight: 600 });
    });
    pages.push(ks);
  }
  return pages;
}

export { fitText, heartPath, poly, MR };
