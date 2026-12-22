/** Building blocks for V10 "Connected Network": reveals, the India print map, network links and small UI pieces. */
import { Minus, Plus } from 'lucide-react';
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export const EASE = [0.16, 1, 0.3, 1] as const;
const VIEW = { once: true, amount: 0.2 } as const;

/** Fades, lifts and un-blurs its child when it scrolls into view. */
export function Reveal({
  children,
  className,
  style,
  delay = 0,
  y = 28,
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  y?: number;
  as?: 'div' | 'li' | 'section';
}) {
  const reduce = useReducedMotion();
  const Tag = as === 'li' ? motion.li : as === 'section' ? motion.section : motion.div;
  return (
    <Tag
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, y, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={VIEW}
      transition={{ duration: 0.8, delay, ease: EASE }}>
      {children}
    </Tag>
  );
}

export function Stagger({ children, className, gap = 0.08, style }: { children: ReactNode; className?: string; gap?: number; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={VIEW}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}>
      {children}
    </motion.div>
  );
}

export function Item({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <motion.div
      className={className}
      style={style}
      variants={{ hidden: { opacity: 0, y: 26, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } } }}>
      {children}
    </motion.div>
  );
}

export function Count({ to, from = 0 }: { to: number; from?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : from);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(from, to, { duration: 1.6, ease: EASE, onUpdate: (v) => setValue(Math.round(v)) });
    return () => c.stop();
  }, [inView, reduce, from, to]);
  return <span ref={ref}>{value}</span>;
}

