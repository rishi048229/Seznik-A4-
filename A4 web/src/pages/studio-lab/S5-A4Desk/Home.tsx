import { ArrowRight, Cloud, FolderOpen, Laptop, MessageSquareText, Printer, Smartphone, Sparkles } from 'lucide-react';
import { motion, useReducedMotion, type PanInfo } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { StudioPage } from '../types';
import { DESK, FOLDERS, PEN_CUP, USER, type DeskSheet } from './data';
import { MiniSheet } from './MiniSheet';
import { EASE, PrinterTray, usePrint } from './shell';

const FILTERS = ['All', 'Business', 'Kids & study', 'Personal'] as const;
const GROUP: Record<string, (typeof FILTERS)[number]> = {
  invoice: 'Business',
  pricetags: 'Business',
  upi: 'Business',
  receipt: 'Business',
  certificate: 'Business',
  worksheet: 'Kids & study',
  maths: 'Kids & study',
  resume: 'Personal',
};

function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine) and (min-width: 1100px)');
    const on = () => setFine(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return fine;
}

function Sheet({ sheet, index, canDrag }: { sheet: DeskSheet; index: number; canDrag: boolean }) {
  const { print, trayRef, setTrayHot, trayHot } = usePrint();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const overTray = (info: PanInfo) => {
    const r = trayRef.current?.getBoundingClientRect();
    if (!r) return false;
    const x = info.point.x - window.scrollX;
    const y = info.point.y - window.scrollY;
    return x > r.left - 24 && x < r.right + 24 && y > r.top - 24 && y < r.bottom + 24;
  };

  return (
    <motion.li
      className="s5-sheet-wrap"
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -26, rotate: sheet.rot * 2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ delay: 0.08 + index * 0.05, duration: 0.5, ease: EASE }}
      style={{ zIndex: dragging ? 40 : undefined }}>
      <motion.div
        ref={ref}
        className={`s5-sheet${dragging ? ' is-drag' : ''}`}
        style={{ left: sheet.dx, top: sheet.dy, rotate: sheet.rot }}
        drag={canDrag}
        dragSnapToOrigin
        dragElastic={0.9}
        whileHover={reduce ? undefined : { rotate: 0, y: -6, scale: 1.025 }}
        whileDrag={{ rotate: 0, scale: 1.06 }}
        onDragStart={() => setDragging(true)}
        onDrag={(_, info) => {
          const hot = overTray(info);
          if (hot !== trayHot) setTrayHot(hot);
        }}
        onDragEnd={(_, info) => {
          setDragging(false);
          setTrayHot(false);
          if (overTray(info)) print({ title: sheet.title, kind: sheet.kind }, ref.current, 0);
        }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}>
        <MiniSheet kind={sheet.kind} />
        {sheet.draft ? <span className="s5-pin draft">Draft</span> : sheet.printed ? <span className="s5-pin">Printed ×{sheet.printed}</span> : null}
        {sheet.from === 'phone' ? (
          <span className="s5-from" title="Made on your phone, synced here">
            <Smartphone size={12} />
          </span>
        ) : null}
        <div className="s5-sheet-act">
          <button type="button" className="s5-btn ink sm" onClick={() => print({ title: sheet.title, kind: sheet.kind }, ref.current, sheet.rot)}>
            <Printer size={14} /> Print
          </button>
          <button type="button" className="s5-btn paper sm">
            Open
          </button>
        </div>
      </motion.div>
      <div className="s5-sheet-cap">
        <b>{sheet.title}</b>
        <small>
          {sheet.meta} · {sheet.when}
        </small>
      </div>
    </motion.li>
  );
}

