import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { mm } from '@/lib/printables/image-data';

/** Printable area of A4 with 8 mm margins (a hair short in height so a page never spills). */
const PAGE_W = 194;
const PAGE_H = 280;
const GAP = 4;

export type PerPage = '1' | '2' | '4' | '6';
export type ImageFit = 'fit' | 'fill';

const GRIDS: Record<PerPage, { cols: number; rows: number }> = {
  '1': { cols: 1, rows: 1 },
  '2': { cols: 1, rows: 2 },
  '4': { cols: 2, rows: 2 },
  '6': { cols: 2, rows: 3 },
};

/** Photos laid out on A4 pages: one or a few per page, whole (fit) or filling their box (fill). */
export function imagesHtml(
  images: { uri: string; width: number; height: number }[],
  options: { perPage: PerPage; fit: ImageFit; turn: boolean }
) {
  const { cols, rows } = GRIDS[options.perPage];
  const per = cols * rows;
  const cellW = (PAGE_W - (cols - 1) * GAP) / cols;
  const cellH = (PAGE_H - (rows - 1) * GAP) / rows;
  const cellWide = cellW > cellH;

  const pages: string[] = [];
  for (let start = 0; start < images.length; start += per) {
    const cells = images
      .slice(start, start + per)
      .map((image) => {
        const wide = image.width > image.height;
        // Turn a wide photo on a tall box (or the other way round) so it prints bigger.
        const turned = options.turn && image.width !== image.height && wide !== cellWide;
        const img = `<img src="${image.uri}" alt="" />`;
        return turned
          ? `<div class="cell"><div class="rot" style="width:${mm(cellH)}mm;height:${mm(cellW)}mm">${img}</div></div>`
          : `<div class="cell">${img}</div>`;
      })
      .join('');
    pages.push(`<div class="pg">${cells}</div>`);
  }

  return wrapPrintHtml(
    pages.join(''),
    `@page { size: A4; margin: 8mm; }
     html, body { padding: 0; margin: 0; }
     * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
     .pg { width: ${PAGE_W}mm; height: ${PAGE_H}mm; display: grid; gap: ${GAP}mm; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); grid-template-rows: repeat(${rows}, minmax(0, 1fr)); overflow: hidden; break-after: page; page-break-after: always; }
     .pg:last-child { break-after: auto; page-break-after: auto; }
     .cell { position: relative; overflow: hidden; min-width: 0; min-height: 0; }
     .cell img { width: 100%; height: 100%; max-width: none; object-fit: ${options.fit === 'fill' ? 'cover' : 'contain'}; display: block; }
     .rot { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(90deg); }
     @media screen { .pg { margin: 8mm auto 16mm; } }`
  );
}

export type TextSize = 'small' | 'normal' | 'large';
const TEXT_PT: Record<TextSize, number> = { small: 9, normal: 11, large: 14 };

/** A plain text file, printed as it is (lines kept, long lines wrapped). */
export function textFileHtml(content: string, options: { size: TextSize; mono: boolean; title?: string }) {
  const title = options.title?.trim() ? `<h1 class="file">${escapeHtml(options.title.trim())}</h1>` : '';
  return wrapPrintHtml(
    `${title}<pre class="doc">${escapeHtml(content)}</pre>`,
    `body { padding: 0; }
     h1.file { font-size: 10pt; font-weight: 600; color: #333; margin: 0 0 4mm; padding-bottom: 2mm; border-bottom: 0.3mm solid #000; }
     pre.doc { margin: 0; font-size: ${TEXT_PT[options.size]}pt; line-height: 1.4; tab-size: 4;
       font-family: ${options.mono ? "ui-monospace, 'Cascadia Mono', Consolas, 'Courier New', monospace" : "system-ui, -apple-system, 'Segoe UI', sans-serif"}; }
     @media screen { body { padding: 14mm; } }`
  );
}
