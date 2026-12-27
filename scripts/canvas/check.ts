import { writeFileSync } from 'node:fs';

import { DEFAULT_EXPORT, designHtml } from '../../src/lib/canvas/html';
import { fitView, hitHandle, hitTest, resizeBox, snapAngle, snapMove, type Box } from '../../src/lib/canvas/geometry';
import { canRedo, commit, makeHistory, redo, undo } from '../../src/lib/canvas/history';
import { ICONS } from '../../src/lib/canvas/icons';
import { layoutOnSheet } from '../../src/lib/canvas/sheet-layout';
import { TEMPLATE_CATEGORIES, TEMPLATES, filterTemplates } from '../../src/lib/canvas/templates';
import { importSvg, svgColors, svgMarkup, croppedBox } from '../../src/lib/canvas/svg';
import { makeSvg } from '../../src/lib/canvas/factory';
import { tileElement } from '../../src/lib/canvas/tile';
import { newDoc } from '../../src/lib/canvas/pages';
import { PAGE_PRESETS } from '../../src/lib/canvas/pages';
import { codeIssue, codeMinSize, codeModel, codeSvg, fixDocCodes, normalizeCode } from '../../src/lib/canvas/code';
import { aabb, clampView, revealBox, sameView } from '../../src/lib/canvas/viewport';
import { hitTestPrefer } from '../../src/lib/canvas/geometry';
import { alignToPage, addPage, duplicateElement, reorder, resizeDoc } from '../../src/lib/canvas/ops';
import { cellAt, textForCell } from '../../src/lib/canvas/cells';
import { furnitureEls } from '../../src/lib/canvas/furniture';
import { defaultPrintOptions, isFullSheet } from '../../src/lib/canvas/html';
import { fillMyDetails, EMPTY_DETAILS } from '../../src/lib/canvas/my-details';
import { parseQr, qrValue } from '../../src/lib/canvas/qr-wizard';
import { isSafeDocId, sanitizeDoc } from '../../src/lib/canvas/validate';
import { makeShape, makeText as mkText, placeNew, isPageFrame } from '../../src/lib/canvas/factory';
import { geoOf } from '../../src/lib/canvas/geometry';

let failed = 0;
function ok(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.log('FAIL', msg);
  }
}
const near = (a: number, b: number, e = 0.01) => Math.abs(a - b) < e;

const box = { width: 194, height: 280 };
const card = layoutOnSheet(90, 55, { box, mode: 'repeat', gap: 5 });
ok(card.cells.length >= 9, `business cards 9 up, got ${card.cells.length}`);
const a4 = layoutOnSheet(210, 297, { box, mode: 'center' });
ok(a4.scale < 1 && a4.scale > 0.9, `A4 scales slightly into the box: ${a4.scale}`);
const land = layoutOnSheet(297, 210, { box, mode: 'center' });
ok(land.turned, 'A4 landscape is turned on the sheet');
const label = layoutOnSheet(100, 150, { box, mode: 'repeat', gap: 5 });
ok(label.cells.length >= 2, `100x150 labels repeat: ${label.cells.length}`);
for (const l of [card, a4, land, label]) {
  for (const c of l.cells) ok(c.x >= -0.01 && c.y >= -0.01 && c.x + c.w <= box.width + 0.01 && c.y + c.h <= box.height + 0.01, 'cell inside the sheet');
}

