/**
 * Icon Toolbox: big icons that act out what each tool does. Every icon replays its little scene when `run`
 * changes (the toolbox spotlight, a press, or the tile becoming active) and rests on the result, so even a
 * still frame explains the tool: the stamp has landed, the pages are merged, the letter is traced.
 *
 * Drawn on a 64 x 64 grid: thick ink outline, white paper, the category's pastel and strong colour.
 */
import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';

export const INK = '#141b18';
const W = '#ffffff';

export type ToolIconName =
  | 'affidavit' | 'merge' | 'split' | 'compress' | 'scan' | 'sign' | 'trace' | 'convert' | 'word2pdf' | 'excel2pdf' | 'ppt2pdf' | 'img2pdf' | 'pdf2word'
  | 'ocr' | 'idphoto' | 'receipt' | 'certificate' | 'worksheet' | 'timetable' | 'colour' | 'labels' | 'rotate' | 'canvas' | 'templates'
  | 'card' | 'police' | 'rti' | 'darken' | 'protect' | 'lined' | 'agreement' | 'noc' | 'editpdf' | 'nup' | 'stencil' | 'register' | 'chart'
  | 'salary' | 'letterhead' | 'planner' | 'sticker' | 'resize';

interface P {
  c: string;
  soft: string;
  uid: string;
}

const t = (duration: number, times: number[], delay = 0) => ({ duration, times, delay, ease: 'easeInOut' as const });
const pop = (delay: number) => ({ type: 'spring' as const, stiffness: 420, damping: 13, delay });

/** A sheet of paper with a folded corner. */
function Sheet({ x, y, w, h, fill = W, lines = 0 }: { x: number; y: number; w: number; h: number; fill?: string; lines?: number }) {
  const f = 6;
  return (
    <g>
      <path d={`M${x} ${y + 2}a2 2 0 0 1 2-2h${w - f - 2}l${f} ${f}v${h - f - 2}a2 2 0 0 1-2 2h-${w - 2}a2 2 0 0 1-2-2z`} fill={fill} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d={`M${x + w - f} ${y}v${f}h${f}`} fill="none" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      {Array.from({ length: lines }, (_, i) => (
        <path key={i} d={`M${x + 5} ${y + 11 + i * 6}h${w - 10 - (i % 2) * 5}`} stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      ))}
    </g>
  );
}

