import { escapeHtml, pageCss, printableBox, madeHere, wrapPrintHtml } from '@/lib/documents/html';

/**
 * Kids corner printables for the black-only thermal A4 printer: school book name stickers,
 * alphabet / number / table charts with outlined letters to colour in, and colouring pages.
 */

/** Printable area of A4 with 8 mm margins, from the shared A4 page system. */
const { width: PAGE_W, height: PAGE_H } = printableBox();

function n(value: number) {
  return Math.round(value * 100) / 100;
}

const BASE_CSS = `
  ${pageCss()}
  html, body { padding: 0; margin: 0; }
  body { font-family: system-ui, -apple-system, "Segoe UI", "Noto Sans Devanagari", sans-serif; color: #000; line-height: 1.2; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
  .page { width: ${PAGE_W}mm; height: ${PAGE_H}mm; overflow: hidden; position: relative; page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .hi { font-family: "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif; }
  svg { display: block; overflow: visible; }
`;

const DEVANAGARI = /[ऀ-ॿ]/;

function fontFor(text: string) {
  return DEVANAGARI.test(text)
    ? `'Noto Sans Devanagari', 'Nirmala UI', Mangal, sans-serif`
    : `'Arial Black', 'Segoe UI Black', system-ui, sans-serif`;
}

/** Big hollow text for colouring in (SVG so the outline is the same in every WebView). */
function outlineText(text: string, x: number, y: number, size: number, opts: { solid?: boolean; anchor?: string; weight?: number } = {}) {
  const stroke = n(Math.max(0.25, size * 0.035));
  const fill = opts.solid ? '#000' : '#fff';
  return `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="${opts.anchor ?? 'middle'}" font-weight="${opts.weight ?? 900}" font-family="${fontFor(text)}" fill="${fill}" stroke="#000" stroke-width="${stroke}" stroke-linejoin="round" paint-order="stroke">${escapeHtml(text)}</text>`;
}

function plainText(text: string, x: number, y: number, size: number, weight = 700, anchor = 'middle') {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="${anchor}" font-weight="${weight}" font-family="${DEVANAGARI.test(text) ? fontFor(text) : 'system-ui, Segoe UI, sans-serif'}" fill="#000">${escapeHtml(text)}</text>`;
}

function star(cx: number, cy: number, r: number, inner = 0.45) {
  const parts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : r * inner;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    parts.push(`${i === 0 ? 'M' : 'L'}${n(cx + radius * Math.cos(a))} ${n(cy + radius * Math.sin(a))}`);
  }
  return `${parts.join('')}Z`;
}

function flower(cx: number, cy: number, r: number, sw: number) {
  const out: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i * 60 * Math.PI) / 180;
    out.push(`<circle cx="${n(cx + Math.cos(a) * r * 0.62)}" cy="${n(cy + Math.sin(a) * r * 0.62)}" r="${n(r * 0.4)}" fill="#fff" stroke="#000" stroke-width="${sw}"/>`);
  }
  out.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.32)}" fill="#000"/>`);
  return out.join('');
}

