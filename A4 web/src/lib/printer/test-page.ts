import type { PrinterModel } from './protocol';

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

/**
 * One A4 test page: a border at the printable edge, text from 7 to 32 px, a grey ramp (shows the
 * threshold or dithering at work) and fine lines (shows the dot pitch).
 */
export function testPageHtml(model: PrinterModel, deviceName: string, density: number) {
  const steps = Array.from({ length: 11 }, (_, i) => i * 10);
  const sizes = [7, 9, 11, 14, 18, 24, 32];
  const when = new Date().toLocaleString();
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Printer test page</title>
<style>
  @page { size: A4; margin: 8mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; }
  .page { height: 280mm; border: 2px solid #000; padding: 10mm; display: flex; flex-direction: column; gap: 8mm; }
  h1 { margin: 0; font-size: 30px; }
  .meta { font-size: 13px; line-height: 1.6; }
  .ramp { display: grid; grid-template-columns: repeat(11, 1fr); border: 1px solid #000; }
  .ramp div { height: 22mm; display: flex; align-items: flex-end; justify-content: center; font-size: 10px; padding-bottom: 2px; }
  .ramp span { background: #fff; padding: 0 2px; }
  .sizes p { margin: 0 0 2mm; line-height: 1.2; }
  .lines { display: flex; gap: 6mm; align-items: flex-end; height: 22mm; }
  .lines div { height: 100%; background: #000; }
  .grad { height: 12mm; border: 1px solid #000; background: linear-gradient(90deg, #000, #fff); }
  .corner { margin-top: auto; display: flex; justify-content: space-between; font-size: 12px; }
</style></head>
<body><div class="page">
  <div>
    <h1>Seznik printer test page</h1>
    <div class="meta">
      Printer: <b>${escapeHtml(deviceName)}</b> (${escapeHtml(model.label)}, ${model.pageWidthDots} dots wide, ${model.dotsPerMm} dots/mm)<br>
      Density: ${density} &middot; Printed from the web, ${escapeHtml(when)}
    </div>
  </div>
  <div class="ramp">${steps
    .map((pct) => {
      const level = Math.round(255 - (pct * 255) / 100);
      return `<div style="background: rgb(${level},${level},${level})"><span>${pct}%</span></div>`;
    })
    .join('')}</div>
  <div class="grad"></div>
  <div class="sizes">${sizes.map((size) => `<p style="font-size:${size}px">${size} px &mdash; The quick brown fox jumps over the lazy dog 0123456789</p>`).join('')}</div>
  <div class="lines">${[0.25, 0.5, 1, 2, 4, 8].map((mm) => `<div style="width:${mm}mm" title="${mm} mm"></div>`).join('')}</div>
  <div class="corner"><span>Top-left of this box is the printable corner.</span><span>If every edge of the border shows, the margins fit.</span></div>
</div></body></html>`;
}
