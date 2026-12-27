/**
 * Create: the library. Every paper and tool in one searchable list. Search finds across all sections as you type;
 * the chips jump to one section. Templates show real page previews.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { Header, TabBar, Thumb } from './chrome';
import { LIBRARY, TEMPLATES, type LibItem } from './data';
import { Glyph, StateBadge, Tile, type Tint } from './icons';

const TOTAL = 196;

function hl(text: string, q: string): ReactNode {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export function Library({ nav }: { nav: (p: AppPage) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [demo, setDemo] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setDemo((d) => d + 1), 1400);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const query = q.trim().toLowerCase();
  const open = (it: LibItem) => {
    if (/affidavit/i.test(it.name)) nav('tool');
    else if (it.tag === 'Plus') setToast(`${it.name}: some of these need Plus`);
    else setToast(`Opening ${it.name}…`);
  };

  const sections = LIBRARY.filter((s) => cat === 'all' || s.id === cat);
  const results = query
    ? LIBRARY.flatMap((s) => s.items.filter((i) => i.name.toLowerCase().includes(query) || (i.sub ?? '').toLowerCase().includes(query) || s.name.toLowerCase().includes(query)).map((i) => ({ i, s })))
    : [];

  const row = (it: LibItem, tint: Tint, key: string, idx: number, len: number) => {
    return (
      <motion.button key={key} className="a8-row" onClick={() => open(it)} whileTap={{ scale: 0.98 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(idx, 10) * 0.02 }}>
        <Tile name={it.glyph} tint={tint} size={36} active={demo % len === idx} badge={it.tag === 'Plus' ? 'lock' : null} />
        <span className="a8-row-t">
          <b>{hl(it.name, query)}</b>
          {it.sub && <small>{hl(it.sub, query)}</small>}
        </span>
        {it.tag && it.tag !== 'Plus' && <em className={`a8-tag g-${it.tag.toLowerCase()}`}>{it.tag === 'Hindi' ? 'हिंदी' : it.tag}</em>}
        <Glyph name="plus" size={14} />
      </motion.button>
    );
  };

  return (
    <div className="a8-screen">
      <Header kicker={`${TOTAL} papers and tools`} title="Library" />
      <label className="a8-search">
        <Glyph name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: affidavit, merge, Hindi, label…" aria-label="Search the library" />
        {q ? (
          <button className="a8-compose-x" onClick={() => setQ('')} aria-label="Clear">
            ×
          </button>
        ) : (
          <kbd>⌘K</kbd>
        )}
      </label>
      {!query && (
        <div className="a8-cats" role="tablist" aria-label="Sections">
          {[{ id: 'all', name: 'All', count: TOTAL }, ...LIBRARY].map((s) => (
            <button key={s.id} role="tab" aria-selected={cat === s.id} className={cat === s.id ? 'on' : ''} onClick={() => setCat(s.id)}>
              {s.name.replace(' & government', '').replace(' & convert', '').replace(' & photo', '')}
              <em>{s.count}</em>
            </button>
          ))}
        </div>
      )}

      <div className="a8-scroll a8-lib">
        {query ? (
          <>
            <p className="a8-count">
              {results.length} {results.length === 1 ? 'result' : 'results'} for “{q}”
            </p>
            <div className="a8-rows">{results.map(({ i, s }, k) => row(i, s.tint, `${s.id}:${i.name}`, k, results.length))}</div>
            {!results.length && <p className="a8-none">Nothing found. Try “PDF”, “rent” or “photo”.</p>}
          </>
        ) : (
          <>
            {cat === 'all' && (
              <>
                <div className="a8-recent">
                  {[
                    { name: 'Address affidavit', when: '2 min ago', glyph: 'stamp' as const, tint: 'peach' as const },
                    { name: 'Merge', when: 'Yesterday', glyph: 'merge' as const, tint: 'sky' as const },
                    { name: 'Text from photo', when: 'Mon', glyph: 'ocr' as const, tint: 'lilac' as const },
                  ].map((r, i) => (
                    <motion.button key={r.name} className="a8-recent-c" whileTap={{ scale: 0.96 }} onClick={() => (i === 0 ? nav('tool') : setToast(`Opening ${r.name}…`))}>
                      <Tile name={r.glyph} tint={r.tint} size={30} active={demo % 3 === i} />
                      <b>{r.name}</b>
                      <small>{r.when}</small>
                    </motion.button>
                  ))}
                </div>
                <section className="a8-sec">
                  <div className="a8-sec-h">
                    <Tile name="templates" tint="lilac" size={30} active />
                    <b>Templates</b>
                    <span>108 · 50 Plus</span>
                  </div>
                  <div className="a8-tpls">
                    {TEMPLATES.map((t, i) => (
                      <motion.button key={t.name} className="a8-tpl" whileTap={{ scale: 0.95 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} onClick={() => setToast(t.plus ? `${t.name} is a Plus template` : `Opening ${t.name}…`)}>
                        <span className="a8-tpl-p">
                          <Thumb kind={t.kind} w={84} />
                          {t.plus && (
                            <span className="a8-tpl-b">
                              <StateBadge state="lock" size={18} />
                            </span>
                          )}
                        </span>
                        <b>{t.name}</b>
                        <small>{t.plus ? 'Plus' : 'Free'} · {t.uses} uses</small>
                      </motion.button>
                    ))}
                  </div>
                </section>
              </>
            )}
            {sections.map((s) => (
              <section key={s.id} className="a8-sec">
                <div className="a8-sec-h">
                  <Tile name={s.glyph} tint={s.tint} size={30} />
                  <b>{s.name}</b>
                  <span>{s.count}</span>
                </div>
                {s.grid ? (
                  <div className="a8-grid">
                    {s.items.map((it, idx) => {
                      return (
                        <motion.button key={it.name} className="a8-gcell" whileTap={{ scale: 0.94 }} onClick={() => open(it)}>
                          <Tile name={it.glyph} tint={s.tint} size={36} active={demo % s.items.length === idx} badge={it.glyph === 'lock' ? 'lock' : null} />
                          <span>{it.name}</span>
                        </motion.button>
                      );
                    })}
                    <button className="a8-gcell more" onClick={() => setToast('25 more PDF tools')}>
                      <span className="a8-more-n">+25</span>
                      <span>More tools</span>
                    </button>
                  </div>
                ) : (
                  <div className="a8-rows">{s.items.map((it, k) => row(it, s.tint, `${s.id}:${it.name}`, k, s.items.length))}</div>
                )}
                {s.count > s.items.length && !s.grid && (
                  <button className="a8-seeall" onClick={() => setToast(`All ${s.count} in ${s.name}`)}>
                    See all {s.count} →
                  </button>
                )}
              </section>
            ))}
          </>
        )}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div className="a8-toast" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
      <TabBar page="create" nav={nav} badges={{ home: 2, me: 'ok' }} />
    </div>
  );
}
