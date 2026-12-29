import {
  BlendMode,
  degrees,
  LineCapStyle,
  PDFArray,
  PDFCheckBox,
  PDFDocument,
  PDFDropdown,
  type PDFFont,
  PDFOptionList,
  type PDFPage,
  PDFName,
  PDFRadioGroup,
  PDFRef,
  PDFTextField,
  StandardFonts,
} from 'pdf-lib';

import { layoutText, noteBox, paintOrder, symbolPath } from './pdf-marks';
import { applyTextEdits, type TextEdit } from './pdf-text';
import { A4_PT, drawViewText, hexColor, loadPdf, type TextRaster, viewTransform } from './pdf-tools';

/**
 * The PDF editor's document model and "save as a flattened PDF", shared by the website editor and the
 * phone's annotate screen.
 *
 * Coordinates: points, in the page AS SHOWN (after its rotation), origin at the TOP-left, y down, the way
 * screens draw. Saving copies the original pages (text stays selectable, vectors stay sharp) and draws the
 * marks on top. Pages with a redaction box are first rendered to an image (`hooks.rasterize`) so the text
 * under the box is really gone, not just covered.
 */

export type FontFamily = 'sans' | 'serif' | 'mono';

type Box = { x: number; y: number; w: number; h: number };

export type Annotation =
  | ({ id: string; type: 'text'; text: string; sizePt: number; color: string; font: FontFamily; bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; align?: 'left' | 'center' | 'right'; /** Colour behind the words (a note). */ bg?: string | null; opacity?: number } & { x: number; y: number })
  | ({ id: string; type: 'highlight' | 'underline' | 'strikeout'; color: string } & Box)
  | ({ id: string; type: 'symbol'; kind: 'tick' | 'cross' | 'dot'; color: string } & Box)
  | { id: string; type: 'ink'; strokes: [number, number][][]; color: string; width: number }
  | ({ id: string; type: 'rect' | 'ellipse'; stroke: string; fill: string | null; width: number } & Box)
  | { id: string; type: 'line' | 'arrow'; x1: number; y1: number; x2: number; y2: number; color: string; width: number }
  | ({ id: string; type: 'image'; src: string; /** A signature: tapping Sign again reuses it. */ sign?: boolean; opacity?: number } & Box)
  | ({ id: string; type: 'stamp'; text: string; color: string; opacity?: number } & Box)
  | ({ id: string; type: 'whiteout' | 'redact' } & Box);

export type AnnotationType = Annotation['type'];

/** A page of the edited document: page `index` of the original, or a blank page (index null). */
export type EditPage = {
  id: string;
  index: number | null;
  /** Turn added by the editor (0/90/180/270), on top of the page's own rotation. */
  rotate: number;
  /** Size as shown, in points (after both rotations). */
  width: number;
  height: number;
};

export type FormValue = string | boolean | string[];

export type EditState = {
  pages: EditPage[];
  marks: Record<string, Annotation[]>;
  form: Record<string, FormValue>;
  /** Changed words of the PDF itself, by textKey(). */
  text?: Record<string, TextEdit>;
};

export const textKey = (e: { page: number; line: string }) => `${e.page}:${e.line}`;

export type FlattenHooks = {
  /** Draws one page of `bytes` (its own rotation + `rotate`) as a JPEG, for redaction. Web: pdf.js. */
  rasterize?: (bytes: Uint8Array, index: number, rotate: number) => Promise<{ jpeg: Uint8Array } | null>;
  /** Draws text the built-in fonts cannot write (Hindi, emoji…). */
  textRaster?: TextRaster;
  onProgress?: (done: number, total: number) => void;
};

/* ------------------------------------------------------------------ geometry helpers */

export function boxOf(a: Annotation): Box {
  switch (a.type) {
    case 'ink': {
      const xs = a.strokes.flat().map((p) => p[0]);
      const ys = a.strokes.flat().map((p) => p[1]);
      if (!xs.length) return { x: 0, y: 0, w: 0, h: 0 };
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
    }
    case 'line':
    case 'arrow':
      return { x: Math.min(a.x1, a.x2), y: Math.min(a.y1, a.y2), w: Math.abs(a.x2 - a.x1), h: Math.abs(a.y2 - a.y1) };
    case 'text': {
      const { w, h } = layoutText(a);
      return { x: a.x, y: a.y, w, h };
    }
    default:
      return { x: a.x, y: a.y, w: a.w, h: a.h };
  }
}

