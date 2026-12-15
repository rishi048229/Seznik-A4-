/**
 * One PDF page as a picture, with its real paper size (for site plans printed to scale).
 * pdf.js is loaded only when a PDF is opened, so it never weighs on other pages.
 */

export type PdfPage = { dataUri: string; width: number; height: number; widthMm: number; heightMm: number; pageCount: number };

const MM_PER_POINT = 25.4 / 72;

export async function renderPdfPage(file: Blob, pageIndex: number, maxSide = 4000): Promise<PdfPage> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await task.promise;
  try {
    const index = Math.min(Math.max(0, pageIndex), pdf.numPages - 1);
    const page = await pdf.getPage(index + 1);
    const base = page.getViewport({ scale: 1 });
    // Big drawings at about 200 dpi, capped so the browser keeps up.
    const scale = Math.min(maxSide / Math.max(base.width, base.height), 200 / 72);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    return {
      dataUri: canvas.toDataURL('image/png'),
      width: canvas.width,
      height: canvas.height,
      widthMm: base.width * MM_PER_POINT,
      heightMm: base.height * MM_PER_POINT,
      pageCount: pdf.numPages,
    };
  } finally {
    void task.destroy();
  }
}
