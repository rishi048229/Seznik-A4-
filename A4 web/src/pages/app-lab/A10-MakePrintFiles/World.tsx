/**
 * A10 world: three modes side by side on one track (Make | Print | Files). The segmented control and the
 * track share one motion value, so dragging the world sideways slides the indicator with it and the
 * indicator stretches (morphs) between stops.
 */
import { useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type PanInfo } from 'motion/react';

import type { AppPage } from '../types';
import { Icon, LockIcon, PrinterIcon, type PrinterState } from './icons';
import { QUICK, SECTIONS, TEMPLATES, TOOL_COUNT, toolIcon, type PrinterId } from './data';
import { MiniPage, useSpotlight, useToast } from './parts';
import { PrintPanel } from './PrintPanel';
import { FilesPanel } from './FilesPanel';

const W = 390;
const SEG = (W - 32 - 8) / 3;
const MODES = [
  { id: 'make', label: 'Make', search: `Search ${TOOL_COUNT} tools and 108 templates` },
  { id: 'print', label: 'Print', search: 'Search the print inbox' },
  { id: 'files', label: 'Files', search: 'Search 38 files and 6 folders' },
] as const;
const ease = [0.65, 0, 0.35, 1] as const;

export function World({ initial, index = false, job = false, onNavigate }: { initial: 0 | 1 | 2; index?: boolean; job?: boolean; onNavigate: (p: AppPage) => void }) {
  const [mode, setMode] = useState<number>(initial);
  const [printer, setPrinter] = useState<PrinterId | null>(job ? null : 'lite');
  const [pstate, setPstate] = useState<PrinterState>(job ? 'off' : 'idle');
  const toast = useToast();
  const x = useMotionValue(-initial * W);
  const indX = useTransform(x, [0, -2 * W], [0, 2 * SEG]);
  const indScale = useTransform(x, [0, -W / 2, -W, (-3 * W) / 2, -2 * W], [1, 1.45, 1, 1.45, 1]);
  const indColor = useTransform(x, [0, -W, -2 * W], ['#d9f1e3', '#00b451', '#dff0ff']);
  const gridX = useTransform(x, (v) => v * 0.25);

  const go = (i: number) => {
    setMode(i);
    animate(x, -i * W, { duration: 0.5, ease });
  };
  const onDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    let i = mode;
    if (offset.x < -70 || velocity.x < -450) i = Math.min(2, mode + 1);
    else if (offset.x > 70 || velocity.x > 450) i = Math.max(0, mode - 1);
    go(i);
  };

  return (
    <div className="a10-world">
      <motion.div className="a10-gridbg" style={{ x: gridX }} aria-hidden />
      <header className="a10-head">
        <span className="a10-logo"><b>A4</b></span>
        <span className="a10-brand">Seznik</span>
        <motion.button className="a10-chip" onClick={() => go(1)} initial="rest" whileTap="play" aria-label="Printer status">
          <PrinterIcon state={pstate} size={18} />
          <span>{printer ? `${printer === 'lite' ? 'Lite' : 'HD'} · ${printer === 'lite' ? 82 : 46}%` : 'No printer'}</span>
        </motion.button>
        <motion.button className="a10-avatar" onClick={() => onNavigate('me')} whileTap={{ scale: 0.92 }} aria-label="Account">AV</motion.button>
      </header>

      <div className="a10-seg" role="tablist" aria-label="Mode">
        <motion.span className="a10-seg-ind" style={{ x: indX, scaleX: indScale, backgroundColor: indColor, width: SEG }} />
        {MODES.map((m, i) => (
          <motion.button key={m.id} role="tab" aria-selected={mode === i} className={mode === i ? 'on' : ''} onClick={() => go(i)} initial="rest" animate={mode === i ? 'play' : 'rest'} whileTap={{ scale: 0.95 }}>
            {i === 0 && <Icon name="make" size={18} />}
            {i === 1 && <PrinterIcon state={mode === 1 ? (pstate === 'idle' ? 'printing' : pstate) : 'idle'} size={18} />}
            {i === 2 && <Icon name="folder" size={18} />}
            <span>{m.label}</span>
          </motion.button>
        ))}
      </div>

      <div className="a10-viewport">
        <motion.div className="a10-track" style={{ x }} drag="x" dragDirectionLock dragConstraints={{ left: -2 * W, right: 0 }} dragElastic={0.12} dragMomentum={false} onDragEnd={onDragEnd}>
          <MakePanel index={index} onNavigate={onNavigate} toast={toast.show} />
          <PrintPanel job={job} printer={printer} setPrinter={setPrinter} setPstate={setPstate} toast={toast.show} openFiles={() => go(2)} />
          <FilesPanel toast={toast.show} />
        </motion.div>
      </div>

      <footer className="a10-foot">
        <label className="a10-search">
          <Icon name="search" size={18} />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.input key={mode} placeholder={MODES[mode].search} aria-label="Search" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.25, ease }} />
          </AnimatePresence>
        </label>
        <motion.button className="a10-scan" initial="rest" animate="play" whileTap={{ scale: 0.9 }} onClick={() => toast.show('Camera opens: scan a page')} aria-label="Scan">
          <Icon name="scan" size={22} />
        </motion.button>
      </footer>
      {toast.node}
    </div>
  );
}

/* ------------------------------------------------------------------ Make */

