import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { CATS, TOOLS, type CatId, type ToolDef } from './data';
import { LockStateIcon, ToolIcon } from './icons';
import { Tile, useSpotlight } from './kit';
import { Paper, TEMPLATE_PAGES } from './paper';

const SECTIONS = CATS.filter((c) => c.id !== 'all');
/** Each box with its tools and where its icons sit in the spotlight wave (header icon first, then its tiles). */
const BOXES = SECTIONS.reduce<{ cat: (typeof SECTIONS)[number]; tools: typeof TOOLS; start: number }[]>((acc, cat) => {
  const prev = acc[acc.length - 1];
  const start = prev ? prev.start + 1 + prev.tools.length : 0;
  return [...acc, { cat, tools: TOOLS.filter((t) => t.cat === cat.id), start }];
}, []);
const WAVE = 14;

export function CreateScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [on, setOn] = useState<CatId>('legal');
  const runOf = useSpotlight(380);
  const rootRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);

  /* Scroll spy: the chip of the box you are looking at lights up. */
  useEffect(() => {
    const root = rootRef.current;
    const scroller = root?.closest('.a9-main');
    if (!root || !scroller) return;
    const onScroll = () => {
      const top = scroller.scrollTop + 140;
      let current: CatId = SECTIONS[0].id;
      for (const c of SECTIONS) {
        const el = document.getElementById(`a9-sec-${c.id}`);
        if (el && el.offsetTop <= top) current = c.id;
      }
      setOn(current);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, []);

  /* Keep the lit chip visible in the chip strip. */
  useEffect(() => {
    const strip = chipsRef.current;
    const chip = strip?.querySelector<HTMLElement>(`[data-cat="${on}"]`);
    if (!strip || !chip) return;
    strip.scrollTo({ left: chip.offsetLeft - strip.clientWidth / 2 + chip.offsetWidth / 2, behavior: 'smooth' });
  }, [on]);

  const jump = (id: CatId, el: HTMLElement | null) => {
    setOn(id);
    const target = document.getElementById(`a9-sec-${id}`);
    const scroller = el?.closest('.a9-main');
    if (target && scroller) scroller.scrollTo({ top: target.offsetTop - 118, behavior: 'smooth' });
  };

  const open = (t: ToolDef) => {
    if (t.id === 'aff-address') onNavigate('tool');
  };

  return (
    <div className="a9-create" ref={rootRef}>
      <header className="a9-page-head">
        <h1>All tools</h1>
        <p>120+ tools in 8 colourful boxes. Every icon shows what it does.</p>
      </header>

      <div className="a9-sticky">
        <div className="a9-chips is-tight" role="tablist" aria-label="Jump to a box" ref={chipsRef}>
          {SECTIONS.map((c) => (
            <motion.button
              key={c.id}
              type="button"
              role="tab"
              data-cat={c.id}
              aria-selected={on === c.id}
              className={`a9-chip${on === c.id ? ' on' : ''}`}
              style={{ ['--soft' as string]: c.soft, ['--c' as string]: c.c }}
              onClick={(e) => jump(c.id, e.currentTarget)}
              whileTap={{ scale: 0.92 }}>
              {on === c.id ? <motion.i layoutId="a9-jump-bg" className="a9-chip-bg" /> : null}
              <span>{c.name}</span>
              <b className="a9-chip-n">{c.count}</b>
            </motion.button>
          ))}
        </div>
      </div>

      <section className="a9-tpls-wrap">
        <div className="a9-sec-head">
          <h2>Templates with real previews</h2>
          <span>108 · 50 Plus</span>
        </div>
        <div className="a9-tpls">
          {TEMPLATE_PAGES.map((t, i) => (
            <motion.button key={t.id} type="button" className="a9-tpl" initial={{ opacity: 0, rotate: i % 2 ? 4 : -4, y: 20 }} animate={{ opacity: 1, rotate: 0, y: 0 }} transition={{ delay: 0.05 * i, type: 'spring', stiffness: 220, damping: 18 }} whileTap={{ scale: 0.95 }}>
              <Paper width={104}>
                <t.Page />
              </Paper>
              {t.plus ? (
                <span className="a9-tpl-plus">
                  <LockStateIcon locked size={16} delay={0.7 + i * 0.05} /> Plus
                </span>
              ) : null}
              <strong>{t.name}</strong>
            </motion.button>
          ))}
        </div>
      </section>

      {BOXES.map(({ cat: c, tools, start }) => {
        return (
          <section key={c.id} id={`a9-sec-${c.id}`} className="a9-box" style={{ ['--soft' as string]: c.soft, ['--c' as string]: c.c }}>
            <div className="a9-box-head">
              <span className="a9-box-ic">
                <ToolIcon name={c.icon} run={runOf(start, WAVE)} size={40} c={c.c} soft="#fff" />
              </span>
              <h2>{c.name}</h2>
              <span className="a9-box-n">{c.count}</span>
            </div>
            <div className="a9-grid is-small">
              {tools.map((t, j) => (
                <Tile key={t.id} tool={t} small i={j} run={runOf(start + 1 + j, WAVE)} onOpen={() => open(t)} />
              ))}
              {c.count > tools.length ? <span className="a9-more">+{c.count - tools.length} more</span> : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}