function rocket(x: number, y: number, s: number, sw: number) {
  // A small upright rocket in an s × s box, tilted to fly up and right.
  const L = `fill="#fff" stroke="#000" stroke-width="${sw}" stroke-linejoin="round"`;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s / 100)}) rotate(35 50 50)">
    <path d="M50 4C66 18 70 40 66 70H34C30 40 34 18 50 4Z" ${L} stroke-width="${n((sw * 100) / s)}"/>
    <circle cx="50" cy="36" r="9" ${L} stroke-width="${n((sw * 100) / s)}"/>
    <path d="M34 54L20 74L34 70ZM66 54L80 74L66 70Z" fill="#000"/>
    <path d="M42 72Q50 96 58 72Z" fill="#000"/>
  </g>`;
}

// ---------------------------------------------------------------------------
// Name stickers

export type StickerFrame = 'stars' | 'rocket' | 'flower' | 'plain';
export type StickerCount = 8 | 12 | 21;

export type StickerInput = {
  name: string;
  className: string;
  section: string;
  school: string;
  /** One subject per sticker, repeating; empty prints a blank "Subject" line to write on. */
  subjects: string[];
  rollNo?: string;
  count: StickerCount;
  frame: StickerFrame;
  /** A data: URI for the round photo, or null. */
  photo?: string | null;
};

const STICKER_GRID: Record<StickerCount, { cols: number; rows: number }> = {
  8: { cols: 2, rows: 4 },
  12: { cols: 2, rows: 6 },
  21: { cols: 3, rows: 7 },
};

function stickerFrame(frame: StickerFrame, w: number, h: number) {
  const sw = n(Math.max(0.35, h * 0.012));
  const r = n(Math.min(w, h) * 0.12);
  const out = [`<rect x="${sw}" y="${sw}" width="${n(w - sw * 2)}" height="${n(h - sw * 2)}" rx="${r}" fill="none" stroke="#000" stroke-width="${n(sw * 2)}"/>`];
  const d = Math.min(w, h);
  switch (frame) {
    case 'plain':
      out.push(`<rect x="${n(sw * 4)}" y="${n(sw * 4)}" width="${n(w - sw * 8)}" height="${n(h - sw * 8)}" rx="${n(r * 0.75)}" fill="none" stroke="#000" stroke-width="${n(sw * 0.6)}"/>`);
      break;
    case 'stars':
      out.push(`<path d="${star(w - d * 0.12, d * 0.13, d * 0.07)}" fill="#000"/>`);
      out.push(`<path d="${star(w - d * 0.26, d * 0.09, d * 0.04)}" fill="#fff" stroke="#000" stroke-width="${sw}"/>`);
      out.push(`<path d="${star(w - d * 0.1, h - d * 0.12, d * 0.045)}" fill="#fff" stroke="#000" stroke-width="${sw}"/>`);
      out.push(`<path d="${star(d * 0.1, h - d * 0.11, d * 0.035)}" fill="#000"/>`);
      out.push(`<circle cx="${n(w - d * 0.2)}" cy="${n(d * 0.24)}" r="${n(d * 0.012)}" fill="#000"/>`);
      break;
    case 'rocket':
      out.push(rocket(w - d * 0.32, d * 0.04, d * 0.3, sw));
      out.push(`<circle cx="${n(d * 0.12)}" cy="${n(h - d * 0.13)}" r="${n(d * 0.06)}" fill="#fff" stroke="#000" stroke-width="${sw}"/>`);
      out.push(`<ellipse cx="${n(d * 0.12)}" cy="${n(h - d * 0.13)}" rx="${n(d * 0.1)}" ry="${n(d * 0.025)}" fill="none" stroke="#000" stroke-width="${sw}"/>`);
      out.push(`<path d="${star(w - d * 0.12, h - d * 0.12, d * 0.035)}" fill="#000"/>`);
      break;
    case 'flower':
      out.push(flower(w - d * 0.13, d * 0.13, d * 0.075, sw));
      out.push(flower(d * 0.11, h - d * 0.11, d * 0.055, sw));
      out.push(`<path d="M${n(w - d * 0.13)} ${n(d * 0.21)}q${n(-d * 0.03)} ${n(d * 0.08)} ${n(-d * 0.1)} ${n(d * 0.1)}" fill="none" stroke="#000" stroke-width="${sw}"/>`);
      break;
  }
  return `<svg class="sframe" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}mm" height="${n(h)}mm" xmlns="http://www.w3.org/2000/svg">${out.join('')}</svg>`;
}

