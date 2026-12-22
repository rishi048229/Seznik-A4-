import { ArrowUpRight, MessageSquareText, Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';

import type { StudioPage } from '../types';
import { DRAWER, DESK } from './data';
import { MiniSheet } from './MiniSheet';
import { EASE } from './shell';

export function Create({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const [q, setQ] = useState('');
  const reduce = useReducedMotion();
  const query = q.trim().toLowerCase();
  const groups = useMemo(
    () =>
      DRAWER.map((c) => ({
        ...c,
        tools: c.tools.filter((t) => !query || `${t.label} ${t.hint} ${c.title}`.toLowerCase().includes(query)),
      })).filter((c) => c.tools.length > 0),
    [query]
  );
  const total = DRAWER.reduce((n, c) => n + c.tools.length, 0);
  const found = groups.reduce((n, c) => n + c.tools.length, 0);

  return (
    <div className="s5-create">
      <header className="s5-create-h">
        <div>
          <p className="s5-date">The drawer</p>
          <h1>What are we printing?</h1>
          <p className="s5-lede">{total} tools, sorted into compartments. Everything prints on plain A4 thermal paper.</p>
        </div>
        <label className="s5-tape-search">
          <Search size={18} strokeWidth={2.4} />
          <span className="sr">Find a tool</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="FIND A TOOL…" autoComplete="off" />
          {q ? (
            <button type="button" aria-label="Clear" onClick={() => setQ('')}>
              <X size={16} />
            </button>
          ) : null}
        </label>
      </header>

      <div className="s5-create-row">
        <nav className="s5-jump" aria-label="Compartments">
          {DRAWER.map((c) => (
            <a key={c.id} href={`#s5-c-${c.id}`} className={`t-${c.tone}`}>
              {c.title} <small>{c.tools.length}</small>
            </a>
          ))}
        </nav>
        <p className="s5-found" aria-live="polite">
          {query ? `${found} of ${total} tools match “${q.trim()}”` : 'Recently used'}
        </p>
        {!query ? (
          <div className="s5-recent">
            {DESK.slice(0, 4).map((s) => (
              <button type="button" key={s.id} className="s5-recent-i" onClick={() => onNavigate(s.kind === 'invoice' ? 'bills' : 'create')}>
                <MiniSheet kind={s.kind} size={40} />
                <span>
                  <b>{s.title}</b>
                  <small>{s.when}</small>
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="s5-drawer">
        <div className="s5-drawer-in">
          <AnimatePresence mode="popLayout">
            {groups.length === 0 ? (
              <motion.div key="empty" className="s5-empty" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <MiniSheet kind="graph" className="s5-empty-sheet" size={90} />
                <b>Nothing in the drawer called “{q.trim()}”.</b>
                <p>Try “bill”, “tags” or “maths”, or ask the Assistant to make it for you.</p>
                <div className="s5-hello-cta">
                  <button type="button" className="s5-btn ink" onClick={() => setQ('')}>
                    Show all tools
                  </button>
                  <button type="button" className="s5-btn paper">
                    <MessageSquareText size={15} /> Ask the Assistant
                  </button>
                </div>
              </motion.div>
            ) : (
              groups.map((c, ci) => (
                <motion.section
                  layout={!reduce}
                  key={c.id}
                  id={`s5-c-${c.id}`}
                  className={`s5-comp t-${c.tone} s5-comp-${c.id}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ delay: query ? 0 : ci * 0.05, duration: 0.4, ease: EASE }}>
                  <header className="s5-comp-h">
                    <span className="s5-plate">{c.title}</span>
                    <small>{c.caption}</small>
                  </header>
                  <ul className="s5-cards">
                    {c.tools.map((t, ti) => (
                      <motion.li key={t.key} layout={!reduce} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: query ? 0 : ci * 0.05 + ti * 0.025, duration: 0.3 }}>
                        <motion.button
                          type="button"
                          className="s5-idx"
                          onClick={() => t.key === 'bills' && onNavigate('bills')}
                          whileHover={reduce ? undefined : { y: -3, rotate: -0.6 }}
                          whileTap={{ scale: 0.98 }}>
                          <span className="s5-idx-ico">
                            <t.icon size={18} strokeWidth={2} />
                          </span>
                          <span className="s5-idx-t">
                            <b>{t.label}</b>
                            <small>{t.hint}</small>
                          </span>
                          {t.tag ? <em className={`s5-idx-tag ${t.tag === 'New' ? 'new' : ''}`}>{t.tag}</em> : <ArrowUpRight className="s5-idx-go" size={15} />}
                        </motion.button>
                      </motion.li>
                    ))}
                  </ul>
                </motion.section>
              ))
            )}
          </AnimatePresence>
        </div>
        <div className="s5-drawer-front" aria-hidden="true">
          <span className="s5-handle" />
        </div>
      </div>
    </div>
  );
}