export { LINE_HEIGHT } from './pdf-marks';

/** Moves an annotation by (dx, dy). */
export function moveAnnotation(a: Annotation, dx: number, dy: number): Annotation {
  switch (a.type) {
    case 'ink':
      return { ...a, strokes: a.strokes.map((s) => s.map(([x, y]) => [x + dx, y + dy] as [number, number])) };
    case 'line':
    case 'arrow':
      return { ...a, x1: a.x1 + dx, y1: a.y1 + dy, x2: a.x2 + dx, y2: a.y2 + dy };
    default:
      return { ...a, x: a.x + dx, y: a.y + dy };
  }
}

/** Scales an annotation from its box's top-left corner to a new box size. */
export function resizeAnnotation(a: Annotation, to: Box): Annotation {
  const from = boxOf(a);
  const sx = from.w ? to.w / from.w : 1;
  const sy = from.h ? to.h / from.h : 1;
  const mx = (x: number) => to.x + (x - from.x) * sx;
  const my = (y: number) => to.y + (y - from.y) * sy;
  switch (a.type) {
    case 'ink':
      return { ...a, strokes: a.strokes.map((s) => s.map(([x, y]) => [mx(x), my(y)] as [number, number])) };
    case 'line':
    case 'arrow':
      return { ...a, x1: mx(a.x1), y1: my(a.y1), x2: mx(a.x2), y2: my(a.y2) };
    case 'text':
      return { ...a, x: to.x, y: to.y, sizePt: Math.max(4, Math.min(200, a.sizePt * sy)) };
    default:
      return { ...a, ...to };
  }
}

/** The page turned a quarter clockwise: marks follow the page. (W, H) is the size before turning. */
export function rotateMarksClockwise(marks: Annotation[], W: number, H: number): Annotation[] {
  const pt = (x: number, y: number): [number, number] => [H - y, x];
  return marks.map((a) => {
    switch (a.type) {
      case 'ink':
        return { ...a, strokes: a.strokes.map((s) => s.map(([x, y]) => pt(x, y))) };
      case 'line':
      case 'arrow': {
        const [x1, y1] = pt(a.x1, a.y1);
        const [x2, y2] = pt(a.x2, a.y2);
        return { ...a, x1, y1, x2, y2 };
      }
      case 'text': {
        const b = boxOf(a);
        return { ...a, x: H - b.y - b.h, y: a.x };
      }
      default:
        return { ...a, x: H - a.y - a.h, y: a.x, w: a.h, h: a.w };
    }
  });
}

/* ------------------------------------------------------------------ forms */

export type FormFieldInfo = {
  name: string;
  kind: 'text' | 'checkbox' | 'dropdown' | 'radio' | 'list';
  value: FormValue;
  options?: string[];
  multiline?: boolean;
  readOnly: boolean;
};

/** The fillable fields of a PDF (AcroForm). XFA-only forms have none here. */
export async function readFormFields(bytes: Uint8Array): Promise<FormFieldInfo[]> {
  const doc = await loadPdf(bytes);
  let fields;
  try {
    fields = doc.getForm().getFields();
  } catch {
    return [];
  }
  const out: FormFieldInfo[] = [];
  for (const f of fields) {
    const base = { name: f.getName(), readOnly: f.isReadOnly() };
    try {
      if (f instanceof PDFTextField) out.push({ ...base, kind: 'text', value: f.getText() ?? '', multiline: f.isMultiline() });
      else if (f instanceof PDFCheckBox) out.push({ ...base, kind: 'checkbox', value: f.isChecked() });
      else if (f instanceof PDFDropdown) out.push({ ...base, kind: 'dropdown', value: f.getSelected()[0] ?? '', options: f.getOptions() });
      else if (f instanceof PDFRadioGroup) out.push({ ...base, kind: 'radio', value: f.getSelected() ?? '', options: f.getOptions() });
      else if (f instanceof PDFOptionList) out.push({ ...base, kind: 'list', value: f.getSelected(), options: f.getOptions() });
    } catch {
      // A field pdf-lib cannot read is left out rather than breaking the editor.
    }
  }
  return out;
}

