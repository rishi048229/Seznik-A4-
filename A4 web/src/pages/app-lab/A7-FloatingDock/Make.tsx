import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { MiniDoc, type DocKind } from './docs';
import { BookG, BriefG, ConvertG, L, Line, LockG, MergeG, OcrG, PhotoG, RollG, ScalesG, ScanG, ShapesG, StarG, TagG } from './glyphs';

type Filter = 'All' | 'Office' | 'Legal' | 'Study' | 'Kids' | 'PDF' | 'Photo' | 'Design';
const FILTERS: Filter[] = ['All', 'Legal', 'Office', 'Study', 'Kids', 'PDF', 'Photo', 'Design'];

interface Pg { name: string; kind?: DocKind; doc?: string; plus?: boolean; tool?: boolean; glyph?: ReactNode }
interface Shelf { id: Filter; label: string; count: string; glyph: ReactNode; pages?: Pg[]; tools?: Pg[] }

const SHELVES: Shelf[] = [
  {
    id: 'Legal', label: 'Legal & government', count: '22', glyph: <ScalesG size={20} />,
    pages: [
      { name: 'Address proof affidavit', kind: 'affidavit', tool: true },
      { name: 'Rent agreement', kind: 'rent' },
      { name: 'Name change affidavit', kind: 'legal', doc: 'Name change' },
      { name: 'Gap year affidavit', kind: 'legal', doc: 'Gap year' },
      { name: 'Lost document', kind: 'legal', doc: 'Lost document' },
      { name: 'Income affidavit', kind: 'legal', doc: 'Income' },
      { name: 'Undertaking', kind: 'legal', doc: 'Undertaking' },
      { name: 'NOC', kind: 'legal', doc: 'NOC' },
      { name: 'Special power of attorney', kind: 'legal', doc: 'Power of attorney', plus: true },
      { name: 'RTI application', kind: 'legal', doc: 'RTI' },
      { name: 'Police complaint to SHO', kind: 'legal', doc: 'Police complaint' },
    ],
  },
  {
    id: 'Office', label: 'Office', count: '18', glyph: <BriefG size={20} />,
    pages: [
      { name: 'Rent receipt', kind: 'receipt' },
      { name: 'Salary slip', kind: 'salary' },
      { name: 'Certificate', kind: 'certificate', plus: true },
      { name: 'Visiting cards', kind: 'visiting' },
      { name: 'Letterhead', kind: 'letterhead', plus: true },
      { name: 'Attendance register', kind: 'register' },
      { name: 'Visitor register', kind: 'register', doc: 'Visitor register' },
    ],
  },
  {
    id: 'Study', label: 'Study', count: '24', glyph: <BookG size={20} />,
    pages: [
      { name: 'Worksheet', kind: 'worksheet' },
      { name: 'Timetable', kind: 'timetable' },
      { name: 'Revision sheet', kind: 'revision' },
      { name: 'Exam planner', kind: 'planner', plus: true },
      { name: 'Lined', kind: 'lined' },
      { name: 'Grid', kind: 'grid' },
      { name: 'Cornell', kind: 'cornell' },
    ],
  },
  {
    id: 'Kids', label: 'Kids', count: '16', glyph: <StarG size={20} />,
    pages: [
      { name: 'Tracing', kind: 'tracing' },
      { name: 'Colouring', kind: 'colouring', plus: true },
      { name: 'Habit chart', kind: 'chart' },
      { name: 'Stickers', kind: 'stickers' },
    ],
  },
  {
    id: 'PDF', label: 'PDF & convert', count: '41', glyph: <ConvertG size={20} />,
    tools: [
      { name: 'Edit PDF', glyph: <Line d={L.edit} size={22} /> },
      { name: 'Merge', glyph: <MergeG size={22} /> },
      { name: 'Split', glyph: <Line d={L.split} size={22} /> },
      { name: 'Compress', glyph: <Line d={L.compress} size={22} /> },
      { name: 'Word to PDF', glyph: <ConvertG size={22} /> },
      { name: 'Excel to PDF', glyph: <Line d={L.excel} size={22} /> },
      { name: 'Image to PDF', glyph: <Line d={L.image} size={22} /> },
      { name: 'PDF to Word', glyph: <Line d={L.word} size={22} /> },
      { name: 'OCR', glyph: <OcrG size={22} /> },
      { name: 'Rotate', glyph: <Line d={L.rotate} size={22} /> },
      { name: 'Resize to A4', glyph: <Line d={L.resize} size={22} /> },
      { name: '2 or 4 per sheet', glyph: <Line d={L.nup} size={22} /> },
      { name: 'Darken for thermal', glyph: <Line d={L.contrast} size={22} /> },
      { name: 'Protect', glyph: <LockG size={22} /> },
      { name: 'Unlock', glyph: <LockG size={22} locked={false} /> },
      { name: '26 more', glyph: <Line d={L.plus} size={22} color="#3ee08a" /> },
    ],
  },
  {
    id: 'Photo', label: 'From paper & photos', count: '5', glyph: <ScanG size={20} />,
    tools: [
      { name: 'Scan & sign', glyph: <ScanG size={22} /> },
      { name: 'Text from photo', glyph: <OcrG size={22} /> },
      { name: 'ID & passport photo', glyph: <PhotoG size={22} /> },
      { name: 'हिन्दी OCR', glyph: <OcrG size={22} play={false} /> },
    ],
  },
  {
    id: 'Design', label: 'Design', count: '108', glyph: <ShapesG size={20} />,
    tools: [
      { name: 'Canvas', glyph: <ShapesG size={22} /> },
      { name: '108 templates', glyph: <Line d={L.nup} size={22} /> },
      { name: 'Labels', glyph: <TagG size={22} /> },
      { name: 'Tattoo stencils', glyph: <StarG size={22} play={false} />, plus: true },
    ],
    pages: [
      { name: 'Address labels', kind: 'labels' },
      { name: 'Tattoo stencil', kind: 'stencil', plus: true },
      { name: 'ID photo sheet', kind: 'idphotos' },
    ],
  },
];