function sticker(input: StickerInput, subject: string, w: number, h: number) {
  const d = Math.min(w, h);
  const photoSize = input.photo ? Math.min(h * 0.62, w * 0.3) : 0;
  const pad = d * 0.1;
  const textW = w - pad * 2 - (photoSize ? photoSize + pad * 0.6 : 0) - (input.frame === 'plain' ? 0 : d * 0.12);
  const name = input.name.trim() || ' ';
  const nameSize = n(Math.max(3.2, Math.min(h * 0.2, (textW * 0.95) / Math.max(name.length * 0.62, 1))));
  const small = n(Math.max(2.4, Math.min(h * 0.095, 5.6)));
  const school = input.school.trim();
  const schoolSize = n(Math.min(small * 0.9, (textW * 1.9) / Math.max(school.length * 0.62, 1)));
  const cls = [input.className.trim() && `Class <b>${escapeHtml(input.className.trim())}</b>`, input.section.trim() && `Sec <b>${escapeHtml(input.section.trim())}</b>`, input.rollNo?.trim() && `Roll <b>${escapeHtml(input.rollNo.trim())}</b>`]
    .filter(Boolean)
    .join('<span class="gap"></span>');
  const subjectLine = subject.trim()
    ? `<div class="srow">Subject <b class="${DEVANAGARI.test(subject) ? 'hi' : ''}">${escapeHtml(subject.trim())}</b></div>`
    : `<div class="srow write">Subject <span class="blank"></span></div>`;
  const photo = input.photo
    ? `<div class="sphoto" style="width:${n(photoSize)}mm;height:${n(photoSize)}mm"><img src="${escapeHtml(input.photo)}" alt=""/></div>`
    : '';
  return `<div class="sticker" style="width:${n(w)}mm;height:${n(h)}mm">${stickerFrame(input.frame, w, h)}
    <div class="sbody" style="padding:${n(pad * 0.8)}mm ${n(pad)}mm;gap:${n(pad * 0.6)}mm">
      ${photo}
      <div class="stext" style="font-size:${small}mm">
        <div class="sname ${DEVANAGARI.test(name) ? 'hi' : ''}" style="font-size:${nameSize}mm">${escapeHtml(name)}</div>
        ${cls ? `<div class="srow">${cls}</div>` : ''}
        ${subjectLine}
        ${school ? `<div class="school ${DEVANAGARI.test(school) ? 'hi' : ''}" style="font-size:${schoolSize}mm">${escapeHtml(school)}</div>` : ''}
      </div>
    </div>
  </div>`;
}

const STICKER_CSS = `
  .sheet { display: grid; gap: 2mm; width: ${PAGE_W}mm; height: ${PAGE_H}mm; }
  .sticker { position: relative; overflow: hidden; }
  .sframe { position: absolute; left: 0; top: 0; }
  .sbody { position: absolute; inset: 0; display: flex; align-items: center; }
  .sphoto { flex: none; border-radius: 50%; border: 0.6mm solid #000; overflow: hidden; padding: 0.6mm; }
  .sphoto img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; filter: grayscale(1) contrast(1.1); display: block; }
  .stext { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.25em; }
  .sname { font-weight: 900; line-height: 1.05; white-space: nowrap; overflow: hidden; text-overflow: clip; }
  .srow { font-weight: 500; white-space: nowrap; overflow: hidden; }
  .srow.write { display: flex; align-items: baseline; }
  .srow b { font-weight: 800; margin-left: 0.3em; }
  .srow .gap { display: inline-block; width: 0.9em; }
  .srow .blank { flex: 1; margin-left: 0.4em; border-bottom: 0.3mm solid #000; height: 1em; }
  .school { font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em; line-height: 1.15; max-height: 2.4em; overflow: hidden; }
  .school.hi { text-transform: none; }
`;

export function nameStickersHtml(input: StickerInput) {
  const { cols, rows } = STICKER_GRID[input.count];
  const gap = 2;
  const w = (PAGE_W - gap * (cols - 1)) / cols;
  const h = (PAGE_H - gap * (rows - 1)) / rows;
  const subjects = input.subjects.map((s) => s.trim()).filter(Boolean);
  const total = cols * rows;
  const cells: string[] = [];
  for (let i = 0; i < total; i += 1) {
    const subject = subjects.length ? subjects[i % subjects.length] : '';
    cells.push(sticker(input, subject, w, h));
  }
  const body = `<div class="page"><div class="sheet" style="grid-template-columns:repeat(${cols}, ${n(w)}mm);grid-template-rows:repeat(${rows}, ${n(h)}mm)">${cells.join('')}</div></div>`;
  return wrapPrintHtml(body, BASE_CSS + STICKER_CSS);
}

// ---------------------------------------------------------------------------
// Charts

