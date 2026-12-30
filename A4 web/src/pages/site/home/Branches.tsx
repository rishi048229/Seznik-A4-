/** One printer, many papers: routes grow out of the paper slot as you scroll and a page opens at the end of each. */
import { useRef } from 'react';

import { LOW_POWER, useNarrow } from './engine';
import { Sheet, type DocKind } from './docs';
import { Head } from './kit';
import { useScene } from './scene';
import { PrinterFeed } from './screens';
import './motion.css';

type Leaf = { kind: DocKind; label: string; x: number; y: number; turn: number; split: number };
type Tree = { w: number; h: number; printer: number; slot: number; leaf: number; leaves: Leaf[] };

const WIDE: Tree = {
  w: 900,
  h: 712,
  printer: 330,
  slot: 74,
  leaf: 134,
  leaves: [
    { kind: 'affidavit', label: 'Affidavit', x: 255, y: 205, turn: -3, split: 112 },
    { kind: 'worksheet', label: 'Worksheet', x: 645, y: 205, turn: 3, split: 112 },
    { kind: 'notice', label: 'Notice', x: 88, y: 225, turn: -7, split: 112 },
    { kind: 'bill', label: 'GST bill', x: 812, y: 225, turn: 7, split: 112 },
    { kind: 'certificate', label: 'Certificate', x: 370, y: 484, turn: -2, split: 424 },
    { kind: 'notes', label: 'Study notes', x: 530, y: 484, turn: 2, split: 424 },
    { kind: 'stencil', label: 'Tattoo stencil', x: 196, y: 494, turn: -5, split: 424 },
    { kind: 'resume', label: 'Resume', x: 704, y: 494, turn: 5, split: 424 },
  ],
};
const TALL: Tree = {
  w: 360,
  h: 628,
  printer: 210,
  slot: 47,
  leaf: 92,
  leaves: [
    { kind: 'affidavit', label: 'Affidavit', x: 60, y: 98, turn: -4, split: 58 },
    { kind: 'worksheet', label: 'Worksheet', x: 300, y: 98, turn: 4, split: 58 },
    { kind: 'notice', label: 'Notice', x: 60, y: 284, turn: -3, split: 254 },
    { kind: 'bill', label: 'GST bill', x: 300, y: 284, turn: 3, split: 254 },
    { kind: 'certificate', label: 'Certificate', x: 128, y: 470, turn: -2, split: 440 },
    { kind: 'notes', label: 'Study notes', x: 232, y: 470, turn: 2, split: 440 },
  ],
};

export function Branches() {
  const narrow = useNarrow(760);
  return <Scene key={narrow ? 'tall' : 'wide'} tree={narrow ? TALL : WIDE} />;
}

function Scene({ tree }: { tree: Tree }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, ({ gsap }, el) => {
    const routes = gsap.utils.toArray<SVGPathElement>('.br-route', el);
    const leaves = gsap.utils.toArray<HTMLElement>('.br-leaf', el);
    const line = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el.querySelector('.br-track'), start: 'top 55%', end: 'bottom bottom', scrub: LOW_POWER ? true : 0.6 } });
    routes.forEach((route, i) => {
      const at = i * 0.5;
      line.fromTo(route, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1 }, at);
      line.fromTo(leaves[i], { scale: 0, rotation: tree.leaves[i].turn * 9 }, { scale: 1, rotation: tree.leaves[i].turn, duration: 0.8, ease: 'back.out(1.5)' }, at + 0.8);
    });
    // Once open, the pages breathe a little, only while they are on screen.
    if (LOW_POWER) return;
    const breath = gsap.timeline({ scrollTrigger: { trigger: el, toggleActions: 'play pause resume pause' } });
    gsap.utils.toArray<HTMLElement>('.br-sway', el).forEach((page, i) => {
      breath.fromTo(page, { rotation: -1.4 }, { rotation: 1.4, duration: 2.6 + (i % 3) * 0.5, ease: 'sine.inOut', repeat: -1, yoyo: true }, 0);
    });
  });
  const middle = tree.w / 2;
  const pc = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <section ref={ref} className="band hm-sec br" id="papers">
      <div className="br-track">
        <div className="br-stage container">
          <Head
            eyebrow="One printer"
            title={
              <>
                Every paper you need <em>grows from here.</em>
              </>
            }
            lead="Office, court, school, shop or studio. The same small printer, and nothing to refill."
          />
          <div className="br-tree" style={{ aspectRatio: `${tree.w} / ${tree.h}`, ['--shape' as string]: tree.w / tree.h }} aria-hidden>
            <svg viewBox={`0 0 ${tree.w} ${tree.h}`} fill="none">
              {tree.leaves.map((l) => (
                <path key={l.label} className="br-route" pathLength={1} d={`M${middle} ${tree.slot} V${l.split} C${middle} ${l.split + (l.y - l.split) * 0.75} ${l.x} ${l.split + (l.y - l.split) * 0.1} ${l.x} ${l.y}`} />
              ))}
            </svg>
            {tree.leaves.map((l) => (
              <div key={l.label} className="br-leaf" style={{ left: pc(l.x - tree.leaf / 2, tree.w), top: pc(l.y, tree.h), width: pc(tree.leaf, tree.w), transform: `rotate(${l.turn}deg)` }}>
                <div className="br-sway">
                  <Sheet kind={l.kind} />
                  <b>{l.label}</b>
                </div>
              </div>
            ))}
            <div className="br-printer" style={{ width: pc(tree.printer, tree.w) }}>
              <PrinterFeed model="a4-lite" p={0} kind="notice" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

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
    ['अनुबंध', ''],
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
