import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { debugParam } from './data';
import { BluetoothStateIcon, INK, PaperStateIcon, PrinterStateIcon, type PState } from './icons';
import { BackButton } from './kit';
import { A4H, A4W, AFF_DEFAULT, AffidavitPage, Paper } from './paper';

type Phase = 'choose' | 'connecting' | 'ready' | 'printing' | 'done';
const PHASES = ['choose', 'connecting', 'ready', 'printing', 'done'] as const;
type Model = 'lite' | 'hd';

const PRINTERS: { id: Model; name: string; owner: string; src: string; battery: number; w: number; h: number }[] = [
  { id: 'lite', name: 'Seznik A4 Lite', owner: 'Priya’s printer', src: '/printers/a4-lite.webp', battery: 64, w: 2000, h: 459 },
  { id: 'hd', name: 'Seznik A4 HD', owner: 'Staff room', src: '/printers/a4-hd.webp', battery: 91, w: 2000, h: 655 },
];

const PAPER_W = 186;
const PAPER_H = PAPER_W * (A4H / A4W);

/** Flat, icon-style printer drawn to match the toolbox icons; the real page feeds out of its slot. */
function BigPrinter({ state, progress }: { state: PState; progress: number }) {
  const out = state === 'printing' || state === 'done';
  return (
    <div className="a9-bigp">
      <motion.svg
        className="a9-bigp-body"
        width="300"
        height="86"
        viewBox="0 0 300 86"
        fill="none"
        aria-hidden
        animate={state === 'printing' ? { x: [0, -1.2, 1.2, 0] } : { x: 0 }}
        transition={state === 'printing' ? { duration: 0.16, repeat: Infinity } : undefined}>
        <rect x="4" y="6" width="292" height="70" rx="24" fill="#fff" stroke={INK} strokeWidth="3.4" />
        <rect x="14" y="12" width="272" height="30" rx="14" fill="#f2f6f4" />
        <rect x="52" y="58" width="196" height="7" rx="3.5" fill={INK} />
        <motion.circle cx="38" cy="30" r="9" fill="#fff" stroke={state === 'off' ? '#b8c0bc' : '#00b451'} strokeWidth="4" animate={state === 'searching' ? { opacity: [1, 0.2, 1] } : state === 'printing' ? { opacity: [1, 0.4, 1] } : { opacity: 1 }} transition={state === 'searching' ? { duration: 0.7, repeat: Infinity } : state === 'printing' ? { duration: 0.35, repeat: Infinity } : undefined} />
        <text x="270" y="35" textAnchor="end" fontSize="15" fontWeight="900" fill="#5e6762" fontFamily="Switzer, Inter, sans-serif" letterSpacing="1">
          SEZNIK
        </text>
      </motion.svg>
      <div className="a9-bigp-feed" style={{ width: PAPER_W, height: PAPER_H + 6 }}>
        <motion.div className="a9-bigp-sheet" initial={false} animate={{ y: out ? -PAPER_H * (1 - progress) : -PAPER_H - 4 }} transition={state === 'printing' ? { duration: 0.2, ease: 'linear' } : { duration: 0.6 }}>
          <Paper width={PAPER_W}>
            <AffidavitPage d={AFF_DEFAULT} />
          </Paper>
        </motion.div>
        {state === 'ready' ? (
          <motion.div className="a9-bigp-ghost" initial={{ opacity: 0 }} animate={{ opacity: [0.35, 0.8, 0.35] }} transition={{ duration: 2, repeat: Infinity }}>
            <span>Your page comes out here</span>
          </motion.div>
        ) : null}
      </div>
    </div>
  );
}

function DoneIcon({ on, size = 48 }: { on: boolean; size?: number }) {
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label={on ? 'Done' : 'Not done yet'} style={{ overflow: 'visible' }}>
      <circle cx="32" cy="32" r="22" fill={on ? '#00b451' : '#fff'} stroke={on ? INK : '#c3cac6'} strokeWidth="2.8" strokeDasharray={on ? undefined : '4 4'} />
      {on ? <motion.path d="M22 32.5l7 7 13-14" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.1 }} /> : null}
      {on
        ? [0, 1, 2, 3, 4, 5].map((i) => (
            <motion.path key={i} d="M32 4v6" stroke="#ffc83d" strokeWidth="3" strokeLinecap="round" initial={{ scale: 0, rotate: i * 60 }} animate={{ scale: [0, 1, 0], rotate: i * 60 }} transition={{ duration: 0.7, delay: 0.25 }} style={{ originX: 0.5, originY: '28px' }} />
          ))
        : null}
    </svg>
  );
}