/** Writes form values into `doc` (in place). Returns names that could not be set. */
export function fillForm(doc: PDFDocument, values: Record<string, FormValue>): string[] {
  const failed: string[] = [];
  if (!Object.keys(values).length) return failed;
  const form = doc.getForm();
  for (const [name, value] of Object.entries(values)) {
    try {
      const f = form.getField(name);
      if (f instanceof PDFTextField) f.setText(String(value ?? ''));
      else if (f instanceof PDFCheckBox) {
        if (value) f.check();
        else f.uncheck();
      } else if (f instanceof PDFDropdown || f instanceof PDFRadioGroup) {
        if (value) f.select(String(value));
        else f.clear();
      } else if (f instanceof PDFOptionList) f.select(Array.isArray(value) ? value : [String(value)]);
    } catch {
      failed.push(name);
    }
  }
  return failed;
}

/** The PDF with its own words changed and the form filled in (fields still editable), for the live preview. */
export async function previewEdits(original: Uint8Array, state: Pick<EditState, 'form' | 'text'>, textRaster?: TextRaster) {
  const bytes = await applyTextEdits(original, Object.values(state.text ?? {}), textRaster);
  const values = state.form;
  if (!Object.keys(values).length) return bytes;
  const doc = await loadPdf(bytes);
  fillForm(doc, values);
  return doc.save();
}

/* ------------------------------------------------------------------ flatten */

/** Regular, bold, italic, bold italic. */
const FONTS: Record<FontFamily, [StandardFonts, StandardFonts, StandardFonts, StandardFonts]> = {
  sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique],
  serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic],
  mono: [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique],
};

function decodeDataUri(src: string): { bytes: string; png: boolean } {
  const png = /^data:image\/png/i.test(src) || (!/^data:/i.test(src) && src.startsWith('iVBOR'));
  return { bytes: src, png };
}

/** The edited document as a new PDF: pages in the editor's order and turn, marks drawn in, forms flattened. */
export async function flattenEdits(original: Uint8Array, state: EditState, hooks: FlattenHooks = {}): Promise<Uint8Array> {
  if (!state.pages.length) throw new Error('Keep at least one page.');
  const src = await loadPdf(await applyTextEdits(original, Object.values(state.text ?? {}), hooks.textRaster));
  const failed = fillForm(src, state.form);
  try {
    if (src.getForm().getFields().length) src.getForm().flatten();
  } catch {
    // Some forms cannot be flattened; their filled values still show.
  }
  pruneDanglingAnnots(src);
  void failed;
  const filled = hooks.rasterize ? await src.save() : null;

  const out = await PDFDocument.create();
  out.setProducer('Seznik A4');
  out.setCreator('Seznik A4');
  const title = src.getTitle();
  if (title) out.setTitle(title);
  const fontCache = new Map<string, PDFFont>();
  const font = async (family: FontFamily, bold?: boolean, italic?: boolean) => {
    const key = `${family}${bold ? 'b' : ''}${italic ? 'i' : ''}`;
    let f = fontCache.get(key);
    if (!f) fontCache.set(key, (f = await out.embedFont(FONTS[family][(bold ? 1 : 0) + (italic ? 2 : 0)])));
    return f;
  };

  for (const [n, p] of state.pages.entries()) {
    const marks = state.marks[p.id] ?? [];
    let page: PDFPage;
    const needsRaster = marks.some((m) => m.type === 'redact') && p.index !== null;
    const raster = needsRaster && hooks.rasterize && filled ? await hooks.rasterize(filled, p.index!, p.rotate) : null;
    if (p.index === null) {
      page = out.addPage([p.width || A4_PT.width, p.height || A4_PT.height]);
    } else if (raster) {
      page = out.addPage([p.width, p.height]);
      const img = await out.embedJpg(raster.jpeg);
      page.drawImage(img, { x: 0, y: 0, width: p.width, height: p.height });
    } else {
      [page] = await out.copyPages(src, [p.index]);
      if (p.rotate) page.setRotation(degrees((((page.getRotation().angle + p.rotate) % 360) + 360) % 360));
      out.addPage(page);
    }
    await drawMarks(out, page, marks, font, hooks.textRaster);
    hooks.onProgress?.(n + 1, state.pages.length);
  }
  return out.save({ useObjectStreams: true });
}

/**
 * pdf-lib's form flatten deletes the field widgets but can leave them listed in a page's /Annots (when the
 * widget does not name its page). Copying such a page would write references to missing objects.
 */
