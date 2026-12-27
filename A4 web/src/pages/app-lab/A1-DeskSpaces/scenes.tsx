/** Animated header scene for each desk (160 x 140). Loops are transform/opacity only. */
import { motion } from 'motion/react';
import type { ReactElement } from 'react';

import type { DeskId } from './data';

const loop = (duration: number, delay = 0) => ({ duration, repeat: Infinity, ease: 'easeInOut' as const, delay });
const box = { transformBox: 'fill-box', transformOrigin: 'center' } as const;

function Office() {
  return (
    <svg viewBox="0 0 160 140" className="a1-scene-svg" aria-hidden>
      {/* visiting card */}
      <motion.g style={{ transformBox: 'view-box', transformOrigin: '30px 100px' }} animate={{ rotate: [-14, -6, -14] }} transition={loop(3)}>
        <rect x="6" y="78" width="54" height="32" rx="5" fill="#fff" />
        <rect x="12" y="85" width="12" height="12" rx="3" fill="#9cc8f2" />
        <rect x="28" y="86" width="26" height="4" rx="2" fill="#1d5d94" />
        <rect x="28" y="93" width="18" height="3" rx="1.5" fill="#9cc8f2" />
        <rect x="12" y="101" width="40" height="3" rx="1.5" fill="#cfe6fb" />
      </motion.g>
      {/* receipt feeding up out of the printer */}
      <clipPath id="a1-off-clip">
        <rect x="60" y="0" width="90" height="92" />
      </clipPath>
      <g clipPath="url(#a1-off-clip)">
        <motion.g animate={{ y: [56, 0, 0, 56] }} transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.45, 0.85, 1], ease: 'easeInOut' }}>
          <path d="M78 26h56v62H78z" fill="#fff" />
          <path d="M78 26l7-5 7 5 7-5 7 5 7-5 7 5 7-5 7 5" fill="#fff" />
          <text x="106" y="40" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1d5d94">RENT RECEIPT</text>
          <rect x="86" y="47" width="40" height="3" rx="1.5" fill="#9cc8f2" />
          <rect x="86" y="54" width="30" height="3" rx="1.5" fill="#9cc8f2" />
          <text x="86" y="72" fontSize="12" fontWeight="800" fill="#141b18">₹ 12,500</text>
          <rect x="112" y="76" width="16" height="9" rx="2" fill="none" stroke="#1d5d94" strokeWidth="1.5" strokeDasharray="2 2" />
        </motion.g>
      </g>
      <rect x="66" y="88" width="80" height="34" rx="10" fill="#1d5d94" />
      <rect x="74" y="88" width="64" height="5" rx="2.5" fill="#0f3b63" />
      <motion.circle cx="134" cy="106" r="3.5" fill="#00e070" animate={{ opacity: [1, 0.3, 1] }} transition={loop(1.2)} />
      {/* coin */}
      <motion.g animate={{ y: [0, -16, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: [0.3, 0, 0.7, 1] }}>
        <circle cx="44" cy="52" r="13" fill="#ffd772" />
        <circle cx="44" cy="52" r="9.5" fill="none" stroke="#8a5a00" strokeWidth="1.5" />
        <text x="44" y="57" textAnchor="middle" fontSize="13" fontWeight="800" fill="#8a5a00">₹</text>
      </motion.g>
    </svg>
  );
}

function Legal() {
  return (
    <svg viewBox="0 0 160 140" className="a1-scene-svg" aria-hidden>
      {/* stamp paper */}
      <g transform="rotate(-4 80 92)">
        <rect x="26" y="56" width="112" height="76" rx="5" fill="#fff" />
        <rect x="32" y="62" width="100" height="18" rx="3" fill="none" stroke="#c9bbff" strokeWidth="1.5" strokeDasharray="3 2" />
        <text x="82" y="74" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#5b3fb3" letterSpacing="0.5">INDIA NON JUDICIAL</text>
        <rect x="36" y="88" width="60" height="3" rx="1.5" fill="#d9d0ff" />
        <rect x="36" y="95" width="78" height="3" rx="1.5" fill="#d9d0ff" />
        <rect x="36" y="102" width="50" height="3" rx="1.5" fill="#d9d0ff" />
        <motion.path
          d="M38 120c6-8 9 4 14-2s6-6 9 0 6 2 9-3"
          fill="none"
          stroke="#141b18"
          strokeWidth="2"
          strokeLinecap="round"
          animate={{ pathLength: [0, 1, 1, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.4, 0.9, 1] }}
        />
        {/* impression */}
        <motion.g style={box} animate={{ scale: [0, 0, 1.25, 1, 1], opacity: [0, 0, 1, 1, 0] }} transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.32, 0.38, 0.45, 1] }}>
          <circle cx="114" cy="113" r="14" fill="none" stroke="#6d4fd6" strokeWidth="2.5" />
          <circle cx="114" cy="113" r="9.5" fill="none" stroke="#6d4fd6" strokeWidth="1.2" />
          <text x="114" y="116" textAnchor="middle" fontSize="7" fontWeight="900" fill="#6d4fd6">SEAL</text>
        </motion.g>
      </g>
      {/* rubber stamp */}
      <motion.g animate={{ y: [0, 0, 34, 0, 0], rotate: [0, -6, 0, 4, 0] }} transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.2, 0.34, 0.5, 1], ease: 'easeInOut' }} style={{ transformBox: 'view-box', transformOrigin: '114px 40px' }}>
        <rect x="106" y="4" width="16" height="24" rx="8" fill="#5b3fb3" />
        <rect x="110" y="26" width="8" height="8" fill="#3d2a80" />
        <rect x="96" y="33" width="36" height="12" rx="4" fill="#5b3fb3" />
        <rect x="99" y="45" width="30" height="4" rx="1" fill="#6d4fd6" />
      </motion.g>
    </svg>
  );
}

