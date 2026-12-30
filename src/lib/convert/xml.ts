/**
 * A small, forgiving XML reader for office files (PowerPoint, OpenDocument, EPUB packages). Hermes on the
 * phone has no DOMParser, so the converters use this on both platforms. Namespaces are kept in the names
 * ("a:t", "text:p"); entities and CDATA are decoded; comments, processing instructions and DOCTYPEs are skipped.
 */

export type XmlNode = XmlElement | string;
export type XmlElement = { name: string; attrs: Record<string, string>; children: XmlNode[] };

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const ATTR = /([^\s=/>]+)\s*(?:=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;

export function parseXml(xml: string): XmlElement {
  const root: XmlElement = { name: '#root', attrs: {}, children: [] };
  const stack: XmlElement[] = [root];
  let i = 0;
  const n = xml.length;
  while (i < n) {
    const lt = xml.indexOf('<', i);
    if (lt < 0) {
      pushText(stack[stack.length - 1], xml.slice(i));
      break;
    }
    if (lt > i) pushText(stack[stack.length - 1], xml.slice(i, lt));
    if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt + 4);
      i = end < 0 ? n : end + 3;
      continue;
    }
    if (xml.startsWith('<![CDATA[', lt)) {
      const end = xml.indexOf(']]>', lt + 9);
      const text = xml.slice(lt + 9, end < 0 ? n : end);
      stack[stack.length - 1].children.push(text);
      i = end < 0 ? n : end + 3;
      continue;
    }
    if (xml.startsWith('<!DOCTYPE', lt)) {
      // It may carry its own declarations in [ … ], with tags of their own.
      const end = /^<!DOCTYPE(?:[^[>"']|"[^"]*"|'[^']*')*(?:\[[\s\S]*?\]\s*)?>/.exec(xml.slice(lt, lt + 65536))?.[0].length;
      const gt = xml.indexOf('>', lt + 2);
      i = end ? lt + end : gt < 0 ? n : gt + 1;
      continue;
    }
    if (xml[lt + 1] === '?' || xml[lt + 1] === '!') {
      const end = xml.indexOf('>', lt + 2);
      i = end < 0 ? n : end + 1;
      continue;
    }
    const gt = findTagEnd(xml, lt + 1);
    if (gt < 0) break;
    const raw = xml.slice(lt + 1, gt);
    i = gt + 1;
    if (raw[0] === '/') {
      const name = raw.slice(1).trim();
      // Close up to the matching element (tolerates unclosed tags).
      for (let k = stack.length - 1; k > 0; k -= 1) {
        if (stack[k].name === name) {
          stack.length = k;
          break;
        }
      }
      continue;
    }
    const selfClosing = raw.endsWith('/');
    const body = selfClosing ? raw.slice(0, -1) : raw;
    const space = body.search(/\s/);
    const name = space < 0 ? body : body.slice(0, space);
    const attrs: Record<string, string> = {};
    if (space >= 0) {
      ATTR.lastIndex = 0;
      const rest = body.slice(space);
      let m: RegExpExecArray | null;
      while ((m = ATTR.exec(rest))) {
        const v = m[2] ?? '';
        attrs[m[1]] = decodeEntities(v[0] === '"' || v[0] === "'" ? v.slice(1, -1) : v);
      }
    }
    const el: XmlElement = { name, attrs, children: [] };
    stack[stack.length - 1].children.push(el);
    if (!selfClosing) stack.push(el);
  }
  return root;
}

function findTagEnd(xml: string, from: number) {
  let quote = '';
  for (let k = from; k < xml.length; k += 1) {
    const c = xml[k];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '>') return k;
  }
  return -1;
}

function pushText(parent: XmlElement, text: string) {
  if (text) parent.children.push(decodeEntities(text));
}

/* ------------------------------------------------------------------ queries */

/** Local name without the namespace prefix. */
export const local = (name: string) => name.slice(name.indexOf(':') + 1);

export const elements = (el: XmlElement | undefined): XmlElement[] => (el ? (el.children.filter((c) => typeof c !== 'string') as XmlElement[]) : []);

/** First child (by full or local name). */
export function child(el: XmlElement | undefined, name: string): XmlElement | undefined {
  if (!el) return undefined;
  const byLocal = !name.includes(':');
  for (const c of el.children) if (typeof c !== 'string' && (c.name === name || (byLocal && local(c.name) === name))) return c;
  return undefined;
}

export function children(el: XmlElement | undefined, name: string): XmlElement[] {
  const byLocal = !name.includes(':');
  return elements(el).filter((c) => c.name === name || (byLocal && local(c.name) === name));
}

/** Follows a path of child names: path(root, 'p:cSld', 'p:spTree'). */
export function path(el: XmlElement | undefined, ...names: string[]): XmlElement | undefined {
  let cur = el;
  for (const name of names) cur = child(cur, name);
  return cur;
}

/** Every descendant with this name, in document order. */
export function descendants(el: XmlElement | undefined, name: string, out: XmlElement[] = []): XmlElement[] {
  if (!el) return out;
  const byLocal = !name.includes(':');
  for (const c of el.children) {
    if (typeof c === 'string') continue;
    if (c.name === name || (byLocal && local(c.name) === name)) out.push(c);
    descendants(c, name, out);
  }
  return out;
}

export function textOf(el: XmlElement | undefined): string {
  if (!el) return '';
  return el.children.map((c) => (typeof c === 'string' ? c : textOf(c))).join('');
}

/** Attribute by full or local name. */
export function attr(el: XmlElement | undefined, name: string): string | undefined {
  if (!el) return undefined;
  if (name in el.attrs) return el.attrs[name];
  if (!name.includes(':')) for (const k of Object.keys(el.attrs)) if (local(k) === name) return el.attrs[k];
  return undefined;
}