function MakePanel({ index, onNavigate, toast }: { index: boolean; onNavigate: (p: AppPage) => void; toast: (m: string) => void }) {
  const spot = useSpotlight(QUICK.length);
  const [open, setOpen] = useState<string | null>(null);
  const [anchor, setAnchor] = useState('office');
  const panel = useRef<HTMLDivElement>(null);
  const openTool = (t: string) => (t === 'Address affidavit' || t === 'Affidavit' ? onNavigate('tool') : toast(`${t}: opens the tool`));
  const jump = (id: string) => {
    setAnchor(id);
    const el = panel.current?.querySelector<HTMLElement>(`[data-sec="${id}"]`);
    if (el && panel.current) panel.current.scrollTo({ top: el.offsetTop - 54, behavior: 'smooth' });
  };

  if (index) {
    return (
      <div className="a10-panel" ref={panel}>
        <div className="a10-ph">
          <small>MAKE · EVERYTHING</small>
          <h1>{TOOL_COUNT} tools, 108 templates</h1>
        </div>
        <div className="a10-anchors">
          {SECTIONS.map((s) => (
            <button key={s.id} className={anchor === s.id ? 'on' : ''} onClick={() => jump(s.id)}>
              {anchor === s.id && <motion.span className="a10-anchor-bg" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease }} />}
              <i style={{ background: s.color }} />
              <span>{s.short}</span>
              <em>{s.id === 'design' ? 108 : s.tools.length}</em>
            </button>
          ))}
        </div>
        {SECTIONS.map((s) => (
          <section key={s.id} className="a10-sec" data-sec={s.id}>
            <div className="a10-sec-h">
              <span className="a10-sq" style={{ background: s.color }}><Icon name={s.icon} size={18} /></span>
              <b>{s.t}</b>
              <em>{s.note ?? `${s.tools.length} tools`}</em>
            </div>
            <div className="a10-cells">
              {s.tools.map((t) => (
                <motion.button key={t} className="a10-cell" initial="rest" whileHover="play" whileTap="play" onClick={() => openTool(t)}>
                  <Icon name={toolIcon(t, s)} size={20} />
                  <span>{t}</span>
                  {/Indemnity|Vakalatnama|Booklet|Compare|Redact/.test(t) && <span className="a10-cell-lock"><LockIcon locked size={14} /></span>}
                </motion.button>
              ))}
            </div>
          </section>
        ))}
        <p className="a10-end">That’s everything. Print and Files are one swipe away →</p>
      </div>
    );
  }

  return (
    <div className="a10-panel" ref={panel}>
      <div className="a10-ph">
        <small>MAKE</small>
        <h1>Good evening, Ankit</h1>
      </div>

      <div className="a10-label">Continue</div>
      <div className="a10-cont">
        <motion.button className="a10-card a10-draft" onClick={() => onNavigate('tool')} whileTap={{ scale: 0.98 }}>
          <MiniPage kind="affidavit" title="" width={58} />
          <span>
            <b>Address affidavit</b>
            <small>Draft · 10:12</small>
            <span className="a10-meter"><i style={{ width: '71%' }} /></span>
            <small>5 of 7 filled</small>
          </span>
        </motion.button>
        <motion.button className="a10-card a10-draft" onClick={() => toast('Rent receipt: open')} whileTap={{ scale: 0.98 }}>
          <MiniPage kind="receipt" title="" width={58} />
          <span>
            <b>Rent receipt</b>
            <small>Printed · 09:40</small>
            <span className="a10-meter"><i style={{ width: '100%' }} /></span>
            <small>Ready to reprint</small>
          </span>
        </motion.button>
      </div>

      <div className="a10-label">Quick tools</div>
      <div className="a10-quick">
        {QUICK.map((q, i) => (
          <motion.button key={q.t} className={`a10-tile${spot === i ? ' lit' : ''}`} animate={spot === i ? 'play' : 'rest'} whileHover="play" whileTap="play" onClick={() => openTool(q.t)}>
            <Icon name={q.icon} size={26} />
            <span>{q.t}</span>
          </motion.button>
        ))}
      </div>

      <div className="a10-label">Sections <button onClick={() => onNavigate('create')}>All {TOOL_COUNT} →</button></div>
      <div className="a10-table">
        {SECTIONS.map((s) => {
          const on = open === s.id;
          return (
            <div key={s.id} className={`a10-tr${on ? ' open' : ''}`}>
              <motion.button className="a10-tr-btn" onClick={() => setOpen(on ? null : s.id)} initial="rest" animate={on ? 'play' : 'rest'} whileHover="play" aria-expanded={on}>
                <span className="a10-sq" style={{ background: s.color }}><Icon name={s.icon} size={18} /></span>
                <b>{s.t}</b>
                <em>{s.id === 'design' ? '108' : s.tools.length}</em>
                <motion.svg width="14" height="14" viewBox="0 0 14 14" animate={{ rotate: on ? 90 : 0 }} transition={{ duration: 0.25, ease }} aria-hidden><path d="M5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" /></motion.svg>
              </motion.button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div className="a10-tr-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease }}>
                    <div>
                      {s.tools.slice(0, 8).map((t) => <button key={t} onClick={() => openTool(t)}>{t}</button>)}
                      {s.tools.length > 8 && <button className="more" onClick={() => onNavigate('create')}>+{s.tools.length - 8} more</button>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <div className="a10-label">Templates · 108 <span className="a10-dim">50 Plus</span></div>
      <div className="a10-shelf">
        {TEMPLATES.map((t) => (
          <motion.button key={t.t} className="a10-tpl" initial="rest" whileHover="play" whileTap="play" onClick={() => (t.t === 'Address affidavit' ? onNavigate('tool') : toast(t.plus ? 'Plus template · coming soon' : `${t.t}: open and fill`))}>
            <MiniPage kind={t.kind} title={t.t} width={96} />
            {t.plus && <span className="a10-plus"><LockIcon locked size={12} /> PLUS</span>}
            <b>{t.t}</b>
            <small>{t.sec}</small>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
