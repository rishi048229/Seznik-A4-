import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { MAKE_GROUPS, type MakeItem } from '@/lib/create-menu';
import { ArrowRight, Search, X } from '~/components/icons/glyph';
import { StoryIcon } from '~/components/icons/story/StoryIcon';
import { EASE } from '~/components/motion';
import { studioCatalog } from '~/studio/catalog';
import './create-sheet.css';

type WebItem = MakeItem & { web: string };
const GROUPS = MAKE_GROUPS.map((group) => ({ ...group, items: group.items.filter((item): item is WebItem => Boolean(item.web)) }));

type Hit = { label: string; to: string; icon?: MakeItem['icon'] };

/** Everything in the menu first, then every other tool of the workspace. */
function find(query: string): Hit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  const listed: Hit[] = GROUPS.flatMap((g) => g.items.filter((i) => fits(`${i.label} ${g.title} ${i.words ?? ''}`)).map((i) => ({ label: i.label, to: i.web, icon: i.icon })));
  const known = new Set(listed.map((hit) => hit.to));
  const rest = studioCatalog().filter((tool) => !known.has(tool.to) && fits(`${tool.label} ${tool.hint ?? ''}`));
  const starts = (hit: Hit) => (hit.label.toLowerCase().startsWith(words[0]) ? 0 : 1);
  return [...listed, ...rest.map((tool): Hit => ({ label: tool.label, to: tool.to }))].sort((a, b) => starts(a) - starts(b)).slice(0, 20);
}

/** The panel over the + button: every way to start a page, in short groups, with a search. Esc or a click outside closes it. */
export function CreateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <AnimatePresence>{open ? <Panel key="create" onClose={onClose} /> : null}</AnimatePresence>;
}

function Panel({ onClose }: { onClose: () => void }) {
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState(GROUPS[0].id);
  const searching = query.trim().length > 0;
  const hits = searching ? find(query) : [];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    // Not on touch screens: the keyboard would cover the menu.
    if (matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <motion.button
        type="button"
        className="create-scrim"
        aria-label="Close the create menu"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="What are we printing?"
        className="create-panel mk"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.26, ease: EASE }}>
        <div className="mk-head">
          <h2>What are we printing?</h2>
          <form
            className="mk-find"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              if (!hits[0]) return;
              onClose();
              void navigate(hits[0].to);
            }}>
            <Search size={17} aria-hidden />
            <input ref={input} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a tool" aria-label="Find a tool" autoComplete="off" spellCheck={false} />
            {query ? (
              <button type="button" aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={15} />
              </button>
            ) : null}
          </form>
        </div>
        {searching ? (
          hits.length ? (
            <ul className="mk-hits">
              {hits.map((hit) => (
                <Row key={hit.to} {...hit} onPick={onClose} />
              ))}
            </ul>
          ) : (
            <p className="mk-none">Nothing matches “{query.trim()}”. Try a shorter word.</p>
          )
        ) : (
          <>
            <div className="mk-tabs" role="group" aria-label="Kind of work">
              {GROUPS.map((group) => (
                <button key={group.id} type="button" aria-pressed={group.id === tab} onClick={() => setTab(group.id)}>
                  {group.title}
                </button>
              ))}
            </div>
            <div className="mk-groups">
              {GROUPS.map((group) => (
                <section key={group.id} className={group.id === tab ? 'is-on' : undefined} aria-label={group.title}>
                  <h3>{group.title}</h3>
                  <ul>
                    {group.items.map((item) => (
                      <Row key={item.web} label={item.label} to={item.web} icon={item.icon} onPick={onClose} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
        <Link to="/create" className="mk-all" onClick={onClose}>
          See all tools <ArrowRight size={16} aria-hidden />
        </Link>
      </motion.div>
    </>
  );
}

function Row({ label, to, icon = 'doc', onPick }: Hit & { onPick: () => void }) {
  return (
    <li>
      <Link to={to} className="mk-row" onClick={onPick}>
        <StoryIcon name={icon} size={24} />
        <span>{label}</span>
      </Link>
    </li>
  );
}
