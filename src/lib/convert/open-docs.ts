import { escapeHtml } from '@/lib/documents/html';

import { docHtml, sanitizeHtml, type DocOptions } from './doc-html';
import { child, children, descendants, elements, parseXml, textOf, type XmlElement } from './xml';
import { dirOf, imageDataUri, imageMime, openZip, resolvePath } from './zip';

/**
 * OpenDocument text (.odt), RTF, EPUB e-books and SVG drawings → A4 HTML, shared by the phone and the
 * website. Like Word to PDF, the structure comes across (headings, paragraphs, bold/italic, lists, tables,
 * pictures); exact page layout, fonts and spacing follow our A4 stylesheet.
 */

/* ------------------------------------------------------------------ OpenDocument (.odt) */

type OdtStyle = { bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; align?: string; color?: string; pageBreak?: boolean; parent?: string; listOrdered?: boolean };

function readOdtStyles(root: XmlElement | undefined, into: Map<string, OdtStyle>) {
  for (const s of descendants(root, 'style')) {
    if (s.name !== 'style:style') continue;
    const name = s.attrs['style:name'];
    if (!name) continue;
    const t = child(s, 'style:text-properties');
    const p = child(s, 'style:paragraph-properties');
    const style: OdtStyle = { parent: s.attrs['style:parent-style-name'] };
    if (t) {
      if (/bold|[6-9]00/.test(t.attrs['fo:font-weight'] ?? '')) style.bold = true;
      if (t.attrs['fo:font-style'] === 'italic') style.italic = true;
      const u = t.attrs['style:text-underline-style'];
      if (u && u !== 'none') style.underline = true;
      const st = t.attrs['style:text-line-through-style'];
      if (st && st !== 'none') style.strike = true;
      const color = t.attrs['fo:color'];
      if (color && /^#[0-9a-f]{6}$/i.test(color) && color.toLowerCase() !== '#000000') style.color = color;
    }
    if (p) {
      const align = p.attrs['fo:text-align'];
      if (align) style.align = align === 'start' ? 'left' : align === 'end' ? 'right' : align;
      if (p.attrs['fo:break-before'] === 'page') style.pageBreak = true;
    }
    into.set(name, style);
  }
  for (const l of descendants(root, 'list-style')) {
    const name = l.attrs['style:name'];
    if (name) into.set(`list:${name}`, { listOrdered: !!child(l, 'text:list-level-style-number') && !child(l, 'text:list-level-style-bullet') });
  }
}

function resolveOdt(styles: Map<string, OdtStyle>, name: string | undefined): OdtStyle {
  const out: OdtStyle = {};
  const seen = new Set<string>();
  let cur = name;
  const chain: OdtStyle[] = [];
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const s = styles.get(cur);
    if (!s) break;
    chain.unshift(s);
    cur = s.parent;
  }
  for (const s of chain) Object.assign(out, Object.fromEntries(Object.entries(s).filter(([k, v]) => k !== 'parent' && v !== undefined)));
  return out;
}

function inlineCss(s: OdtStyle) {
  return `${s.bold ? 'font-weight:700;' : ''}${s.italic ? 'font-style:italic;' : ''}${s.underline || s.strike ? `text-decoration:${[s.underline ? 'underline' : '', s.strike ? 'line-through' : ''].filter(Boolean).join(' ')};` : ''}${s.color ? `color:${s.color};` : ''}`;
}

