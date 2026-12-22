import { Search, Sparkles, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useMemo, useState } from 'react';

import { GROUPS, TOOLS, type GroupId } from './data';
import { Paper, SOFT, SPRING, useS2 } from './ui';

type Filter = 'all' | GroupId;

export function CreatePage() {
  const { go, toast } = useS2();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const q = query.trim().toLowerCase();
  const matches = useMemo(() => TOOLS.filter((t) => (filter === 'all' || t.group === filter) && (!q || `${t.label} ${t.hint} ${t.group}`.toLowerCase().includes(q))), [q, filter]);

  return (
    <div className="s2-wrap">
      <section className="s2-create-hero">
        <motion.span className="s2-eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          Create
        </motion.span>
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
          Everything that prints on A4
        </motion.h1>
        <motion.label className="s2-find" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...SPRING, delay: 0.06 }}>
          <Search size={20} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rent receipt, price tags, maze, OMR…" aria-label="Find a tool" autoComplete="off" />
          {query ? (
            <button type="button" className="s2-icon" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={18} />
            </button>
          ) : (
            <span className="s2-chip is-plain">{TOOLS.length} tools</span>
          )}
        </motion.label>
        <div className="s2-cats">
          <LayoutGroup id="s2-cats">
            <div className="s2-tabs" role="group" aria-label="Category">
              {(['all', ...GROUPS.map((g) => g.id)] as Filter[]).map((id) => {
                const on = filter === id;
                return (
                  <button key={id} type="button" aria-pressed={on} onClick={() => setFilter(id)}>
                    {on ? <motion.span layoutId="s2-cat-b" className="s2-tab-bubble" transition={SPRING} /> : null}
                    <span>{id === 'all' ? 'All' : GROUPS.find((g) => g.id === id)!.label}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>
      </section>

      {matches.length === 0 ? (
        <motion.div className="s2-panel s2-empty" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
          <span className="s2-empty-art">
            <Paper kind="paper" />
          </span>
          <h3>Nothing called “{query}” yet</h3>
          <p>Describe it to the Assistant and it will lay out the page for you, or start from a blank canvas.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="s2-btn is-green" onClick={() => toast('Assistant opened with your words')}>
              <Sparkles size={16} /> Ask Assistant
            </button>
            <button type="button" className="s2-btn" onClick={() => setQuery('')}>
              Show all tools
            </button>
          </div>
        </motion.div>
      ) : (
        GROUPS.map((g, gi) => {
          const tools = matches.filter((t) => t.group === g.id);
          if (!tools.length) return null;
          return (
            <section key={g.id} className="s2-group" style={{ ['--hue' as string]: g.hue }}>
              <motion.div className="s2-group-h" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ ...SPRING, delay: Math.min(gi, 4) * 0.05 }}>
                <span className="s2-group-dot" />
                <h2>{g.label}</h2>
                <p>{g.caption}</p>
                <span className="s2-count">{tools.length}</span>
              </motion.div>
              <div className="s2-tiles">
                <AnimatePresence mode="popLayout">
                  {tools.map((t, i) => (
                    <motion.button
                      key={t.key}
                      layout
                      type="button"
                      className="s2-tile"
                      initial={{ opacity: 0, y: 18, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ ...SPRING, delay: Math.min(gi * 4 + i, 18) * 0.025 }}
                      whileHover={{ y: -5, boxShadow: '0 24px 44px -22px rgba(20,40,30,.45)' }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => (t.target ? go(t.target) : toast(`Opening ${t.label}…`))}>
                      {t.tag ? <span className="s2-tag">{t.tag}</span> : null}
                      <motion.span className="s2-squircle" whileHover={{ rotate: -6 }} transition={SOFT}>
                        <t.icon size={21} />
                      </motion.span>
                      <span>
                        <b>{t.label}</b>
                        <small>{t.hint}</small>
                      </span>
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