const ICONS: Record<ToolIconName, (p: P) => ReactNode> = {
  /* The stamp lands, the page squashes, a green seal is left behind. */
  affidavit: ({ c, soft }) => (
    <>
      <motion.g initial={{ scaleY: 1 }} animate={{ scaleY: [1, 1, 0.93, 1.02, 1] }} transition={t(1.8, [0, 0.42, 0.47, 0.55, 0.62])} style={{ originY: 1 }}>
        <Sheet x={12} y={16} w={32} h={40} lines={3} />
      </motion.g>
      <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 0, 1.25, 1], opacity: [0, 0, 1, 1] }} transition={t(1.8, [0, 0.44, 0.52, 0.62])}>
        <circle cx="33" cy="45" r="8" fill={soft} stroke={c} strokeWidth="2.6" />
        <path d="M29.4 45.2l2.6 2.6 4.6-5" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
      <motion.g initial={{ y: -14, x: 10, rotate: 14 }} animate={{ y: [-14, -18, 1, 1, -14], x: [10, 0, 0, 0, 10], rotate: [14, 0, 0, 0, 14] }} transition={t(1.8, [0, 0.28, 0.45, 0.6, 1])}>
        <ellipse cx="33" cy="22" rx="5.5" ry="5" fill={c} stroke={INK} strokeWidth="2.4" />
        <rect x="30.5" y="26" width="5" height="7" fill={INK} />
        <rect x="23" y="32" width="20" height="7" rx="2.4" fill={INK} />
        <rect x="24" y="38" width="18" height="2.6" rx="1.2" fill={c} />
      </motion.g>
    </>
  ),
  /* Two pages slide together into one, a tick confirms. */
  merge: ({ c, soft }) => (
    <>
      <motion.g initial={{ x: 0, rotate: -8 }} animate={{ x: [0, 0, 12, 12], rotate: [-8, -8, 0, 0] }} transition={t(1.6, [0, 0.2, 0.62, 1])}>
        <Sheet x={6} y={14} w={24} h={32} fill={soft} lines={3} />
      </motion.g>
      <motion.g initial={{ x: 0, rotate: 8 }} animate={{ x: [0, 0, -12, -12], y: [0, 0, 4, 4], rotate: [8, 8, 0, 0] }} transition={t(1.6, [0, 0.2, 0.62, 1])}>
        <Sheet x={34} y={14} w={24} h={32} lines={3} />
      </motion.g>
      <motion.path d="M28 52h8M32 48v8" stroke={c} strokeWidth="3" strokeLinecap="round" initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0, 0] }} transition={t(1.6, [0, 0.3, 0.5, 1])} />
      <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(1.05)}>
        <circle cx="46" cy="50" r="7.5" fill={c} stroke={INK} strokeWidth="2.2" />
        <path d="M42.6 50l2.4 2.4 4.2-4.6" fill="none" stroke={W} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
    </>
  ),
  /* One page is cut along the dotted line and the halves move apart. */
  split: ({ c, soft }) => (
    <>
      <motion.g initial={{ x: 0, y: 0, rotate: 0 }} animate={{ x: [0, 0, -7], y: [0, 0, -4], rotate: [0, 0, -8] }} transition={t(1.6, [0, 0.45, 0.8])}>
        <path d="M18 14h22l6 6v12H18z" fill={W} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M23 22h14M23 27h10" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      </motion.g>
      <motion.g initial={{ x: 0, y: 0, rotate: 0 }} animate={{ x: [0, 0, 7], y: [0, 0, 5], rotate: [0, 0, 8] }} transition={t(1.6, [0, 0.45, 0.8])}>
        <path d="M18 32h28v18a2 2 0 0 1-2 2H20a2 2 0 0 1-2-2z" fill={soft} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M23 39h16M23 44h12" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      </motion.g>
      <motion.path d="M10 32h44" stroke={c} strokeWidth="2.6" strokeDasharray="3 3" strokeLinecap="round" initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }} transition={t(1.6, [0, 0.4, 0.7])} />
    </>
  ),
  /* The page squeezes smaller, arrows push in, a −70% tag pops. */
  compress: ({ c, soft }) => (
    <>
      <motion.g initial={{ scale: 1 }} animate={{ scale: [1, 1, 0.7, 0.7] }} transition={t(1.6, [0, 0.25, 0.6, 1])}>
        <Sheet x={18} y={12} w={28} h={38} fill={soft} lines={3} />
      </motion.g>
      {[
        [8, 8, 1, 1],
        [56, 8, -1, 1],
        [8, 56, 1, -1],
        [56, 56, -1, -1],
      ].map(([x, y, sx, sy], i) => (
        <motion.path
          key={i}
          d={`M${x} ${y}l${6 * sx} ${6 * sy}M${x + 6 * sx} ${y + 1 * sy}v${5 * sy}h${-5 * sx}`}
          stroke={c}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          initial={{ x: 0, y: 0 }}
          animate={{ x: [0, 0, 4 * sx, 0], y: [0, 0, 4 * sy, 0] }}
          transition={t(1.6, [0, 0.25, 0.55, 0.9])}
        />
      ))}
      <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(1)}>
        <rect x="30" y="44" width="28" height="13" rx="6.5" fill={c} stroke={INK} strokeWidth="2" />
        <text x="44" y="53.6" textAnchor="middle" fontSize="9" fontWeight="800" fill={W} fontFamily="Switzer, Inter, sans-serif">
          −70%
        </text>
      </motion.g>
    </>
  ),
  /* A green light sweeps down the page, then the corners snap tight. */
  scan: ({ c, soft, uid }) => (
    <>
      <Sheet x={16} y={12} w={32} h={40} fill={W} lines={4} />
      <defs>
        <linearGradient id={`beam-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c} stopOpacity="0" />
          <stop offset="1" stopColor={c} stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <motion.g initial={{ y: 0, opacity: 0 }} animate={{ y: [0, 36, 0], opacity: [1, 1, 0] }} transition={t(1.7, [0, 0.55, 0.85])}>
        <rect x="11" y="4" width="42" height="10" fill={`url(#beam-${uid})`} />
        <rect x="10" y="13" width="44" height="3" rx="1.5" fill={c} />
      </motion.g>
      <motion.g initial={{ scale: 1.25, opacity: 0.4 }} animate={{ scale: [1.25, 1.25, 1], opacity: [0.4, 0.4, 1] }} transition={t(1.7, [0, 0.8, 1])} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
        <path d="M10 18v-6a2 2 0 0 1 2-2h6M46 10h6a2 2 0 0 1 2 2v6M54 46v6a2 2 0 0 1-2 2h-6M18 54h-6a2 2 0 0 1-2-2v-6" />
      </motion.g>
      <circle cx="54" cy="10" r="0" fill={soft} />
    </>
  ),
  /* A pen writes a signature on the line. */
  sign: ({ c }) => (
    <>
      <path d="M8 50h48" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M10 54l3-3M10 51l3 3" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <motion.path
        d="M14 44c3-10 7-16 9-12s-5 14-1 13 5-12 9-11-1 9 2 9 4-6 7-6 2 5 5 5 4-3 6-4"
        fill="none"
        stroke={c}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.3, ease: 'easeInOut', delay: 0.15 }}
      />
      <motion.g initial={{ x: 0, y: 0 }} animate={{ x: [0, 8, 16, 24, 32, 38], y: [0, -8, 2, -4, 0, -2] }} transition={{ duration: 1.3, ease: 'easeInOut', delay: 0.15 }}>
        <g transform="translate(14 44) rotate(-40)">
          <rect x="-3" y="-26" width="6" height="22" rx="2" fill={c} stroke={INK} strokeWidth="2.2" />
          <path d="M-3 -4l3 5 3-5z" fill={INK} />
        </g>
      </motion.g>
    </>
  ),
  /* The letter A traces itself over the dotted guide, then a star pops. */
  trace: ({ c, soft }) => (
    <>
      <rect x="8" y="8" width="48" height="48" rx="10" fill={soft} stroke={INK} strokeWidth="2.6" />
      <path d="M20 48L32 16l12 32M24 38h16" fill="none" stroke={INK} strokeWidth="2.4" strokeDasharray="2.5 3.5" strokeLinecap="round" opacity="0.4" />
      <motion.path d="M20 48L32 16l12 32M24 38h16" fill="none" stroke={c} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
      <motion.path d="M50 6l2 4.4 4.6.6-3.4 3.2.9 4.6L50 16.6 45.9 18.8l.9-4.6-3.4-3.2 4.6-.6z" fill="#ffc83d" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={pop(1.35)} />
    </>
  ),
  /* A Word file flips over and comes back a PDF. */
  convert: (p) => <Convert {...p} from="DOC" fromColor="#2f6fd0" />,
  word2pdf: (p) => <Convert {...p} from="DOC" fromColor="#2f6fd0" />,
  excel2pdf: (p) => <Convert {...p} from="XLS" fromColor="#1f8a4c" />,
  ppt2pdf: (p) => <Convert {...p} from="PPT" fromColor="#d8622b" />,
  img2pdf: (p) => <Convert {...p} from="JPG" fromColor="#8a5a00" />,
  pdf2word: (p) => <Convert {...p} from="PDF" fromColor="#e5483a" to="DOC" toColor="#2f6fd0" />,
  /* The photo fades and lines of text type in, English and Hindi. */
  ocr: ({ c, soft }) => (
    <>
      <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
        <path d="M8 18v-6a4 4 0 0 1 4-4h6M46 8h6a4 4 0 0 1 4 4v6M56 46v6a4 4 0 0 1-4 4h-6M18 56h-6a4 4 0 0 1-4-4v-6" />
      </g>
      <motion.g initial={{ opacity: 1, scale: 1 }} animate={{ opacity: [1, 1, 0], scale: [1, 1, 0.8] }} transition={t(1.8, [0, 0.3, 0.5])}>
        <rect x="16" y="16" width="32" height="32" rx="4" fill={soft} stroke={INK} strokeWidth="2.4" />
        <circle cx="40" cy="24" r="3.4" fill="#ffc83d" stroke={INK} strokeWidth="1.8" />
        <path d="M16 42l10-11 8 8 5-5 9 9" fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      </motion.g>
      <motion.text x="17" y="30" fontSize="13" fontWeight="800" fill={c} fontFamily="Switzer, Inter, sans-serif" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>
        A अ
      </motion.text>
      {[37, 44].map((y, i) => (
        <motion.path key={y} d={`M17 ${y}h${i ? 18 : 30}`} stroke={INK} strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.05 + i * 0.2, duration: 0.4 }} />
      ))}
    </>
  ),
  /* Crop corners close in on a face and the flash fires. */
  idphoto: ({ c, soft }) => (
    <>
      <rect x="14" y="10" width="36" height="44" rx="4" fill={soft} stroke={INK} strokeWidth="2.6" />
      <circle cx="32" cy="27" r="7.5" fill={W} stroke={INK} strokeWidth="2.6" />
      <path d="M19 52c1.5-8 7-11 13-11s11.5 3 13 11" fill={W} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <motion.g initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: [1.5, 1], opacity: [0, 1] }} transition={{ duration: 0.8, ease: 'backOut', delay: 0.2 }} fill="none" stroke={c} strokeWidth="3.4" strokeLinecap="round">
        <path d="M18 20v-6h6M40 14h6v6M46 46v6h-6M24 52h-6v-6" />
      </motion.g>
      <motion.rect x="6" y="4" width="52" height="56" rx="8" fill={W} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.95, 0] }} transition={t(1.6, [0, 0.62, 0.7, 1])} />
    </>
  ),
  /* A receipt feeds down out of the printer slot with the rupee on it. */
  receipt: ({ c, soft, uid }) => (
    <>
      <defs>
        <clipPath id={`rc-${uid}`}>
          <rect x="0" y="19" width="64" height="45" />
        </clipPath>
      </defs>
      <g clipPath={`url(#rc-${uid})`}>
        <motion.g initial={{ y: -38 }} animate={{ y: 0 }} transition={{ duration: 1.3, ease: 'easeOut', delay: 0.15 }}>
          <path d="M19 16h26v38l-4.3-3-4.3 3-4.4-3-4.3 3-4.4-3-4.3 3z" fill={W} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <text x="32" y="33" textAnchor="middle" fontSize="12" fontWeight="900" fill={c} fontFamily="Switzer, Inter, sans-serif">
            ₹
          </text>
          <path d="M24 39h16M24 44h10" stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
        </motion.g>
      </g>
      <rect x="8" y="6" width="48" height="15" rx="5" fill={soft} stroke={INK} strokeWidth="2.6" />
      <rect x="16" y="17" width="32" height="3.4" rx="1.7" fill={INK} />
      <circle cx="15" cy="12" r="2.2" fill={c} />
    </>
  ),
  /* The medal swings on its ribbon and sparkles. */
  certificate: ({ c, soft }) => (
    <>
      <rect x="6" y="12" width="44" height="32" rx="3" fill={W} stroke={INK} strokeWidth="2.6" />
      <rect x="10" y="16" width="36" height="24" rx="1.5" fill="none" stroke={c} strokeWidth="1.6" strokeDasharray="2 2" />
      <path d="M16 24h20M16 30h14" stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
      <motion.g initial={{ rotate: 0 }} animate={{ rotate: [0, -22, 16, -9, 4, 0] }} transition={{ duration: 1.6, ease: 'easeOut' }} style={{ originX: 0.5, originY: 0 }}>
        <path d="M40 34l-4 18 6-3 4 5 2-17zM50 34l4 18-6-3-4 5-2-17z" fill={c} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="45" cy="36" r="9" fill="#ffc83d" stroke={INK} strokeWidth="2.6" />
        <path d="M45 31.5l1.4 2.9 3.2.4-2.3 2.2.6 3.1-2.9-1.5-2.9 1.5.6-3.1-2.3-2.2 3.2-.4z" fill={W} />
      </motion.g>
      {[
        [56, 12, 0.6],
        [10, 52, 0.9],
        [58, 28, 1.1],
      ].map(([x, y, d], i) => (
        <motion.path key={i} d={`M${x} ${y - 4}v8M${x - 4} ${y}h8`} stroke={soft === W ? c : '#ffc83d'} strokeWidth="2.4" strokeLinecap="round" initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 0] }} transition={{ duration: 0.8, delay: d }} />
      ))}
    </>
  ),
  /* Boxes tick one after another. */
  worksheet: ({ c, soft }) => (
    <>
      <rect x="12" y="8" width="40" height="48" rx="5" fill={W} stroke={INK} strokeWidth="2.6" />
      {[18, 30, 42].map((y, i) => (
        <g key={y}>
          <rect x="18" y={y} width="8" height="8" rx="2" fill={soft} stroke={INK} strokeWidth="2.2" />
          <path d={`M30 ${y + 4}h${i === 1 ? 12 : 16}`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          <motion.path d={`M19.4 ${y + 4}l2.4 2.6 5.4-6`} fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25 + i * 0.4, duration: 0.3 }} />
        </g>
      ))}
    </>
  ),
  /* Timetable cells fill with colour one by one. */
  timetable: ({ c, soft }) => {
    const fills = ['#ffe2d9', '#dff0ff', '#fff1c7', '#ece6ff', '#d9f1e3', '#ffe2d9'];
    return (
      <>
        <rect x="8" y="10" width="48" height="44" rx="5" fill={W} stroke={INK} strokeWidth="2.6" />
        <path d="M8 20h48" stroke={INK} strokeWidth="2.6" />
        <rect x="9.3" y="11.3" width="45.4" height="7.4" rx="3.6" fill={c} />
        <path d="M24 20v34M40 20v34M8 32h48M8 43h48" stroke={INK} strokeWidth="1.8" opacity="0.5" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <motion.rect key={i} x={10 + (i % 3) * 16} y={22 + Math.floor(i / 3) * 11} width="12" height="8" rx="2" fill={fills[i]} stroke={i === 4 ? INK : 'none'} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(0.15 + i * 0.14)} />
        ))}
        <circle cx="0" cy="0" r="0" fill={soft} />
      </>
    );
  },
  /* A crayon sweeps across and the shape fills with colour. */
  colour: ({ c, soft, uid }) => (
    <>
      <defs>
        <clipPath id={`col-${uid}`}>
          <motion.rect x="8" y="8" height="48" initial={{ width: 0 }} animate={{ width: 46 }} transition={{ duration: 1.3, ease: 'easeInOut', delay: 0.1 }} />
        </clipPath>
      </defs>
      <path d="M32 50C18 42 10 34 10 24a10 10 0 0 1 22-4 10 10 0 0 1 22 4c0 10-8 18-22 26z" fill={W} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M32 50C18 42 10 34 10 24a10 10 0 0 1 22-4 10 10 0 0 1 22 4c0 10-8 18-22 26z" fill={soft === W ? c : '#ff8a73'} clipPath={`url(#col-${uid})`} opacity="0.9" />
      <motion.g initial={{ x: 0 }} animate={{ x: [0, 34, 30] }} transition={{ duration: 1.4, ease: 'easeInOut', delay: 0.1 }}>
        <g transform="translate(14 40) rotate(30)">
          <rect x="-4" y="-22" width="8" height="20" rx="2" fill={c} stroke={INK} strokeWidth="2.2" />
          <path d="M-4 -2h8l-4 7z" fill="#ffc83d" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      </motion.g>
    </>
  ),
  /* One label peels off the sheet. */
  labels: ({ c, soft }) => (
    <>
      <rect x="8" y="8" width="48" height="48" rx="6" fill={W} stroke={INK} strokeWidth="2.6" />
      {[
        [13, 13],
        [13, 34],
        [34, 34],
      ].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x} y={y} width="17" height="17" rx="4" fill={soft} stroke={INK} strokeWidth="2" />
      ))}
      <rect x="34" y="13" width="17" height="17" rx="4" fill="none" stroke={INK} strokeWidth="1.6" strokeDasharray="2 2" opacity="0.5" />
      <motion.g initial={{ x: 0, y: 0, rotate: 0 }} animate={{ x: [0, 0, 6], y: [0, 0, -8], rotate: [0, -8, -22] }} transition={t(1.4, [0, 0.3, 1])} style={{ originX: 0, originY: 1 }}>
        <rect x="34" y="13" width="17" height="17" rx="4" fill={c} stroke={INK} strokeWidth="2.2" />
        <path d="M38 19h9M38 24h6" stroke={W} strokeWidth="2.2" strokeLinecap="round" />
      </motion.g>
    </>
  ),
  /* The page turns a quarter and the arrow follows. */
  rotate: ({ c, soft }) => (
    <>
      <motion.g initial={{ rotate: -90 }} animate={{ rotate: [-90, -90, 0] }} transition={t(1.3, [0, 0.25, 1])}>
        <Sheet x={20} y={16} w={24} h={32} fill={soft} lines={3} />
      </motion.g>
      <motion.path d="M14 26a20 20 0 0 1 30-15" fill="none" stroke={c} strokeWidth="3.2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.3 }} />
      <motion.path d="M40 6l5 5-6 3" fill="none" stroke={c} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} />
    </>
  ),
  /* Shapes slide into place and snap to the guides. */
  canvas: ({ c, soft }) => (
    <>
      <rect x="6" y="6" width="52" height="52" rx="8" fill={W} stroke={INK} strokeWidth="2.6" />
      <motion.path d="M32 8v48M8 32h48" stroke={c} strokeWidth="1.6" strokeDasharray="2 3" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 0.35] }} transition={t(1.5, [0, 0.5, 0.65, 1])} />
      <motion.circle cx="20" cy="20" r="7" fill="#ffc83d" stroke={INK} strokeWidth="2.4" initial={{ x: 16, y: 18 }} animate={{ x: [16, 16, 0], y: [18, 18, 0] }} transition={t(1.1, [0, 0.2, 1])} />
      <motion.path d="M44 13l8 13H36z" fill={c} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" initial={{ x: -12, y: 22 }} animate={{ x: [-12, -12, 0], y: [22, 22, 0] }} transition={t(1.3, [0, 0.25, 1])} />
      <motion.rect x="14" y="38" width="36" height="12" rx="3" fill={soft} stroke={INK} strokeWidth="2.4" initial={{ scaleX: 0.3 }} animate={{ scaleX: [0.3, 0.3, 1] }} transition={t(1.4, [0, 0.35, 1])} style={{ originX: 0 }} />
    </>
  ),
  /* Three template cards fan out like a hand of cards. */
  templates: ({ c, soft }) => (
    <>
      {[
        { r: -16, x: -11, f: '#dff0ff' },
        { r: 16, x: 11, f: '#ffe2d9' },
        { r: 0, x: 0, f: W },
      ].map((k, i) => (
        <motion.g key={i} initial={{ rotate: 0, x: 0 }} animate={{ rotate: k.r, x: k.x }} transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.15 + i * 0.08 }} style={{ originX: 0.5, originY: 1 }}>
          <rect x="21" y="12" width="22" height="30" rx="3" fill={k.f} stroke={INK} strokeWidth="2.4" />
          {i === 2 ? (
            <>
              <rect x="25" y="16" width="14" height="8" rx="1.5" fill={c} />
              <path d="M25 29h14M25 34h9" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
            </>
          ) : null}
        </motion.g>
      ))}
      <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(0.8)}>
        <rect x="18" y="46" width="28" height="11" rx="5.5" fill={soft} stroke={INK} strokeWidth="2" />
        <text x="32" y="54.2" textAnchor="middle" fontSize="8" fontWeight="800" fill={INK} fontFamily="Switzer, Inter, sans-serif">
          108
        </text>
      </motion.g>
    </>
  ),
  /* A visiting card flips from the front to the back. */
  card: ({ c, soft }) => (
    <motion.g initial={{ scaleX: 1 }} animate={{ scaleX: [1, 1, 0, 1] }} transition={t(1.2, [0, 0.3, 0.55, 1])}>
      <rect x="8" y="18" width="48" height="30" rx="5" fill={soft} stroke={INK} strokeWidth="2.6" />
      <motion.g initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0, 0] }} transition={t(1.2, [0, 0.5, 0.56, 1])}>
        <circle cx="20" cy="30" r="5" fill={W} stroke={INK} strokeWidth="2.2" />
        <path d="M30 28h18M30 34h12M14 41h22" stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      </motion.g>
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 1] }} transition={t(1.2, [0, 0.5, 0.56, 1])}>
        <rect x="8" y="18" width="48" height="30" rx="5" fill={c} stroke={INK} strokeWidth="2.6" />
        <text x="32" y="38.5" textAnchor="middle" fontSize="15" fontWeight="900" fill={W} fontFamily="Switzer, Inter, sans-serif">
          MI
        </text>
      </motion.g>
    </motion.g>
  ),
  /* A complaint letter gets the police shield stamped on it. */
  police: ({ c, soft }) => (
    <>
      <Sheet x={10} y={10} w={34} h={44} lines={4} />
      <motion.g initial={{ scale: 2.2, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.3 }}>
        <path d="M44 28l11 4v8c0 7-5 12-11 15-6-3-11-8-11-15v-8z" fill={c} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M44 35l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill={soft === W ? '#ffc83d' : '#fff1c7'} />
      </motion.g>
    </>
  ),
  /* The letter slides into the envelope, the flap closes, off it goes. */
  rti: ({ c, soft, uid }) => (
    <motion.g initial={{ x: 0 }} animate={{ x: [0, 0, 0, 5, 0] }} transition={t(1.8, [0, 0.6, 0.75, 0.85, 1])}>
      <defs>
        <clipPath id={`rti-${uid}`}>
          <rect x="0" y="0" width="64" height="40" />
        </clipPath>
      </defs>
      <rect x="8" y="24" width="48" height="30" rx="4" fill={soft} stroke={INK} strokeWidth="2.6" />
      <g clipPath={`url(#rti-${uid})`}>
        <motion.g initial={{ y: -14 }} animate={{ y: [-14, -14, 10] }} transition={t(1.1, [0, 0.2, 1])}>
          <rect x="16" y="10" width="32" height="26" rx="2" fill={W} stroke={INK} strokeWidth="2.2" />
          <text x="32" y="22" textAnchor="middle" fontSize="8" fontWeight="900" fill={c} fontFamily="Switzer, Inter, sans-serif">
            RTI
          </text>
        </motion.g>
      </g>
      <path d="M8 26l24 16 24-16" fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <motion.path d="M8 26l24 16 24-16" fill={c} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" initial={{ scaleY: -1, opacity: 0 }} animate={{ scaleY: [-1, -1, 1], opacity: [0, 1, 1] }} transition={t(1.6, [0, 0.55, 0.8])} style={{ originY: 0 }} />
    </motion.g>
  ),
  /* Faint grey lines turn crisp black: darkened for thermal paper. */
  darken: ({ c }) => (
    <>
      <path d="M14 8h26l10 10v36a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z" fill={W} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      {[22, 29, 36, 43].map((y, i) => (
        <motion.path key={y} d={`M18 ${y}h${i % 2 ? 18 : 26}`} strokeWidth="3" strokeLinecap="round" initial={{ stroke: '#cfd6d2' }} animate={{ stroke: ['#cfd6d2', '#cfd6d2', INK] }} transition={t(1.4, [0, 0.2 + i * 0.12, 0.5 + i * 0.12])} />
      ))}
      <motion.g initial={{ rotate: 0 }} animate={{ rotate: 180 }} transition={{ duration: 1.2, ease: 'easeInOut' }} style={{ originX: 0.5, originY: 0.5 }}>
        <circle cx="48" cy="48" r="9" fill={W} stroke={INK} strokeWidth="2.4" />
        <path d="M48 39a9 9 0 0 1 0 18z" fill={INK} />
      </motion.g>
      <circle cx="0" cy="0" r="0" fill={c} />
    </>
  ),
  /* The shackle drops shut on the PDF. */
  protect: ({ c, soft }) => (
    <>
      <Sheet x={8} y={8} w={32} h={42} fill={soft} lines={3} />
      <motion.path d="M38 36v-6a8 8 0 0 1 16 0v6" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" initial={{ y: -6, rotate: -20 }} animate={{ y: [-6, -6, 0], rotate: [-20, -20, 0] }} transition={t(1, [0, 0.35, 1])} style={{ originX: 1, originY: 1 }} />
      <motion.g initial={{ scale: 0.8 }} animate={{ scale: [0.8, 0.8, 1.12, 1] }} transition={t(1.2, [0, 0.7, 0.85, 1])}>
        <rect x="34" y="35" width="24" height="20" rx="4" fill={c} stroke={INK} strokeWidth="2.6" />
        <circle cx="46" cy="44" r="2.6" fill={W} />
        <path d="M46 46v4" stroke={W} strokeWidth="2.4" strokeLinecap="round" />
      </motion.g>
    </>
  ),
  /* Ruled lines draw themselves across the page. */
  lined: ({ c }) => (
    <>
      <rect x="12" y="8" width="40" height="48" rx="4" fill={W} stroke={INK} strokeWidth="2.6" />
      <path d="M21 8v48" stroke={c} strokeWidth="2" opacity="0.8" />
      {[18, 25, 32, 39, 46].map((y, i) => (
        <motion.path key={y} d={`M14 ${y}h36`} stroke={INK} strokeWidth="1.8" opacity="0.45" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.1 + i * 0.15, duration: 0.4 }} />
      ))}
    </>
  ),
  /* Two people sign the agreement, one after the other. */
  agreement: ({ c, soft }) => (
    <>
      <Sheet x={10} y={6} w={44} h={52} fill={W} lines={3} />
      <path d="M15 46h14M35 46h14" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <motion.path d="M16 43c2-5 4-6 5-3s2 2 3-1 2-1 4 1" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.2 }} />
      <motion.path d="M36 43c1-4 3-5 4-2s2 3 4-1 3 0 4 1" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.95 }} />
      <motion.circle cx="47" cy="16" r="5" fill={soft} stroke={INK} strokeWidth="2" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(1.5)} />
    </>
  ),
  /* A big tick is drawn: no objection. */
  noc: ({ c, soft }) => (
    <>
      <Sheet x={12} y={8} w={40} h={48} fill={W} lines={2} />
      <motion.circle cx="32" cy="38" r="11" fill={soft} stroke={c} strokeWidth="2.6" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(0.15)} />
      <motion.path d="M26.5 38.5l4 4 7.5-8" fill="none" stroke={c} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.5, duration: 0.45 }} />
    </>
  ),
  /* A pencil writes a new line onto the PDF. */
  editpdf: ({ c, soft }) => (
    <>
      <Sheet x={10} y={8} w={36} h={48} fill={W} lines={3} />
      <rect x="10" y="44" width="36" height="12" rx="0" fill={soft} opacity="0" />
      <motion.path d="M15 41h20" stroke={c} strokeWidth="3.2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.2 }} />
      <motion.g initial={{ x: 0 }} animate={{ x: 20 }} transition={{ duration: 0.9, delay: 0.2 }}>
        <g transform="translate(16 40) rotate(40)">
          <rect x="-3.5" y="-26" width="7" height="22" rx="2" fill="#ffc83d" stroke={INK} strokeWidth="2.2" />
          <path d="M-3.5 -4l3.5 6 3.5-6z" fill={INK} />
        </g>
      </motion.g>
      <text x="28" y="53" textAnchor="middle" fontSize="8" fontWeight="900" fill="#e5483a" fontFamily="Switzer, Inter, sans-serif">
        PDF
      </text>
    </>
  ),
  /* Four small pages fly onto one sheet. */
  nup: ({ c, soft }) => (
    <>
      <rect x="10" y="6" width="44" height="52" rx="4" fill={W} stroke={INK} strokeWidth="2.6" />
      {[0, 1, 2, 3].map((i) => (
        <motion.rect
          key={i}
          x={14 + (i % 2) * 19}
          y={10 + Math.floor(i / 2) * 23}
          width="17"
          height="21"
          rx="2"
          fill={i % 3 ? soft : c}
          stroke={INK}
          strokeWidth="2"
          initial={{ x: (i % 2 ? 22 : -22), y: (i < 2 ? -20 : 20), opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 + i * 0.15 }}
        />
      ))}
    </>
  ),
  /* A flower stencil draws its dotted outline. */
  stencil: ({ c, soft }) => (
    <>
      <rect x="8" y="8" width="48" height="48" rx="10" fill={soft} stroke={INK} strokeWidth="2.6" />
      <motion.path
        d="M32 22c4-8 12-4 8 3 8-1 9 8 1 9 5 6-2 12-7 6-2 8-10 6-8-2-8 2-10-7-2-9-5-7 3-12 8-7z"
        fill="none"
        stroke={INK}
        strokeWidth="2.4"
        strokeDasharray="3 2.4"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, ease: 'easeInOut' }}
      />
      <motion.circle cx="33" cy="31" r="3.6" fill={c} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(1.3)} />
    </>
  ),
  /* Register rows fill with names, a tick at the end of each. */
  register: ({ c, soft }) => (
    <>
      <rect x="10" y="8" width="44" height="48" rx="4" fill={W} stroke={INK} strokeWidth="2.6" />
      <rect x="11.3" y="9.3" width="41.4" height="8" rx="2.5" fill={soft} />
      <path d="M10 18h44M24 18v38M10 28h44M10 38h44M10 47h44" stroke={INK} strokeWidth="1.8" opacity="0.5" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <motion.path d={`M28 ${23 + i * 10}h${14 - i * 3}`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2 + i * 0.35, duration: 0.3 }} />
          <motion.path d={`M15 ${23 + i * 10}l2 2 4-4`} fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35 + i * 0.35, duration: 0.25 }} />
        </g>
      ))}
    </>
  ),
  /* Bars of a chart grow up. */
  chart: ({ c, soft }) => (
    <>
      <rect x="8" y="8" width="48" height="48" rx="6" fill={W} stroke={INK} strokeWidth="2.6" />
      {[
        [16, 18, '#ffb7a4'],
        [28, 28, c],
        [40, 12, '#9cc8f2'],
      ].map(([x, h, f], i) => (
        <motion.rect key={i} x={x as number} y={48 - (h as number)} width="9" height={h as number} rx="2" fill={f as string} stroke={INK} strokeWidth="2.2" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 12, delay: 0.15 + i * 0.18 }} style={{ originY: 1 }} />
      ))}
      <path d="M12 48h40" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="0" cy="0" r="0" fill={soft} />
    </>
  ),
  /* A salary slip: rupee coins drop onto the slip. */
  salary: ({ c, soft }) => (
    <>
      <Sheet x={10} y={8} w={36} h={46} fill={W} lines={3} />
      {[0, 1, 2].map((i) => (
        <motion.g key={i} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.2 + i * 0.22 }}>
          <ellipse cx="46" cy={52 - i * 6} rx="10" ry="4" fill={i === 2 ? '#ffc83d' : soft} stroke={INK} strokeWidth="2.2" />
        </motion.g>
      ))}
      <motion.text x="46" y="42.5" textAnchor="middle" fontSize="7" fontWeight="900" fill={c} fontFamily="Switzer, Inter, sans-serif" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
        ₹
      </motion.text>
    </>
  ),
  /* The letterhead band slides in across the top. */
  letterhead: ({ c, soft }) => (
    <>
      <Sheet x={12} y={6} w={40} h={52} fill={W} />
      <motion.rect x="15" y="10" height="10" rx="2" fill={c} initial={{ width: 0 }} animate={{ width: 30 }} transition={{ duration: 0.6, delay: 0.15 }} />
      <motion.circle cx="44" cy="15" r="4" fill={soft} stroke={INK} strokeWidth="2" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(0.6)} />
      {[28, 34, 40, 46].map((y, i) => (
        <motion.path key={y} d={`M17 ${y}h${i % 2 ? 20 : 28}`} stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.7 + i * 0.1, duration: 0.3 }} />
      ))}
    </>
  ),
  /* Exam planner: days get crossed off and the exam day circles. */
  planner: ({ c, soft }) => (
    <>
      <rect x="8" y="12" width="48" height="44" rx="5" fill={W} stroke={INK} strokeWidth="2.6" />
      <rect x="9.3" y="13.3" width="45.4" height="8" rx="3.5" fill={soft} />
      <path d="M18 8v8M46 8v8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const x = 14 + (i % 4) * 11;
        const y = 30 + Math.floor(i / 4) * 12;
        return (
          <g key={i}>
            <circle cx={x + 2} cy={y} r="1.8" fill={INK} opacity="0.35" />
            {i < 5 ? <motion.path d={`M${x - 1.5} ${y - 3.5}l7 7`} stroke={c} strokeWidth="2.4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.15 }} /> : null}
          </g>
        );
      })}
      <motion.circle cx="49" cy="42" r="5.5" fill="none" stroke="#e5483a" strokeWidth="2.6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.9, duration: 0.4 }} />
    </>
  ),
  /* A sticker star bounces on and peels at the corner. */
  sticker: ({ c, soft }) => (
    <>
      <motion.g initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 10, delay: 0.1 }}>
        <path d="M32 8l6.5 13.2 14.5 2.1-10.5 10.2 2.5 14.5L32 41.2 19 48l2.5-14.5L11 23.3l14.5-2.1z" fill="#ffc83d" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="27" cy="28" r="2" fill={INK} />
        <circle cx="37" cy="28" r="2" fill={INK} />
        <path d="M27 34c3 3 7 3 10 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </motion.g>
      <motion.path d="M44 48l8-2-2 8z" fill={soft} stroke={INK} strokeWidth="2" strokeLinejoin="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} />
      <circle cx="0" cy="0" r="0" fill={c} />
    </>
  ),
  /* Arrows push the page out to fill the A4 frame. */
  resize: ({ c, soft }) => (
    <>
      <rect x="10" y="6" width="44" height="52" rx="4" fill="none" stroke={c} strokeWidth="2.4" strokeDasharray="3 3" />
      <motion.rect x="14" y="10" width="36" height="44" rx="3" fill={soft} stroke={INK} strokeWidth="2.6" initial={{ scale: 0.6 }} animate={{ scale: [0.6, 0.6, 1] }} transition={t(1.2, [0, 0.25, 1])} />
      <text x="32" y="36" textAnchor="middle" fontSize="11" fontWeight="900" fill={INK} fontFamily="Switzer, Inter, sans-serif">
        A4
      </text>
    </>
  ),
};