export type ChartKind = 'english' | 'hindi' | 'numbers' | 'tables';
export type ChartStyle = 'outline' | 'solid';

export type ChartInput = {
  kind: ChartKind;
  style: ChartStyle;
  /** Show the picture word under each letter. */
  words: boolean;
  /** Tables only: the first and last table. */
  from?: number;
  to?: number;
};

export const ENGLISH_WORDS: [string, string][] = [
  ['A', 'Apple'], ['B', 'Ball'], ['C', 'Cat'], ['D', 'Dog'], ['E', 'Elephant'], ['F', 'Fish'], ['G', 'Grapes'],
  ['H', 'Hat'], ['I', 'Ice cream'], ['J', 'Jug'], ['K', 'Kite'], ['L', 'Lion'], ['M', 'Mango'], ['N', 'Nest'],
  ['O', 'Orange'], ['P', 'Parrot'], ['Q', 'Queen'], ['R', 'Rabbit'], ['S', 'Sun'], ['T', 'Tiger'], ['U', 'Umbrella'],
  ['V', 'Van'], ['W', 'Watch'], ['X', 'Xylophone'], ['Y', 'Yak'], ['Z', 'Zebra'],
];

export const HINDI_VOWELS: [string, string][] = [
  ['अ', 'अनार'], ['आ', 'आम'], ['इ', 'इमली'], ['ई', 'ईख'], ['उ', 'उल्लू'], ['ऊ', 'ऊन'], ['ऋ', 'ऋषि'],
  ['ए', 'एड़ी'], ['ऐ', 'ऐनक'], ['ओ', 'ओखली'], ['औ', 'औरत'], ['अं', 'अंगूर'], ['अः', ''],
];

export const HINDI_CONSONANTS: [string, string][] = [
  ['क', 'कबूतर'], ['ख', 'खरगोश'], ['ग', 'गमला'], ['घ', 'घड़ी'], ['ङ', ''],
  ['च', 'चम्मच'], ['छ', 'छतरी'], ['ज', 'जहाज़'], ['झ', 'झंडा'], ['ञ', ''],
  ['ट', 'टमाटर'], ['ठ', 'ठठेरा'], ['ड', 'डमरू'], ['ढ', 'ढोलक'], ['ण', 'बाण'],
  ['त', 'तरबूज़'], ['थ', 'थर्मस'], ['द', 'दवात'], ['ध', 'धनुष'], ['न', 'नल'],
  ['प', 'पतंग'], ['फ', 'फल'], ['ब', 'बतख'], ['भ', 'भालू'], ['म', 'मछली'],
  ['य', 'यज्ञ'], ['र', 'रथ'], ['ल', 'लट्टू'], ['व', 'वकील'], ['श', 'शलगम'],
  ['ष', 'षट्कोण'], ['स', 'सेब'], ['ह', 'हाथी'], ['क्ष', 'क्षत्रिय'], ['त्र', 'त्रिशूल'], ['ज्ञ', 'ज्ञानी'],
];

type Cell = { big: string; small?: string };

const CHART_CSS = `
  .chart { position: absolute; left: 0; top: 0; }
`;

