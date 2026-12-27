import { AnimatePresence, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { AFF_SAMPLE, AffidavitPage, MiniDoc, Sheet } from './docs';
import { BatteryIcon, G, Glyph, PrinterIcon, ShopIcon, type PrinterState } from './icons';

type Phase = 'setup' | 'printing' | 'done';
type Which = 'lite' | 'hd';
type Dark = 'Light' | 'Normal' | 'Dark';

const PRINTERS: Record<Which, { name: string; img: string; slotTop: number; slotL: number; slotR: number; ratio: number }> = {
  lite: { name: 'A4 Lite', img: '/printers/a4-lite.webp', slotTop: 0.79, slotL: 0.146, slotR: 0.856, ratio: 275 / 1200 },
  hd: { name: 'A4 HD', img: '/printers/a4-hd.webp', slotTop: 0.765, slotL: 0.117, slotR: 0.885, ratio: 393 / 1200 },
};

export function Print({ onNavigate, onPrinter }: { onNavigate: (p: AppPage) => void; onPrinter: (s: PrinterState) => void }) {
  const [phase, setPhase] = useState<Phase>('setup');
  const [which, setWhich] = useState<Which>('lite');
  const [hd, setHd] = useState<'off' | 'connecting' | 'ready'>('off');
  const [copies, setCopies] = useState(1);
  const [dark, setDark] = useState<Dark>('Normal');
  const [longLife, setLongLife] = useState(false);
  const prog = useMotionValue(0);
  const paperY = useTransform(prog, [0, 1], ['-100%', '0%']);
  const pct = useTransform(prog, (p) => `${Math.round(p * 100)}%`);
  const bar = useTransform(prog, [0, 1], [0, 1]);
  const ctl = useRef<AnimationPlaybackControls | null>(null);
  const tmr = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      ctl.current?.stop();
      window.clearTimeout(tmr.current);
    },
    [],
  );

  const connectHd = () => {
    if (hd !== 'off') {
      setWhich('hd');
      return;
    }
    setHd('connecting');
    tmr.current = window.setTimeout(() => {
      setHd('ready');
      setWhich('hd');
    }, 1700);
  };

  const start = () => {
    prog.set(0);
    setPhase('printing');
    onPrinter('printing');
    ctl.current?.stop();
    ctl.current = animate(prog, 1, {
      duration: 5.2 * copies,
      ease: 'linear',
      onComplete: () => {
        setPhase('done');
        onPrinter('done');
      },
    });
  };
  const cancel = () => {
    ctl.current?.stop();
    setPhase('setup');
    onPrinter('ready');
  };

  const P = PRINTERS[which];
  const stageW = phase === 'done' ? 262 : 300;
  const slotW = (P.slotR - P.slotL) * stageW;
  const pageW = Math.round(slotW - 12);

  return (
    <div className="a2-print">
      <header className="a2-bar">
        <motion.button className="a2-round" whileTap={{ scale: 0.88 }} onClick={() => (phase === 'setup' ? onNavigate('tool') : cancel())} aria-label="Back">
          <Glyph d={G.back} size={20} />
        </motion.button>
        <div className="a2-bar-t">
          <b>{phase === 'setup' ? 'Print' : phase === 'printing' ? `Printing on ${P.name}` : 'Printed'}</b>
          <small>Address proof affidavit · 1 page</small>
        </div>
        <span className="a2-stamp-state">
          <PrinterIcon size={30} state={phase === 'printing' ? 'printing' : phase === 'done' ? 'done' : 'ready'} />
        </span>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {phase === 'setup' ? (
          <motion.div key="setup" className="a2-print-setup" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <div className="a2-docrow">
              <MiniDoc kind="affidavit" width={46} />
              <span>
                <b>Address proof affidavit</b>
                <small>1 page · A4 · black only</small>
              </span>
              <button onClick={() => onNavigate('tool')}>Edit</button>
            </div>

            <h3 className="a2-h3">Choose a printer</h3>
            <div className="a2-printers">
              {(['lite', 'hd'] as Which[]).map((w) => {
                const on = which === w;
                const state: PrinterState = w === 'lite' ? 'ready' : hd === 'ready' ? 'ready' : hd === 'connecting' ? 'connecting' : 'off';
                return (
                  <motion.button key={w} className={`a2-printer ${w}${on ? ' on' : ''}`} whileTap={{ scale: 0.96 }} onClick={() => (w === 'lite' ? setWhich('lite') : connectHd())}>
                    <span className="a2-printer-img">
                      <img src={PRINTERS[w].img} alt="" />
                    </span>
                    <b>{PRINTERS[w].name}</b>
                    <span className="a2-printer-st">
                      <PrinterIcon size={22} state={state} />
                      {state === 'ready' ? (
                        <>
                          Ready <BatteryIcon size={20} level={w === 'lite' ? 82 : 64} /> {w === 'lite' ? '82%' : '64%'}
                        </>
                      ) : state === 'connecting' ? (
                        'Connecting…'
                      ) : (
                        'Tap to connect'
                      )}
                    </span>
                    {on ? (
                      <motion.span layoutId="a2-printer-on" className="a2-printer-ring">
                        <Glyph d={G.check} size={12} stroke="#fff" width={3.4} />
                      </motion.span>
                    ) : null}
                  </motion.button>
                );
              })}
            </div>

            <div className="a2-opts">
              <div className="a2-opt">
                <span>Copies</span>
                <div className="a2-stepper">
                  <motion.button whileTap={{ scale: 0.85 }} onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer">
                    <Glyph d={G.minus} size={16} />
                  </motion.button>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.b key={copies} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}>
                      {copies}
                    </motion.b>
                  </AnimatePresence>
                  <motion.button whileTap={{ scale: 0.85 }} onClick={() => setCopies((c) => Math.min(9, c + 1))} aria-label="More">
                    <Glyph d={G.plus} size={16} />
                  </motion.button>
                </div>
              </div>
              <div className="a2-opt">
                <span>Darkness</span>
                <div className="a2-seg a2-seg-sm">
                  {(['Light', 'Normal', 'Dark'] as Dark[]).map((d) => (
                    <button key={d} className={dark === d ? 'on' : ''} onClick={() => setDark(d)}>
                      {dark === d ? <motion.span layoutId="a2-dark" className="a2-seg-bg" /> : null}
                      <span className={`a2-ink ${d}`}>Aa</span>
                    </button>
                  ))}
                </div>
              </div>
              <button className={`a2-opt a2-life${longLife ? ' on' : ''}`} onClick={() => setLongLife((l) => !l)}>
                <span className="a2-life-t">
                  <span>Long-life paper</span>
                  <small>{longLife ? 'Stays readable for years. Good for affidavits.' : 'Normal thermal paper fades over time.'}</small>
                </span>
                <span className={`a2-switch${longLife ? ' on' : ''}`}>
                  <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} />
                </span>
              </button>
            </div>

            <motion.button className="a2-primary big" whileTap={{ scale: 0.97 }} onClick={start}>
              <PrinterIcon size={28} state="ready" />
              Print {copies > 1 ? `${copies} copies` : '1 page'} on {P.name}
            </motion.button>
          </motion.div>
        ) : (
          <motion.div key="run" className="a2-print-run" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="a2-stage" style={{ width: stageW, height: Math.round(P.slotTop * stageW * P.ratio + pageW * 1.414 + 14) }}>
              <img src={P.img} alt={P.name} style={{ width: stageW }} className="a2-stage-img" />
              <div className="a2-feed" style={{ top: Math.round(P.slotTop * stageW * P.ratio), left: Math.round(P.slotL * stageW + 6), width: pageW, height: Math.round(pageW * 1.414) + 2 }}>
                <motion.div style={{ y: paperY }} className="a2-feed-page">
                  <Sheet width={pageW}>
                    <AffidavitPage v={AFF_SAMPLE} />
                  </Sheet>
                </motion.div>
              </div>
              <div className="a2-slot-shade" style={{ top: Math.round(P.slotTop * stageW * P.ratio) - 1, left: Math.round(P.slotL * stageW), width: slotW }} />
              <AnimatePresence>
                {phase === 'done' ? (
                  <motion.div className="a2-done-badge" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 15 }}>
                    <Glyph d={G.check} size={34} stroke="#fff" width={3.2} />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div className="a2-run-info">
              {phase === 'printing' ? (
                <>
                  <div className="a2-run-row">
                    <b>Printing…</b>
                    <motion.b className="a2-pct">{pct}</motion.b>
                  </div>
                  <div className="a2-progress">
                    <motion.span style={{ scaleX: bar }} />
                  </div>
                  <ul className="a2-run-steps">
                    <li className="ok"><Glyph d={G.check} size={14} stroke="#007a36" width={3} /> Sent to {P.name} over Bluetooth</li>
                    <li className="now"><span className="a2-spin" /> Paper is feeding out. Keep the front clear.</li>
                  </ul>
                  <button className="a2-ghost wide" onClick={cancel}>Stop printing</button>
                </>
              ) : (
                <>
                  <motion.h2 initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>Printed</motion.h2>
                  <p className="a2-run-meta">{copies > 1 ? `${copies} copies` : '1 page'} on {P.name} · 14 seconds · battery 81%</p>
                  <div className="a2-tip">
                    <ShopIcon size={30} />
                    <span>
                      Tear the page off gently. For an affidavit that must last years, print it on <b>Seznik long-life paper</b>.
                    </span>
                  </div>
                  <div className="a2-done-row">
                    <motion.button className="a2-ghost" whileTap={{ scale: 0.95 }} onClick={start}>Print again</motion.button>
                    <motion.button className="a2-primary" whileTap={{ scale: 0.95 }} onClick={() => { onPrinter('ready'); onNavigate('home'); }}>
                      Done
                    </motion.button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
