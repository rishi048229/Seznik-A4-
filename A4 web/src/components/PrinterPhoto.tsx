/**
 * Product photo of a Seznik A4 printer (A4 web/public/printers/<model>.webp, see the README there).
 *
 * The photos are front-on cut-outs of the printer bar with the paper slot on the front face. `feed`
 * renders its content in a layer that starts at the slot and hangs below the printer, clipped at the
 * slot line, so a sheet can slide out of the slot (see AnywhereScene). If a photo fails to load, a drawn
 * illustration of the model is shown instead (and the feed layer is hidden, since the drawing's slot
 * is elsewhere).
 */
import { motion, useReducedMotion } from 'motion/react';
import { useId, useState, type ReactNode } from 'react';

import type { PrinterFamily } from '~/lib/printer';

import './printer-photo.css';

export type PrinterPhotoModel = 'a4-lite' | 'a4-hd';

export const PRINTER_PHOTO_INFO: Record<
  PrinterPhotoModel,
  {
    name: string;
    family: string;
    src: string;
    /** Photo width / height. */
    aspect: number;
    /** Paper slot on the front face, as fractions of the photo: top edge and left/right ends. */
    slot: { y: number; x0: number; x1: number };
  }
> = {
  'a4-lite': { name: 'Seznik A4 Lite', family: 'Seznik_A4lite series', src: '/printers/a4-lite.webp', aspect: 2000 / 459, slot: { y: 0.81, x0: 0.145, x1: 0.855 } },
  'a4-hd': { name: 'Seznik A4 HD', family: 'A80 / A80H series', src: '/printers/a4-hd.webp', aspect: 2000 / 655, slot: { y: 0.765, x0: 0.117, x1: 0.883 } },
};

/** Which photo to show for a connected (or chosen) printer. Other printers have no photo. */
export function photoModelFor(family: PrinterFamily | null | undefined): PrinterPhotoModel | null {
  return family === 'a4-lite' || family === 'a4-hd' ? family : null;
}

export function PrinterPhoto({
  model,
  className,
  float = false,
  stage = true,
  feed,
  feedDepth = '160%',
  children,
}: {
  model: PrinterPhotoModel;
  className?: string;
  /** Gentle bobbing loop (off with reduced motion). */
  float?: boolean;
  /** Soft tinted stage and contact shadow behind the printer, so the white A4 HD shows on light backgrounds and the black A4 Lite on dark ones. */
  stage?: boolean;
  /** Content that comes out of the paper slot (e.g. a sheet animating downward). Clipped at the slot line. */
  feed?: ReactNode;
  /** How far below the slot the feed layer reaches, relative to the photo's height. */
  feedDepth?: string;
  /** Extra layers on top (chips, badges). */
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');
  const info = PRINTER_PHOTO_INFO[model];
  const bob = float && !reduce;
  const slot = info.slot;

  return (
    <figure className={`pp ${stage ? 'pp-stage-on' : ''} ${className ?? ''}`} data-model={model} data-state={state}>
      <motion.div
        className="pp-stage"
        animate={bob ? { y: [0, -6, 0] } : undefined}
        transition={bob ? { duration: 4.5, repeat: Infinity, ease: 'easeInOut' } : undefined}>
        {state === 'missing' ? (
          <PrinterDrawing model={model} />
        ) : (
          <div className="pp-frame" style={{ aspectRatio: String(info.aspect) }}>
            <span className="pp-shadow" aria-hidden />
            <img
              className={`pp-img ${state === 'ok' ? 'on' : ''}`}
              src={info.src}
              alt={info.name}
              width={2000}
              height={Math.round(2000 / info.aspect)}
              decoding="async"
              draggable={false}
              onLoad={(e) => setState(e.currentTarget.naturalWidth > 0 ? 'ok' : 'missing')}
              onError={() => setState('missing')}
            />
            {feed ? (
              <div
                className="pp-feed"
                aria-hidden
                style={{ top: `${slot.y * 100}%`, left: `${slot.x0 * 100}%`, width: `${(slot.x1 - slot.x0) * 100}%`, height: feedDepth }}>
                {feed}
              </div>
            ) : null}
          </div>
        )}
      </motion.div>
      {children}
    </figure>
  );
}

/** Drawn stand-in, shown only when the photo cannot be loaded. */
export function PrinterDrawing({ model }: { model: PrinterPhotoModel }) {
  const uid = useId().replace(/:/g, '');
  const lite = model === 'a4-lite';
  const body = lite ? ['#4a5550', '#1b221f'] : ['#ffffff', '#dfe6e2'];
  const word = lite ? '#d9f1e3' : '#4f5753';
  return (
    <svg className="pp-drawing" viewBox="0 0 400 110" role="img" aria-label={`${PRINTER_PHOTO_INFO[model].name} (illustration)`}>
      <defs>
        <linearGradient id={`b-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={body[0]} />
          <stop offset="1" stopColor={body[1]} />
        </linearGradient>
      </defs>
      <ellipse cx="200" cy="104" rx="186" ry="5" fill="#003a1a" opacity="0.16" />
      <rect x="6" y="8" width="388" height="92" rx="20" fill={`url(#b-${uid})`} />
      <rect x="10" y="10" width="380" height="54" rx="16" fill="#ffffff" opacity={lite ? 0.06 : 0.5} />
      <rect x="58" y="80" width="284" height="5" rx="2.5" fill="#0b100d" />
      <circle cx="44" cy="30" r="9" fill="none" stroke="#00e066" strokeWidth="3" />
      <text x="356" y="35" fontSize="16" fontWeight="900" fill={word} textAnchor="end" fontFamily="Switzer, Inter, sans-serif">
        SEZNIK
      </text>
    </svg>
  );
}
