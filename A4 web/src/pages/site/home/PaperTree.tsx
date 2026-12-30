/** One printer, many papers. The tree prints itself: a signal leaves the printer, runs down a branch and the page at its end comes out. */
import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useRef, useState, type CSSProperties } from 'react';

import { Sheet, type DocKind } from './docs';
import { useNarrow } from './engine';
import { Head } from './kit';
import { playInView, useScene } from './scene';
import { PrinterFeed } from './screens';
import './paper-tree.css';

gsap.registerPlugin(MotionPathPlugin);

const PAPERS: { kind: DocKind; label: string; who: string }[] = [
  { kind: 'notice', label: 'Notice', who: 'For government offices' },
  { kind: 'affidavit', label: 'Affidavit', who: 'For courts and advocates' },
  { kind: 'worksheet', label: 'Worksheet', who: 'For teachers and children' },
  { kind: 'bill', label: 'GST bill', who: 'For shops and traders' },
  { kind: 'stencil', label: 'Tattoo stencil', who: 'For tattoo studios' },
  { kind: 'certificate', label: 'Certificate', who: 'For schools and institutes' },
  { kind: 'notes', label: 'Study notes', who: 'For students' },
  { kind: 'resume', label: 'Resume', who: 'For job seekers' },
];

/** Everything sits on one grid: even columns, with the trunk in the gap between the two middle ones. */
type Grid = { w: number; h: number; printer: number; slot: number; leaf: number; columns: number[]; rows: number[]; count: number };
const WIDE: Grid = { w: 760, h: 668, printer: 300, slot: 66, leaf: 142, columns: [85, 280, 480, 675], rows: [142, 434], count: 8 };
const TALL: Grid = { w: 360, h: 652, printer: 200, slot: 44, leaf: 104, columns: [84, 276], rows: [90, 288, 486], count: 6 };

/** From the paper slot down the trunk, then along a shelf and into the page, with the same round corner everywhere. */
function route(g: Grid, i: number) {
  const x = g.columns[i % g.columns.length];
  const y = g.rows[Math.floor(i / g.columns.length)];
  const mid = g.w / 2;
  const r = g.leaf * 0.11;
  const shelf = y - r * 1.8;
  const side = x < mid ? -1 : 1;
  return `M${mid} ${g.slot} V${shelf - r} Q${mid} ${shelf} ${mid + side * r} ${shelf} H${x - side * r} Q${x} ${shelf} ${x} ${shelf + r} V${y}`;
}

/** Seconds each paper stays in front. */
const STEP = 2.6;

export function PaperTree() {
  const narrow = useNarrow(760);
  return <Tree key={narrow ? 'tall' : 'wide'} grid={narrow ? TALL : WIDE} />;
}