export async function odtToHtml(bytes: Uint8Array, options: DocOptions = {}): Promise<{ html: string; title: string; notes: string[] }> {
  const files = await openZip(bytes, 'This OpenDocument file');
  const content = await files.text('content.xml');
  if (!content) throw new Error('This is not an OpenDocument text (.odt) file.');
  const doc = parseXml(content);
  const styles = new Map<string, OdtStyle>();
  const stylesXml = await files.text('styles.xml');
  if (stylesXml) readOdtStyles(parseXml(stylesXml), styles);
  readOdtStyles(descendants(doc, 'automatic-styles')[0], styles);
  const notes = new Set<string>();
  const images = new Map<string, string | null>();

  const inline = async (el: XmlElement): Promise<string> => {
    const out: string[] = [];
    for (const c of el.children) {
      if (typeof c === 'string') {
        out.push(escapeHtml(c));
        continue;
      }
      switch (c.name) {
        case 'text:s':
          out.push('&nbsp;'.repeat(Math.max(1, Number(c.attrs['text:c'] ?? 1))));
          break;
        case 'text:tab':
          out.push('&emsp;');
          break;
        case 'text:line-break':
          out.push('<br>');
          break;
        case 'text:span': {
          const s = resolveOdt(styles, c.attrs['text:style-name']);
          const css = inlineCss(s);
          const inner = await inline(c);
          out.push(css ? `<span style="${css}">${inner}</span>` : inner);
          break;
        }
        case 'text:a':
          out.push(`<u>${await inline(c)}</u>`);
          break;
        case 'text:note':
        case 'office:annotation':
          break;
        case 'draw:frame': {
          const img = child(c, 'draw:image');
          const href = img?.attrs['xlink:href'];
          if (href && !/^https?:/i.test(href)) {
            if (!images.has(href)) images.set(href, await imageDataUri(files, href.replace(/^\.\//, '')));
            const uri = images.get(href);
            const w = c.attrs['svg:width'];
            if (uri) out.push(`<img src="${uri}" alt=""${w ? ` style="width:${w};max-width:100%;height:auto"` : ''}>`);
            else notes.add('Some pictures are in a format that cannot be shown and were left out.');
          } else {
            const text = descendants(c, 'text:p').map((p) => textOf(p)).join(' ');
            if (text.trim()) out.push(`<span>${escapeHtml(text)}</span>`);
          }
          break;
        }
        default:
          out.push(await inline(c));
      }
    }
    return out.join('');
  };

  const block = async (el: XmlElement, listDepth = 0): Promise<string> => {
    switch (el.name) {
      case 'text:h': {
        const level = Math.min(6, Math.max(1, Number(el.attrs['text:outline-level'] ?? 1)));
        const s = resolveOdt(styles, el.attrs['text:style-name']);
        return `<h${level}${s.pageBreak ? ' class="page-break-before"' : ''}>${await inline(el)}</h${level}>`;
      }
      case 'text:p': {
        const s = resolveOdt(styles, el.attrs['text:style-name']);
        const inner = await inline(el);
        const css = `${s.align && s.align !== 'left' ? `text-align:${s.align};` : ''}${inlineCss(s)}`;
        if (/^(Title)$/i.test(el.attrs['text:style-name'] ?? '')) return `<h1 class="title">${inner}</h1>`;
        return `<p${s.pageBreak ? ' class="page-break-before"' : ''}${css ? ` style="${css}"` : ''}>${inner || '&nbsp;'}</p>`;
      }
      case 'text:list': {
        const style = el.attrs['text:style-name'];
        const ordered = style ? !!styles.get(`list:${style}`)?.listOrdered : false;
        const items: string[] = [];
        for (const item of children(el, 'list-item')) {
          const parts: string[] = [];
          for (const c of elements(item)) parts.push(c.name === 'text:p' ? await inline(c) : await block(c, listDepth + 1));
          items.push(`<li>${parts.join('')}</li>`);
        }
        const tag = ordered ? 'ol' : 'ul';
        return `<${tag}>${items.join('')}</${tag}>`;
      }
      case 'table:table': {
        const rows: string[] = [];
        const walk = async (parent: XmlElement, head: boolean) => {
          for (const c of elements(parent)) {
            if (c.name === 'table:table-header-rows') await walk(c, true);
            else if (c.name === 'table:table-rows' || c.name === 'table:table-row-group') await walk(c, head);
            else if (c.name === 'table:table-row') {
              const cells: string[] = [];
              for (const cell of elements(c)) {
                if (cell.name !== 'table:table-cell') continue;
                const span = cell.attrs['table:number-columns-spanned'];
                const inner: string[] = [];
                for (const p of elements(cell)) inner.push(await block(p, listDepth));
                const tag = head ? 'th' : 'td';
                cells.push(`<${tag}${span && span !== '1' ? ` colspan="${span}"` : ''}>${inner.join('')}</${tag}>`);
              }
              rows.push(`<tr>${cells.join('')}</tr>`);
            }
          }
        };
        await walk(el, false);
        return `<table>${rows.join('')}</table>`;
      }
      case 'text:section':
      case 'text:index-body':
      case 'text:table-of-content': {
        const parts: string[] = [];
        for (const c of elements(el)) parts.push(await block(c, listDepth));
        return parts.join('');
      }
      case 'text:soft-page-break':
      case 'text:sequence-decls':
      case 'office:forms':
      case 'text:variable-decls':
      case 'text:tracked-changes':
        return '';
      default:
        return '';
    }
  };

  const body = descendants(doc, 'office:text')[0];
  if (!body) throw new Error('This OpenDocument file has no text. Spreadsheets (.ods) go in Excel / CSV to PDF.');
  const parts: string[] = [];
  for (const c of elements(body)) parts.push(await block(c));
  const meta = await files.text('meta.xml');
  const title = meta ? textOf(descendants(parseXml(meta), 'dc:title')[0]).trim() : '';
  const css = `.title { border: 0; text-align: center; } .page-break-before { break-before: page; }`;
  return { html: docHtml(sanitizeHtml(parts.join('') || '<p>(This document has no text.)</p>'), options, css), title, notes: Array.from(notes) };
}

/* ------------------------------------------------------------------ RTF */

/** Groups whose text is not part of the document body. */
const RTF_SKIP = new Set(['fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'header', 'footer', 'headerl', 'headerr', 'footerl', 'footerr', 'footnote', 'listtable', 'listoverridetable', 'rsidtbl', 'generator', 'xmlnstbl', 'themedata', 'colorschememapping', 'datastore', 'latentstyles', 'pgdsctbl', 'object', 'fldinst', 'bkmkstart', 'bkmkend', 'field-inst', 'nonshppict', 'shp', 'filetbl', 'revtbl', 'mmathPr']);

const CP1252: Record<number, string> = { 0x80: '€', 0x82: '‚', 0x83: 'ƒ', 0x84: '„', 0x85: '…', 0x86: '†', 0x87: '‡', 0x88: 'ˆ', 0x89: '‰', 0x8a: 'Š', 0x8b: '‹', 0x8c: 'Œ', 0x8e: 'Ž', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—', 0x98: '˜', 0x99: '™', 0x9a: 'š', 0x9b: '›', 0x9c: 'œ', 0x9e: 'ž', 0x9f: 'Ÿ' };

type RtfState = { bold: boolean; italic: boolean; underline: boolean; skip: boolean; uc: number; align: string };

/** RTF → paragraphs of styled runs → HTML. Handles bold/italic/underline, alignment, tabs, Unicode and code-page characters. */
export function rtfToHtml(rtf: string, options: DocOptions = {}): string {
  if (!/^\s*\{\\rtf/.test(rtf)) throw new Error('This is not an RTF file.');
  const stack: RtfState[] = [];
  let st: RtfState = { bold: false, italic: false, underline: false, skip: false, uc: 1, align: 'left' };
  const paras: { align: string; runs: string[]; table?: boolean }[] = [];
  let para: { align: string; runs: string[]; table?: boolean } = { align: 'left', runs: [] };
  let row: string[] | null = null;
  let cell: string[] = [];
  const rows: string[][] = [];
  let pendingSkip = 0;
  const emit = (text: string) => {
    if (st.skip || !text) return;
    if (pendingSkip > 0) {
      const drop = Math.min(pendingSkip, text.length);
      pendingSkip -= drop;
      text = text.slice(drop);
      if (!text) return;
    }
    const css = `${st.bold ? 'font-weight:700;' : ''}${st.italic ? 'font-style:italic;' : ''}${st.underline ? 'text-decoration:underline;' : ''}`;
    const html = escapeHtml(text).replace(/\t/g, '&emsp;');
    const out = css ? `<span style="${css}">${html}</span>` : html;
    if (row) cell.push(out);
    else para.runs.push(out);
  };
  const endPara = () => {
    if (row) {
      cell.push('<br>');
      return;
    }
    paras.push(para);
    para = { align: st.align, runs: [] };
  };
  const flushTable = () => {
    if (!rows.length) return;
    paras.push({ align: 'left', runs: [`<table>${rows.map((r) => `<tr>${r.map((c) => `<td>${c.replace(/(<br>)+$/, '')}</td>`).join('')}</tr>`).join('')}</table>`], table: true });
    rows.length = 0;
  };
  let i = 0;
  const n = rtf.length;
  let text = '';
  const flushText = () => {
    if (text) emit(text);
    text = '';
  };
  while (i < n) {
    const c = rtf[i];
    if (c === '{') {
      flushText();
      stack.push({ ...st });
      i += 1;
      // {\*\destination …} is ignorable.
      if (rtf.startsWith('\\*', i)) st.skip = true;
      continue;
    }
    if (c === '}') {
      flushText();
      st = stack.pop() ?? st;
      i += 1;
      continue;
    }
    if (c === '\r' || c === '\n') {
      i += 1;
      continue;
    }
    if (c !== '\\') {
      text += c;
      i += 1;
      continue;
    }
    // Control word or symbol. Text before it goes out first (a \u skip count applies to what follows).
    flushText();
    const next = rtf[i + 1];
    if (next === '\\' || next === '{' || next === '}') {
      text += next;
      i += 2;
      continue;
    }
    if (next === "'") {
      const code = parseInt(rtf.slice(i + 2, i + 4), 16);
      if (pendingSkip > 0) pendingSkip -= 1;
      else text += CP1252[code] ?? String.fromCharCode(code);
      i += 4;
      continue;
    }
    if (next === '~') {
      text += '\u00a0';
      i += 2;
      continue;
    }
    if (next === '-' || next === '_') {
      i += 2;
      continue;
    }
    if (next === '*') {
      st.skip = true;
      i += 2;
      continue;
    }
    const m = /^([a-zA-Z]+)(-?\d+)? ?/.exec(rtf.slice(i + 1, i + 40));
    if (!m) {
      i += 2;
      continue;
    }
    flushText();
    i += 1 + m[0].length;
    const word = m[1];
    const param = m[2] !== undefined ? Number(m[2]) : null;
    if (RTF_SKIP.has(word)) {
      st.skip = true;
      continue;
    }
    switch (word) {
      case 'par':
      case 'line':
        if (word === 'line') {
          if (row) cell.push('<br>');
          else para.runs.push('<br>');
        } else endPara();
        break;
      case 'sect':
      case 'page':
        endPara();
        paras.push({ align: 'left', runs: ['<div class="page-break"></div>'] });
        break;
      case 'tab':
        emit('\t');
        break;
      case 'b':
        st.bold = param !== 0;
        break;
      case 'i':
        st.italic = param !== 0;
        break;
      case 'ul':
        st.underline = param !== 0;
        break;
      case 'ulnone':
        st.underline = false;
        break;
      case 'plain':
        st.bold = st.italic = st.underline = false;
        break;
      case 'pard':
        st.align = 'left';
        para.align = 'left';
        break;
      case 'qc':
      case 'qr':
      case 'qj':
        st.align = word === 'qc' ? 'center' : word === 'qr' ? 'right' : 'justify';
        para.align = st.align;
        break;
      case 'ql':
        st.align = para.align = 'left';
        break;
      case 'uc':
        st.uc = param ?? 1;
        break;
      case 'u': {
        let code = param ?? 0;
        if (code < 0) code += 65536;
        if (!st.skip) {
          if (row) cell.push(escapeHtml(String.fromCharCode(code)));
          else emit(String.fromCharCode(code));
        }
        pendingSkip = st.uc;
        break;
      }
      case 'emdash':
        emit('—');
        break;
      case 'endash':
        emit('–');
        break;
      case 'bullet':
        emit('•');
        break;
      case 'lquote':
        emit('‘');
        break;
      case 'rquote':
        emit('’');
        break;
      case 'ldblquote':
        emit('“');
        break;
      case 'rdblquote':
        emit('”');
        break;
      case 'trowd':
        if (!row) {
          if (para.runs.length) endPara();
          row = [];
        }
        break;
      case 'cell':
        if (row) {
          row.push(cell.join(''));
          cell = [];
        }
        break;
      case 'row':
        if (row) {
          rows.push(row);
          row = null;
          cell = [];
          // Another row may follow straight away.
          if (!/^\s*\\trowd/.test(rtf.slice(i, i + 200)) && !/^[\s{}]*\\trowd/.test(rtf.slice(i, i + 200))) flushTable();
        }
        break;
      default:
        break;
    }
  }
  flushText();
  if (para.runs.length) paras.push(para);
  flushTable();
  const body = paras
    .map((p) => (p.table || p.runs.join('').startsWith('<div class="page-break"') ? p.runs.join('') : `<p${p.align !== 'left' ? ` style="text-align:${p.align}"` : ''}>${p.runs.join('') || '&nbsp;'}</p>`))
    .join('');
  return docHtml(body || '<p>(This document has no text.)</p>', options);
}

/** RTF files are 7-bit text; read as Latin-1 so stray 8-bit bytes survive. */
export function rtfText(bytes: Uint8Array) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return out;
}

/* ------------------------------------------------------------------ EPUB */

export async function epubToHtml(bytes: Uint8Array, options: DocOptions = {}): Promise<{ html: string; title: string; chapters: number; notes: string[] }> {
  const files = await openZip(bytes, 'This e-book');
  const container = await files.text('META-INF/container.xml');
  const opfPath = container ? descendants(parseXml(container), 'rootfile')[0]?.attrs['full-path'] : undefined;
  if (!opfPath) throw new Error('This is not an EPUB e-book (no package file found).');
  const opfText = await files.text(opfPath);
  if (!opfText) throw new Error('This e-book is missing its package file.');
  if (files.has('META-INF/encryption.xml')) {
    const enc = (await files.text('META-INF/encryption.xml')) ?? '';
    if (/EncryptedData/.test(enc) && !/obfuscation/i.test(enc)) throw new Error('This e-book is copy-protected (DRM) and cannot be converted.');
  }
  const opf = parseXml(opfText);
  const base = dirOf(opfPath);
  const manifest = new Map<string, { href: string; type: string }>();
  for (const item of descendants(opf, 'item')) if (item.attrs.id) manifest.set(item.attrs.id, { href: resolvePath(base, decodeURIComponent(item.attrs.href ?? '')), type: item.attrs['media-type'] ?? '' });
  const spine = descendants(opf, 'itemref')
    .filter((r) => r.attrs.linear !== 'no')
    .map((r) => manifest.get(r.attrs.idref ?? ''))
    .filter((m): m is { href: string; type: string } => !!m && /html|xml/.test(m.type));
  const title = textOf(descendants(opf, 'dc:title')[0] ?? descendants(opf, 'title')[0]).trim();
  const author = textOf(descendants(opf, 'dc:creator')[0]).trim();
  const notes = new Set<string>();
  const images = new Map<string, string | null>();
  const chapters: string[] = [];
  for (const item of spine) {
    const xhtml = await files.text(item.href);
    if (!xhtml) continue;
    const bodyMatch = /<body[^>]*>([\s\S]*?)<\/body\s*>/i.exec(xhtml);
    let body = bodyMatch ? bodyMatch[1] : xhtml;
    const dir = dirOf(item.href);
    // Pictures: inline them, since the zip paths mean nothing outside the book.
    const srcs = new Set<string>();
    for (const m of body.matchAll(/(?:src|xlink:href|href)\s*=\s*"([^"#]+\.(?:png|jpe?g|gif|svg|webp|bmp))"/gi)) srcs.add(m[1]);
    for (const src of srcs) {
      const full = resolvePath(dir, decodeURIComponent(src));
      if (!images.has(full)) images.set(full, imageMime(full) ? await imageDataUri(files, full) : null);
      const uri = images.get(full);
      if (!uri) notes.add('Some pictures could not be read and were left out.');
      body = body.split(`"${src}"`).join(`"${uri ?? ''}"`);
    }
    // Links between chapters do not work on paper.
    body = body.replace(/<a\b[^>]*>/gi, '<span>').replace(/<\/a\s*>/gi, '</span>');
    if (body.replace(/<[^>]+>/g, '').trim() || /<img|<svg/i.test(body)) chapters.push(`<section class="chapter">${body}</section>`);
  }
  if (!chapters.length) throw new Error('This e-book has no readable chapters.');
  const cover = `<header class="book-cover"><h1>${escapeHtml(title || 'E-book')}</h1>${author ? `<p>${escapeHtml(author)}</p>` : ''}</header>`;
  const css = `
    .book-cover { text-align: center; padding-top: 30%; break-after: page; }
    .book-cover h1 { border: 0; font-size: 2.4em; }
    .chapter + .chapter { break-before: page; }
    .chapter img, .chapter svg { max-width: 100%; height: auto; display: block; margin: 0.6em auto; break-inside: avoid; }
    .chapter p { text-align: justify; }
  `;
  return { html: docHtml(sanitizeHtml(cover + chapters.join('')), { font: 'serif', ...options }, css), title, chapters: chapters.length, notes: Array.from(notes) };
}

/* ------------------------------------------------------------------ SVG */

/** Size an SVG asks for (width/height, else its viewBox), in its own units. */
export function svgSize(svg: string): { width: number; height: number } | null {
  const tag = /<svg\b[^>]*>/i.exec(svg)?.[0];
  if (!tag) return null;
  const num = (name: string) => {
    const m = new RegExp(`\\s${name}\\s*=\\s*["']\\s*([\\d.]+)(px|pt|mm|cm|in)?\\s*["']`, 'i').exec(tag);
    if (!m) return null;
    const k = { px: 1, pt: 4 / 3, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 }[(m[2] ?? 'px').toLowerCase() as 'px'] ?? 1;
    return Number(m[1]) * k;
  };
  const vb = /\sviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(tag);
  const width = num('width') ?? (vb ? Number(vb[1]) : null);
  const height = num('height') ?? (vb ? Number(vb[2]) : null);
  return width && height ? { width, height } : null;
}

/** An SVG drawing on an A4 page, as large as fits (turned sideways for wide drawings, unless told). */
export function svgToHtml(svg: string, options: DocOptions & { fit?: 'page' | 'actual' } = {}): { html: string; landscape: boolean } {
  const clean = sanitizeHtml(svg.replace(/^\uFEFF/, ''))
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject\s*>/gi, '');
  if (!/<svg\b/i.test(clean)) throw new Error('This is not an SVG drawing.');
  const size = svgSize(clean);
  const landscape = options.landscape ?? (size ? size.width > size.height * 1.05 : false);
  // Give the drawing a viewBox so it scales, then let CSS size it.
  let tag = /<svg\b[^>]*>/i.exec(clean)![0];
  let fixed = tag;
  if (size && !/\sviewBox\s*=/i.test(tag)) fixed = fixed.replace(/<svg\b/i, `<svg viewBox="0 0 ${size.width} ${size.height}"`);
  if (options.fit !== 'actual') fixed = fixed.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '');
  tag = fixed;
  const body = clean.replace(/<svg\b[^>]*>/i, tag);
  const css = `
    .drawing { display: flex; align-items: center; justify-content: center; height: calc(${landscape ? 210 : 297}mm - 2 * var(--m)); }
    .drawing svg { ${options.fit === 'actual' ? 'max-width: 100%; max-height: 100%;' : 'width: 100%; height: 100%;'} }
  `;
  const margin = { narrow: 8, normal: 14, wide: 22 }[options.margin ?? 'narrow'];
  const html = docHtml(`<div class="drawing" style="--m:${margin}mm">${body}</div>`, { ...options, landscape, margin: options.margin ?? 'narrow' }, css);
  return { html, landscape };
}
