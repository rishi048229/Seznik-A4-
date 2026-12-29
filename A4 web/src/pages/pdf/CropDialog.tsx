import { Maximize, ScanLine } from '~/components/icons/glyph';
import { useEffect, useRef, useState } from 'react';

import type { PreparedImage } from '~/lib/pdf/images';
import { findPage, isConvex, quadArea, WHOLE, type Corners } from '~/lib/pdf/scan-page';

const NAMES = ['Top left', 'Top right', 'Bottom right', 'Bottom left'];
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Sets the four corners of the page in a photo, by finger, mouse or arrow keys. */
export function CropDialog({ image, corners, onClose, onApply }: { image: PreparedImage; corners: Corners | null; onClose: () => void; onApply: (corners: Corners | null) => void }) {
  const [at, setAt] = useState<Corners>(corners ?? WHOLE);
  const [note, setNote] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function set(i: number, x: number, y: number) {
    setNote('');
    setAt((cur) => cur.map((p, k) => (k === i ? { x: clamp(x), y: clamp(y) } : p)) as Corners);
  }
  const ok = isConvex(at) && quadArea(at) > 0.02;
  const whole = at.every((p, i) => p.x === WHOLE[i].x && p.y === WHOLE[i].y);

  return (
    <div className="pdf-overlay" role="dialog" aria-modal="true" aria-labelledby="pdf-crop-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pdf-panel pdf-crop">
        <h2 id="pdf-crop-title">Crop to the page</h2>
        <p>Drag the corners onto the corners of the paper. It is straightened for you.</p>
        <div ref={box} className="pdf-crop-photo" style={{ aspectRatio: `${image.width} / ${image.height}`, width: `min(100%, calc(56vh * ${image.width / image.height}))` }}>
          <img src={image.url} alt="" draggable={false} />
          <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
            <path d={`M0 0H1V1H0Z M${at.map((p) => `${p.x} ${p.y}`).join('L')}Z`} fillRule="evenodd" className="shade" />
            <polygon points={at.map((p) => `${p.x},${p.y}`).join(' ')} className={ok ? 'edge' : 'edge bad'} />
          </svg>
          {at.map((p, i) => (
            <button
              key={NAMES[i]}
              ref={i === 0 ? first : undefined}
              type="button"
              aria-label={`${NAMES[i]} corner. Arrow keys move it.`}
              style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
              onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerMove={(e) => {
                const r = box.current?.getBoundingClientRect();
                if (r && e.currentTarget.hasPointerCapture(e.pointerId)) set(i, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
              }}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 0.03 : 0.005;
                const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
                if (!d) return;
                e.preventDefault();
                set(i, p.x + d[0], p.y + d[1]);
              }}
            />
          ))}
        </div>
        <p className="small" role="status">
          {ok ? note : 'The corners cross over each other. Move them apart.'}
        </p>
        <div className="pdf-row">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              void findPage(image)
                .catch(() => null)
                .then((found) => {
                  if (found) setAt(found);
                  setNote(found ? 'Page found.' : 'No clear page edge in this photo. Set the corners by hand.');
                })
            }>
            <ScanLine size={16} /> Find the page
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => (setAt(WHOLE), setNote(''))}>
            <Maximize size={16} /> Whole photo
          </button>
        </div>
        <div className="pdf-row">
          <button type="button" className="btn btn-primary" disabled={!ok} onClick={() => onApply(whole ? null : at)}>
            Apply
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