/** A titled page of cells, each a rounded box with a big outlined glyph and an optional word. */
function gridPage(title: string, cells: Cell[], cols: number, rows: number, style: ChartStyle, opts: { bigScale?: number; titleSize?: number } = {}) {
  const titleH = 22;
  const gap = 2.5;
  const w = (PAGE_W - gap * (cols - 1)) / cols;
  const h = (PAGE_H - titleH - gap * (rows - 1)) / rows;
  const out: string[] = [outlineText(title, PAGE_W / 2, 15, opts.titleSize ?? 14, { solid: style === 'solid' })];
  cells.forEach((cell, index) => {
    const x = (index % cols) * (w + gap);
    const y = titleH + Math.floor(index / cols) * (h + gap);
    out.push(`<rect x="${n(x + 0.3)}" y="${n(y + 0.3)}" width="${n(w - 0.6)}" height="${n(h - 0.6)}" rx="${n(Math.min(w, h) * 0.12)}" fill="none" stroke="#000" stroke-width="0.6"/>`);
    const hasWord = Boolean(cell.small);
    const hindi = DEVANAGARI.test(cell.big);
    const glyphs = cell.big.replace(/[ऀ-ःऺ-ॏ]/g, '').length || 1;
    // Devanagari vowel signs rise well above the head line, so Hindi letters get more headroom.
    const heightShare = hindi ? (hasWord ? 0.45 : 0.6) : hasWord ? 0.62 : 0.78;
    const bigSize = Math.min(h * heightShare, (w * 0.82) / (glyphs * (hindi ? 0.75 : 0.72))) * (opts.bigScale ?? 1);
    const baseline = y + (hasWord ? h * 0.6 : h * 0.5 + bigSize * (hindi ? 0.4 : 0.36));
    out.push(outlineText(cell.big, x + w / 2, baseline, bigSize, { solid: style === 'solid' }));
    if (cell.small) {
      const wordSize = Math.min(h * (hindi ? 0.14 : 0.16), (w * 0.9) / Math.max(cell.small.length * 0.55, 1));
      out.push(plainText(cell.small, x + w / 2, y + h - h * 0.11, wordSize, 700));
    }
  });
  return `<div class="page"><svg class="chart" viewBox="0 0 ${PAGE_W} ${PAGE_H}" width="${PAGE_W}mm" height="${PAGE_H}mm" xmlns="http://www.w3.org/2000/svg">${out.join('')}</svg></div>`;
}

function tablesPages(from: number, to: number, style: ChartStyle) {
  const tables: number[] = [];
  for (let t = from; t <= to; t += 1) tables.push(t);
  const cols = 3;
  const rows = 3;
  const per = cols * rows;
  const pages: string[] = [];
  const titleH = 18;
  const gap = 3;
  const w = (PAGE_W - gap * (cols - 1)) / cols;
  const h = (PAGE_H - titleH - gap * (rows - 1)) / rows;
  for (let start = 0; start < tables.length; start += per) {
    const chunk = tables.slice(start, start + per);
    const out: string[] = [outlineText(`Tables ${chunk[0]} to ${chunk[chunk.length - 1]}`, PAGE_W / 2, 13, 12, { solid: style === 'solid' })];
    chunk.forEach((t, index) => {
      const x = (index % cols) * (w + gap);
      const y = titleH + Math.floor(index / cols) * (h + gap);
      out.push(`<rect x="${n(x + 0.3)}" y="${n(y + 0.3)}" width="${n(w - 0.6)}" height="${n(h - 0.6)}" rx="5" fill="none" stroke="#000" stroke-width="0.6"/>`);
      out.push(outlineText(String(t), x + w / 2, y + 17, 16, { solid: style === 'solid' }));
      const lineH = (h - 26) / 10;
      for (let i = 1; i <= 10; i += 1) {
        const ly = y + 22 + lineH * i - lineH * 0.25;
        const size = Math.min(5.2, lineH * 0.72);
        out.push(plainText(`${t} × ${i}`, x + w * 0.5, ly, size, 600, 'end'));
        out.push(plainText(`= ${t * i}`, x + w * 0.54, ly, size, 800, 'start'));
      }
    });
    pages.push(`<div class="page"><svg class="chart" viewBox="0 0 ${PAGE_W} ${PAGE_H}" width="${PAGE_W}mm" height="${PAGE_H}mm" xmlns="http://www.w3.org/2000/svg">${out.join('')}</svg></div>`);
  }
  return pages.join('');
}

