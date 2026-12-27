import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { debugParam } from './data';
import { BatteryIcon, BluetoothIcon, Glyph, PaperIcon, PrinterIcon, type PrinterState } from './icons';
import { AFF_DEFAULT, AffidavitPage } from './paper';
import { LivePrinter, MODELS, type Model } from './printer';

type Phase = 'pick' | 'connecting' | 'ready' | 'printing' | 'done';
const PHASES = ['pick', 'connecting', 'ready', 'printing', 'done'] as const;
const LINES = 2339; // 297 mm at 203 dpi
const DARK = ['Light', 'Normal', 'Dark'] as const;

const FOUND: { model: Model; owner: string; battery: number; signal: number; note: string }[] = [
  { model: 'a4-hd', owner: 'Rohit’s A4 HD', battery: 82, signal: 4, note: 'Used today' },
  { model: 'a4-lite', owner: 'Office A4 Lite', battery: 41, signal: 2, note: 'Last used 2 days ago' },
];

function Signal({ n }: { n: number }) {
  return (
    <span className="a4-signal" aria-label={`Signal ${n} of 4`}>
      {[0, 1, 2, 3].map((i) => (
        <motion.i key={i} className={i < n ? 'on' : ''} style={{ height: 5 + i * 3 }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.3 + i * 0.08 }} />
      ))}
    </span>
  );
}

