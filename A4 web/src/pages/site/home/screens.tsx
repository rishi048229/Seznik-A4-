/** The real printer photos with a page coming out, and the file badges of the home page. App screens are in Devices.tsx. */
import type { CSSProperties } from 'react';

import { PRINTER_PHOTO_INFO, type PrinterPhotoModel } from '~/components/PrinterPhoto';

import { Sheet, type DocKind } from './docs';

export const PRINTERS = {
  'a4-lite': { ...PRINTER_PHOTO_INFO['a4-lite'], led: { x: 0.106, y: 0.27 } },
  'a4-hd': { ...PRINTER_PHOTO_INFO['a4-hd'], led: { x: 0.183, y: 0.33 } },
};
export type PrinterModel = PrinterPhotoModel;

/** The printer photo with a sheet sliding out of its slot. `p` is how far the sheet is out (0..1). */
export function PrinterFeed({
  model = 'a4-lite',
  p,
  kind,
  fill,
  busy,
  page,
  className,
  style,
}: {
  model?: PrinterModel;
  p: number;
  kind: DocKind;
  fill?: Record<string, string>;
  busy?: boolean;
  /** A picture of a real page, in place of the drawn sheet. */
  page?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const info = PRINTERS[model];
  return (
    <div className={`s-pf ${className ?? ''}`} style={{ aspectRatio: String(info.aspect), ...style }}>
      <span className="s-pf-shadow" aria-hidden />
      <img src={info.src} alt={info.name} width={2000} height={Math.round(2000 / info.aspect)} draggable={false} />
      {busy ? <span className="s-pf-led" style={{ left: `${info.led.x * 100}%`, top: `${info.led.y * 100}%` }} aria-hidden /> : null}
      <div
        className="s-pf-feed"
        aria-hidden
        style={{ top: `${info.slot.y * 100}%`, left: `${info.slot.x0 * 100}%`, width: `${(info.slot.x1 - info.slot.x0) * 100}%` }}>
        <div className="s-pf-paper" style={{ transform: `translateY(${(p - 1) * 8}%)`, clipPath: `inset(0 0 ${(1 - p) * 100}% 0)` }}>
          {page ? <img src={page} alt="" width={794} height={1123} loading="lazy" draggable={false} /> : <Sheet kind={kind} fill={fill} />}
          {p > 0 && p < 1 ? <span className="s-pf-edge" style={{ top: `${p * 100}%` }} /> : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ small bits */

export const EXT_COLOR: Record<string, string> = {
  DOCX: '#2f6fd6',
  MD: '#334155',
  TXT: '#5b6470',
  JPG: '#d9822b',
  PNG: '#c2671b',
  PDF: '#d64545',
  XLSX: '#1d8a4e',
  CSV: '#1d8a4e',
  HTML: '#e0601f',
  TPL: '#007a36',
  SCAN: '#6b4fd1',
  IMG: '#d9822b',
  ID: '#0e7490',
};

export function FileIcon({ ext, size = 40 }: { ext: string; size?: number }) {
  return (
    <span className="s-file" style={{ width: size, height: size * 1.25, ['--c' as string]: EXT_COLOR[ext] ?? '#334155' }}>
      <span className="s-file-fold" />
      <b style={{ fontSize: size * 0.24, marginBottom: size * 0.18 }}>{ext}</b>
    </span>
  );
}

export function fillFor(kind: DocKind, values: string[]): Record<string, string> {
  if (kind === 'certificate') return { name: values[0], place: values[1] };
  if (kind === 'notice') return { ref: values[0], name: values[1] };
  if (kind === 'worksheet') return { name: values[0] };
  if (kind === 'offer') return { item: values[0], price: values[1] };
  return {};
}
