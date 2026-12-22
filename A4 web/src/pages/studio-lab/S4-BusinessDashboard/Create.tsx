import { ArrowRight, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { StudioPage } from '../types';
import { CATS, TOOLS, type CatId, type Tool } from './data';
import { EASE } from './parts';

const BILLING = ['bill', 'estimate', 'supply'];

export function CreateScreen({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'all' | CatId>('all');
  const [sort, setSort] = useState<'used' | 'az'>('used');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const needle = q.trim().toLowerCase();
  const sections = useMemo(
    () =>
      CATS.filter((c) => cat === 'all' || c.id === cat)
        .map((c) => {
          const tools = TOOLS.filter((t) => t.cat === c.id && (!needle || `${t.label} ${t.hint}`.toLowerCase().includes(needle)));
          tools.sort(sort === 'az' ? (a, b) => a.label.localeCompare(b.label) : (a, b) => (b.uses ?? 0) - (a.uses ?? 0));
          return { c, tools };
        })
        .filter((s) => s.tools.length),
    [cat, needle, sort]
  );
  const found = sections.reduce((n, s) => n + s.tools.length, 0);
  const top = [...TOOLS].sort((a, b) => (b.uses ?? 0) - (a.uses ?? 0)).slice(0, 4);
  const maxUse = top[0].uses ?? 1;
  const open = (t: Tool) => (BILLING.includes(t.key) ? onNavigate('bills') : undefined);

  return (
    <div className="s4-create">
      <nav className="s4-cats" aria-label="Categories">
        <span className="s4-cats-t">Library</span>
        {[{ id: 'all' as const, name: 'All tools' }, ...CATS].map((c) => {
          const n = c.id === 'all' ? TOOLS.length : TOOLS.filter((t) => t.cat === c.id).length;
          const on = cat === c.id;
          return (
            <button key={c.id} type="button" className={`s4-cat${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => setCat(c.id)}>
              {on ? <motion.span layoutId="s4-cat-on" className="s4-cat-on" transition={{ type: 'spring', stiffness: 500, damping: 40 }} /> : null}
              <span>{c.name}</span>
              <em>{n}</em>
            </button>
          );
        })}
        <div className="s4-cats-note">
          <b>Can’t find it?</b>
          <small>Ask the Assistant to lay out any A4 page: a challan, a menu, a notice.</small>
        </div>
      </nav>

      <div className="s4-lib">
        <div className="s4-lib-bar">
          <label className="s4-lib-search">
            <Search size={18} />
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${TOOLS.length} tools`} aria-label="Search tools" />
            {q ? (
              <button type="button" onClick={() => setQ('')} aria-label="Clear search">
                <X size={15} />
              </button>
            ) : (
              <kbd>Ctrl K</kbd>
            )}
          </label>
          <div className="s4-seg" role="group" aria-label="Sort">
            <button type="button" aria-pressed={sort === 'used'} className={sort === 'used' ? 'is-on' : ''} onClick={() => setSort('used')}>
              Most used
            </button>
            <button type="button" aria-pressed={sort === 'az'} className={sort === 'az' ? 'is-on' : ''} onClick={() => setSort('az')}>
              A–Z
            </button>
          </div>
        </div>

        {!needle && cat === 'all' ? (
          <section className="s4-top-tools">
            <h2 className="s4-h3">Your most used · December</h2>
            <div className="s4-top-row">
              {top.map((t, i) => (
                <motion.button
                  key={t.key}
                  type="button"
                  className={`s4-tt${i === 0 ? ' is-pri' : ''}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.3, ease: EASE }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => open(t)}>
                  <span className="s4-tt-h">
                    <span className="s4-tool-ic">
                      <t.icon size={18} />
                    </span>
                    <ArrowRight size={16} />
                  </span>
                  <b>{t.label}</b>
                  <span className="s4-tt-use">
                    <span className="s4-hbar">
                      <motion.i initial={{ width: 0 }} animate={{ width: `${((t.uses ?? 0) / maxUse) * 100}%` }} transition={{ duration: 0.8, delay: 0.2 + i * 0.05, ease: EASE }} />
                    </span>
                    <small>
                      {t.uses} times · last {t.last}
                    </small>
                  </span>
                </motion.button>
              ))}
            </div>
          </section>
        ) : (
          <p className="s4-found" aria-live="polite">
            {found} {found === 1 ? 'tool' : 'tools'}
            {needle ? ` for “${q.trim()}”` : ''}
            {cat !== 'all' ? ` in ${CATS.find((c) => c.id === cat)?.name}` : ''}
          </p>
        )}

        <AnimatePresence mode="popLayout" initial={false}>
          {sections.map((s, si) => (
            <motion.section
              key={s.c.id}
              layout
              className="s4-libsec"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, delay: si * 0.03, ease: EASE }}>
              <header>
                <h2>{s.c.name}</h2>
                <span className="s4-muted">{s.c.blurb}</span>
              </header>
              <ul className="s4-rows">
                {s.tools.map((t) => (
                  <li key={t.key}>
                    <button type="button" className="s4-row" onClick={() => open(t)}>
                      <span className="s4-tool-ic">
                        <t.icon size={18} />
                      </span>
                      <span className="s4-grow">
                        <b>
                          {t.label}
                          {t.tag ? <em className="s4-new">{t.tag}</em> : null}
                        </b>
                        <small>{t.hint}</small>
                      </span>
                      <span className="s4-row-meta">{t.uses ? `${t.uses}× this month` : t.last ? `Last ${t.last}` : ''}</span>
                      <span className="s4-row-go">
                        Open <ArrowRight size={14} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </motion.section>
          ))}
        </AnimatePresence>

        {sections.length === 0 ? (
          <div className="s4-empty">
            <Search size={24} />
            <b>Nothing called “{q.trim()}”</b>
            <small>Try “bill”, “receipt”, “tags” or “OMR”, or ask the Assistant to make the page for you.</small>
            <button type="button" className="s4-btn" onClick={() => setQ('')}>
              Clear search
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