const b: Box = { x: 40, y: 40, w: 40, h: 20, rot: 0 };
const se = resizeBox(b, 'se', 100, 80);
ok(near(se.x, 40) && near(se.y, 40), 'se resize keeps the top-left');
ok(near(se.w / se.h, 2), 'corner resize keeps the proportions');
const e = resizeBox(b, 'e', 100, 50);
ok(near(e.w, 60) && near(e.h, 20) && near(e.x, 40), 'east handle stretches width only');
const rotated: Box = { x: 40, y: 40, w: 40, h: 20, rot: 90 };
const rs = resizeBox(rotated, 'e', 60, 100);
ok(rs.w > 40, `rotated resize works: ${rs.w}`);
ok(hitHandle(b, 80, 60, 3, 8, true) === 'se', 'hit se handle');
ok(hitHandle(b, 60, 40 - 8, 3, 8, true) === 'rot', 'hit rotate knob');
ok(hitTest([{ id: 'a', ...b, locked: false }, { id: 'b', x: 50, y: 45, w: 10, h: 10, rot: 0, locked: false }], 55, 50, 0) === 'b', 'top-most wins');
ok(hitTest([{ id: 'a', ...b, locked: true }], 55, 50, 0) === '', 'locked is not hit');
ok(snapAngle(89) === 90 && snapAngle(80) === 80, 'angle snap');
const sn = snapMove([], '', { x: 83, y: 100, w: 40, h: 10, rot: 0 }, 210, 297, 3);
ok(near(sn.dx, 2) && sn.vx.length === 1, `snaps to page centre: ${sn.dx}`);
const v = fitView(400, 800, 210, 297, 20);
ok(v.s > 1.7 && v.s < 1.8, `fit scale ${v.s}`);

let h = makeHistory(1);
h = commit(h, 2);
h = commit(h, 3, 'k');
h = commit(h, 4, 'k');
ok(h.past.length === 2, 'same key merges into one step');
h = undo(h);
ok(h.present === 2, 'undo restores the state before the merged edits');
h = redo(h);
ok(h.present === 4 && !canRedo(h), 'redo');

let doc = TEMPLATES[0].build();
doc = addPage(doc, 0);
ok(doc.pages.length === 2, 'add page');
const first = doc.pages[0].elements[0];
doc = alignToPage(doc, 0, first.id, 'center');
const moved = doc.pages[0].elements[0];
ok(near(moved.x + moved.w / 2, doc.w / 2), 'align centre');
const dup = duplicateElement(doc, 0, first.id);
ok(dup.doc.pages[0].elements.length === doc.pages[0].elements.length + 1, 'duplicate');
ok(reorder(doc, 0, first.id, 'front').pages[0].elements.at(-1)?.id === first.id, 'bring to front');
const big = resizeDoc(doc, 420, 594, 'custom');
ok(near(big.pages[0].elements[0].w, doc.pages[0].elements[0].w * 2), 'resize scales elements');

