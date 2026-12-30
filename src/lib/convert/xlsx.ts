import { attr, child, children, decodeEntities, descendants, elements, local, parseXml, path, textOf, type XmlElement } from './xml';
import { readDrawings, richValueImages, type DrawingContext } from './xlsx-drawing';
import { inIndia, isIndianFormat, numberFormatter, textWidth, type NumberFormatter } from './xlsx-format';
import { columnIndex, parseRange, readRels, tint, type ColorReader, type PartStyle } from './xlsx-parts';
import { DEFAULT_STYLE, wrapText, type Cell, type CellStyle, type Range, type RichBook, type SheetModel, type Sides, type TextRun } from './xlsx-model';
import { applyConditional, applyTables } from './xlsx-rules';
import { openZip, type ZipFiles } from './zip';

/**
 * Excel .xlsx/.xlsm → the sheet model (xlsx-model.ts), read straight from the file's XML because the
 * spreadsheet library's free edition leaves out fonts, borders, alignment and pictures. Runs on the phone too
 * (no DOM). The cells are read with small patterns instead of the XML tree: a long sheet has hundreds of
 * thousands of them.
 *
 * Not done: exact charts (redrawn simply, xlsx-chart.ts), sparklines, printed headers and footers, working out formulas.
 */

const MAX_ROWS = 20000;
/** Empty but coloured or bordered rows and columns kept after the last one with something in it. */
const STYLED_ROWS = 200;
const STYLED_COLS = 26;

const yes = (v: string | undefined) => v === '1' || v === 'true';
const num = (v: string | undefined) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? undefined : Number(v));

/** Value of an attribute in a raw start tag. */
function at(tag: string | undefined, name: string): string | undefined {
  if (!tag) return undefined;
  const i = tag.indexOf(` ${name}=`);
  if (i < 0) return undefined;
  const from = i + name.length + 2;
  const end = tag.indexOf(tag[from], from + 1);
  return end < 0 ? undefined : tag.slice(from + 1, end);
}

/* ------------------------------------------------------------------ colours */

const INDEXED = '000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 800000 008000 000080 808000 800080 008080 C0C0C0 808080 9999FF 993366 FFFFCC CCFFFF 660066 FF8080 0066CC CCCCFF 000080 FF00FF FFFF00 00FFFF 800080 800000 008080 0000FF 00CCFF CCFFFF CCFFCC FFFF99 99CCFF FF99CC CC99FF FFCC99 3366FF 33CCCC 99CC00 FFCC00 FF9900 FF6600 666699 969696 003366 339966 003300 333300 993300 993366 333399 333333'.split(' ');
const THEME_ORDER = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
const OFFICE_THEME: Record<string, string> = { lt1: 'FFFFFF', dk1: '000000', lt2: 'E7E6E6', dk2: '44546A', accent1: '4472C4', accent2: 'ED7D31', accent3: 'A5A5A5', accent4: 'FFC000', accent5: '5B9BD5', accent6: '70AD47', hlink: '0563C1', folHlink: '954F72' };

function colorReader(theme: Record<string, string>, indexed: string[]): ColorReader {
  return (el) => {
    if (!el) return undefined;
    let hex: string | undefined;
    if (el.attrs.rgb) hex = el.attrs.rgb.slice(-6);
    else if (el.attrs.theme !== undefined) hex = theme[THEME_ORDER[Number(el.attrs.theme)] ?? ''];
    else if (el.attrs.indexed !== undefined) hex = indexed[Number(el.attrs.indexed)];
    if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return undefined;
    const t = num(el.attrs.tint);
    return `#${t ? tint(hex, t) : hex}`;
  };
}

/* ------------------------------------------------------------------ styles */

function fontOf(el: XmlElement | undefined, color: ColorReader): PartStyle {
  const out: PartStyle = {};
  for (const e of elements(el)) {
    const v = attr(e, 'val');
    switch (local(e.name)) {
      case 'name': case 'rFont': if (v) out.font = v; break;
      case 'sz': out.size = num(v); break;
      case 'b': out.b = v === undefined || yes(v); break;
      case 'i': out.i = v === undefined || yes(v); break;
      case 'u': out.u = v === 'none' ? undefined : (v ?? 'single'); break;
      case 'strike': out.strike = v === undefined || yes(v); break;
      case 'vertAlign': out.va = v === 'superscript' ? 'super' : v === 'subscript' ? 'sub' : undefined; break;
      case 'color': out.color = color(e); break;
    }
  }
  return out;
}

