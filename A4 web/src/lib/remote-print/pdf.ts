import { MODELS } from '~/lib/printer/protocol';
import { htmlPages } from '~/lib/printer/render';
import { buildPdf } from './pdf-writer';

/**
 * Print from anywhere, website side: lays a document out exactly as "Print on Seznik" does (the same A4 page
 * breaks, 8 dots per mm) and packs the pages into a small PDF of JPEG images for the phone to print.
 */

export type RenderedPdf = { bytes: Uint8Array; pageCount: number };

export async function htmlToPdf(html: string, onPage?: (done: number, total: number) => void): Promise<RenderedPdf> {
  const model = MODELS.A80;
  const pages = await htmlPages(html, model);
  try {
    const images: { jpeg: Uint8Array; width: number; height: number }[] = [];
    for (let i = 0; i < pages.count; i += 1) {
      const canvas = await pages.render(i);
      images.push({ jpeg: await toJpeg(canvas), width: canvas.width, height: canvas.height });
      // Free the page-sized canvas before the next one.
      canvas.width = canvas.height = 0;
      onPage?.(i + 1, pages.count);
    }
    return { bytes: buildPdf(images, model.dotsPerMm), pageCount: images.length };
  } finally {
    pages.dispose();
  }
}

async function toJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));
  if (!blob) throw new Error('Could not prepare the page.');
  return new Uint8Array(await blob.arrayBuffer());
}