export function PrintScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const fixed = debugParam('pp', PHASES);
  const [phase, setPhase] = useState<Phase>(() => fixed ?? 'pick');
  const [model, setModel] = useState<Model>('a4-hd');
  const [progress, setProgress] = useState(() => (fixed === 'done' ? 1 : fixed === 'printing' ? 0.46 : 0));
  const [copies, setCopies] = useState(1);
  const [dark, setDark] = useState<(typeof DARK)[number]>('Normal');
  const [found, setFound] = useState(() => (fixed ? 2 : 0));

  // Pretend Bluetooth scan: printers appear one by one.
  useEffect(() => {
    if (phase !== 'pick' || found >= 2) return;
    const t = window.setTimeout(() => setFound((f) => f + 1), found === 0 ? 900 : 700);
    return () => window.clearTimeout(t);
  }, [phase, found]);

  useEffect(() => {
    if (fixed || phase !== 'connecting') return;
    const t = window.setTimeout(() => setPhase('ready'), 2200);
    return () => window.clearTimeout(t);
  }, [phase, fixed]);

  useEffect(() => {
    if (fixed || phase !== 'printing') return;
    let p = 0;
    const id = window.setInterval(() => {
      p = Math.min(1, p + 0.012 / copies);
      setProgress(p);
      if (p >= 1) {
        window.clearInterval(id);
        setPhase('done');
      }
    }, 90);
    return () => window.clearInterval(id);
  }, [phase, fixed, copies]);

  const choose = (m: Model) => {
    setModel(m);
    setPhase('connecting');
  };
  const print = () => {
    setProgress(0);
    setPhase('printing');
  };

  const pState: PrinterState = phase === 'pick' ? 'off' : phase;
  const info = FOUND.find((f) => f.model === model) ?? FOUND[0];
  const line = Math.round(progress * LINES);
  const left = Math.max(1, Math.round((1 - progress) * 18 * copies));

  return (
    <div className="a4-print" data-phase={phase}>
      <header className="a4-bar">
        <button type="button" className="a4-round" onClick={() => onNavigate(phase === 'pick' ? 'tool' : 'home')} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <div className="a4-bar-t">
          <strong>Print</strong>
          <small>Address affidavit · 1 page</small>
        </div>
        <span className="a4-round is-flat">
          <PrinterIcon state={pState} size={22} />
        </span>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {phase === 'pick' ? (
          <motion.section key="pick" className="a4-pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
            <div className="a4-radar" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <motion.span key={i} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: [0.2, 1], opacity: [0.8, 0] }} transition={{ duration: 2.8, repeat: Infinity, delay: i * 0.7, ease: 'easeOut' }} />
              ))}
              <motion.i className="a4-radar-sweep" animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }} />
              <span className="a4-radar-core">
                <BluetoothIcon state="searching" size={30} />
              </span>
              {FOUND.slice(0, found).map((f, i) => (
                <motion.b key={f.model} className="a4-radar-dot" style={{ left: i ? '24%' : '72%', top: i ? '66%' : '30%' }} initial={{ scale: 0 }} animate={{ scale: [0, 1.6, 1] }} />
              ))}
            </div>
            <h1>{found < 2 ? 'Looking for printers nearby…' : 'Pick your printer'}</h1>
            <p>Turn the printer on and keep it close. The green ring glows when it is on.</p>
            <div className="a4-found">
              {FOUND.slice(0, found).map((f) => (
                <motion.button key={f.model} type="button" className="a4-dev" onClick={() => choose(f.model)} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} whileTap={{ scale: 0.97 }}>
                  <span className="a4-dev-photo">
                    <img src={MODELS[f.model].src} alt="" width={120} height={Math.round(120 / MODELS[f.model].aspect)} />
                  </span>
                  <span className="a4-dev-txt">
                    <strong>{f.owner}</strong>
                    <small>
                      {MODELS[f.model].name} · {f.note}
                    </small>
                    <span className="a4-dev-meta">
                      <BatteryIcon level={f.battery} size={18} /> {f.battery}%
                      <Signal n={f.signal} />
                    </span>
                  </span>
                </motion.button>
              ))}
              {found < 2 ? (
                <div className="a4-dev is-skel" aria-hidden>
                  <span />
                  <span />
                </div>
              ) : null}
            </div>
          </motion.section>
        ) : (
          <motion.section key="stage" className="a4-print-stage" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 24 }}>
            <button type="button" className="a4-dev-chip" onClick={() => phase === 'ready' && setPhase('pick')} disabled={phase !== 'ready'}>
              <BluetoothIcon state={phase === 'connecting' ? 'searching' : 'on'} size={16} />
              {info.owner}
              {phase === 'ready' ? <em>Change</em> : null}
            </button>
            <LivePrinter model={model} state={pState} width={340} progress={progress} page={<AffidavitPage d={AFF_DEFAULT} />} ghost={phase === 'ready' || phase === 'connecting'} />
            <AnimatePresence>
              {phase === 'done' ? (
                <motion.div className="a4-done-stamp" initial={{ scale: 2.4, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -10 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.2 }}>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.45, duration: 0.4 }} />
                  </svg>
                  Printed
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {phase === 'connecting' ? (
          <motion.div key="c" className="a4-panel" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}>
            <h2>Connecting to {info.owner}</h2>
            <ul className="a4-steps">
              <li className="ok">
                <BluetoothIcon state="on" size={20} /> Found nearby
              </li>
              <li className="run">
                <BluetoothIcon state="searching" size={20} /> Pairing over Bluetooth
              </li>
              <li>
                <PaperIcon sheets={null} size={20} /> Checking paper and battery
              </li>
            </ul>
          </motion.div>
        ) : null}
        {phase === 'ready' ? (
          <motion.div key="r" className="a4-panel" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}>
            <div className="a4-ready-row">
              <div className="a4-mini">
                <BatteryIcon level={info.battery} size={20} />
                {info.battery}%
              </div>
              <div className="a4-mini">
                <PaperIcon sheets={38} size={20} />
                38 sheets
              </div>
              <div className="a4-stepper" aria-label="Copies">
                <button type="button" onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer copies">
                  −
                </button>
                <motion.b key={copies} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                  {copies}
                </motion.b>
                <button type="button" onClick={() => setCopies((c) => Math.min(9, c + 1))} aria-label="More copies">
                  +
                </button>
              </div>
            </div>
            <div className="a4-seg is-small" role="radiogroup" aria-label="Darkness">
              {DARK.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={dark === k} className={dark === k ? 'on' : ''} onClick={() => setDark(k)}>
                  {dark === k ? <motion.i layoutId="a4-dark-bg" className="a4-seg-bg" /> : null}
                  <span className="a4-dark-dot" data-k={k} aria-hidden />
                  <span>{k}</span>
                </button>
              ))}
            </div>
            <motion.button type="button" className="a4-big-print" onClick={print} whileTap={{ scale: 0.95 }}>
              <span className="a4-big-ring" aria-hidden />
              <PrinterIcon state="ready" size={26} />
              Print {copies > 1 ? `${copies} copies` : '1 page'}
            </motion.button>
          </motion.div>
        ) : null}
        {phase === 'printing' ? (
          <motion.div key="p" className="a4-panel is-slim" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}>
            <div className="a4-prog-top">
              <strong>{Math.round(progress * 100)}%</strong>
              <span>
                Line {line.toLocaleString('en-IN')} of {LINES.toLocaleString('en-IN')} · about {left} s left
              </span>
            </div>
            <div className="a4-prog">
              <motion.i animate={{ scaleX: progress }} transition={{ duration: 0.15, ease: 'linear' }} />
            </div>
            <button type="button" className="a4-ghost-btn" onClick={() => setPhase('ready')}>
              Stop printing
            </button>
          </motion.div>
        ) : null}
        {phase === 'done' ? (
          <motion.div key="d" className="a4-panel" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}>
            <h2>Printed in 18 seconds</h2>
            <div className="a4-tip">
              <Glyph name="shop" size={20} />
              <span>
                Thermal prints fade with heat and time. For an affidavit that must last, use <b>Seznik long-life paper</b>.
              </span>
            </div>
            <div className="a4-done-btns">
              <button type="button" className="a4-ghost-btn" onClick={print}>
                Print again
              </button>
              <button type="button" className="a4-go" onClick={() => onNavigate('home')}>
                Done
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
