/**
 * Line-art tattoo stencils drawn for B6 (same set as B3, kept per-folder), shown on a real-looking A4 sheet (same .lab2-a4 style as A4Thumb).
 * "feather" uses the shared A4Thumb stencil so the gallery stays tied to the shared page set.
 */
import type { CSSProperties, ReactNode } from 'react';

import { A4Thumb } from '../shared/parts';

export type StencilArt = 'lotus' | 'mandala' | 'script' | 'feather' | 'rose' | 'moon';

const INK = '#141B18';
const VIO = '#7C4DFF';

const ART: Record<Exclude<StencilArt, 'feather'>, ReactNode> = {
  lotus: (
    <g fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M30 18c-5 6-5 16 0 24 5-8 5-18 0-24z" />
      <path d="M30 42c-7-3-12-10-12-19 6 2 10 7 12 13" />
      <path d="M30 42c7-3 12-10 12-19-6 2-10 7-12 13" />
      <path d="M30 42c-10 1-17-4-20-11 6-1 12 1 16 5" />
      <path d="M30 42c10 1 17-4 20-11-6-1-12 1-16 5" />
      <path d="M14 47c10-3 22-3 32 0" stroke={VIO} />
      <path d="M20 52c6-2 14-2 20 0" stroke={VIO} />
      <circle cx="30" cy="12" r="1.2" fill={INK} stroke="none" />
      <circle cx="30" cy="7.5" r="0.8" fill={INK} stroke="none" />
    </g>
  ),
  mandala: (
    <g fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round">
      <circle cx="30" cy="34" r="5" />
      <circle cx="30" cy="34" r="10" />
      <circle cx="30" cy="34" r="19" strokeDasharray="1 2.2" stroke={VIO} />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k * Math.PI) / 6;
        const x1 = 30 + Math.cos(a) * 10;
        const y1 = 34 + Math.sin(a) * 10;
        const x2 = 30 + Math.cos(a) * 16.5;
        const y2 = 34 + Math.sin(a) * 16.5;
        const cx = 30 + Math.cos(a + 0.26) * 14;
        const cy = 34 + Math.sin(a + 0.26) * 14;
        return <path key={k} d={`M${x1.toFixed(1)} ${y1.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`} />;
      })}
      {Array.from({ length: 8 }, (_, k) => {
        const a = (k * Math.PI) / 4;
        return <circle key={k} cx={(30 + Math.cos(a) * 7.5).toFixed(1)} cy={(34 + Math.sin(a) * 7.5).toFixed(1)} r="0.9" fill={INK} stroke="none" />;
      })}
    </g>
  ),
  script: (
    <g fill="none" stroke={INK} strokeLinecap="round">
      <text x="30" y="36" textAnchor="middle" fontFamily="'Brush Script MT','Segoe Script',cursive" fontStyle="italic" fontSize="15" fill={INK} stroke="none">
        Ananya
      </text>
      <path d="M12 42c8 3 28 3 36 0" strokeWidth="1" stroke={VIO} />
      <path d="M26 46.5c2 1 6 1 8 0" strokeWidth="1" />
      <path d="m30 20 1.4 2.8 3 .4-2.2 2.1.5 3-2.7-1.4-2.7 1.4.5-3-2.2-2.1 3-.4z" strokeWidth="0.9" />
    </g>
  ),
  rose: (
    <g fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M30 22c3 0 5 2 5 4.5S33 31 30 31s-4.5-1.8-4.5-4 1.5-3.5 3.5-3.5 2.5 1.2 2.5 2.5" />
      <path d="M24 25c-3 3-3 9 1 11.5S35 39 37 35s1-9-2.5-11" />
      <path d="M21 28c-1 6 2 12 9 12.5s11-4 10.5-10" />
      <path d="M30 40.5V58" />
      <path d="M30 48c-4-3-8-3-11 0 3 2 7 2 11 0zM30 52c4-3 8-3 11 0-3 2-7 2-11 0z" stroke={VIO} />
    </g>
  ),
  moon: (
    <g fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M36 16a16 16 0 1 0 6 28 13 13 0 1 1-6-28z" />
      <path d="m42 22 .9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9zM46 34l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z" />
      <path d="M14 56c4-2 8 2 12 0s8 2 12 0 8 2 10 0" stroke={VIO} />
      <path d="M18 61c4-2 8 2 12 0s8 2 10 0" stroke={VIO} />
    </g>
  ),
};

/** An A4 sheet with a stencil on it. Width in px. */
export function StencilSheet({ art, width = 96, mirrored, style }: { art: StencilArt; width?: number; mirrored?: boolean; style?: CSSProperties }) {
  if (art === 'feather') return <A4Thumb kind="stencil" width={width} style={{ transform: mirrored ? 'scaleX(-1)' : undefined, ...style }} />;
  return (
    <div className="lab2-a4" style={{ width, height: Math.round(width * 1.414), padding: Math.max(5, Math.round(width * 0.09)), ...style }} aria-hidden="true">
      <svg viewBox="0 0 60 70" style={{ width: '100%', height: '100%', transform: mirrored ? 'scaleX(-1)' : undefined }}>
        {ART[art]}
      </svg>
    </div>
  );
}
