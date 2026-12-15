/* PDF pages → canvases with pdf.js, loaded only when someone picks a PDF. */

export const MAX_PDF_PAGES = 20;

export async function pdfToCanvases(file: Blob, onPage?: (page: number, total: number) => void, targetWidth = 2000) {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  try {
    const total = Math.min(doc.numPages, MAX_PDF_PAGES);
    const canvases: HTMLCanvasElement[] = [];
    for (let number = 1; number <= total; number += 1) {
      onPage?.(number, total);
      const page = await doc.getPage(number);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(3, targetWidth / base.width) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, viewport, background: '#fff' }).promise;
      canvases.push(canvas);
      page.cleanup();
    }
    return { canvases, pageCount: doc.numPages };
  } finally {
    void task.destroy();
  }
}