const CONFETTI = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.3;
  const r = 110 + (i % 5) * 26;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 - 40, rot: (i * 47) % 360, c: ['#00b451', '#ffb7a4', '#9cc8f2', '#ffc83d', '#c2b2ff'][i % 5], w: 6 + (i % 3) * 3 };
});

export function PrintScreen({ onNavigate }: { onNavigate: (p: AppPage) => void }) {
  const fixed = debugParam('pp', PHASES);
  const [phase, setPhase] = useState<Phase>(() => fixed ?? 'choose');
  const [model, setModel] = useState<Model>('lite');
  const [progress, setProgress] = useState(() => (fixed === 'done' ? 1 : fixed === 'printing' ? 0.55 : 0));
  const [copies, setCopies] = useState(1);
  const [dark, setDark] = useState(1);

  useEffect(() => {
    if (fixed || phase !== 'connecting') return;
    const t = window.setTimeout(() => setPhase('ready'), 2000);
    return () => window.clearTimeout(t);
  }, [phase, fixed]);

  useEffect(() => {
    if (fixed || phase !== 'printing') return;
    let p = 0;
    const id = window.setInterval(() => {
      p = Math.min(1, p + 0.014 / copies);
      setProgress(p);
      if (p >= 1) {
        window.clearInterval(id);
        setPhase('done');
      }
    }, 90);
    return () => window.clearInterval(id);
  }, [phase, fixed, copies]);

  const pState: PState = phase === 'choose' ? 'off' : phase === 'connecting' ? 'searching' : phase;
  const btState = phase === 'choose' ? 'off' : phase === 'connecting' ? 'searching' : 'on';
  const stepIdx = phase === 'choose' ? -1 : phase === 'connecting' ? 0 : phase === 'ready' ? 1 : phase === 'printing' ? 2 : 4;
  const printer = PRINTERS.find((p) => p.id === model) ?? PRINTERS[0];

  const steps = [
    { label: phase === 'choose' ? 'Connect' : phase === 'connecting' ? 'Connecting' : 'Connected', icon: <BluetoothStateIcon state={btState} size={44} /> },
    { label: phase === 'choose' || phase === 'connecting' ? 'Paper' : '38 sheets', icon: <PaperStateIcon level={38} size={44} feeding={phase === 'printing'} /> },
    { label: phase === 'printing' ? `${Math.round(progress * 100)}%` : 'Printing', icon: <PrinterStateIcon state={pState === 'ready' ? 'ready' : pState} size={44} /> },
    { label: 'Done', icon: <DoneIcon on={phase === 'done'} size={44} /> },
  ];

  return (
    <div className="a9-print" data-phase={phase}>
      <header className="a9-bar">
        <BackButton onClick={() => onNavigate('tool')} />
        <div className="a9-bar-t">
          <strong>Print</strong>
          <small>Address affidavit · 1 page · A4</small>
        </div>
      </header>

      <ol className="a9-strip" aria-label="Print steps">
        {steps.map((s, i) => (
          <li key={i} className={i < stepIdx || phase === 'done' ? 'is-done' : i === stepIdx ? 'is-now' : ''}>
            <span className="a9-strip-ic">{s.icon}</span>
            <span>{s.label}</span>
            {i < 3 ? (
              <span className="a9-strip-line" aria-hidden>
                <motion.i initial={false} animate={{ scaleX: i < stepIdx || phase === 'done' ? 1 : i === stepIdx && phase === 'printing' ? progress : 0 }} transition={{ duration: 0.3 }} />
              </span>
            ) : null}
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        {phase === 'choose' ? (
          <motion.section key="choose" className="a9-choose" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <h2>Which printer?</h2>
            <p>Two Seznik printers are nearby. Tap one to connect.</p>
            {PRINTERS.map((p, i) => (
              <motion.button
                key={p.id}
                type="button"
                className="a9-pcard"
                onClick={() => {
                  setModel(p.id);
                  setPhase('connecting');
                }}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.15 }}
                whileTap={{ scale: 0.96 }}>
                <span className="a9-pcard-photo">
                  <img src={p.src} alt="" width={140} height={Math.round((140 * p.h) / p.w)} />
                </span>
                <span className="a9-pcard-t">
                  <b>{p.owner}</b>
                  <small>{p.name}</small>
                  <span className="a9-pcard-meta">
                    <i style={{ ['--lv' as string]: `${p.battery}%` }} /> {p.battery}% · Nearby
                  </span>
                </span>
              </motion.button>
            ))}
          </motion.section>
        ) : (
          <motion.section key="stage" className="a9-stage" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}>
            <span className="a9-stage-chip">
              {printer.owner} · {printer.name}
            </span>
            <BigPrinter state={pState} progress={progress} />
            {phase === 'done' ? (
              <div className="a9-confetti" aria-hidden>
                {CONFETTI.map((k, i) => (
                  <motion.i key={i} style={{ background: k.c, width: k.w, height: k.w * 1.6 }} initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: k.x, y: [0, k.y, k.y + 120], opacity: [1, 1, 0], rotate: k.rot + 360 }} transition={{ duration: 1.8, ease: 'easeOut', times: [0, 0.5, 1] }} />
                ))}
              </div>
            ) : null}
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {phase === 'connecting' ? (
          <motion.div key="c" className="a9-panel is-slim" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}>
            <BluetoothStateIcon state="searching" size={40} />
            <span>
              <b>Connecting to {printer.owner}</b>
              <small>Keep the phone close to the printer</small>
            </span>
          </motion.div>
        ) : null}
        {phase === 'ready' ? (
          <motion.div key="r" className="a9-panel" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}>
            <div className="a9-ready-row">
              <div className="a9-copies" aria-label="Copies">
                <button type="button" onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer copies">
                  −
                </button>
                <span>
                  <motion.b key={copies} initial={{ scale: 1.6 }} animate={{ scale: 1 }}>
                    {copies}
                  </motion.b>
                  <small>{copies > 1 ? 'copies' : 'copy'}</small>
                </span>
                <button type="button" onClick={() => setCopies((c) => Math.min(9, c + 1))} aria-label="More copies">
                  +
                </button>
              </div>
              <div className="a9-dark" role="radiogroup" aria-label="Darkness">
                {['Light', 'Normal', 'Dark'].map((k, i) => (
                  <button key={k} type="button" role="radio" aria-checked={dark === i} className={dark === i ? 'on' : ''} onClick={() => setDark(i)} title={k}>
                    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
                      <rect x="7" y="4" width="18" height="24" rx="2" fill="#fff" stroke={INK} strokeWidth="2.2" />
                      {[11, 16, 21].map((y) => (
                        <path key={y} d={`M11 ${y}h10`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity={0.25 + i * 0.37} />
                      ))}
                    </svg>
                    <small>{k}</small>
                  </button>
                ))}
              </div>
            </div>
            <motion.button type="button" className="a9-btn is-big is-print" onClick={() => {
              setProgress(0);
              setPhase('printing');
            }} whileTap={{ scale: 0.95 }}>
              <PrinterStateIcon state="ready" size={30} c="#fff" />
              Print {copies > 1 ? `${copies} copies` : 'now'}
            </motion.button>
          </motion.div>
        ) : null}
        {phase === 'printing' ? (
          <motion.div key="p" className="a9-panel is-slim" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}>
            <span className="a9-big-pct">{Math.round(progress * 100)}%</span>
            <span>
              <b>Printing your affidavit…</b>
              <small>About {Math.max(1, Math.round((1 - progress) * 16 * copies))} seconds left</small>
              <span className="a9-prog">
                <motion.i animate={{ scaleX: progress }} transition={{ duration: 0.15, ease: 'linear' }} />
              </span>
            </span>
          </motion.div>
        ) : null}
        {phase === 'done' ? (
          <motion.div key="d" className="a9-panel" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}>
            <div className="a9-done-top">
              <DoneIcon on size={46} />
              <span>
                <b>Printed! Take your page.</b>
                <small>Sign it, then get it notarised.</small>
              </span>
            </div>
            <p className="a9-tip">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a86f00" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
              </svg><span>Thermal prints fade in heat and sunlight. For papers you must keep for years, use <b>Seznik long-life paper</b>.</span>
            </p>
            <div className="a9-done-btns">
              <button type="button" className="a9-btn is-soft" onClick={() => {
                setProgress(0);
                setPhase('printing');
              }}>
                Print again
              </button>
              <button type="button" className="a9-btn" onClick={() => onNavigate('home')}>
                Done
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