function pruneDanglingAnnots(doc: PDFDocument) {
  for (const page of doc.getPages()) {
    const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (!annots) continue;
    for (let i = annots.size() - 1; i >= 0; i -= 1) {
      const ref = annots.get(i);
      if (ref instanceof PDFRef && !doc.context.lookup(ref)) annots.remove(i);
    }
  }
}

async function drawMarks(doc: PDFDocument, page: PDFPage, marks: Annotation[], font: (f: FontFamily, bold?: boolean, italic?: boolean) => Promise<PDFFont>, textRaster?: TextRaster) {
  const t = viewTransform(page);
  const H = t.view.height;
  const r = degrees(t.rotation);
  /** Bottom-left corner of a top-left box, in user space. */
  const corner = (b: Box) => t.toUser(b.x, H - b.y - b.h);
  const pt = (x: number, y: number) => t.toUser(x, H - y);

  const line = (x1: number, y1: number, x2: number, y2: number, thickness: number, color: string, opacity = 1) =>
    page.drawLine({ start: pt(x1, y1), end: pt(x2, y2), thickness, color: hexColor(color), opacity, lineCap: LineCapStyle.Round });

  for (const a of paintOrder(marks)) {
    switch (a.type) {
      case 'whiteout':
      case 'redact': {
        const c = corner(a);
        page.drawRectangle({ x: c.x, y: c.y, width: a.w, height: a.h, color: hexColor(a.type === 'redact' ? '#000000' : '#ffffff'), rotate: r });
        break;
      }
      case 'highlight': {
        const c = corner(a);
        page.drawRectangle({ x: c.x, y: c.y, width: a.w, height: a.h, color: hexColor(a.color), opacity: 0.4, blendMode: BlendMode.Multiply, rotate: r });
        break;
      }
      case 'underline':
      case 'strikeout': {
        const y = a.y + a.h * (a.type === 'underline' ? 0.98 : 0.56);
        line(a.x, y, a.x + a.w, y, Math.max(0.8, a.h * 0.07), a.color);
        break;
      }
      case 'symbol': {
        if (a.kind === 'dot') {
          const c = pt(a.x + a.w / 2, a.y + a.h / 2);
          page.drawEllipse({ x: c.x, y: c.y, xScale: a.w * 0.36, yScale: a.h * 0.36, color: hexColor(a.color) });
          break;
        }
        for (const stroke of symbolPath(a.kind, a))
          for (let i = 1; i < stroke.length; i += 1) line(stroke[i - 1][0], stroke[i - 1][1], stroke[i][0], stroke[i][1], Math.max(1, a.w * 0.13), a.color);
        break;
      }
      case 'rect': {
        const c = corner(a);
        page.drawRectangle({
          x: c.x,
          y: c.y,
          width: a.w,
          height: a.h,
          color: a.fill ? hexColor(a.fill) : undefined,
          borderColor: hexColor(a.stroke),
          borderWidth: a.width,
          rotate: r,
        });
        break;
      }
      case 'ellipse': {
        const c = pt(a.x + a.w / 2, a.y + a.h / 2);
        page.drawEllipse({
          x: c.x,
          y: c.y,
          xScale: a.w / 2,
          yScale: a.h / 2,
          color: a.fill ? hexColor(a.fill) : undefined,
          borderColor: hexColor(a.stroke),
          borderWidth: a.width,
          rotate: r,
        });
        break;
      }
      case 'line':
      case 'arrow': {
        const color = hexColor(a.color);
        page.drawLine({ start: pt(a.x1, a.y1), end: pt(a.x2, a.y2), thickness: a.width, color, lineCap: LineCapStyle.Round });
        if (a.type === 'arrow') {
          const ang = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
          const len = Math.max(8, a.width * 4);
          for (const side of [-1, 1]) {
            const hx = a.x2 - len * Math.cos(ang + (side * Math.PI) / 7);
            const hy = a.y2 - len * Math.sin(ang + (side * Math.PI) / 7);
            page.drawLine({ start: pt(a.x2, a.y2), end: pt(hx, hy), thickness: a.width, color, lineCap: LineCapStyle.Round });
          }
        }
        break;
      }
      case 'ink': {
        const path = inkPath(a.strokes);
        if (!path) break;
        const origin = t.toUser(0, H);
        page.drawSvgPath(path, { x: origin.x, y: origin.y, rotate: r, borderColor: hexColor(a.color), borderWidth: a.width, borderLineCap: LineCapStyle.Round });
        break;
      }
      case 'image': {
        const data = decodeDataUri(a.src);
        const img = data.png ? await doc.embedPng(data.bytes) : await doc.embedJpg(data.bytes);
        const c = corner(a);
        page.drawImage(img, { x: c.x, y: c.y, width: a.w, height: a.h, rotate: r, opacity: a.opacity ?? 1 });
        break;
      }
      case 'stamp': {
        const color = hexColor(a.color);
        const c = corner(a);
        const border = Math.max(1.5, Math.min(a.w, a.h) * 0.06);
        page.drawRectangle({ x: c.x, y: c.y, width: a.w, height: a.h, borderColor: color, borderWidth: border, opacity: 0, borderOpacity: 0.9 * (a.opacity ?? 1), rotate: r });
        const f = await font('sans', true);
        const text = a.text.toUpperCase();
        let size = a.h * 0.5;
        const width = (s: number) => {
          try {
            return f.widthOfTextAtSize(text, s);
          } catch {
            return Array.from(text).length * s * 0.62;
          }
        };
        while (size > 4 && width(size) > a.w - border * 4) size -= 0.5;
        await drawViewText(doc, page, text, { x: a.x + (a.w - width(size)) / 2, y: H - (a.y + a.h / 2 + size * 0.35) }, { font: f, sizePt: size, color: a.color, opacity: 0.9 * (a.opacity ?? 1), bold: true }, textRaster);
        break;
      }
      case 'text': {
        const f = await font(a.font, a.bold, a.italic);
        if (a.bg) {
          const b = noteBox(a);
          const c = corner(b);
          page.drawRectangle({ x: c.x, y: c.y, width: b.w, height: b.h, color: hexColor(a.bg), opacity: a.opacity ?? 1, rotate: r });
        }
        for (const l of layoutText(a).lines) {
          if (!l.text.trim()) continue;
          await drawViewText(doc, page, l.text, { x: l.x, y: H - l.baseline }, { font: f, sizePt: a.sizePt, color: a.color, bold: a.bold, opacity: a.opacity }, textRaster);
          const thick = Math.max(0.6, a.sizePt * 0.06);
          if (a.underline) line(l.x, l.baseline + a.sizePt * 0.13, l.x + l.w, l.baseline + a.sizePt * 0.13, thick, a.color, a.opacity);
          if (a.strike) line(l.x, l.baseline - a.sizePt * 0.27, l.x + l.w, l.baseline - a.sizePt * 0.27, thick, a.color, a.opacity);
        }
        break;
      }
    }
  }
}

