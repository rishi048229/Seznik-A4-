import { escapeHtml, pageCss, wrapPrintHtml } from '@/lib/documents/html';

/**
 * The A4 look of every converted document (Markdown, Word, text, spreadsheets, pasted HTML), on the phone
 * and the website. Pure strings: no DOM, no React Native.
 */

export type DocMargin = 'narrow' | 'normal' | 'wide';
export const MARGIN_MM: Record<DocMargin, number> = { narrow: 8, normal: 14, wide: 22 };

export type DocOptions = {
  margin?: DocMargin;
  /** Base text size in pt. */
  fontPt?: number;
  /** 'serif' reads like a printed letter, 'sans' like a form. */
  font?: 'sans' | 'serif';
  landscape?: boolean;
};

const FONT_STACK = {
  sans: `"Inter", "Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", "Noto Sans Devanagari", Arial, sans-serif`,
  serif: `"Georgia", "Cambria", "Noto Serif", "Noto Serif Devanagari", "Times New Roman", serif`,
};

/** A clean print stylesheet: headings, lists, quotes, code blocks, tables, images, page breaks. */
export function docCss(options: DocOptions = {}) {
  const margin = MARGIN_MM[options.margin ?? 'normal'];
  const size = options.fontPt ?? 11;
  const page = options.landscape ? `@page { size: A4 landscape; margin: ${margin}mm; }` : pageCss(margin);
  return `
  ${page}
  body { padding: 0; font-family: ${FONT_STACK[options.font ?? 'sans']}; font-size: ${size}pt; line-height: 1.5; color: #111; }
  .doc > :first-child { margin-top: 0; }
  h1, h2, h3, h4, h5, h6 { font-family: ${FONT_STACK.sans}; line-height: 1.25; margin: 1.2em 0 0.45em; color: #000; }
  h1 { font-size: 1.9em; letter-spacing: -0.01em; padding-bottom: 0.2em; border-bottom: 2px solid #111; }
  h2 { font-size: 1.45em; padding-bottom: 0.15em; border-bottom: 1px solid #bbb; }
  h3 { font-size: 1.2em; }
  h4 { font-size: 1.05em; }
  h5, h6 { font-size: 1em; text-transform: uppercase; letter-spacing: 0.04em; }
  p { margin: 0 0 0.75em; }
  ul, ol { margin: 0 0 0.8em; padding-left: 1.6em; }
  li { margin: 0.2em 0; }
  li > p { margin: 0; }
  input[type=checkbox] { width: 0.9em; height: 0.9em; margin: 0 0.4em 0 0; vertical-align: -0.05em; }
  a { color: #000; text-decoration: underline; }
  blockquote { margin: 0 0 0.9em; padding: 0.4em 0 0.4em 1em; border-left: 3px solid #555; color: #333; }
  hr { border: 0; border-top: 1px solid #999; margin: 1.2em 0; }
  code { font-family: "JetBrains Mono", "Cascadia Mono", Consolas, "Courier New", monospace; font-size: 0.88em; background: #f1f1f1; border-radius: 3px; padding: 0.08em 0.3em; }
  pre { background: #f4f4f4; border: 1px solid #d0d0d0; border-radius: 6px; padding: 0.7em 0.9em; margin: 0 0 0.9em; line-height: 1.4; break-inside: avoid; }
  pre code { background: none; padding: 0; font-size: 0.85em; }
  table { border-collapse: collapse; width: 100%; margin: 0 0 1em; font-size: 0.92em; }
  th, td { border: 1px solid #777; padding: 0.35em 0.55em; text-align: left; vertical-align: top; }
  th { background: #ececec; font-weight: 700; }
  thead { display: table-header-group; }
  img { max-width: 100%; height: auto; }
  figure { margin: 0 0 1em; }
  .page-break { break-after: page; }
  .doc-title { font-size: 0.8em; color: #555; margin: 0 0 1.2em; text-transform: uppercase; letter-spacing: 0.06em; }
  `;
}

/** Wraps converted body HTML as a full A4 document. */
export function docHtml(body: string, options: DocOptions = {}, extraCss = '') {
  return wrapPrintHtml(`<main class="doc">${body}</main>`, docCss(options) + extraCss);
}

/**
 * Defence in depth for HTML that came from a file: no scripts, frames, plugins, event handlers or
 * javascript: links. The previews also show documents in sandboxed frames.
 */
export function sanitizeHtml(html: string) {
  return html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<(iframe|object|embed|frame|frameset|applet|base|meta|link)\b[^>]*>(?:[\s\S]*?<\/\1\s*>)?/gi, '')
    .replace(/<script\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src|xlink:href|action|formaction)\s*=\s*("|')\s*(javascript|vbscript):[^"']*\2/gi, '$1="#"')
    .replace(/(href|src)\s*=\s*(javascript|vbscript):[^\s>]+/gi, '$1="#"');
}

/** Plain text as a document, line by line. */
export function textToHtml(text: string, options: DocOptions & { mono?: boolean; title?: string } = {}) {
  const clean = text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
  const title = options.title ? `<p class="doc-title">${escapeHtml(options.title)}</p>` : '';
  const css = `.plain { white-space: pre-wrap; overflow-wrap: break-word; margin: 0; ${
    options.mono ? `font-family: "JetBrains Mono", Consolas, "Courier New", monospace; font-size: 0.92em;` : ''
  } }`;
  return docHtml(`${title}<div class="plain">${escapeHtml(clean)}</div>`, options, css);
}

/**
 * Pasted or uploaded HTML. A full document keeps its own styles (plus A4 and the safety rules);
 * a fragment gets the document look.
 */
export function htmlToPrintHtml(html: string, options: DocOptions = {}) {
  const safe = sanitizeHtml(html);
  if (!/<html[\s>]|<body[\s>]/i.test(safe)) return docHtml(safe, options);
  const page = /@page\b/i.test(safe) ? '' : `<style>${pageCss(MARGIN_MM[options.margin ?? 'normal'])} img { max-width: 100%; }</style>`;
  if (!page) return safe;
  return /<head[^>]*>/i.test(safe) ? safe.replace(/<head[^>]*>/i, (head) => head + page) : page + safe;
}

/** File name without its extension, for titles and output names. */
export function baseName(name: string) {
  return name.replace(/\.[^./\\]+$/, '').trim() || 'document';
}
