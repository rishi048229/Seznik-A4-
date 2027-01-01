import * as Print from 'expo-print';

/** A4 in PDF points (1/72 inch). */
export const A4_POINTS = { width: 595, height: 842 } as const;

/**
 * Builds a one-page A4 PDF that shows how the printer handles a real document:
 * page edges, a millimetre ruler, text sizes, and grey levels (the SDK turns
 * anything darker than 50% grey black and the rest white).
 */
export async function createA4TestPdf(printerName: string | null, dotsPerMm: number) {
  const { uri } = await Print.printToFileAsync({
    html: testPageHtml(printerName, dotsPerMm),
    width: A4_POINTS.width,
    height: A4_POINTS.height,
  });
  return uri;
}

function testPageHtml(printerName: string | null, dotsPerMm: number) {
  const stamp = new Date().toLocaleString();
  const ticks = Array.from({ length: 19 }, (_, i) => {
    const mm = (i + 1) * 10;
    return `<div class="tick" style="left:${mm}mm"><span>${mm}</span></div>`;
  }).join('');
  const greys = [0, 20, 40, 49, 51, 60, 80, 100]
    .map((level) => {
      const value = Math.round(255 * (1 - level / 100));
      return `<div class="grey"><div class="swatch" style="background:rgb(${value},${value},${value})"></div><span>${level}%</span></div>`;
    })
    .join('');
  const sizes = [8, 10, 12, 16, 24]
    .map((pt) => `<p style="font-size:${pt}pt;margin:1.5mm 0">${pt}pt — The quick brown fox jumps over the lazy dog 0123456789</p>`)
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { font-family: sans-serif; color: #000; }
  .page { position: relative; width: 210mm; height: 297mm; padding: 14mm 12mm; overflow: hidden; }
  .frame { position: absolute; inset: 4mm; border: 0.6mm solid #000; }
  .corner { position: absolute; width: 10mm; height: 10mm; background: #000; }
  .ruler { position: relative; height: 9mm; border-bottom: 0.4mm solid #000; margin-bottom: 6mm; }
  .tick { position: absolute; bottom: 0; width: 0.4mm; height: 4mm; background: #000; }
  .tick span { position: absolute; bottom: 4.5mm; left: -2mm; font-size: 7pt; }
  h1 { font-size: 22pt; margin: 0 0 2mm; }
  .meta { font-size: 10pt; margin-bottom: 6mm; }
  .greys { display: flex; gap: 3mm; margin: 6mm 0; }
  .grey { text-align: center; font-size: 8pt; }
  .swatch { width: 18mm; height: 14mm; border: 0.3mm solid #000; margin-bottom: 1mm; }
  .lines div { height: 0; border-top-style: solid; border-color: #000; margin: 2.5mm 0; }
  .checker { width: 40mm; height: 40mm; margin-top: 6mm;
    background: repeating-conic-gradient(#000 0 25%, #fff 0 50%) 0 0 / 5mm 5mm; border: 0.3mm solid #000; }
  .footer { position: absolute; left: 12mm; right: 12mm; bottom: 12mm; font-size: 9pt; text-align: center; }
</style>
</head>
<body>
  <div class="page">
    <div class="frame"></div>
    <div class="corner" style="top:4mm;left:4mm"></div>
    <div class="corner" style="top:4mm;right:4mm"></div>
    <div class="corner" style="bottom:4mm;left:4mm"></div>
    <div class="corner" style="bottom:4mm;right:4mm"></div>

    <div class="ruler">${ticks}</div>
    <h1>Seznik A4 — printer test</h1>
    <div class="meta">Printer: <b>${escapeHtml(printerName ?? 'Bluetooth printer')}</b> · ${escapeHtml(stamp)}<br/>
      Page: A4 210 × 297 mm · Roll: 216 mm · ${dotsPerMm} dots/mm (${dotsPerMm === 12 ? 300 : 203} dpi)</div>

    ${sizes}

    <div class="greys">${greys}</div>

    <div class="lines">
      <div style="border-top-width:0.1mm"></div>
      <div style="border-top-width:0.25mm"></div>
      <div style="border-top-width:0.5mm"></div>
      <div style="border-top-width:1mm"></div>
    </div>

    <div class="checker"></div>

    <div class="footer">All four black corners and the full frame should be on the paper.
      Ruler marks are 10 mm apart.</div>
  </div>
</body>
</html>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char
  );
}
