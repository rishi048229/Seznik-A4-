import { escapeHtml } from '@/lib/documents/html';

import { MARGIN_MM, decodeText, docHtml, sanitizeHtml, type DocOptions } from './doc-html';
import { rtfPages, simpleRtfHtml } from './rtf';
import { descendants, parseXml, textOf } from './xml';
import { dirOf, imageDataUri, imageMime, openZip, resolvePath } from './zip';

/**
 * OpenDocument text (.odt), RTF, EPUB e-books and SVG drawings → A4 HTML, shared by the phone and the
 * website. Like Word to PDF, the structure comes across (headings, paragraphs, bold/italic, lists, tables,
 * pictures); exact page layout, fonts and spacing follow our A4 stylesheet.
 */

/* ------------------------------------------------------------------ OpenDocument (.odt) */

/** ODT → A4 pages that keep the document's own layout. Options left out (margin, fontPt, font) follow the file. */
export async function odtToHtml(bytes: Uint8Array, options: DocOptions = {}): Promise<{ html: string; title: string; notes: string[]; landscape: boolean }> {
  const { odtPages } = await import('./odt');
  return odtPages(bytes, options);
}

/* ------------------------------------------------------------------ RTF */

/**
 * RTF → A4 pages that keep the document's own layout: fonts, sizes, colours, indents, tabs, tables, page size
 * and margins, headers, pictures and text boxes. Options left out (margin, fontPt, font) follow the file.
 */
