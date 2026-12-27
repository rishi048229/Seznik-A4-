import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { MiniDoc, type DocKind } from './docs';
import {
  CanvasIcon, ConvertIcon, G, Glyph, GovtIcon, KidsIcon, LabelIcon, LockIcon, MergeIcon, OcrIcon, OfficeIcon, PhotoIdIcon,
  ScanIcon, ShopIcon, SignIcon, StampIcon, TeachIcon, TemplateIcon,
} from './icons';

interface Item { name: string; kind?: DocKind; docName?: string; icon?: ReactNode; plus?: boolean; tool?: boolean }
interface Group { id: string; title: string; sub: string; tone: string; icon: (play: boolean) => ReactNode; count: string; items: Item[]; grid?: boolean }

const GROUPS: Group[] = [
  {
    id: 'prove', title: 'Prove something', sub: 'Where you live, who you are, what happened', tone: 'peach', count: '12', icon: (p) => <StampIcon size={34} state={p ? 'loop' : 'stamped'} />,
    items: [
      { name: 'Address proof affidavit', kind: 'affidavit', tool: true },
      { name: 'Name change affidavit', kind: 'legal', docName: 'Name change' },
      { name: 'Gap year affidavit', kind: 'legal', docName: 'Gap year' },
      { name: 'Lost document affidavit', kind: 'legal', docName: 'Lost document' },
      { name: 'Income affidavit', kind: 'legal', docName: 'Income' },
      { name: 'Undertaking', kind: 'legal', docName: 'Undertaking' },
    ],
  },
  {
    id: 'agree', title: 'Agree on something', sub: 'A deal on paper that both sides sign', tone: 'lilac', count: '6', icon: (p) => <SignIcon size={34} play={p} />,
    items: [
      { name: 'Rent agreement', kind: 'rent' },
      { name: 'Special power of attorney', kind: 'legal', docName: 'Power of attorney' },
      { name: 'NOC from landlord', kind: 'legal', docName: 'NOC' },
      { name: 'Rent receipts', kind: 'receipt' },
    ],
  },
  {
    id: 'ask', title: 'Write to an office', sub: 'Ask the government or the police', tone: 'sky', count: '4', icon: (p) => <GovtIcon size={34} play={p} />,
    items: [
      { name: 'RTI application', kind: 'legal', docName: 'RTI' },
      { name: 'Police complaint to the SHO', kind: 'legal', docName: 'Police complaint' },
      { name: 'Letter on your letterhead', kind: 'letterhead' },
    ],
  },
  {
    id: 'office', title: 'Run my office or shop', sub: 'Receipts, slips, cards and registers', tone: 'mint', count: '18', icon: (p) => <OfficeIcon size={34} play={p} />,
    items: [
      { name: 'Salary slip', kind: 'salary' },
      { name: 'Certificate', kind: 'certificate', plus: true },
      { name: 'Visiting cards', kind: 'visiting' },
      { name: 'Letterhead', kind: 'letterhead', plus: true },
      { name: 'Attendance register', kind: 'register' },
      { name: 'Visitor register', kind: 'register', docName: 'Visitor register' },
      { name: 'Address labels', kind: 'labels' },
    ],
  },
  {
    id: 'teach', title: 'Teach and study', sub: 'Worksheets, timetables, note pages', tone: 'sun', count: '24', icon: (p) => <TeachIcon size={34} play={p} />,
    items: [
      { name: 'Worksheet', kind: 'worksheet' },
      { name: 'Timetable', kind: 'timetable' },
      { name: 'Revision sheet', kind: 'revision' },
      { name: 'Exam planner', kind: 'planner', plus: true },
      { name: 'Lined page', kind: 'lined' },
      { name: 'Grid page', kind: 'grid' },
      { name: 'Cornell notes', kind: 'cornell' },
    ],
  },
  {
    id: 'kids', title: 'Keep kids busy', sub: 'Tracing, colouring, charts, stickers', tone: 'peach', count: '16', icon: (p) => <KidsIcon size={34} play={p} />,
    items: [
      { name: 'Tracing', kind: 'tracing' },
      { name: 'Colouring', kind: 'colouring', plus: true },
      { name: 'Habit chart', kind: 'chart' },
      { name: 'Stickers', kind: 'stickers' },
    ],
  },
  {
    id: 'convert', title: 'Convert a file', sub: '41 PDF tools, all on your phone', tone: 'sky', count: '41', grid: true, icon: (p) => <ConvertIcon size={34} play={p} />,
    items: [
      { name: 'Edit PDF', icon: <Glyph d={G.pencil} size={22} /> },
      { name: 'Merge', icon: <MergeIcon size={28} /> },
      { name: 'Split', icon: <Glyph d="M6 4h5v16H6zM14 4h4v16h-4M12 2v20" size={22} /> },
      { name: 'Compress', icon: <Glyph d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5" size={22} /> },
      { name: 'Word to PDF', icon: <ConvertIcon size={28} /> },
      { name: 'Image to PDF', icon: <Glyph d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9h.5" size={22} /> },
      { name: 'PDF to Word', icon: <Glyph d="M6 3h8l4 4v14H6zM9 12l1.2 5 1.8-4 1.8 4 1.2-5" size={22} /> },
      { name: 'Text from photo', icon: <OcrIcon size={28} /> },
      { name: 'Rotate', icon: <Glyph d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4" size={22} /> },
      { name: 'Resize to A4', icon: <Glyph d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" size={22} /> },
      { name: '2 or 4 per sheet', icon: <Glyph d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" size={22} /> },
      { name: 'Darken for thermal', icon: <Glyph d={G.contrast} size={22} /> },
      { name: 'Protect', icon: <LockIcon size={28} /> },
      { name: 'Unlock', icon: <LockIcon size={28} locked={false} /> },
      { name: 'Excel to PDF', icon: <Glyph d="M6 3h8l4 4v14H6zM9 11l5 6M14 11l-5 6" size={22} /> },
      { name: '+ 26 more', icon: <Glyph d={G.plus} size={22} stroke="#007a36" /> },
    ],
  },
  {
    id: 'copy', title: 'Copy from paper', sub: 'Scan, sign, read text, ID photos', tone: 'mint', count: '5', grid: true, icon: (p) => <ScanIcon size={34} play={p} />,
    items: [
      { name: 'Scan & sign', icon: <ScanIcon size={28} /> },
      { name: 'Text from photo · English, हिन्दी', icon: <OcrIcon size={28} /> },
      { name: 'ID & passport photos', icon: <PhotoIdIcon size={28} /> },
    ],
  },
  {
    id: 'design', title: 'Design your own', sub: 'Canvas, 108 templates, labels, stencils', tone: 'lilac', count: '108', icon: (p) => <CanvasIcon size={34} play={p} />,
    items: [
      { name: 'Canvas designer', icon: <CanvasIcon size={40} /> },
      { name: 'Templates · 50 Plus', icon: <TemplateIcon size={40} /> },
      { name: 'Jar & book labels', icon: <LabelIcon size={40} /> },
      { name: 'Tattoo stencils', kind: 'stencil', plus: true },
      { name: 'ID photo sheet', kind: 'idphotos' },
    ],
  },
];

const ALL = GROUPS.flatMap((g) => g.items.map((it) => ({ ...it, group: g })));

export function Library({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [open, setOpen] = useState<string | null>('prove');
  const [q, setQ] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pick = (it: Item) => {
    if (it.tool) {
      onNavigate('tool');
      return;
    }
    window.clearTimeout(timer.current);
    setToast(`${it.name} opens with a filled sample. Try the address proof affidavit in this prototype.`);
    timer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const s = q.trim().toLowerCase();
  const results = s ? ALL.filter((it) => it.name.toLowerCase().includes(s) || it.group.title.toLowerCase().includes(s)) : [];

  return (
    <div className="a2-lib">
      <header className="a2-lib-h">
        <h1>Library</h1>
        <p>Pick what you need to do. Every page opens filled with a sample.</p>
        <label className="a2-search">
          <Glyph d="M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 108 pages and 41 tools" aria-label="Search the library" />
          {q ? (
            <button onClick={() => setQ('')} aria-label="Clear">
              <Glyph d={G.close} size={14} />
            </button>
          ) : null}
        </label>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {s ? (
          <motion.div key="res" className="a2-results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <small>{results.length ? `${results.length} found` : 'Nothing found. Try “receipt”, “PDF” or “affidavit”.'}</small>
            {results.map((it, i) => (
              <motion.button key={it.group.id + it.name} className="a2-result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} onClick={() => pick(it)}>
                <span className={`a2-tile ${it.group.tone}`}>{it.kind ? <MiniDoc kind={it.kind} name={it.docName} width={28} /> : it.icon}</span>
                <span>
                  <b>{it.name}</b>
                  <small>{it.group.title}</small>
                </span>
                {it.plus ? <span className="a2-plus-tag">Plus</span> : null}
              </motion.button>
            ))}
          </motion.div>
        ) : (
          <motion.div key="groups" className="a2-groups" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {GROUPS.map((g, gi) => {
              const on = open === g.id;
              return (
                <motion.section key={g.id} layout className={`a2-group ${g.tone}${on ? ' on' : ''}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: gi * 0.04, layout: { type: 'spring', stiffness: 400, damping: 36 } }}>
                  <motion.button
                    layout="position"
                    className="a2-group-h"
                    onClick={(e) => {
                      const el = e.currentTarget;
                      setOpen(on ? null : g.id);
                      if (!on) window.setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 320);
                    }} aria-expanded={on} whileTap={{ scale: 0.985 }}>
                    <span className="a2-group-ico">{g.icon(on)}</span>
                    <span className="a2-group-t">
                      <b>{g.title}</b>
                      <small>{g.sub}</small>
                    </span>
                    <span className="a2-count">{g.count}</span>
                    <motion.span animate={{ rotate: on ? 90 : 0 }} className="a2-chev">
                      <Glyph d={G.right} size={18} />
                    </motion.span>
                  </motion.button>
                  <AnimatePresence initial={false}>
                    {on ? (
                      <motion.div key="body" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28 }} className="a2-group-b">
                        <div className={g.grid ? 'a2-toolgrid' : 'a2-pages'}>
                          {g.items.map((it, i) => (
                            <motion.button key={it.name} className={g.grid ? 'a2-toolcell' : 'a2-pagecell'} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.04 }} whileTap={{ scale: 0.94 }} onClick={() => pick(it)}>
                              <span className={g.grid ? 'a2-toolcell-ico' : 'a2-pagecell-pg'}>
                                {it.kind ? <MiniDoc kind={it.kind} name={it.docName} width={82} /> : it.icon}
                                {it.plus ? (
                                  <span className="a2-lock">
                                    <LockIcon size={16} />
                                  </span>
                                ) : null}
                                {it.tool ? <span className="a2-try">Try it</span> : null}
                              </span>
                              <span>{it.name}</span>
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </motion.section>
              );
            })}
            <motion.button className="a2-shop" whileTap={{ scale: 0.98 }}>
              <span className="a2-tile mint">
                <ShopIcon size={32} />
              </span>
              <span>
                <b>Long-life paper for pages that must last</b>
                <small>Thermal prints fade over the years. Seznik long-life paper keeps affidavits and agreements readable.</small>
              </span>
              <Glyph d={G.right} size={18} />
            </motion.button>
            <div className="a2-end" />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast ? (
          <motion.div className="a2-toast" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} role="status">
            <span>{toast}</span>
            <button onClick={() => onNavigate('tool')}>Open affidavit</button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
