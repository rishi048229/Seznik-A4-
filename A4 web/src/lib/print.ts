import { withMark } from '~/lib/page-mark';

/**
 * Printing on the web goes through the browser's print dialog, which reaches any printer the
 * computer has (a Seznik printer installed with its driver included) and "Save as PDF".
 * The documents are the same HTML the phone app prints.
 *
 * Page size and margins come from the document's own `@page { size: A4; margin: … }` rule
 * (src/lib/documents/html.ts pageCss), and the A4 page system keeps content inside the page
 * width, so the dialog's default scale (100%) prints at true size: Chrome only shrinks pages
 * whose content is wider than the paper. A page script cannot set the dialog's scale or turn
 * off its "Headers and footers" option (date, title and URL in the margins); people have to
 * untick that once, and Chrome remembers it. For that reason the page title is the document's
 * name, never the site's URL.
 */
export function printHtml(html: string, title = 'Seznik A4') {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(frame);

  const doc = frame.contentDocument!;
  doc.open();
  doc.write(withA4Page(withMark(html)));
  doc.close();
  doc.title = title;

  const run = async () => {
    try {
      await waitForAssets(doc);
      // The dialog's "Save as PDF" names the file after the top window's title.
      const previous = document.title;
      document.title = title;
      frame.contentWindow!.focus();
      frame.contentWindow!.print();
      document.title = previous;
    } finally {
      // Chrome returns from print() when the dialog closes; Safari returns at once, so wait a little.
      setTimeout(() => frame.remove(), 60_000);
    }
  };
  void run();
}

/**
 * Every document prints on A4. The generators all declare their page; anything that does not
 * (pasted or older HTML) gets A4 with 14 mm margins, the plain-document default, instead of the
 * browser's Letter-sized default.
 */
function withA4Page(html: string) {
  if (/@page\b/i.test(html)) return html;
  const rule = '<style>@page { size: A4; margin: 14mm; }</style>';
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (head) => head + rule) : rule + html;
}

/** Open the document in its own tab, for people who want to keep or share it. */
export function openHtmlInTab(html: string) {
  const url = URL.createObjectURL(new Blob([withMark(html)], { type: 'text/html' }));
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 120_000);
}

export function downloadHtml(html: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.html') ? fileName : `${fileName}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function waitForAssets(doc: Document) {
  const images = Array.from(doc.images).filter((image) => !image.complete);
  await Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          image.onload = () => resolve();
          image.onerror = () => resolve();
        })
    )
  );
  await doc.fonts?.ready;
}

/** Read a picked file as a data: URI, for photos placed into documents. */
export function fileToDataUri(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function imageSize(dataUri: string) {
  return new Promise<{ width: number; height: number }>((resolve) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve({ width: 1, height: 1 });
    image.src = dataUri;
  });
}