function Convert({ c, soft, from, fromColor, to = 'PDF', toColor = '#e5483a' }: P & { from: string; fromColor: string; to?: string; toColor?: string }) {
  const sw = t(1.6, [0, 0.4, 0.5, 0.6, 1]);
  return (
    <>
      <motion.g initial={{ scaleX: 1 }} animate={{ scaleX: [1, 1, 0, 1, 1] }} transition={sw}>
        <path d="M14 8h24l12 12v34a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z" fill={W} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M38 8v12h12" fill={soft} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <motion.rect x="8" y="32" width="36" height="15" rx="3" stroke={INK} strokeWidth="2.2" initial={{ fill: fromColor }} animate={{ fill: [fromColor, fromColor, fromColor, toColor, toColor] }} transition={sw} />
        <motion.text x="26" y="43.5" textAnchor="middle" fontSize="10" fontWeight="900" fill={W} fontFamily="Switzer, Inter, sans-serif" initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0, 0, 0] }} transition={sw}>
          {from}
        </motion.text>
        <motion.text x="26" y="43.5" textAnchor="middle" fontSize="10" fontWeight="900" fill={W} fontFamily="Switzer, Inter, sans-serif" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0, 1, 1] }} transition={sw}>
          {to}
        </motion.text>
      </motion.g>
      <g>
        <rect x="1" y="1" width="24" height="12" rx="4" fill={fromColor} stroke={INK} strokeWidth="1.8" />
        <text x="13" y="10" textAnchor="middle" fontSize="7.5" fontWeight="900" fill={W} fontFamily="Switzer, Inter, sans-serif">
          {from}
        </text>
      </g>
      <motion.path d="M46 52a10 10 0 0 0 10-10M53 45l3-3 3 3" fill="none" stroke={c} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" initial={{ rotate: 0 }} animate={{ rotate: [0, 0, 180, 360] }} transition={t(1.6, [0, 0.3, 0.6, 0.9])} style={{ originX: 0.5, originY: 0.5 }} />
    </>
  );
}

