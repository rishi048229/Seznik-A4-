/** Small looping motion graphics for the three steps: connect, pick a page, print. */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import { DocPage, type DocKind } from './DocArt';

const CONNECT_STATES = ['Searching…', 'Found Seznik_A4Lite', 'Connected'] as const;

export function ConnectScene() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(reduce ? 2 : 0);
  useEffect(() => {
    if (reduce) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % 3), step === 2 ? 2600 : 1400);
    return () => window.clearTimeout(t);
  }, [step, reduce]);
  const connected = step === 2;

  return (
    <div className="step-scene connect-scene">
      <svg viewBox="0 0 400 260" role="img" aria-label="A phone connecting to a Seznik printer over Bluetooth">
        {/* phone */}
        <g transform="translate(36 40)">
          <rect width="96" height="180" rx="18" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="3" />
          <rect x="34" y="10" width="28" height="5" rx="2.5" fill="var(--border-strong)" />
          {[0, 1, 2].map((i) => (
            <motion.rect
              key={i}
              x="14"
              y={36 + i * 30}
              width="68"
              height="22"
              rx="7"
              fill={connected && i === 0 ? 'var(--green)' : 'var(--surface-2)'}
              stroke="var(--border)"
              animate={{ opacity: step >= i || connected ? 1 : 0.35 }}
            />
          ))}
          <text x="48" y="160" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-2)" fontFamily="Switzer, sans-serif">
            Connect
          </text>
        </g>
        {/* printer */}
        <g transform="translate(250 150)">
          <rect width="124" height="40" rx="13" fill="#1d2622" />
          <rect width="124" height="11" rx="5.5" fill="#4a5550" />
          <rect x="18" y="2" width="88" height="5" rx="2.5" fill="#0a0f0c" />
          <rect y="31" width="124" height="3" fill="var(--green)" />
          <motion.circle cx="108" cy="22" r="4" fill={connected ? '#00e066' : '#ffb07a'} animate={reduce ? undefined : { opacity: [1, 0.3, 1] }} transition={{ duration: connected ? 2 : 0.6, repeat: Infinity }} />
        </g>
        {/* link */}
        <motion.path
          d="M132 120 C 190 70, 240 90, 300 150"
          fill="none"
          stroke="var(--green)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={connected ? '0' : '2 12'}
          initial={false}
          animate={{ pathLength: step === 0 ? 0.35 : 1, opacity: step === 0 ? 0.4 : 1 }}
          transition={{ duration: 0.8 }}
        />
        {/* bluetooth pulse */}
        <g transform="translate(212 92)">
          {!reduce
            ? [0, 1, 2].map((i) => (
                <motion.circle
                  key={i}
                  r="22"
                  fill="none"
                  stroke="var(--green)"
                  strokeWidth="2"
                  initial={{ scale: 0.6, opacity: 0.7 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  transition={{ duration: 2.1, repeat: Infinity, delay: i * 0.7, ease: 'easeOut' }}
                />
              ))
            : null}
          <circle r="22" fill="var(--green)" />
          <path d="M-6 -8 L6 4 L0 10 L0 -10 L6 -4 L-6 8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
      <div className="step-status">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={step} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.2 }} className={connected ? 'ok' : ''}>
            {connected ? '✓ ' : ''}
            {CONNECT_STATES[step]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

const FAN: DocKind[] = ['agreement', 'resume', 'invoice', 'worksheet', 'stencil'];

export function PickScene() {
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState(2);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setPicked((p) => (p + 1) % FAN.length), 1800);
    return () => window.clearInterval(t);
  }, [reduce]);
  return (
    <div className="step-scene pick-scene" aria-label="Choosing a page to print" role="img">
      {FAN.map((kind, i) => {
        const offset = i - (FAN.length - 1) / 2;
        const isPicked = i === picked;
        return (
          <motion.div
            key={kind}
            className="pick-card"
            initial={false}
            animate={{
              x: offset * 58,
              y: isPicked ? -26 : Math.abs(offset) * 10,
              rotate: offset * 7,
              scale: isPicked ? 1.08 : 0.94,
              zIndex: isPicked ? 10 : 5 - Math.abs(offset),
            }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
            <DocPage kind={kind} />
            {isPicked ? <motion.span layoutId="pick-ring" className="pick-ring" /> : null}
          </motion.div>
        );
      })}
    </div>
  );
}
