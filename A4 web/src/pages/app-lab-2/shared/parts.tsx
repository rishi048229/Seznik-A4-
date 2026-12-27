/**
 * Shared bits for round-2 designs: phone status bar, mini A4 page thumbnails, printer photo.
 * Designs may restyle around these but should use real-looking A4 pages, not grey boxes.
 */
import type { CSSProperties, ReactNode } from 'react';

/* ------------------------------------------------------------ status bar */

export function StatusBar({ dark, time = '9:41' }: { dark?: boolean; time?: string }) {
  const c = dark ? '#fff' : '#141B18';
  return (
    <div className="lab2-status" style={{ color: c }}>
      <span className="lab2-status-time">{time}</span>
      <span className="lab2-status-icons">
        <svg width="18" height="12" viewBox="0 0 18 12" fill={c}><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round"><path d="M1.5 4.2a9.5 9.5 0 0 1 13 0M4 7a6 6 0 0 1 8 0" /><circle cx="8" cy="10" r="1.2" fill={c} stroke="none" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x="0.5" y="0.5" width="23" height="12" rx="3.5" stroke={c} opacity="0.4" /><rect x="2" y="2" width="17" height="9" rx="2" fill={c} /><path d="M25 4.5v4" stroke={c} strokeWidth="1.5" strokeLinecap="round" opacity="0.5" /></svg>
      </span>
    </div>
  );
}

/* ------------------------------------------------------------ printer photo */

export type PrinterModel = 'lite' | 'hd';
export const PRINTER_PHOTO: Record<PrinterModel, string> = { lite: '/printers/a4-lite.webp', hd: '/printers/a4-hd.webp' };

export function PrinterPhoto({ model = 'lite', height = 64, style }: { model?: PrinterModel; height?: number; style?: CSSProperties }) {
  return <img src={PRINTER_PHOTO[model]} alt={model === 'lite' ? 'Seznik A4 Lite' : 'Seznik A4 HD'} style={{ height, width: 'auto', objectFit: 'contain', display: 'block', ...style }} />;
}

/* ------------------------------------------------------------ A4 thumbnails */

export type PageKind = 'affidavit' | 'invoice' | 'worksheet' | 'resume' | 'labels' | 'notice' | 'certificate' | 'stencil' | 'photo' | 'pdf' | 'letter' | 'colouring';

const Line = ({ w = 100, h = 3, c = '#D6DCD8', mt = 4, style }: { w?: number; h?: number; c?: string; mt?: number; style?: CSSProperties }) => (
  <i style={{ display: 'block', width: `${w}%`, height: h, background: c, borderRadius: 2, marginTop: mt, ...style }} />
);