/** Section heading: mono kicker with a live dot, big title, lead. */
export function Head({ kicker, title, lead, align = 'left', id }: { kicker: string; title: ReactNode; lead?: ReactNode; align?: 'left' | 'center'; id?: string }) {
  return (
    <div className={`v10-head align-${align}`} id={id}>
      <Reveal y={14}>
        <span className="v10-kicker">
          <i aria-hidden /> {kicker}
        </span>
      </Reveal>
      <Reveal delay={0.06}>
        <h2 className="v10-h2">{title}</h2>
      </Reveal>
      {lead ? (
        <Reveal delay={0.12}>
          <p className="v10-lead">{lead}</p>
        </Reveal>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ India map */

/** Rough outline of India (lon, lat), simplified for a stylised map. */
const OUTLINE: [number, number][] = [
  [74.5, 37.0], [77.8, 35.5], [79.5, 32.5], [78.9, 31.0], [81.1, 30.2], [83.9, 27.4], [88.1, 26.5], [88.2, 27.9], [88.9, 27.3], [89.8, 26.7],
  [92.1, 26.8], [94.2, 27.6], [97.2, 28.2], [96.1, 27.2], [95.2, 26.0], [94.6, 25.2], [94.2, 23.9], [93.3, 22.0], [92.6, 22.0], [92.2, 23.7],
  [91.6, 22.9], [91.2, 24.1], [92.4, 24.9], [89.9, 25.3], [89.0, 25.9], [88.5, 26.4], [88.0, 25.6], [88.7, 24.2], [88.9, 22.0], [88.0, 21.6],
  [86.9, 21.4], [85.0, 19.5], [83.3, 17.7], [82.2, 16.6], [80.3, 15.5], [80.2, 13.1], [79.8, 11.5], [79.3, 10.2], [78.2, 8.9], [77.5, 8.1],
  [76.5, 9.0], [76.0, 10.5], [75.2, 12.5], [74.3, 14.5], [73.4, 16.5], [72.8, 19.0], [72.6, 21.2], [72.2, 21.9], [71.0, 20.8], [69.0, 22.4],
  [70.2, 22.9], [68.4, 23.6], [70.0, 24.5], [71.0, 24.4], [70.4, 25.7], [69.6, 27.2], [70.8, 28.0], [72.3, 29.9], [73.9, 30.4], [74.6, 31.9],
  [74.0, 33.0], [73.8, 34.5],
];

export const MAP_W = 920;
export const MAP_H = 960;
export function project(lon: number, lat: number): [number, number] {
  return [(lon - 68) * 0.93 * 30 + 50, (37.5 - lat) * 30 + 30];
}

export type CityId = 'delhi' | 'pune' | 'bengaluru' | 'mumbai' | 'kolkata' | 'jaipur' | 'hyderabad' | 'chennai' | 'ahmedabad' | 'lucknow' | 'guwahati' | 'kochi';
export const CITIES: Record<CityId, { name: string; lon: number; lat: number; dx?: number; anchor?: 'start' | 'end' }> = {
  delhi: { name: 'Delhi', lon: 77.2, lat: 28.6, dx: 18 },
  pune: { name: 'Pune', lon: 73.86, lat: 18.52, dx: 18 },
  bengaluru: { name: 'Bengaluru', lon: 77.59, lat: 12.97, dx: -18, anchor: 'end' },
  mumbai: { name: 'Mumbai', lon: 72.88, lat: 19.08, dx: -16, anchor: 'end' },
  kolkata: { name: 'Kolkata', lon: 88.36, lat: 22.57, dx: -16, anchor: 'end' },
  jaipur: { name: 'Jaipur', lon: 75.8, lat: 26.9, dx: -16, anchor: 'end' },
  hyderabad: { name: 'Hyderabad', lon: 78.48, lat: 17.39, dx: 18 },
  chennai: { name: 'Chennai', lon: 80.27, lat: 13.08, dx: 18 },
  ahmedabad: { name: 'Ahmedabad', lon: 72.57, lat: 23.02, dx: -16, anchor: 'end' },
  lucknow: { name: 'Lucknow', lon: 80.95, lat: 26.85, dx: 18 },
  guwahati: { name: 'Guwahati', lon: 91.7, lat: 26.1, dx: -16, anchor: 'end' },
  kochi: { name: 'Kochi', lon: 76.27, lat: 9.93, dx: -16, anchor: 'end' },
};
export function cityXY(id: CityId) {
  return project(CITIES[id].lon, CITIES[id].lat);
}

function arcPath(a: CityId, b: CityId, bow = 0.28) {
  const [x1, y1] = cityXY(a);
  const [x2, y2] = cityXY(b);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const cx = mx + dy * bow;
  const cy = my - dx * bow;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

const MAIN_ROUTE: [CityId, CityId][] = [
  ['delhi', 'pune'],
  ['pune', 'bengaluru'],
];
const SIDE_ROUTES: [CityId, CityId, number][] = [
  ['kolkata', 'delhi', 0.18],
  ['mumbai', 'hyderabad', -0.25],
  ['jaipur', 'ahmedabad', 0.3],
  ['chennai', 'kochi', -0.3],
  ['guwahati', 'kolkata', 0.3],
  ['lucknow', 'hyderabad', 0.2],
  ['ahmedabad', 'mumbai', -0.3],
  ['hyderabad', 'chennai', 0.25],
];

/** Stylised dot-matrix India with glowing print-job arcs. Packets fly Delhi → Pune → Bengaluru. */
export function IndiaMap({ className, labels = true, dense = false }: { className?: string; labels?: boolean; dense?: boolean }) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const outline = OUTLINE.map(([lon, lat]) => project(lon, lat).map((v) => v.toFixed(1)).join(',')).join(' ');
  const main = MAIN_ROUTE.map(([a, b]) => arcPath(a, b, 0.32));
  return (
    <svg className={`v10-map ${className ?? ''}`} viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label="Map of India with print jobs travelling from Delhi to Pune to Bengaluru">
      <defs>
        <pattern id={`dots-${uid}`} width={dense ? 12 : 15} height={dense ? 12 : 15} patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r={dense ? 2.1 : 2.4} fill="rgba(140, 175, 255, 0.42)" />
        </pattern>
        <linearGradient id={`arc-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2bff88" />
          <stop offset="1" stopColor="#33e1ff" />
        </linearGradient>
        <radialGradient id={`land-${uid}`} cx="0.45" cy="0.45" r="0.7">
          <stop offset="0" stopColor="rgba(43, 255, 136, 0.10)" />
          <stop offset="1" stopColor="rgba(51, 225, 255, 0.02)" />
        </radialGradient>
        <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <polygon points={outline} fill={`url(#land-${uid})`} />
      <polygon points={outline} fill={`url(#dots-${uid})`} />
      <polygon points={outline} fill="none" stroke="rgba(120, 170, 255, 0.35)" strokeWidth="2" strokeLinejoin="round" />

      {SIDE_ROUTES.map(([a, b, bow]) => (
        <path key={a + b} d={arcPath(a, b, bow)} className="v10-side-arc" fill="none" stroke="rgba(51, 225, 255, 0.4)" strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" />
      ))}

      {main.map((d, i) => (
        <g key={d}>
          <path d={d} fill="none" stroke="rgba(43, 255, 136, 0.16)" strokeWidth="14" strokeLinecap="round" />
          <motion.path
            id={`route-${uid}-${i}`}
            d={d}
            fill="none"
            stroke={`url(#arc-${uid})`}
            strokeWidth="5"
            strokeLinecap="round"
            filter={`url(#glow-${uid})`}
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.4, delay: 0.6 + i * 0.9, ease: 'easeInOut' }}
          />
        </g>
      ))}

      {!reduce
        ? main.map((_, i) =>
            [0, 1].map((k) => (
              <g key={`${i}-${k}`} filter={`url(#glow-${uid})`} opacity="0">
                <rect x="-11" y="-14" width="22" height="28" rx="3" fill="#ffffff" />
                <rect x="-6" y="-7" width="12" height="2.6" rx="1" fill="#0a1a3a" />
                <rect x="-6" y="-2" width="9" height="2.6" rx="1" fill="#0a1a3a" />
                <rect x="-6" y="3" width="11" height="2.6" rx="1" fill="#0a1a3a" />
                <animateMotion dur="3.2s" repeatCount="indefinite" begin={`${2.4 + i * 1.6 + k * 1.6}s`} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0 0.55 1">
                  <mpath href={`#route-${uid}-${i}`} />
                </animateMotion>
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="3.2s" repeatCount="indefinite" begin={`${2.4 + i * 1.6 + k * 1.6}s`} />
              </g>
            )),
          )
        : null}

      {(Object.keys(CITIES) as CityId[]).map((id) => {
        const [x, y] = cityXY(id);
        const hot = id === 'delhi' || id === 'pune' || id === 'bengaluru';
        const c = CITIES[id];
        return (
          <g key={id} className={hot ? 'v10-city hot' : 'v10-city'}>
            {hot ? <circle cx={x} cy={y} r="26" className="v10-city-ring" style={{ transformOrigin: `${x}px ${y}px` }} /> : null}
            <circle cx={x} cy={y} r={hot ? 11 : 6} fill={hot ? '#2bff88' : '#8fb2ff'} stroke="#061230" strokeWidth="3" />
            {labels && (hot || !dense) ? (
              <text x={x + (c.dx ?? 16)} y={y + 7} textAnchor={c.anchor ?? 'start'} className={hot ? 'v10-city-label hot' : 'v10-city-label'}>
                {c.name}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ misc UI */

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <div className="v10-faq">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <Reveal key={item.q} delay={i * 0.03} y={14}>
            <div className={`v10-faq-item ${isOpen ? 'open' : ''}`}>
              <button type="button" aria-expanded={isOpen} aria-controls={`v10-faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                <span className="v10-faq-n">{String(i + 1).padStart(2, '0')}</span>
                <span className="v10-faq-q">{item.q}</span>
                <span className="v10-faq-icon" aria-hidden>
                  {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    id={`v10-faq-${i}`}
                    className="v10-faq-a"
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: EASE }}>
                    <p>{item.a}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}

/** Mini A4 invoice used on several sections. */
export function Invoice({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`v10-inv ${compact ? 'is-compact' : ''}`} aria-hidden>
      <div className="v10-inv-top">
        <div>
          <b>Sharma Stationers</b>
          <small>GSTIN 07ABCDE1234F1Z5</small>
        </div>
        <span>TAX INVOICE</span>
      </div>
      <div className="v10-inv-meta">
        <span>INV/25-26/104</span>
        <span>Bright Kids School</span>
      </div>
      <div className="v10-inv-rows">
        {[
          ['Notebooks × 20', '₹900'],
          ['Gel pens × 30', '₹300'],
          ['Geometry box × 4', '₹480'],
        ].map(([a, b]) => (
          <div key={a}>
            <span>{a}</span>
            <b>{b}</b>
          </div>
        ))}
      </div>
      <div className="v10-inv-tax">
        <span>CGST 6% · SGST 6%</span>
        <span>₹201.60</span>
      </div>
      <div className="v10-inv-total">
        <span>Total</span>
        <b>₹1,881.60</b>
      </div>
    </div>
  );
}

/** Glowing link line between two stacked blocks (used on phones, where the SVG networks are hidden). */
export function Wire({ className }: { className?: string }) {
  return <span className={`v10-wire ${className ?? ''}`} aria-hidden />;
}
