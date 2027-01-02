/**
 * Draws templates as they print, for looking at and for measuring.
 *   npx tsx scripts/canvas/gallery.ts <out.html> <file key, e.g. legal | all> [id,id,…]
 */
import { readFileSync, writeFileSync } from 'node:fs';

import { pageSnippet } from '../../src/lib/canvas/html';
import { TEMPLATES } from '../../src/lib/canvas/templates';

const [out, key, ids] = process.argv.slice(2);
const pick = ids?.split(',');
async function main() {
  const list = key === 'all' ? TEMPLATES : (Object.values(await import(`../../src/lib/canvas/templates-pro-${key}`)).find(Array.isArray) as typeof TEMPLATES);
  const font = (w: number, f: string) => `@font-face{font-family:Switzer;font-weight:${w};src:url(data:font/ttf;base64,${readFileSync(f).toString('base64')})}`;
  const fonts = process.env.FONT_REGULAR ? font(400, process.env.FONT_REGULAR) + font(700, process.env.FONT_BOLD ?? process.env.FONT_REGULAR) : '';
  const cards = list
    .filter((x) => !pick || pick.includes(x.id))
    .flatMap((x) => {
      const doc = x.build();
      return doc.pages.map((_, i) => {
        const { html, css } = pageSnippet(doc, i) as { html: string; css: string };
        return `<figure data-id="${x.id}" data-page="${i + 1}"><style>${css}</style><div class="paper">${html}</div><figcaption>${x.id}${doc.pages.length > 1 ? ` p${i + 1}` : ''}</figcaption></figure>`;
      });
    });
  writeFileSync(out, `<!doctype html><meta charset="utf-8"><style>${fonts}body{margin:0;background:#8a8f8c;display:flex;flex-wrap:wrap;gap:6mm;padding:6mm;font-family:Switzer}figure{margin:0}.paper{background:#fff}figcaption{font-size:8mm;color:#fff;font-weight:700}</style>${cards.join('')}`);
  console.log(cards.length, 'pages');
}
void main();
