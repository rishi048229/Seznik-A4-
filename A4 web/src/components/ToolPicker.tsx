import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

import { sectionOf } from '@/lib/sections';
import { suggest } from '@/lib/tools/suggest-core';
import { ChevronRight, Search, X, type LucideIcon } from '~/components/icons/glyph';
import { StoryBox } from '~/components/icons/story/StoryIcon';
import { PageHead } from '~/components/ui';
import { createStore } from '~/lib/store';

import './tool-picker.css';

export type PickItem = { href: string; title: string; hint?: string; icon: LucideIcon; group: string; tag?: string; keywords?: string; /** A small picture of the page itself. */ art?: ReactNode };
export type PickTab = { id: string; title: string; render?: () => ReactNode };

/** Links of the tools opened in this browser, newest first: decides what "Suggested for you" shows. */
const used = createStore<string[]>('a4.tools.used.v1', []);
export const noteOpened = (href: string) => used.set((list) => [href, ...list.filter((x) => x !== href)].slice(0, 40));

export function matches(items: PickItem[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const score = (t: PickItem) => (t.title.toLowerCase().startsWith(words[0]) ? 0 : t.title.toLowerCase().includes(words[0]) ? 1 : 2);
  return items.filter((t) => words.every((w) => `${t.title} ${t.hint ?? ''} ${t.keywords ?? ''}`.toLowerCase().includes(w))).sort((a, b) => score(a) - score(b));
}

export const useSuggested = (items: PickItem[], picks: string[]) => suggest(items, picks, used.use(), 4);

type Props = { title: string; eyebrow?: string; caption?: string; tabs: PickTab[]; items: PickItem[]; picks: string[]; searchHint: string; footer?: ReactNode };

/** One layout for every section page, the same as the app's: search, suggestions, then one group at a time. */
export function ToolPicker({ title, eyebrow, caption, tabs, items, picks, searchHint, footer }: Props) {
  const section = sectionOf(useLocation().pathname);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState(tabs[0].id);
  const suggested = useSuggested(items, picks);
  const now = tabs.find((t) => t.id === tab) ?? tabs[0];
  const searching = query.trim().length > 0;
  const found = searching ? matches(items, query) : [];
  return (
    <>
      <PageHead title={title} eyebrow={eyebrow} caption={caption} />
      <div className="pick" data-section={section}>
        <PickSearch value={query} onChange={setQuery} hint={searchHint} />
        {searching ? (
          found.length ? (
            <PickList items={found} />
          ) : (
            <div className="card empty">
              <Search size={28} />
              <p>Nothing matches “{query.trim()}”. Try a shorter word.</p>
            </div>
          )
        ) : (
          <>
            <Suggested items={suggested} />
            <PickTabs tabs={tabs} value={now.id} onChange={setTab} />
            <div key={now.id} className="pick-body">
              {now.render ? now.render() : <PickList items={items.filter((t) => t.group === now.id)} />}
            </div>
          </>
        )}
        {footer}
      </div>
    </>
  );
}

export function PickSearch({ value, onChange, hint }: { value: string; onChange: (value: string) => void; hint: string }) {
  return (
    <label className="pick-search">
      <Search size={18} aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={hint} aria-label={hint} autoComplete="off" spellCheck={false} />
      {value.trim() ? (
        <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => onChange('')}>
          <X size={16} />
        </button>
      ) : null}
    </label>
  );
}

export function Suggested({ items }: { items: PickItem[] }) {
  return (
    <section aria-label="Suggested for you">
      <h2 className="pick-label">Suggested for you</h2>
      <div className="pick-four">
        {items.map((t) => (
          <Link key={t.href} to={t.href} onClick={() => noteOpened(t.href)}>
            <StoryBox className="pick-big">
              <t.icon size={48} />
            </StoryBox>
            <span>{t.title}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function PickTabs({ tabs, value, onChange }: { tabs: { id: string; title: string }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="pick-tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          onClick={(e) => {
            e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
            onChange(t.id);
          }}>
          {t.title}
        </button>
      ))}
    </div>
  );
}

export function PickList({ items }: { items: PickItem[] }) {
  return (
    <div className="pick-list" data-many={items.length > 6 || undefined}>
      {items.map((t) => (
        <Link key={t.href} to={t.href} onClick={() => noteOpened(t.href)} title={t.hint}>
          {t.art ?? (
            <StoryBox className="pick-icon">
              <t.icon size={42} />
            </StoryBox>
          )}
          <span className="pick-text">
            <b>
              {t.title}
              {t.tag ? <em>{t.tag}</em> : null}
            </b>
            {t.hint ? <small>{t.hint}</small> : null}
          </span>
          <ChevronRight size={16} className="pick-go" />
        </Link>
      ))}
    </div>
  );
}
