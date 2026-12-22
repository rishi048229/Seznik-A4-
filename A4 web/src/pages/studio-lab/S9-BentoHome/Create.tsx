import { ArrowRight, Receipt, Search, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { HOME_SECTIONS } from '~/studio/data';
import type { StudioPage } from '../types';
import { EASE, Tile, grid } from './kit';

const AREA: Record<string, string> = {
  'Print & scan': 'print',
  Business: 'biz',
  Personal: 'personal',
  'Agreements & letters': 'agree',
  Kids: 'kids',
  Study: 'study',
  'Fun & certificates': 'fun',
};

const POPULAR = ['GST bills', 'Price tags', 'Rent receipt', 'Tracing', 'Maths sheets', 'Resume'];

export function Create({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const query = q.trim().toLowerCase();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const groups = useMemo(
    () =>
      HOME_SECTIONS.map((s) => ({ ...s, items: query ? s.items.filter((i) => i.label.toLowerCase().includes(query) || s.title.toLowerCase().includes(query)) : s.items })).filter(
        (s) => s.items.length > 0
      ),
    [query]
  );
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const total = HOME_SECTIONS.reduce((n, g) => n + g.items.length, 0);

  return (
    <motion.div className={`s9-bento s9-create${query ? ' is-search' : ''}`} variants={grid} initial="hidden" animate="show">
      <Tile area="find" className="s9-find">
        <div className="s9-find-head">
          <h1>What are we printing?</h1>
          <p>{total} tools, all made for A4 thermal paper. Most used first.</p>
        </div>
        <label className="s9-find-box">
          <Search size={20} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tools: bill, tracing, rent, OMR…" aria-label="Search tools" />
          {q ? (
            <button type="button" aria-label="Clear search" onClick={() => setQ('')}>
              <X size={16} />
            </button>
          ) : (
            <kbd>Ctrl K</kbd>
          )}
        </label>
        <div className="s9-find-pop">
          <span>Popular</span>
          {POPULAR.map((p) => (
            <button key={p} type="button" onClick={() => setQ(p)}>
              {p}
            </button>
          ))}
        </div>
      </Tile>

      {!query ? (
        <Tile area="feature" tone="green" className="s9-feature">
          <span className="s9-feature-tag">Most used</span>
          <Receipt size={30} />
          <h2>GST bills</h2>
          <p>Tax invoice, bill of supply or estimate, with your UPI QR. CGST, SGST or IGST worked out.</p>
          <motion.button type="button" className="s9-btn s9-btn-white" whileHover={{ x: 3 }} whileTap={{ scale: 0.97 }} onClick={() => onNavigate('bills')}>
            New bill <ArrowRight size={16} />
          </motion.button>
        </Tile>
      ) : null}

      {!query ? (
        <Tile area="ai" tone="ink" className="s9-feature s9-feature-ai">
          <Sparkles size={26} />
          <h2>Or just ask</h2>
          <p>“Make 30 addition sums for class 2” and the Assistant lays it out on A4.</p>
          <button type="button" className="s9-btn s9-btn-glass">Open Assistant</button>
        </Tile>
      ) : null}

      <AnimatePresence mode="popLayout">
        {groups.map((g) => (
          <motion.section
            key={g.title}
            layout
            variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
            className={`s9-tile s9-t-white s9-group s9-ga-${AREA[g.title]}`}
            style={query ? undefined : { gridArea: AREA[g.title] }}>
            <header className="s9-group-head">
              <span className={`s9-group-swatch s9-ic-${g.tone}`} />
              <span>
                <b>{g.title}</b>
                <small>{g.caption}</small>
              </span>
              <em>{g.items.length}</em>
            </header>
            <div className="s9-tools">
              {g.items.map((it) => (
                <motion.button
                  key={it.key}
                  type="button"
                  layout
                  className="s9-tool"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => (it.key === 'bills' ? onNavigate('bills') : undefined)}>
                  <span className={`s9-tool-icon s9-ic-${g.tone}`}>
                    <it.icon size={19} />
                  </span>
                  <span className="s9-tool-label">{it.label}</span>
                  {it.tag ? <em>{it.tag}</em> : null}
                </motion.button>
              ))}
            </div>
          </motion.section>
        ))}
      </AnimatePresence>

      {query && !count ? (
        <Tile className="s9-empty">
          <Search size={26} />
          <b>No tool called “{q}”</b>
          <p>Try “bill”, “sheet” or “card”, or ask the Assistant to make it for you.</p>
          <button type="button" className="s9-btn s9-btn-soft" onClick={() => setQ('')}>
            Show all tools
          </button>
        </Tile>
      ) : null}
      {query && count ? <p className="s9-count">{count} tools match “{q}”</p> : null}
    </motion.div>
  );
}
