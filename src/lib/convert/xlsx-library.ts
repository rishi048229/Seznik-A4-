import { inIndia, isIndianFormat, numberFormatter } from './xlsx-format';
import { DEFAULT_STYLE, wrapText, type Cell, type CellStyle, type Range, type RichBook, type SheetModel } from './xlsx-model';

/**
 * Workbooks the spreadsheet library reads (.xls, .xlsb, .ods, CSV) → the sheet model. The free library gives the
 * values, number formats, sizes and merged cells of these files, and some fills, but not fonts, borders or pictures.
 */

type LibCell = { t?: string; v?: unknown; w?: string; z?: string | number; s?: { patternType?: string; fgColor?: { rgb?: string } } };
type LibSheet = {
  '!data'?: (LibCell | undefined)[][];
  '!merges'?: { s: { r: number; c: number }; e: { r: number; c: number } }[];
  '!cols'?: ({ wpx?: number; wch?: number; hidden?: boolean } | undefined)[];
  '!rows'?: ({ hpt?: number; hpx?: number; hidden?: boolean } | undefined)[];
  '!margins'?: { left?: number; right?: number; top?: number; bottom?: number };
};
export type LibBook = { SheetNames: string[]; Sheets: Record<string, unknown>; Workbook?: { Sheets?: { Hidden?: number }[]; WBProps?: { date1904?: boolean }; Names?: { Name: string; Ref: string; Sheet?: number }[] } };

const NUMBER = /^[-+(]?[₹$€£]?\s?[\d,]+(\.\d+)?%?\)?$/;

/** `kind`: CSV holds only text; in OpenDocument files the library's own finished text is right, its format codes are not. */
export function libraryBook(book: LibBook, ssf: unknown, kind: 'csv' | 'ods' | 'xls'): RichBook {
  const table = (ssf as { get_table: () => Record<number, string> }).get_table();
  const codeOf = (z: LibCell['z']) => (z === 14 || z === 'm/d/yy' ? 'dd-mm-yyyy' : z === 22 || z === 'm/d/yy h:mm' ? 'dd-mm-yyyy hh:mm' : typeof z === 'number' ? (table[z] ?? 'General') : (z ?? 'General'));
  const visible = book.SheetNames.filter((_, i) => !book.Workbook?.Sheets?.[i]?.Hidden);
  const names = visible.length ? visible : book.SheetNames;
  const data = (name: string) => (book.Sheets[name] as LibSheet | undefined)?.['!data'] ?? [];
  const indian = inIndia() || names.some((n) => data(n).some((row) => row?.some((c) => typeof c?.z === 'string' && isIndianFormat(c.z))));
  const format = numberFormatter(ssf, { date1904: !!book.Workbook?.WBProps?.date1904, indian });

  const sheets = names.map((name): SheetModel => {
    const ws = (book.Sheets[name] ?? {}) as LibSheet;
    const styles = new Map<string, CellStyle>();
    const styleOf = (c: LibCell) => {
      const rgb = c.s?.patternType && c.s.patternType !== 'none' ? c.s.fgColor?.rgb?.slice(-6) : undefined;
      const fill = rgb && /^[0-9a-f]{6}$/i.test(rgb) && !/^f{6}$/i.test(rgb) ? `#${rgb}` : undefined;
      let style = styles.get(fill ?? '');
      if (!style) styles.set(fill ?? '', (style = { ...DEFAULT_STYLE, fill }));
      return style;
    };
    let r2 = -1;
    let c2 = -1;
    let coloured = false;
    const rows = (ws['!data'] ?? []).map((row, r) => {
      const out: Cell[] = [];
      row?.forEach((c, i) => {
        if (!c) return;
        const cell = readCell(c, styleOf(c));
        if (cell.style.fill) coloured = true;
        else if (!cell.text) return;
        out[i] = cell;
        r2 = Math.max(r2, r);
        c2 = Math.max(c2, i);
      });
      return out.length ? out : undefined;
    });
    function readCell(c: LibCell, style: CellStyle): Cell {
      if (c.t === 'n' && typeof c.v === 'number') {
        const code = codeOf(c.z);
        const f = format.number(c.v, code);
        if (kind === 'ods' && c.w) return { text: c.w.trim(), style, kind: format.isDate(code) ? 'date' : 'number', num: c.v };
        const general = /^general$/i.test(code);
        return { text: f.text, left: f.left, style: f.color ? { ...style, color: f.color } : style, kind: !general && format.isDate(code) ? 'date' : 'number', num: c.v, general };
      }
      if (c.t === 'b') return { text: c.v ? 'TRUE' : 'FALSE', style, kind: 'center' };
      if (c.t === 'e') return { text: c.w ?? '', style, kind: 'center' };
      return { text: c.t === 'z' || c.v === undefined || c.v === null ? '' : String(c.v).replace(/\r\n?/g, '\n'), style, kind: 'text' };
    }
    if (kind === 'csv') {
      // Columns that are nearly all numbers line up on the right.
      for (let c = 0; c <= c2; c += 1) {
        const filled = rows.slice(1).map((row) => row?.[c]).filter((x): x is Cell => !!x?.text);
        const numbers = filled.filter((x) => NUMBER.test(x.text.trim()));
        if (filled.length && numbers.length / filled.length >= 0.8) for (const x of numbers) x.kind = 'number';
      }
    }
    const cols = ws['!cols'] ?? [];
    const merges = (ws['!merges'] ?? []).map((m): Range => ({ r1: m.s.r, c1: m.s.c, r2: m.e.r, c2: m.e.c }));
    for (const m of merges) if (rows[m.r1]?.[m.c1]?.text) c2 = Math.max(c2, Math.min(m.c2, m.c1 + 26));
    const autoWidth = !cols.some((c) => c?.wpx || c?.wch);
    if (autoWidth) wrapText(rows);
    const index = book.SheetNames.indexOf(name);
    const area = book.Workbook?.Names?.find((n) => /Print_Area$/.test(n.Name) && n.Sheet === index)?.Ref;
    return {
      name,
      rows,
      used: r2 < 0 ? null : { r1: 0, c1: 0, r2, c2 },
      colWidth: (c) => (cols[c]?.hidden ? 0 : (cols[c]?.wpx ?? (cols[c]?.wch ?? 8.43) * 7 + 5) * 0.75),
      rowHeight: (r) => (ws['!rows']?.[r]?.hidden ? 0 : (ws['!rows']?.[r]?.hpt ?? null)),
      defaultRowHeight: 15,
      blank: () => undefined,
      merges,
      drawings: [],
      plain: !coloured && !merges.length,
      autoWidth,
      showGrid: true,
      rtl: false,
      frozen: { rows: 0, cols: 0 },
      print: { areas: area ? printAreas(area) : [], scale: 1, fit: false, fitHeight: 0, rowBreaks: [], colBreaks: [], centered: false, grid: false },
    };
  });
  return { sheets, notes: [] };
}

function printAreas(ref: string): Range[] {
  const col = (s: string) => [...s].reduce((n, ch) => n * 26 + (ch.charCodeAt(0) & 31), 0) - 1;
  return [...ref.matchAll(/!\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)/g)].map((m) => ({ c1: col(m[1]), r1: Number(m[2]) - 1, c2: col(m[3]), r2: Number(m[4]) - 1 }));
}
