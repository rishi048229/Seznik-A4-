/**
 * Hero motion graphic for "print from anywhere": a page made in the browser is sent through the
 * Seznik account (cloud) to the phone app, which prints it on the connected A4 printer.
 * Stages loop through a few document kinds while the scene is on screen. Layers drift with the cursor.
 * Reduced motion: one still frame with the page printed.
 */
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react';
import { Check, Cloud, Laptop, Printer, Smartphone } from '~/components/icons/glyph';
import { useEffect, useRef, useState } from 'react';

import { PrinterPhoto } from '~/components/PrinterPhoto';
import { DOC_TITLES, DocPage, type DocKind } from './DocArt';

const DOCS: DocKind[] = ['invoice', 'resume', 'worksheet', 'agreement'];
/** compose → send to cloud → cloud to phone → printing → printed */
const STAGE_MS = [1700, 1100, 1200, 2700, 1700];
const DONE = 4;

function useLayer(mx: MotionValue<number>, my: MotionValue<number>, depth: number) {
  return { x: useTransform(mx, (v) => v * depth), y: useTransform(my, (v) => v * depth) };
}

export function AnywhereScene() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.25 });
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);
  const stage = reduce ? DONE : tick % STAGE_MS.length;
  const round = Math.floor(tick / STAGE_MS.length);
  const kind = DOCS[round % DOCS.length];

  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setTimeout(() => setTick((v) => v + 1), STAGE_MS[stage]);
    return () => window.clearTimeout(t);
  }, [tick, stage, inView, reduce]);

  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);
  const mx = useSpring(mxRaw, { stiffness: 60, damping: 18 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 18 });
  const back = useLayer(mx, my, -10);
  const mid = useLayer(mx, my, 10);
  const front = useLayer(mx, my, 20);

  const label =
    stage === 0 ? `Making a ${DOC_TITLES[kind]} on the website` : stage === 1 ? 'Sending to your phone' : stage === 2 ? 'Phone got the print job' : stage === 3 ? 'Printing on your Seznik' : `Printed · ${DOC_TITLES[kind]}`;

  return (
    <div
      ref={ref}
      className="as-scene"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        mxRaw.set((e.clientX - r.left) / r.width - 0.5);
        myRaw.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        mxRaw.set(0);
        myRaw.set(0);
      }}>
      <motion.div className="as-glow" style={back} aria-hidden />

      {/* Data paths: browser → cloud → phone → printer */}
      <svg className="as-paths" viewBox="0 0 640 600" aria-hidden>
        <Path d="M300 84 C 340 30, 392 20, 440 48" active={stage === 1} done={stage > 1} reduce={!!reduce} />
        <Path d="M526 112 C 516 140, 536 160, 546 178" active={stage === 2} done={stage > 2} reduce={!!reduce} />
        <Path d="M486 344 C 468 330, 452 322, 430 322" active={stage === 3} done={stage > 3} reduce={!!reduce} />
      </svg>

      {/* Browser window: the page is made here */}
      <motion.div className="as-browser" style={mid} aria-hidden>
        <div className="as-bar">
          <i />
          <i />
          <i />
          <span className="as-url">seznik studio</span>
        </div>
        <div className="as-browser-body">
          <div className="as-form">
            {[76, 92, 58, 84].map((w, k) => (
              <span key={k} className="as-field">
                <motion.span
                  key={`${round}-${k}`}
                  className="as-fill"
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${w}%` }}
                  transition={{ duration: 0.45, delay: 0.12 * k, ease: 'easeOut' }}
                />
              </span>
            ))}
            <motion.span
              className={`as-send ${stage === 1 ? 'pressed' : ''}`}
              animate={stage === 1 && !reduce ? { scale: [1, 0.9, 1.05, 1] } : { scale: 1 }}
              transition={{ duration: 0.5 }}>
              <Smartphone size={12} /> Send to phone
            </motion.span>
          </div>
          <div className="as-page">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={kind} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
                <DocPage kind={kind} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Cloud: the Seznik account */}
      <motion.div className={`as-cloud ${stage === 1 || stage === 2 ? 'busy' : ''}`} style={back} aria-hidden>
        <Cloud className="as-cloud-icon" strokeWidth={1.6} />
        <span className="as-cloud-text">Your Seznik account</span>
        <span className="as-cloud-sub">{stage === 1 || stage === 2 ? 'Syncing…' : 'Synced'}</span>
      </motion.div>

      {/* Phone app: receives the job and prints it */}
      <motion.div className="as-phone" style={front} aria-hidden>
        <div className="as-phone-screen">
          <span className="as-notch" />
          <span className="as-app">Seznik A4</span>
          <AnimatePresence mode="wait" initial={false}>
            {stage >= 2 ? (
              <motion.div key="job" className="as-job" initial={{ opacity: 0, y: -14, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}>
                <span className="as-job-k">Print job</span>
                <b>{DOC_TITLES[kind]}</b>
                <span className="as-job-from">from website</span>
              </motion.div>
            ) : (
              <motion.div key="idle" className="as-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Printer size={18} />
                <span>Printer connected</span>
              </motion.div>
            )}
          </AnimatePresence>
          <span className="as-progress">
            <motion.span
              className="as-progress-fill"
              animate={{ width: stage === 3 ? '100%' : stage === DONE ? '100%' : '0%' }}
              transition={{ duration: stage === 3 ? STAGE_MS[3] / 1000 : 0.3, ease: 'linear' }}
            />
          </span>
          <span className={`as-phone-state ${stage === DONE ? 'ok' : ''}`}>
            {stage === DONE ? (
              <>
                <Check size={12} /> Printed
              </>
            ) : stage === 3 ? (
              'Printing…'
            ) : (
              'Waiting for jobs'
            )}
          </span>
        </div>
      </motion.div>

      {/* Printer: the page feeds out of the slot on its front face */}
      <motion.div className="as-printer" style={mid}>
        <PrinterPhoto
          model="a4-lite"
          feedDepth="262%"
          feed={
            <motion.div
              key={`${round}-sheet`}
              className="as-sheet"
              initial={reduce ? false : { y: '-100%' }}
              animate={{ y: stage >= 3 ? '0%' : '-100%' }}
              transition={{ duration: stage === 3 ? STAGE_MS[3] / 1000 - 0.2 : 0, ease: [0.35, 0.05, 0.55, 1] }}>
              <DocPage kind={kind} />
            </motion.div>
          }
        />
      </motion.div>

      <motion.span className="as-chip c1" style={front} animate={reduce ? undefined : { y: [0, -6, 0] }} transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}>
        <Laptop size={14} /> Made on the web
      </motion.span>

      <div className="as-caption" aria-live="polite">
        <span className={`as-dot ${stage < DONE ? 'on' : ''}`} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={`${tick}-${stage}`} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.22 }}>
            {label}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** A dotted route; a bright pulse runs along it while that hop is active. */
function Path({ d, active, done, reduce }: { d: string; active: boolean; done: boolean; reduce: boolean }) {
  return (
    <g>
      <path d={d} className={`as-route ${done || active ? 'lit' : ''}`} />
      {active && !reduce ? (
        <motion.path
          d={d}
          className="as-pulse"
          pathLength={100}
          strokeDasharray="14 100"
          initial={{ strokeDashoffset: 14 }}
          animate={{ strokeDashoffset: -100 }}
          transition={{ duration: 0.9, ease: 'easeInOut', repeat: Infinity }}
        />
      ) : null}
    </g>
  );
}
