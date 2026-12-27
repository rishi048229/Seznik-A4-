/**
 * Print: pick the printer (A4 Lite or A4 HD), it connects over Bluetooth, then flick the page up into its slot.
 * The page goes in at the top and comes out of the front, printed line by line. Done gets a check.
 */
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type PanInfo } from 'motion/react';
import { useEffect, useState } from 'react';

import type { AppPage } from '../types';
import { DeskBar, TopBar } from './chrome';
import { BatteryIcon, BluetoothIcon, PrinterIcon, ShopIcon } from './icons';
import { A4Page } from './pages';

type Phase = 'pick' | 'connecting' | 'ready' | 'printing' | 'done';
type Model = 'lite' | 'hd';
const KEY = 'a3.printer';

const MODELS: Record<Model, { name: string; body: string; lid: string; ink: string; battery: number; dist: string }> = {
  lite: { name: 'A4 Lite', body: '#2b302d', lid: '#3a403c', ink: '#e8efe9', battery: 64, dist: '2 m away' },
  hd: { name: 'A4 HD', body: '#f6f3ec', lid: '#ffffff', ink: '#1c2420', battery: 82, dist: '1 m away' },
};

/** Front view of the printer, cut from paper. */
function PrinterArt({ model, width = 300, glow = 0, led = 'idle' }: { model: Model; width?: number; glow?: number; led?: 'idle' | 'busy' | 'done' }) {
  const m = MODELS[model];
  return (
    <svg className="a3-printer-art" width={width} height={width * 0.4} viewBox="0 0 300 120" aria-hidden>
      <defs>
        <filter id={`a3pa-${model}`} x="-10%" y="-20%" width="120%" height="150%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#4a3a1c" floodOpacity="0.28" />
        </filter>
      </defs>
      <rect x="8" y="22" width="284" height="84" rx="22" fill={m.body} filter={`url(#a3pa-${model})`} />
      <rect x="20" y="8" width="260" height="34" rx="14" fill={m.lid} filter={`url(#a3pa-${model})`} />
      <rect x="44" y="16" width="212" height="7" rx="3.5" fill="#0c1a12" />
      <motion.rect x="44" y="16" width="212" height="7" rx="3.5" fill="#00b451" animate={{ opacity: glow }} />
      <rect x="40" y="92" width="220" height="8" rx="4" fill="#0c1a12" />
      <text x="28" y="74" fontSize="15" fontWeight="800" fill={m.ink} fontFamily="Switzer, system-ui" letterSpacing=".5">
        SEZNIK
      </text>
      <text x="28" y="88" fontSize="9" fontWeight="600" fill={m.ink} opacity=".6" fontFamily="Switzer, system-ui">
        {m.name}
      </text>
      <motion.circle
        cx="268"
        cy="66"
        r="5"
        fill={led === 'busy' ? '#ffd24a' : led === 'done' ? '#00b451' : '#00b451'}
        animate={led === 'busy' ? { opacity: [1, 0.25, 1] } : { opacity: 1 }}
        transition={led === 'busy' ? { duration: 0.8, repeat: Infinity } : undefined}
      />
      <circle cx="250" cy="66" r="5" fill={m.lid} stroke={m.ink} strokeOpacity=".2" />
    </svg>
  );
}

function FlickSheet({ onFlick }: { onFlick: () => void }) {
  const y = useMotionValue(0);
  const rotateX = useTransform(y, [-200, 0], [24, 0]);
  const end = (_: unknown, info: PanInfo) => {
    if (info.offset.y < -90 || info.velocity.y < -600) {
      void animate(y, -480, { duration: 0.4, ease: [0.4, 0, 0.9, 0.6] }).then(onFlick);
    } else void animate(y, 0, { type: 'spring', stiffness: 400, damping: 28 });
  };
  return (
    <motion.div className="a3-flick" style={{ y, rotateX }} drag="y" dragConstraints={{ top: -300, bottom: 0 }} dragElastic={0.5} dragMomentum={false} onDragEnd={end} whileTap={{ scale: 1.03 }}>
      <A4Page kind="affidavit" width={128} />
    </motion.div>
  );
}

