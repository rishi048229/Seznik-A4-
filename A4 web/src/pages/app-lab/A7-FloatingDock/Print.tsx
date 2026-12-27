import { AnimatePresence, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { AFF_SAMPLE, AffidavitPage, Sheet } from './docs';
import { BatteryG, L, Line, NEON, PrinterG, RollG, type PrinterState } from './glyphs';

type Phase = 'setup' | 'printing' | 'done';
type Which = 'lite' | 'hd';
const PAGE_W = 184;

/** Line drawing of the printer, front view with the paper slot on top. The slot and power light glow while it works. */
function PrinterArt({ working, done, which }: { working: boolean; done: boolean; which: Which }) {
  return (
    <svg className="a7-art" viewBox="0 0 300 104" width="300" height="104" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="miter" aria-hidden="true">
      <path d="M8 26 L30 6 H270 L292 26" />
      <path d="M8 26 H292 V92 H8 Z" />
      <path d="M8 92 L14 100 H286 L292 92" opacity="0.5" />
      <motion.path d="M50 17 H250" stroke={NEON} strokeWidth="3" animate={working ? { opacity: [0.4, 1, 0.4] } : { opacity: done ? 1 : 0.35 }} transition={working ? { duration: 0.6, repeat: Infinity } : { duration: 0.3 }} style={{ filter: 'drop-shadow(0 0 4px #3ee08a)' }} />
      <motion.circle cx="40" cy="58" r="8" stroke={NEON} animate={working ? { opacity: [1, 0.3, 1] } : { opacity: 1 }} transition={working ? { duration: 0.9, repeat: Infinity } : undefined} style={{ filter: 'drop-shadow(0 0 5px #3ee08a)' }} />
      <path d="M70 76 H230" opacity="0.35" />
      <text x="262" y="50" textAnchor="end" fill="currentColor" stroke="none" fontSize="11" fontWeight="700" letterSpacing="3" fontFamily="Switzer, system-ui, sans-serif" opacity="0.7">
        SEZNIK
      </text>
      <text x="262" y="64" textAnchor="end" fill="currentColor" stroke="none" fontSize="8" letterSpacing="2" fontFamily="Switzer, system-ui, sans-serif" opacity="0.45">
        {which === 'lite' ? 'A4 LITE' : 'A4 HD'}
      </text>
    </svg>
  );
}

export function Print({ onNavigate, onPrinter }: { onNavigate: (p: AppPage) => void; onPrinter: (s: PrinterState) => void }) {
  const [phase, setPhase] = useState<Phase>('setup');
  const [which, setWhich] = useState<Which>('lite');
  const [hd, setHd] = useState<'off' | 'connecting' | 'ready'>('off');
  const [copies, setCopies] = useState(1);
  const [dark, setDark] = useState(2);
  const [life, setLife] = useState(false);
  const prog = useMotionValue(1);
  const y = useTransform(prog, [0, 1], ['100%', '0%']);
  const pct = useTransform(prog, (p) => String(Math.round(p * 100)).padStart(2, '0'));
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

  const connect = () => {
    if (hd === 'ready') {
      setWhich('hd');
      return;
    }
    if (hd === 'connecting') return;
    setHd('connecting');
    tmr.current = window.setTimeout(() => {
      setHd('ready');
      setWhich('hd');
    }, 1600);
  };
  const start = () => {
    prog.set(0);
    setPhase('printing');
    onPrinter('printing');
    ctl.current?.stop();
    ctl.current = animate(prog, 1, {
      duration: 5 * copies,
      ease: 'linear',
      onComplete: () => {
        setPhase('done');
        onPrinter('done');
      },
    });
  };
  const stop = () => {
    ctl.current?.stop();
    prog.set(1);
    setPhase('setup');
    onPrinter('ready');
  };

  const name = which === 'lite' ? 'A4 Lite' : 'A4 HD';
  const hdState: PrinterState = hd === 'ready' ? 'ready' : hd === 'connecting' ? 'connecting' : 'off';

  return (
    <div className="a7-print">
      <div className="a7-float-top">
        <motion.button className="a7-iconbtn" whileTap={{ scale: 0.88 }} onClick={() => (phase === 'printing' ? stop() : onNavigate('tool'))} aria-label="Back">
          <Line d={L.back} size={20} />
        </motion.button>
        <span className="a7-tool-t">{phase === 'setup' ? 'Print' : phase === 'printing' ? `Printing on ${name}` : 'Printed'}</span>
        <span className="a7-iconbtn ghost" aria-hidden="true" />
      </div>

      <div className={`a7-pick${phase !== 'setup' ? ' locked' : ''}`}>
        <motion.button className={`a7-pchip${which === 'lite' ? ' on' : ''}`} whileTap={{ scale: 0.94 }} onClick={() => phase === 'setup' && setWhich('lite')}>
          <PrinterG size={18} state={which === 'lite' && phase !== 'setup' ? (phase === 'printing' ? 'printing' : 'done') : 'ready'} />
          A4 Lite
          <BatteryG size={18} level={82} />
          <em>82%</em>
        </motion.button>
        <motion.button className={`a7-pchip${which === 'hd' ? ' on' : ''}`} whileTap={{ scale: 0.94 }} onClick={() => phase === 'setup' && connect()}>
          <PrinterG size={18} state={which === 'hd' && phase !== 'setup' ? (phase === 'printing' ? 'printing' : 'done') : hdState} />
          A4 HD
          {hd === 'ready' ? (
            <>
              <BatteryG size={18} level={64} />
              <em>64%</em>
            </>
          ) : (
            <em className="a7-mut">{hd === 'connecting' ? 'Connecting…' : 'Connect'}</em>
          )}
        </motion.button>
      </div>

      <div className="a7-stage">
        <div className="a7-feed" style={{ width: PAGE_W + 8, height: Math.round(PAGE_W * 1.414) + 6 }}>
          <motion.div className="a7-feed-out" style={{ y }}>
            <motion.div className={`a7-feed-pg ${phase}`} animate={phase === 'done' ? { rotate: -2, x: -4 } : { rotate: 0, x: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}>
              <Sheet width={PAGE_W}>
                <AffidavitPage v={AFF_SAMPLE} />
              </Sheet>
              {phase === 'setup' ? <span className="a7-preview-tag">Preview · 1 page</span> : null}
            </motion.div>
          </motion.div>
        </div>
        <PrinterArt working={phase === 'printing'} done={phase === 'done'} which={which} />
        <AnimatePresence>
          {phase === 'done' ? (
            <motion.div className="a7-done" initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }}>
              <Line d={L.check} size={30} w={2.6} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {phase === 'setup' ? (
          <motion.div key="s" className="a7-panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
            <div className="a7-opts">
              <div className="a7-opt">
                <small>Copies</small>
                <div className="a7-step">
                  <button onClick={() => setCopies((c) => Math.max(1, c - 1))} aria-label="Fewer"><Line d={L.minus} size={14} /></button>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.b key={copies} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }}>{copies}</motion.b>
                  </AnimatePresence>
                  <button onClick={() => setCopies((c) => Math.min(9, c + 1))} aria-label="More"><Line d={L.plus} size={14} /></button>
                </div>
              </div>
              <button className="a7-opt" onClick={() => setDark((d) => (d % 3) + 1)}>
                <small>Darkness</small>
                <span className="a7-bars">
                  {[1, 2, 3].map((i) => (
                    <motion.i key={i} animate={{ opacity: i <= dark ? 1 : 0.18, scaleY: i <= dark ? 1 : 0.6 }} style={{ height: 6 + i * 5 }} />
                  ))}
                  <b>{['Light', 'Normal', 'Dark'][dark - 1]}</b>
                </span>
              </button>
              <button className={`a7-opt${life ? ' on' : ''}`} onClick={() => setLife((l) => !l)}>
                <small>Paper</small>
                <span className="a7-life">
                  <RollG size={18} glow={life} />
                  <b>{life ? 'Long-life' : 'Thermal'}</b>
                </span>
              </button>
            </div>
            <p className="a7-fade">{life ? 'Long-life paper keeps the affidavit readable for years.' : 'Thermal paper fades over time. Use long-life for pages that must last.'}</p>
            <motion.button className="a7-printbtn wide" whileTap={{ scale: 0.96 }} onClick={start}>
              <PrinterG size={22} state="ready" glow />
              Print {copies > 1 ? `${copies} copies` : '1 page'} on {name}
            </motion.button>
          </motion.div>
        ) : phase === 'printing' ? (
          <motion.div key="p" className="a7-panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
            <div className="a7-run">
              <motion.b className="a7-pct">{pct}</motion.b>
              <span>
                <b>Paper is feeding out</b>
                <small>Sent over Bluetooth · keep the slot clear</small>
              </span>
            </div>
            <div className="a7-track">
              <motion.span style={{ scaleX: bar }} />
            </div>
            <button className="a7-ghost" onClick={stop}>Stop</button>
          </motion.div>
        ) : (
          <motion.div key="d" className="a7-panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
            <div className="a7-run">
              <b className="a7-pct ok">OK</b>
              <span>
                <b>Printed · tear it off gently</b>
                <small>{copies > 1 ? `${copies} copies` : '1 page'} · {name} · 14 s · battery 81%</small>
              </span>
            </div>
            <div className="a7-two">
              <motion.button className="a7-ghost" whileTap={{ scale: 0.95 }} onClick={start}>Print again</motion.button>
              <motion.button className="a7-printbtn" whileTap={{ scale: 0.95 }} onClick={() => { onPrinter('ready'); onNavigate('home'); }}>Done</motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
