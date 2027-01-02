import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import { degrees, rgb, type PDFDocument } from 'pdf-lib';

import { loadPdf, savePdf } from '@/lib/convert/pdf-tools';
import { madePage } from '@/lib/documents/html';
import { MARK_MM, MARK_SHAPES } from '@/lib/page-mark';
import { isPaid } from '@/lib/plan';
import { syncController } from '@/lib/sync/manager';

/** A4 in points, as the app makes all its PDFs. */
const A4 = { width: 595, height: 842 };
const PT = 72 / 25.4;
const WHITE = rgb(1, 1, 1);
const BLACK = rgb(0, 0, 0);

/** How the "Powered by" mark goes on this page's print, or null for none: Professional, or a page that was not made here. */
export function markFor(html: string): { turned: boolean } | null {
  return isPaid(syncController().getSnapshot().user?.plan) ? null : madePage(html);
}

/** Puts the mark on every page of a PDF, as it lies on the sheet. */
export function drawMark(doc: PDFDocument, { turned }: { turned: boolean }) {
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    for (const shape of MARK_SHAPES) {
      // pdf-lib measures up from the bottom of the page, and draws a path downwards from the point it is given.
      const x = turned ? MARK_MM.edge + MARK_MM.height - shape.y : (width / PT - MARK_MM.width) / 2 + shape.x;
      const down = turned ? (height / PT - MARK_MM.width) / 2 + shape.x : height / PT - MARK_MM.edge - MARK_MM.height + shape.y;
      page.drawSvgPath(shape.d, { x: x * PT, y: height - down * PT, scale: shape.scale * PT, rotate: degrees(turned ? -90 : 0), color: shape.white ? WHITE : BLACK });
    }
  }
}

/** A page of ours (HTML) as an A4 PDF in the phone's cache, with the mark where it belongs. */
export async function pagePdf(html: string): Promise<string> {
  const { uri } = await Print.printToFileAsync({ html, width: A4.width, height: A4.height });
  const mark = markFor(html);
  if (!mark) return uri;
  const file = new File(uri);
  const doc = await loadPdf(await file.bytes());
  drawMark(doc, mark);
  file.write(await savePdf(doc));
  return uri;
}