function PenCup({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const reduce = useReducedMotion();
  const heights = [12, 0, 18, 6, 16, 2];
  return (
    <div className="s5-cup-wrap">
      <div className="s5-cup" role="group" aria-label="Quick tools">
        {PEN_CUP.map((p, i) => (
          <motion.button
            key={p.key}
            type="button"
            className={`s5-pencil t-${p.tone}`}
            style={{ left: `${8 + i * 15}%`, rotate: (i - 2.5) * 3.2 }}
            initial={reduce ? false : { y: 120 }}
            animate={{ y: heights[i] }}
            whileHover={{ y: heights[i] - 16 }}
            whileTap={{ y: heights[i] - 8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22, delay: reduce ? 0 : 0.2 + i * 0.05 }}
            onClick={() => onNavigate(p.key === 'bills' ? 'bills' : 'create')}
            aria-label={p.label}
            title={p.label}>
            <span className="s5-pencil-cap">
              <p.icon size={15} strokeWidth={2.2} />
            </span>
            <span className="s5-pencil-body">{p.label}</span>
          </motion.button>
        ))}
        <button type="button" className="s5-cup-front" onClick={() => onNavigate('create')}>
          <span>All tools</span>
          <small>Open the drawer</small>
        </button>
      </div>
    </div>
  );
}

export function Home({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const canDrag = useFinePointer();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const sheets = DESK.filter((s) => filter === 'All' || GROUP[s.kind] === filter);
  const [ask, setAsk] = useState('');

  return (
    <div className="s5-home">
      <div className="s5-deskcol">
        <section className="s5-hello">
          <div className="s5-greet">
            <p className="s5-date">Monday, 22 December</p>
            <h1>Good evening, {USER.first}.</h1>
            <p className="s5-lede">
              Eight sheets on your desk. <b>ST/25-26/142</b> for Gupta Kirana Store is still a draft.
            </p>
            <div className="s5-hello-cta">
              <button type="button" className="s5-btn green" onClick={() => onNavigate('bills')}>
                Finish the bill <ArrowRight size={16} />
              </button>
              <button type="button" className="s5-btn paper" onClick={() => onNavigate('create')}>
                Start something new
              </button>
            </div>
          </div>

          <form className="s5-note" onSubmit={(e) => e.preventDefault()} aria-label="Ask the Seznik Assistant">
            <span className="s5-tape" aria-hidden="true" />
            <p className="s5-note-h">
              <Sparkles size={15} /> Seznik Assistant
            </p>
            <p className="s5-note-sub">On your own Claude key</p>
            <label className="s5-note-in">
              <span className="sr">Ask the assistant</span>
              <textarea rows={2} value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Bill Gupta Kirana for 4 bags of basmati and 2 tins of oil…" />
            </label>
            <div className="s5-note-chips">
              <button type="button" onClick={() => setAsk('Make a rent receipt for January, ₹18,000')}>Rent receipt for Jan</button>
              <button type="button" onClick={() => setAsk('20 price tags for the Diwali offer shelf')}>20 price tags</button>
            </div>
            <button type="submit" className="s5-btn ink sm s5-note-go">
              <MessageSquareText size={14} /> Ask
            </button>
          </form>

          <PenCup onNavigate={onNavigate} />
        </section>

        <section className="s5-mat" aria-labelledby="s5-desk-h">
          <header className="s5-mat-h">
            <div>
              <h2 id="s5-desk-h">On your desk</h2>
              <p>{canDrag ? 'Drag a sheet onto the printer tray to print it, or hover for options.' : 'Recent sheets from this computer and your phone.'}</p>
            </div>
            <div className="s5-filters" role="tablist" aria-label="Show">
              {FILTERS.map((f) => (
                <button key={f} type="button" role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
                  {f}
                </button>
              ))}
            </div>
          </header>
          <ul className="s5-sheets">
            {sheets.map((s, i) => (
              <Sheet key={s.id} sheet={s} index={i} canDrag={canDrag} />
            ))}
          </ul>
          <div className="s5-ruler" aria-hidden="true" />
        </section>

        <section className="s5-folders" aria-label="Your folders">
          {FOLDERS.map((f, i) => (
            <motion.button
              type="button"
              key={f.id}
              className={`s5-folder t-${f.tone}`}
              onClick={() => onNavigate(f.id === 'business' ? 'bills' : 'create')}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4 }}
              transition={{ delay: 0.3 + i * 0.07, duration: 0.4, ease: EASE }}>
              <span className="s5-folder-tab">{f.title}</span>
              <span className="s5-folder-peek" aria-hidden="true">
                <i />
                <i />
              </span>
              <span className="s5-folder-body">
                <span className="s5-folder-stat">
                  <b>{f.stat}</b>
                  <small>{f.statB}</small>
                </span>
                <span className="s5-folder-items">
                  {f.items.map((it) => (
                    <span key={it.label}>
                      <it.icon size={14} /> {it.label}
                    </span>
                  ))}
                </span>
                <span className="s5-folder-open">
                  <FolderOpen size={14} /> Open folder
                </span>
              </span>
            </motion.button>
          ))}
        </section>
      </div>

      <aside className="s5-dock" aria-label="Printer and account">
        <PrinterTray />

        <section className="s5-card s5-syncc">
          <p className="s5-eyebrow">
            <Cloud size={13} /> Cloud sync
          </p>
          <div className="s5-sync-pair" aria-hidden="true">
            <span>
              <Smartphone size={18} />
            </span>
            <i className="s5-sync-line" />
            <span>
              <Laptop size={18} />
            </span>
          </div>
          <p className="s5-small">
            <b>Pixel 8</b> and this computer are in sync. 214 documents, last change 2 min ago.
          </p>
          <label className="s5-switch">
            <input type="checkbox" defaultChecked />
            <span className="s5-switch-ui" aria-hidden="true" />
            <span>
              <b>Print from anywhere</b>
              <small>Jobs go to the phone that is with the printer</small>
            </span>
          </label>
        </section>

        <section className="s5-ticket" aria-label="Your plan">
          <div className="s5-ticket-main">
            <p className="s5-eyebrow">Your plan</p>
            <b className="s5-ticket-plan">Seznik Plus</b>
            <small>Yearly · renews 14 Mar 2026</small>
          </div>
          <div className="s5-ticket-stub">
            <span className="s5-meter" role="meter" aria-valuemin={0} aria-valuemax={5} aria-valuenow={1.3} aria-label="Cloud storage used">
              <i style={{ width: '26%' }} />
            </span>
            <small>
              <b>1.3 GB</b> of 5 GB cloud
            </small>
            <button type="button" className="s5-link" onClick={() => onNavigate('me')}>
              Manage
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
}
