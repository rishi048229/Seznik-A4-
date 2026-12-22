import { Search, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';

import { GROUPS, POPULAR, TOOLS, type Tool, type ToolGroup } from './data';
import { Hi, press, rise, stagger, useS7 } from './parts';

const toneOf = (g: ToolGroup) => GROUPS.find((x) => x.key === g)?.tone ?? 'teal';

export function Create() {
  const { go } = useS7();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<ToolGroup | 'all'>('all');

  const query = q.trim().toLowerCase();
  const found = useMemo(
    () =>
      TOOLS.filter((t) => (group === 'all' || t.group === group) && (!query || `${t.label} ${t.hi} ${t.hint}`.toLowerCase().includes(query))),
    [query, group],
  );
  const shownGroups = GROUPS.filter((g) => found.some((t) => t.group === g.key));
  const open = (t: Tool) => (t.group === 'business' ? go('bills') : undefined);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div className="s7-head" variants={rise}>
        <div>
          <span className="s7-eyebrow">Make something · कुछ बनाएँ</span>
          <h1>What do you want to make?</h1>
          <Hi>आज क्या प्रिंट करना है?</Hi>
        </div>
      </motion.div>

      <motion.label className="s7-search" variants={rise}>
        <Search size={28} color="#6b6458" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type: bill, resume, price tag, आधार…" aria-label="Search tools" />
        {q ? (
          <button type="button" className="clear" onClick={() => setQ('')} aria-label="Clear search">
            <X size={24} />
          </button>
        ) : null}
      </motion.label>

      <motion.div className="s7-chips" role="group" aria-label="Filter by kind" variants={rise}>
        <button type="button" className="s7-gchip all" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>
          All tools <span className="hi opt">सब</span>
        </button>
        {GROUPS.map((g) => {
          const first = TOOLS.find((t) => t.group === g.key)!;
          return (
            <button key={g.key} type="button" className="s7-gchip" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>
              <span className="s7-ico" data-tone={g.tone}>
                <first.icon size={20} />
              </span>
              {g.label} <span className="hi opt">{g.hi}</span>
            </button>
          );
        })}
      </motion.div>

      {!query && group === 'all' ? (
        <motion.section className="s7-group" variants={rise}>
          <div className="s7-group-h" data-tone="teal">
            <i />
            <h2>Used most</h2>
            <Hi>सबसे ज़्यादा</Hi>
          </div>
          <div className="s7-popular">
            {POPULAR.map((key) => {
              const t = TOOLS.find((x) => x.key === key)!;
              const tone = toneOf(t.group);
              return (
                <motion.button key={key} type="button" className="s7-pop" data-tone={tone} {...press} onClick={() => open(t)}>
                  <span className="s7-ico" data-tone={tone}>
                    <t.icon size={28} />
                  </span>
                  {t.label}
                </motion.button>
              );
            })}
          </div>
        </motion.section>
      ) : null}

      <AnimatePresence mode="popLayout">
        {found.length === 0 ? (
          <motion.div key="empty" className="s7-empty" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span className="s7-ico" data-tone="violet" style={{ width: 72, height: 72, borderRadius: 24 }}>
              <Sparkles size={34} />
            </span>
            <b>No tool called “{q}”</b>
            <p>The Assistant can make most pages from a sentence. Try “{q} for my shop”.</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="s7-btn primary" onClick={() => go('home')}>
                <Sparkles size={20} /> Ask the Assistant
              </button>
              <button type="button" className="s7-btn ghost" onClick={() => { setQ(''); setGroup('all'); }}>
                Show all tools
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {shownGroups.map((g) => {
        const tools = found.filter((t) => t.group === g.key);
        return (
          <section key={g.key} className="s7-group">
            <div className="s7-group-h" data-tone={g.tone}>
              <i />
              <h2>{g.label}</h2>
              <Hi>{g.hi}</Hi>
              <span className="n">
                {tools.length} {tools.length === 1 ? 'tool' : 'tools'}
              </span>
            </div>
            <motion.div className="s7-tiles" variants={stagger} initial="hidden" animate="show" key={`${g.key}-${query}-${group}`}>
              {tools.map((t) => (
                <motion.button key={t.key} type="button" className="s7-tile" data-tone={g.tone} variants={rise} {...press} onClick={() => open(t)}>
                  {t.isNew ? <span className="s7-new">NEW</span> : null}
                  <span className="s7-ico" data-tone={g.tone}>
                    <t.icon size={28} />
                  </span>
                  <b>{t.label}</b>
                  <Hi>{t.hi}</Hi>
                  <small>{t.hint}</small>
                </motion.button>
              ))}
            </motion.div>
          </section>
        );
      })}
    </motion.div>
  );
}
