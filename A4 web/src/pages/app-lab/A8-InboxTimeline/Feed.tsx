/**
 * Home: the feed. One timeline of everything: pages sent from the website or your AI, drafts, scheduled and
 * finished prints, sync. Make something new from the composer at the top. Every row has a status-dot icon whose
 * badge says where that thing is right now.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { Header, SourceTag, TabBar, Thumb } from './chrome';
import { ARRIVING, EVENTS, KIND_LOOK, LIBRARY, type Ev, type EvKind } from './data';
import { Glyph, Tile, type Badge } from './icons';

type Filter = 'all' | 'inbox' | 'draft' | 'printed' | 'sync';
const FILTERS: { id: Filter; label: string; kinds: EvKind[] }[] = [
  { id: 'all', label: 'All', kinds: [] },
  { id: 'inbox', label: 'Inbox', kinds: ['inbox'] },
  { id: 'draft', label: 'Drafts', kinds: ['draft', 'scheduled'] },
  { id: 'printed', label: 'Printed', kinds: ['printed', 'failed'] },
  { id: 'sync', label: 'Sync', kinds: ['sync'] },
];

const CHIPS: { label: string; glyph: 'stamp' | 'worksheet' | 'scan' | 'ocr' | 'merge' | 'page' }[] = [
  { label: 'Affidavit', glyph: 'stamp' },
  { label: 'Worksheet', glyph: 'worksheet' },
  { label: 'Scan', glyph: 'scan' },
  { label: 'Text from photo', glyph: 'ocr' },
  { label: 'Merge PDF', glyph: 'merge' },
  { label: 'Rent receipt', glyph: 'page' },
];

const ALL_ITEMS = LIBRARY.flatMap((s) => s.items.map((i) => ({ ...i, section: s.name, tint: s.tint })));

export function Feed({ nav }: { nav: (p: AppPage) => void }) {
  const [events, setEvents] = useState<Ev[]>(EVENTS);
  const [fresh, setFresh] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [printing, setPrinting] = useState<string | null>(null);
  const [pct, setPct] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setEvents((e) => [ARRIVING, ...e]);
      setFresh(ARRIVING.id);
    }, 2200);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!printing) return;
    let p = 0;
    const id = printing;
    const t = window.setInterval(() => {
      p = Math.min(100, p + 4);
      setPct(p);
      if (p >= 100) {
        window.clearInterval(t);
        setEvents((list) => list.map((e) => (e.id === id ? { ...e, kind: 'printed', time: '10:46', meta: `Printed on A4 HD at 10:46 · ${e.pages ?? 1} ${(e.pages ?? 1) > 1 ? 'pages' : 'page'}` } : e)));
        setPrinting(null);
      }
    }, 120);
    return () => window.clearInterval(t);
  }, [printing]);

  useEffect(() => {
    if (!fresh) return;
    const t = window.setTimeout(() => setFresh(null), 5200);
    return () => window.clearTimeout(t);
  }, [fresh]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const startPrint = (id: string) => {
    if (printing) return setToast('One page is printing. This one is next in the queue.');
    setPct(0);
    setPrinting(id);
  };

  const shown = events.filter((e) => filter === 'all' || FILTERS.find((f) => f.id === filter)?.kinds.includes(e.kind));
  const counts = { inbox: events.filter((e) => e.kind === 'inbox').length, draft: events.filter((e) => e.kind === 'draft' || e.kind === 'scheduled').length };
  const query = q.trim().toLowerCase();
  const sugg = query ? ALL_ITEMS.filter((i) => i.name.toLowerCase().includes(query) || i.section.toLowerCase().includes(query)).slice(0, 4) : [];
  const days = ['Today', 'Yesterday'] as const;

  const open = (name: string) => {
    if (/affidavit/i.test(name)) nav('tool');
    else setToast(`Opening ${name}…`);
  };

  return (
    <div className="a8-screen">
      <Header
        kicker="Thursday, 26 December"
        title="Feed"
        right={
          <div className="a8-head-pills">
            <motion.button className="a8-pill" whileTap={{ scale: 0.94 }} onClick={() => nav('print')} aria-label="Printer A4 HD, 82 percent">
              <Tile name="printer" tint="green" badge={printing ? 'busy' : 'ok'} size={28} />
              <span>
                A4 HD<small>82%</small>
              </span>
            </motion.button>
            <motion.button className="a8-pill" whileTap={{ scale: 0.94 }} onClick={() => nav('me')} aria-label="Cloud synced">
              <Tile name="cloud" tint="sky" badge="ok" size={28} />
            </motion.button>
          </div>
        }
      />

      <div className="a8-composer">
        <div className="a8-compose-row">
          <span className="a8-compose-plus">
            <Glyph name="plus" size={18} />
          </span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Make a page… try “address affidavit”" aria-label="Make something new" />
          <AnimatePresence>
            {q && (
              <motion.button className="a8-compose-x" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} onClick={() => setQ('')} aria-label="Clear">
                ×
              </motion.button>
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {query ? (
            <motion.div key="s" className="a8-sugg" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              {sugg.map((s) => (
                <button key={s.name} className="a8-sugg-row" onClick={() => open(s.name)}>
                  <Tile name={s.glyph} tint={s.tint} size={30} active />
                  <span>
                    <b>{s.name}</b>
                    <small>{s.section}</small>
                  </span>
                  <em>↵</em>
                </button>
              ))}
              {!sugg.length && <p className="a8-none">No match. Try “rent”, “PDF” or “Hindi”.</p>}
            </motion.div>
          ) : (
            <motion.div key="c" className="a8-chips" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {CHIPS.map((c, i) => (
                <motion.button key={c.label} className="a8-chip" whileTap={{ scale: 0.93 }} onClick={() => (c.label === 'Affidavit' ? nav('tool') : setToast(`Opening ${c.label}…`))} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }}>
                  <Glyph name={c.glyph} size={16} />
                  {c.label}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="a8-filters" role="tablist" aria-label="Show">
        {FILTERS.map((f) => {
          const n = f.id === 'inbox' ? counts.inbox : f.id === 'draft' ? counts.draft : 0;
          return (
            <button key={f.id} role="tab" aria-selected={filter === f.id} className={filter === f.id ? 'on' : ''} onClick={() => setFilter(f.id)}>
              {filter === f.id && <motion.i layoutId="a8-filter" className="a8-filter-bg" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span>
                {f.label}
                {n > 0 && <em>{n}</em>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="a8-scroll a8-feed">
        {days.map((day) => {
          const list = shown.filter((e) => e.day === day);
          if (!list.length) return null;
          return (
            <section key={day}>
              <h2 className="a8-day">
                {day} <span>· {list.length}</span>
                <AnimatePresence>
                  {day === 'Today' && fresh && (
                    <motion.button className="a8-newtag" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} onClick={() => setFresh(null)}>
                      <Glyph name="inbox" size={14} active /> New from ChatGPT
                    </motion.button>
                  )}
                </AnimatePresence>
              </h2>
              <AnimatePresence initial={false}>
                {list.map((e, i) => {
                  const isPrinting = printing === e.id;
                  const look = KIND_LOOK[e.kind];
                  const badge: Badge = isPrinting ? 'busy' : e.id === fresh ? 'new' : e.kind === 'inbox' ? 'new' : look.badge;
                  return (
                    <motion.article
                      key={e.id}
                      layout
                      className={`a8-ev k-${e.kind}${e.id === fresh ? ' fresh' : ''}`}
                      initial={e.id === fresh ? { opacity: 0, y: -24, scale: 0.97 } : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 30, delay: e.id === fresh ? 0 : Math.min(i, 6) * 0.04 }}
                    >
                      <time className="a8-ev-time">{e.time}</time>
                      <span className="a8-ev-node">
                        <Tile name={isPrinting ? 'printer' : look.glyph} tint={isPrinting ? 'green' : look.tint} badge={badge} size={32} active={isPrinting} />
                      </span>
                      <div className="a8-ev-card">
                        <div className="a8-ev-top">
                          {e.source ? <SourceTag source={e.source} /> : <span className="a8-src">Cloud sync</span>}
                          <span className={`a8-kind k-${isPrinting ? 'printing' : e.kind}`}>{isPrinting ? 'Printing' : look.label}</span>
                        </div>
                        <div className="a8-ev-body">
                          <div className="a8-ev-txt">
                            <b>{e.title}</b>
                            <small>{isPrinting ? `On A4 HD · ${Math.round(pct)}%` : e.meta}</small>
                          </div>
                          {e.thumb && <Thumb kind={e.thumb} w={40} />}
                        </div>
                        {isPrinting && (
                          <div className="a8-bar">
                            <motion.i style={{ width: `${pct}%` }} />
                          </div>
                        )}
                        {!isPrinting && (e.kind === 'inbox' || e.kind === 'draft' || e.kind === 'failed' || e.kind === 'scheduled') && (
                          <div className="a8-ev-actions">
                            {e.kind === 'inbox' && (
                              <>
                                <motion.button className="a8-btn sm primary" whileTap={{ scale: 0.94 }} onClick={() => startPrint(e.id)}>
                                  <Glyph name="printer" size={15} /> Print now
                                </motion.button>
                                <button className="a8-btn sm" onClick={() => nav('print')}>
                                  Add to queue
                                </button>
                              </>
                            )}
                            {e.kind === 'draft' && (
                              <button className="a8-btn sm" onClick={() => nav('tool')}>
                                <Glyph name="draft" size={15} /> Continue
                              </button>
                            )}
                            {e.kind === 'failed' && (
                              <motion.button className="a8-btn sm warn" whileTap={{ scale: 0.94 }} onClick={() => startPrint(e.id)}>
                                Retry on A4 HD
                              </motion.button>
                            )}
                            {e.kind === 'scheduled' && (
                              <>
                                <button className="a8-btn sm" onClick={() => startPrint(e.id)}>
                                  Print now
                                </button>
                                <button className="a8-btn sm ghost">Change time</button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </section>
          );
        })}
        <p className="a8-end">That’s everything from the last 2 days.</p>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div className="a8-toast" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <TabBar page="home" nav={nav} badges={{ home: counts.inbox, print: printing ? 'busy' : null, me: 'ok' }} />
    </div>
  );
}
