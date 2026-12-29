/** Small SVG helpers shared by the six families. Every icon is drawn by hand on a 48 x 48 grid. */
import { useId, type CSSProperties, type ReactNode } from 'react';

export const SUBJECTS = [
  ['print', 'Print'], ['pdf', 'PDF editor'], ['convert', 'Convert'], ['scan', 'Scan'],
  ['canvas', 'Canvas'], ['templates', 'Templates'], ['idphotos', 'ID photos'], ['extract', 'Extract text'],
  ['bills', 'Bills'], ['resume', 'Resume'], ['kids', 'Kids sheets'], ['study', 'Study'],
  ['agreements', 'Agreements'], ['connect', 'Connect printer'], ['cloud', 'Cloud sync'], ['search', 'Search'],
] as const;
export type Subject = (typeof SUBJECTS)[number][0];

export const STATES = {
  printer: ['Ready', 'Printing', 'Printed', 'Problem'],
  save: ['Save', 'Saving', 'Saved'],
  bluetooth: ['Off', 'Searching', 'Connected'],
  cloud: ['Waiting', 'Syncing', 'Synced'],
  lock: ['Locked', 'Unlocked'],
} as const;
export type StateKey = keyof typeof STATES;

export interface Family {
  id: string;
  n: number;
  name: string;
  why: string;
  icons: Record<Subject, ReactNode>;
  /** Drawings that change with a state number (index into STATES). */
  live: Record<StateKey, (s: number) => ReactNode>;
  /** Wraps the drawing (family 2 punches its details out with a mask). */
  Wrap?: (p: { children: ReactNode }) => ReactNode;
  /** Icon size inside a 64 px Home tile. */
  inTile: number;
}

const paint = (c: string) => (c === 'none' || c.startsWith('url') || c.startsWith('#') ? c : `var(--${c})`);

export const F = ({ d, c, o }: { d: string; c: string; o?: number }) => <path d={d} fill={paint(c)} opacity={o} />;
export const R = ({ b, r = 0, c }: { b: [number, number, number, number]; r?: number; c: string }) => (
  <rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} rx={r} fill={paint(c)} />
);
export const C = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => <circle cx={x} cy={y} r={r} fill={paint(c)} />;
export const L = ({ d, c, w = 4, sharp, fill = 'none' }: { d: string; c: string; w?: number; sharp?: boolean; fill?: string }) => (
  <path d={d} fill={paint(fill)} stroke={paint(c)} strokeWidth={w} strokeLinecap={sharp ? 'butt' : 'round'} strokeLinejoin={sharp ? 'miter' : 'round'} />
);
export const G = ({ x = 0, y = 0, k = 1, a = 0, children }: { x?: number; y?: number; k?: number; a?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}>{children}</g>
);

/** A page outline with its top right corner cut for the fold. */
export const page = (x: number, y: number, w: number, h: number, r: number, f: number) =>
  `M${x + r} ${y}H${x + w - f}L${x + w} ${y + f}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}z`;
export const fold = (x: number, y: number, w: number, f: number, r = 2) =>
  `M${x + w - f} ${y}V${y + f - r}a${r} ${r} 0 0 0 ${r} ${r}H${x + w}z`;
export const bust = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0z`;

export const RUNE = 'M-5 -5L5 5L0 10V-10L5 -5L-5 5';
export const RUPEE = 'M-6 -8H6M-6 -3H6M-6 -8H-2.5a5 5 0 0 1 0 10H-6L2.5 9';
export const TEE = 'M-7 -8H7V-3.4H2.5V8H-2.5V-3.4H-7z';
export const CLOUD = 'M14 39A9.7 9.7 0 0 1 12.2 19.8 12.6 12.6 0 0 1 36.6 21 9.1 9.1 0 0 1 35 39z';
export const RECEIPT = 'M10 8a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v36l-4.7-3.4L28.7 44 24 40.6 19.3 44l-4.6-3.4L10 44z';

/** A group that eases between places. */
export const M = ({ x = 0, y = 0, a = 0, k = 1, o = 1, at = [24, 24], run, children }: {
  x?: number; y?: number; a?: number; k?: number; o?: number; at?: [number, number]; run?: string | false; children: ReactNode;
}) => {
  const origin = `${at[0]}px ${at[1]}px`;
  const style: CSSProperties = { transform: `translate(${x}px, ${y}px) rotate(${a}deg) scale(${k})`, opacity: o, transformOrigin: origin };
  return (
    <g className="il-m" style={style}>
      {run ? <g className={`il-run-${run}`} style={{ transformOrigin: origin }}>{children}</g> : children}
    </g>
  );
};
/** Pops a part in and out. */
export const V = ({ on, at, run, children }: { on: boolean; at?: [number, number]; run?: string | false; children: ReactNode }) => (
  <M o={on ? 1 : 0} k={on ? 1 : 0.4} at={at} run={on && run}>{children}</M>
);

const useSafeId = () => `il${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

/** Shows only what is inside the box: paper sliding out of a slot. */
export function Clip({ b, children }: { b: [number, number, number, number]; children: ReactNode }) {
  const id = useSafeId();
  return (
    <>
      <clipPath id={id}><rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} /></clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </>
  );
}

/** Family 2: white parts are ink, black parts are holes that let any background through. */
export function Punch({ children }: { children: ReactNode }) {
  const id = useSafeId();
  return (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x="-6" y="-6" width="60" height="60">{children}</mask>
      <rect x="-6" y="-6" width="60" height="60" fill="var(--g)" mask={`url(#${id})`} />
    </>
  );
}
