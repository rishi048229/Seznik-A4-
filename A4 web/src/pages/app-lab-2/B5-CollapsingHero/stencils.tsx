/**
 * Tattoo stencil line art on a real-looking A4 sheet (same look as the shared A4Thumb), one drawing per design
 * so the gallery does not repeat the shared single stencil.
 */
import type { CSSProperties, ReactNode } from 'react';

const INK = '#141B18';
const TRACE = '#7C4DFF';

const ray = (i: number, n: number, r1: number, r2: number) => {
  const a = (i / n) * Math.PI * 2;
  return `M${30 + Math.cos(a) * r1} ${33 + Math.sin(a) * r1}L${30 + Math.cos(a) * r2} ${33 + Math.sin(a) * r2}`;
};

const ART: Record<string, ReactNode> = {
  k1: (
    <>
      <path d="M30 50c-6-7-7-16 0-26 7 10 6 19 0 26z" />
      <path d="M30 50c-10-1-16-9-17-19 9 2 15 9 17 19zM30 50c10-1 16-9 17-19-9 2-15 9-17 19z" />
      <path d="M30 50c-13 3-21-2-24-10 9-2 18 2 24 10zM30 50c13 3 21-2 24-10-9-2-18 2-24 10z" />
      <path d="M18 56h24M23 60h14" stroke={TRACE} />
    </>
  ),
  k2: (
    <>
      <circle cx="30" cy="33" r="5" />
      <circle cx="30" cy="33" r="10" />
      <circle cx="30" cy="33" r="16" strokeDasharray="2 2.2" />
      {Array.from({ length: 16 }, (_, i) => <path key={i} d={ray(i, 16, 17.5, i % 2 ? 21 : 24)} />)}
      {Array.from({ length: 8 }, (_, i) => <path key={`p${i}`} d={ray(i + 0.5, 8, 5.5, 9.5)} stroke={TRACE} />)}
    </>
  ),
  k3: (
    <>
      <text x="30" y="38" textAnchor="middle" fontFamily="'Segoe Script','Brush Script MT','Snell Roundhand',cursive" fontSize="13" fill={INK} stroke="none">
        Ananya
      </text>
      <path d="M12 44c10 4 26 4 36-2" />
      <path d="M44 41l4 1-2 3" stroke={TRACE} />
    </>
  ),
  k4: (
    <>
      <path d="M18 62C24 44 33 26 46 9" />
      <path d="M46 9c-7 3-15 12-19 24 7-3 13-10 19-24zM46 9c2 9-3 19-13 27 0-8 5-18 13-27z" />
      <path d="M27 33c-3 6-4 11-5 16M33 36c-2 5-5 9-8 12M30 26l-6 2M36 22l-5 1" />
      <path d="M14 64l6-3" stroke={TRACE} />
    </>
  ),
  k5: (
    <>
      <path d="M30 24c3-3 8-1 7 3s-8 5-10 1 3-9 9-9 10 6 7 12-12 8-16 3-3-12 3-15" />
      <path d="M22 26c-4 4-4 11 1 15M38 26c4 4 4 11-1 15" />
      <path d="M30 41v23" />
      <path d="M30 52c-5-4-11-3-13 0 4 3 9 3 13 0zM30 57c5-4 11-3 13 0-4 3-9 3-13 0z" stroke={TRACE} />
    </>
  ),
  k6: (
    <>
      <path d="M4 28c7-7 15 7 22 0s15 7 22 0 9 0 9 0" />
      <path d="M4 40c7-7 15 7 22 0s15 7 22 0 9 0 9 0" />
      {[8, 19, 30, 41, 52].map((x) => (
        <path key={x} d={`M${x - 3} 34l3-5 3 5-3 5z`} fill={INK} stroke="none" />
      ))}
      <path d="M4 46h52" stroke={TRACE} strokeDasharray="3 3" />
    </>
  ),
};

export function StencilSheet({ id, width = 96, mirrored, style }: { id: string; width?: number; mirrored?: boolean; style?: CSSProperties }) {
  return (
    <div
      className="lab2-a4"
      aria-hidden="true"
      style={{ width, height: Math.round(width * 1.414), padding: Math.round(width * 0.09), transform: mirrored ? 'scaleX(-1)' : undefined, transition: 'transform .4s ease', ...style }}>
      <svg viewBox="0 0 60 70" style={{ width: '100%', height: '100%', display: 'block' }} fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        {ART[id] ?? ART.k1}
      </svg>
    </div>
  );
}