export function ToolIcon({ name, run = 0, size = 64, c, soft }: { name: ToolIconName; run?: number | string; size?: number; c: string; soft: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const Draw = ICONS[name];
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden style={{ overflow: 'visible' }}>
      <g key={run}>{Draw({ c, soft, uid })}</g>
    </svg>
  );
}

/* ------------------------------------------------------------ state icons */

export type PState = 'off' | 'searching' | 'ready' | 'printing' | 'done';

/** Printer that explains itself: a red slash when off, waves while searching, paper feeding while printing, a tick when done. */
export function PrinterStateIcon({ state, size = 64, c = '#00b451' }: { state: PState; size?: number; c?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label={`Printer ${state}`} style={{ overflow: 'visible' }}>
      <defs>
        <clipPath id={`pf-${uid}`}>
          <rect x="0" y="38" width="64" height="26" />
        </clipPath>
      </defs>
      {state === 'printing' || state === 'done' ? (
        <g clipPath={`url(#pf-${uid})`}>
          <motion.g key={state} initial={{ y: state === 'done' ? 0 : -20 }} animate={state === 'printing' ? { y: [-20, 0] } : { y: 0 }} transition={state === 'printing' ? { duration: 1.6, repeat: Infinity, ease: 'linear' } : undefined}>
            <rect x="17" y="36" width="30" height="22" rx="1.5" fill={W} stroke={INK} strokeWidth="2.4" />
            <path d="M22 44h20M22 49h14" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          </motion.g>
        </g>
      ) : null}
      <motion.g animate={state === 'printing' ? { x: [0, -0.8, 0.8, 0] } : { x: 0 }} transition={state === 'printing' ? { duration: 0.18, repeat: Infinity } : undefined}>
        <rect x="6" y="20" width="52" height="20" rx="7" fill={state === 'off' ? '#e7ebe9' : W} stroke={INK} strokeWidth="2.8" />
        <path d="M15 35h34" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <motion.circle cx="15" cy="27.5" r="3.2" fill={state === 'off' ? '#b8c0bc' : c} stroke={INK} strokeWidth="1.8" animate={state === 'searching' ? { opacity: [1, 0.2, 1] } : state === 'ready' ? { scale: [1, 1.25, 1] } : { opacity: 1 }} transition={state === 'searching' ? { duration: 0.7, repeat: Infinity } : state === 'ready' ? { duration: 2.2, repeat: Infinity } : undefined} />
      </motion.g>
      {state === 'searching'
        ? [0, 1, 2].map((i) => (
            <motion.path key={i} d={['M28 13a5 5 0 0 1 8 0', 'M24 9a10 10 0 0 1 16 0', 'M20 5a15 15 0 0 1 24 0'][i]} stroke={c} strokeWidth="2.8" strokeLinecap="round" animate={{ opacity: [0.15, 1, 0.15] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
          ))
        : null}
      {state === 'done' ? (
        <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(0.2)}>
          <circle cx="52" cy="14" r="9" fill={c} stroke={INK} strokeWidth="2.4" />
          <path d="M47.8 14.2l3 3 5.2-5.6" fill="none" stroke={W} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      ) : null}
      {state === 'off' ? <motion.path d="M10 10l44 44" stroke="#e5483a" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4 }} /> : null}
    </svg>
  );
}

