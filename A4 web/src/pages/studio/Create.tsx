import { Pin, X } from '~/components/icons/glyph';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { LiveAssistant, LiveSearch, liveIconFor } from '~/components/icons/live';
import { EASE } from '~/components/motion';
import { FEATURES } from '~/lib/features';
import { searchCatalog, studioCatalog, togglePin, usePins, type CatalogTool } from '~/studio/catalog';
import { HOME_SECTIONS, QUICK_ACTIONS, type Tone } from '~/studio/data';
import './create.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

type Filter = 'all' | 'top' | string;

/**
 * Create: every tool in one place. A search box, category tabs, the most used tools first (the + menu, same
 * order as the app), then each home section's other tools. Any tool can be pinned to the sidebar.
 */
export function Create() {
  const reduce = useReducedMotion();
  const catalog = useMemo(() => studioCatalog(), []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const q = query.trim();

  const groups = useMemo(() => {
    const byTo = new Map(catalog.map((tool) => [tool.to, tool]));
    const top = QUICK_ACTIONS.map((action) => byTo.get(action.to)).filter((tool): tool is CatalogTool => Boolean(tool));
    const topSet = new Set(top.map((tool) => tool.to));
    const sections = HOME_SECTIONS.map((section) => ({
      id: section.title,
      title: section.title,
      caption: section.caption,
      tone: section.tone,
      all: section.items.map((item) => byTo.get(item.to)).filter((tool): tool is CatalogTool => Boolean(tool)),
    }));
    return { top, topSet, sections };
  }, [catalog]);

  const shown: { id: string; title: string; caption: string; tone: Tone; tools: CatalogTool[] }[] = q
    ? [{ id: 'results', title: 'Matches', caption: `for “${q}”`, tone: 'mint', tools: searchCatalog(catalog, q) }]
    : filter === 'all'
      ? [
          { id: 'top', title: 'Most used', caption: 'Where most pages start', tone: 'mint', tools: groups.top },
          ...groups.sections.map((section) => ({ ...section, tools: section.all.filter((tool) => !groups.topSet.has(tool.to)) })),
        ]
      : filter === 'top'
        ? [{ id: 'top', title: 'Most used', caption: 'Where most pages start', tone: 'mint', tools: groups.top }]
        : groups.sections.filter((section) => section.id === filter).map((section) => ({ ...section, tools: section.all }));

  const tabs = [{ id: 'all', label: 'All' }, { id: 'top', label: 'Most used' }, ...groups.sections.map((section) => ({ id: section.id, label: section.title }))];
  const empty = shown.every((group) => group.tools.length === 0);

  return (
    <div className="create-page cx">
      <section className="cx-hero">
        <motion.span className="cx-eyebrow" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
          Create
        </motion.span>
        <motion.h1 initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
          Everything that prints on A4
        </motion.h1>
        <motion.label className="cx-find" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE, delay: 0.05 }}>
          <LiveSearch size={22} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rent receipt, PDF, price tags, maze, OMR…" aria-label="Find a tool" autoComplete="off" spellCheck={false} />
          {query ? (
            <button type="button" className="cx-clear" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={18} />
            </button>
          ) : (
            <span className="cx-count">{catalog.length} tools</span>
          )}
        </motion.label>
        {!q ? (
          <LayoutGroup id="cx-tabs">
            <div className="cx-tabs" role="group" aria-label="Category">
              {tabs.map((tab) => {
                const on = filter === tab.id;
                return (
                  <button key={tab.id} type="button" aria-pressed={on} onClick={() => setFilter(tab.id)}>
                    {on ? <motion.span layoutId="cx-tab" className="cx-tab-bubble" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        ) : null}
      </section>

      {empty ? (
        <div className="cx-empty">
          <StoryBox className="cx-empty-ico">
            {FEATURES.assistant ? <LiveAssistant size={30} /> : <LiveSearch size={30} />}
          </StoryBox>
          <h3>Nothing called “{q}” yet</h3>
          <p>{FEATURES.assistant ? 'Describe it to the Assistant and it lays out the page for you, or start from a blank canvas.' : 'Try another word, start from a template, or make it yourself on a blank canvas.'}</p>
          <div className="cx-empty-actions">
            {FEATURES.assistant ? (
              <Link to="/assistant" className="cx-btn is-green">
                Ask the Assistant
              </Link>
            ) : (
              <Link to="/templates" className="cx-btn is-green">
                Browse templates
              </Link>
            )}
            <Link to="/canvas" className="cx-btn">
              Blank canvas
            </Link>
          </div>
        </div>
      ) : (
        shown.map((group, groupIndex) =>
          group.tools.length ? (
            <section key={group.id} className={`cx-group tone-set-${group.tone}`} aria-label={group.title}>
              <div className="cx-group-h">
                <span className="cx-group-dot" aria-hidden />
                <h2>{group.title}</h2>
                <p>{group.caption}</p>
                <span className="cx-group-n">{group.tools.length}</span>
              </div>
              <div className="cx-tiles">
                <AnimatePresence mode="popLayout" initial={!reduce}>
                  {group.tools.map((tool, index) => (
                    <motion.div
                      key={tool.to}
                      layout={!reduce}
                      className="cx-tile-wrap"
                      initial={{ opacity: 0, y: 14, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.35, ease: EASE, delay: Math.min(groupIndex * 3 + index, 16) * 0.02 }}>
                      <Tile tool={tool} tone={tool.tone ?? group.tone} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </section>
          ) : null,
        )
      )}
    </div>
  );
}

function Tile({ tool, tone }: { tool: CatalogTool; tone: Tone }) {
  const pins = usePins();
  const pinned = pins.includes(tool.to);
  const Icon = liveIconFor(tool);
  return (
    <>
      <Link to={tool.to} className={`cx-tile tone-set-${tone}`}>
        {tool.tag ? <span className="cx-tag">{tool.tag}</span> : null}
        <StoryBox start className="cx-squircle">
          <Icon size={24} />
        </StoryBox>
        <span className="cx-tile-text">
          <b>{tool.label}</b>
          <small>{tool.hint ?? tool.section ?? ''}</small>
        </span>
      </Link>
      <button
        type="button"
        className={`cx-pin${pinned ? ' is-pinned' : ''}`}
        onClick={() => togglePin(tool.to)}
        aria-pressed={pinned}
        aria-label={pinned ? `Unpin ${tool.label} from the sidebar` : `Pin ${tool.label} to the sidebar`}
        title={pinned ? 'Unpin from sidebar' : 'Pin to sidebar'}>
        <Pin size={15} fill={pinned ? 'currentColor' : 'none'} />
      </button>
    </>
  );
}