function Tree({ grid }: { grid: Grid }) {
  const ref = useRef<HTMLElement>(null);
  const jump = useRef<((i: number) => void) | null>(null);
  const [now, setNow] = useState(0);
  /** While the tree first grows there is no page to put a frame around. */
  const [growing, setGrowing] = useState(false);
  const papers = PAPERS.slice(0, grid.count);

  useScene(ref, ({ gsap: g }, el) => {
    const all = <T extends Element>(name: string) => g.utils.toArray<T>(name, el);
    const bases = all<SVGPathElement>('.pt-base');
    const lives = all<SVGPathElement>('.pt-live');
    const sheets = all<HTMLElement>('.pt-sheet');
    const labels = all<HTMLElement>('.pt-leaf b');
    const beams = all<HTMLElement>('.pt-beam');
    const dot = el.querySelector('.pt-dot');

    // First the tree grows and every page is printed once.
    const grow = g.timeline();
    grow
      .call(() => setGrowing(true), undefined, 0.01)
      .from('.pt-printer', { y: -26, autoAlpha: 0, duration: 0.7, ease: 'power3.out' })
      .fromTo(bases, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.09 }, 0.35)
      .fromTo(sheets, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power2.out', stagger: 0.09 }, 1)
      .from(labels, { autoAlpha: 0, y: -6, duration: 0.4, stagger: 0.09 }, 1.5);

    // Then one paper after another, for as long as the tree is on screen.
    const round = g.timeline({ repeat: -1 });
    papers.forEach((_, i) => {
      const at = i * STEP;
      round
        .call(() => (setGrowing(false), setNow(i)), undefined, at + 0.01)
        .set(lives[i], { strokeDashoffset: 1, opacity: 1 }, at)
        .set(dot, { opacity: 1 }, at)
        .fromTo(dot, { motionPath: { path: lives[i], align: lives[i], alignOrigin: [0.5, 0.5], start: 0, end: 0 } }, { motionPath: { path: lives[i], align: lives[i], alignOrigin: [0.5, 0.5], start: 0, end: 1 }, duration: 0.75, ease: 'power2.inOut', immediateRender: false }, at)
        .to(lives[i], { strokeDashoffset: 0, duration: 0.75, ease: 'power2.inOut' }, at)
        .to(dot, { opacity: 0, duration: 0.15 }, at + 0.72)
        .fromTo(sheets[i], { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'none', immediateRender: false }, at + 0.75)
        .fromTo(beams[i], { top: '0%', opacity: 1 }, { top: '100%', duration: 0.95, ease: 'none', immediateRender: false }, at + 0.75)
        .to(beams[i], { opacity: 0, duration: 0.15 }, at + 1.65)
        .to(lives[i], { opacity: 0, duration: 0.3 }, at + STEP - 0.3);
    });

    const show = g.timeline({ paused: true }).add(grow).add(round);
    const stop = playInView(el.querySelector('.pt-tree')!, show, 0.3);
    jump.current = (i) => {
      // Whatever was half-way is finished first, so nothing is left cut or lit.
      g.set(sheets, { clipPath: 'inset(0% 0% 0% 0%)' });
      g.set([lives, beams, dot], { opacity: 0 });
      show.time(grow.duration() + i * STEP);
    };
    return () => {
      stop();
      jump.current = null;
    };
  });

  const pc = (v: number, of: number) => `${(v / of) * 100}%`;
  const pick = (i: number) => {
    setGrowing(false);
    setNow(i);
    jump.current?.(i);
  };
  return (
    <section ref={ref} className="band hm-sec pt" id="papers">
      <div className="container pt-grid">
        <div className="pt-copy">
          <Head
            eyebrow="One printer"
            title={
              <>
                Every paper you need <em>grows from here.</em>
              </>
            }
            lead="Office, court, school, shop or studio. The same small printer, and nothing to refill."
          />
          <p className="pt-now">
            <b key={now}>{papers[now].label}</b>
            <span>{papers[now].who}</span>
          </p>
        </div>
        <div className="pt-tree" style={{ aspectRatio: `${grid.w} / ${grid.h}`, '--shape': grid.w / grid.h } as CSSProperties}>
          <svg viewBox={`0 0 ${grid.w} ${grid.h}`} fill="none" aria-hidden>
            {papers.map((p, i) => (
              <path key={p.kind} className="pt-base" pathLength={1} d={route(grid, i)} />
            ))}
            {papers.map((p, i) => (
              <path key={p.kind} className="pt-live" pathLength={1} d={route(grid, i)} />
            ))}
            <circle className="pt-dot" r={grid.leaf * 0.045} />
          </svg>
          {papers.map((p, i) => (
            <button
              key={p.kind}
              type="button"
              className={`pt-leaf ${i === now && !growing ? 'is-now' : ''}`}
              aria-pressed={i === now}
              aria-label={`${p.label}. ${p.who}`}
              onClick={() => pick(i)}
              style={{ left: pc(grid.columns[i % grid.columns.length] - grid.leaf / 2, grid.w), top: pc(grid.rows[Math.floor(i / grid.columns.length)], grid.h), width: pc(grid.leaf, grid.w) }}>
              <span className="pt-page">
                <span className="pt-sheet">
                  <Sheet kind={p.kind} />
                </span>
                <i className="pt-beam" />
              </span>
              <b>{p.label}</b>
            </button>
          ))}
          <div className="pt-printer" style={{ width: pc(grid.printer, grid.w) }} aria-hidden>
            <PrinterFeed model="a4-lite" p={0} kind="notice" busy />
          </div>
        </div>
      </div>
    </section>
  );
}