const DENSITY: Record<string, number> = { gray125: 0.125, gray0625: 0.0625, lightGray: 0.25, mediumGray: 0.5, darkGray: 0.75 };

function fillOf(el: XmlElement | undefined, color: ColorReader, dxf = false): string | undefined {
  const g = child(el, 'gradientFill');
  if (g) {
    const stops = children(g, 'stop').map((s) => `${color(child(s, 'color')) ?? '#fff'} ${Number(s.attrs.position ?? 0) * 100}%`);
    return stops.length > 1 ? `linear-gradient(${90 + (num(g.attrs.degree) ?? 0)}deg,${stops.join(',')})` : undefined;
  }
  const p = child(el, 'patternFill');
  if (!p) return undefined;
  const type = p.attrs.patternType ?? (dxf ? 'solid' : 'none');
  if (type === 'none') return undefined;
  const fg = color(child(p, 'fgColor'));
  const bg = color(child(p, 'bgColor'));
  if (type === 'solid') return dxf ? (bg ?? fg) : (fg ?? '#000000');
  // Patterns of dots and lines print as their average shade.
  return `#${tint((fg ?? '#000000').slice(1), 1 - (DENSITY[type] ?? 0.4))}`;
}

const BORDER: Record<string, string> = { hair: '0.5pt dotted', dotted: '0.75pt dotted', thin: '0.75pt solid', dashed: '0.75pt dashed', dashDot: '0.75pt dashed', dashDotDot: '0.75pt dashed', medium: '1.5pt solid', mediumDashed: '1.5pt dashed', mediumDashDot: '1.5pt dashed', mediumDashDotDot: '1.5pt dashed', slantDashDot: '1.5pt dashed', thick: '2.25pt solid', double: '2.25pt double' };

function borderOf(el: XmlElement | undefined, color: ColorReader): Sides {
  const out: Sides = {};
  for (const [side, names] of [['l', ['left', 'start']], ['r', ['right', 'end']], ['t', ['top']], ['b', ['bottom']]] as ['l' | 'r' | 't' | 'b', string[]][]) {
    const e = child(el, names[0]) ?? (names[1] ? child(el, names[1]) : undefined);
    const kind = BORDER[e?.attrs.style ?? ''];
    if (kind) out[side] = `${kind} ${color(child(e, 'color')) ?? '#000000'}`;
  }
  return out;
}

type Styles = { cells: { style: CellStyle; code: string; plain: boolean }[]; dxfs: PartStyle[]; base: CellStyle; indian: boolean };

