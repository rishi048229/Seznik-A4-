import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import type { AppPage } from '../types';
import { DRAWERS, type Paper as PaperKind, type Tool } from './data';
import { Glyph, InboxIcon, LockIcon } from './icons';
import { Paper, TEMPLATE_PAGES } from './paper';

const PAPERS: { id: PaperKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'a4', label: 'A4 page' },
  { id: 'label', label: 'Labels' },
  { id: 'photo', label: 'Photos' },
];

function PaperShape({ kind }: { kind: PaperKind | 'all' }) {
  const box = kind === 'a4' ? [7, 10] : kind === 'label' ? [12, 7] : kind === 'photo' ? [8, 10] : [10, 10];
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      {kind === 'all' ? (
        <>
          <rect x="2" y="3" width="6" height="9" rx="1" />
          <rect x="9" y="6" width="5" height="4" rx="1" />
        </>
      ) : (
        <rect x={8 - box[0] / 2} y={8 - box[1] / 2} width={box[0]} height={box[1]} rx={kind === 'label' ? 2.5 : 1} />
      )}
      {kind === 'photo' ? <circle cx="8" cy="7" r="1.6" /> : null}
    </svg>
  );
}

export function CreateScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [paper, setPaper] = useState<PaperKind | 'all'>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>('legal');
  const [toast, setToast] = useState<string | null>(null);

  const query = q.trim().toLowerCase();
  const fits = (t: Tool) => (paper === 'all' || t.paper === paper) && (!query || t.name.toLowerCase().includes(query));
  const drawers = DRAWERS.map((d) => ({ ...d, shown: d.tools.filter(fits) })).filter((d) => d.shown.length > 0);

  const openTool = (t: Tool) => {
    if (t.name === 'Address affidavit') {
      onNavigate('tool');
      return;
    }
    setToast(t.name);
    window.setTimeout(() => setToast((cur) => (cur === t.name ? null : cur)), 1800);
  };

  return (
    <div className="a4-create">
      <header className="a4-page-head">
        <span className="a4-kicker">Make</span>
        <h1>What should the printer make?</h1>
      </header>

      <label className="a4-search">
        <Glyph name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 200+ pages, forms and tools" aria-label="Search" />
        {q ? (
          <button type="button" onClick={() => setQ('')} aria-label="Clear search">
            ×
          </button>
        ) : null}
      </label>

      <div className="a4-seg" role="tablist" aria-label="Paper">
        {PAPERS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={paper === p.id} className={paper === p.id ? 'on' : ''} onClick={() => setPaper(p.id)}>
            {paper === p.id ? <motion.i layoutId="a4-seg-bg" className="a4-seg-bg" transition={{ type: 'spring', stiffness: 420, damping: 32 }} /> : null}
            <PaperShape kind={p.id} />
            <span>{p.label}</span>
          </button>
        ))}
      </div>

      {!query ? (
        <>
          <section className="a4-anywhere">
            <button type="button" className="a4-any" onClick={() => onNavigate('me')}>
              <InboxIcon count={3} size={22} />
              <strong>Print inbox</strong>
              <small>3 pages waiting</small>
            </button>
            <button type="button" className="a4-any">
              <Glyph name="web" size={22} />
              <strong>From website</strong>
              <small>seznik.in/studio</small>
            </button>
            <button type="button" className="a4-any">
              <Glyph name="ai" size={22} />
              <strong>From your AI</strong>
              <small>Claude · ChatGPT · Gemini · Cursor</small>
            </button>
          </section>

          <section>
            <div className="a4-row-head">
              <h2>Templates</h2>
              <span>108 · 50 Plus</span>
            </div>
            <div className="a4-templates">
              {TEMPLATE_PAGES.map((t, i) => (
                <motion.button
                  key={t.id}
                  type="button"
                  className="a4-tpl"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => openTool({ name: t.name, glyph: 'template', paper: 'a4' })}>
                  <Paper width={96}>
                    <t.Page />
                  </Paper>
                  {t.plus ? (
                    <span className="a4-tpl-plus">
                      <LockIcon locked size={13} delay={0.6 + i * 0.05} /> Plus
                    </span>
                  ) : null}
                  <strong>{t.name}</strong>
                  <small>{t.section}</small>
                </motion.button>
              ))}
            </div>
          </section>
        </>
      ) : null}

      <section className="a4-drawers">
        <div className="a4-row-head">
          <h2>{query ? `${drawers.reduce((n, d) => n + d.shown.length, 0)} matches` : 'Drawers'}</h2>
          <span>{query ? '' : 'Pull one out'}</span>
        </div>
        {drawers.map((d) => {
          const isOpen = !!query || open === d.id;
          return (
            <div key={d.id} className={`a4-drawer${isOpen ? ' open' : ''}`} style={{ ['--tone' as string]: d.tone }}>
              <button type="button" className="a4-drawer-face" onClick={() => setOpen(isOpen ? null : d.id)} aria-expanded={isOpen}>
                <span className="a4-drawer-led" aria-hidden />
                <span className="a4-drawer-ic">
                  <Glyph name={d.glyph} size={22} />
                </span>
                <span className="a4-drawer-txt">
                  <strong>{d.name}</strong>
                  <small>{d.blurb}</small>
                </span>
                <span className="a4-drawer-n">{d.count}</span>
                <span className="a4-drawer-handle" aria-hidden />
              </button>
              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    className="a4-drawer-tray"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
                    <div className="a4-tools">
                      {d.shown.map((t, i) => (
                        <motion.button
                          key={t.name}
                          type="button"
                          className="a4-tool"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.03 * i }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => openTool(t)}>
                          <Glyph name={t.glyph} size={18} />
                          <span>{t.name}</span>
                          {t.plus ? <LockIcon locked size={14} delay={0.2 + i * 0.03} /> : null}
                          {t.isNew ? <em>New</em> : null}
                        </motion.button>
                      ))}
                      {d.count > d.tools.length && !query ? <span className="a4-tool more">+ {d.count - d.tools.length} more</span> : null}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
        {drawers.length === 0 ? <p className="a4-empty">Nothing matches “{q}”. Try “affidavit”, “PDF” or “label”.</p> : null}
      </section>

      <AnimatePresence>
        {toast ? (
          <motion.div className="a4-toast" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
            Opening <b>{toast}</b>…
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
