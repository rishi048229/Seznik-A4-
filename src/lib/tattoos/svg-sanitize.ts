/**
 * Makes an uploaded SVG safe to draw, with plain string work (no DOM), so the phone and the website share it.
 * Removes scripts, event handlers, foreign HTML, external references (links, remote images, fonts, @import),
 * DOCTYPE/ENTITY tricks and animation, then reads the drawing's size for sizing in cm.
 */

export type SafeSvg = {
  svg: string;
  /** Drawing size in its own units (viewBox, else width/height, else 1000 × 1000). */
  width: number;
  height: number;
};

const MAX_SVG_CHARS = 4_000_000;

const BLOCKED_ELEMENTS = ['script', 'foreignObject', 'iframe', 'object', 'embed', 'audio', 'video', 'canvas', 'animate', 'animateMotion', 'animateTransform', 'set', 'handler', 'listener'];

export function sanitizeSvg(input: string): SafeSvg {
  if (input.length > MAX_SVG_CHARS) throw new Error('This SVG is too large. Simplify it or export a PNG instead.');
  let svg = input.replace(/^\uFEFF/, '');
  // Comments, processing instructions, DOCTYPE and entity declarations (billion-laughs, external entities).
  svg = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/<\?[\s\S]*?\?>/g, '').replace(/<!DOCTYPE[\s\S]*?(\[[\s\S]*?\])?\s*>/gi, '').replace(/<!ENTITY[\s\S]*?>/gi, '');
  const start = svg.search(/<svg[\s>]/i);
  const end = svg.toLowerCase().lastIndexOf('</svg>');
  if (start < 0 || end < start) throw new Error('This file is not an SVG drawing.');
  svg = svg.slice(start, end + 6);

  for (const tag of BLOCKED_ELEMENTS) {
    svg = svg.replace(new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}\\s*>`, 'gi'), '').replace(new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi'), '');
  }
  // Event handlers (onload=, onclick=…), quoted or not.
  svg = svg.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Links and images may only point inside the drawing (#id) or be embedded images (data:image/…, not SVG in SVG).
  svg = svg.replace(/\s+(xlink:href|href)\s*=\s*("([^"]*)"|'([^']*)')/gi, (match, _name: string, _quoted: string, dq?: string, sq?: string) => {
    const value = (dq ?? sq ?? '').trim();
    if (value.startsWith('#')) return match;
    if (/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value)) return match;
    return '';
  });
  // CSS that reaches outside: @import, url(http…), expression(), javascript:.
  svg = svg.replace(/@import[^;]*;?/gi, '').replace(/url\(\s*['"]?\s*(?!#|data:image\/(png|jpe?g|gif|webp))[^)]*\)/gi, 'none');
  svg = svg.replace(/javascript:/gi, '').replace(/expression\s*\(/gi, '(');
  // Links wrapped around shapes keep their content but lose the link.
  svg = svg.replace(/<a\b[^>]*>/gi, '<g>').replace(/<\/a\s*>/gi, '</g>');

  const open = /<svg\b[^>]*>/i.exec(svg)?.[0] ?? '<svg>';
  const size = svgSize(open);
  let fixed = open;
  if (!/\sxmlns\s*=/.test(fixed)) fixed = fixed.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  if (!/\sviewBox\s*=/i.test(fixed)) fixed = fixed.replace(/<svg\b/i, `<svg viewBox="0 0 ${size.width} ${size.height}"`);
  // Drawn at whatever size the renderer asks for.
  fixed = fixed.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '').replace(/<svg\b/i, `<svg width="${size.width}" height="${size.height}"`);
  svg = svg.replace(open, fixed);
  return { svg, width: size.width, height: size.height };
}

function attribute(tag: string, name: string) {
  const match = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return match ? (match[2] ?? match[3] ?? match[4] ?? '').trim() : null;
}

/** Units → px at 96 dpi, as browsers do. */
function length(value: string | null) {
  if (!value) return null;
  const match = /^([\d.]+)\s*(px|pt|mm|cm|in)?$/i.exec(value);
  if (!match) return null;
  const n = Number.parseFloat(match[1]);
  const unit = (match[2] ?? 'px').toLowerCase();
  const factor = { px: 1, pt: 96 / 72, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 }[unit as 'px'] ?? 1;
  const px = n * factor;
  return Number.isFinite(px) && px > 0 ? px : null;
}

function svgSize(openTag: string) {
  const box = attribute(openTag, 'viewBox')
    ?.split(/[\s,]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (box && box.length === 4 && box[2] > 0 && box[3] > 0) return { width: box[2], height: box[3] };
  const width = length(attribute(openTag, 'width'));
  const height = length(attribute(openTag, 'height'));
  if (width && height) return { width, height };
  return { width: 1000, height: 1000 };
}

/** The SVG as a data: URL (for <img> on the web, and for print HTML). */
export function svgDataUri(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** True when the picked file looks like an SVG (by name or type). */
export function isSvgFile(name?: string | null, mimeType?: string | null) {
  return /\.svgz?$/i.test(name ?? '') || /svg/i.test(mimeType ?? '');
}