export function Make({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [filter, setFilter] = useState<Filter>('All');
  const [note, setNote] = useState<string | null>(null);
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const pick = (p: Pg) => {
    if (p.tool) {
      onNavigate('tool');
      return;
    }
    window.clearTimeout(t.current);
    setNote(`${p.name} opens with a filled sample. Try the address proof affidavit in this prototype.`);
    t.current = window.setTimeout(() => setNote(null), 3000);
  };
  const shown = SHELVES.filter((s) => filter === 'All' || s.id === filter);

  return (
    <div className="a7-make">
      <header className="a7-make-h">
        <div>
          <h1>Make</h1>
          <p>108 templates · 41 tools · 22 legal</p>
        </div>
        <motion.button className="a7-iconbtn" whileTap={{ scale: 0.88 }} aria-label="Search">
          <Line d={L.search} size={20} />
        </motion.button>
      </header>
      <div className="a7-filters" role="tablist">
        {FILTERS.map((f) => (
          <motion.button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} whileTap={{ scale: 0.92 }} onClick={() => setFilter(f)}>
            {filter === f ? <motion.span layoutId="a7-filter" className="a7-filter-on" transition={{ type: 'spring', stiffness: 500, damping: 36 }} /> : null}
            <span>{f}</span>
          </motion.button>
        ))}
      </div>

      <div className="a7-shelves">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((s, si) => (
            <motion.section key={s.id} layout className="a7-shelf" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ delay: si * 0.03 }}>
              <h2>
                <span className="a7-shelf-g">{s.glyph}</span>
                {s.label}
                <em>{s.count}</em>
              </h2>
              {s.tools ? (
                <div className="a7-tools">
                  {s.tools.map((tl) => (
                    <motion.button key={tl.name} className="a7-tcell" whileTap={{ scale: 0.9 }} onClick={() => pick(tl)}>
                      <span>
                        {tl.glyph}
                        {tl.plus ? <i className="a7-plus-dot" /> : null}
                      </span>
                      {tl.name}
                    </motion.button>
                  ))}
                </div>
              ) : null}
              {s.pages ? (
                <div className="a7-row">
                  {s.pages.map((p, i) => (
                    <motion.button key={p.name} className={`a7-thumb${p.tool ? ' hot' : ''}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04 }} whileTap={{ scale: 0.94 }} onClick={() => pick(p)}>
                      <span className="a7-thumb-pg">
                        <MiniDoc kind={p.kind ?? 'lined'} name={p.doc} width={88} />
                        {p.plus ? (
                          <span className="a7-thumb-lock">
                            <LockG size={14} />
                          </span>
                        ) : null}
                        {p.tool ? <span className="a7-thumb-hot">Open</span> : null}
                      </span>
                      <span className="a7-thumb-t">{p.name}</span>
                    </motion.button>
                  ))}
                </div>
              ) : null}
            </motion.section>
          ))}
        </AnimatePresence>
        <motion.button layout className="a7-paper" whileTap={{ scale: 0.98 }}>
          <RollG size={26} glow />
          <span>
            <b>Long-life paper</b>
            Thermal prints fade. Use Seznik long-life paper for pages that must last.
          </span>
          <Line d={L.right} size={16} />
        </motion.button>
      </div>

      <AnimatePresence>
        {note ? (
          <motion.div className="a7-note" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} role="status">
            {note}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
