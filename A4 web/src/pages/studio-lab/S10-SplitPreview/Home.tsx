import { ArrowRight, ArrowUp, Copy, FileText, Layers, PenLine, Receipt, ScanLine, Sparkles, Tags, Pencil } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { StudioPage } from '../types';
import { PRINTER, RECENT, STORAGE, USER } from './data';
import { Doc, Scaled } from './docs';
import { Desk, EASE, Sec, itemIn, listIn } from './kit';
import type { PrintDoc } from './Shell';

const STARTS = [
  { icon: Receipt, title: 'New GST bill', hint: 'Tax invoice, UPI QR', go: 'bills' as StudioPage },
  { icon: FileText, title: 'Print a PDF or photo', hint: 'From this computer' },
  { icon: ScanLine, title: 'Scan & sign', hint: 'Camera or photos' },
  { icon: Tags, title: 'Price tags', hint: 'MRP, % off, barcode' },
  { icon: Pencil, title: 'Kids worksheet', hint: 'Tracing, mazes, sums' },
  { icon: Layers, title: 'All 49 tools', hint: 'Grouped and searchable', go: 'create' as StudioPage },
];

const SECTIONS = [
  { title: 'Business', items: ['GST bills', 'Shop kit', 'Visiting cards', 'Rent receipts', 'Salary slip', 'Agreements'] },
  { title: 'Kids', items: ['ABC tracing', 'Mazes', 'Word search', 'Colouring', 'Stickers', 'Reward chart'] },
  { title: 'Study', items: ['Maths sheets', 'Question paper', 'OMR sheet', 'Timetable', 'Flashcards', 'Ruled & graph'] },
];

export function Home({ onNavigate, setDoc }: { onNavigate: (p: StudioPage) => void; setDoc: (d: PrintDoc) => void }) {
  const [sel, setSel] = useState(RECENT[0].id);
  const doc = RECENT.find((d) => d.id === sel) ?? RECENT[0];
  useEffect(() => setDoc({ title: doc.title, pages: doc.pages }), [doc, setDoc]);

  return (
    <div className="s10-split s10-home">
      <motion.div className="s10-left" variants={listIn} initial="hidden" animate="show">
        <motion.div className="s10-intro" variants={itemIn}>
          <small>Tuesday, 22 December</small>
          <h1>Good afternoon, {USER.first}.</h1>
          <p>
            Your {PRINTER.name} is ready with {PRINTER.sheets} sheets. Three bills are unpaid, <b>₹23,314</b> in all.
          </p>
        </motion.div>

        <Sec title="Recent documents" aside={<button type="button" className="s10-link">All jobs <ArrowRight size={14} /></button>}>
          <div className="s10-film" role="listbox" aria-label="Recent documents">
            {RECENT.map((d, i) => (
              <motion.button
                key={d.id}
                type="button"
                role="option"
                aria-selected={sel === d.id}
                className={`s10-film-item${sel === d.id ? ' is-on' : ''}`}
                onClick={() => setSel(d.id)}
                onFocus={() => setSel(d.id)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.05, duration: 0.4, ease: EASE }}
                whileHover={{ y: -4 }}>
                <span className="s10-film-sheet">
                  <Scaled>
                    <Doc kind={d.kind} />
                  </Scaled>
                </span>
                <b>{d.title}</b>
                <small>{d.when}</small>
              </motion.button>
            ))}
          </div>
        </Sec>

        <Sec title="Start something">
          <div className="s10-starts">
            {STARTS.map((s) => (
              <button key={s.title} type="button" className="s10-start" onClick={() => s.go && onNavigate(s.go)}>
                <span className="s10-start-icon">
                  <s.icon size={18} />
                </span>
                <span>
                  <b>{s.title}</b>
                  <small>{s.hint}</small>
                </span>
                <ArrowRight size={16} className="s10-start-arrow" />
              </button>
            ))}
          </div>
        </Sec>

        <Sec title="Status">
          <dl className="s10-ledger">
            <div>
              <dt>Printer</dt>
              <dd>
                <b>{PRINTER.name} · ready</b>
                <small>USB · {PRINTER.battery}% · {PRINTER.sheets} sheets</small>
              </dd>
            </div>
            <div>
              <dt>Sync</dt>
              <dd>
                <b>On · 2 devices</b>
                <small>Pixel 8 synced 2 min ago</small>
              </dd>
            </div>
            <div>
              <dt>Storage</dt>
              <dd>
                <b>
                  {STORAGE.used} of {STORAGE.total} GB
                </b>
                <span className="s10-meter">
                  <motion.i initial={{ width: 0 }} animate={{ width: `${(STORAGE.used / STORAGE.total) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }} />
                </span>
              </dd>
            </div>
            <div>
              <dt>Plan</dt>
              <dd>
                <b>Plus</b>
                <small>Renews {USER.renews}</small>
              </dd>
            </div>
          </dl>
        </Sec>

        <Sec title="Ask instead" aside={<span className="s10-muted">Seznik Assistant · on your Claude key</span>}>
          <form className="s10-ask" onSubmit={(e) => e.preventDefault()}>
            <Sparkles size={18} />
            <input placeholder="Make a bill for Patil Hardware, 20 conduit pipes at ₹62" aria-label="Ask the assistant" />
            <button type="submit" aria-label="Send">
              <ArrowUp size={17} />
            </button>
          </form>
          <div className="s10-suggest">
            {['30 addition sums for class 2', 'Price tags for today’s offers', 'Rent receipts for April to June'].map((s) => (
              <button key={s} type="button">
                <PenLine size={13} /> {s}
              </button>
            ))}
          </div>
        </Sec>

        <Sec title="By what you do">
          <div className="s10-cols">
            {SECTIONS.map((s) => (
              <div key={s.title}>
                <h3>{s.title}</h3>
                <ul>
                  {s.items.map((it) => (
                    <li key={it}>
                      <button type="button" onClick={() => it === 'GST bills' && onNavigate('bills')}>
                        {it}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Sec>
      </motion.div>

      <Desk
        label={doc.title}
        meta={`${doc.meta} · ${doc.when}`}
        right={
          <>
            <button type="button" className="s10-btn s10-btn-line s10-btn-sm">
              <Copy size={14} /> Duplicate
            </button>
            <button type="button" className="s10-btn s10-btn-ink s10-btn-sm" onClick={() => doc.kind === 'invoice' && onNavigate('bills')}>
              Open
            </button>
          </>
        }>
        <AnimatePresence mode="wait">
          <motion.div key={doc.id} className="s10-sheet" initial={{ opacity: 0, y: 14, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.32, ease: EASE }}>
            <Scaled>
              <Doc kind={doc.kind} />
            </Scaled>
          </motion.div>
        </AnimatePresence>
      </Desk>
    </div>
  );
}
