/** A spreadsheet as the page maker (xlsx-html.ts) needs it, whatever file it came from. Sizes are points. */

export type Sides = { l?: string; r?: string; t?: string; b?: string };
export type CellStyle = {
  font: string;
  size: number;
  b?: boolean;
  i?: boolean;
  u?: string;
  strike?: boolean;
  va?: 'super' | 'sub';
  color?: string;
  /** CSS colour or gradient. */
  fill?: string;
  /** CSS borders, such as "0.75pt solid #000000". */
  border: Sides;
  h?: string;
  v?: string;
  wrap?: boolean;
  shrink?: boolean;
  indent?: number;
  rot?: number;
};
export type TextRun = { text: string; style?: CellStyle };
export type Cell = {
  text: string;
  /** Accounting formats keep the currency sign at the left edge. */
  left?: string;
  style: CellStyle;
  kind: 'text' | 'number' | 'date' | 'center';
  /** The number behind the text, and whether it is shown in the General format (which fits itself to the column). */
  num?: number;
  general?: boolean;
  runs?: TextRun[];
  /** A picture placed in the cell. */
  image?: string;
  /** Data bar: colour and how much of the cell it fills, 0–1. */
  bar?: { color: string; part: number };
};
export type Range = { r1: number; c1: number; r2: number; c2: number };
/** Something drawn over the cells. `html` gets the scale and returns a box of w × h (scaled). */
export type Drawing = { row: number; col: number; dx: number; dy: number; w: number; h: number; html: (k: number) => string };

export type SheetModel = {
  name: string;
  /** 0-based; rows and cells may be missing. */
  rows: (Cell[] | undefined)[];
  /** Everything with content, a look, or a picture on it. null: empty. */
  used: Range | null;
  colWidth: (c: number) => number;
  /** null: the row has no height of its own (it follows its text). 0: hidden. */
  rowHeight: (r: number) => number | null;
  defaultRowHeight: number;
  /** The look of cells that are not in the file (whole rows or columns with a colour). */
  blank: (r: number, c: number) => CellStyle | undefined;
  merges: Range[];
  drawings: Drawing[];
  /** No formatting at all, as in exported data: gets a tidy look of its own. */
  plain: boolean;
  /** Widths come from the text, not from the file. */
  autoWidth: boolean;
  showGrid: boolean;
  rtl: boolean;
  frozen: { rows: number; cols: number };
  /** A table or filter range: its first row is the heading. */
  headRow?: number;
  print: {
    areas: Range[];
    titleRows?: [number, number];
    titleCols?: [number, number];
    orientation?: 'portrait' | 'landscape';
    scale: number;
    fit: boolean;
    fitHeight: number;
    rowBreaks: number[];
    colBreaks: number[];
    centered: boolean;
    grid: boolean;
    /** mm: top, right, bottom, left. */
    margins?: [number, number, number, number];
  };
};

export type RichBook = { sheets: SheetModel[]; notes: string[] };

export const DEFAULT_STYLE: CellStyle = { font: 'Calibri', size: 11, border: {} };

/** Sheets whose columns are sized from their text: anything longer wraps. */
export function wrapText(rows: SheetModel['rows']) {
  const wrapped = new Map<CellStyle, CellStyle>();
  for (const row of rows) {
    row?.forEach((cell) => {
      let style = wrapped.get(cell.style);
      if (!style) wrapped.set(cell.style, (style = { ...cell.style, wrap: cell.kind === 'text' || cell.style.wrap, v: cell.style.v ?? 'top' }));
      cell.style = style;
    });
  }
}
