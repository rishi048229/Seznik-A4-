/** A10 Print world: the printer, the job (when you came from a tool), the print inbox and quick print. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from 'motion/react';

import { BatteryIcon, Icon, PrinterIcon, type PrinterState } from './icons';
import { INBOX, PRINTERS, ME, type PrinterId } from './data';
import { A4, AffidavitPage, MiniPage } from './parts';

type Phase = 'idle' | 'connecting' | 'printing' | 'done';
const ease = [0.65, 0, 0.35, 1] as const;
const LINES = 2339; // dot lines in one A4 page at ~200 dpi

export function PrintPanel({ job, printer, setPrinter, setPstate, toast, openFiles }: {
  job: boolean;
  printer: PrinterId | null;
  setPrinter: (p: PrinterId | null) => void;
  setPstate: (s: PrinterState) => void;
  toast: (m: string) => void;
  openFiles: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [pairing, setPairing] = useState<PrinterId | null>(null);
  const [copies, setCopies] = useState(1);
  const [dark, setDark] = useState(1);
  const [paper, setPaper] = useState<'thermal' | 'long'>('long');
  const [inbox, setInbox] = useState<Record<number, PrinterState>>({});
  const p = useMotionValue(0);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => {
    run.current?.stop();
    timers.current.forEach((t) => window.clearTimeout(t));
  }, []);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const dev = PRINTERS.find((d) => d.id === printer);
  const connect = (id: PrinterId) => {
    setPairing(id);
    setPhase('connecting');
    setPstate('search');
    later(1500, () => {
      setPrinter(id);
      setPairing(null);
      setPhase('idle');
      setPstate('idle');
    });
  };
  const disconnect = () => {
    setPrinter(null);
    setPstate('off');
    setPhase('idle');
  };
  const print = () => {
    setPhase('printing');
    setPstate('printing');
    p.set(0);
    run.current = animate(p, 1, {
      duration: 3.4 * copies,
      ease: 'linear',
      onComplete: () => {
        setPhase('done');
        setPstate('done');
      },
    });
  };
  const printInbox = (i: number) => {
    if (!printer) return toast('Connect a printer first');
    setInbox((s) => ({ ...s, [i]: 'printing' }));
    setPstate('printing');
    later(2400, () => {
      setInbox((s) => ({ ...s, [i]: 'done' }));
      setPstate('idle');
    });
  };

  const pct = useTransform(p, (v) => `${Math.round(v * 100)}%`);
  const line = useTransform(p, (v) => `Line ${Math.round(((v * copies) % 1 || (v >= 1 ? 1 : 0)) * LINES).toLocaleString('en-IN')} / ${LINES.toLocaleString('en-IN')}`);
  const bar = useTransform(p, [0, 1], [0, 1]);
  const copyLabel = useTransform(p, (v) => `Copy ${Math.min(copies, Math.floor(v * copies) + 1)} of ${copies} · keep the lid closed`);
  // The head prints top-down, so the page grows out of the slot top line first.
  const part = (v: number) => (v >= 1 ? 1 : (v * copies) % 1);
  const sheetY = useTransform(p, (v) => `${(part(v) - 1) * 16}%`);
  const sheetClip = useTransform(p, (v) => `inset(0 0 ${(1 - part(v)) * 100}% 0)`);

  return (
    <div className="a10-panel">
      <div className="a10-ph">
        <small>PRINT</small>
        <h1>{printer ? `${dev?.full} is ready` : 'Connect a printer'}</h1>
      </div>

      {/* ---------------------------------------------------- device */}
      <div className="a10-label">Printer</div>
      <div className="a10-card a10-device">
        {printer && dev ? (
          <>
            <div className="a10-dev-top">
              <PrinterArt dark={dev.dark} busy={phase === 'printing'} />
              <div className="a10-dev-txt">
                <b>{dev.full}</b>
                <span className="a10-kv"><BatteryIcon level={dev.level} size={18} /> {Math.round(dev.level * 100)}%</span>
                <span className="a10-kv">A4 paper · loaded</span>
              </div>
              <span className="a10-state"><PrinterIcon state={phase === 'printing' ? 'printing' : phase === 'done' ? 'done' : 'idle'} size={26} /></span>
            </div>
            <AnimatePresence initial={false}>
              {(phase === 'printing' || phase === 'done') && (
                <motion.div className="a10-feed" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease }}>
                  <div className="a10-feed-slot">
                    <motion.div style={{ y: sheetY, clipPath: sheetClip }}>
                      <A4 width={94}>
                        <AffidavitPage f={{ name: ME.name, rel: 'S/o', father: ME.father, age: ME.age, address: ME.address, since: ME.since, purpose: 'Passport', place: ME.place }} />
                      </A4>
                    </motion.div>
                  </div>
                  <div className="a10-feed-info">
                    {phase === 'printing' ? (
                      <>
                        <motion.b>{pct}</motion.b>
                        <motion.small>{line}</motion.small>
                        <motion.small>{copyLabel}</motion.small>
                        <span className="a10-meter big"><motion.i style={{ scaleX: bar }} /></span>
                      </>
                    ) : (
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                        <b className="ok">Printed</b>
                        <small>{copies} {copies > 1 ? 'copies' : 'copy'} in {Math.round(3.4 * copies)} s</small>
                        <small>Saved in Files · synced</small>
                        <div className="a10-mini-btns">
                          <button onClick={print}>Print again</button>
                          <button onClick={openFiles}>Open in Files →</button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            {phase !== 'printing' && (
              <div className="a10-dev-foot">
                <span>Bluetooth · {dev.note}</span>
                <button onClick={disconnect}>Disconnect</button>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="a10-dev-none">
              <PrinterIcon state={phase === 'connecting' ? 'search' : 'off'} size={30} />
              <span><b>{phase === 'connecting' ? 'Pairing…' : 'Not connected'}</b><small>Turn the printer on and keep it near the phone.</small></span>
            </div>
            {PRINTERS.map((d) => (
              <motion.button key={d.id} className="a10-pick" onClick={() => phase !== 'connecting' && connect(d.id)} initial="rest" animate={pairing === d.id ? 'play' : 'rest'} whileTap={{ scale: 0.98 }}>
                <PrinterArt dark={d.dark} small />
                <span className="a10-pick-txt"><b>{d.full}</b><small>{d.note} · <BatteryIcon level={d.level} size={14} /> {Math.round(d.level * 100)}%</small></span>
                <span className={`a10-pick-btn${pairing === d.id ? ' on' : ''}`}>
                  <Icon name="bt" size={16} />
                  {pairing === d.id ? 'Pairing' : 'Connect'}
                </span>
                {pairing === d.id && <motion.span className="a10-pick-bar" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.5, ease: 'linear' }} />}
              </motion.button>
            ))}
          </>
        )}
      </div>

      {/* ---------------------------------------------------- job */}
      {job && phase !== 'printing' && phase !== 'done' && (
        <>
          <div className="a10-label">Job</div>
          <div className="a10-card a10-job">
            <div className="a10-job-top">
              <MiniPage kind="affidavit" title="" width={52} />
              <span><b>Address affidavit</b><small>1 page · A4 · from Make</small></span>
            </div>
            <div className="a10-opt">
              <span>Copies</span>
              <div className="a10-step">
                <button onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer">−</button>
                <b>{copies}</b>
                <button onClick={() => setCopies((c) => Math.min(9, c + 1))} aria-label="More">+</button>
              </div>
            </div>
            <div className="a10-opt">
              <span>Darkness</span>
              <div className="a10-mseg">
                {['Light', 'Normal', 'Dark'].map((d, i) => (
                  <button key={d} className={dark === i ? 'on' : ''} onClick={() => setDark(i)}>
                    {dark === i && <motion.span className="a10-mseg-bg" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease }} />}
                    <span>{d}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="a10-opt">
              <span>Paper</span>
              <div className="a10-mseg">
                {(['thermal', 'long'] as const).map((k) => (
                  <button key={k} className={paper === k ? 'on' : ''} onClick={() => setPaper(k)}>
                    {paper === k && <motion.span className="a10-mseg-bg" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease }} />}
                    <span>{k === 'thermal' ? 'Thermal' : 'Long-life'}</span>
                  </button>
                ))}
              </div>
            </div>
            {paper === 'thermal' && <p className="a10-note">Thermal prints fade. For an affidavit, long-life paper keeps it readable for years.</p>}
            <motion.button className="a10-main" disabled={!printer} onClick={print} whileTap={printer ? { scale: 0.98 } : undefined} initial="rest" whileHover="play">
              <PrinterIcon state={printer ? 'idle' : 'off'} size={20} />
              {printer ? `Print ${copies} ${copies > 1 ? 'copies' : 'copy'} on ${dev?.name}` : 'Connect a printer first'}
            </motion.button>
          </div>
        </>
      )}

      {/* ---------------------------------------------------- inbox */}
      <div className="a10-label">Inbox · {INBOX.length - Object.values(inbox).filter((s) => s === 'done').length} waiting <span className="a10-dim">from the website and your AI</span></div>
      <div className="a10-table">
        {INBOX.map((j, i) => {
          const st = inbox[i] ?? 'idle';
          return (
            <div key={j.t} className="a10-tr a10-in">
              <span className="a10-src">{j.from.toUpperCase()}</span>
              <span className="a10-in-txt"><b>{j.t}</b><small>{j.pages} {j.pages > 1 ? 'pages' : 'page'} · {j.when}</small></span>
              <motion.button className={`a10-in-btn is-${st}`} whileTap={{ scale: 0.9 }} onClick={() => st === 'idle' && printInbox(i)} aria-label={st === 'done' ? 'Printed' : 'Print'}>
                <PrinterIcon state={st} size={20} />
              </motion.button>
              {st === 'printing' && <motion.span className="a10-in-bar" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 2.4, ease: 'linear' }} />}
            </div>
          );
        })}
      </div>

      <div className="a10-label">Quick print</div>
      <div className="a10-quick">
        {([['Photo', 'image'], ['PDF', 'pdf'], ['Scan & print', 'scan'], ['Reprint last', 'reprint']] as const).map(([t, ic]) => (
          <motion.button key={t} className="a10-tile" initial="rest" whileHover="play" whileTap="play" onClick={() => toast(`${t}: pick and print`)}>
            <Icon name={ic} size={26} />
            <span>{t}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

/** Line drawing of the printer: A4 Lite dark, A4 HD light. */
function PrinterArt({ dark, small = false, busy = false }: { dark: boolean; small?: boolean; busy?: boolean }) {
  return (
    <motion.svg viewBox="0 0 120 52" width={small ? 64 : 120} height={small ? 28 : 52} className={`a10-art${dark ? ' dark' : ' light'}`} aria-hidden animate={busy ? { y: [0, -0.6, 0, 0.6, 0] } : { y: 0 }} transition={busy ? { duration: 0.2, repeat: Infinity } : undefined}>
      <rect x="2" y="6" width="116" height="40" rx="8" className="body" />
      <rect x="10" y="11" width="100" height="12" rx="4" className="lid" />
      <path d="M16 39h88" className="slot" strokeWidth="3" />
      <text x="12" y="33" fontSize="6" fontWeight="700" letterSpacing="1.5" className="word">SEZNIK</text>
      <motion.rect x="102" y="28" width="5" height="5" className="led" animate={busy ? { opacity: [1, 0.2, 1] } : { opacity: 1 }} transition={busy ? { duration: 0.6, repeat: Infinity } : undefined} />
    </motion.svg>
  );
}