export async function rtfToPages(rtf: string, options: DocOptions = {}): Promise<{ html: string; notes: string[]; landscape: boolean }> {
  try {
    return await rtfPages(rtf, options);
  } catch (error) {
    if (!/^\s*\{\\rtf/.test(rtf)) throw error;
    return { html: simpleRtfHtml(rtf, options), notes: ['This file has an unusual layout, so it was converted in a simpler form. Check the pictures before printing.'], landscape: false };
  }
}

/** RTF in one step, in our plain document look (text, tables and pictures; not the page layout). Prefer rtfToPages. */
export function rtfToHtml(rtf: string, options: DocOptions = {}): string {
  return simpleRtfHtml(rtf, options);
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
  const opfPath = container ? descendants(parseXml(container), 'rootfile')[0]?.attrs['full-path'] : Object.keys(files.zip.files).find((name) => /\.opf$/i.test(name));
  if (!opfPath) throw new Error('This is not an EPUB e-book (no package file found).');
  const opfText = await files.text(opfPath);
  if (!opfText) throw new Error('This e-book is missing its package file.');
  const lock = (await files.text('META-INF/encryption.xml')) ?? '';
  // Scrambled fonts are common and harmless; scrambled chapters mean copy protection.
  if (/CipherReference[^>]*URI\s*=\s*["'][^"']*\.(x?html?|xml|opf)["']/i.test(lock)) throw new Error('This e-book is copy-protected (DRM) and cannot be converted.');
  const opf = parseXml(opfText);
  const base = dirOf(opfPath);
  const manifest = new Map<string, BookItem>();
  for (const item of descendants(opf, 'item')) if (item.attrs.id) manifest.set(item.attrs.id, { href: resolvePath(base, decodePath(item.attrs.href ?? '')), type: item.attrs['media-type'] ?? '', props: item.attrs.properties ?? '' });
  const inSpine = descendants(opf, 'itemref')
    .filter((r) => r.attrs.linear !== 'no')
    .map((r) => manifest.get(r.attrs.idref ?? ''))
    .filter((m): m is BookItem => !!m);
  const spine = inSpine.length ? inSpine : Array.from(manifest.values()).filter((m) => /html/.test(m.type));
  const title = textOf(descendants(opf, 'dc:title')[0] ?? descendants(opf, 'title')[0]).trim();
  const author = descendants(opf, 'dc:creator').map((c) => textOf(c).trim()).filter(Boolean).join(', ');
  const notes = new Set<string>();
  const images = new Map<string, string | null>();
  const picture = async (path: string) => {
    if (!images.has(path)) {
      const uri = imageMime(path) || /\.(emf|wmf)$/i.test(path) ? await imageDataUri(files, path) : null;
      const type = Array.from(manifest.values()).find((m) => m.href === path)?.type;
      const b64 = !uri && type?.startsWith('image/') ? await files.base64(path) : null;
      images.set(path, uri ?? (b64 ? `data:${type};base64,${b64}` : null));
    }
    return images.get(path) ?? null;
  };
  /** Each style sheet of the book gets a class, so chapters keep their own. */
  const sheets = new Map<string, { name: string; css: string }>();
  const sheet = (key: string, text: string) => {
    let s = sheets.get(key);
    if (!s) {
      const name = `k${sheets.size + 1}`;
      s = { name, css: bookCss(text, `.${name}`) };
      sheets.set(key, s);
    }
    return s.name;
  };
  if (/pre-paginated/.test(opfText)) notes.add('This book has fixed pages (like a comic or a picture book). Its text and pictures are printed one after another.');

  const chapters: string[] = [];
  let firstIsCover = false;
  for (const item of spine) {
    if (item.type.startsWith('image/')) {
      const uri = await picture(item.href);
      if (uri) chapters.push(`<section class="chapter"><img src="${uri}" alt=""></section>`);
      continue;
    }
    if (!/html|xml/.test(item.type)) continue;
    const bytesOf = await files.bytes(item.href);
    if (!bytesOf) continue;
    const xhtml = decodeText(bytesOf);
    const dir = dirOf(item.href);
    const head = /<head\b[\s\S]*?<\/head\s*>/i.exec(xhtml)?.[0] ?? '';
    const names: string[] = [];
    for (const link of head.match(/<link\b[^>]*>/gi) ?? []) {
      const href = /href\s*=\s*["']([^"']+)["']/i.exec(link)?.[1];
      if (!href || !/stylesheet/i.test(link) || /alternate/i.test(link)) continue;
      const path = resolvePath(dir, decodePath(href));
      const text = sheets.has(path) ? '' : await files.text(path);
      if (text !== null) names.push(sheet(path, text));
    }
    for (const style of head.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) names.push(sheet(style[1], style[1]));

    const open = /<body\b([^>]*)>/i.exec(xhtml);
    const end = xhtml.search(/<\/body\s*>/i);
    let body = open ? xhtml.slice(open.index + open[0].length, end < 0 ? undefined : end) : xhtml.replace(head, '');
    // XHTML may close any tag at once (<a id="p1"/>), which HTML reads as left open.
    body = body.replace(/<([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)\/>/gi, (m, tag: string, attrs: string) => (/^(img|br|hr|input|wbr|col|area|source|track|embed|param)$/i.test(tag) ? m : `<${tag}${attrs}></${tag}>`));
    // Pictures go inside the page, since their paths mean nothing outside the book.
    const tags = new Set(body.match(/<(?:[\w-]+:)?(?:img|image|source)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi) ?? []);
    for (const tag of tags) {
      const src = /\s(src|xlink:href|href)\s*=\s*("([^"]*)"|'([^']*)')/i.exec(tag);
      const target = src ? (src[3] ?? src[4]) : '';
      if (!src || /^data:/i.test(target)) continue;
      const uri = /^[a-z]+:/i.test(target) ? null : await picture(resolvePath(dir, decodePath(target.split('#')[0])));
      if (!uri) notes.add('Some pictures could not be read and were left out.');
      const next = uri ? tag.replace(src[0], () => ` ${src[1]}="${uri}"`).replace(/\ssrcset\s*=\s*("[^"]*"|'[^']*')/i, '') : '';
      body = body.split(tag).join(next);
    }
    // Links between chapters do not work on paper.
    body = body.replace(/<a\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi, (_, attrs: string) => `<span${attrs.replace(/\s(href|target|rel|type)\s*=\s*("[^"]*"|'[^']*')/gi, '')}>`).replace(/<\/a\s*>/gi, '</span>');
    // A picture alone in its paragraph stands in the middle of the page.
    body = body.replace(/<(p|div|figure)\b((?:"[^"]*"|'[^']*'|[^'">])*)>(\s*(?:<span[^>]*>\s*)?<img\b(?:"[^"]*"|'[^']*'|[^'">])*>(?:\s*<\/span>)?\s*)<\/\1\s*>/gi, '<$1$2><span class="plate">$3</span></$1>');
    // The chapter starts a page already: a break asked for by its first heading would leave an empty one.
    const start = /^(?:\s|<!--[\s\S]*?-->|<(?!img|svg)(?:"[^"]*"|'[^']*'|[^'">])*>)*/i.exec(body)?.[0] ?? '';
    body = start.replace(/<([a-z][\w-]*)/gi, '<$1 data-first') + body.slice(start.length);
    const words = body.replace(/<style[\s\S]*?<\/style\s*>/gi, '').replace(/<[^>]+>/g, '').replace(/&nbsp;|&#160;|\s/g, '');
    const drawn = /<img|<svg/i.test(body);
    if (!words && !drawn) continue;
    if (!chapters.length && !words) firstIsCover = true;
    const own = /class\s*=\s*["']([^"']*)["']/i.exec(open?.[1] ?? '')?.[1].replace(/[<>"]/g, '') ?? '';
    const dirAttr = /\sdir\s*=\s*["']rtl["']/i.test(open?.[1] ?? '') ? ' dir="rtl"' : '';
    chapters.push(`<section class="chapter ${names.join(' ')}${words ? '' : ' picture'}"${dirAttr}><div class="book-body ${own}">${body}</div></section>`);
  }
  if (!chapters.length) throw new Error('This e-book has no readable chapters.');
  // The book's own cover picture, or a plain title page when it has none.
  const coverId = descendants(opf, 'meta').find((m) => m.attrs.name === 'cover')?.attrs.content;
  const coverItem = Array.from(manifest.values()).find((m) => /\bcover-image\b/.test(m.props)) ?? (coverId ? manifest.get(coverId) : undefined);
  const coverUri = !firstIsCover && coverItem ? await picture(coverItem.href) : null;
  const cover = firstIsCover ? '' : coverUri ? `<header class="book-cover"><img src="${coverUri}" alt=""></header>` : `<header class="book-cover"><h1>${escapeHtml(title || 'E-book')}</h1>${author ? `<p>${escapeHtml(author)}</p>` : ''}</header>`;
  const tall = 297 - 2 * MARGIN_MM[options.margin ?? 'normal'] - 2;
  const css = `
    .chapter h1, .chapter h2 { border: 0; padding: 0; }
    .chapter p { text-align: justify; }
    ${Array.from(sheets.values()).map((s) => s.css).join('\n')}
    .book-cover { text-align: center; padding-top: ${coverUri ? '0' : '30%'}; break-after: page; }
    .book-cover h1 { border: 0; font-size: 2.4em; }
    .chapter { display: flow-root; }
    .chapter + .chapter { break-before: page; }
    .chapter [data-first] { break-before: auto !important; }
    .chapter img, .chapter svg, .book-cover img { max-width: 100% !important; max-height: ${tall}mm !important; break-inside: avoid; }
    .chapter img { height: auto; vertical-align: middle; object-fit: contain; }
    .plate { display: block; text-align: center; text-indent: 0; }
    .picture { text-align: center; }
    .picture svg, .picture img { display: block; margin: 0 auto; }
    .picture svg { width: 100%; height: ${tall}mm; }
    .book-body { margin: 0 !important; padding: 0 !important; }
  `;
  return { html: docHtml(sanitizeHtml(cover + chapters.join('')), { font: 'serif', ...options }, css), title, chapters: chapters.length, notes: Array.from(notes) };
}

type BookItem = { href: string; type: string; props: string };

function decodePath(path: string) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/** What a book's style sheet may change on paper: how text looks and sits, not where boxes float over the page. */
const BOOK_PROPS = /^(font-(style|weight|variant|size)|text-(align|align-last|indent|decoration|decoration-line|transform)|margin(-(top|right|bottom|left))?|padding(-(top|right|bottom|left))?|border(-(top|right|bottom|left|width|style|color|collapse|spacing))*|letter-spacing|word-spacing|line-height|list-style(-type)?|vertical-align|display|width|max-width|float|clear|white-space|(page-)?break-(before|after|inside)|direction|color|background-color)$/;

/** A book's style sheet kept to its own chapters (`scope`), without page rules, fonts and screen layouts. */
export function bookCss(text: string, scope: string): string {
  const out: string[] = [];
  const read = (css: string) => {
    let i = 0;
    while (i < css.length) {
      const open = css.indexOf('{', i);
      if (open < 0) return;
      let depth = 1;
      let end = open + 1;
      while (end < css.length && depth) {
        if (css[end] === '{') depth += 1;
        else if (css[end] === '}') depth -= 1;
        end += 1;
      }
      const selector = css.slice(i, open).replace(/^[\s\S]*;/, '').trim();
      const inside = css.slice(open + 1, end - 1);
      i = end;
      if (selector[0] === '@') {
        if (/^@media\b/i.test(selector) && !/screen|speech|amzn|orientation|width|dark/i.test(selector)) read(inside);
        continue;
      }
      const rules = inside
        .split(/;(?![^(]*\))/)
        .map((d) => {
          const at = d.indexOf(':');
          const name = d.slice(0, at).trim().toLowerCase();
          let value = d.slice(at + 1).trim();
          if (at < 0 || !value || !BOOK_PROPS.test(name) || /url\(|expression|javascript|[<>]/i.test(value)) return '';
          if (name === 'display' && !/^(none|block|inline|inline-block|list-item|table(-\w+)*)\b/.test(value)) return '';
          if (/^(margin|text-indent)/.test(name) && /(^|\s)-/.test(value) && name !== 'text-indent') return '';
          // Sizes in the book's screen pixels and points would ignore the text size chosen for the page.
          if (name === 'font-size') value = value.replace(/^([\d.]+)(px|pt)/i, (_, n: string, u: string) => `${Math.round((Number(n) / (/px/i.test(u) ? 16 : 12)) * 100) / 100}em`);
          if (name === 'line-height' && /px|pt/i.test(value)) return '';
          return `${name}:${value}`;
        })
        .filter(Boolean);
      if (!rules.length) continue;
      const scoped = selector
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && !/[<>{}]|::?(before|after|hover|focus|active)/i.test(s.replace(/\s*>\s*/g, ' ')))
        .map((s) => {
          const inner = s.replace(/^html\b\s*/i, '');
          return /^body\b/i.test(inner) ? `${scope} .book-body${inner.slice(4)}` : inner ? `${scope} ${inner}` : `${scope} .book-body`;
        });
      if (scoped.length) out.push(`${scoped.join(', ')} { ${rules.join('; ')} }`);
    }
  };
  read(text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(charset|import|namespace)[^;{]*;/gi, '').replace(/<!--|-->/g, ''));
  return out.join('\n');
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
  // Illustrator and Corel write shorthand names in the DOCTYPE and use them all over the file.
  const doctype = /<!DOCTYPE(?:[^[>"']|"[^"]*"|'[^']*')*(?:\[([\s\S]*?)\]\s*)?>/i.exec(svg);
  let source = svg.replace(/^\uFEFF/, '').replace(/<\?xml[\s\S]*?\?>/g, '');
  if (doctype) source = source.replace(doctype[0], '');
  for (const m of (doctype?.[1] ?? '').matchAll(/<!ENTITY\s+([\w.-]+)\s+(?:"([^"]*)"|'([^']*)')/g)) if ((m[2] ?? m[3]).length < 500) source = source.split(`&${m[1]};`).join(m[2] ?? m[3]);
  // Some programs put a prefix on every tag (<svg:path>), which a web page does not understand.
  if (!/<svg[\s>]/i.test(source)) source = source.replace(/<(\/?)svg:/g, '<$1');
  const clean = sanitizeHtml(source);
  if (!/<svg\b/i.test(clean)) throw new Error('This is not an SVG drawing.');
  const size = svgSize(clean);
  const landscape = options.landscape ?? (size ? size.width > size.height * 1.05 : false);
  // Give the drawing a viewBox so it scales, then let CSS size it.
  let tag = /<svg\b[^>]*>/i.exec(clean)![0];
  let fixed = tag;
  if (size && !/\sviewBox\s*=/i.test(tag)) fixed = fixed.replace(/<svg\b/i, `<svg viewBox="0 0 ${size.width} ${size.height}"`);
  if (options.fit !== 'actual') fixed = fixed.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/(style\s*=\s*["'][^"']*)/i, (style) => style.replace(/(^|[\s;"'])(?:min-|max-)?(?:width|height)\s*:[^;"']*/gi, '$1'));
  tag = fixed;
  const body = clean.replace(/<svg\b[^>]*>/i, tag);
  const css = `
    .drawing { display: flex; align-items: center; justify-content: center; height: calc(${landscape ? 210 : 297}mm - 2 * var(--m) - 1mm); }
    .drawing svg { ${options.fit === 'actual' ? 'max-width: 100%; max-height: 100%;' : 'width: 100%; height: 100%;'} overflow: visible; }
  `;
  const margin = MARGIN_MM[options.margin ?? 'narrow'];
  const html = docHtml(`<div class="drawing" style="--m:${margin}mm">${body}</div>`, { ...options, landscape, margin: options.margin ?? 'narrow' }, css);
  return { html, landscape };
}
