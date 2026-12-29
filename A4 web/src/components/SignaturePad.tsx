import { Eraser, Undo2 } from '~/components/icons/glyph';
import { useRef, useState, type PointerEvent } from 'react';

import { SIGNATURE_BOX } from '@/lib/signature-svg';

/**
 * Sign with a mouse, finger or pen. Strokes are SVG path strings in the same 300×120 box the
 * phone app uses (src/lib/signature-svg.ts), so bills and scans print them the same way.
 */
export function SignaturePad({ strokes, onChange }: { strokes: string[]; onChange: (strokes: string[]) => void }) {
  const [live, setLive] = useState('');
  const points = useRef<string[]>([]);
  const box = useRef<SVGSVGElement>(null);

  function point(event: PointerEvent<SVGSVGElement>) {
    const rect = box.current!.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * SIGNATURE_BOX.width;
    const y = ((event.clientY - rect.top) / rect.height) * SIGNATURE_BOX.height;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    points.current = [point(event)];
    setLive(`M${points.current[0]}`);
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    if (!points.current.length) return;
    points.current.push(point(event));
    setLive(`M${points.current[0]} L${points.current.slice(1).join(' L')}`);
  }

  function end() {
    if (!points.current.length) return;
    const path = points.current.length === 1 ? `M${points.current[0]} l0.1 0.1` : `M${points.current[0]} L${points.current.slice(1).join(' L')}`;
    points.current = [];
    setLive('');
    onChange([...strokes, path]);
  }

  return (
    <div className="sign-pad">
      <svg
        ref={box}
        viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`}
        className="sign-pad-area"
        role="img"
        aria-label={strokes.length ? 'Your signature' : 'Sign here'}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}>
        <line x1="20" x2="280" y1="96" y2="96" className="sign-pad-line" />
        {[...strokes, live].filter(Boolean).map((d, index) => (
          <path key={index} d={d} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {!strokes.length && !live ? (
          <text x="150" y="60" textAnchor="middle" className="sign-pad-hint">
            Sign here
          </text>
        ) : null}
      </svg>
      <div className="sign-pad-actions">
        <button type="button" className="btn btn-ghost btn-sm" disabled={!strokes.length} onClick={() => onChange(strokes.slice(0, -1))}>
          <Undo2 size={16} /> Undo
        </button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={!strokes.length} onClick={() => onChange([])}>
          <Eraser size={16} /> Clear
        </button>
      </div>
    </div>
  );
}
