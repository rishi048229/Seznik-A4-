/** One printer, many papers: routes grow out of the paper slot as you scroll and a page opens at the end of each. */
import { useRef } from 'react';

import { LOW_POWER, useNarrow } from './engine';
import { Sheet, type DocKind } from './docs';
import { Head } from './kit';
import { useScene } from './scene';
import { PrinterFeed } from './screens';
import './motion.css';

const ROWS = [
  [
    ['Notice', ''],
    ['Affidavit', 'is-legal'],
    ['Kids corner', 'is-kids'],
    ['GST bill', 'is-shop'],
  ],
  [
    ['Worksheet', 'is-study'],
    ['Tattoo', 'is-tattoo'],
    ['अनुबंध', 'is-hindi'],
    ['Certificate', 'is-legal'],
  ],
] as const;

/** Two rows of big words, each in the letters of its own section, sliding past each other with the scroll. */
export function BigWords() {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, ({ gsap }, el) => {
    const line = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: LOW_POWER ? true : 0.8 } });
    gsap.utils.toArray<HTMLElement>('.bw-row', el).forEach((row, i) => {
      line.fromTo(row, { xPercent: i ? -28 : 0 }, { xPercent: i ? 0 : -28 }, 0);
    });
  });
  return (
    <div ref={ref} className="bw" aria-hidden>
      {ROWS.map((row, i) => (
        <div key={i} className={`bw-row ${i ? 'is-line' : ''}`}>
          {[...row, ...row].map(([word, face], n) => (
            <span key={n} className={face}>
              {word}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