function readStyles(root: XmlElement | null, theme: Record<string, string>, fonts: { major: string; minor: string }, builtin: Record<number, string>): Styles {
  const sheet = child(root ?? undefined, 'styleSheet');
  const custom = children(path(sheet, 'colors', 'indexedColors'), 'rgbColor').map((c) => (c.attrs.rgb ?? '').slice(-6));
  const color = colorReader(theme, custom.length ? [...custom, ...INDEXED.slice(custom.length)] : INDEXED);
  const formats: Record<number, string> = { ...builtin, 14: 'dd-mm-yyyy', 22: 'dd-mm-yyyy hh:mm' };
  let indian = inIndia();
  for (const f of children(child(sheet, 'numFmts'), 'numFmt')) {
    const code = f.attrs.formatCode ?? '';
    formats[Number(f.attrs.numFmtId)] = code;
    if (isIndianFormat(code)) indian = true;
  }
  const fontList = children(child(sheet, 'fonts'), 'font').map((f) => {
    const own = fontOf(f, color);
    const scheme = attr(child(f, 'scheme'), 'val');
    if (scheme === 'major' || scheme === 'minor') own.font = fonts[scheme] || own.font;
    return own;
  });
  const fills = children(child(sheet, 'fills'), 'fill').map((f) => fillOf(f, color));
  const borders = children(child(sheet, 'borders'), 'border').map((b) => borderOf(b, color));
  const base: CellStyle = { ...DEFAULT_STYLE, ...clean(fontList[0]), border: {} };
  const cells = children(child(sheet, 'cellXfs'), 'xf').map((xf, i) => {
    const a = child(xf, 'alignment');
    const style: CellStyle = { ...base, ...clean(fontList[Number(xf.attrs.fontId ?? 0)]), fill: fills[Number(xf.attrs.fillId ?? 0)], border: borders[Number(xf.attrs.borderId ?? 0)] ?? {} };
    const h = a?.attrs.horizontal;
    if (h && h !== 'general') style.h = h;
    if (a?.attrs.vertical) style.v = a.attrs.vertical;
    if (yes(a?.attrs.wrapText) || h === 'justify' || a?.attrs.vertical === 'justify') style.wrap = true;
    if (yes(a?.attrs.shrinkToFit)) style.shrink = true;
    if (num(a?.attrs.indent)) style.indent = num(a?.attrs.indent);
    if (num(a?.attrs.textRotation)) style.rot = num(a?.attrs.textRotation);
    const code = formats[Number(xf.attrs.numFmtId ?? 0)] ?? 'General';
    return { style, code, plain: i === 0 || !(style.fill || Object.keys(style.border).length || Number(xf.attrs.fontId ?? 0)) };
  });
  const dxfs = children(child(sheet, 'dxfs'), 'dxf').map((d): PartStyle => ({ ...clean(fontOf(child(d, 'font'), color)), ...clean({ fill: fillOf(child(d, 'fill'), color, true) }), border: borderOf(child(d, 'border'), color) }));
  return { cells: cells.length ? cells : [{ style: base, code: 'General', plain: true }], dxfs, base, indian };
}

function clean<T extends object>(o: T | undefined): T {
  const out = { ...o } as Record<string, unknown>;
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out as T;
}

/* ------------------------------------------------------------------ text */

type RichText = { text: string; runs?: { text: string; own: PartStyle }[] };

const TEXT = /<(?:\w+:)?t(?:\s[^>]*)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?t>)/g;
/** Excel writes control characters as _x000D_. */
const unescapeXml = (s: string) => decodeEntities(s).replace(/_x([0-9A-F]{4})_/gi, (_, h: string) => (/^000[0-9A-F]$/i.test(h) && h !== '000A' && h !== '0009' ? '' : String.fromCharCode(parseInt(h, 16)))).replace(/\r\n?/g, '\n');

function richText(xml: string, color: ColorReader): RichText {
  const body = xml.replace(/<(?:\w+:)?rPh[\s\S]*?<\/(?:\w+:)?rPh>/g, '');
  if (!/<(?:\w+:)?r[\s>]/.test(body)) {
    let text = '';
    for (const m of body.matchAll(TEXT)) text += m[1] ?? '';
    return { text: unescapeXml(text) };
  }
  const runs = descendants(parseXml(body), 'r').map((r) => ({ text: unescapeXml(textOf(child(r, 't'))), own: clean(fontOf(child(r, 'rPr'), color)) }));
  return { text: runs.map((r) => r.text).join(''), runs };
}

/* ------------------------------------------------------------------ the workbook */

/** Splits "'My sheet'!$A$1:$C$9,Other!$1:$2" at the commas outside quotes, and drops the sheet names. */
const refParts = (text: string) => text.replace(/'(?:[^']|'')*'!/g, '').replace(/[^,!]*!/g, '').split(',');

