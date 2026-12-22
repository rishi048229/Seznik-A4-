import { FileText, Image, ScanLine, Search, Type, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { StudioPage } from '../types';
import { SPACES, TOOLS, type SpaceId } from './data';
import { EASE, spaceVars } from './parts';

const EVERYDAY = [
  { key: 'pdf', label: 'Print a file', hint: 'PDF, Word, photos', icon: FileText },
  { key: 'scan', label: 'Scan & sign', hint: 'Camera or photo', icon: ScanLine },
  { key: 'extract', label: 'Extract text', hint: 'From a photo or PDF', icon: Type },
  { key: 'photo', label: 'Photo', hint: 'True size, smooth greys', icon: Image },
];

export function CreateScreen({ space, onNavigate }: { space: SpaceId; onNavigate: (p: StudioPage) => void }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | SpaceId>('all');
  const prevSpace = useRef(space);
  const input = useRef<HTMLInputElement>(null);

  // Picking a space in the top bar narrows the list to it.
  useEffect(() => {
    if (prevSpace.current === space) return;
    prevSpace.current = space;
    setFilter(space);
  }, [space]);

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
  const groups = useMemo(
    () =>
      SPACES.filter((s) => filter === 'all' || s.id === filter)
        .map((s) => ({ s, tools: TOOLS[s.id].filter((t) => !needle || `${t.label} ${t.hint}`.toLowerCase().includes(needle)) }))
        .filter((g) => g.tools.length),
    [filter, needle]
  );
  const total = groups.reduce((n, g) => n + g.tools.length, 0);
  const all = SPACES.reduce((n, s) => n + TOOLS[s.id].length, 0);

  return (
    <div className="s3-create">
      <section className="s3-create-head">
        <div>
          <span className="s3-eyebrow">
            <i className="s3-dot" /> Create
          </span>
          <h1>What are we printing?</h1>
          <p className="s3-muted">{all} tools across five spaces. Everything prints in crisp black on your A4 thermal printer.</p>
        </div>
        <label className="s3-bigsearch">
          <Search size={20} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: bill, resume, maze, OMR…" aria-label="Search tools" />
          {q ? (
            <button type="button" onClick={() => setQ('')} aria-label="Clear search">
              <X size={16} />
            </button>
          ) : (
            <kbd>Ctrl K</kbd>
          )}
        </label>
        <div className="s3-filters" role="group" aria-label="Spaces">
          <button type="button" className={`s3-filter${filter === 'all' ? ' is-on' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
            All <span>{all}</span>
          </button>
          {SPACES.map((s) => (
            <button
              key={s.id}
              type="button"
              style={spaceVars(s.id)}
              className={`s3-filter is-sp${filter === s.id ? ' is-on' : ''}`}
              aria-pressed={filter === s.id}
              onClick={() => setFilter(s.id)}>
              <i className="s3-dot" /> {s.name} <span>{TOOLS[s.id].length}</span>
            </button>
          ))}
        </div>
      </section>

      {!needle ? (
        <section className="s3-everyday">
          <h2 className="s3-h3">Everyday</h2>
          <div className="s3-everyday-row">
            {EVERYDAY.map((t) => (
              <motion.button key={t.key} type="button" className="s3-ed" whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <i>
                  <t.icon size={19} />
                </i>
                <span>
                  <b>{t.label}</b>
                  <small>{t.hint}</small>
                </span>
              </motion.button>
            ))}
          </div>
        </section>
      ) : (
        <p className="s3-results" aria-live="polite">
          {total} {total === 1 ? 'tool' : 'tools'} for “{q.trim()}”
        </p>
      )}

      <AnimatePresence mode="popLayout" initial={false}>
        {groups.map((g, gi) => (
          <motion.section
            key={g.s.id}
            layout
            className="s3-group"
            style={spaceVars(g.s.id)}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, delay: gi * 0.04, ease: EASE }}>
            <header className="s3-group-h">
              <span className="s3-group-badge">
                <i className="s3-dot" />
                {g.s.name}
              </span>
              <span className="s3-muted">{g.s.blurb}</span>
              <span className="s3-group-n">{g.tools.length}</span>
            </header>
            <div className="s3-tools is-dense">
              {g.tools.map((t, i) => (
                <motion.button
                  key={t.key}
                  type="button"
                  className="s3-tool"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.03 + i * 0.018, duration: 0.24, ease: EASE }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => (['bill', 'estimate', 'supply'].includes(t.key) ? onNavigate('bills') : undefined)}>
                  <span className="s3-tool-ic">
                    <t.icon size={20} />
                  </span>
                  <b>{t.label}</b>
                  <small>{t.hint}</small>
                  {t.tag ? <em className="s3-tag">{t.tag}</em> : null}
                </motion.button>
              ))}
            </div>
          </motion.section>
        ))}
      </AnimatePresence>

      {groups.length === 0 ? (
        <motion.div className="s3-empty is-big" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
          <Search size={26} />
          <b>No tool called “{q.trim()}” yet</b>
          <small>Try another word, or ask the Assistant: it can lay out almost any A4 page for you.</small>
          <div className="s3-ask-sugs is-center">
            {['bill', 'resume', 'tracing', 'graph paper'].map((w) => (
              <button key={w} type="button" onClick={() => setQ(w)}>
                {w}
              </button>
            ))}
          </div>
        </motion.div>
      ) : null}
    </div>
  );
}
