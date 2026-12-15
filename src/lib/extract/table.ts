import type { OcrResult } from 'thermal-printer';

type Cell = { text: string; x: number; y: number; w: number; h: number };

/**
 * Rebuilds rows and columns from where each line of text sits on the page:
 * lines whose vertical centres line up form a row, and column edges are the
 * left positions most rows share.
 */
export function ocrToRows(result: OcrResult): string[][] {
  const cells: Cell[] = [];
  for (const block of result.blocks) {
    for (const line of block.lines) {
      const [x, y, w, h] = line.box;
      if (line.text.trim()) cells.push({ text: line.text.trim(), x, y, w, h });
    }
  }
  if (cells.length === 0) return [];

  cells.sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2));
  const rows: Cell[][] = [];
  for (const cell of cells) {
    const centre = cell.y + cell.h / 2;
    const row = rows.find((items) => {
      const first = items[0];
      const rowCentre = first.y + first.h / 2;
      return Math.abs(rowCentre - centre) < Math.max(first.h, cell.h) * 0.55;
    });
    if (row) row.push(cell);
    else rows.push([cell]);
  }

  // Column starts: cluster every cell's left edge.
  const gap = result.width * 0.03;
  const starts: number[] = [];
  for (const x of cells.map((cell) => cell.x).sort((a, b) => a - b)) {
    if (starts.length === 0 || x - starts[starts.length - 1] > gap) starts.push(x);
  }
  const columnOf = (x: number) => {
    let best = 0;
    for (let i = 0; i < starts.length; i += 1) if (Math.abs(starts[i] - x) < Math.abs(starts[best] - x)) best = i;
    return best;
  };

  return rows.map((items) => {
    const out: string[] = Array.from({ length: starts.length }, () => '');
    for (const cell of items.sort((a, b) => a.x - b.x)) {
      const column = columnOf(cell.x);
      out[column] = out[column] ? `${out[column]} ${cell.text}` : cell.text;
    }
    return out;
  });
}

/** Drops columns that are empty in every row. */
export function compactRows(rows: string[][]): string[][] {
  if (rows.length === 0) return rows;
  const width = Math.max(...rows.map((row) => row.length));
  const keep = Array.from({ length: width }, (_, column) => rows.some((row) => (row[column] ?? '').trim() !== ''));
  return rows.map((row) => row.filter((_, column) => keep[column]));
}

export function rowsToCsv(rows: string[][]) {
  return rows
    .map((row) =>
      row
        .map((value) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value))
        .join(',')
    )
    .join('\n');
}