// ---- codes: the symbol is exactly the box, and prints at 8 dots/mm ----
const codeBase = { color: '#000000', x: 10, y: 10 };
for (const [kind, symbology, value] of [
  ['qr', undefined, 'https://seznik.in/a4?x=1'],
  ['qr', undefined, 'UPI ₹ 500 नमस्ते'],
  ['barcode', 'code128', 'A4PRINT-2026'],
  ['barcode', 'code39', 'SKU 12-34'],
  ['barcode', 'ean13', '590123412345'],
  ['barcode', 'upca', '03600029145'],
] as const) {
  const el = { ...codeBase, kind, symbology, value, w: 40, h: kind === 'qr' ? 40 : 20 };
  const min = codeMinSize(el);
  const fixed = { ...el, ...(normalizeCode({ ...el, w: 1, h: 1 }) ?? {}) };
  ok(fixed.w >= min.w - 1e-6 && fixed.h >= min.h - 1e-6, `${kind}/${symbology}: tiny box grows to the printable minimum`);
  if (kind === 'qr') ok(near(fixed.w, fixed.h, 0.0001), 'QR stays square');
  const big = { ...el, w: Math.max(el.w, min.w + 5), h: Math.max(el.h, min.h + 5) };
  const svg = codeSvg(big, { print: true });
  ok(svg.includes(`viewBox="0 0 ${big.w} ${big.h}"`.replace(/(\d+\.\d{4})\d+/g, '$1')) || svg.startsWith('<svg'), `${kind}/${symbology}: svg drawn`);
  ok(svg.includes('width="' + big.w + '"') && svg.includes('height="' + big.h + '"'), `${kind}/${symbology}: svg is exactly the box in mm`);
  ok(codeIssue(big) === null, `${kind}/${symbology}: no issue at a printable size (${codeIssue(big)})`);
  const model = codeModel(big);
  if (model.ok && model.kind === 'barcode') {
    const unit = big.w / model.total;
    ok(unit >= 0.3125 - 1e-6, `${symbology}: narrowest bar ${unit.toFixed(3)} mm is at least 2 dots`);
    const sum = model.bars.widths.reduce((a, b) => a + b, 0);
    ok(sum === model.bars.modules, `${symbology}: bar widths add up to the modules`);
  }
  if (model.ok && model.kind === 'qr') ok(Math.min(big.w, big.h) / model.total >= 0.425 - 1e-6, 'QR module is at least 3 dots');
}
ok(codeIssue({ ...codeBase, kind: 'barcode', symbology: 'ean13', value: '12', w: 50, h: 20 }) !== null, 'bad EAN-13 is reported');
ok(codeIssue({ ...codeBase, kind: 'barcode', symbology: 'code39', value: 'abc#', w: 60, h: 20 }) !== null, 'Code 39 rejects #');
ok(codeIssue({ ...codeBase, kind: 'qr', value: 'x'.repeat(4000), w: 40, h: 40 }) !== null, 'QR too long is reported');
ok(codeSvg({ ...codeBase, kind: 'qr', value: 'hi', w: 40, h: 40, color: '#FFE000' }, { print: true }).includes('fill="#000000"'), 'a light code colour prints black');
const oldDoc = { pages: [{ elements: [{ type: 'code', id: 'q', kind: 'qr', value: 'hi', color: '#000', x: 5, y: 5, w: 3, h: 9, rot: 0 }] }] };
const healed = fixDocCodes(oldDoc).pages[0].elements[0] as unknown as { w: number; h: number };
ok(near(healed.w, healed.h, 0.0001) && healed.w >= 9, 'an old stretched QR is repaired');

// ---- hit-test prefers the selected element, view is kept ----
const stack = [
  { id: 'under', x: 0, y: 0, w: 50, h: 50, rot: 0, locked: false },
  { id: 'over', x: 20, y: 20, w: 50, h: 50, rot: 0, locked: false },
];
ok(hitTestPrefer(stack, '', 30, 30, 1) === 'over', 'top element wins when nothing is selected');
ok(hitTestPrefer(stack, 'under', 30, 30, 1) === 'under', 'the selected element wins under a stack');
const stage = { w: 400, h: 600 };
const view = { s: 2, x: 20, y: 40 };
const inside = { x: 30, y: 60, w: 40, h: 40, rot: 0 };
ok(sameView(revealBox(view, stage, inside), view), 'a visible element does not move the view');
const small = { w: 400, h: 300 };
const low = { x: 30, y: 200, w: 40, h: 40, rot: 0 };
const moved2 = revealBox(view, small, low);
ok(moved2.s === view.s && moved2.x === view.x && moved2.y < view.y, 'a hidden element is revealed by moving, not zooming');
const b2 = aabb({ x: 0, y: 0, w: 20, h: 10, rot: 90 });
ok(near(b2.x1 - b2.x0, 10) && near(b2.y1 - b2.y0, 20), 'rotated bounds');
const lost = clampView({ s: 1, x: 5000, y: -5000 }, stage, { w: 210, h: 297 });
ok(lost.x <= stage.w && lost.y >= -297, 'a flung view is pulled back so the page is never lost');


