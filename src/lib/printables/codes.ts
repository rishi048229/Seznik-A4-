import qrcodeGenerator from 'qrcode-generator';

const CODE39: Record<string, string> = {
  '0': '101001101101',
  '1': '110100101011',
  '2': '101100101011',
  '3': '110110010101',
  '4': '101001101011',
  '5': '110100110101',
  '6': '101100110101',
  '7': '101001011011',
  '8': '110100101101',
  '9': '101100101101',
  A: '110101001011',
  B: '101101001011',
  C: '110110100101',
  D: '101011001011',
  E: '110101100101',
  F: '101101100101',
  G: '101010011011',
  H: '110101001101',
  I: '101101001101',
  J: '101011001101',
  K: '110101010011',
  L: '101101010011',
  M: '110110101001',
  N: '101011010011',
  O: '110101101001',
  P: '101101101001',
  Q: '101010110011',
  R: '110101011001',
  S: '101101011001',
  T: '101011011001',
  U: '110010101011',
  V: '100110101011',
  W: '110011010101',
  X: '100101101011',
  Y: '110010110101',
  Z: '100110110101',
  '-': '100101011011',
  '.': '110010101101',
  ' ': '100110101101',
  '*': '100101101101',
};

export function barcodeSvg(value: string, width = 220, height = 64) {
  const payload = `*${value.toUpperCase().replace(/[^A-Z0-9 \-.]/g, '')}*`;
  const bits = payload
    .split('')
    .map((char) => CODE39[char] ?? CODE39['-'])
    .join('0');
  // The bars fill the whole width (no leftover pixels at the right), with a quiet margin of
  // 8 modules either side so a scanner can find the start and the end.
  const quiet = 8;
  const unit = width / (bits.length + quiet * 2);
  const barH = Math.max(1, height - 16);
  let x = quiet * unit;
  let d = '';
  for (let i = 0; i < bits.length; ) {
    if (bits[i] !== '1') {
      x += unit;
      i += 1;
      continue;
    }
    let run = 1;
    while (i + run < bits.length && bits[i + run] === '1') run += 1;
    d += `M${+x.toFixed(3)} 0h${+(run * unit).toFixed(3)}v${barH}h${+(-run * unit).toFixed(3)}z`;
    x += run * unit;
    i += run;
  }
  const bars = `<path d="${d}" fill="#0F2744"/>`;
  // Its own white paper, as the QR code has: dark bars cannot be read on a dark screen. On paper it adds no dots.
  const paper = `<rect width="${width}" height="${height}" fill="#fff"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${paper}${bars}<text x="${width / 2}" y="${height - 2}" text-anchor="middle" font-size="11" font-family="monospace" fill="#0F2744">${escapeXml(value)}</text></svg>`;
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