export type CloudState = 'syncing' | 'synced' | 'offline';
export function CloudStateIcon({ state, size = 48 }: { state: CloudState; size?: number }) {
  const col = state === 'offline' ? '#e5483a' : '#00b451';
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label={state === 'syncing' ? 'Syncing' : state === 'synced' ? 'Synced' : 'This phone only'} style={{ overflow: 'visible' }}>
      <path d="M18 50h28a11 11 0 0 0 1.6-21.9A15 15 0 0 0 18.6 31 9.6 9.6 0 0 0 18 50z" fill={state === 'offline' ? '#f1f3f2' : '#dff0ff'} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" strokeDasharray={state === 'offline' ? '4 3' : undefined} />
      {state === 'syncing' ? (
        <motion.g animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }} style={{ originX: 0.5, originY: 0.5 }}>
          <path d="M26 37a7 7 0 0 1 12-4M38 43a7 7 0 0 1-12 4" stroke={col} strokeWidth="3" strokeLinecap="round" />
          <path d="M38 28v5h-5M26 52v-5h5" stroke={col} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      ) : null}
      {state === 'synced' ? <motion.path d="M25 39.5l5 5 9-9.5" stroke={col} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} /> : null}
      {state === 'offline' ? (
        <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(0)} stroke={col} strokeWidth="3.6" strokeLinecap="round">
          <path d="M27 35l10 10M37 35L27 45" />
        </motion.g>
      ) : null}
    </svg>
  );
}