function Body({ kind }: { kind: PageKind }): ReactNode {
  switch (kind) {
    case 'affidavit':
      return (
        <>
          <Line w={46} h={4} c="#141B18" style={{ margin: '0 auto' }} mt={0} />
          <Line w={30} h={2.5} c="#8A938E" style={{ margin: '3px auto 0' }} />
          <div style={{ border: '1px solid #141B18', height: 10, marginTop: 6, background: 'repeating-linear-gradient(90deg,#E9EDEA 0 6px,#fff 6px 8px)' }} />
          {[96, 100, 92, 100, 88, 97, 64].map((w, i) => <Line key={i} w={w} mt={4} />)}
          <Line w={38} h={3} c="#141B18" mt={8} style={{ marginLeft: 'auto' }} />
          <Line w={26} h={2.5} c="#8A938E" mt={3} style={{ marginLeft: 'auto' }} />
        </>
      );
    case 'invoice':
      return (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <i style={{ width: 14, height: 14, borderRadius: 4, background: '#00B451' }} />
            <Line w={34} h={4} c="#141B18" mt={0} />
          </div>
          <Line w={40} mt={6} />
          <div style={{ marginTop: 6, borderTop: '2px solid #141B18' }} />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ display: 'flex', gap: 3 }}><Line w={60} /><Line w={18} /><Line w={22} c="#B6BDB9" /></div>
          ))}
          <div style={{ marginTop: 6, marginLeft: 'auto', width: '46%', background: '#D9F1E3', height: 9, borderRadius: 2 }} />
        </>
      );
    case 'worksheet':
      return (
        <>
          <Line w={58} h={4} c="#141B18" mt={0} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginTop: 6 }}>
            {['#FFE2D9', '#D9F1E3', '#E4ECFF', '#FFF2C6'].map((c, i) => (
              <div key={i} style={{ background: c, borderRadius: 3, height: 22, display: 'grid', placeItems: 'center', fontSize: 7, fontWeight: 800, color: '#2F3431' }}>{['A', 'B', 'C', 'D'][i]}</div>
            ))}
          </div>
          {[90, 100, 80].map((w, i) => <Line key={i} w={w} mt={5} c="#E1E6E3" />)}
        </>
      );
    case 'resume':
      return (
        <div style={{ display: 'flex', gap: 5 }}>
          <div style={{ width: '32%', background: '#EEF2EF', borderRadius: 2, padding: 3 }}>
            <i style={{ display: 'block', width: 16, height: 16, borderRadius: '50%', background: '#B6E6CA', margin: '0 auto' }} />
            {[80, 60, 70, 50].map((w, i) => <Line key={i} w={w} mt={4} h={2.5} />)}
          </div>
          <div style={{ flex: 1 }}>
            <Line w={70} h={4} c="#141B18" mt={0} />
            <Line w={44} h={2.5} c="#00B451" />
            {[100, 92, 96, 70, 100, 84].map((w, i) => <Line key={i} w={w} mt={4} />)}
          </div>
        </div>
      );
    case 'labels':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} style={{ border: '1px solid #D6DCD8', borderRadius: 3, height: 15, padding: 2 }}>
              <Line w={70} h={2.5} c="#141B18" mt={0} />
              <Line w={50} h={2} mt={2} />
            </div>
          ))}
        </div>
      );
    case 'notice':
      return (
        <>
          <div style={{ background: '#141B18', height: 12, borderRadius: 2 }} />
          <Line w={60} h={5} c="#C93D26" mt={6} style={{ margin: '6px auto 0' }} />
          {[100, 94, 100, 86, 98, 72].map((w, i) => <Line key={i} w={w} mt={4} />)}
        </>
      );
    case 'certificate':
      return (
        <div style={{ border: '2px solid #E3B341', borderRadius: 3, padding: 4, height: '100%', boxSizing: 'border-box', textAlign: 'center' }}>
          <i style={{ display: 'block', width: 14, height: 14, borderRadius: '50%', background: '#FFE2A6', margin: '0 auto' }} />
          <Line w={60} h={4} c="#141B18" style={{ margin: '5px auto 0' }} />
          <Line w={80} style={{ margin: '5px auto 0' }} />
          <Line w={70} style={{ margin: '4px auto 0' }} />
        </div>
      );
    case 'stencil':
      return (
        <svg viewBox="0 0 60 70" style={{ width: '100%', height: '100%' }} fill="none" stroke="#141B18" strokeWidth="1.4" strokeLinecap="round">
          <path d="M30 8c-8 6-14 14-14 24 0 9 6 16 14 16s14-7 14-16c0-10-6-18-14-24z" />
          <path d="M30 18v28M22 30c4 2 12 2 16 0M24 40c4 2 8 2 12 0" />
          <path d="M14 56c6-4 26-4 32 0M18 62c4-2 20-2 24 0" stroke="#7C4DFF" />
        </svg>
      );
    case 'colouring':
      return (
        <svg viewBox="0 0 60 70" style={{ width: '100%', height: '100%' }} fill="none" stroke="#141B18" strokeWidth="1.3">
          <circle cx="30" cy="26" r="12" /><circle cx="25" cy="23" r="1.4" fill="#141B18" /><circle cx="35" cy="23" r="1.4" fill="#141B18" />
          <path d="M24 30c4 3 8 3 12 0M18 18l-4-6M42 18l4-6M16 60c2-12 26-12 28 0" />
        </svg>
      );
    case 'photo':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, height: '100%' }}>
          {['#B6E6CA', '#FFE2D9', '#E4ECFF', '#FFF2C6'].map((c, i) => (
            <div key={i} style={{ background: `linear-gradient(160deg, ${c}, #fff)`, borderRadius: 2, position: 'relative' }}>
              <i style={{ position: 'absolute', left: '30%', top: '25%', width: '40%', height: '40%', borderRadius: '50%', background: '#ffffffaa' }} />
            </div>
          ))}
        </div>
      );
    case 'letter':
      return (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><Line w={30} h={4} c="#00B451" mt={0} /><Line w={22} mt={0} /></div>
          <Line w={36} mt={8} /><Line w={28} />
          {[100, 96, 100, 90, 100, 60].map((w, i) => <Line key={i} w={w} mt={4} />)}
        </>
      );
    default:
      return (
        <>
          <Line w={64} h={4} c="#141B18" mt={0} />
          {[100, 92, 100, 96, 88, 100, 70].map((w, i) => <Line key={i} w={w} mt={4} />)}
        </>
      );
  }
}

/** A real-looking A4 sheet (1 : 1.414). Width in px; height follows. */
export function A4Thumb({ kind, width = 84, style, className }: { kind: PageKind; width?: number; style?: CSSProperties; className?: string }) {
  return (
    <div
      className={`lab2-a4${className ? ` ${className}` : ''}`}
      style={{ width, height: Math.round(width * 1.414), padding: Math.max(5, Math.round(width * 0.09)), ...style }}
      aria-hidden="true">
      <Body kind={kind} />
    </div>
  );
}
