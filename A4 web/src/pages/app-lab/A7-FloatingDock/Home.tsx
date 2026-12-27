import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { MiniDoc, type DocKind } from './docs';
import { BatteryG, CloudG, InboxG, L, Line, PrinterG, SparkG } from './glyphs';

type St = 'draft' | 'printed' | 'ai' | 'synced';
const PAGES: { kind: DocKind; title: string; meta: string; st: St }[] = [
  { kind: 'affidavit', title: 'Address proof affidavit', meta: 'Draft · 3 fields left', st: 'draft' },
  { kind: 'worksheet', title: 'Times tables · Class 3', meta: 'Printed yesterday on A4 Lite', st: 'printed' },
  { kind: 'receipt', title: 'Rent receipts · Nov, Dec', meta: 'Sent by Claude · in your inbox', st: 'ai' },
  { kind: 'salary', title: 'Salary slip · November', meta: 'Made on seznik.in · synced', st: 'synced' },
];
const ST_ICON: Record<St, ReactNode> = {
  draft: <Line d={L.edit} size={14} />,
  printed: <Line d={L.check} size={14} color="#3ee08a" w={2} />,
  ai: <SparkG size={15} play={false} />,
  synced: <CloudG size={16} state="synced" />,
};
const CARD_W = 262;

export function Home({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const [idx, setIdx] = useState(0);
  const [toast, setToast] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  // The arrival banner steps aside on its own after a few seconds.
  useEffect(() => {
    const h = window.setTimeout(() => setToast(false), 6500);
    return () => window.clearTimeout(h);
  }, []);

  const go = (d: number) => setIdx((i) => Math.min(PAGES.length - 1, Math.max(0, i + d)));
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -400) go(1);
    else if (info.offset.x > 60 || info.velocity.x > 400) go(-1);
  };
  const cur = PAGES[idx];
  const edit = () => {
    if (cur.kind === 'affidavit') {
      onNavigate('tool');
      return;
    }
    window.clearTimeout(t.current);
    setNote(`${cur.title} opens in the editor. In this prototype, the affidavit is the one built end to end.`);
    t.current = window.setTimeout(() => setNote(null), 3200);
  };

  return (
    <div className="a7-home">
      <div className="a7-float-top">
        <motion.button className="a7-chip" whileTap={{ scale: 0.92 }} onClick={() => onNavigate('print')} aria-label="A4 Lite connected, battery 82%">
          <PrinterG size={20} state="ready" glow />
          <span>A4 Lite</span>
          <BatteryG size={20} level={82} />
        </motion.button>
        <div className="a7-float-r">
          <motion.button className="a7-iconbtn" whileTap={{ scale: 0.88 }} onClick={() => onNavigate('me')} aria-label="Print inbox, 2 waiting">
            <InboxG size={22} count={2} />
            <span className="a7-badge">2</span>
          </motion.button>
          <motion.button className="a7-iconbtn" whileTap={{ scale: 0.88 }} onClick={() => onNavigate('me')} aria-label="Cloud synced">
            <CloudG size={22} state="synced" />
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {toast ? (
          <motion.div className="a7-arrive" initial={{ y: -30, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }} transition={{ delay: 1.1, type: 'spring', stiffness: 380, damping: 26 }}>
            <SparkG size={20} />
            <span>
              <b>Claude</b> sent “Rent receipt · Mr. Khan”
            </span>
            <button onClick={() => onNavigate('me')}>Open</button>
            <button className="x" onClick={() => setToast(false)} aria-label="Dismiss">
              <Line d={L.close} size={12} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="a7-deck" style={{ width: CARD_W, height: Math.round(CARD_W * 1.414) }}>
        {PAGES.map((p, i) => {
          const off = i - idx;
          const top = off === 0;
          return (
            <motion.div
              key={p.title}
              className={`a7-card${top ? ' top' : ''}`}
              style={{ zIndex: 10 - Math.abs(off) }}
              initial={false}
              animate={
                off < 0
                  ? { x: -340, rotate: -14, opacity: 0, scale: 0.9, y: 0 }
                  : { x: off * 10, y: -off * 16, rotate: off * 3, scale: 1 - off * 0.06, opacity: off > 2 ? 0 : 1 - off * 0.25 }
              }
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              drag={top ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.7}
              onDragEnd={top ? onDragEnd : undefined}
              onTap={top ? edit : undefined}
            >
              <MiniDoc kind={p.kind} width={CARD_W} />
            </motion.div>
          );
        })}
      </div>

      <div className="a7-dots" role="tablist" aria-label="Recent pages">
        {PAGES.map((p, i) => (
          <button key={p.title} role="tab" aria-selected={i === idx} className={i === idx ? 'on' : ''} onClick={() => setIdx(i)} aria-label={p.title}>
            {i === idx ? <motion.span layoutId="a7-dot" className="a7-dot-on" /> : null}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={idx} className="a7-cap" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
          <h1>{cur.title}</h1>
          <p>
            <span className={`a7-st ${cur.st}`}>{ST_ICON[cur.st]}</span>
            {cur.meta}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="a7-actions">
        <motion.button className="a7-iconbtn lg" whileTap={{ scale: 0.88 }} onClick={edit} aria-label="Edit">
          <Line d={L.edit} size={20} />
        </motion.button>
        <motion.button className="a7-printbtn" whileTap={{ scale: 0.94 }} onClick={() => onNavigate('print')}>
          <PrinterG size={22} state="ready" glow />
          Print
        </motion.button>
        <motion.button className="a7-iconbtn lg" whileTap={{ scale: 0.88 }} aria-label="Share">
          <Line d={L.share} size={20} />
        </motion.button>
      </div>
      <p className="a7-hint">Swipe the page for recent ones · tap + to make new</p>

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