/** Whether the bytes are a zipped Excel workbook this reader understands (not .xlsb or .ods). */
export async function readXlsx(bytes: Uint8Array, ssf: unknown): Promise<RichBook | null> {
  const files = await openZip(bytes, 'This Excel file', '.xls');
  const root = await readRels(files, '');
  const bookPath = Object.values(root).find((r) => r.type === 'officeDocument')?.target ?? 'xl/workbook.xml';
  if (!/\.xml$/i.test(bookPath)) return null;
  const bookXml = await files.text(bookPath);
  if (!bookXml) return null;
  const workbook = child(parseXml(bookXml), 'workbook');
  const rels = await readRels(files, bookPath);
  const partOf = async (type: string) => {
    const target = Object.values(rels).find((r) => r.type === type)?.target;
    const text = target ? await files.text(target) : null;
    return text ? parseXml(text) : null;
  };

  const theme = { ...OFFICE_THEME };
  const fonts = { major: '', minor: '' };
  const themeXml = await partOf('theme');
  if (themeXml) {
    for (const c of elements(descendants(themeXml, 'clrScheme')[0])) {
      const v = elements(c)[0];
      if (v) theme[local(c.name)] = v.attrs.lastClr ?? v.attrs.val ?? '000000';
    }
    fonts.major = path(descendants(themeXml, 'majorFont')[0], 'latin')?.attrs.typeface ?? '';
    fonts.minor = path(descendants(themeXml, 'minorFont')[0], 'latin')?.attrs.typeface ?? '';
  }
  const styles = readStyles(await partOf('styles'), theme, fonts, (ssf as { get_table: () => Record<number, string> }).get_table());
  const color = colorReader(theme, INDEXED);
  const strings: RichText[] = [];
  const stringsPath = Object.values(rels).find((r) => r.type === 'sharedStrings')?.target;
  const stringsXml = stringsPath ? await files.text(stringsPath) : null;
  if (stringsXml) for (const m of stringsXml.matchAll(/<(?:\w+:)?si(?:\s[^>]*)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?si>)/g)) strings.push(richText(m[1] ?? '', color));

  const notes = new Set<string>();
  const format = numberFormatter(ssf, { date1904: yes(child(workbook, 'workbookPr')?.attrs.date1904), indian: styles.indian });
  const ctx: Context = { files, styles, strings, format, notes, color, theme, images: await richValueImages(files, rels) };
  const names = children(child(workbook, 'definedNames'), 'definedName');
  const all = children(child(workbook, 'sheets'), 'sheet').map((s, index) => ({ name: s.attrs.name ?? `Sheet ${index + 1}`, index, hidden: /hidden/i.test(s.attrs.state ?? ''), rel: rels[attr(s, 'r:id') ?? attr(s, 'id') ?? ''] }));
  if (all.some((s) => s.rel?.type === 'chartsheet')) notes.add('A sheet that is only a chart was left out: charts are not drawn.');
  const sheetsOnly = all.filter((s) => s.rel && s.rel.type === 'worksheet');
  const shown = sheetsOnly.filter((s) => !s.hidden);
  const sheets: SheetModel[] = [];
  for (const s of shown.length ? shown : sheetsOnly) {
    const xml = await files.text(s.rel.target);
    if (!xml) continue;
    const named = (name: string) => textOf(names.find((d) => d.attrs.name === name && d.attrs.localSheetId === String(s.index))).trim();
    sheets.push(await readSheet(xml, s.name, s.rel.target, { area: named('_xlnm.Print_Area'), titles: named('_xlnm.Print_Titles'), filter: named('_xlnm._FilterDatabase') }, ctx));
  }
  return { sheets, notes: [...notes] };
}

type Context = { files: ZipFiles; styles: Styles; strings: RichText[]; format: NumberFormatter; notes: Set<string>; color: ColorReader; theme: Record<string, string>; images: Map<number, string> };

