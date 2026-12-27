/** A5 print: pick a printer, connect, set copies and paper, watch the page feed out, done. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from 'motion/react';

import type { AppPage } from '../types';
import { BatteryIcon, Icon, PrinterIcon } from './icons';
import type { Persona } from './data';
import { A4, AffidavitPage, MiniPage } from './parts';

type Phase = 'pick' | 'connect' | 'ready' | 'printing' | 'done';
type Model = 'lite' | 'hd';

const PRINTERS: { id: Model; name: string; note: string; level: number; dark: boolean }[] = [
  { id: 'lite', name: 'Seznik A4 Lite', note: 'Last used · paper loaded', level: 0.82, dark: true },
  { id: 'hd', name: 'Seznik A4 HD', note: 'Nearby · 2 m away', level: 0.46, dark: false },
];

const swap = { initial: { opacity: 0, y: 24, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -16, scale: 0.98 }, transition: { type: 'spring', stiffness: 360, damping: 32 } } as const;

export function Print({ persona, onNavigate }: { persona: Persona; onNavigate: (p: AppPage) => void }) {
  const [phase, setPhase] = useState<Phase>('pick');
  const [model, setModel] = useState<Model>('lite');
  const [copies, setCopies] = useState(1);
  const [dark, setDark] = useState(1);
  const [paper, setPaper] = useState<'thermal' | 'longlife'>(persona.id === 'advocate' || persona.id === 'officer' ? 'longlife' : 'thermal');
  const p = useMotionValue(0);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => {
    run.current?.stop();
    window.clearTimeout(timer.current);
  }, []);

  const printer = PRINTERS.find((x) => x.id === model) ?? PRINTERS[0];
  const connect = (m: Model) => {
    setModel(m);
    setPhase('connect');
    timer.current = window.setTimeout(() => setPhase('ready'), 1500);
  };
  const start = () => {
    setPhase('printing');
    p.set(0);
    run.current = animate(p, 1, { duration: 3.6 * copies, ease: 'linear', onComplete: () => setPhase('done') });
  };

  const pct = useTransform(p, (v) => `${Math.round(v * 100)}%`);
  const copyLabel = useTransform(p, (v) => `Copy ${Math.min(copies, Math.floor(v * copies) + 1)} of ${copies}`);
  // Thermal heads print top-down: the page grows out of the slot, top line first.
  const part = (v: number) => (v >= 1 ? 1 : (v * copies) % 1);
  const sheetY = useTransform(p, (v) => `${(part(v) - 1) * 18}%`);
  const sheetClip = useTransform(p, (v) => `inset(0 0 ${(1 - part(v)) * 100}% 0)`);
  const ring = useTransform(p, [0, 1], [0, 1]);

  return (
    <div className="a5-page a5-print">
      <header className="a5-print-head">
        <h1>Print</h1>
        <span className={`a5-conn${phase === 'pick' ? ' off' : ''}`}>
          <PrinterIcon state={phase === 'pick' ? 'off' : phase === 'connect' ? 'search' : phase === 'printing' ? 'printing' : phase === 'done' ? 'done' : 'idle'} size={22} />
          {phase === 'pick' ? 'Not connected' : phase === 'connect' ? 'Connecting…' : printer.name.replace('Seznik ', '')}
        </span>
      </header>

      <AnimatePresence mode="wait">
        {phase === 'pick' && (
          <motion.div key="pick" className="a5-stack" {...swap}>
            <div className="a5-radar" aria-hidden>
              {[0, 1, 2].map((i) => (
                <motion.i key={i} animate={{ scale: [0.3, 1.6], opacity: [0.55, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: 'easeOut' }} />
              ))}
              <span><PrinterIcon state="search" size={40} /></span>
            </div>
            <p className="a5-center">Looking for Seznik printers over Bluetooth. Turn the printer on and keep it close.</p>
            {PRINTERS.map((x, i) => (
              <motion.button key={x.id} className="a5-card a5-pcard" onClick={() => connect(x.id)} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.4 + i * 0.35 } }} whileTap={{ scale: 0.97 }}>
                <PrinterArt dark={x.dark} small />
                <span className="a5-pcard-txt">
                  <b>{x.name}</b>
                  <small>{x.note}</small>
                  <span className="a5-pcard-bat"><BatteryIcon level={x.level} size={24} /> {Math.round(x.level * 100)}%</span>
                </span>
                <span className="a5-pill-btn">Connect</span>
              </motion.button>
            ))}
          </motion.div>
        )}

        {phase === 'connect' && (
          <motion.div key="connect" className="a5-stack a5-connecting" {...swap}>
            <div className="a5-bt">
              {[0, 1, 2].map((i) => (
                <motion.i key={i} animate={{ scale: [1, 2.2], opacity: [0.5, 0] }} transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.5 }} />
              ))}
              <PrinterArt dark={printer.dark} />
            </div>
            <h2>Connecting to {printer.name}</h2>
            <p className="a5-center">Pairing over Bluetooth. This takes a few seconds the first time.</p>
          </motion.div>
        )}

        {phase === 'ready' && (
          <motion.div key="ready" className="a5-stack" {...swap}>
            <div className="a5-card a5-job">
              <MiniPage kind="affidavit" title="(Proof of residence)" width={70} />
              <div>
                <b>Address affidavit</b>
                <small>1 page · A4 · from {persona.label} desk</small>
                <span className="a5-ok">✓ Connected to {printer.name.replace('Seznik ', '')} · <BatteryIcon level={printer.level} size={20} /> {Math.round(printer.level * 100)}%</span>
              </div>
            </div>

            <div className="a5-card a5-opts">
              <div className="a5-opt">
                <span>Copies</span>
                <div className="a5-stepper">
                  <motion.button whileTap={{ scale: 0.85 }} onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer">−</motion.button>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.b key={copies} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }}>{copies}</motion.b>
                  </AnimatePresence>
                  <motion.button whileTap={{ scale: 0.85 }} onClick={() => setCopies((c) => Math.min(5, c + 1))} aria-label="More">+</motion.button>
                </div>
              </div>
              <div className="a5-opt col">
                <span>Darkness</span>
                <div className="a5-seg">
                  {['Light', 'Normal', 'Dark'].map((d, i) => (
                    <button key={d} className={dark === i ? 'on' : ''} onClick={() => setDark(i)}>
                      {dark === i && <motion.span layoutId="a5-dark" className="a5-seg-bg" />}
                      <span>{d}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="a5-opt col">
                <span>Paper</span>
                <div className="a5-papers">
                  <button className={paper === 'thermal' ? 'on' : ''} onClick={() => setPaper('thermal')}>
                    <b>Regular thermal</b>
                    <small>Everyday pages</small>
                  </button>
                  <motion.button className={paper === 'longlife' ? 'on' : ''} onClick={() => setPaper('longlife')} initial="rest" animate={paper === 'longlife' ? 'play' : 'rest'}>
                    <Icon name="leaf" size={22} />
                    <b>Long-life</b>
                    <small>For files that must last</small>
                  </motion.button>
                </div>
              </div>
            </div>

            <motion.button className="a5-btn main wide" whileTap={{ scale: 0.97 }} onClick={start}>
              <PrinterIcon state="idle" size={24} /> Print {copies} {copies > 1 ? 'copies' : 'copy'}
            </motion.button>
            <button className="a5-link" onClick={() => setPhase('pick')}>Disconnect printer</button>
          </motion.div>
        )}

        {phase === 'printing' && (
          <motion.div key="printing" className="a5-stack a5-printing" {...swap}>
            <div className="a5-feed">
              <PrinterArt dark={printer.dark} busy />
              <div className="a5-feed-slot">
                <motion.div className="a5-feed-sheet" style={{ y: sheetY, clipPath: sheetClip }}>
                  <A4 width={176}>
                    <AffidavitPage f={{ name: persona.people[0].name, rel: persona.people[0].rel, father: persona.people[0].father, age: persona.people[0].age, address: persona.people[0].address, since: persona.people[0].since, purpose: 'Passport', place: persona.people[0].place }} />
                  </A4>
                </motion.div>
              </div>
            </div>
            <div className="a5-prog">
              <svg viewBox="0 0 44 44" width="54" height="54" aria-hidden>
                <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(20,27,24,.1)" strokeWidth="5" />
                <motion.circle cx="22" cy="22" r="18" fill="none" stroke="var(--a5-acc)" strokeWidth="5" strokeLinecap="round" style={{ pathLength: ring, rotate: -90 }} />
              </svg>
              <div>
                <motion.b>{pct}</motion.b>
                <motion.small>{copyLabel}</motion.small>
              </div>
            </div>
          </motion.div>
        )}

        {phase === 'done' && (
          <motion.div key="done" className="a5-stack a5-done" {...swap}>
            <div className="a5-burst">
              {Array.from({ length: 10 }, (_, i) => (
                <motion.i key={i} style={{ rotate: i * 36 }} initial={{ scaleY: 0, opacity: 1 }} animate={{ scaleY: [0, 1, 1], opacity: [1, 1, 0] }} transition={{ duration: 0.9, delay: 0.15 }} />
              ))}
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
                <svg viewBox="0 0 40 40" width="54" height="54" aria-hidden><motion.path d="M11 21l6 6 12-13" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.4 }} /></svg>
              </motion.span>
            </div>
            <h2>Printed {copies} {copies > 1 ? 'copies' : 'copy'}</h2>
            <p className="a5-center">Address affidavit is ready to sign. It is also saved in your cloud, so you can print it again from the website.</p>
            {paper === 'thermal' && (
              <div className="a5-card a5-tip">
                <Icon name="leaf" size={26} />
                <span>Thermal prints fade over time. For court and office files, use <b>Seznik long-life paper</b>.</span>
              </div>
            )}
            <div className="a5-row-btns">
              <button className="a5-btn ghost" onClick={() => setPhase('ready')}>Print again</button>
              <button className="a5-btn main" onClick={() => onNavigate('home')}>Done</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Drawn printer: A4 Lite is dark, A4 HD is white. */