function Study() {
  return (
    <svg viewBox="0 0 160 140" className="a1-scene-svg" aria-hidden>
      <g transform="rotate(3 80 80)">
        <rect x="24" y="30" width="100" height="104" rx="6" fill="#fff" />
        <rect x="24" y="30" width="12" height="104" rx="6" fill="#ffd772" />
        {[54, 68, 82, 96, 110].map((y, i) => (
          <motion.rect
            key={y}
            x="44"
            y={y}
            width={i === 4 ? 44 : 70}
            height="3.5"
            rx="1.75"
            fill="#8a5a00"
            opacity={0.75}
            style={{ transformBox: 'view-box', transformOrigin: `44px ${y}px` }}
            animate={{ scaleX: [0, 1, 1, 0] }}
            transition={{ duration: 5, repeat: Infinity, times: [i * 0.12, i * 0.12 + 0.12, 0.92, 1], ease: 'easeOut' }}
          />
        ))}
        <text x="44" y="46" fontSize="9" fontWeight="800" fill="#141b18">Chapter 4 · Fractions</text>
      </g>
      {/* pencil */}
      <motion.g
        animate={{ x: [0, 60, 0, 60, 0, 60, 0], y: [20, 20, 34, 34, 48, 48, 20] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <g transform="translate(46 30) rotate(-40)">
          <rect x="0" y="0" width="9" height="44" rx="2" fill="#ffb020" />
          <rect x="0" y="0" width="9" height="7" rx="2" fill="#ff8a7a" />
          <path d="M0 44l4.5 10 4.5-10z" fill="#f3d9a6" />
          <path d="M3 50.5l1.5 3.5 1.5-3.5z" fill="#141b18" />
        </g>
      </motion.g>
      {/* clock */}
      <circle cx="134" cy="30" r="20" fill="#fff" stroke="#8a5a00" strokeWidth="3" />
      <motion.rect x="133" y="16" width="2.5" height="15" rx="1.25" fill="#141b18" style={{ transformBox: 'view-box', transformOrigin: '134.25px 30px' }} animate={{ rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }} />
      <rect x="133" y="29" width="10" height="2.5" rx="1.25" fill="#8a5a00" />
    </svg>
  );
}

function Kids() {
  const A = 'M50 122L80 30l30 92M62 88h36';
  return (
    <svg viewBox="0 0 160 140" className="a1-scene-svg" aria-hidden>
      <rect x="22" y="14" width="116" height="122" rx="16" fill="#fff" />
      <path d={A} fill="none" stroke="#ffb7a4" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
      <path d={A} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
      <motion.path
        d={A}
        fill="none"
        stroke="#9a3f24"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ pathLength: [0, 1, 1, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, times: [0, 0.6, 0.9, 1], ease: 'easeInOut' }}
      />
      {[
        [36, 32, 0],
        [126, 44, 0.6],
        [124, 116, 1.2],
      ].map(([x, y, d]) => (
        <motion.path
          key={`${x}`}
          d={`M${x} ${y - 8}l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z`}
          fill="#ffb020"
          style={box}
          animate={{ scale: [0.5, 1.2, 0.5], rotate: [0, 45, 0] }}
          transition={loop(1.8, d)}
        />
      ))}
      <motion.g animate={{ rotate: [-8, 8, -8] }} transition={loop(1.6)} style={{ transformBox: 'view-box', transformOrigin: '20px 120px' }}>
        <rect x="4" y="74" width="12" height="44" rx="3" fill="#7f5af0" transform="rotate(20 10 96)" />
      </motion.g>
    </svg>
  );
}

export const SCENES: Record<DeskId, () => ReactElement> = { office: Office, legal: Legal, study: Study, kids: Kids };