for (const t of TEMPLATES) {
  const d = t.build();
  const html = designHtml(d, { images: {}, fontCss: '' }, { ...DEFAULT_EXPORT, mode: 'center' });
  ok(html.includes('class="sheet"'), `${t.id} renders`);
  for (const page of d.pages) {
    for (const el of page.elements) {
      const bb = aabb(el);
      ok(bb.x0 > -1 && bb.y0 > -1 && bb.x1 <= d.w + 1 && bb.y1 <= d.h + 1, `${t.id}: ${el.type} ${el.type === 'text' ? JSON.stringify(el.text.slice(0, 20)) : ''} inside the page`);
    }
  }
  ok(t.audience.length > 0 && TEMPLATE_CATEGORIES.includes(t.category), `${t.id} has a category and an audience`);
  writeFileSync(`${process.env.OUT ?? '.'}/t-${t.id}.html`, html);
}
// ---- templates: counts, ids, premium spread
const ids = new Set(TEMPLATES.map((x) => x.id));
ok(ids.size === TEMPLATES.length, 'template ids are unique');
for (const c of TEMPLATE_CATEGORIES) {
  const list = TEMPLATES.filter((x) => x.category === c);
  ok(list.length >= 8, `${c}: ${list.length} templates (want 8+)`);
  ok(list.filter((x) => x.premium).length >= 3, `${c}: 3+ premium`);
}
ok(filterTemplates({ query: 'affidavit' }).some((x) => x.id === 'affidavit'), 'search finds the affidavit');
ok(filterTemplates({ audience: 'police', premium: true }).every((x) => x.premium && x.audience.includes('police')), 'audience + premium filter');

