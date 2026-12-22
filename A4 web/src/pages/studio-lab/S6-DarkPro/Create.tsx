import { ArrowRight, CornerDownLeft, Search, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState, type KeyboardEvent } from 'react';

import type { StudioPage } from '../types';
import { CATS, FILES_LIST, TOOLS, type Tool } from './data';
import { MiniSheet } from './Sheet';
import { EASE } from './shell';

export function Create({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const reduce = useReducedMotion();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>('All');
  const [selKey, setSelKey] = useState('bills');
  const query = q.trim().toLowerCase();
  const list = useMemo(
    () => TOOLS.filter((t) => (cat === 'All' || t.cat === cat) && (!query || `${t.label} ${t.hint} ${t.cat}`.toLowerCase().includes(query))),
    [cat, query]
  );
  const sel: Tool | undefined = list.find((t) => t.key === selKey) ?? list[0];
  const open = (t?: Tool) => t && onNavigate(t.key === 'bills' ? 'bills' : 'create');

  const onKey = (e: KeyboardEvent) => {
    if (!list.length) return;
    const i = Math.max(0, list.findIndex((t) => t.key === sel?.key));
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      setSelKey(list[Math.min(list.length - 1, i + 1)].key);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setSelKey(list[Math.max(0, i - 1)].key);
    } else if (e.key === 'Enter') open(sel);
  };

  const groups = (cat === 'All' ? CATS : [cat]).map((c) => ({ c, tools: list.filter((t) => t.cat === c) })).filter((g) => g.tools.length);
  const recent = FILES_LIST.filter((f) => f.kind === sel?.kind).slice(0, 2);

  return (
    <div className="s6-3col s6-create">
      <aside className="s6-panel s6-tree" aria-label="Categories">
        <div className="s6-panel-h">
          <b>Categories</b>
        </div>
        <div className="s6-tree-g">
          {['All', ...CATS].map((c) => (
            <button key={c} type="button" className={`s6-tree-i${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>
              <i className={`s6-dot c-${c.replace(/\W/g, '').toLowerCase()}`} />
              <span>{c}</span>
              <em>{c === 'All' ? TOOLS.length : TOOLS.filter((t) => t.cat === c).length}</em>
            </button>
          ))}
        </div>
        <div className="s6-tree-foot">
          <p className="s6-small">
            <kbd>↑</kbd> <kbd>↓</kbd> to move, <kbd>Enter</kbd> to open. Tools work offline once loaded.
          </p>
        </div>
      </aside>

      <section className="s6-palette" aria-label="Tools">
        <div className="s6-pal-search">
          <Search size={17} />
          <label className="s6-grow">
            <span className="sr">Search tools</span>
            <input autoFocus={false} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search 46 tools… try “rent”, “tags” or “maths”" />
          </label>
          {q ? (
            <button type="button" className="s6-ib" aria-label="Clear search" onClick={() => setQ('')}>
              <X size={14} />
            </button>
          ) : (
            <kbd className="s6-kbd">/</kbd>
          )}
        </div>
        <div className="s6-chips s6-mobile-only">
          {['All', ...CATS].map((c) => (
            <button key={c} type="button" className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>

        {groups.length === 0 ? (
          <div className="s6-empty">
            <Search size={24} />
            <b>No tool matches “{q.trim()}”</b>
            <p>The Assistant can still make it: describe the page and it lays it out for you.</p>
            <div className="s6-insp-row">
              <button type="button" className="s6-btn" onClick={() => (setQ(''), setCat('All'))}>
                Clear filters
              </button>
              <button type="button" className="s6-btn green">
                <Sparkles size={14} /> Ask the Assistant
              </button>
            </div>
          </div>
        ) : (
          groups.map((g, gi) => (
            <div key={g.c} className="s6-pal-g">
              <p className="s6-pal-gh">
                <i className={`s6-dot c-${g.c.replace(/\W/g, '').toLowerCase()}`} /> {g.c} <em>{g.tools.length}</em>
              </p>
              <ul className="s6-pal-list" role="listbox" aria-label={g.c}>
                {g.tools.map((t, ti) => (
                  <motion.li
                    key={t.key}
                    role="option"
                    aria-selected={sel?.key === t.key}
                    initial={reduce ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(0.3, gi * 0.04 + ti * 0.012), duration: 0.22 }}>
                    <button type="button" className={`s6-tool${sel?.key === t.key ? ' on' : ''}`} onClick={() => setSelKey(t.key)} onDoubleClick={() => open(t)}>
                      <span className="s6-tool-i">
                        <t.icon size={16} />
                      </span>
                      <span className="s6-tool-t">
                        <b>
                          {t.label}
                          {t.tag ? <span className="s6-badge green">NEW</span> : null}
                        </b>
                        <small>{t.hint}</small>
                      </span>
                      {t.uses ? <span className="s6-uses mono">{t.uses}×</span> : null}
                    </button>
                  </motion.li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <aside className="s6-panel s6-insp" aria-label="Tool details">
        {sel ? (
          <>
            <div className="s6-panel-h">
              <b>{sel.label}</b>
              <span className="s6-badge">{sel.cat}</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={sel.key} className="s6-insp-prev" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }}>
                <MiniSheet kind={sel.kind} />
              </motion.div>
            </AnimatePresence>
            <p className="s6-insp-about">{sel.about}</p>
            <dl className="s6-props">
              <div>
                <dt>Paper</dt>
                <dd>A4 thermal</dd>
              </div>
              <div>
                <dt>Prints on</dt>
                <dd>A4 Lite, A4 HD</dd>
              </div>
              <div>
                <dt>Used</dt>
                <dd className="mono">{sel.uses ? `${sel.uses} times` : 'Not yet'}</dd>
              </div>
              <div>
                <dt>On phone</dt>
                <dd>Same tool, synced</dd>
              </div>
            </dl>
            <button type="button" className="s6-btn green wide" onClick={() => open(sel)}>
              Open {sel.label} <span className="s6-kbd-in">
                <CornerDownLeft size={12} />
              </span>
            </button>
            {recent.length ? (
              <div className="s6-devs">
                <p className="s6-tree-l">Recent with this tool</p>
                {recent.map((f) => (
                  <button key={f.id} type="button" className="s6-dev btn" onClick={() => open(sel)}>
                    <MiniSheet kind={f.kind} size={22} />
                    <span>
                      <b>{f.name}</b>
                      <small>{f.edited}</small>
                    </span>
                    <ArrowRight size={13} />
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </aside>
    </div>
  );
}