function PrinterArt({ dark, small = false, busy = false }: { dark: boolean; small?: boolean; busy?: boolean }) {
  const body = dark ? '#232a27' : '#f4f6f5';
  const edge = dark ? '#0f1412' : '#c9d1cd';
  return (
    <motion.svg viewBox="0 0 240 92" width={small ? 92 : 240} height={small ? 36 : 92} className="a5-art" aria-hidden animate={busy ? { y: [0, -1, 0, 1, 0] } : { y: 0 }} transition={busy ? { duration: 0.25, repeat: Infinity } : undefined}>
      <rect x="6" y="10" width="228" height="74" rx="20" fill={body} stroke={edge} strokeWidth="2" />
      <rect x="18" y="18" width="204" height="22" rx="10" fill={dark ? '#2d3532' : '#ffffff'} stroke={edge} strokeWidth="1.5" />
      <rect x="32" y="70" width="176" height="5" rx="2.5" fill={dark ? '#0b0f0d' : '#9aa6a0'} />
      <text x="28" y="58" fontSize="11" fontWeight="700" fill={dark ? '#9fb3a9' : '#4f5753'} letterSpacing="2">SEZNIK</text>
      <motion.circle cx="208" cy="55" r="4.5" fill="#00b451" animate={busy ? { opacity: [1, 0.25, 1] } : { opacity: 1 }} transition={busy ? { duration: 0.6, repeat: Infinity } : undefined} />
    </motion.svg>
  );
}