export function Print({ nav }: { nav: (p: AppPage) => void }) {
  const [phase, setPhase] = useState<Phase>(() => (sessionStorage.getItem(KEY) ? 'ready' : 'pick'));
  const [model, setModel] = useState<Model>(() => (sessionStorage.getItem(KEY) as Model) || 'hd');
  const [pct, setPct] = useState(0);
  const [copies, setCopies] = useState(1);
  const [dark, setDark] = useState<'Light' | 'Normal' | 'Dark'>('Normal');
  const [paper, setPaper] = useState<'thermal' | 'long'>('thermal');
  const [off, setOff] = useState(false);

  useEffect(() => {
    if (phase !== 'connecting') return;
    const t = window.setTimeout(() => setPhase('ready'), 1900);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'printing') return;
    let p = 0;
    const t = window.setInterval(() => {
      p = Math.min(100, p + 1.6);
      setPct(p);
      if (p >= 100) {
        window.clearInterval(t);
        window.setTimeout(() => setPhase('done'), 250);
      }
    }, 70);
    return () => window.clearInterval(t);
  }, [phase]);

  const connect = (m: Model) => {
    setModel(m);
    setOff(false);
    sessionStorage.setItem(KEY, m);
    setPhase('connecting');
  };
  const start = () => {
    setPct(0);
    setPhase('printing');
  };
  const M = MODELS[model];
  const battery = phase === 'done' ? M.battery - 1 : M.battery;
  const left = Math.max(0, Math.ceil(((100 - pct) / 100) * 11));

  return (
    <div className="a3-screen">
      <TopBar
        title={phase === 'pick' || phase === 'connecting' ? 'Choose your printer' : 'Print'}
        sub={phase === 'pick' || phase === 'connecting' ? 'Turn it on, keep Bluetooth on' : `Address affidavit · 1 page`}
        onBack={() => nav('tool')}
        right={<PrinterIcon size={38} state={phase === 'pick' || phase === 'connecting' ? 'off' : phase === 'printing' ? 'printing' : phase === 'done' ? 'done' : 'idle'} />}
      />

      <div className="a3-print">
        <AnimatePresence mode="wait">
          {(phase === 'pick' || phase === 'connecting') && (
            <motion.div key="pick" className="a3-pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}>
              <div className="a3-radar">
                <BluetoothIcon size={30} active />
                <span>
                  {phase === 'connecting' ? (
                    <>
                      Pairing with <b>{M.name}</b>…
                    </>
                  ) : (
                    <>
                      Looking nearby… <b>2 Seznik printers found</b>
                    </>
                  )}
                </span>
              </div>
              <div className="a3-pick-cards">
                {(['lite', 'hd'] as const).map((m, i) => {
                  const busy = phase === 'connecting' && model === m;
                  const dim = phase === 'connecting' && model !== m;
                  return (
                    <motion.button
                      key={m}
                      className={`a3-pcard${busy ? ' busy' : ''}`}
                      initial={{ y: 30, opacity: 0, rotate: i ? 2 : -2 }}
                      animate={{ y: 0, opacity: dim ? 0.35 : 1, rotate: busy ? 0 : i ? 1.5 : -1.5, scale: busy ? 1.04 : 1 }}
                      transition={{ delay: 0.08 * i, type: 'spring', stiffness: 260, damping: 22 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => connect(m)}
                      disabled={phase === 'connecting'}
                    >
                      <PrinterArt model={m} width={140} led={busy ? 'busy' : 'idle'} />
                      <b>{MODELS[m].name}</b>
                      <small>{busy ? 'Connecting…' : `Nearby · ${MODELS[m].dist}`}</small>
                      <span className="a3-pcard-bat">
                        <BatteryIcon size={26} level={MODELS[m].battery} /> {MODELS[m].battery}%
                      </span>
                      {busy && (
                        <span className="a3-pcard-waves" aria-hidden>
                          {[0, 0.45, 0.9].map((d) => (
                            <motion.i key={d} animate={{ scale: [0.5, 1.8], opacity: [0.6, 0] }} transition={{ duration: 1.35, repeat: Infinity, delay: d }} />
                          ))}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
              <div className="a3-pick-steps">
                <p>
                  <i>1</i> Press the power button until the light turns green.
                </p>
                <p>
                  <i>2</i> Tap your printer above. It connects by itself next time.
                </p>
              </div>
              <div className="a3-pick-page">
                <A4Page kind="affidavit" width={46} />
                <span>
                  <b>Address affidavit</b>
                  <small>1 page · waiting for a printer</small>
                </span>
                <PrinterIcon size={36} state="off" label="No printer connected" />
              </div>
              <button className="a3-help">
                <PrinterIcon size={40} state="idle" active />
                <span>
                  <b>Printer not showing?</b>
                  Hold the power button for 3 seconds, keep it within 5 m, and check it has paper.
                </span>
              </button>
            </motion.div>
          )}

          {(phase === 'ready' || phase === 'printing' || phase === 'done') && (
            <motion.div key="go" className={`a3-go p-${phase}`} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="a3-go-printer">
                <PrinterArt model={model} width={300} glow={phase === 'printing' && pct < 20 ? 1 : 0} led={phase === 'printing' ? 'busy' : phase === 'done' ? 'done' : 'idle'} />
                <div className="a3-go-out">
                  <div className="a3-go-paper" style={{ clipPath: phase === 'ready' ? 'inset(0 0 100% 0)' : phase === 'done' ? 'inset(0 0 0 0)' : `inset(0 0 ${100 - pct}% 0)` }}>
                    <A4Page kind="affidavit" width={204} />
                  </div>
                  {phase === 'printing' && <i className="a3-go-head" style={{ top: `${(288 * pct) / 100}px` }} />}
                </div>
              </div>

              <div className="a3-go-chips">
                <span>
                  <PrinterIcon size={24} state={off ? 'off' : phase === 'printing' ? 'printing' : phase === 'done' ? 'done' : 'idle'} /> {off ? 'Disconnected' : `${M.name} connected`}
                </span>
                <span>
                  <BatteryIcon size={24} level={battery} /> {battery}%
                </span>
                <span>Paper in</span>
              </div>

              {phase === 'ready' && (
                <motion.div className="a3-ready-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <div className="a3-opts">
                    <div className="a3-opt">
                      <span>Copies</span>
                      <div className="a3-step">
                        <button onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer copies">
                          −
                        </button>
                        <motion.b key={copies} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                          {copies}
                        </motion.b>
                        <button onClick={() => setCopies((c) => Math.min(9, c + 1))} aria-label="More copies">
                          +
                        </button>
                      </div>
                    </div>
                    <div className="a3-opt">
                      <span>Darkness</span>
                      <div className="a3-seg">
                        {(['Light', 'Normal', 'Dark'] as const).map((x) => (
                          <button key={x} className={dark === x ? 'on' : ''} onClick={() => setDark(x)}>
                            {dark === x && <motion.i layoutId="a3-dark" />}
                            <span>{x}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="a3-opt">
                      <span>Paper</span>
                      <div className="a3-seg">
                        {(
                          [
                            ['thermal', 'Thermal'],
                            ['long', 'Long-life'],
                          ] as const
                        ).map(([k, l]) => (
                          <button key={k} className={paper === k ? 'on' : ''} onClick={() => setPaper(k)}>
                            {paper === k && <motion.i layoutId="a3-paper" />}
                            <span>{l}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="a3-flick-zone">
                    <FlickSheet onFlick={start} />
                    <div className="a3-flick-help">
                      <motion.span animate={{ y: [4, -6, 4] }} transition={{ duration: 1.3, repeat: Infinity }} className="a3-flick-arrow">
                        ↑
                      </motion.span>
                      <b>Flick the page up</b>
                      <small>into the printer, or</small>
                      <motion.button className="a3-btn primary sm" whileTap={{ scale: 0.95 }} onClick={start}>
                        Print {copies > 1 ? `${copies} copies` : 'now'}
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              )}

              {phase === 'printing' && (
                <motion.div className="a3-status-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="a3-status-row">
                    <b>Printing… {Math.round(pct)}%</b>
                    <span>about {left} s left</span>
                  </div>
                  <div className="a3-meter">
                    <motion.i style={{ width: `${pct}%` }} />
                  </div>
                  <small>Keep the printer flat. The page feeds out of the front.</small>
                  <button className="a3-link danger" onClick={() => setPhase('ready')}>
                    Cancel
                  </button>
                </motion.div>
              )}

              {phase === 'done' && (
                <motion.div className="a3-status-card done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="a3-done-row">
                    <PrinterIcon size={48} state="done" />
                    <span>
                      <b>Printed on {M.name} at 10:43</b>
                      <small>
                        {copies} {copies > 1 ? 'copies' : 'copy'} · {dark.toLowerCase()} · {paper === 'long' ? 'long-life paper' : 'thermal paper'}
                      </small>
                    </span>
                  </div>
                  {paper === 'thermal' && (
                    <button className="a3-tip" onClick={() => nav('me')}>
                      <ShopIcon size={34} active />
                      <span>
                        Thermal prints fade over the years. For an affidavit that must last, use <b>Seznik long-life paper</b>.
                      </span>
                    </button>
                  )}
                  <div className="a3-done-btns">
                    <motion.button className="a3-btn ghost" whileTap={{ scale: 0.95 }} onClick={start}>
                      Print again
                    </motion.button>
                    <motion.button className="a3-btn primary" whileTap={{ scale: 0.95 }} onClick={() => nav('home')}>
                      Back to my stack
                    </motion.button>
                  </div>
                  <button
                    className="a3-link"
                    onClick={() => {
                      setOff(true);
                      sessionStorage.removeItem(KEY);
                      window.setTimeout(() => setPhase('pick'), 900);
                    }}
                  >
                    Disconnect {M.name}
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <DeskBar page="print" nav={nav} />
    </div>
  );
}