function numbersPage(style: ChartStyle) {
  const cols = 10;
  const titleH = 22;
  const gap = 1.6;
  const w = (PAGE_W - gap * (cols - 1)) / cols;
  const h = (PAGE_H - titleH - gap * 9) / 10;
  const out: string[] = [outlineText('Numbers 1 to 100', PAGE_W / 2, 15, 13, { solid: style === 'solid' })];
  for (let i = 0; i < 100; i += 1) {
    const x = (i % cols) * (w + gap);
    const y = titleH + Math.floor(i / cols) * (h + gap);
    const label = String(i + 1);
    out.push(`<rect x="${n(x + 0.25)}" y="${n(y + 0.25)}" width="${n(w - 0.5)}" height="${n(h - 0.5)}" rx="2.5" fill="none" stroke="#000" stroke-width="0.5"/>`);
    const size = Math.min(h * 0.62, (w * 0.86) / (label.length * 0.64));
    out.push(outlineText(label, x + w / 2, y + h / 2 + size * 0.36, size, { solid: style === 'solid' }));
  }
  return `<div class="page"><svg class="chart" viewBox="0 0 ${PAGE_W} ${PAGE_H}" width="${PAGE_W}mm" height="${PAGE_H}mm" xmlns="http://www.w3.org/2000/svg">${out.join('')}</svg></div>`;
}

export function alphabetChartHtml(input: ChartInput) {
  let body = '';
  switch (input.kind) {
    case 'english': {
      const cells = ENGLISH_WORDS.map(([letter, word]) => ({ big: `${letter}${letter.toLowerCase()}`, small: input.words ? `${letter} for ${word}` : undefined }));
      body = gridPage('ABC', cells, 4, 7, input.style);
      break;
    }
    case 'hindi': {
      const vowels = HINDI_VOWELS.map(([letter, word]) => ({ big: letter, small: input.words ? word : undefined }));
      const consonants = HINDI_CONSONANTS.map(([letter, word]) => ({ big: letter, small: input.words ? word : undefined }));
      body = gridPage('स्वर', vowels, 3, 5, input.style, { titleSize: 16 }) + gridPage('व्यंजन', consonants, 5, 8, input.style, { titleSize: 16 });
      break;
    }
    case 'numbers':
      body = numbersPage(input.style);
      break;
    case 'tables': {
      const from = Math.max(1, Math.min(input.from ?? 2, 30));
      const to = Math.max(from, Math.min(input.to ?? 20, 30));
      body = tablesPages(from, to, input.style);
      break;
    }
  }
  return madeHere(wrapPrintHtml(body, BASE_CSS + CHART_CSS));
}

/** How many pages a chart prints. */
export function chartPageCount(input: ChartInput) {
  if (input.kind === 'hindi') return 2;
  if (input.kind === 'tables') {
    const from = Math.max(1, Math.min(input.from ?? 2, 30));
    const to = Math.max(from, Math.min(input.to ?? 20, 30));
    return Math.ceil((to - from + 1) / 9);
  }
  return 1;
}

// ---------------------------------------------------------------------------
// Colouring page

const COLOURING_CSS = `
  .cpage { display: flex; flex-direction: column; align-items: center; }
  .ctitle { flex: none; height: 26mm; width: 100%; }
  .cimage { flex: 1; width: 100%; min-height: 0; display: flex; align-items: center; justify-content: center; }
  .cimage img { width: 100%; height: 100%; object-fit: contain; display: block; }
  .cfoot { flex: none; width: 100%; height: 16mm; display: flex; gap: 8mm; align-items: flex-end; font-size: 5mm; font-weight: 700; padding-bottom: 2mm; }
  .cfoot div { display: flex; align-items: flex-end; gap: 2mm; }
  .cfoot .line { border-bottom: 0.4mm solid #000; height: 5mm; }
`;

export function colouringPageHtml(imageDataUri: string, title: string) {
  const text = title.trim();
  const titleSvg = text
    ? `<svg class="ctitle" viewBox="0 0 ${PAGE_W} 26" width="${PAGE_W}mm" height="26mm" xmlns="http://www.w3.org/2000/svg">${outlineText(text, PAGE_W / 2, 19, Math.min(18, (PAGE_W * 0.9) / Math.max(text.length * 0.72, 1)))}</svg>`
    : '';
  const body = `<div class="page cpage">
    ${titleSvg}
    <div class="cimage"><img src="${escapeHtml(imageDataUri)}" alt=""/></div>
    <div class="cfoot"><div style="flex:3">Name <span class="line" style="flex:1"></span></div><div style="flex:2">Date <span class="line" style="flex:1"></span></div></div>
  </div>`;
  return madeHere(wrapPrintHtml(body, BASE_CSS + COLOURING_CSS));
}
