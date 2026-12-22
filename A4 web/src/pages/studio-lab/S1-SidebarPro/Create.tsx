import { Search, SearchX, Sparkles, Star, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { GROUPS, PINNED, TOOLS, type GroupId, type Tool } from './data';
import { EASE, Kbd, useS1 } from './ui';

type Filter = 'all' | GroupId;

function ToolButton({ tool, hue, pinned, onPin, index }: { tool: Tool; hue: string; pinned: boolean; onPin: () => void; index: number }) {
  const { go, toast } = useS1();
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.24, delay: Math.min(index, 14) * 0.016, ease: EASE }}>
      <div className="s1-tool" style={{ ['--hue' as string]: hue }}>
        <button
          type="button"
          style={{ position: 'absolute', inset: 0, borderRadius: 'inherit' }}
          aria-label={`${tool.label}. ${tool.hint}`}
          onClick={() => (tool.target ? go(tool.target) : toast(`Opening ${tool.label}…`))}
        />
        <span className="s1-tool-ic">
          <tool.icon size={17} />
        </span>
        <span className="s1-tool-t">
          <b>
            {tool.label}
            {tool.tag ? <span className="s1-tag">{tool.tag}</span> : null}
          </b>
          <small>{tool.hint}</small>
        </span>
        <button type="button" className={`s1-pin${pinned ? ' is-on' : ''}`} onClick={onPin} aria-pressed={pinned} aria-label={pinned ? `Unpin ${tool.label}` : `Pin ${tool.label} to the sidebar`} style={{ position: 'relative', zIndex: 1 }}>
          <Star size={14} fill={pinned ? 'currentColor' : 'none'} />
        </button>
      </div>
    </motion.div>
  );
}

export function CreatePage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [pins, setPins] = useState<string[]>(PINNED);
  const { openPalette } = useS1();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.('input, textarea, select');
      if (e.key === '/' && !typing) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const matches = useMemo(() => TOOLS.filter((t) => (filter === 'all' || t.group === filter) && (!q || `${t.label} ${t.hint} ${t.group}`.toLowerCase().includes(q))), [q, filter]);
  const counts = useMemo(() => Object.fromEntries(GROUPS.map((g) => [g.id, TOOLS.filter((t) => t.group === g.id).length])), []);
  const most = useMemo(() => [...TOOLS].filter((t) => t.uses).sort((a, b) => (b.uses ?? 0) - (a.uses ?? 0)).slice(0, 6), []);
  const toggle = (key: string) => setPins((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  const hue = (g: GroupId) => GROUPS.find((x) => x.id === g)!.hue;

  return (
    <div className="s1-create">
      <motion.div className="s1-head" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
        <div>
          <h1>Create</h1>
          <p>{TOOLS.length} tools that print on A4. Star one to pin it to the sidebar.</p>
        </div>
        <div className="s1-head-actions">
          <button type="button" className="s1-btn" onClick={openPalette}>
            <Search size={14} /> Command menu <Kbd>Ctrl K</Kbd>
          </button>
        </div>
      </motion.div>

      <div className="s1-filterbar">
        <label className="s1-find">
          <Search size={15} />
          <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a tool: rent, tags, maze, OMR…" aria-label="Find a tool" />
          {query ? (
            <button type="button" className="s1-icon-btn" style={{ width: 22, height: 22 }} onClick={() => setQuery('')} aria-label="Clear">
              <X size={13} />
            </button>
          ) : (
            <Kbd>/</Kbd>
          )}
        </label>
        <LayoutGroup id="s1-create-seg">
          <div className="s1-seg" role="group" aria-label="Category">
            {(['all', ...GROUPS.map((g) => g.id)] as Filter[]).map((id) => {
              const on = filter === id;
              const label = id === 'all' ? 'All' : GROUPS.find((g) => g.id === id)!.label;
              return (
                <button key={id} type="button" aria-pressed={on} onClick={() => setFilter(id)}>
                  {on ? <motion.span layoutId="s1-seg-bubble" className="s1-seg-bubble" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
                  <span>
                    {label} <small>{id === 'all' ? TOOLS.length : counts[id]}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      {!q && filter === 'all' ? (
        <section className="s1-group" style={{ marginTop: 6 }}>
          <div className="s1-group-h">
            <h2>Most used</h2>
            <small>by you, this month</small>
          </div>
          <div className="s1-recent-tools">
            {most.map((t) => (
              <div key={t.key} className="s1-tool" style={{ ['--hue' as string]: hue(t.group) }}>
                <span className="s1-tool-ic">
                  <t.icon size={15} />
                </span>
                <span className="s1-tool-t">
                  <b>{t.label}</b>
                  <small>{t.uses} times</small>
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {matches.length === 0 ? (
        <motion.div className="s1-empty" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <span className="s1-empty-ic">
            <SearchX size={20} />
          </span>
          <b>No tool called “{query}”</b>
          <span>Try another word, or ask the Assistant to make it for you.</span>
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <button type="button" className="s1-btn" onClick={() => setQuery('')}>
              Clear search
            </button>
            <button type="button" className="s1-btn is-primary">
              <Sparkles size={14} /> Ask Assistant
            </button>
          </div>
        </motion.div>
      ) : (
        GROUPS.map((g) => {
          const tools = matches.filter((t) => t.group === g.id);
          if (!tools.length) return null;
          return (
            <section key={g.id} className="s1-group">
              <div className="s1-group-h">
                <h2>
                  <i style={{ background: g.hue }} />
                  {g.label}
                </h2>
                <small>{g.caption}</small>
                <em>{tools.length}</em>
              </div>
              <div className="s1-tools">
                <AnimatePresence mode="popLayout" initial={true}>
                  {tools.map((t, i) => (
                    <ToolButton key={t.key} tool={t} hue={g.hue} pinned={pins.includes(t.key)} onPin={() => toggle(t.key)} index={i} />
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
