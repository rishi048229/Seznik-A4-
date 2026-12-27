import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import type { AppPage } from '../types';
import { CATS, catOf, TOOLS, type CatId, type ToolDef } from './data';
import { InboxStateIcon, PrinterStateIcon, ToolIcon } from './icons';
import { Tile, useSpotlight } from './kit';

export function HomeScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [cat, setCat] = useState<CatId>('all');
  const [q, setQ] = useState('');
  const [hint, setHint] = useState<ToolDef | null>(null);
  const runOf = useSpotlight(500);

  const query = q.trim().toLowerCase();
  const tools = query
    ? TOOLS.filter((t) => `${t.name} ${t.says}`.toLowerCase().includes(query))
    : cat === 'all'
      ? TOOLS.filter((t) => t.fav)
      : TOOLS.filter((t) => t.cat === cat);
  const active = catOf(cat);

  const open = (t: ToolDef) => {
    if (t.id === 'aff-address') {
      onNavigate('tool');
      return;
    }
    setHint(t);
  };

  return (
    <div className="a9-home">
      <header className="a9-head">
        <div>
          <h1>Namaste, Priya</h1>
          <p>What do you want to print today?</p>
        </div>
        <motion.button type="button" className="a9-printer-pill" onClick={() => onNavigate('print')} whileTap={{ scale: 0.93 }} aria-label="Printer ready, A4 Lite, 64 percent battery">
          <PrinterStateIcon state="ready" size={34} />
          <span>
            <b>Ready</b>
            <small>A4 Lite · 64%</small>
          </span>
        </motion.button>
      </header>

      <label className="a9-search">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M20 20l-4.2-4.2" />
        </svg>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “affidavit”, “merge”, “tracing”" aria-label="Search tools" />
        <span className="a9-mic" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        </span>
      </label>

      <div className="a9-chips" role="tablist" aria-label="Categories">
        {CATS.map((c) => {
          const on = cat === c.id && !query;
          return (
            <motion.button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={on}
              className={`a9-chip${on ? ' on' : ''}`}
              style={{ ['--soft' as string]: c.soft, ['--c' as string]: c.c }}
              onClick={() => {
                setCat(c.id);
                setQ('');
              }}
              whileTap={{ scale: 0.92 }}>
              {on ? <motion.i layoutId="a9-chip-bg" className="a9-chip-bg" transition={{ type: 'spring', stiffness: 420, damping: 32 }} /> : null}
              <span className="a9-chip-ic">
                <ToolIcon name={c.icon} run={on ? 1 : 0} size={24} c={on ? '#fff' : c.c} soft={on ? c.c : c.soft} />
              </span>
              <span>{c.name}</span>
            </motion.button>
          );
        })}
      </div>

      {!query && cat === 'all' ? (
        <motion.button type="button" className="a9-inbox" onClick={() => onNavigate('me')} whileTap={{ scale: 0.97 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <InboxStateIcon count={3} size={46} run={runOf(0, 9)} />
          <span>
            <b>3 pages arrived</b>
            <small>From Claude, ChatGPT and the website · tap to print</small>
          </span>
          <i aria-hidden>›</i>
        </motion.button>
      ) : null}

      <section>
        <div className="a9-sec-head">
          <h2>{query ? `${tools.length} tools found` : cat === 'all' ? 'Your toolbox' : active.name}</h2>
          {!query && cat !== 'all' ? <span style={{ color: active.c }}>{active.count} in all</span> : null}
          {!query && cat === 'all' ? (
            <button type="button" className="a9-link" onClick={() => onNavigate('create')}>
              See all 120+
            </button>
          ) : null}
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={query || cat} className="a9-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {tools.map((t, i) => (
              <Tile key={t.id} tool={t} i={i} run={runOf(i, 10)} onOpen={() => open(t)} />
            ))}
          </motion.div>
        </AnimatePresence>
        {tools.length === 0 ? <p className="a9-empty">No tool called “{q}” yet. Try “PDF” or “label”.</p> : null}
      </section>

      <AnimatePresence>
        {hint ? (
          <motion.div className="a9-sheet-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setHint(null)}>
            <motion.div
              className="a9-sheet"
              style={{ ['--soft' as string]: catOf(hint.cat).soft, ['--c' as string]: catOf(hint.cat).c }}
              initial={{ y: 300 }}
              animate={{ y: 0 }}
              exit={{ y: 300 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}>
              <span className="a9-sheet-ic">
                <ToolIcon name={hint.icon} run={hint.id} size={96} c={catOf(hint.cat).c} soft={catOf(hint.cat).soft} />
              </span>
              <h3>{hint.name}</h3>
              <p>{hint.says}</p>
              <small className="a9-sheet-note">In this preview, Start opens the address affidavit.</small>
              <div className="a9-sheet-btns">
                <button type="button" className="a9-btn is-soft" onClick={() => setHint(null)}>
                  Not now
                </button>
                <button type="button" className="a9-btn" onClick={() => onNavigate('tool')}>
                  Start
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
