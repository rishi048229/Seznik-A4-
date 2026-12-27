/**
 * B4 local bits: extra line icons in the app style (24 x 24, 1.8 stroke, round caps) and tattoo stencil line art.
 * (A copy of the B1 set so each design folder stands alone.)
 */
import type { CSSProperties } from 'react';

const C = (cx: number, cy: number, r: number) => `M${cx + r} ${cy}a${r} ${r} 0 1 1-${2 * r} 0 ${r} ${r} 0 0 1 ${2 * r} 0z`;

const PATHS = {
  mic: ['M12 3.5a3 3 0 0 0-3 3V12a3 3 0 0 0 6 0V6.5a3 3 0 0 0-3-3z', 'M5.8 11.2a6.2 6.2 0 0 0 12.4 0M12 17.6v3'],
  bell: ['M6.2 16.4V11a5.8 5.8 0 0 1 11.6 0v5.4l1.6 2.1H4.6z', 'M10 20.6a2.1 2.1 0 0 0 4 0'],
  chevR: ['M9.5 6l6 6-6 6'],
  chevD: ['M6.5 9.5l5.5 5.5 5.5-5.5'],
  arrowR: ['M5 12h14M13.5 6.5 19 12l-5.5 5.5'],
  info: [C(12, 12, 8.6), 'M12 11v5.2M12 7.8v.1'],
  star: ['M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z'],
  sparkle: ['M11 3.5l1.7 4.9 4.9 1.7-4.9 1.7L11 16.7l-1.7-4.9-4.9-1.7 4.9-1.7z', 'M18.2 14.6l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z'],
  globe: [C(12, 12, 8.6), 'M3.4 12h17.2M12 3.4c2.9 3.4 2.9 13.8 0 17.2M12 3.4c-2.9 3.4-2.9 13.8 0 17.2'],
  gear: [C(12, 12, 3), 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'],
  filter: ['M4 7h16M7 12h10M10 17h4'],
  clock: [C(12, 12, 8.6), 'M12 7.5V12l3 2'],
  mirror: ['M12 3.5v17', 'M9 7.5 4 16.5h5z', 'M15 7.5l5 9h-5z'],
  refresh: ['M19.5 11.2a7.6 7.6 0 1 0-2.2 5.6', 'M19.6 5v6h-6'],
  cloud: ['M7.2 18.2h10.3a3.9 3.9 0 0 0 .6-7.8 5.9 5.9 0 0 0-11.3 1.4 3.2 3.2 0 0 0 .4 6.4z'],
  help: [C(12, 12, 8.6), 'M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M12 16.8v.1'],
  lang: ['M4 6h9M8.5 4v2M6 6c.6 3.4 2.6 6 5.6 7.4M11 6c-.6 3.4-2.6 6-5.8 7.6', 'M12.5 20l3.8-9 3.8 9M13.8 17h5'],
  signout: ['M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14', 'M10 8l-4 4 4 4M6.2 12H16'],
  paper: ['M6.5 3.8h11v16.4l-2.8-1.8-2.7 1.8-2.7-1.8-2.8 1.8z', 'M9.5 8.5h5M9.5 12h3.5'],
  ruler: ['M3.5 16.4 16.4 3.5l4.1 4.1L7.6 20.5z', 'M7.4 12.6l1.9 1.9M10.3 9.7l1.9 1.9M13.2 6.8l1.9 1.9'],
  lock: ['M6.5 11h11v8.5h-11z', 'M8.8 11V8.2a3.2 3.2 0 0 1 6.4 0V11'],
  x: ['M6.5 6.5l11 11M17.5 6.5l-11 11'],
  dots: ['M6 12h.01M12 12h.01M18 12h.01'],
  shield: ['M12 3.5l7 2.6v5.3c0 4.4-3 7.8-7 9.1-4-1.3-7-4.7-7-9.1V6.1z', 'M9 12l2.2 2.2L15.2 10'],
  wifi: ['M4 9.5a11.5 11.5 0 0 1 16 0M7 12.8a7.2 7.2 0 0 1 10 0M10 16a3 3 0 0 1 4 0'],
  pin: ['M9.2 3.8h5.6l-.9 5.4 3.1 3v1.9H7v-1.9l3.1-3z', 'M12 14.1v6.1'],
  folder: ['M3.6 7.2a1.6 1.6 0 0 1 1.6-1.6h4.1l2 2.4h7.5a1.6 1.6 0 0 1 1.6 1.6v7.8a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6z'],
  vdots: ['M12 6h.01M12 12h.01M12 18h.01'],
  updown: ['M8 9.5l4-4 4 4M8 14.5l4 4 4-4'],
  check: ['M5.5 12.5l4.2 4.2 8.8-9'],
  plus: ['M12 5.5v13M5.5 12h13'],
  trash: ['M5 7h14M9.5 7V5h5v2M7 7l.8 12.2a1 1 0 0 0 1 .8h6.4a1 1 0 0 0 1-.8L17 7'],
  copy: ['M8.5 8.5h10v11h-10z', 'M15.5 8.5v-4h-10v11h3'],
  minus: ['M6 12h12'],
} as const;

export type IcName = keyof typeof PATHS;

export function Ic({ name, size = 20, color = 'currentColor', sw = 1.8, style }: { name: IcName; size?: number; color?: string; sw?: number; style?: CSSProperties }) {
  const dots = name === 'dots' || name === 'vdots';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={dots ? 3 : sw} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none', ...style }} aria-hidden="true">
      {PATHS[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------ tattoo stencils */

export type StencilArt = 'lotus' | 'mandala' | 'script' | 'feather' | 'rose' | 'wave';

export const STENCILS: { id: string; title: string; style: string; art: StencilArt; cm: number }[] = [
  { id: 'k1', title: 'Lotus line', style: 'Fine line', art: 'lotus', cm: 8 },
  { id: 'k2', title: 'Mandala sun', style: 'Mandala', art: 'mandala', cm: 12 },
  { id: 'k3', title: 'Script name', style: 'Lettering', art: 'script', cm: 10 },
  { id: 'k4', title: 'Feather', style: 'Fine line', art: 'feather', cm: 14 },
  { id: 'k5', title: 'Rose bud', style: 'Floral', art: 'rose', cm: 9 },
  { id: 'k6', title: 'Ocean wave', style: 'Minimal', art: 'wave', cm: 7 },
];

const PETALS = Array.from({ length: 12 }, (_, i) => i * 30);

export function StencilSvg({ art, accent = '#7C4DFF' }: { art: StencilArt; accent?: string }) {
  const common = { viewBox: '0 0 60 70', fill: 'none', stroke: '#141B18', strokeWidth: 1.3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, style: { width: '100%', height: '100%', display: 'block' } };
  switch (art) {
    case 'lotus':
      return (
        <svg {...common}>
          <path d="M30 47c-6-6-8-15 0-27 8 12 6 21 0 27z" />
          <path d="M30 47c-9-2-15-9-15-19 7 2 12 8 15 19zM30 47c9-2 15-9 15-19-7 2-12 8-15 19z" />
          <path d="M30 47c-11 1-19-3-22-10 8-1 15 3 22 10zM30 47c11 1 19-3 22-10-8-1-15 3-22 10z" />
          <path d="M30 26v15" strokeDasharray="1 2.4" stroke={accent} />
          <path d="M17 54c8-3 18-3 26 0M22 59c5-1.5 11-1.5 16 0" stroke={accent} />
        </svg>
      );
    case 'mandala':
      return (
        <svg {...common}>
          <circle cx="30" cy="35" r="5" />
          <circle cx="30" cy="35" r="11" />
          <circle cx="30" cy="35" r="22" strokeDasharray="1 2.6" stroke={accent} />
          {PETALS.map((a) => (
            <ellipse key={a} cx="30" cy="18.5" rx="3.2" ry="6" transform={`rotate(${a} 30 35)`} />
          ))}
          {PETALS.map((a) => (
            <circle key={`d${a}`} cx="30" cy="9.5" r="0.9" fill="#141B18" transform={`rotate(${a + 15} 30 35)`} />
          ))}
        </svg>
      );
    case 'script':
      return (
        <svg {...common}>
          <text x="30" y="38" textAnchor="middle" fontSize="17" fontStyle="italic" fontFamily="'Brush Script MT', 'Segoe Script', cursive" fill="#141B18" stroke="none">
            Aarav
          </text>
          <path d="M12 44c10 4 26 4 36-2" stroke={accent} />
          <path d="M44 41.5l4 .5-2.5 3" stroke={accent} />
          <path d="M26 52l4-4 4 4-4 4z" />
        </svg>
      );
    case 'feather':
      return (
        <svg {...common}>
          <path d="M42 9c-15 5-23 20-22 38l1 5c11-7 21-22 21-43z" />
          <path d="M19 62l12-34" />
          <path d="M24 46l-6-3M26 40l-7-2M28 34l-6-1M33 38l6-4M31 44l6-2M35 31l5-4" stroke={accent} />
        </svg>
      );
    case 'rose':
      return (
        <svg {...common}>
          <path d="M30 30c3-2 6 1 3 4s-8 0-7-4 7-7 11-3 3 10-4 12-12-2-12-8 5-12 12-12" />
          <path d="M19 30c-1 8 4 14 11 14s12-6 11-14" />
          <path d="M30 44v16" />
          <path d="M30 52c-5-1-9-4-10-8 5 0 9 3 10 8zM30 56c4-1 8-4 9-8-5 0-8 3-9 8z" stroke={accent} />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="40" cy="22" r="6" stroke={accent} />
          <path d="M9 44c5-9 13-11 18-4 3 4 8 4 10-1 1.5-3.5-1-7-4.5-6" />
          <path d="M9 50c8-4 13-1 18 1s12 2 20-3M13 56c7-2 13 0 18 1s9 0 13-2" />
        </svg>
      );
  }
}

/** A white A4 sheet with a stencil on it; `scale` shrinks the art (size on paper), `mirror` flips it. */
export function StencilSheet({ art, width = 96, scale = 1, mirror = false, style }: { art: StencilArt; width?: number; scale?: number; mirror?: boolean; style?: CSSProperties }) {
  return (
    <div className="lab2-a4" style={{ width, height: Math.round(width * 1.414), padding: Math.round(width * 0.1), position: 'relative', ...style }} aria-hidden="true">
      <div style={{ width: '100%', height: '100%', transform: `scale(${(mirror ? -1 : 1) * scale}, ${scale})`, transition: 'transform 0.35s cubic-bezier(.2,.8,.2,1)' }}>
        <StencilSvg art={art} />
      </div>
    </div>
  );
}