export function LockStateIcon({ locked, size = 48, delay = 0.4 }: { locked: boolean; size?: number; delay?: number }) {
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label={locked ? 'Plus, locked' : 'Unlocked'} style={{ overflow: 'visible' }}>
      <motion.path d="M22 30v-8a10 10 0 0 1 20 0v8" stroke={INK} strokeWidth="4" strokeLinecap="round" initial={{ y: locked ? -8 : 0, rotate: locked ? -25 : 0 }} animate={locked ? { y: 0, rotate: 0 } : { y: -8, rotate: -25 }} transition={{ type: 'spring', stiffness: 380, damping: 12, delay }} style={{ originX: 1, originY: 1 }} />
      <motion.g initial={{ scale: 1 }} animate={locked ? { scale: [1, 1, 1.12, 1] } : { scale: 1 }} transition={{ duration: 0.5, delay: delay + 0.15, times: [0, 0.2, 0.6, 1] }}>
        <rect x="14" y="29" width="36" height="27" rx="6" fill="#ffc83d" stroke={INK} strokeWidth="2.8" />
        <circle cx="32" cy="40" r="3.6" fill={INK} />
        <path d="M32 42v6" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      </motion.g>
    </svg>
  );
}

export function InboxStateIcon({ count, size = 48, run = 0 }: { count: number; size?: number; run?: number }) {
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label={`Print inbox, ${count} waiting`} style={{ overflow: 'visible' }}>
      <g key={run}>
        <motion.g initial={{ y: -22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.2 }}>
          <rect x="20" y="12" width="24" height="24" rx="2" fill={W} stroke={INK} strokeWidth="2.4" />
          <path d="M25 19h14M25 24h10" stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
        </motion.g>
      </g>
      <path d="M8 36l6-14h6M56 36l-6-14h-6M8 36v14a4 4 0 0 0 4 4h40a4 4 0 0 0 4-4V36H42a10 10 0 0 1-20 0z" fill="#ece6ff" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      {count > 0 ? (
        <motion.g key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(0.5)}>
          <circle cx="52" cy="14" r="9" fill="#e5483a" stroke={INK} strokeWidth="2.2" />
          <text x="52" y="18" textAnchor="middle" fontSize="12" fontWeight="900" fill={W} fontFamily="Switzer, Inter, sans-serif">
            {count}
          </text>
        </motion.g>
      ) : null}
    </svg>
  );
}