const ROW = /<(?:\w+:)?row(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g;
const CELL = /<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g;
const VALUE = /<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/;

async function readSheet(xml: string, name: string, part: string, defined: { area: string; titles: string; filter: string }, ctx: Context): Promise<SheetModel> {
  const from = xml.search(/<(?:\w+:)?sheetData[\s>/]/);
  const close = /<\/(?:\w+:)?sheetData\s*>/.exec(xml);
  const data = from >= 0 && close ? xml.slice(from, close.index) : '';
  const root = child(parseXml(from < 0 ? xml : xml.slice(0, from) + xml.slice(close ? close.index + close[0].length : from).replace(/^<(?:\w+:)?sheetData[^>]*\/>/, '')), 'worksheet');
  const { styles, notes } = ctx;

  // Sizes. Column widths count digits of the workbook's normal font: its real width on paper, not the whole
  // pixels used on screen, or text that just fits in Excel would be cut.
  const digit = textWidth('0', styles.base.size, styles.base.font, false);
  const fmt = child(root, 'sheetFormatPr');
  const points = (chars: number) => chars * digit;
  const standard = num(fmt?.attrs.defaultColWidth);
  const defaultWidth = standard !== undefined ? points(standard) : points((num(fmt?.attrs.baseColWidth) ?? 8) + 1.14);
  const cols: { min: number; max: number; w: number; style?: number }[] = [];
  for (const c of children(child(root, 'cols'), 'col')) cols.push({ min: Number(c.attrs.min) - 1, max: Number(c.attrs.max) - 1, w: yes(c.attrs.hidden) ? 0 : num(c.attrs.width) !== undefined ? points(Number(c.attrs.width)) : defaultWidth, style: num(c.attrs.style) });
  const colOf = (c: number) => cols.find((x) => c >= x.min && c <= x.max);
  const widths: number[] = [];
  const colWidth = (c: number) => (widths[c] ??= colOf(c)?.w ?? defaultWidth);

  const rows: SheetModel['rows'] = [];
  const heights: (number | undefined)[] = [];
  const rowStyles: (number | undefined)[] = [];
  const zeroRows = yes(fmt?.attrs.zeroHeight);
  const listed: boolean[] = [];
  let r = -1;
  let plain = true;
  let missing = false;
  let cut = false;
  const content = { r2: -1, c2: -1, r1: Infinity, c1: Infinity };
  const styled = { r2: -1, c2: -1, r1: Infinity, c1: Infinity };
  const grow = (b: typeof content, row: number, col: number) => {
    if (row > b.r2) b.r2 = row;
    if (row < b.r1) b.r1 = row;
    if (col > b.c2) b.c2 = col;
    if (col < b.c1) b.c1 = col;
  };
  for (const m of data.matchAll(ROW)) {
    r = (num(at(m[1], 'r')) ?? r + 2) - 1;
    if (r >= MAX_ROWS) {
      cut = true;
      break;
    }
    listed[r] = true;
    if (yes(at(m[1], 'hidden'))) heights[r] = 0;
    else heights[r] = num(at(m[1], 'ht'));
    if (yes(at(m[1], 'customFormat'))) rowStyles[r] = num(at(m[1], 's'));
    if (!m[2]) continue;
    const row: Cell[] = [];
    let c = -1;
    for (const k of m[2].matchAll(CELL)) {
      const ref = at(k[1], 'r');
      c = ref ? columnIndex(ref.replace(/\d+/, '')) : c + 1;
      const xf = styles.cells[Number(at(k[1], 's') ?? 0)] ?? styles.cells[0];
      const cell = readCell(k[1], k[2], xf, ctx);
      if (cell === null) missing = true;
      const made: Cell = cell ?? { text: '', style: xf.style, kind: 'text' };
      const looks = !!xf.style.fill || Object.keys(xf.style.border).length > 0;
      if (!xf.plain) plain = false;
      if (made.text || made.image) grow(content, r, c);
      else if (looks) grow(styled, r, c);
      else continue;
      row[c] = made;
    }
    if (row.length) rows[r] = row;
  }
  if (cut) notes.add(`“${name}” is very long: only its first ${MAX_ROWS.toLocaleString('en-IN')} rows were converted. Set a print area in Excel to choose other rows.`);
  if (missing) notes.add('Some formulas have no saved answer in the file, so those cells are empty. Open it in Excel, save it once, and convert it again.');

  const defaultRowHeight = num(fmt?.attrs.defaultRowHeight) ?? Math.max(15, styles.base.size * 1.36);
  const rowHeight = (row: number) => heights[row] ?? (zeroRows && !listed[row] ? 0 : null);
  const merges = children(child(root, 'mergeCells'), 'mergeCell').map((m) => parseRange(m.attrs.ref ?? '')).filter((m): m is Range => !!m);

  // The look of tables and rules, then what lies over the cells.
  const rels = await readRels(ctx.files, part);
  const tables: XmlElement[] = [];
  for (const t of children(child(root, 'tableParts'), 'tablePart')) {
    const text = await ctx.files.text(rels[attr(t, 'r:id') ?? attr(t, 'id') ?? '']?.target ?? '');
    const table = text ? child(parseXml(text), 'table') : undefined;
    if (table) tables.push(table);
  }
  const target = { rows, base: styles.base, dxfs: styles.dxfs };
  if (tables.length) {
    plain = false;
    for (const range of applyTables(target, tables, ctx.theme)) {
      grow(styled, range.r1, range.c1);
      grow(styled, range.r2, range.c2);
    }
  }
  const rules = children(root, 'conditionalFormatting');
  if (rules.length && !applyConditional(target, rules, ctx.color)) notes.add('Some colours set by conditional formatting rules that use formulas were left out.');

  const position: DrawingContext = {
    files: ctx.files,
    notes,
    theme: ctx.theme,
    font: styles.base.font,
    label: (v, code) => ctx.format.number(v, code).text.trim(),
    values(ref) {
      const at = /^(?:'?(.*?)'?!)?([^!]+)$/.exec(ref);
      const range = at && parseRange(at[2]);
      if (!range || (at[1] && at[1].replace(/''/g, "'") !== name) || range.r2 - range.r1 > 5000 || range.c2 - range.c1 > 500) return null;
      const out: (string | number)[] = [];
      for (let y = range.r1; y <= range.r2; y += 1) for (let x = range.c1; x <= range.c2; x += 1) out.push(rows[y]?.[x]?.num ?? rows[y]?.[x]?.text ?? '');
      return out;
    },
    x: (c, off) => sum(c, colWidth) + (colWidth(c) ? Math.min(off, colWidth(c)) : 0),
    y: (row, off) => sum(row, (i) => rowHeight(i) ?? defaultRowHeight) + (rowHeight(row) === 0 ? 0 : off),
  };
  const drawingRel = child(root, 'drawing');
  const drawingPath = drawingRel ? rels[attr(drawingRel, 'r:id') ?? attr(drawingRel, 'id') ?? '']?.target : undefined;
  const drawings = drawingPath ? await readDrawings(drawingPath, await readRels(ctx.files, drawingPath), position) : [];
  for (const d of drawings) {
    plain = false;
    grow(content, d.row, d.col);
    let end = d.col;
    for (let w = d.dx + d.w - colWidth(end); w > 1 && end < 16383; w -= colWidth(end)) end += 1;
    let last = d.row;
    const h = (i: number) => rowHeight(i) ?? defaultRowHeight;
    for (let left = d.dy + d.h - h(last); left > 1 && last < d.row + 2000; left -= h(last)) last += 1;
    grow(content, last, end);
  }

  const autoWidth = plain && !cols.length;
  if (autoWidth) wrapText(rows);

  for (const m of merges) if (rows[m.r1]?.[m.c1]?.text) grow(content, Math.min(m.r2, m.r1 + STYLED_ROWS), Math.min(m.c2, m.c1 + STYLED_COLS));
  const r2 = Math.max(content.r2, Math.min(styled.r2, Math.max(content.r2, 0) + STYLED_ROWS));
  const c2 = Math.max(content.c2, Math.min(styled.c2, Math.max(content.c2, 0) + STYLED_COLS));
  // Excel prints from A1, so the empty space above and left of the content stays.
  const used = r2 < 0 || c2 < 0 ? null : { r1: 0, c1: 0, r2, c2 };

  const view = path(root, 'sheetViews', 'sheetView');
  const pane = child(view, 'pane');
  const frozen = /frozen/i.test(pane?.attrs.state ?? '');
  const setup = child(root, 'pageSetup');
  const options = child(root, 'printOptions');
  const fit = yes(path(root, 'sheetPr', 'pageSetUpPr')?.attrs.fitToPage);
  const margins = child(root, 'pageMargins');
  const mm = (k: string) => (num(margins?.attrs[k]) ?? 0.75) * 25.4;
  const titles = defined.titles ? refParts(defined.titles) : [];
  const titleRows = titles.map((t) => /^\$?(\d+):\$?(\d+)$/.exec(t.trim())).find(Boolean);
  const titleCols = titles.map((t) => /^\$?([A-Z]+):\$?([A-Z]+)$/i.exec(t.trim())).find(Boolean);
  const breaks = (key: string) => children(child(root, key), 'brk').map((b) => Number(b.attrs.id)).filter((n) => n > 0);
  const filter = parseRange(child(root, 'autoFilter')?.attrs.ref ?? '') ?? (tables.length === 1 && tables[0].attrs.headerRowCount !== '0' ? parseRange(tables[0].attrs.ref ?? '') : null);
  // The first pane may start further down when the sheet was scrolled.
  const top = view?.attrs.topLeftCell ? parseRange(view.attrs.topLeftCell) : null;

  return {
    name,
    rows,
    used,
    colWidth,
    rowHeight,
    defaultRowHeight,
    blank(row, c) {
      const style = styles.cells[rowStyles[row] ?? colOf(c)?.style ?? 0]?.style;
      return style?.fill || (style && Object.keys(style.border).length) ? style : undefined;
    },
    merges,
    drawings,
    plain,
    autoWidth,
    showGrid: view?.attrs.showGridLines === undefined || yes(view.attrs.showGridLines),
    rtl: yes(view?.attrs.rightToLeft),
    frozen: { rows: frozen ? (num(pane?.attrs.ySplit) ?? 0) + (top?.r1 ?? 0) : 0, cols: frozen ? (num(pane?.attrs.xSplit) ?? 0) + (top?.c1 ?? 0) : 0 },
    headRow: filter?.r1,
    print: {
      areas: defined.area ? refParts(defined.area).map(parseRange).filter((a): a is Range => !!a) : [],
      titleRows: titleRows ? [Number(titleRows[1]) - 1, Number(titleRows[2]) - 1] : undefined,
      titleCols: titleCols ? [columnIndex(titleCols[1]), columnIndex(titleCols[2])] : undefined,
      orientation: setup?.attrs.orientation === 'landscape' ? 'landscape' : setup?.attrs.orientation === 'portrait' ? 'portrait' : undefined,
      scale: fit ? 1 : Math.min(4, Math.max(0.1, (num(setup?.attrs.scale) ?? 100) / 100)),
      fit: fit && setup?.attrs.fitToWidth !== '0',
      fitHeight: fit ? (num(setup?.attrs.fitToHeight) ?? 1) : 0,
      rowBreaks: breaks('rowBreaks'),
      colBreaks: breaks('colBreaks'),
      centered: yes(options?.attrs.horizontalCentered),
      grid: yes(options?.attrs.gridLines),
      margins: margins ? [mm('top'), mm('right'), mm('bottom'), mm('left')] : undefined,
    },
  };
}

const sum = (n: number, size: (i: number) => number) => {
  let s = 0;
  for (let i = 0; i < n; i += 1) s += size(i);
  return s;
};

/** null: a formula without a saved result. undefined: an empty cell. */
function readCell(tag: string | undefined, body: string | undefined, xf: Styles['cells'][number], ctx: Context): Cell | null | undefined {
  if (!body) return undefined;
  const style = xf.style;
  const type = at(tag, 't') ?? 'n';
  const vm = at(tag, 'vm');
  if (vm && ctx.images.has(Number(vm))) return { text: '', style, kind: 'center', image: ctx.images.get(Number(vm)) };
  const fromText = (rich: RichText): Cell => {
    const runs = rich.runs?.map((r): TextRun => ({ text: r.text, style: { ...style, ...r.own, border: style.border } }));
    return { text: ctx.format.text(rich.text, xf.code), runs, style, kind: 'text' };
  };
  if (type === 'inlineStr') return fromText(richText(body, ctx.color));
  const raw = VALUE.exec(body)?.[1];
  if (raw === undefined) return /<(?:\w+:)?f[\s>/]/.test(body) ? null : undefined;
  switch (type) {
    case 's': {
      const s = ctx.strings[Number(raw)];
      return s ? fromText(s) : undefined;
    }
    case 'str':
      return fromText({ text: unescapeXml(raw) });
    case 'b':
      return { text: raw === '1' ? 'TRUE' : 'FALSE', style, kind: 'center' };
    case 'e':
      return { text: unescapeXml(raw), style, kind: 'center' };
    case 'd': {
      const [date, time] = raw.split('T');
      return { text: date.split('-').reverse().join('-') + (time && !/^00:00/.test(time) ? ` ${time.slice(0, 5)}` : ''), style, kind: 'date' };
    }
    default: {
      const v = Number(raw);
      if (Number.isNaN(v)) return { text: raw, style, kind: 'text' };
      const f = ctx.format.number(v, xf.code);
      const general = /^general$/i.test(xf.code);
      return { text: f.text, left: f.left, style: f.color ? { ...style, color: f.color } : style, kind: !general && ctx.format.isDate(xf.code) ? 'date' : 'number', num: v, general };
    }
  }
}