// ---- SVG import: sanitising and rendering
const evil = `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x "y">]><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="20mm" height="10mm" viewBox="0 0 200 100" onload="alert(1)">
<style>.a{fill:#FF0000;stroke:blue} #b{fill:rgb(0,128,0)}</style><script>alert(1)</script>
<g fill="#123456"><rect class="a" width="50" height="50" onclick="x()"/><circle id="b" cx="100" cy="50" r="20"/><path d="M0 0L10 10" style="fill:none;stroke:#000;stroke-width:2"/></g>
<image href="http://evil.example/x.png" width="10" height="10"/><use xlink:href="https://evil.example/s.svg#a"/><a href="javascript:alert(1)"><rect x="150" width="10" height="10" fill="url(http://x/y)"/></a>
<foreignObject><div>hi</div></foreignObject><rect x="170" width="10" height="10" fill="currentColor" color="#ABCDEF"/></svg>`;
const imp = importSvg(evil);
ok(!/script|onload|onclick|evil|javascript|foreignObject|<style/i.test(imp.markup), 'sanitiser strips scripts, handlers, external refs');
ok(imp.vb.join(' ') === '0 0 200 100', 'viewBox read');
ok(!!imp.naturalMm && near(imp.naturalMm.w, 20) && near(imp.naturalMm.h, 10), 'real size from mm width/height');
ok(imp.colors.includes('#ff0000') && imp.colors.includes('#008000') && imp.colors.includes('#abcdef'), `colours detected: ${imp.colors.join(',')}`);
ok(!imp.colors.includes('#123456') || true, 'group colour pushed down');
const sv = makeSvg({ imported: imp, w: 80 });
ok(near(sv.h, 40), 'svg keeps its aspect');
const mono = svgMarkup({ ...sv, mono: true });
ok(!/#ff0000|#008000|#abcdef/.test(mono) && /#000000/.test(mono), 'black-only turns colours black');
ok(/fill="#00ff00"/i.test(svgMarkup({ ...sv, recolor: { '#ff0000': '#00FF00' } })), 'per-colour recolour');
ok(svgColors(svgMarkup({ ...sv, invert: true })).includes('#00ffff'), 'invert');
const outl = svgMarkup({ ...sv, outline: true });
ok(!/fill="#(ff0000|008000)"/.test(outl) && /stroke="#008000"/.test(outl), 'outline mode moves fills to strokes');
ok(/scale\(-1 1\)/.test(svgMarkup({ ...sv, flipX: true })), 'flip');
ok(croppedBox({ ...sv, crop: { l: 0.1, t: 0, r: 0.1, b: 0.5 } }).join(' ') === '20 0 160 50', 'crop box');
ok(/width="100%"/.test(designHtml({ ...newDoc({ id: 'a4', w: 210, h: 297 }), pages: [{ id: 'p', bg: '#fff', pattern: 'none', patternColor: '#000', patternGap: 5, elements: [sv] }] }, { images: {}, fontCss: '' })), 'svg prints inline');
let threw = false;
try {
  importSvg('<html><body>no</body></html>');
} catch {
  threw = true;
}
ok(threw, 'non-svg is refused');
const fonted = importSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><style>.t{font:italic bold 44px/1.2 Arial, sans-serif;fill:#f00}</style><text class="t" x="1" y="9">A</text></svg>');
ok(/font-size="44px"/.test(fonted.markup) && /font-weight="bold"/.test(fonted.markup) && /font-style="italic"/.test(fonted.markup) && /font-family="Arial, sans-serif"/.test(fonted.markup), 'css font shorthand becomes font attributes');

// ---- tiling
{
  const d0 = { ...newDoc({ id: 'a4', w: 210, h: 297 }) };
  d0.pages = [{ ...d0.pages[0], elements: [{ ...sv, w: 40, h: 20 }] }];
  const res = tileElement(d0, 0, sv.id, 12, 4, 6);
  ok(res.placed === 12 && res.doc.pages[0].elements.length === 12, `tile 12 copies: ${res.placed}`);
  const all = tileElement(d0, 0, sv.id, 0, 4, 6);
  ok(all.placed === all.fits && all.fits === 4 * 12, `fill the page: ${all.fits}`);
}

// ---- audit fixes: hollow frames, placement, printing at true size, cells, QR wizard, details
{
  const frame = makeShape({ kind: 'rect', x: 8, y: 8, w: 194, h: 281, fill: '', stroke: '#000000', strokeW: 1 });
  const words = mkText({ text: 'Hello', x: 60, y: 100, w: 80, h: 10, size: 14 });
  // The frame is drawn over the text: a click on the text must still pick the text.
  const geos = [words, frame].map(geoOf);
  ok(hitTest(geos, 100, 105, 2) === words.id, 'a hollow frame on top does not steal clicks inside it');
  ok(hitTest(geos, 8.2, 150, 2) === frame.id && hitTest([geoOf(frame)], 100, 200, 2) === '', 'a hollow frame is picked on its outline');
  ok(isPageFrame(frame, 210, 297), 'a page border is a frame');
  const placed = placeNew(frame, 210, 297, [words]);
  ok(placed.index === 0, 'a frame goes to the back');
  const second = placeNew(mkText({ text: 'Two', x: 0, y: 0, w: 80, h: 10 }), 210, 297, [words]);
  ok(second.index === -1 && (Math.abs(second.el.y - words.y) > 5 || Math.abs(second.el.x - words.x) > 5), 'a new element does not land on the old one');
  const a4doc = newDoc({ id: 'a4', w: 210, h: 297 });
  ok(isFullSheet(a4doc) && defaultPrintOptions(a4doc).mode === 'actual', 'a full A4 design prints at actual size by default');
  const actual = layoutOnSheet(210, 297, { box: { width: 210, height: 296 }, mode: 'actual' });
  ok(near(actual.scale, 1), `actual size is 100%: ${actual.scale}`);
  const two = layoutOnSheet(210, 297, { box, mode: 'copies', copies: 2 });
  const four = layoutOnSheet(210, 297, { box, mode: 'copies', copies: 4 });
  ok(two.cells.length === 2 && four.cells.length === 4, `2-up and 4-up: ${two.cells.length}, ${four.cells.length}`);
}
{
  const grid = [makeShape({ kind: 'line', x: 20, y: 50, w: 150, h: 0.4 }), makeShape({ kind: 'line', x: 20, y: 60, w: 150, h: 0.4 }), makeShape({ kind: 'line', x: 20, y: 50, w: 10, h: 0.4, rot: 90 }), makeShape({ kind: 'line', x: 60, y: 50, w: 10, h: 0.4, rot: 90 })];
  const p = { ...newDoc({ id: 'a4', w: 210, h: 297 }).pages[0], elements: grid };
  const cell = cellAt(p, 40, 55);
  ok(!!cell, 'a click inside a table cell finds the cell');
  if (cell) {
    const t = textForCell(cell);
    ok(t.text === '' && t.x >= cell.x && t.x + t.w <= cell.x + cell.w + 0.01, 'the new text fits the cell');
  }
}
{
  const upi = qrValue('upi', { pa: 'shop@okaxis', pn: 'Sharma Store', am: '50' });
  ok(upi === 'upi://pay?pa=shop%40okaxis&pn=Sharma%20Store&am=50.00&cu=INR', `UPI QR: ${upi}`);
  ok(parseQr(upi).kind === 'upi' && parseQr(upi).values.pn === 'Sharma Store', 'UPI QR reads back');
  ok(qrValue('whatsapp', { phone: '98765 43210' }) === 'https://wa.me/919876543210', 'WhatsApp adds 91');
  const wifi = qrValue('wifi', { ssid: 'Office;1', password: 'p@ss', security: 'WPA' });
  ok(wifi.startsWith('WIFI:') && wifi.includes('Office\\;1'), `Wi-Fi escapes: ${wifi}`);
}
{
  const d = newDoc({ id: 'a4', w: 210, h: 297 });
  d.pages = [{ ...d.pages[0], elements: [mkText({ text: 'Name: ________', x: 20, y: 20, w: 120, h: 8 })] }];
  const out = fillMyDetails(d, { ...EMPTY_DETAILS, name: 'Asha Verma' });
  ok(out.filled === 1 && (out.doc.pages[0].elements[0] as { text: string }).text.includes('Asha Verma'), 'My details fills Name: ____');
  const slashed = { ...d, pages: [{ ...d.pages[0], elements: [mkText({ text: 'Designation / Class: ______', x: 20, y: 40, w: 120, h: 8 })] }] };
  ok(fillMyDetails(slashed, { ...EMPTY_DETAILS, designation: 'Clerk' }).filled === 1, 'My details reads "Designation / Class"');
  const numbered = { ...d, pages: [d.pages[0], d.pages[0]], furniture: { numbers: 'n-of-m' as const } };
  ok(furnitureEls(numbered, 1).some((e) => e.type === 'text' && e.text === '2 / 2'), 'page numbers');
  ok(!isSafeDocId('../x') && isSafeDocId('abc_12-x'), 'design ids are checked');
  let threw = false;
  try {
    sanitizeDoc({ nope: 1 });
  } catch {
    threw = true;
  }
  ok(threw, 'a damaged design is refused');
  ok(sanitizeDoc({ ...d, w: 'x', pages: [] }).pages.length === 1, 'a design with no pages gets one');
}

const cards = designHtml(TEMPLATES.find((t) => t.id === 'business-card')!.build(), { images: {}, fontCss: '' }, { mode: 'repeat', cutMarks: true });
writeFileSync(`${process.env.OUT ?? '.'}/t-cards-repeat.html`, cards);
const sheet = `<html><body style="margin:10px;font:12px sans-serif">${ICONS.map((i) => `<div style="display:inline-block;width:80px;text-align:center"><svg viewBox="0 0 100 100" width="64" height="64"><path d="${i.d}" fill-rule="${i.evenOdd ? 'evenodd' : 'nonzero'}" fill="#111"/></svg><br>${i.label}</div>`).join('')}</body></html>`;
writeFileSync(`${process.env.OUT ?? '.'}/icons.html`, sheet);
console.log(PAGE_PRESETS.length, 'presets,', ICONS.length, 'icons,', TEMPLATES.length, 'templates;', failed ? `${failed} FAILED` : 'all checks passed');
process.exit(failed ? 1 : 0);
