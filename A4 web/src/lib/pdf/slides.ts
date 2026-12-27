import { rasterPagesToPdf } from '@/lib/convert/pdf-tools';

import { canvasBytes } from './render';

/**
 * Slides HTML (src/lib/convert/pptx.ts: one `section.slide` per A4 landscape page) → a PDF of landscape A4
 * pages, drawn by the browser at 200 dpi with modern-screenshot (already used for printing). The website's
 * general HTML → PDF path lays pages out portrait, so slides get their own.
 */

const PAGE_PT = { width: 841.89, height: 595.28 };
const DPI = 200;

export async function slidesToPdf(html: string, title: string, onPage?: (done: number, total: number) => void): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { domToCanvas } = await import('modern-screenshot');
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  const pxW = Math.round((PAGE_PT.width * 96) / 72);
  const pxH = Math.round((PAGE_PT.height * 96) / 72);
  frame.style.cssText = `position:fixed;left:-100000px;top:0;width:${pxW}px;height:${pxH}px;border:0;pointer-events:none`;
  document.body.appendChild(frame);
  try {
    const doc = frame.contentDocument!;
    doc.open();
    doc.write(html);
    doc.close();
    await Promise.all(Array.from(doc.images).map((img) => img.decode().catch(() => undefined)));
    await doc.fonts?.ready;
    const slides = Array.from(doc.querySelectorAll<HTMLElement>('section.slide'));
    const pages: { jpeg: Uint8Array; widthPt: number; heightPt: number }[] = [];
    for (const [i, slide] of slides.entries()) {
      const canvas = await domToCanvas(slide, { scale: DPI / 96, backgroundColor: '#ffffff', width: pxW, height: pxH });
      pages.push({ jpeg: await canvasBytes(canvas, 'image/jpeg', 0.9), widthPt: PAGE_PT.width, heightPt: PAGE_PT.height });
      canvas.width = canvas.height = 0;
      onPage?.(i + 1, slides.length);
    }
    return { bytes: await rasterPagesToPdf(pages, title), pageCount: pages.length };
  } finally {
    frame.remove();
  }
}