export function BluetoothStateIcon({ state, size = 48 }: { state: 'off' | 'searching' | 'on'; size?: number }) {
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label={`Bluetooth ${state}`} style={{ overflow: 'visible' }}>
      <circle cx="32" cy="32" r="22" fill={state === 'off' ? '#f1f3f2' : '#dff0ff'} stroke={INK} strokeWidth="2.8" />
      <path d="M25 24l14 14-7 7V19l7 7-14 14" stroke={state === 'off' ? '#9aa39f' : '#1d5d94'} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      {state === 'searching'
        ? [0, 1].map((i) => (
            <motion.circle key={i} cx="32" cy="32" r="22" stroke="#1d5d94" strokeWidth="2" initial={{ scale: 1, opacity: 0.7 }} animate={{ scale: 1.45, opacity: 0 }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.7 }} style={{ originX: 0.5, originY: 0.5 }} />
          ))
        : null}
      {state === 'on' ? (
        <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(0.1)}>
          <circle cx="50" cy="14" r="8" fill="#00b451" stroke={INK} strokeWidth="2.2" />
          <path d="M46.4 14.2l2.6 2.6 4.4-4.8" stroke={W} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      ) : null}
      {state === 'off' ? <path d="M14 14l36 36" stroke="#e5483a" strokeWidth="4" strokeLinecap="round" /> : null}
    </svg>
  );
}

export function PaperStateIcon({ level, size = 48, feeding = false }: { level: number; size?: number; feeding?: boolean }) {
  return (
    <svg className="ti" width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label={`Paper ${level} sheets`} style={{ overflow: 'visible' }}>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={14 + i * 2} y={18 + i * 6} width="34" height="30" rx="3" fill={i === 2 ? '#fff1c7' : W} stroke={INK} strokeWidth="2.4" opacity={level > 10 * (2 - i) ? 1 : 0.25} />
      ))}
      {feeding ? (
        <motion.rect x="20" y="6" width="26" height="16" rx="2" fill={W} stroke={INK} strokeWidth="2.2" animate={{ y: [12, -2], opacity: [1, 0] }} transition={{ duration: 1.1, repeat: Infinity }} />
      ) : null}
      <text x="35" y="47" textAnchor="middle" fontSize="11" fontWeight="900" fill={INK} fontFamily="Switzer, Inter, sans-serif">
        {level}
      </text>
    </svg>
  );
}
