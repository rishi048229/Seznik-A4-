import { rasterPagesToPdf } from '@/lib/convert/pdf-tools';

import { canvasBytes } from './render';

/**
 * Slides HTML (src/lib/convert/pptx.ts: one `section.slide` per A4 page) → a PDF of A4 pages, landscape
 * unless the deck is portrait, drawn by the browser at 200 dpi with modern-screenshot (already used for printing). The website's
 * general HTML → PDF path lays pages out portrait, so slides get their own.
 */

const DPI = 200;

export async function slidesToPdf(html: string, title: string, landscape: boolean, onPage?: (done: number, total: number) => void): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { domToCanvas } = await import('modern-screenshot');
  const page = landscape ? { width: 841.89, height: 595.28 } : { width: 595.28, height: 841.89 };
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  const pxW = Math.round((page.width * 96) / 72);
  const pxH = Math.round((page.height * 96) / 72);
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
      pages.push({ jpeg: await canvasBytes(canvas, 'image/jpeg', 0.9), widthPt: page.width, heightPt: page.height });
      canvas.width = canvas.height = 0;
      onPage?.(i + 1, slides.length);
    }
    return { bytes: await rasterPagesToPdf(pages, title), pageCount: pages.length };
  } finally {
    frame.remove();
  }
}
