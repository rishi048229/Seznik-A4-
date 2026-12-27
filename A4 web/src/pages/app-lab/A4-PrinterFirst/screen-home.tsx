import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { debugParam, INBOX, ORBIT } from './data';
import { BatteryIcon, BluetoothIcon, CloudIcon, Glyph, InboxIcon, PaperIcon, PrinterIcon, type PrinterState } from './icons';
import { RentReceiptPage } from './paper';
import { LivePrinter, PrinterOrbit } from './printer';

const STATES = ['off', 'connecting', 'ready', 'printing', 'done'] as const;

const CHIP: Record<PrinterState, string> = {
  off: 'Not connected · tap the printer',
  connecting: 'Connecting over Bluetooth…',
  ready: 'Ready to print',
  printing: 'Printing…',
  done: 'Printed · take your page',
  error: 'Paper jam · open the lid',
};

export function HomeScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const fixed = debugParam('ps', STATES);
  const reduce = useReducedMotion();
  const [ps, setPs] = useState<PrinterState>(() => fixed ?? 'connecting');
  const [progress, setProgress] = useState(() => (fixed === 'done' ? 1 : fixed === 'printing' ? 0.58 : 0));
  const [sheets, setSheets] = useState(38);
  const [front, setFront] = useState(0);
  const [queue, setQueue] = useState(INBOX.length);

  // Each state moves on by itself, like the real printer would report it.
  useEffect(() => {
    if (fixed || ps !== 'connecting') return;
    const t = window.setTimeout(() => setPs('ready'), 2400);
    return () => window.clearTimeout(t);
  }, [ps, fixed]);

  useEffect(() => {
    if (fixed || ps !== 'printing') return;
    let p = 0;
    const id = window.setInterval(() => {
      p = Math.min(1, p + 0.025);
      setProgress(p);
      if (p >= 1) {
        window.clearInterval(id);
        setPs('done');
        setSheets((s) => s - 1);
        setQueue((q) => Math.max(0, q - 1));
      }
    }, 110);
    return () => window.clearInterval(id);
  }, [ps, fixed]);

  useEffect(() => {
    if (fixed || ps !== 'done') return;
    const t = window.setTimeout(() => {
      setPs('ready');
      setProgress(0);
    }, 4200);
    return () => window.clearTimeout(t);
  }, [ps, fixed]);

  const tapPrinter = () => {
    if (ps === 'off') setPs('connecting');
    else if (ps === 'ready') startPrint();
    else if (ps === 'done') {
      setPs('ready');
      setProgress(0);
    }
  };
  const startPrint = () => {
    if (ps !== 'ready') return;
    setProgress(0);
    setPs('printing');
  };
  const toggleLink = () => {
    if (ps === 'off') setPs('connecting');
    else if (ps === 'ready' || ps === 'done') {
      setPs('off');
      setProgress(0);
    }
  };

  const on = ps !== 'off' && ps !== 'connecting';
  const item = ORBIT[front];
  const job = INBOX[0];

  return (
    <div className="a4-home">
      <header className="a4-home-head">
        <div>
          <span className="a4-kicker">Seznik A4 HD · Rohit’s printer</span>
          <h1>Good evening, Rohit</h1>
        </div>
        <div className="a4-head-btns">
          <button type="button" className="a4-round" onClick={() => onNavigate('me')} aria-label="Cloud sync: synced">
            <CloudIcon state="synced" size={22} />
          </button>
          <button type="button" className="a4-round" onClick={() => onNavigate('me')} aria-label="Print inbox">
            <InboxIcon count={queue} size={22} />
          </button>
        </div>
      </header>

      <button type="button" className="a4-state-chip" data-s={ps} onClick={toggleLink}>
        <PrinterIcon state={ps} size={20} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={ps} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
            {ps === 'printing' ? `Printing · ${Math.round(progress * 100)}%` : CHIP[ps]}
          </motion.span>
        </AnimatePresence>
      </button>

      <PrinterOrbit items={ORBIT} state={ps} onFront={setFront} height={268} cy={116} still={!!reduce}>
        <LivePrinter
          model="a4-hd"
          state={ps}
          width={272}
          progress={progress}
          feedDepth={104}
          page={<RentReceiptPage />}
          onTap={tapPrinter}
          label={`Seznik A4 HD, ${CHIP[ps]}`}
        />
      </PrinterOrbit>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={item.id}
          className="a4-next"
          style={{ ['--tone' as string]: item.tone }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}>
          <span className="a4-next-ic">
            <Glyph name={item.glyph} size={22} draw />
          </span>
          <div>
            <strong>{item.name}</strong>
            <small>{item.hint}</small>
          </div>
          <button type="button" className="a4-pill" onClick={() => onNavigate(item.id === 'aff' ? 'tool' : 'create')}>
            Make
          </button>
        </motion.div>
      </AnimatePresence>

      <div className="a4-gauges">
        <div className="a4-gauge">
          <BatteryIcon level={on ? 82 : null} size={26} />
          <strong>{on ? '82%' : '—'}</strong>
          <small>{on ? '≈ 60 pages' : 'Battery'}</small>
        </div>
        <div className="a4-gauge">
          <PaperIcon sheets={on ? sheets : null} feeding={ps === 'printing'} size={26} />
          <strong>{on ? `${sheets} sheets` : '—'}</strong>
          <small>A4 thermal</small>
        </div>
        <button type="button" className="a4-gauge" onClick={toggleLink}>
          <BluetoothIcon state={ps === 'off' ? 'off' : ps === 'connecting' ? 'searching' : 'on'} size={26} />
          <strong>{ps === 'off' ? 'Off' : ps === 'connecting' ? 'Searching' : 'Linked'}</strong>
          <small>{ps === 'off' ? 'Tap to connect' : 'Bluetooth'}</small>
        </button>
      </div>

      <section className="a4-job" data-s={ps}>
        <div className="a4-job-ic">
          <Glyph name="receipt" size={22} />
          <span className="a4-job-from">AI</span>
        </div>
        <div className="a4-job-text">
          <small>{ps === 'done' ? 'Just printed' : ps === 'printing' ? 'Printing now' : 'Waiting in your inbox'}</small>
          <strong>{job.title}</strong>
          <span>
            Sent by {job.from} · {job.pages} page
          </span>
          {ps === 'printing' ? (
            <span className="a4-job-bar">
              <motion.i animate={{ scaleX: progress }} transition={{ duration: 0.2, ease: 'linear' }} />
            </span>
          ) : null}
        </div>
        <motion.button
          type="button"
          className="a4-job-go"
          onClick={ps === 'done' ? () => onNavigate('me') : ps === 'off' ? toggleLink : startPrint}
          disabled={ps === 'printing' || ps === 'connecting'}
          whileTap={{ scale: 0.92 }}>
          {ps === 'done' ? 'Next' : ps === 'off' ? 'Connect' : ps === 'printing' ? `${Math.round(progress * 100)}%` : ps === 'connecting' ? '…' : 'Print'}
        </motion.button>
      </section>
    </div>
  );
}
