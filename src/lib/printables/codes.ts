import qrcodeGenerator from 'qrcode-generator';

import { ean13Issue, encodeCode128, encodeEan13, encodeUpca, upcaIssue, type Bars, type BarsResult } from '@/lib/printables/barcodes';

/** Blank modules kept on each side of the bars, so a scanner can find the start and the end. */
const QUIET = 10;

/**
 * The bars for any typed value: 13 or 12 digits with a right check digit become the shop's EAN-13 or UPC-A,
 * anything else in English letters, numbers and signs becomes Code 128, exactly as typed. Letters a barcode
 * cannot hold (Hindi, ₹) are left out; null when nothing is left.
 */
function barsFor(value: string): Bars | null {
  const plain = value.trim();
  if (/^\d{13}$/.test(plain) && !ean13Issue(plain)) return okBars(encodeEan13(plain));
  if (/^\d{12}$/.test(plain) && !upcaIssue(plain)) return okBars(encodeUpca(plain));
  const ascii = plain.replace(/[^\x20-\x7e]/g, '').trim();
  return ascii ? okBars(encodeCode128(ascii)) : null;
}

function okBars(result: BarsResult): Bars | null {
  return result.ok ? result.bars : null;
}

/** Width of the whole barcode in modules (the thinnest bar = 1), blank sides included. 0 when it cannot be made. */
export function barcodeModules(value: string) {
  const bars = barsFor(value);
  return bars ? bars.modules + QUIET * 2 : 0;
}

/** A scannable barcode filling `width`, with what it holds printed under it. */
export function barcodeSvg(value: string, width = 220, height = 64) {
  const bars = barsFor(value);
  // Its own white paper, as the QR code has: dark bars cannot be read on a dark screen. On paper it adds no dots.
  const paper = `<rect width="${width}" height="${height}" fill="#fff"/>`;
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${paper}`;
  const label = (text: string, y: number) => {
    const size = Math.min(11, (width - 4) / Math.max(1, text.length * 0.61));
    return `<text x="${width / 2}" y="${y}" text-anchor="middle" font-size="${+size.toFixed(2)}" font-family="monospace" fill="#000">${escapeXml(text)}</text>`;
  };
  if (!bars) return `${open}${label('Use a QR code for this text', height / 2)}</svg>`;
  // The bars fill the whole width, with no leftover pixels at the right.
  const unit = width / (bars.modules + QUIET * 2);
  const barH = Math.max(1, height - 16);
  let x = QUIET * unit;
  let d = '';
  bars.widths.forEach((run, i) => {
    if (i % 2 === 0) d += `M${+x.toFixed(3)} 0h${+(run * unit).toFixed(3)}v${barH}h${+(-run * unit).toFixed(3)}z`;
    x += run * unit;
  });
  return `${open}<path d="${d}" fill="#000"/>${label(bars.text, height - 2)}</svg>`;
}

function escapeXml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

/**
 * A real, scannable QR code (byte mode, UTF-8, error correction M) as SVG.
 * `size` is the drawn width in px; a 2-module quiet zone is included.
 */
export function qrSvg(value: string, size = 140, color = '#000') {
  const qr = makeQr(value);
  const n = qr.getModuleCount();
  const total = n + 4;
  let d = '';
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      if (qr.isDark(row, col)) d += `M${col + 2} ${row + 2}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="${color}"/></svg>`;
}

function makeQr(value: string) {
  // The library reads one byte per character: hand it the UTF-8 bytes (₹, Hindi) as such.
  const utf8 = new TextEncoder().encode(value || ' ');
  let bytes = '';
  for (const byte of utf8) bytes += String.fromCharCode(byte);
  const qr = qrcodeGenerator(0, 'M');
  qr.addData(bytes, 'Byte');
  qr.make();
  return qr;
}
