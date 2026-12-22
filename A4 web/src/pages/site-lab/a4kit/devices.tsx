/** Device frames (phone, browser, laptop), the real printer photos with paper coming out, a cursor and file icons. */
import { BatteryFull, Lock, Signal, Wifi } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { Doc, type DocKind } from './docs';
import './kit.css';

export function Phone({ children, className = '', style, dark }: { children: ReactNode; className?: string; style?: CSSProperties; dark?: boolean }) {
  return (
    <div className={`a4k a4k-phone ${dark ? 'dark' : ''} ${className}`} style={style}>
      <div className="a4k-phone-scr">
        <div className="a4k-phone-bar" aria-hidden>
          <span>9:41</span>
          <i className="a4k-island" />
          <span className="a4k-phone-icons">
            <Signal size={11} />
            <Wifi size={11} />
            <BatteryFull size={13} />
          </span>
        </div>
        <div className="a4k-phone-body">{children}</div>
      </div>
    </div>
  );
}

export function Browser({
  children,
  url = 'seznik.in/studio',
  className = '',
  style,
  dark,
}: {
  children: ReactNode;
  url?: string;
  className?: string;
  style?: CSSProperties;
  dark?: boolean;
}) {
  return (
    <div className={`a4k a4k-browser ${dark ? 'dark' : ''} ${className}`} style={style}>
      <div className="a4k-browser-bar" aria-hidden>
        <span className="a4k-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="a4k-url">
          <Lock size={10} /> {url}
        </span>
        <span className="a4k-browser-sp" />
      </div>
      <div className="a4k-browser-body">{children}</div>
    </div>
  );
}

export function Laptop({ children, url, className = '', style, dark }: { children: ReactNode; url?: string; className?: string; style?: CSSProperties; dark?: boolean }) {
  return (
    <div className={`a4k a4k-laptop ${className}`} style={style}>
      <div className="a4k-laptop-lid">
        <Browser url={url} dark={dark} className="a4k-laptop-scr">
          {children}
        </Browser>
      </div>
      <div className="a4k-laptop-base" aria-hidden>
        <i />
      </div>
    </div>
  );
}

export type PrinterModel = 'lite' | 'hd';
export const PRINTER_IMG: Record<PrinterModel, { src: string; name: string; alt: string }> = {
  lite: { src: '/printers/a4-lite.webp', name: 'A4 Lite', alt: 'Seznik A4 Lite portable thermal printer, dark grey' },
  hd: { src: '/printers/a4-hd.webp', name: 'A4 HD', alt: 'Seznik A4 HD portable thermal printer, white' },
};

/**
 * The printer photo with an A4 sheet feeding out of its slot. `p` is how much of the page is out (0..1).
 * The sheet hangs below the photo, so the parent needs room underneath (about `p` × printer width).
 */
export function Printer({
  model = 'lite',
  p = 0,
  doc = 'agreement',
  page,
  className = '',
  style,
  busy,
}: {
  model?: PrinterModel;
  p?: number;
  doc?: DocKind;
  page?: ReactNode;
  className?: string;
  style?: CSSProperties;
  busy?: boolean;
}) {
  const info = PRINTER_IMG[model];
  return (
    <div className={`a4k a4k-printer m-${model} ${busy || (p > 0 && p < 1) ? 'busy' : ''} ${className}`} style={{ ...style, '--p': p } as CSSProperties}>
      <img src={info.src} alt={info.alt} draggable={false} />
      <i className="a4k-led" aria-hidden />
      <div className="a4k-pout" aria-hidden>
        <div className="a4k-pout-sheet">{page ?? <Doc kind={doc} />}</div>
      </div>
    </div>
  );
}

/** A mouse pointer placed in % of its positioned parent; `down` shows a click ripple. */
export function Cursor({ x, y, down, hidden }: { x: number; y: number; down?: boolean; hidden?: boolean }) {
  return (
    <span className={`a4k-cursor ${down ? 'down' : ''}`} style={{ left: `${x}%`, top: `${y}%`, opacity: hidden ? 0 : 1 }} aria-hidden>
      <svg viewBox="0 0 24 24" width="18" height="18">
        <path d="M5 3l13 7.5-5.6 1.4L10 18z" />
      </svg>
      <i />
    </span>
  );
}

export type FileKind = 'word' | 'md' | 'image' | 'scan' | 'pdf';
export const FILE_INFO: Record<FileKind, { ext: string; name: string; label: string; color: string }> = {
  word: { ext: 'DOCX', name: 'Leave letter.docx', label: 'Word', color: '#2f6bff' },
  md: { ext: 'MD', name: 'physics-notes.md', label: 'Markdown', color: '#7a5cff' },
  image: { ext: 'JPG', name: 'annual-day.jpg', label: 'Photo', color: '#ff7a2f' },
  scan: { ext: 'SCAN', name: 'form-scan.jpg', label: 'Scanned page', color: '#0fa3a3' },
  pdf: { ext: 'PDF', name: 'document.pdf', label: 'PDF', color: '#e5484d' },
};
export const FILE_DOC: Record<Exclude<FileKind, 'pdf'>, DocKind> = { word: 'letter', md: 'notes', image: 'photo', scan: 'scan' };

/** A file icon with a folded corner and an extension badge. */
export function FileIcon({ kind, className = '', style, name }: { kind: FileKind; className?: string; style?: CSSProperties; name?: boolean }) {
  const f = FILE_INFO[kind];
  return (
    <span className={`a4k a4k-file ${className}`} style={{ ...style, '--fc': f.color } as CSSProperties}>
      <span className="a4k-file-sheet" aria-hidden>
        <i className="a4k-l" />
        <i className="a4k-l" />
        <i className="a4k-l" />
        <b>{f.ext}</b>
      </span>
      {name ? <small>{f.name}</small> : null}
    </span>
  );
}
