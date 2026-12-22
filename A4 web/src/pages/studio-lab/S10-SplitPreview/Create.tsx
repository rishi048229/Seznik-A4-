import { ArrowRight, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { HOME_SECTIONS, QUICK_ACTIONS, type StudioItem } from '~/studio/data';
import type { StudioPage } from '../types';
import { Doc, Scaled, TOOL_KIND } from './docs';
import { Desk, EASE, itemIn, listIn } from './kit';
import type { PrintDoc } from './Shell';

const HINTS: Record<string, string> = {
  bills: 'Tax invoice, bill of supply or estimate. CGST and SGST, or IGST, worked out, with your UPI QR.',
  shop: '24 shelf tags on a sheet with MRP, your price, % off and a barcode.',
  office: 'Rent receipts, salary slips, certificates and visiting cards, without Word.',
  rent: 'One receipt per month, three to a page, with a revenue stamp box for HRA.',
  salary: 'Earnings, deductions and net pay in words, on your letterhead.',
  card: '10 visiting cards on one A4 sheet, with crop marks.',
  trace: 'Dotted capitals to trace, with name and date lines.',
  maths: '30 sums a page, any level, answer key on page two.',
  omr: '40 questions, A to D bubbles, roll number grid.',
  'rent-agreement': 'Rent agreement in the usual format, with space for stamp paper.',
  qpaper: 'Questions, marks and answer space, laid out like a school paper.',
  label: 'Address and name stickers, 34 sheet sizes.',
  cert: 'Appreciation, participation or completion, inside a double border.',
  kcert: 'A bright award for little winners, name and reason filled in.',
};

type Tool = StudioItem & { section: string; caption: string };

export function Create({ onNavigate, setDoc }: { onNavigate: (p: StudioPage) => void; setDoc: (d: PrintDoc) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const all: Tool[] = useMemo(() => HOME_SECTIONS.flatMap((s) => s.items.map((i) => ({ ...i, section: s.title, caption: s.caption }))), []);
  const [active, setActive] = useState<Tool>(() => all.find((t) => t.key === 'bills') ?? all[0]);
  const query = q.trim().toLowerCase();

  const groups = useMemo(
    () =>
      HOME_SECTIONS.filter((s) => cat === 'All' || s.title === cat)
        .map((s) => ({ ...s, items: s.items.filter((i) => !query || i.label.toLowerCase().includes(query) || s.title.toLowerCase().includes(query)) }))
        .filter((s) => s.items.length),
    [cat, query]
  );
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const kind = TOOL_KIND[active.key] ?? 'notes';
  const hint = HINTS[active.key] ?? QUICK_ACTIONS.find((a) => a.key === active.key)?.hint ?? active.caption;

  useEffect(() => setDoc({ title: `${active.label} · sample page`, pages: 1 }), [active, setDoc]);

  return (
    <div className="s10-split s10-create">
      <motion.div className="s10-left" variants={listIn} initial="hidden" animate="show">
        <motion.div className="s10-intro" variants={itemIn}>
          <small>Create</small>
          <h1>What are we printing?</h1>
          <p>Point at a tool to see the page it makes. {all.length} tools, all sized for A4.</p>
        </motion.div>

        <motion.div className="s10-filter" variants={itemIn}>
          <label className="s10-search">
            <Search size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: bill, tracing, rent, OMR…" aria-label="Search tools" />
            {q ? (
              <button type="button" aria-label="Clear" onClick={() => setQ('')}>
                <X size={15} />
              </button>
            ) : null}
          </label>
          <div className="s10-cats" role="tablist" aria-label="Category">
            {['All', ...HOME_SECTIONS.map((s) => s.title)].map((c) => (
              <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? 'is-on' : ''} onClick={() => setCat(c)}>
                {c === 'Agreements & letters' ? 'Agreements' : c === 'Fun & certificates' ? 'Fun' : c}
              </button>
            ))}
          </div>
        </motion.div>

        {groups.map((g) => (
          <motion.section key={g.title} className="s10-sec" variants={itemIn} layout>
            <header className="s10-sec-head">
              <h2>{g.title}</h2>
              <span className="s10-sec-aside s10-muted">{g.caption}</span>
            </header>
            <div className="s10-tools">
              {g.items.map((it) => {
                const on = active.key === it.key;
                const tool = { ...it, section: g.title, caption: g.caption };
                return (
                  <button
                    key={it.key}
                    type="button"
                    className={`s10-tool${on ? ' is-on' : ''}`}
                    onMouseEnter={() => setActive(tool)}
                    onFocus={() => setActive(tool)}
                    onClick={() => (it.key === 'bills' ? onNavigate('bills') : setActive(tool))}>
                    {on ? <motion.span layoutId="s10-tool-on" className="s10-tool-bg" transition={{ type: 'spring', stiffness: 500, damping: 40 }} /> : null}
                    <span className="s10-tool-icon">
                      <it.icon size={18} />
                    </span>
                    <span className="s10-tool-name">{it.label}</span>
                    {it.tag ? <em>{it.tag}</em> : null}
                    <ArrowRight size={15} className="s10-tool-arrow" />
                  </button>
                );
              })}
            </div>
          </motion.section>
        ))}

        {!count ? (
          <div className="s10-empty">
            <b>Nothing called “{q}”.</b>
            <p>Try a shorter word, or ask the Assistant to make it.</p>
            <button type="button" className="s10-btn s10-btn-line" onClick={() => { setQ(''); setCat('All'); }}>
              Show all tools
            </button>
          </div>
        ) : null}
      </motion.div>

      <Desk
        label={active.label}
        meta={active.section}
        right={
          <button type="button" className="s10-btn s10-btn-green s10-btn-sm" onClick={() => active.key === 'bills' && onNavigate('bills')}>
            Start <ArrowRight size={14} />
          </button>
        }>
        <p className="s10-desk-hint">{hint}</p>
        <AnimatePresence mode="wait">
          <motion.div key={kind} className="s10-sheet" initial={{ opacity: 0, y: 12, rotate: -0.4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: EASE }}>
            <Scaled>
              <Doc kind={kind} />
            </Scaled>
          </motion.div>
        </AnimatePresence>
      </Desk>
    </div>
  );
}
