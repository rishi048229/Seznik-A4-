/**
 * Create: the paper cabinet. Every section of the app is a file folder with a coloured tab; open one and its tools
 * lie inside as paper slips whose icons act out what they do. Search looks through every folder at once.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { DeskBar, TopBar } from './chrome';
import { SECTIONS, TEMPLATES, type Tool } from './data';
import { LockIcon, SearchIcon, ToolIcon } from './icons';
import { A4Page } from './pages';

const TAB_X = [0, 58, 116, 30, 88, 146, 10, 70, 128];

export function Cabinet({ nav }: { nav: (p: AppPage) => void }) {
  const [open, setOpen] = useState<string | null>('legal');
  const [q, setQ] = useState('');
  const [demo, setDemo] = useState(0);
  const [hot, setHot] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Icons in the open folder take turns acting out their tool.
  useEffect(() => {
    const t = window.setInterval(() => setDemo((d) => d + 1), 1500);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const pick = (t: Tool) => {
    if (/affidavit/i.test(t.name)) nav('tool');
    else setToast(`Opening ${t.name}…`);
  };

  const query = q.trim().toLowerCase();
  const results = query
    ? SECTIONS.flatMap((s) => s.tools.filter((t) => t.name.toLowerCase().includes(query) || s.name.toLowerCase().includes(query)).map((t) => ({ t, s })))
    : [];

  const slip = (t: Tool, i: number, n: number, sid: string) => {
    const id = `${sid}:${t.name}`;
    const active = hot === id || demo % n === i;
    return (
      <motion.button
        key={id}
        className="a3-slip"
        initial={{ opacity: 0, y: 14, rotate: (i % 3) - 1 }}
        animate={{ opacity: 1, y: 0, rotate: ((i * 37) % 5) * 0.4 - 0.8 }}
        transition={{ delay: 0.025 * i, type: 'spring', stiffness: 320, damping: 26 }}
        whileTap={{ scale: 0.94, rotate: 0 }}
        whileHover={{ y: -3 }}
        onHoverStart={() => setHot(id)}
        onHoverEnd={() => setHot(null)}
        onClick={() => pick(t)}
      >
        <ToolIcon k={t.icon} size={38} active={active} />
        <b>{t.name}</b>
        {t.tag && <small>{t.tag}</small>}
      </motion.button>
    );
  };

  return (
    <div className="a3-screen">
      <TopBar title="Paper cabinet" sub="Everything Seznik can print" />
      <label className="a3-search">
        <SearchIcon />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a paper: affidavit, merge, tracing…" aria-label="Search all papers and tools" />
        {q && (
          <button className="a3-search-x" onClick={() => setQ('')} aria-label="Clear search">
            ×
          </button>
        )}
      </label>

      <div className="a3-scroll a3-cab">
        {query ? (
          <div className="a3-results">
            <p className="a3-muted">
              {results.length} {results.length === 1 ? 'paper' : 'papers'} for “{q}”
            </p>
            <div className="a3-slips">{results.map(({ t, s }, i) => slip(t, i, results.length, s.id))}</div>
            {!results.length && <p className="a3-empty">Nothing here yet. Try “PDF”, “rent” or “Hindi”.</p>}
          </div>
        ) : (
          <>
            <section className="a3-shelf">
              <div className="a3-shelf-h">
                <b>Templates</b>
                <span>108 · 50 with Plus</span>
              </div>
              <div className="a3-shelf-row">
                {TEMPLATES.map((t, i) => (
                  <motion.button
                    key={t.name}
                    className="a3-tpl"
                    initial={{ y: 30, opacity: 0, rotate: 0 }}
                    animate={{ y: 0, opacity: 1, rotate: i % 2 ? 1.5 : -1.5 }}
                    transition={{ delay: 0.05 * i }}
                    whileTap={{ scale: 0.95 }}
                    whileHover={{ y: -6, rotate: 0 }}
                    onClick={() => setToast(t.plus ? `${t.name} is a Plus template` : `Opening ${t.name}…`)}
                  >
                    <A4Page kind={t.kind} width={74} />
                    {t.plus && (
                      <span className="a3-tpl-lock">
                        <LockIcon size={22} locked />
                      </span>
                    )}
                    <small>{t.name}</small>
                  </motion.button>
                ))}
              </div>
            </section>

            <div className="a3-folders">
              {SECTIONS.map((s, si) => {
                const isOpen = open === s.id;
                return (
                  <motion.section
                    key={s.id}
                    layout
                    className={`a3-folder${isOpen ? ' open' : ''}`}
                    style={{ ['--tint' as string]: s.tint, ['--ink' as string]: s.ink, zIndex: si + 1 }}
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.04 * si, layout: { type: 'spring', stiffness: 300, damping: 32 } }}
                  >
                    <motion.button
                      layout="position"
                      className="a3-folder-tab"
                      style={{ marginLeft: TAB_X[si % TAB_X.length] }}
                      onClick={() => setOpen(isOpen ? null : s.id)}
                      aria-expanded={isOpen}
                      whileTap={{ y: 2 }}
                    >
                      <span className="a3-folder-ic">
                        <ToolIcon k={s.icon} size={24} active={isOpen} />
                      </span>
                      {s.name}
                      <em>{s.count}</em>
                    </motion.button>
                    <motion.div layout="position" className="a3-folder-body">
                      <p>{s.blurb}</p>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div key="in" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28 }} className="a3-folder-in">
                            <div className="a3-slips">{s.tools.map((t, i) => slip(t, i, s.tools.length, s.id))}</div>
                            {s.more && <button className="a3-more">{s.more} in {s.name}</button>}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </motion.section>
                );
              })}
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div className="a3-toast" initial={{ y: 30, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: -1 }} exit={{ y: 20, opacity: 0 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <DeskBar page="create" nav={nav} />
    </div>
  );
}