/** Smooth-ish SVG path through the stroke points (top-left origin). */
export function inkPath(strokes: [number, number][][]) {
  return strokes
    .filter((s) => s.length)
    .map((s) => {
      if (s.length === 1) return `M${s[0][0]} ${s[0][1]} l0.01 0.01`;
      let d = `M${s[0][0].toFixed(2)} ${s[0][1].toFixed(2)}`;
      for (let i = 1; i < s.length - 1; i += 1) {
        const mx = (s[i][0] + s[i + 1][0]) / 2;
        const my = (s[i][1] + s[i + 1][1]) / 2;
        d += ` Q${s[i][0].toFixed(2)} ${s[i][1].toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
      }
      const last = s[s.length - 1];
      return `${d} L${last[0].toFixed(2)} ${last[1].toFixed(2)}`;
    })
    .join(' ');
}

/** Pages of a freshly opened PDF for the editor. */
export async function initialPages(bytes: Uint8Array, newId: () => string): Promise<EditPage[]> {
  const doc = await loadPdf(bytes);
  return doc.getPages().map((page, index) => {
    const { view } = viewTransform(page);
    return { id: newId(), index, rotate: 0, width: view.width, height: view.height };
  });
}

/** Quick check used by the apps: does the state change anything at all? */
export function hasEdits(state: EditState, original: EditPage[]) {
  if (Object.values(state.marks).some((m) => m.length)) return true;
  if (Object.keys(state.form).length || Object.keys(state.text ?? {}).length) return true;
  if (state.pages.length !== original.length) return true;
  return state.pages.some((p, i) => p.id !== original[i]?.id || p.rotate !== 0);
}
